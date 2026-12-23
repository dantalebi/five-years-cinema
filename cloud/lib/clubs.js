// Persistent Cinema Clubs: role-based communities (owner, moderator, member), private vs. listed
// visibility, recurring screenings, shared film collections, and spoiler-safe discussions.
export const clubSchema = [
  `CREATE TABLE IF NOT EXISTS clubs (
    id INTEGER PRIMARY KEY AUTOINCREMENT, uid INTEGER NOT NULL, code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL, note TEXT NOT NULL DEFAULT '',
    visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('private', 'listed')),
    at INTEGER NOT NULL)`,
  'CREATE INDEX IF NOT EXISTS clubs_vis ON clubs(visibility, at)',
  `CREATE TABLE IF NOT EXISTS club_members (
    club INTEGER NOT NULL REFERENCES clubs(id) ON DELETE CASCADE, uid INTEGER NOT NULL,
    role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'moderator', 'member')),
    joined INTEGER NOT NULL, PRIMARY KEY (club, uid))`,
  'CREATE INDEX IF NOT EXISTS club_members_uid ON club_members(uid)',
  `CREATE TABLE IF NOT EXISTS club_films (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    club INTEGER NOT NULL REFERENCES clubs(id) ON DELETE CASCADE, uid INTEGER NOT NULL,
    film INTEGER NOT NULL, title TEXT NOT NULL, year INTEGER NOT NULL DEFAULT 0,
    note TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL, UNIQUE (club, film))`,
  'CREATE INDEX IF NOT EXISTS club_films_club ON club_films(club, at)',
  `CREATE TABLE IF NOT EXISTS club_screenings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    club INTEGER NOT NULL REFERENCES clubs(id) ON DELETE CASCADE, uid INTEGER NOT NULL,
    film INTEGER NOT NULL, title TEXT NOT NULL, year INTEGER NOT NULL DEFAULT 0,
    starts INTEGER NOT NULL, note TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL)`,
  'CREATE INDEX IF NOT EXISTS club_screenings_club ON club_screenings(club, starts)',
  `CREATE TABLE IF NOT EXISTS club_posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    club INTEGER NOT NULL REFERENCES clubs(id) ON DELETE CASCADE, uid INTEGER NOT NULL,
    note TEXT NOT NULL, spoiler INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL)`,
  'CREATE INDEX IF NOT EXISTS club_posts_club ON club_posts(club, at)',
];

export const clubWipe = [
  'DELETE FROM club_posts WHERE uid = ?',
  'DELETE FROM club_screenings WHERE uid = ?',
  'DELETE FROM club_films WHERE uid = ?',
  'DELETE FROM club_members WHERE uid = ?',
  'DELETE FROM clubs WHERE uid = ?',
];

