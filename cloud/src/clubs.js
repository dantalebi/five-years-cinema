// Persistent Cinema Clubs UI: private/listed clubs, roles (owner/moderator/member),
// recurring screenings, shared film collections, and spoiler-safe discussions.
function fxClubs(CS, redraw) {
  const U = fxCat, esc = U.esc;
  const L = (en, fa) => typeof fxLocale !== 'undefined' ? fxLocale.t(en, fa) : en;
  let data = null, current = null, clubId = 0, busy = false, err = '', note = '';
  let showCreate = false, showJoin = false, filmQuery = '', scrDate = '', revealSpoilers = new Set();

  const req = async (path, method = 'GET', body = null) => {
    const init = {method, credentials: 'same-origin', headers: {}};
    if (body) { init.headers['content-type'] = 'application/json'; init.body = JSON.stringify(body); }
    const r = await fetch(path, init);
    const j = await r.json().catch(() => ({}));
    return {ok: r.ok, status: r.status, j};
  };

  const fmtDate = ms => {
    if (!ms) return '';
    try { return new Intl.DateTimeFormat('en-GB', {weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}).format(new Date(ms)); }
    catch { return ''; }
  };

  async function loadList() {
    if (!data) busy = true; err = '';
    const r = await req('/api/clubs');
    busy = false;
    if (r.ok) data = r.j; else if (!data) err = 'Could not load Cinema Clubs.';
    redraw();
  }

  async function loadClub(id) {
    busy = true; err = ''; current = null;
    if (!U.get() && ['idle', 'loading'].includes(U.status())) U.load().then(() => redraw(), () => {});
    const r = await req('/api/clubs/' + id);
    busy = false;
    if (r.ok) current = r.j;
    else err = r.status === 404 ? 'This club is private or no longer available.' : 'Could not load this club.';
    redraw();
  }

  async function joinCode(code) {
    busy = true; err = ''; note = '';
    const r = await req('/api/clubs/join', 'POST', {code});
    busy = false;
    if (r.ok && r.j.club) {
      current = r.j; clubId = r.j.club.id; data = null;
      fxNav.replace('/clubs/' + clubId);
      note = 'Joined the club.';
    } else err = 'That invite link is invalid or unavailable.';
    redraw();
  }

  function open(path) {
    err = ''; note = '';
    const jm = path.match(/^\/clubs\/join\/([a-f0-9]{12,32})$/i);
    if (jm) { clubId = 0; current = null; joinCode(jm[1]); return; }
    const cm = path.match(/^\/clubs\/(\d+)$/);
    if (cm) { clubId = +cm[1]; loadClub(clubId); return; }
    clubId = 0; current = null; loadList();
  }

  function card(c, isListed) {
    return `<li><a class="rm-card" href="/clubs/${c.id}" data-app>
      <div class="rm-card-top"><b dir="auto">${esc(c.name)}</b>
      <span class="rm-status${c.visibility === 'listed' ? ' rm-st-open' : ''}">${c.visibility === 'listed' ? 'Listed' : 'Private'}</span></div>
      ${c.note ? `<p class="rm-note" dir="auto">${esc(c.note)}</p>` : ''}
      <div class="rm-meta">${c.members} ${c.members === 1 ? 'member' : 'members'} · ${c.films} ${c.films === 1 ? 'film' : 'films'}${c.role ? ' · ' + esc(c.role) : isListed ? ' · Open to join' : ''}</div>
    </a></li>`;
  }

  function indexView() {
    const sc = typeof fxSiteContent !== 'undefined' ? fxSiteContent.page('clubs', L('Cinema Clubs', 'کلوب‌ها'), 'Persistent communities with recurring screenings, shared film collections, and ongoing conversation.') : {title: 'Cinema Clubs', intro: 'Persistent communities with recurring screenings, shared film collections, and ongoing conversation.'};
    let h = `<header class="fx-head rm-head"><div class="fx-hrow"><h1 class="fx-h1">${esc(sc.title)}</h1>
      <div class="fx-row"><button type="button" class="fx-btn primary" data-cl-toggle="create">New club</button>
      <button type="button" class="fx-btn" data-cl-toggle="join">Join with invite</button></div></div>
      <p class="fx-muted">${esc(sc.intro)}</p></header>`;
    h += `<nav class="ct-tabs ct-hub-tabs" aria-label="Community">
      <a class="ct-tab" href="/discuss">${L('Discussions', 'گفتگوها')}</a>
      <a class="ct-tab" href="/discuss?screenings=1">${L('Screenings', 'اکران‌ها')}</a>
      <a class="ct-tab active" href="/clubs">${L('Clubs', 'کلوب‌ها')}</a>
      <a class="ct-tab" href="/rooms">${L('Rooms', 'نشست‌های خصوصی')}</a>
      <a class="ct-tab" href="/activity/people">${L('Members', 'اعضا')}</a>
    </nav>`;
    if (err) h += `<p class="fx-note bad" role="alert">${esc(err)}</p>`;
    if (showCreate) {
      h += `<form class="rm-panel" data-cl-create><h2>Start a Cinema Club</h2>
        <label class="fx-field"><span>Club name</span><input name="name" required maxlength="100" placeholder="Taipei After Dark" dir="auto"></label>
        <label class="fx-field"><span>Description (optional)</span><textarea name="note" rows="2" maxlength="600" placeholder="Monthly screenings of Taiwanese, Japanese, and Hong Kong cinema." dir="auto"></textarea></label>
        <label class="fx-field"><span>Visibility</span><select name="visibility" data-cfg><option value="private">Private (invite only)</option><option value="listed">Listed (visible to members)</option></select></label>
        <div class="fx-row"><button type="submit" class="fx-btn primary" ${busy ? 'disabled' : ''}>Create club</button><button type="button" class="fx-btn" data-cl-toggle="create">Cancel</button></div></form>`;
    }
    if (showJoin) {
      h += `<form class="rm-panel" data-cl-join><h2>Join a Cinema Club</h2>
        <label class="fx-field"><span>Invite code or link</span><input name="code" required placeholder="Paste invite link or code" dir="ltr"></label>
        <div class="fx-row"><button type="submit" class="fx-btn primary" ${busy ? 'disabled' : ''}>Join club</button><button type="button" class="fx-btn" data-cl-toggle="join">Cancel</button></div></form>`;
    }
    if (busy && !data) return h + '<p class="fx-muted">Loading clubs…</p>';
    const mine = data?.mine || [], listed = data?.listed || [];
    h += `<section class="rm-sec"><h2>Your clubs</h2>${mine.length ? `<ul class="rm-list">${mine.map(c => card(c, false)).join('')}</ul>` : '<p class="fx-muted">You have not joined a club yet. Start one above or use an invite link.</p>'}</section>`;
    if (listed.length) h += `<section class="rm-sec"><h2>Discover listed clubs</h2><ul class="rm-list">${listed.map(c => card(c, true)).join('')}</ul></section>`;
    return h;
  }

  function clubView() {
    if (busy && !current) return `<header class="fx-head"><a class="fx-link fx-bk" href="/clubs" data-app>← Cinema Clubs</a><h1 class="fx-h1">Cinema Club</h1></header><p class="fx-muted">Loading club…</p>`;
    if (!current) return `<header class="fx-head"><a class="fx-link fx-bk" href="/clubs" data-app>← Cinema Clubs</a><h1 class="fx-h1">Cinema Club</h1></header><p class="fx-note bad">${esc(err || 'Club unavailable.')}</p>`;
    const {club, members, films, screenings, posts} = current;
    const inviteUrl = club.code ? `${location.origin}/clubs/join/${club.code}` : '';
    const C = U.get();
    const matches = (club.canMod && filmQuery.trim().length >= 2 && C?.films)
      ? C.films.filter(f => f.tm > 0 && f.t.toLowerCase().includes(filmQuery.trim().toLowerCase())).slice(0, 6)
      : [];

    let h = `<header class="fx-head rm-head">
      <div class="fx-hrow"><a class="fx-link fx-bk" href="/clubs" data-app>← Cinema Clubs</a>
      <span class="rm-status${club.visibility === 'listed' ? ' rm-st-open' : ''}">${club.visibility === 'listed' ? 'Listed' : 'Private'}</span></div>
      <div class="fx-hrow"><h1 class="fx-h1" dir="auto">${esc(club.name)}</h1>
      <div class="fx-row">
      ${!club.isMember && club.visibility === 'listed' ? `<button type="button" class="fx-btn primary" data-cl-act="join_listed">Join club</button>` : ''}
      ${inviteUrl ? `<button type="button" class="fx-btn" data-cl-copy="${esc(inviteUrl)}">Copy invite link</button>` : ''}
      ${club.isMember && !club.isOwner ? `<button type="button" class="fx-btn" data-cl-act="leave">Leave</button>` : ''}
      </div></div>
      ${club.note ? `<p class="fx-muted" dir="auto">${esc(club.note)}</p>` : ''}
      ${note ? `<p class="fx-note ok" role="status">${esc(note)}</p>` : ''}
      ${err ? `<p class="fx-note bad" role="alert">${esc(err)}</p>` : ''}
    </header>`;

    let left = `<section class="rm-sec"><h2>Recurring screenings</h2>
      ${screenings.length ? `<ul class="rm-picks">${screenings.map(s => `<li class="rm-pick">
        <div class="rm-pick-top"><div><a class="fx-film" href="${esc(fxNav.film({tm: s.film, t: s.title, y: s.year}))}" data-app>${esc(s.title)}</a>${s.year ? ` <span class="fx-y">${s.year}</span>` : ''}
        <div class="rm-meta">${esc(fmtDate(s.starts))}${s.note ? ' — ' + esc(s.note) : ''}</div></div>
        ${club.canMod ? `<button type="button" class="fx-link" data-cl-rmscr="${s.id}">Remove</button>` : ''}</div></li>`).join('')}</ul>`
        : '<p class="fx-muted">No screenings scheduled yet.</p>'}</section>`;

    left += `<section class="rm-sec"><h2>Shared collection (${films.length})</h2>
      ${films.length ? `<ul class="rm-picks">${films.map(f => `<li class="rm-pick">
        <div class="rm-pick-top"><div><a class="fx-film" href="${esc(fxNav.film({tm: f.film, t: f.title, y: f.year}))}" data-app>${esc(f.title)}</a>${f.year ? ` <span class="fx-y">${f.year}</span>` : ''}
        <div class="rm-meta">Added by ${esc(f.by)}${f.note ? ' — ' + esc(f.note) : ''}</div></div>
        ${club.canMod ? `<button type="button" class="fx-link" data-cl-rmfilm="${f.id}">Remove</button>` : ''}</div></li>`).join('')}</ul>`
        : '<p class="fx-muted">No films in the shared collection yet.</p>'}`;
    if (club.canMod) {
      left += `<div class="rm-nom">
        <label class="fx-field"><span>Add film or schedule screening</span>
        <input type="search" data-cl-q value="${esc(filmQuery)}" placeholder="Search catalogue title" dir="auto"></label>
        <label class="fx-field"><span>Optional screening time</span><input type="datetime-local" data-cl-date value="${esc(scrDate)}"></label>
        ${matches.length ? `<ul class="rm-results">${matches.map(f => `<li><span><b>${esc(f.t)}</b> <span class="fx-y">${f.y || ''}</span></span>
          <div class="fx-row"><button type="button" class="fx-btn" data-cl-addfilm="${f.tm}" data-cl-t="${esc(f.t)}" data-cl-y="${f.y || 0}">Add to collection</button>
          <button type="button" class="fx-btn" data-cl-addscr="${f.tm}" data-cl-t="${esc(f.t)}" data-cl-y="${f.y || 0}">Schedule</button></div></li>`).join('')}</ul>` : ''}
      </div>`;
    }
    left += `</section>`;

    left += `<section class="rm-sec"><h2>Club discussion</h2>
      ${posts.length ? `<ul class="rm-remarks">${posts.map(p => {
        const hidden = p.spoiler && !revealSpoilers.has(p.id);
        return `<li><div class="rm-rtop"><b>${esc(p.name || p.username)}</b> <span class="rm-meta">@${esc(p.username)} · ${esc(fmtDate(p.at))}</span>
          ${p.canDelete ? `<button type="button" class="fx-link" data-cl-delpost="${p.id}">Delete</button>` : ''}</div>
          ${hidden ? `<p class="rm-sp">Spoiler hidden. <button type="button" class="fx-link" data-cl-reveal="${p.id}">Reveal</button></p>` : `<p class="rm-rbody" dir="auto">${esc(p.note)}</p>`}</li>`;
      }).join('')}</ul>` : '<p class="fx-muted">No discussions yet. Start the first thread for your club.</p>'}
      ${club.isMember ? `<form class="rm-reply" data-cl-post>
        <textarea name="note" rows="3" maxlength="1500" required placeholder="Share a thought, programme note, or question…" dir="auto"></textarea>
        <div class="fx-row"><label class="rm-chk"><input type="checkbox" name="spoiler"> Contains spoilers</label>
        <button type="submit" class="fx-btn primary">Post</button></div></form>` : ''}</section>`;

    let right = `<aside class="rm-side">
      <section class="rm-box"><h3>Members (${members.length})</h3>
        <ul class="rm-members">${members.map(m => `<li><a href="/u/${esc(m.username)}" data-app>${esc(m.name || m.username)}</a>
          <div class="fx-row"><span class="rm-meta">${esc(m.role)}</span>
          ${club.isOwner && !m.self && m.role !== 'owner' ? `<button type="button" class="fx-link" data-cl-role="${esc(m.username)}" data-cl-next="${m.role === 'moderator' ? 'member' : 'moderator'}">${m.role === 'moderator' ? 'Demote' : 'Make mod'}</button>` : ''}
          ${club.canMod && !m.self && m.role !== 'owner' ? `<button type="button" class="fx-link" data-cl-kick="${esc(m.username)}">Remove</button>` : ''}</div></li>`).join('')}</ul></section>`;
    if (club.isOwner) {
      right += `<section class="rm-box"><h3>Owner controls</h3>
        <div class="fx-row"><button type="button" class="fx-btn" data-cl-act="rotate_invite">Reset invite link</button>
        <button type="button" class="fx-btn fx-danger" data-cl-act="delete">Delete club</button></div></section>`;
    }
    right += `</aside>`;

    return h + `<div class="rm-layout"><div class="rm-main">${left}</div>${right}</div>`;
  }

  return {
    id: 'clubs', label: {en: 'Cinema Clubs', fa: 'Cinema Clubs'},
    open,
    path: () => clubId ? '/clubs/' + clubId : '/clubs',
    view: () => clubId ? clubView() : indexView(),
    async click(b) {
      if (b.dataset.clToggle === 'create') { showCreate = !showCreate; showJoin = false; redraw(); return true; }
      if (b.dataset.clToggle === 'join') { showJoin = !showJoin; showCreate = false; redraw(); return true; }
      if (b.dataset.clCopy) {
        try { await navigator.clipboard.writeText(b.dataset.clCopy); note = 'Invite link copied.'; } catch { note = b.dataset.clCopy; }
        redraw(); return true;
      }
      if (b.dataset.clReveal) { revealSpoilers.add(+b.dataset.clReveal); redraw(); return true; }
      if (b.dataset.clAddfilm) {
        const r = await req('/api/clubs/' + clubId, 'POST', {action: 'add_film', film: +b.dataset.clAddfilm, title: b.dataset.clT, year: +b.dataset.clY});
        if (r.ok) { current = r.j; filmQuery = ''; note = 'Added to collection.'; }
        redraw(); return true;
      }
      if (b.dataset.clAddscr) {
        const ms = scrDate ? Date.parse(scrDate) : Date.now() + 7 * 86400e3;
        const r = await req('/api/clubs/' + clubId, 'POST', {action: 'add_screening', film: +b.dataset.clAddscr, title: b.dataset.clT, year: +b.dataset.clY, starts: ms});
        if (r.ok) { current = r.j; filmQuery = ''; scrDate = ''; note = 'Screening scheduled.'; }
        redraw(); return true;
      }
      if (b.dataset.clRmfilm) { const r = await req('/api/clubs/' + clubId, 'POST', {action: 'remove_film', id: +b.dataset.clRmfilm}); if (r.ok) current = r.j; redraw(); return true; }
      if (b.dataset.clRmscr) { const r = await req('/api/clubs/' + clubId, 'POST', {action: 'remove_screening', id: +b.dataset.clRmscr}); if (r.ok) current = r.j; redraw(); return true; }
      if (b.dataset.clDelpost) { const r = await req('/api/clubs/' + clubId, 'POST', {action: 'delete_post', id: +b.dataset.clDelpost}); if (r.ok) current = r.j; redraw(); return true; }
      if (b.dataset.clRole) {
        const r = await req('/api/clubs/' + clubId, 'POST', {action: 'set_role', username: b.dataset.clRole, role: b.dataset.clNext});
        if (r.ok) { current = r.j; note = 'Role updated.'; }
        redraw(); return true;
      }
      if (b.dataset.clKick) {
        const r = await req('/api/clubs/' + clubId, 'POST', {action: 'remove_member', username: b.dataset.clKick});
        if (r.ok) { current = r.j; note = 'Member removed.'; }
        redraw(); return true;
      }
      if (b.dataset.clAct) {
        const act = b.dataset.clAct;
        const r = await req('/api/clubs/' + clubId, 'POST', {action: act});
        if (r.ok) {
          if (act === 'delete' || act === 'leave') { clubId = 0; current = null; fxNav.open('/clubs', 'replace'); return true; }
          if (act === 'join_listed') { current = r.j; note = 'Welcome to the club.'; }
          else { current = r.j; note = act === 'rotate_invite' ? 'Invite link reset.' : ''; }
        }
        redraw(); return true;
      }
      return false;
    },
    input(el) {
      if (el.hasAttribute('data-cl-q')) { filmQuery = el.value; redraw(); return true; }
      if (el.hasAttribute('data-cl-date')) { scrDate = el.value; return true; }
      return false;
    },
    async submit(form) {
      if (form.hasAttribute('data-cl-create')) {
        const fd = new FormData(form);
        const r = await req('/api/clubs', 'POST', {name: fd.get('name'), note: fd.get('note'), visibility: fd.get('visibility')});
        if (r.ok && r.j.club) { current = r.j; clubId = r.j.club.id; showCreate = false; data = null; fxNav.open('/clubs/' + clubId); }
        else { err = 'Could not create club.'; redraw(); }
        return true;
      }
      if (form.hasAttribute('data-cl-join')) {
        const m = String(new FormData(form).get('code') || '').trim().match(/([a-f0-9]{12,32})$/i);
        if (!m) { err = 'Enter a valid invite code or link.'; redraw(); return true; }
        await joinCode(m[1]);
        return true;
      }
      if (form.hasAttribute('data-cl-post')) {
        const fd = new FormData(form);
        const r = await req('/api/clubs/' + clubId, 'POST', {action: 'post', note: fd.get('note'), spoiler: !!fd.get('spoiler')});
        if (r.ok) { current = r.j; form.reset(); }
        redraw(); return true;
      }
      return false;
    },
  };
}
