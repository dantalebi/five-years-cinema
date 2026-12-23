import {shelfRoutes} from './shelf.js';
import {contentRoutes} from './content.js';
// Home is one versioned setting. Keep the last published projection separate from the
// editable draft, including during replacement. Never return the setting to readers.
const key = 'home-programme';
const sections = ['films', 'editorial', 'channel'];
const invalid = (message, status = 400) => { throw Object.assign(new Error(message), {status}); };
const point = value => {
  if (!Number.isInteger(value) || value < 0 || value > 100) invalid('crop');
  return value;
};
function zoom(value = 100) {
  if (!Number.isInteger(value) || value < 100 || value > 250) invalid('crop');
  return value;
}
function ordered(values, max, accepts) {
  if (!Array.isArray(values) || values.length > max || new Set(values).size !== values.length || !values.every(accepts)) invalid('selection');
  return values;
}

async function checkImage(env, film, path, kind='backdrops', second='') {
  if (!path) return;
  if (!(film > 0) || !/^\/[A-Za-z0-9_-]{1,100}\.(?:jpg|png|webp)$/.test(path)) invalid('image');
  if (!env.TMDB_TOKEN) invalid('image-service', 503);
  // A relative path alone isn't proof it belongs to this film.
  let images;
  try {
    const response = await fetch('https://api.themoviedb.org/3/movie/' + film + '/images', {
      headers: {Authorization:'Bearer ' + env.TMDB_TOKEN, accept:'application/json'}, redirect:'error',
    });
    if (response.ok) images = (await response.json())[kind];
  } catch {}
  if (!Array.isArray(images)) invalid('image-service', 503);
  if (![path,second].filter(Boolean).every(p=>images.some(image => image.file_path === p))) invalid('image');
}

async function load(db, setting = key) {
  const row = await db.prepare('SELECT v FROM settings WHERE k = ?').bind(setting).first();
  return row ? JSON.parse(row.v) : {version:0, draft:null, live:null};
}

// These are introductions to other public members, never part of the following feed.
// Require a visible profile even for lists which may otherwise be public by URL.
async function community(db, uid) {
  const eligible = `p.public = 1 AND p.payload IS NOT NULL AND u.banned = 0 AND u.id != ?1
    AND NOT EXISTS (SELECT 1 FROM blocks WHERE (a = ?1 AND b = u.id) OR (a = u.id AND b = ?1))
    AND NOT EXISTS (SELECT 1 FROM follows WHERE a = ?1 AND b = u.id)`;
  const [profiles, list] = await Promise.all([
    db.prepare(`SELECT u.username, u.name, json_extract(p.recent, '$[0]') AS entry
      FROM profiles p JOIN users u ON u.id = p.uid WHERE ${eligible} AND p.recent IS NOT NULL
      AND p.recent != '[]' ORDER BY p.updated DESC LIMIT 6`).bind(uid).all(),
    db.prepare(`SELECT u.username, u.name, l.name AS title, l.slug, l.n FROM lists l
      JOIN profiles p ON p.uid=l.uid JOIN users u ON u.id=p.uid
      WHERE ${eligible} AND l.pub=1 AND l.n>0 ORDER BY l.updated DESC LIMIT 1`).bind(uid).first(),
  ]);
  const entries = [];
  for (const row of profiles.results) {
    if (typeof row.entry !== 'string' || !row.entry.startsWith('{')) continue;
    const e = JSON.parse(row.entry);
    if (typeof e.t !== 'string' || !e.t.trim() || typeof e.id !== 'string' || !/^[a-z0-9-]{1,120}$/i.test(e.id)) continue;
    entries.push({username:row.username, name:row.name, title:e.t.slice(0,200), id:e.id,
      excerpt:!e.sp && typeof e.rx === 'string' ? e.rx.slice(0,180) : ''});
  }
  return {entry:entries.find(e => e.excerpt) || entries[0] || null, list};
}

