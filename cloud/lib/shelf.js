// One versioned binding per film and scope. No guest text, image bytes or draft fields.
export function shelfRoutes({on, admin, auth, json, fail, body, throttled, text, catalogue, checkImage}) {
  const validId=n=>Number.isSafeInteger(n)&&n!==0&&Math.abs(n)<=1e9;
  const setting=(scope,tm)=>'shelf-art:'+scope+':'+tm;
  const route='/editorial/shelf-art';
  async function allowed(db,scope,films) {
    if(scope==='after')return true;
    const match=/^(\d{1,12})-([a-z0-9-]{1,60})$/.exec(scope);
    if(!match)return false;
    const item=await db.prepare("SELECT films FROM editorial WHERE id=? AND slug=? AND status='published'")
      .bind(+match[1],match[2]).first();
    if(!item)return false;
    const ids=new Set(JSON.parse(item.films).map(row=>row.tm));
    return films.every(id=>ids.has(id));
  }
  on('GET','/api'+route,async (req,env)=>{
    const params=new URL(req.url).searchParams;
    const ids=[...new Set((params.get('films')||'').split(',').map(Number))];
    const scope=params.get('scope');
    if(!ids.every(validId)||ids.length>60)return fail('selection',400);
    if(!await allowed(env.DB,scope,ids))return fail('none',404);
    // Keep each query under D1's bound parameter limit.
    const rows=await Promise.all(['global',scope].map(async name=>{
      const keys=ids.map(id=>setting(name,id));
      const {results}=await env.DB.prepare('SELECT v FROM settings WHERE k IN ('+keys.map(()=>'?').join(',')+')')
        .bind(...keys).all();
      return results.map(({v})=>JSON.parse(v));
    }));
    return json({bindings:rows.flat()});
  },auth);
  on('POST','/api/admin'+route,admin(async (req,env,user)=>{
    const input=await body(req,4000);
    if(await throttled(env.DB,user))return fail('slow',429);
    const {scope,tm,version,action}=input||{};
    if(!validId(tm)||!Number.isSafeInteger(version)||version<0||typeof scope!=='string')return fail('selection',400);
    if(scope!=='global'&&!await allowed(env.DB,scope,[tm]))return fail('none',404);
    const {ids}=await catalogue(env.ASSETS,req.url);
    if(!ids.has(tm))return fail('film-unavailable',400);
    let edition=null;
    if(action==='publish'){
      const e=input.edition||{};
      const credit=text(e.credit,160);
      if(input.cleared!==true||!credit)return fail('rights',400);
      const colour=s=>typeof s==='string'&&/^#[a-f0-9]{6}$/i.test(s);
      const within=(v,l,h)=>Number.isInteger(v)&&v>=l&&v<=h;
      const path=s=>typeof s==='string'&&/^\/[A-Za-z0-9_-]{1,100}\.(?:jpg|png|webp)$/.test(s);
      if(!path(e.poster)||(e.back!=='Credits'&&!path(e.back))||!colour(e.ink)||!colour(e.paper)
        ||!['Book','Condensed','Wide','Italic'].includes(e.type)||!['Cloth','Gloss','Matte','Satin'].includes(e.stock)
        ||!within(e.x,0,100)||!within(e.y,0,100)||!within(e.zoom,100,150)
        ||!within(e.thick*1000,80,136)||!within(e.ratio*1000,610,747))return fail('jacket',400);
      await checkImage(env,tm,e.poster,'posters',e.back==='Credits'?'':e.back);
      const {poster,back,ink,paper,type,stock,x,y,zoom,thick,ratio}=e;
      edition={poster,back,ink,paper,type,stock,x,y,zoom,thick,ratio,credit,front:'Curated'};
    }else if(action!=='remove')return fail('action',400);
    const result={scope,tm,version:version+1,edition};
    const saved=await env.DB.prepare(`INSERT INTO settings (k,v) SELECT ?,? WHERE ?=0 OR EXISTS
      (SELECT 1 FROM settings WHERE k=?)
      ON CONFLICT(k) DO UPDATE SET v=excluded.v WHERE json_extract(settings.v,'$.version')=?
      RETURNING k`).bind(setting(scope,tm),JSON.stringify(result),version,setting(scope,tm),version).first();
    return saved?json(result):fail('version',409);
  }),auth);
}