function inviteCode() {
  const bytes = new Uint8Array(10);
  crypto.getRandomValues(bytes);
  return [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
}

export function clubRoutes({on, json, fail, body, clean1, cleanNote, limited, isOwner, DAY}) {
  const auth = {auth: true};
  const validFilm = n => Number.isSafeInteger(n) && n !== 0 && Math.abs(n) <= 1e9;
  const blocked = async (db, a, b) => !!(await db.prepare(
    'SELECT 1 FROM blocks WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)'
  ).bind(a, b, b, a).first());

  const loadClub = async (db, clubId, uid) => db.prepare(
    `SELECT c.*, cm.role FROM clubs c
     JOIN users owner ON owner.id = c.uid AND owner.banned = 0
     LEFT JOIN club_members cm ON cm.club = c.id AND cm.uid = ?
     WHERE c.id = ?`
  ).bind(uid, clubId).first();

  async function detail(db, clubId, u) {
    const c = await loadClub(db, clubId, u.id);
    if (!c) return null;
    const isSiteOwner = isOwner(u.username);
    const isMember = !!c.role;
    if (c.visibility === 'private' && !isMember && !isSiteOwner) return null;
    const role = c.uid === u.id ? 'owner' : (c.role || (isSiteOwner ? 'owner' : ''));
    const canMod = role === 'owner' || role === 'moderator';

    const [members, films, screenings, posts] = await Promise.all([
      db.prepare(`SELECT cm.uid, cm.role, cm.joined, x.username, x.name, x.av
        FROM club_members cm JOIN users x ON x.id = cm.uid
        WHERE cm.club = ? AND x.banned = 0
        ORDER BY CASE cm.role WHEN 'owner' THEN 0 WHEN 'moderator' THEN 1 ELSE 2 END, cm.joined ASC`).bind(clubId).all(),
      db.prepare(`SELECT f.id, f.film, f.title, f.year, f.note, f.at, x.username, x.name
        FROM club_films f JOIN users x ON x.id = f.uid
        WHERE f.club = ? ORDER BY f.at DESC LIMIT 60`).bind(clubId).all(),
      db.prepare(`SELECT s.id, s.film, s.title, s.year, s.starts, s.note, s.at, x.username, x.name
        FROM club_screenings s JOIN users x ON x.id = s.uid
        WHERE s.club = ? ORDER BY s.starts ASC LIMIT 30`).bind(clubId).all(),
      db.prepare(`SELECT p.id, p.note, p.spoiler, p.at, x.username, x.name, x.av
        FROM club_posts p JOIN users x ON x.id = p.uid
        WHERE p.club = ? AND x.banned = 0
          AND NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.a = ? AND b.b = p.uid) OR (b.a = p.uid AND b.b = ?))
        ORDER BY p.at DESC LIMIT 100`).bind(clubId, u.id, u.id).all(),
    ]);

    return {
      club: {
        id: c.id, name: c.name, note: c.note, visibility: c.visibility, at: c.at,
        code: canMod ? c.code : '', role, isMember, canMod, isOwner: role === 'owner',
      },
      members: (members.results || []).map(m => ({
        uid: m.uid, username: m.username, name: m.name || '', av: m.av || 0,
        role: m.role, self: m.uid === u.id,
      })),
      films: (films.results || []).map(f => ({
        id: f.id, film: f.film, title: f.title, year: f.year || 0, note: f.note || '',
        by: f.name || f.username,
      })),
      screenings: (screenings.results || []).map(s => ({
        id: s.id, film: s.film, title: s.title, year: s.year || 0, starts: s.starts,
        note: s.note || '', by: s.name || s.username,
      })),
      posts: isMember || c.visibility === 'listed' ? (posts.results || []).map(p => ({
        id: p.id, note: p.note, spoiler: !!p.spoiler, at: p.at,
        username: p.username, name: p.name || '', av: p.av || 0,
        canDelete: p.username === u.username || canMod,
      })) : [],
    };
  }

  // List user's clubs + listed public clubs (never leaks private clubs)
  on('GET', '/api/clubs', async (req, env, u) => {
    const mine = (await env.DB.prepare(
      `SELECT c.id, c.name, c.note, c.visibility, c.at, cm.role,
        (SELECT COUNT(*) FROM club_members m WHERE m.club = c.id) AS members,
        (SELECT COUNT(*) FROM club_films f WHERE f.club = c.id) AS films
       FROM club_members cm JOIN clubs c ON c.id = cm.club
       JOIN users o ON o.id = c.uid AND o.banned = 0
       WHERE cm.uid = ? ORDER BY c.at DESC LIMIT 60`
    ).bind(u.id).all()).results || [];
    const listed = (await env.DB.prepare(
      `SELECT c.id, c.name, c.note, c.visibility, c.at,
        (SELECT COUNT(*) FROM club_members m WHERE m.club = c.id) AS members,
        (SELECT COUNT(*) FROM club_films f WHERE f.club = c.id) AS films
       FROM clubs c JOIN users o ON o.id = c.uid AND o.banned = 0
       WHERE c.visibility = 'listed'
         AND NOT EXISTS (SELECT 1 FROM club_members cm WHERE cm.club = c.id AND cm.uid = ?)
         AND NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.a = ? AND b.b = c.uid) OR (b.a = c.uid AND b.b = ?))
       ORDER BY c.at DESC LIMIT 40`
    ).bind(u.id, u.id, u.id).all()).results || [];
    return json({mine, listed});
  }, auth);

  // Create a Cinema Club
  on('POST', '/api/clubs', async (req, env, u) => {
    if (await limited(env.DB, 'club:' + u.id, 10, DAY)) return fail('slow', 429);
    const b = await body(req, 4000);
    const name = clean1(b.name, 100);
    const note = cleanNote(b.note || '', 600);
    const visibility = b.visibility === 'listed' ? 'listed' : 'private';
    if (!name) return fail('name', 400);
    const code = inviteCode(), now = Date.now();
    const row = await env.DB.prepare(
      'INSERT INTO clubs (uid, code, name, note, visibility, at) VALUES (?, ?, ?, ?, ?, ?) RETURNING id'
    ).bind(u.id, code, name, note, visibility, now).first();
    await env.DB.prepare(
      "INSERT INTO club_members (club, uid, role, joined) VALUES (?, ?, 'owner', ?)"
    ).bind(row.id, u.id, now).run();
    return json(await detail(env.DB, row.id, u), 201);
  }, auth);

  // Join a club by invite code (private or listed)
  on('POST', '/api/clubs/join', async (req, env, u) => {
    if (await limited(env.DB, 'cjoin:' + u.id, 20, 15 * 60e3)) return fail('slow', 429);
    const b = await body(req, 1000);
    const code = String(b.code || '').trim().toLowerCase();
    if (!/^[a-f0-9]{12,32}$/.test(code)) return fail('invite', 404);
    const club = await env.DB.prepare(
      'SELECT c.* FROM clubs c JOIN users o ON o.id = c.uid AND o.banned = 0 WHERE c.code = ?'
    ).bind(code).first();
    if (!club || await blocked(env.DB, u.id, club.uid)) return fail('invite', 404);
    const already = await env.DB.prepare('SELECT 1 FROM club_members WHERE club = ? AND uid = ?').bind(club.id, u.id).first();
    if (!already) {
      await env.DB.prepare(
        "INSERT INTO club_members (club, uid, role, joined) VALUES (?, ?, 'member', ?)"
      ).bind(club.id, u.id, Date.now()).run();
    }
    return json(await detail(env.DB, club.id, u));
  }, auth);

  // Read single club (private clubs return 404 to non-members)
  on('GET', '/api/clubs/([0-9]+)', async (req, env, u, m) => {
    const d = await detail(env.DB, +m[1], u);
    return d ? json(d) : fail('none', 404);
  }, auth);

  // Club actions with strict role checks
  on('POST', '/api/clubs/([0-9]+)', async (req, env, u, m) => {
    const clubId = +m[1];
    const c = await loadClub(dbOr(env), clubId, u.id);
    if (!c) return fail('none', 404);
    const isSiteOwner = isOwner(u.username);
    const role = c.uid === u.id ? 'owner' : (c.role || (isSiteOwner ? 'owner' : ''));
    const canMod = role === 'owner' || role === 'moderator';
    if (c.visibility === 'private' && !role) return fail('none', 404);

    const b = await body(req, 4000);
    const action = String(b.action || '');
    const now = Date.now();

    if (action === 'join_listed') {
      if (c.visibility !== 'listed' || await blocked(env.DB, u.id, c.uid)) return fail('none', 404);
      await env.DB.prepare(
        "INSERT OR IGNORE INTO club_members (club, uid, role, joined) VALUES (?, ?, 'member', ?)"
      ).bind(clubId, u.id, now).run();
      return json(await detail(env.DB, clubId, u));
    }

    if (!role) return fail('forbidden', 403);

    if (action === 'post') {
      if (await limited(env.DB, 'cpost:' + u.id, 60, 15 * 60e3)) return fail('slow', 429);
      const note = cleanNote(b.note || '', 1500);
      if (!note) return fail('note', 400);
      await env.DB.prepare(
        'INSERT INTO club_posts (club, uid, note, spoiler, at) VALUES (?, ?, ?, ?, ?)'
      ).bind(clubId, u.id, note, b.spoiler ? 1 : 0, now).run();
      return json(await detail(env.DB, clubId, u), 201);
    }

    if (action === 'delete_post') {
      const row = await env.DB.prepare('SELECT id, uid FROM club_posts WHERE id = ? AND club = ?').bind(+b.id, clubId).first();
      if (!row) return fail('none', 404);
      if (row.uid !== u.id && !canMod) return fail('forbidden', 403);
      await env.DB.prepare('DELETE FROM club_posts WHERE id = ?').bind(row.id).run();
      return json(await detail(env.DB, clubId, u));
    }

    if (action === 'leave') {
      if (c.uid === u.id) return fail('owner', 400);
      await env.DB.prepare('DELETE FROM club_members WHERE club = ? AND uid = ?').bind(clubId, u.id).run();
      return json({ok: true});
    }

    // Moderator & Owner actions
    if (!canMod) return fail('forbidden', 403);

    if (action === 'add_film') {
      const film = +b.film, title = clean1(b.title, 160), year = Math.max(0, Math.min(2100, +b.year || 0));
      const note = cleanNote(b.note || '', 240);
      if (!validFilm(film) || !title) return fail('film', 400);
      await env.DB.prepare(
        'INSERT OR IGNORE INTO club_films (club, uid, film, title, year, note, at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).bind(clubId, u.id, film, title, year, note, now).run();
      return json(await detail(env.DB, clubId, u));
    }

    if (action === 'remove_film') {
      await env.DB.prepare('DELETE FROM club_films WHERE id = ? AND club = ?').bind(+b.id, clubId).run();
      return json(await detail(env.DB, clubId, u));
    }

    if (action === 'add_screening') {
      const film = +b.film, title = clean1(b.title, 160), year = Math.max(0, Math.min(2100, +b.year || 0));
      const starts = +b.starts || 0, note = cleanNote(b.note || '', 240);
      if (!validFilm(film) || !title || starts <= 0) return fail('screening', 400);
      await env.DB.prepare(
        'INSERT INTO club_screenings (club, uid, film, title, year, starts, note, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      ).bind(clubId, u.id, film, title, year, starts, note, now).run();
      return json(await detail(env.DB, clubId, u));
    }

    if (action === 'remove_screening') {
      await env.DB.prepare('DELETE FROM club_screenings WHERE id = ? AND club = ?').bind(+b.id, clubId).run();
      return json(await detail(env.DB, clubId, u));
    }

    if (action === 'remove_member') {
      const target = await env.DB.prepare('SELECT id FROM users WHERE username = ?').bind(String(b.username || '').trim().toLowerCase()).first();
      if (!target || target.id === c.uid) return fail('member', 400);
      await env.DB.prepare('DELETE FROM club_members WHERE club = ? AND uid = ?').bind(clubId, target.id).run();
      return json(await detail(env.DB, clubId, u));
    }

    // Owner-only actions
    if (role !== 'owner') return fail('forbidden', 403);

    if (action === 'set_role') {
      const nextRole = b.role === 'moderator' ? 'moderator' : 'member';
      const target = await env.DB.prepare('SELECT id FROM users WHERE username = ?').bind(String(b.username || '').trim().toLowerCase()).first();
      if (!target || target.id === c.uid) return fail('member', 400);
      await env.DB.prepare('UPDATE club_members SET role = ? WHERE club = ? AND uid = ?').bind(nextRole, clubId, target.id).run();
      return json(await detail(env.DB, clubId, u));
    }

    if (action === 'rotate_invite') {
      await env.DB.prepare('UPDATE clubs SET code = ? WHERE id = ?').bind(inviteCode(), clubId).run();
      return json(await detail(env.DB, clubId, u));
    }

    if (action === 'delete') {
      await env.DB.prepare('DELETE FROM clubs WHERE id = ?').bind(clubId).run();
      return json({ok: true, deleted: true});
    }

    return fail('action', 400);
  }, auth);
}

const dbOr = env => env.DB;
