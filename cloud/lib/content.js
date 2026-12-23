// Live editorial control for page headings, Home section visibility, and The Shelf.
// Stored as one versioned JSON setting in the existing `settings` table (zero schema migration).
const SETTING_KEY = 'site-content';
const PAGE_KEYS = ['discover', 'editorial', 'community', 'rooms', 'clubs'];
const HOME_KEYS = ['showShelf', 'showTonight', 'showPopular', 'showOnThisDay', 'showNews'];
const MAX_SHELF_FILMS = 30;

const invalid = (message, status = 400) => {
  throw Object.assign(new Error(message), {status});
};

export function defaultSiteContent() {
  const pages = {};
  for (const k of PAGE_KEYS) pages[k] = {title: '', intro: ''};
  const home = {};
  for (const k of HOME_KEYS) home[k] = true;
  return {
    version: 0,
    pages,
    home,
    shelf: {title: '', introduction: '', films: []},
  };
}

export function normalizeSiteContent(raw) {
  const base = defaultSiteContent();
  if (!raw || typeof raw !== 'object') return base;
  base.version = Number.isSafeInteger(raw.version) && raw.version >= 0 ? raw.version : 0;
  if (raw.pages && typeof raw.pages === 'object') {
    for (const k of PAGE_KEYS) {
      const p = raw.pages[k];
      if (p && typeof p === 'object') {
        base.pages[k] = {
          title: typeof p.title === 'string' ? p.title : '',
          intro: typeof p.intro === 'string' ? p.intro : '',
        };
      }
    }
  }
  if (raw.home && typeof raw.home === 'object') {
    for (const k of HOME_KEYS) {
      if (typeof raw.home[k] === 'boolean') base.home[k] = raw.home[k];
    }
  }
  if (raw.shelf && typeof raw.shelf === 'object') {
    base.shelf.title = typeof raw.shelf.title === 'string' ? raw.shelf.title : '';
    base.shelf.introduction = typeof raw.shelf.introduction === 'string' ? raw.shelf.introduction : '';
    if (Array.isArray(raw.shelf.films)) {
      const seen = new Set();
      base.shelf.films = raw.shelf.films
        .filter(f => f && Number.isSafeInteger(f.tm) && f.tm !== 0 && !seen.has(f.tm) && (seen.add(f.tm), true))
        .slice(0, MAX_SHELF_FILMS)
        .map(f => ({tm: f.tm, commentary: typeof f.commentary === 'string' ? f.commentary : ''}));
    }
  }
  return base;
}

async function load(db) {
  const row = await db.prepare('SELECT v FROM settings WHERE k = ?').bind(SETTING_KEY).first();
  if (!row || !row.v) return defaultSiteContent();
  try {
    return normalizeSiteContent(JSON.parse(row.v));
  } catch {
    return defaultSiteContent();
  }
}

export function contentRoutes({on, admin, auth, json, fail, body, throttled, text, catalogue}) {
  async function validateContent(input, env, url) {
    if (!input || typeof input !== 'object') invalid('selection');
    const out = defaultSiteContent();

    if (input.pages !== undefined) {
      if (!input.pages || typeof input.pages !== 'object') invalid('selection');
      for (const k of PAGE_KEYS) {
        const p = input.pages[k];
        if (!p) continue;
        if (typeof p !== 'object') invalid('selection');
        out.pages[k] = {
          title: text(p.title, 60),
          intro: text(p.intro, 220),
        };
      }
    }

    if (input.home !== undefined) {
      if (!input.home || typeof input.home !== 'object') invalid('selection');
      for (const k of HOME_KEYS) {
        if (input.home[k] !== undefined) out.home[k] = Boolean(input.home[k]);
      }
    }

    if (input.shelf !== undefined) {
      if (!input.shelf || typeof input.shelf !== 'object') invalid('selection');
      out.shelf.title = text(input.shelf.title, 80);
      out.shelf.introduction = text(input.shelf.introduction, 320);
      if (input.shelf.films !== undefined) {
        if (!Array.isArray(input.shelf.films) || input.shelf.films.length > MAX_SHELF_FILMS) invalid('selection');
        const seen = new Set();
        const films = [];
        for (const item of input.shelf.films) {
          if (!item || typeof item !== 'object') invalid('selection');
          const tm = Number(item.tm);
          if (!Number.isSafeInteger(tm) || tm === 0 || Math.abs(tm) > 1e9) invalid('selection');
          if (seen.has(tm)) invalid('selection');
          seen.add(tm);
          films.push({tm, commentary: text(item.commentary, 280)});
        }
        if (films.length) {
          const {ids} = await catalogue(env.ASSETS, url);
          if (films.some(f => !ids.has(f.tm))) invalid('film-unavailable');
        }
        out.shelf.films = films;
      }
    }
    return out;
  }

  on('GET', '/api/site-content', async (req, env) => {
    const state = await load(env.DB);
    return json(state, 200, {'cache-control': 'private, no-store'});
  }, auth);

  on('GET', '/api/admin/site-content', admin(async (req, env) => {
    return json(await load(env.DB));
  }), auth);

  on('POST', '/api/admin/site-content', admin(async (req, env, user) => {
    const input = await body(req, 24000);
    if (await throttled(env.DB, user)) return fail('slow', 429);
    const state = await load(env.DB);
    if (!input || input.version !== state.version) return fail('version', 409);

    let next;
    if (input.action === 'reset') {
      next = defaultSiteContent();
    } else if (input.action === 'save') {
      next = await validateContent(input.content, env, req.url);
    } else {
      return fail('state', 409);
    }
    next.version = state.version + 1;

    const saved = await env.DB.prepare(
      `INSERT INTO settings (k, v) VALUES (?, ?)
       ON CONFLICT(k) DO UPDATE SET v = excluded.v
       WHERE json_extract(settings.v, '$.version') = ?
       RETURNING k`
    ).bind(SETTING_KEY, JSON.stringify(next), input.version).first();
    return saved ? json(next) : fail('version', 409);
  }), auth);
}
