import {archiveKeys} from './archive.js';
import {homeRoutes} from './home.js';

const TYPES = ['guest-picks', 'editors-picks', 'programme', 'retrospective', 'essay'];
const STATUSES = ['draft', 'submitted', 'revision', 'rejected', 'published', 'archived'];
const MAX_FILMS = 60;
const PAGE_SIZE = 20;

export const editorialSchema = [
  `CREATE TABLE IF NOT EXISTS editorial (
    id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('${TYPES.join("','")}')),
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('${STATUSES.join("','")}')),
    contributor_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL, subtitle TEXT NOT NULL, introduction TEXT NOT NULL, article TEXT NOT NULL,
    attribution TEXT NOT NULL, filmmaker TEXT NOT NULL, cover_film INTEGER,
    films TEXT NOT NULL CHECK (json_valid(films) AND json_type(films) = 'array' AND json_array_length(films) <= ${MAX_FILMS}),
    consent INTEGER NOT NULL CHECK (consent IN (0, 1)), review_note TEXT NOT NULL DEFAULT '',
    version INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, published_at INTEGER
  )`,
  'CREATE INDEX IF NOT EXISTS editorial_published ON editorial (published_at DESC, id DESC) WHERE status = \'published\'',
  'CREATE INDEX IF NOT EXISTS editorial_contributor ON editorial (contributor_id, updated_at DESC)',
];

const text = (value, limit, multiline = false) => {
  if (value === undefined) return '';
  if (typeof value !== 'string' || value.length > limit) throw Object.assign(new Error('text'), {status: 400});
  const clean = value.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ');
  return (multiline ? clean : clean.replace(/\n/g, ' ')).trim();
};
const slug = (title, type) => title.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+/, '').slice(0, 60).replace(/-+$/, '') || type;
const filmId = value => Number.isSafeInteger(value) && value !== 0 && Math.abs(value) <= 1e9;
const maxFilms = type => type === 'guest-picks' ? 10 : MAX_FILMS;

function archiveLookup(raw) {
  const C = {...raw, gname:raw.genres, tags:raw.facets?.tags};
  const position=raw.fields.indexOf('tmdb');
  const rows = new Map(raw.films.map(row => [row[position],row]));
  return tm => {
    const row = rows.get(tm);
    const get = name => row?.[raw.fields.indexOf(name)] || [];
    return archiveKeys(C, {m:get('groups'), th:get('themes'), d:get('dirs'),
      c:get('countries'), g:get('genres'), tags:get('facets').map(code=>code>>2)});
  };
}

const catalogues = new WeakMap();
async function catalogue(assets, url) {
  if (!assets) throw Object.assign(new Error('catalogue'), {status: 503});
  if (!catalogues.has(assets)) {
    const loading = assets.fetch(new Request(new URL('/catalog/catalog.json', url))).then(async response => {
      if (!response.ok) throw new Error('catalogue');
      const raw = await response.json();
      const {fields, films, dirs, groups = [], themes = [], lenses = []} = raw;
      const position = fields.indexOf('tmdb');
      if (position < 0 || !Array.isArray(films) || !Array.isArray(dirs)) throw new Error('catalogue');
      const channels = new Set([
        ...groups.map(g => (g.kind === 'period' ? 'era/' : 'movement/') + g.id),
        ...themes.map(t => 'theme/' + t.id), ...lenses.map(l => 'collection/' + l.id),
      ]);
      let lookup;
      return {archive:tm => (lookup ??= archiveLookup(raw))(tm), ids: new Set(films.map(row => row[position]).filter(filmId)), directors: new Set(dirs), channels};
    }).catch(() => {
      catalogues.delete(assets);
      throw Object.assign(new Error('catalogue'), {status: 503});
    });
    catalogues.set(assets, loading);
  }
  return catalogues.get(assets);
}

function filmSelection(input, type) {
  const films = input ?? [];
  if (!Array.isArray(films) || films.length > maxFilms(type)) throw Object.assign(new Error('films'), {status: 400});
  const seen = new Set();
  return films.map(film => {
    if (!film || !filmId(film.tm) || seen.has(film.tm)) throw Object.assign(new Error('films'), {status: 400});
    seen.add(film.tm);
    return {tm: film.tm, commentary: text(film.commentary, 1200, true)};
  });
}

