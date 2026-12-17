// A screening is a topic with two UTC times. The same link works before and after the film.
// Only deliberate posts go here. No diary, ratings, watchlist or profile payload is read.
export const discussionSchema = [
  `CREATE TABLE IF NOT EXISTS topics (
    id INTEGER PRIMARY KEY AUTOINCREMENT, uid INTEGER NOT NULL, kind TEXT NOT NULL, title TEXT NOT NULL, note TEXT NOT NULL,
    film INTEGER NOT NULL DEFAULT 0, starts INTEGER NOT NULL DEFAULT 0, talk INTEGER NOT NULL DEFAULT 0,
    options TEXT NOT NULL DEFAULT '[]', at INTEGER NOT NULL)`,
  'CREATE INDEX IF NOT EXISTS topics_film ON topics(film, at)',
  'CREATE INDEX IF NOT EXISTS topics_start ON topics(starts)',
  `CREATE TABLE IF NOT EXISTS remarks (id INTEGER PRIMARY KEY AUTOINCREMENT, topic INTEGER NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
    uid INTEGER NOT NULL, note TEXT NOT NULL, spoiler INTEGER NOT NULL, at INTEGER NOT NULL)`,
  'CREATE INDEX IF NOT EXISTS remarks_topic ON remarks(topic, at)',
  `CREATE TABLE IF NOT EXISTS participation (topic INTEGER NOT NULL REFERENCES topics(id) ON DELETE CASCADE, uid INTEGER NOT NULL,
    subscribed INTEGER NOT NULL DEFAULT 0, going INTEGER NOT NULL DEFAULT 0, vote INTEGER NOT NULL DEFAULT -1, PRIMARY KEY(topic, uid))`
];
export const discussionWipe = ['DELETE FROM remarks WHERE uid = ?', 'DELETE FROM participation WHERE uid = ?', 'DELETE FROM topics WHERE uid = ?'];

