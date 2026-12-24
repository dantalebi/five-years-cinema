// Member discussions, polls and the Cinémathèque use one feed and one permalink per conversation.
function fxDiscuss(CS, redraw) {
  const U = fxCat, esc = U.esc, base = '/discuss';
  const L = (en, fa) => typeof fxLocale !== 'undefined' ? fxLocale.t(en, fa) : en;
  const kindLabel = k => ({discussion:L('Start a discussion','آغاز گفتگو'),screening:L('Schedule a screening','ثبت اکران'),poll:L('Create a poll','ساخت نظرسنجی')})[k] || L('Start a discussion','آغاز گفتگو');
  const cache = new Map();
  let id = 0, q = new URLSearchParams(), compose = '', draft = {}, busy = false, error = '', filmRef = null, catRequested = false;
  const text = (t,opts) => new Intl.DateTimeFormat('en-GB',opts).format(new Date(t));
  const date = t => text(t,{day:'numeric',month:'short',year:'numeric'});
  const time = t => text(t,{hour:'2-digit',minute:'2-digit'});
  const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone.replaceAll('_',' ');
  const full = t => date(t)+' · '+time(t);
  const when = t => t.talk<Date.now() ? 'Past screening' : t.starts<Date.now() ? 'Now screening' : 'Upcoming screening';
  const permalink = t => base+'/'+t.id;
  const filmName = f => f.t+(f.y?' ('+f.y+')':'');
  const author = t => `<a href="/u/${esc(t.username)}">${fxAvatar(t.username,t.name,t.av,'s')}<bdi>${esc(t.name || '@'+t.username)}</bdi></a>`;
  const replies = n => n===1?'1 reply':n+' replies';
  const link = (href,label,cl='fx-link') => `<a class="${cl}" href="${esc(href)}">${label}</a>`;
  function address(patch={}) {
    const params = new URLSearchParams(q);
    for (const [key,v] of Object.entries(patch)) v ? params.set(key,v) : params.delete(key);
    return (id?'/'+id:'')+(params.size?'?'+params:'');
  }
  function load(key) {
    const was = cache.get(key);
    if (was && (was.pending || Date.now()-was.at<60000)) return was;
    const c = {pending:true,data:was?.data};
    if (cache.size>30) cache.delete(cache.keys().next().value);
    cache.set(key,c);
    CS.discuss(key).then(r=>{
      if (cache.get(key)!==c) return;
      c.at = Date.now();
      c.pending = false;
      if (r.ok) c.data = r.j;
      else c.missing = r.status===404;
      redraw();
    });
    return c;
  }
  function ticket(t) {
    const stub = t ? `<span class="ct-stub"><small>${text(t.starts,{month:'short'})}</small><b>${text(t.starts,{day:'2-digit'})}</b></span>`
      : '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4m8-4v4m-7 8h6m-3-3v6"/></svg>';
    return `<a class="club-feature ct-ticket" href="${t ? permalink(t) : base+'/new/screening'}">
      <span class="ct-main"><span class="ct-line">TVC15 Cinémathèque</span>
      <strong dir="auto">${t ? esc(t.title) : L('Host a screening', 'میزبانی یک اکران')}</strong>
      <span class="ct-by">${t ? esc((t.starts<Date.now()?'Now screening':time(t.starts))+' · Discussion '+(date(t.starts)===date(t.talk)?time(t.talk):full(t.talk))) : L('Pick a film and a time to talk it over.', 'فیلمی انتخاب کنید و زمانی برای گفتگو بگذارید.')}</span></span>
      ${stub}</a>`;
  }
  function row(t) {
    const eyebrow = t.kind==='screening' ? (t.talk<Date.now()?'Past screening':'Screening')+' · '+full(t.starts) : t.kind==='poll'?'Poll':'';
    return `<article class="ct-row">${eyebrow?`<small>${esc(eyebrow)}</small>`:''}
      ${link(permalink(t),esc(t.title),'ct-title')}
      <div class="ct-meta">${author(t)}<span>${date(t.at)}</span><span>${replies(t.replies)}</span></div></article>`;
  }
  function home() {
    const h = load('?home').data;
    return {next:h?.next && h.next.talk>=Date.now()?ticket(h.next):'',
      trending:h?.popular?.length?`<section class="fx-card hm-sec ct-trends"><div class="hm-sh"><h2>Trending Discussions</h2>${link(base+'?trending=1','More','fx-link hm-more')}</div>${h.popular.map(row).join('')}</section>`:''};
  }
  function film(f) {
    if (!f?.tm || f.tm<1) return '';
    const key = '?film='+f.tm, posts = load(key).data?.topics || [];
    return `<section class="fx-card dx-sec"><div class="hm-sh"><h2>Discussions</h2>${link(base+'/new/discussion'+key,'Start a discussion')}</div>
      ${posts.slice(0,3).map(row).join('')}${posts.length>3?link(base+key,'All discussions'):''}</section>`;
  }
  const paging = (data,size) => {
    const n = +q.get('offset') || 0;
    return `<div class="fx-row">${n ? link(base+address({offset:Math.max(0,n-size)}),'← Previous'):''}${data.more?link(base+address({offset:n+size}),'Next →'):''}</div>`;
  };
  const actions = () => Object.entries(kinds).map(([k,n])=>link(base+'/new/'+k+(q.has('film')?'?film='+q.get('film'):''),n)).join('');
  const loading = c => c.missing?'<p>This discussion is no longer available.</p>':c.pending?'<p class="fx-muted">Loading…</p>':'<p>Couldn’t load the conversation. <button class="fx-link" data-ct-retry>Try again</button></p>';
  function index() {
    const c = load(address()), d = c.data, followed = q.has('following'), screenings = q.has('screenings'), trending = q.has('trending');
    const sc = typeof fxSiteContent !== 'undefined' ? fxSiteContent.page('community', L('Community', 'انجمن')) : {title: 'Community', intro: ''};
    const navTabs = `<nav class="ct-tabs ct-hub-tabs" aria-label="Community">
      ${link(base,L('Discussions','گفتگوها'),'ct-tab'+(!screenings?' active':''))}
      ${link(base+'?screenings=1',L('Screenings','اکران‌ها'),'ct-tab'+(screenings?' active':''))}
      ${link('/clubs',L('Clubs','کلوب‌ها'),'ct-tab')}
      ${link('/rooms',L('Rooms','نشست‌های خصوصی'),'ct-tab')}
      ${link('/activity/people',L('Members','اعضا'),'ct-tab')}
    </nav>`;
    const tools = `<div class="ct-head"><h1 class="fx-h1">${esc(sc.title)}</h1><details class="ct-new"><summary class="fx-btn primary">${L('+ New', '+ جدید')}</summary><div>${actions()}</div></details></div>${sc.intro ? `<p class="fx-page-intro">${esc(sc.intro)}</p>` : ''}${navTabs}`;
    const film = q.has('film'), first = !q.has('offset') && !film;
    const sortBar = !screenings && !film ? `<nav class="ct-sort" aria-label="Sort discussions">
      ${link(base,L('Latest','تازه‌ترین'),'ct-sort-a'+(!trending&&!followed?' active':''))}
      ${link(base+'?trending=1',L('Trending','داغ‌ترین'),'ct-sort-a'+(trending&&!followed?' active':''))}
      ${link(base+'?following=1',L('Following','دنبال‌شده‌ها'),'ct-sort-a'+(followed?' active':''))}
    </nav>` : '';
    const all = d ? d.topics : [];
    const next = d && first && screenings && all[0]?.talk>Date.now() ? all[0]:null;
    const intro = film ? link(base,'All films ×') : first && screenings ? '<p class="fx-muted">Watch the film on your own, then meet here to discuss it. Times shown in '+esc(zone())+'.</p>':'';
    const empty = followed ? L('Follow a member or a discussion to see it here.', 'عضوی یا گفتگویی را دنبال کنید تا اینجا نمایش داده شود.') : film ? L('Be the first to discuss this film.', 'نخستین نفر باشید که درباره این فیلم می‌نویسد.') : screenings ? L('No screenings scheduled yet.', 'هنوز اکرانی ثبت نشده است.') : L('What stayed with you after the credits?', 'پس از تیتراژ چه چیزی در ذهنتان ماند؟');
    const main = sortBar + intro + (!d
      ? `<section class="ct-blank ct-loading">${loading(c)}</section>`
      : (next?ticket(next):'') + (all.length
        ? `<div class="ct-list">${all.filter(t=>t!==next).map(row).join('')}</div>`
        : `<section class="ct-blank"><h2>${empty}</h2><p class="fx-muted">${screenings ? L('Pick a film and a time — everyone watches their own copy, then meets here to talk.', 'فیلم و زمان را تعیین کنید؛ هر کس نسخه خودش را می‌بیند و بعد اینجا گفتگو می‌کنیم.') : L('Open a thread on a film, a director, or a movement to get the room talking.', 'درباره یک فیلم، فیلم‌ساز یا جریان سینمایی گفتگویی باز کنید.')}</p><div class="fx-row">${followed ? link('/activity/people',L('Browse members','مشاهده اعضا'),'fx-btn') : `${link(base+'/new/'+(screenings?'screening':'discussion')+(film?'?film='+q.get('film'):''),screenings?L('Schedule a screening','ثبت اکران'):L('Start a discussion','آغاز گفتگو'),'fx-btn primary')}${!screenings?link(base+'/new/poll',L('Create a poll','ساخت نظرسنجی'),'fx-btn'):''}`}</div></section>`) + paging(d,20));
    const side = `<aside class="ct-side" aria-label="Gatherings and activity">
      ${!next ? ticket(null) : ''}
      <section class="ct-side-box"><h3>${L('Ways to gather', 'راه‌های هم‌تماشایی')}</h3>
        <a class="ct-side-item" href="/clubs"><strong>${L('Cinema Clubs →', 'کلوب‌ها ←')}</strong><span>${L('Ongoing clubs with recurring screenings and shared film collections.', 'کلوب‌های دائم با اکران‌های دوره‌ای و فهرست‌های مشترک.')}</span></a>
        <a class="ct-side-item" href="/rooms"><strong>${L('Film Rooms →', 'نشست‌های خصوصی ←')}</strong><span>${L('Private, invite-only room to nominate and vote on tonight’s film.', 'نشست خصوصی با لینک دعوت برای پیشنهاد و رأی‌گیری فیلم امشب.')}</span></a>
      </section>
      <nav class="ct-side-links" aria-label="More in Community">${link('/activity',L('Friends’ activity','فعالیت دوستان'))}${link('/activity/tonight',L('Film Picker','قرعه‌ی امشب'))}${link('/activity/people',L('All members','همه اعضا'))}</nav>
    </aside>`;
    return tools + `<div class="ct-hub-grid"><div class="ct-hub-main">${main}</div>${side}</div>`;
  }
  function form() {
    const screening = compose==='screening', poll = compose==='poll';
    const field = (name,label,type='text') => `<label>${label}<input type="${type}" name="${name}" value="${esc(draft[name])}" required maxlength="160" dir="auto"></label>`;
    return `<div class="ct-head"><h1 class="fx-h1">${kinds[compose]}</h1></div>
      <form class="ct-form" data-ct-form>
      <button class="fx-btn ct-select" type="button" data-ct-pick>${filmRef?esc(filmName(filmRef))+' · Change':screening?'Choose a film':'Add a film (optional)'}</button>
      ${field('title',poll?'Question':screening?'Screening title':'Title')}
      ${screening?`<div class="ct-times">${field('starts','Film starts','datetime-local')}${field('talk','Discussion starts','datetime-local')}</div><small>Local time · ${esc(zone())}. Everyone watches their own copy.</small>`:''}
      ${poll?`<label>Choices <small>Two to six, one per line</small><textarea name="choices" dir="auto" rows="4" required maxlength="605">${esc(draft.choices)}</textarea></label>`:''}
      <label>${screening?'Programme notes':poll?'Context':'Opening remarks'} (optional)<textarea dir="auto" name="note" rows="5" maxlength="2000">${esc(draft.note)}</textarea></label>
      <small>Visible to TVC15 members, even if your diary is private. Save spoilers for the replies.</small>
      ${alertHtml()}<div class="fx-row"><button class="fx-btn primary" ${busy?'disabled':''}>${screening?'Schedule screening':poll?'Publish poll':'Post'}</button>${link(base,'Cancel')}</div></form>`;
  }
  const alertHtml = () => error?`<p role="alert" class="fx-note bad">${esc(error)}</p>`:'';
  const del = n => `<button class="fx-link ct-delete" data-ct-delete="${n||0}">Delete</button>`;
  const toggle = (k,on,a,b) => `<button class="fx-btn" data-ct-toggle="${k}" aria-pressed="${!!on}">${on?b:a}</button>`;
  function thread() {
    const c = load(address()), d = c.data;
    let h = link(base,'← Community');
    if (!d) return h+loading(c);
    const t = d.topic, screening = t.kind==='screening', f = t.film && U.find({tm:t.film});
    if (screening) h += `<header class="ct-show"><small>TVC15 Cinémathèque · ${when(t)}</small><h1 class="fx-h1" dir="auto">${esc(t.title)}</h1>
      <div>Film · ${full(t.starts)}<br>Discussion · ${full(t.talk)}</div><small>${esc(zone())} · ${t.attending} going</small></header>`;
    else h += `<h1 class="fx-h1" dir="auto">${esc(t.title)}</h1>`;
    h += `<div class="ct-meta">${author(t)}<span>${date(t.at)}</span>${t.canDelete?del():''}</div>`;
    if (t.film) h += link(fxNav.film({tm:t.film}),f && t.title!==filmName(f)?esc(filmName(f)):'View film');
    if (t.note) h += `<p class="ct-copy" dir="auto">${esc(t.note)}</p>`;
    if (t.kind==='poll') h += `<div class="ct-poll">${t.options.map((v,i)=>`<button class="fx-btn" data-ct-vote="${i}" aria-pressed="${t.vote===i}"><span dir="auto">${esc(v)}</span><b>${t.counts[i]}</b></button>`).join('')}<small>One vote per member. Select another option to change your vote.</small></div>`;
    h += `<div class="fx-row">${screening && t.talk>Date.now()?toggle('going',t.going,'Join screening','Going ✓')+'<button class="fx-link" data-ct-calendar>Add to calendar</button>':''}
      ${toggle('subscribed',t.subscribed,'Follow discussion','Following ✓')}</div>${alertHtml()}`;
    const remark = r => {
      const note = `<p class="ct-copy" dir="auto">${esc(r.note)}</p>`;
      return `<article class="ct-reply"><div class="ct-meta">${author(r)}<span>${full(r.at)}</span>${r.canDelete?del(r.id):''}</div>
        ${r.spoiler?`<details><summary>Show spoiler</summary>${note}</details>`:note}</article>`;
    };
    return h+`<section class="ct-list"><div class="hm-sh"><h2>${replies(t.replies)}</h2><button class="fx-link" data-ct-retry>Refresh</button></div>
      ${d.replies.map(remark).join('')}${paging(d,50)}</section><form class="ct-form" data-ct-form>
      <textarea dir="auto" aria-label="Reply" name="note" maxlength="2000" rows="3" required placeholder="Add a reply…">${esc(draft.note)}</textarea>
      <div class="fx-row"><label><input type="checkbox" name="spoiler" ${draft.spoiler?'checked':''}> Contains spoilers</label>
      <button class="fx-btn primary" ${busy?'disabled':''}>Post reply</button></div></form>`;
  }
  function calendar(t) {
    const stamp = n => new Date(n).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
    const url = location.origin+permalink(t);
    const event = (start,end,label) => ['BEGIN:VEVENT','UID:'+t.id+'-'+label+'@'+location.hostname,'DTSTAMP:'+stamp(Date.now()),
      'DTSTART:'+stamp(start),'DTEND:'+stamp(end),'SUMMARY:'+label+' · '+t.title.replace(/[\\;,]/g,'\\$&'),
      'URL:'+url,'DESCRIPTION:'+url,'END:VEVENT'];
    const lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//TVC15//Cinematheque//EN',...event(t.starts,t.talk,'Screening'),
      ...event(t.talk,t.talk+36e5,'Discussion'),'END:VCALENDAR',''];
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/calendar;charset=utf-8'}));
    a.download = 'TVC15-'+t.id+'.ics';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  function fail(msg) { error = msg; redraw(true); }
  async function submit(change) {
    if (busy) return;
    busy = true;
    const path = location.href;
    const r = await CS.discuss(id?'/'+id:'',change);
    busy = false;
    if (r.ok) cache.clear();
    if (location.href!==path) return;
    if (!r.ok) return fail(({time:'Check both times. The film must start in the future and the discussion within a day of the start.',
      options:'Enter two to six different choices.',slow:'Please wait a moment before posting again.',empty:'Write a reply first.'})[r.code] || 'Couldn’t save that. Check your connection and try again.');
    error = '';
    if (!id) return fxNav.open(base+'/'+r.j.id,'replace');
    if (change.action==='delete' && !change.reply) return fxNav.open(base,'replace');
    if (change.action==='reply') draft = {};
    redraw(true);
  }
  function attach(root) {
    root.addEventListener('input',e=>{
      if (!e.target.closest('[data-ct-form]')) return;
      draft[e.target.name] = e.target.type==='checkbox'?e.target.checked:e.target.value;
    });
    root.addEventListener('submit',e=>{
      if (!e.target.matches('[data-ct-form]')) return;
      e.preventDefault();
      if (id) return submit({action:'reply',note:draft.note,spoiler:draft.spoiler});
      if (compose==='screening' && !filmRef) return fail('Choose a film before scheduling the screening.');
      submit({kind:compose,film:filmRef?.tm || 0,title:draft.title,note:draft.note,
        starts:Date.parse(draft.starts),talk:Date.parse(draft.talk),options:(draft.choices||'').split('\n')});
    });
  }
  return {
    id:'discuss',hidden:true,attach,home,film,
    open(p,params) {
      id = +(p.match(/^\/discuss\/(\d+)$/)?.[1]||0);
      compose = p.match(/^\/discuss\/new\/(discussion|poll|screening)$/)?.[1] || '';
      q = new URLSearchParams();
      for (const k of ['following','screenings','trending','offset','film']) if (/^[1-9]\d{0,9}$/.test(params.get(k))) q.set(k,params.get(k));
      error = ''; draft = {}; filmRef = null;
      cache.delete(address());
    },
    view() {
      if (!U.get() && !catRequested) { catRequested=true; U.load().then(()=>redraw(),()=>{}); }
      if (compose && !filmRef && q.has('film')) filmRef=U.find({tm:+q.get('film')}) || {tm:+q.get('film'),t:'Selected film'};
      return '<div class="ct-page">'+(compose?form():id?thread():index())+'</div>';
    },
    click(b) {
      const d = b.dataset;
      if ('ctPick' in d) fxSearch(f=>{filmRef=f; if (compose==='screening') draft.title=filmName(f); redraw(true);});
      else if ('ctRetry' in d) {cache.delete(address()); redraw(true);}
      else if ('ctCalendar' in d) calendar(load(address()).data.topic);
      else if (d.ctDelete) {
        if (confirm(+d.ctDelete?'Delete this reply?':'Delete this discussion and its replies?')) submit({action:'delete',reply:+d.ctDelete || undefined});
      }
      else if (d.ctToggle) submit({action:d.ctToggle,value:b.getAttribute('aria-pressed')!=='true'});
      else if ('ctVote' in d) submit({action:'vote',value:+d.ctVote});
      else return false;
      return true;
    }
  };
}
