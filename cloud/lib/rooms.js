// Private Film Rooms: invite-only film gatherings with nominations, voting, screening schedules,
// spoiler-protected discussion, and host moderation. Non-members always receive 404.
export const roomSchema = [
  `CREATE TABLE IF NOT EXISTS rooms (
    id INTEGER PRIMARY KEY AUTOINCREMENT, uid INTEGER NOT NULL, code TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL, note TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'locked', 'closed')),
    film INTEGER NOT NULL DEFAULT 0, starts INTEGER NOT NULL DEFAULT 0, talk INTEGER NOT NULL DEFAULT 0,
    at INTEGER NOT NULL)`,
  'CREATE INDEX IF NOT EXISTS rooms_uid ON rooms(uid, at)',
  `CREATE TABLE IF NOT EXISTS room_members (
    room INTEGER NOT NULL REFERENCES rooms(id) ON DELETE CASCADE, uid INTEGER NOT NULL,
    role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('host', 'member')),
    going INTEGER NOT NULL DEFAULT 1, joined INTEGER NOT NULL, PRIMARY KEY (room, uid))`,
  'CREATE INDEX IF NOT EXISTS room_members_uid ON room_members(uid)',
  `CREATE TABLE IF NOT EXISTS room_picks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    room INTEGER NOT NULL REFERENCES rooms(id) ON DELETE CASCADE, uid INTEGER NOT NULL,
    film INTEGER NOT NULL, title TEXT NOT NULL, year INTEGER NOT NULL DEFAULT 0,
    note TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL, UNIQUE (room, film))`,
  'CREATE INDEX IF NOT EXISTS room_picks_room ON room_picks(room, at)',
  `CREATE TABLE IF NOT EXISTS room_votes (
    room INTEGER NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    pick INTEGER NOT NULL REFERENCES room_picks(id) ON DELETE CASCADE,
    uid INTEGER NOT NULL, PRIMARY KEY (room, uid))`,
  `CREATE TABLE IF NOT EXISTS room_remarks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    room INTEGER NOT NULL REFERENCES rooms(id) ON DELETE CASCADE, uid INTEGER NOT NULL,
    note TEXT NOT NULL, spoiler INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL)`,
  'CREATE INDEX IF NOT EXISTS room_remarks_room ON room_remarks(room, at)',
];

export const roomWipe = [
  'DELETE FROM room_remarks WHERE uid = ?',
  'DELETE FROM room_votes WHERE uid = ?',
  'DELETE FROM room_picks WHERE uid = ?',
  'DELETE FROM room_members WHERE uid = ?',
  'DELETE FROM rooms WHERE uid = ?',
];