export function homeRoutes({on, admin, auth, json, fail, body, throttled, text, catalogue, filmSelection, columns, stored}) {
  shelfRoutes({on,admin,auth,json,fail,body,throttled,text,catalogue,checkImage});
  contentRoutes({on,admin,auth,json,fail,body,throttled,text,catalogue});
  const channelKey = 'today-channel';
  async function active(db, setting) {
    const {live} = await load(db,setting);
    const day = new Date().toISOString().slice(0,10);
    return live && (!live.start || day>=live.start) && (!live.end || day<=live.end) ? live : null;
  }
  const focusKey = 'discover-in-focus';
  async function publications(db, ids) {
    const {results} = await db.prepare(`SELECT ${columns} FROM editorial WHERE status='published'
      ${ids.length ? 'AND id IN (' + ids.map(() => '?').join(',') + ')' : ''}
      ORDER BY published_at DESC, id DESC LIMIT 3`).bind(...ids).all();
    const rows = results.map(stored);
    return ids.length ? ids.map(id => rows.find(r => r.id === id)).filter(Boolean) : rows;
  }
  async function validate(input, env, url) {
    if (!input || typeof input !== 'object') invalid('selection');
    const order = ordered(input.order, 3, k => sections.includes(k));
    const film = input.film ?? null;
    const image = text(input.image, 110);
    const films = filmSelection(input.films, 'programme');
    if (films.length > 6) invalid('selection');
    const pins = ordered(input.pins, 10, Number.isSafeInteger);
    const articles = ordered(input.articles, 3, id => Number.isSafeInteger(id) && id > 0);
    const channel = text(input.channel, 125);
    const {ids, channels} = await catalogue(env.ASSETS, url);
    if ((film !== null && !ids.has(film)) || films.some(f => !ids.has(f.tm)) || pins.some(id => !ids.has(id))) invalid('film-unavailable');
    if (channel && !channels.has(channel)) invalid('channel');
    if (articles.length && (await publications(env.DB, articles)).length !== articles.length) invalid('publication');
    const crop = {zoom:zoom(input.zoom), mobileZoom:zoom(input.mobileZoom), x:point(input.x), y:point(input.y), mobileX:point(input.mobileX), mobileY:point(input.mobileY)};
    const fields = {film, image, ...crop, headline:text(input.headline, 100), intro:text(input.intro, 320),
      imageCredit:image ? text(input.imageCredit,160) : '', alt:text(input.alt, 200), films, title:text(input.title, 80), channel, pins, articles, order};
    if (!film && (fields.headline || fields.intro || fields.alt || image)) invalid('feature');
    await checkImage(env, film, image);
    return fields;
  }

  async function validateScheduled(input, env, url, isChannel) {
    if (!input || !input.film) invalid('feature');
    const {film} = input;
    const channel = isChannel ? '' : text(input.channel, 200);
    const pins = ordered(input.pins, isChannel ? 9 : 4, tm => Number.isSafeInteger(tm) && tm !== film);
    const {archive, ids} = await catalogue(env.ASSETS, url);
    if (isChannel && !pins.length) invalid('selection');
    if (![film,...pins].every(tm => ids.has(tm) && (isChannel || archive(tm).includes(channel)))) invalid('channel');
    const start = text(input.start,10), end = text(input.end,10);
    for (const date of [start,end]) {
      if (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) ||
          new Date(date).toISOString().slice(0,10)!==date)) invalid('schedule');
    }
    if (start && end && end < start) invalid('schedule');
    const image = text(input.image,110);
    await checkImage(env,film,image);
    return {film,channel,pins,start,end,image,headline:text(input.headline,100),intro:text(input.intro,320),
      alt:image ? text(input.alt,200) : '', caption:image ? text(input.caption,180) : '',
      imageCredit:image ? text(input.imageCredit,160) : '',
      x:point(input.x),y:point(input.y),mobileX:point(input.mobileX),mobileY:point(input.mobileY),
      zoom:zoom(input.zoom),mobileZoom:zoom(input.mobileZoom)};
  }

  for (const [slug,setting] of [['home',key],['in-focus',focusKey],['channel',channelKey]]) {
    const path = '/api/admin/editorial/' + slug;
    const check = setting === key ? validate :
      (input,env,url) => validateScheduled(input,env,url,setting===channelKey);
    on('GET', path, admin(async (req, env) => json(await load(env.DB, setting))), auth);
    on('POST', path, admin(async (req, env, user) => {
      const input = await body(req, 12000);
      if (await throttled(env.DB, user)) return fail('slow',429);
      const state = await load(env.DB, setting);
      if (input.version !== state.version) return fail('version',409);
      switch (input.action) {
        case 'save': state.draft = await check(input.draft, env, req.url); break;
        case 'publish': {
          if (!state.draft) return fail('state',409);
          const live = await check(state.draft, env, req.url);
          if (setting === key && !live.order.includes('films')) { live.films = []; live.title = ''; }
          if (setting === key && !live.order.includes('editorial')) live.articles = [];
          if (setting === key && !live.order.includes('channel')) { live.channel = ''; live.pins = []; }
          state.live = live;
          break;
        }
        case 'unpublish':
          if (!state.live) return fail('state',409);
          state.live = null;
          break;
        default: return fail('state',409);
      }
      state.version++;
      const saved = await env.DB.prepare(`INSERT INTO settings (k,v) VALUES (?,?)
        ON CONFLICT(k) DO UPDATE SET v=excluded.v WHERE json_extract(settings.v, '$.version')=?
        RETURNING k`).bind(setting, JSON.stringify(state), input.version).first();
      return saved ? json(state) : fail('version',409);
    }), auth);

  }

  on('GET','/api/editorial/in-focus',async (req,env) => {
    return json({programme:await active(env.DB,focusKey)});
  },auth);

  on('GET','/api/editorial/home',async (req, env, user) => {
    const {live} = await load(env.DB);
    const [items, club, channel] = await Promise.all([
      !live || live.order.includes('editorial') ? publications(env.DB, live?.articles || []) : [],
      community(env.DB, user.id),
      !live || live.order.includes('channel') ? active(env.DB,channelKey) : null,
    ]);
    // Resolve publication references afresh. A withdrawn feature must disappear even
    // when an old Home edition still points at it.
    if (live) delete live.articles;
    return json({programme:live, items, club, channel});
  },auth);
}