export function discussions({on, json, fail, body, clean1, cleanNote, limited, isOwner, DAY}) {
  const auth = {auth:true};
  const positive = n => Number.isSafeInteger(n) && n > 0;
  // Apply blocks and suspensions to the ordering, counts and poll totals as well as to posts.
  const visible = x => `${x}.banned=0 AND NOT EXISTS (
    SELECT 1 FROM blocks WHERE (a=viewer.me AND b=${x}.id) OR (b=viewer.me AND a=${x}.id))`;
  const from = `FROM topics t JOIN users x ON x.id=t.uid CROSS JOIN (SELECT ? AS me) viewer
    LEFT JOIN participation p ON p.topic=t.id AND p.uid=viewer.me WHERE ${visible('x')}`;
  const comments = `FROM remarks r JOIN users y ON y.id=r.uid WHERE r.topic=t.id AND ${visible('y')}`;
  const fields = `t.id,t.kind,t.title,t.film,t.starts,t.talk,t.at,x.username,x.name,x.av,
    p.subscribed,p.going,(SELECT COUNT(*) ${comments}) AS replies,
    (SELECT COUNT(*) ${comments} AND r.at > ?) AS recent`;
  const page = q => Math.min(100000, Math.max(0, parseInt(q.get('offset'), 10) || 0));
  const list = (db, u, where, order, limit, offset, ...args) => db.prepare(
    `SELECT ${fields} ${from} ${where} ORDER BY ${order},t.id DESC LIMIT ? OFFSET ?`
  ).bind(Date.now()-7*DAY,u.id,...args,limit,offset);

  on('GET','/api/discuss',async (req,env,u) => {
    const q = new URL(req.url).searchParams, db = env.DB, now = Date.now();
    if (q.has('home')) {
      const [next, popular] = await db.batch([
        list(db,u,'AND t.talk>=?', 't.starts ASC',1,0,now),
        list(db,u,'AND t.talk<? AND recent>0','recent DESC',3,0,now)
      ]);
      return json({next:next.results[0] || null, popular:popular.results});
    }
    const args = [];
    let where = '';
    if (q.has('following')) where += ' AND (p.subscribed=1 OR EXISTS (SELECT 1 FROM follows WHERE a=viewer.me AND b=t.uid))';
    if (q.has('film')) { where += ' AND t.film=?'; args.push(Number(q.get('film')) || -1); }
    if (q.has('screenings')) where += " AND t.kind='screening'";
    let sort = q.has('trending') ? 'recent DESC,t.at DESC' : 't.at DESC';
    // Future screenings first, soonest first, then past ones in reverse order.
    if (q.has('screenings') && !q.has('trending')) {
      sort = 'CASE WHEN t.talk>=? THEN 1 ELSE 0 END DESC, CASE WHEN t.talk>=? THEN -t.starts ELSE t.starts END DESC';
      args.push(now,now);
    }
    const {results} = await list(db,u,where,sort,21,page(q),...args).all();
    return json({topics:results.slice(0,20), more:results.length>20});
  },auth);

  on('POST','/api/discuss',async (req,env,u) => {
    const b = await body(req,8192);
    if (!b || !['discussion','screening','poll'].includes(b.kind)) return fail('kind',400);
    const title = clean1(b.title,160), note = cleanNote(b.note), now = Date.now();
    const screening = b.kind === 'screening', film = b.film || 0;
    if (!title || (film && (!positive(film) || film>1e9))) return fail('title',400);
    if (screening && (!film || !positive(b.starts) || !positive(b.talk) || b.starts<=now ||
      b.starts>now+366*DAY || b.talk<=b.starts || b.talk>b.starts+DAY)) return fail('time',400);
    let choices = [];
    if (b.kind === 'poll') {
      choices = Array.isArray(b.options) ? b.options.map(v=>clean1(v,100)).filter(Boolean) : [];
      if (choices.length<2 || choices.length>6 || new Set(choices.map(v=>v.toLowerCase())).size!==choices.length) return fail('options',400);
    }
    if (await limited(env.DB,'topics:'+u.id,12,36e5)) return fail('slow',429);
    const t = await env.DB.prepare(`INSERT INTO topics(uid,kind,title,note,film,starts,talk,options,at) VALUES (?,?,?,?,?,?,?,?,?) RETURNING id`)
      .bind(u.id,b.kind,title,note,film,screening?b.starts:0,screening?b.talk:0,JSON.stringify(choices),now).first();
    return json(t,201);
  },auth);

  on('GET','/api/discuss/([0-9]+)',async(req,env,u,m)=>{
    const id = +m[1], q = new URL(req.url).searchParams;
    const t = await env.DB.prepare(`SELECT ${fields},t.note,t.options,p.vote ${from} AND t.id=?`).bind(Date.now()-7*DAY,u.id,id).first();
    if (!t) return fail('missing',404);
    t.options = JSON.parse(t.options);
    t.canDelete = t.username===u.username || isOwner(env,u);
    const [replies,totals] = await env.DB.batch([
      env.DB.prepare(`SELECT r.id,r.at,r.note,r.spoiler,y.username,y.name,y.av FROM remarks r JOIN users y ON y.id=r.uid
        CROSS JOIN (SELECT ? AS me) viewer WHERE r.topic=? AND ${visible('y')} ORDER BY r.id ASC LIMIT 51 OFFSET ?`).bind(u.id,id,page(q)),
      env.DB.prepare(`SELECT p.vote,COUNT(*) AS n,SUM(p.going) AS attending FROM participation p JOIN users y ON y.id=p.uid
        CROSS JOIN (SELECT ? AS me) viewer WHERE p.topic=? AND ${visible('y')} GROUP BY p.vote`).bind(u.id,id)
    ]);
    t.attending = totals.results.reduce((n,x)=>n+x.attending,0);
    t.counts = t.options.map((_,i)=>totals.results.find(x=>x.vote===i)?.n || 0);
    return json({topic:t, more:replies.results.length>50, replies:replies.results.slice(0,50).map(r=>({...r,canDelete:r.username===u.username||isOwner(env,u)}))});
  },auth);

  on('POST','/api/discuss/([0-9]+)',async(req,env,u,m)=>{
    const id = +m[1], b = await body(req,8192), db = env.DB;
    const t = await db.prepare(`SELECT t.uid,t.kind,t.talk,t.options ${from} AND t.id=?`).bind(u.id,id).first();
    if (!t) return fail('missing',404);
    if (await limited(db,'participate:'+u.id,90,6e4)) return fail('slow',429);
    const action = b?.action;
    if (action==='reply') {
      const note = cleanNote(b.note);
      if (!note) return fail('empty',400);
      if (await limited(db,'remarks:'+u.id,15,6e4)) return fail('slow',429);
      const r = await db.prepare('INSERT INTO remarks(topic,uid,note,spoiler,at) VALUES(?,?,?,?,?) RETURNING id')
        .bind(id,u.id,note,b.spoiler===true?1:0,Date.now()).first();
      return json(r,201);
    }
    if (action==='delete') {
      if (positive(b.reply)) {
        const r = await db.prepare('SELECT uid FROM remarks WHERE topic=? AND id=?').bind(id,b.reply).first();
        if (!r || (r.uid!==u.id && !isOwner(env,u))) return fail('forbidden',403);
        await db.prepare('DELETE FROM remarks WHERE topic=? AND id=?').bind(id,b.reply).run();
      } else {
        if (b.reply!=null || (t.uid!==u.id && !isOwner(env,u))) return fail('forbidden',403);
        await db.prepare('DELETE FROM topics WHERE id=?').bind(id).run();
      }
      return json({ok:true});
    }
    if (!['vote','subscribed','going'].includes(action)) return fail('action',400);
    if (action==='vote' && (t.kind!=='poll' || !Number.isInteger(b.value) || b.value<0 || b.value>=JSON.parse(t.options).length)) return fail('vote',400);
    if (action==='going' && (t.kind!=='screening' || t.talk<Date.now())) return fail('time',400);
    if (action!=='vote' && typeof b.value!=='boolean') return fail('value',400);
    await db.prepare(`INSERT INTO participation(topic,uid,${action}) VALUES (?,?,?)
      ON CONFLICT(topic,uid) DO UPDATE SET ${action}=excluded.${action}`).bind(id,u.id,+b.value).run();
    return json({ok:true});
  },auth);
}