function inviteCode() {
  const bytes = new Uint8Array(10);
  crypto.getRandomValues(bytes);
  return [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
}

export function roomRoutes({on, json, fail, body, clean1, cleanNote, limited, isOwner, DAY}) {
  const auth = {auth: true};
  const validFilm = n => Number.isSafeInteger(n) && n !== 0 && Math.abs(n) <= 1e9;
  const blocked = async (db, a, b) => !!(await db.prepare(
    'SELECT 1 FROM blocks WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)'
  ).bind(a, b, b, a).first());

  const membership = async (db, roomId, uid) => db.prepare(
    `SELECT r.*, rm.role, rm.going FROM rooms r
     JOIN room_members rm ON rm.room = r.id AND rm.uid = ?
     JOIN users host ON host.id = r.uid AND host.banned = 0
     WHERE r.id = ?`
  ).bind(uid, roomId).first();

  async function detail(db, roomId, u) {
    const r = await membership(db, roomId, u.id);
    if (!r) return null;
    const isHost = r.uid === u.id || isOwner(u.username);
    const [members, picks, votes, remarks] = await Promise.all([
      db.prepare(`SELECT rm.uid, rm.role, rm.going, rm.joined, x.username, x.name, x.av
        FROM room_members rm JOIN users x ON x.id = rm.uid
        WHERE rm.room = ? AND x.banned = 0 ORDER BY (rm.role = 'host') DESC, rm.joined ASC`).bind(roomId).all(),
      db.prepare(`SELECT p.id, p.film, p.title, p.year, p.note, p.at, x.username, x.name,
        (SELECT COUNT(*) FROM room_votes v WHERE v.pick = p.id) AS votes
        FROM room_picks p JOIN users x ON x.id = p.uid
        WHERE p.room = ? ORDER BY votes DESC, p.at ASC`).bind(roomId).all(),
      db.prepare('SELECT pick FROM room_votes WHERE room = ? AND uid = ?').bind(roomId, u.id).first(),
      db.prepare(`SELECT m.id, m.note, m.spoiler, m.at, x.username, x.name, x.av
        FROM room_remarks m JOIN users x ON x.id = m.uid
        WHERE m.room = ? AND x.banned = 0
          AND NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.a = ? AND b.b = m.uid) OR (b.a = m.uid AND b.b = ?))
        ORDER BY m.at ASC LIMIT 200`).bind(roomId, u.id, u.id).all(),
    ]);
    return {
      room: {
        id: r.id, code: r.code, title: r.title, note: r.note, status: r.status,
        film: r.film, starts: r.starts, talk: r.talk, at: r.at,
        role: r.role, going: !!r.going, isHost, myVote: votes ? votes.pick : 0,
      },
      members: (members.results || []).map(m => ({
        uid: m.uid, username: m.username, name: m.name || '', av: m.av || 0,
        role: m.role, going: !!m.going, self: m.uid === u.id,
      })),
      picks: (picks.results || []).map(p => ({
        id: p.id, film: p.film, title: p.title, year: p.year || 0, note: p.note || '',
        votes: p.votes || 0, by: p.name || p.username, username: p.username,
      })),
      remarks: (remarks.results || []).map(m => ({
        id: m.id, note: m.note, spoiler: !!m.spoiler, at: m.at,
        username: m.username, name: m.name || '', av: m.av || 0,
        canDelete: m.username === u.username || isHost,
      })),
    };
  }

  // List only rooms the signed-in user belongs to
  on('GET', '/api/rooms', async (req, env, u) => {
    const rows = (await env.DB.prepare(
      `SELECT r.id, r.title, r.note, r.status, r.film, r.starts, r.talk, r.at, rm.role, rm.going,
        host.username AS host_user, host.name AS host_name,
        (SELECT COUNT(*) FROM room_members m WHERE m.room = r.id) AS members,
        (SELECT COUNT(*) FROM room_picks p WHERE p.room = r.id) AS picks
       FROM room_members rm
       JOIN rooms r ON r.id = rm.room
       JOIN users host ON host.id = r.uid AND host.banned = 0
       WHERE rm.uid = ?
       ORDER BY (r.status = 'closed') ASC, r.at DESC LIMIT 60`
    ).bind(u.id).all()).results || [];
    return json({rooms: rows.map(r => ({
      id: r.id, title: r.title, note: r.note, status: r.status, film: r.film,
      starts: r.starts, talk: r.talk, at: r.at, role: r.role, going: !!r.going,
      host: r.host_name || r.host_user, members: r.members || 0, picks: r.picks || 0,
    }))});
  }, auth);

  // Create a private room
  on('POST', '/api/rooms', async (req, env, u) => {
    if (await limited(env.DB, 'room:' + u.id, 10, DAY)) return fail('slow', 429);
    const b = await body(req, 4000);
    const title = clean1(b.title, 120);
    const note = cleanNote(b.note || '', 600);
    if (!title) return fail('title', 400);
    const code = inviteCode(), now = Date.now();
    const row = await env.DB.prepare(
      'INSERT INTO rooms (uid, code, title, note, status, at) VALUES (?, ?, ?, ?, ?, ?) RETURNING id'
    ).bind(u.id, code, title, note, 'open', now).first();
    await env.DB.prepare(
      'INSERT INTO room_members (room, uid, role, going, joined) VALUES (?, ?, ?, 1, ?)'
    ).bind(row.id, u.id, 'host', now).run();
    return json(await detail(env.DB, row.id, u), 201);
  }, auth);

  // Join a private room by invite code
  on('POST', '/api/rooms/join', async (req, env, u) => {
    if (await limited(env.DB, 'rjoin:' + u.id, 20, 15 * 60e3)) return fail('slow', 429);
    const b = await body(req, 1000);
    const code = String(b.code || '').trim().toLowerCase();
    if (!/^[a-f0-9]{12,32}$/.test(code)) return fail('invite', 404);
    const room = await env.DB.prepare(
      'SELECT r.* FROM rooms r JOIN users h ON h.id = r.uid AND h.banned = 0 WHERE r.code = ?'
    ).bind(code).first();
    if (!room || room.status === 'closed') return fail('invite', 404);
    if (await blocked(env.DB, u.id, room.uid)) return fail('invite', 404);
    const count = (await env.DB.prepare('SELECT COUNT(*) AS n FROM room_members WHERE room = ?').bind(room.id).first())?.n || 0;
    const already = await env.DB.prepare('SELECT 1 FROM room_members WHERE room = ? AND uid = ?').bind(room.id, u.id).first();
    if (!already) {
      if (count >= 40) return fail('full', 409);
      await env.DB.prepare(
        'INSERT INTO room_members (room, uid, role, going, joined) VALUES (?, ?, ?, 1, ?)'
      ).bind(room.id, u.id, 'member', Date.now()).run();
    }
    return json(await detail(env.DB, room.id, u));
  }, auth);

  // Read a single room (members only — 404 for non-members)
  on('GET', '/api/rooms/([0-9]+)', async (req, env, u, m) => {
    const d = await detail(env.DB, +m[1], u);
    return d ? json(d) : fail('none', 404);
  }, auth);

  // Room actions: nominate, vote, rsvp, remark, delete_remark, lock, close, reopen, rotate_invite, remove_member, leave, delete
  on('POST', '/api/rooms/([0-9]+)', async (req, env, u, m) => {
    const roomId = +m[1];
    const r = await membership(env.DB, roomId, u.id);
    if (!r) return fail('none', 404);
    const isHost = r.uid === u.id || isOwner(u.username);
    const b = await body(req, 4000);
    const action = String(b.action || '');
    const now = Date.now();

    if (action === 'nominate') {
      if (r.status === 'closed') return fail('closed', 409);
      if (await limited(env.DB, 'rpick:' + u.id, 30, DAY)) return fail('slow', 429);
      const film = +b.film, title = clean1(b.title, 160), year = Math.max(0, Math.min(2100, +b.year || 0));
      const note = cleanNote(b.note || '', 240);
      if (!validFilm(film) || !title) return fail('film', 400);
      const n = (await env.DB.prepare('SELECT COUNT(*) AS n FROM room_picks WHERE room = ?').bind(roomId).first())?.n || 0;
      if (n >= 12) return fail('limit', 409);
      await env.DB.prepare(
        'INSERT OR IGNORE INTO room_picks (room, uid, film, title, year, note, at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).bind(roomId, u.id, film, title, year, note, now).run();
      return json(await detail(env.DB, roomId, u));
    }

    if (action === 'vote') {
      if (r.status === 'closed') return fail('closed', 409);
      const pick = +b.pick;
      const exists = await env.DB.prepare('SELECT id FROM room_picks WHERE id = ? AND room = ?').bind(pick, roomId).first();
      if (!exists) return fail('pick', 404);
      await env.DB.prepare(
        'INSERT INTO room_votes (room, pick, uid) VALUES (?, ?, ?) ON CONFLICT(room, uid) DO UPDATE SET pick = excluded.pick'
      ).bind(roomId, pick, u.id).run();
      return json(await detail(env.DB, roomId, u));
    }

    if (action === 'rsvp') {
      const going = b.going ? 1 : 0;
      await env.DB.prepare('UPDATE room_members SET going = ? WHERE room = ? AND uid = ?').bind(going, roomId, u.id).run();
      return json(await detail(env.DB, roomId, u));
    }

    if (action === 'remark') {
      if (r.status === 'closed') return fail('closed', 409);
      if (await limited(env.DB, 'rrem:' + u.id, 60, 15 * 60e3)) return fail('slow', 429);
      const note = cleanNote(b.note || '', 1500);
      if (!note) return fail('note', 400);
      await env.DB.prepare(
        'INSERT INTO room_remarks (room, uid, note, spoiler, at) VALUES (?, ?, ?, ?, ?)'
      ).bind(roomId, u.id, note, b.spoiler ? 1 : 0, now).run();
      return json(await detail(env.DB, roomId, u), 201);
    }

    if (action === 'delete_remark') {
      const rid = +b.id;
      const row = await env.DB.prepare('SELECT id, uid FROM room_remarks WHERE id = ? AND room = ?').bind(rid, roomId).first();
      if (!row) return fail('none', 404);
      if (row.uid !== u.id && !isHost) return fail('forbidden', 403);
      await env.DB.prepare('DELETE FROM room_remarks WHERE id = ?').bind(rid).run();
      return json(await detail(env.DB, roomId, u));
    }

    if (action === 'leave') {
      if (r.uid === u.id) return fail('host', 400);
      await env.DB.batch([
        env.DB.prepare('DELETE FROM room_votes WHERE room = ? AND uid = ?').bind(roomId, u.id),
        env.DB.prepare('DELETE FROM room_members WHERE room = ? AND uid = ?').bind(roomId, u.id),
      ]);
      return json({ok: true});
    }

    // Host-only moderation & scheduling actions
    if (!isHost) return fail('forbidden', 403);

    if (action === 'lock') {
      const film = +b.film || 0;
      if (film && !validFilm(film)) return fail('film', 400);
      const starts = Math.max(0, +b.starts || 0);
      const talk = Math.max(0, +b.talk || (starts ? starts + 2 * 3600e3 : 0));
      await env.DB.prepare(
        "UPDATE rooms SET status = 'locked', film = ?, starts = ?, talk = ? WHERE id = ?"
      ).bind(film, starts, talk, roomId).run();
      return json(await detail(env.DB, roomId, u));
    }

    if (action === 'close' || action === 'reopen') {
      const next = action === 'close' ? 'closed' : (r.film ? 'locked' : 'open');
      await env.DB.prepare('UPDATE rooms SET status = ? WHERE id = ?').bind(next, roomId).run();
      return json(await detail(env.DB, roomId, u));
    }

    if (action === 'rotate_invite') {
      await env.DB.prepare('UPDATE rooms SET code = ? WHERE id = ?').bind(inviteCode(), roomId).run();
      return json(await detail(env.DB, roomId, u));
    }

    if (action === 'remove_member') {
      const target = String(b.username || '').trim().toLowerCase();
      const member = await env.DB.prepare('SELECT id FROM users WHERE username = ?').bind(target).first();
      if (!member || member.id === r.uid) return fail('member', 400);
      await env.DB.batch([
        env.DB.prepare('DELETE FROM room_votes WHERE room = ? AND uid = ?').bind(roomId, member.id),
        env.DB.prepare('DELETE FROM room_members WHERE room = ? AND uid = ?').bind(roomId, member.id),
      ]);
      return json(await detail(env.DB, roomId, u));
    }

    if (action === 'delete') {
      await env.DB.prepare('DELETE FROM rooms WHERE id = ?').bind(roomId).run();
      return json({ok: true, deleted: true});
    }

    return fail('action', 400);
  }, auth);
}