async function validateCatalogue(env, url, fields) {
  if (!fields.films.length && fields.coverFilm == null && !fields.filmmaker) return;
  const {ids, directors} = await catalogue(env.ASSETS, url);
  if (fields.films.some(film => !ids.has(film.tm))) throw Object.assign(new Error('film-unavailable'), {status: 400});
  if (fields.coverFilm != null && !ids.has(fields.coverFilm)) throw Object.assign(new Error('cover-film'), {status: 400});
  if (fields.filmmaker && !directors.has(fields.filmmaker)) throw Object.assign(new Error('filmmaker'), {status: 400});
}

async function draft(env, url, input, type) {
  const films = filmSelection(input.films, type);
  const fields = {
    title: text(input.title, 140), subtitle: text(input.subtitle, 180), introduction: text(input.introduction, 4000, true),
    article: type === 'essay' ? text(input.article, 24000, true) : '', attribution: text(input.attribution, 100),
    filmmaker: type === 'retrospective' ? text(input.filmmaker, 140) : '',
    coverFilm: input.coverFilm ?? null, films, consent: input.consent === true,
  };
  if (!fields.title) throw Object.assign(new Error('title'), {status: 400});
  const cover = fields.coverFilm;
  if (cover !== null && (!filmId(cover) || type === 'guest-picks' && !films.some(film => film.tm === cover))) {
    throw Object.assign(new Error('cover-film'), {status: 400});
  }
  await validateCatalogue(env, url, fields);
  return fields;
}

const stored = row => ({
  id: row.id, slug: `${row.id}-${row.slug}`, type: row.type, title: row.title, subtitle: row.subtitle,
  introduction: row.introduction, attribution: row.attribution, filmmaker: row.filmmaker,
  coverFilm: row.cover_film, publishedAt: row.published_at,
});
const detail = row => ({...stored(row), article: row.article, films: JSON.parse(row.films)});
const privateFields = row => ({status: row.status, version: row.version, createdAt: row.created_at, updatedAt: row.updated_at});
const privateDetail = row => ({...detail(row), ...privateFields(row), consent: !!row.consent, reviewNote: row.review_note});
const values = fields => [fields.title, fields.subtitle, fields.introduction, fields.article, fields.attribution,
  fields.filmmaker, fields.coverFilm, JSON.stringify(fields.films), +fields.consent];
const page = url => Math.min(10000, Math.max(0, Number.parseInt(url.searchParams.get('offset'), 10) || 0));

const permitted = {
  draft: ['publish', 'archive'], submitted: ['publish', 'return', 'reject'],
  revision: ['archive'], rejected: ['archive'], published: ['unpublish', 'archive'], archived: ['restore'],
};
const transitionTo = {publish: 'published', unpublish: 'draft', archive: 'archived', restore: 'draft', return: 'revision', reject: 'rejected'};

export function editorialRoutes({on, json, fail, body, isOwner, limited}) {
  const auth = {auth: true};
  const admin = fn => (req, env, user, match) => isOwner(env, user) ? fn(req, env, user, match) : fail('none', 404);
  const adminPath = '/api/admin/editorial';
  const itemPath = adminPath + '/(\\d{1,12})';
  const guestPath = '/api/guest-picks';
  const guestItemPath = guestPath + '/(\\d{1,12})';
  const record = (db, id) => db.prepare('SELECT * FROM editorial WHERE id = ?').bind(id).first();
  const selection = (db, id, user) => db.prepare("SELECT * FROM editorial WHERE id = ? AND type = 'guest-picks' AND contributor_id = ?").bind(id, user.id).first();
  const throttled = (db, user) => limited(db, 'editorial:' + user.id, 180, 36e5);
  const summary = row => ({...stored(row), ...privateFields(row)});
  const columns = 'id, slug, type, title, subtitle, introduction, attribution, filmmaker, cover_film, published_at';
  const queueColumns = columns + ', status, version, created_at, updated_at';

  homeRoutes({on, admin, auth, json, fail, body, throttled, text, catalogue, filmSelection, columns, stored});

  async function save(db, row, fields) {
    const updated = await db.prepare(`UPDATE editorial SET title = ?, subtitle = ?, introduction = ?, article = ?, attribution = ?,
      filmmaker = ?, cover_film = ?, films = ?, consent = ?, updated_at = ?, version = version + 1
      WHERE id = ? AND version = ? RETURNING *`).bind(...values(fields), Date.now(), row.id, row.version).first();
    return updated ? json({item: privateDetail(updated)}) : fail('version', 409);
  }

  on('GET', '/api/editorial', async (req, env) => {
    const url = new URL(req.url), type = url.searchParams.get('type');
    if (type !== null && !TYPES.includes(type)) return fail('type', 400);
    const filter = type === null ? '' : ' AND type = ?';
    const {results} = await env.DB.prepare(`SELECT ${columns}
      FROM editorial WHERE status = 'published'${filter} ORDER BY published_at DESC, id DESC LIMIT ? OFFSET ?`)
      .bind(...(type === null ? [] : [type]), PAGE_SIZE + 1, page(url)).all();
    return json({items: results.slice(0, PAGE_SIZE).map(stored), more: results.length > PAGE_SIZE});
  });

  on('GET', '/api/editorial/(\\d{1,12})-([a-z0-9-]{1,60})', async (req, env, user, match) => {
    const row = await env.DB.prepare("SELECT * FROM editorial WHERE id = ? AND slug = ? AND status = 'published'").bind(+match[1], match[2]).first();
    return row ? json({item: detail(row)}) : fail('none', 404);
  });

  on('GET', adminPath, admin(async (req, env) => {
    const url = new URL(req.url), status = url.searchParams.get('status');
    if (status !== null && !STATUSES.includes(status)) return fail('status', 400);
    const where = status === null ? '' : 'WHERE status = ?';
    const {results} = await env.DB.prepare(`SELECT ${queueColumns} FROM editorial ${where} ORDER BY updated_at DESC, id DESC LIMIT ? OFFSET ?`)
      .bind(...(status === null ? [] : [status]), PAGE_SIZE + 1, page(url)).all();
    return json({items: results.slice(0, PAGE_SIZE).map(summary), more: results.length > PAGE_SIZE});
  }), auth);

  on('GET', itemPath, admin(async (req, env, user, match) => {
    const row = await record(env.DB, +match[1]);
    return row ? json({item: privateDetail(row)}) : fail('none', 404);
  }), auth);

  on('POST', adminPath, admin(async (req, env, user) => {
    const input = await body(req, 105000), type = input.type;
    if (!TYPES.includes(type) || type === 'guest-picks') return fail('type', 400);
    if (await throttled(env.DB, user)) return fail('slow', 429);
    const fields = await draft(env, req.url, input, type), now = Date.now();
    const row = await env.DB.prepare(`INSERT INTO editorial (slug, type, title, subtitle, introduction, article, attribution, filmmaker,
      cover_film, films, consent, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING *`)
      .bind(slug(fields.title, type), type, ...values(fields), now, now).first();
    return json({item: privateDetail(row)}, 201);
  }), auth);

  on('PUT', itemPath, admin(async (req, env, user, match) => {
    const input = await body(req, 105000), row = await record(env.DB, +match[1]);
    if (!row) return fail('none', 404);
    if (row.status !== 'draft' || row.type === 'guest-picks') return fail('state', 409);
    if (input.version !== row.version) return fail('version', 409);
    if (await throttled(env.DB, user)) return fail('slow', 429);
    const fields = await draft(env, req.url, input, row.type);
    return save(env.DB, row, fields);
  }), auth);

  on('POST', itemPath + '/status', admin(async (req, env, user, match) => {
    const input = await body(req, 3000), row = await record(env.DB, +match[1]);
    if (!row) return fail('none', 404);
    if (row.version !== input.version) return fail('version', 409);
    if (!permitted[row.status].includes(input.action)) return fail('state', 409);
    if (await throttled(env.DB, user)) return fail('slow', 429);
    if (input.action === 'publish') {
      const fields = privateDetail(row);
      if (!fields.consent || !fields.attribution) return fail('consent', 400);
      if (row.type === 'essay' && !fields.article) return fail('article', 400);
      if (row.type !== 'essay' && !fields.films.length) return fail('films', 400);
      if (row.type === 'guest-picks' && (row.status !== 'submitted' || fields.films.length !== 10)) return fail('state', 409);
      if (row.type === 'retrospective' && !fields.filmmaker) return fail('filmmaker', 400);
      await validateCatalogue(env, req.url, fields);
    }
    const guest = row.type === 'guest-picks';
    const status = guest && input.action === 'unpublish' ? 'revision' : transitionTo[input.action], now = Date.now();
    const note = status === 'revision' || status === 'rejected' ? text(input.note, 500, true) : '';
    const published = row.published_at ?? (status === 'published' ? now : null);
    const consent = guest && status !== 'published' ? 0 : row.consent;
    const updated = await env.DB.prepare(`UPDATE editorial SET status = ?, updated_at = ?, published_at = ?, review_note = ?, consent = ?, version = version + 1
      WHERE id = ? AND version = ? RETURNING *`).bind(status, now, published, note, consent, row.id, row.version).first();
    return updated ? json({item: privateDetail(updated)}) : fail('version', 409);
  }), auth);

  on('GET', guestPath, async (req, env, user) => {
    const offset = page(new URL(req.url));
    const {results} = await env.DB.prepare(`SELECT ${queueColumns} FROM editorial WHERE contributor_id = ? AND type = 'guest-picks'
      ORDER BY updated_at DESC, id DESC LIMIT ? OFFSET ?`).bind(user.id, PAGE_SIZE + 1, offset).all();
    return json({items: results.slice(0, PAGE_SIZE).map(summary), more: results.length > PAGE_SIZE});
  }, auth);

  on('GET', guestItemPath, async (req, env, user, match) => {
    const row = await selection(env.DB, +match[1], user);
    return row ? json({item: privateDetail(row)}) : fail('none', 404);
  }, auth);

  on('POST', guestPath, async (req, env, user) => {
    const input = await body(req, 22000);
    if (await limited(env.DB, 'guest-draft:' + user.id, 12, 36e5)) return fail('slow', 429);
    const type = 'guest-picks';
    const fields = await draft(env, req.url, {...input, consent: false}, type), now = Date.now();
    const row = await env.DB.prepare(`INSERT INTO editorial (slug, type, contributor_id, title, subtitle, introduction, article, attribution, filmmaker,
      cover_film, films, consent, created_at, updated_at) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      WHERE (SELECT COUNT(*) FROM editorial WHERE contributor_id = ? AND status IN ('draft', 'submitted', 'revision')) < 25 RETURNING *`)
      .bind(slug(fields.title, type), type, user.id, ...values(fields), now, now, user.id).first();
    return row ? json({item: privateDetail(row)}, 201) : fail('full', 409);
  }, auth);

  on('PUT', guestItemPath, async (req, env, user, match) => {
    const input = await body(req, 22000), row = await selection(env.DB, +match[1], user);
    if (!row) return fail('none', 404);
    if (row.status !== 'draft' && row.status !== 'revision') return fail('state', 409);
    if (input.version !== row.version) return fail('version', 409);
    if (await limited(env.DB, 'guest-edit:' + user.id, 100, 36e5)) return fail('slow', 429);
    const fields = await draft(env, req.url, {...input, consent: false}, row.type);
    return save(env.DB, row, fields);
  }, auth);

  on('POST', guestItemPath + '/submit', async (req, env, user, match) => {
    const input = await body(req, 1000), row = await selection(env.DB, +match[1], user);
    if (!row) return fail('none', 404);
    if (row.status !== 'draft' && row.status !== 'revision') return fail('state', 409);
    if (input.version !== row.version) return fail('version', 409);
    if (await limited(env.DB, 'guest-submit:' + user.id, 12, 36e5)) return fail('slow', 429);
    const fields = privateDetail(row);
    if (fields.films.length !== 10) return fail('ten-films', 400);
    if (!fields.attribution || input.consent !== true) return fail('consent', 400);
    await validateCatalogue(env, req.url, fields);
    const updated = await env.DB.prepare(`UPDATE editorial SET status = 'submitted', consent = 1, review_note = '', updated_at = ?, version = version + 1
      WHERE id = ? AND version = ? RETURNING *`).bind(Date.now(), row.id, row.version).first();
    return updated ? json({item: privateDetail(updated)}) : fail('version', 409);
  }, auth);
}
