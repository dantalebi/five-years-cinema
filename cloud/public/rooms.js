// Private Film Rooms UI: invite-only gatherings with film nomination, voting,
// screening schedule + calendar export, spoiler-protected discussion, and host moderation.
function fxRooms(CS, redraw) {
  const U = fxCat, esc = U.esc;
  const L = (en, fa) => typeof fxLocale !== 'undefined' ? fxLocale.t(en, fa) : en;
  let list = null, current = null, roomId = 0, busy = false, err = '', note = '';
  let pickQuery = '', pickNote = '', showCreate = false, showJoin = false, revealSpoilers = new Set();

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

  const statusLabel = s => s === 'locked' ? 'Screening set' : s === 'closed' ? 'Closed' : 'Open for picks';

  const filmOf = tm => {
    const C = U.get();
    if (!C || !tm) return null;
    return C.byTm?.get(tm) || C.films?.find(f => f.tm === tm) || null;
  };

  function icsDownload(room, filmTitle) {
    if (!room.starts) return;
    const stamp = ms => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    const end = room.talk && room.talk > room.starts ? room.talk + 3600e3 : room.starts + 3 * 3600e3;
    const lines = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//TVC15//Film Rooms//EN', 'BEGIN:VEVENT',
      'UID:tvc15-room-' + room.id + '@tvc15',
      'DTSTAMP:' + stamp(Date.now()),
      'DTSTART:' + stamp(room.starts),
      'DTEND:' + stamp(end),
      'SUMMARY:' + (filmTitle ? `${filmTitle} — ${room.title}` : room.title).replace(/[\r\n]/g, ' '),
      'DESCRIPTION:Private TVC15 Film Room: ' + location.origin + '/rooms/' + room.id,
      'END:VEVENT', 'END:VCALENDAR',
    ].join('\r\n');
    const blob = new Blob([lines], {type: 'text/calendar;charset=utf-8'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `tvc15-room-${room.id}.ics`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }

  async function loadList() {
    if (!list) busy = true; err = '';
    const r = await req('/api/rooms');
    busy = false;
    if (r.ok) list = r.j.rooms || []; else if (!list) err = 'Could not load Film Rooms.';
    redraw();
  }

  async function loadRoom(id) {
    busy = true; err = ''; current = null;
    if (!U.get() && ['idle', 'loading'].includes(U.status())) U.load().then(() => redraw(), () => {});
    const r = await req('/api/rooms/' + id);
    busy = false;
    if (r.ok) current = r.j;
    else err = r.status === 404 ? 'This Film Room is private or no longer available.' : 'Could not load this Film Room.';
    redraw();
  }

  async function joinCode(code) {
    busy = true; err = ''; note = '';
    const r = await req('/api/rooms/join', 'POST', {code});
    busy = false;
    if (r.ok && r.j.room) {
      current = r.j; roomId = r.j.room.id; list = null;
      fxNav.replace('/rooms/' + roomId);
      note = 'Joined the room.';
    } else {
      err = r.j.error === 'full' ? 'This room has reached its member limit.' : 'That invite link is invalid or closed.';
    }
    redraw();
  }

  function open(path) {
    err = ''; note = '';
    const jm = path.match(/^\/rooms\/join\/([a-f0-9]{12,32})$/i);
    if (jm) { roomId = 0; current = null; joinCode(jm[1]); return; }
    const rm = path.match(/^\/rooms\/(\d+)$/);
    if (rm) { roomId = +rm[1]; loadRoom(roomId); return; }
    roomId = 0; current = null; loadList();
  }

  function indexView() {
    const sc = typeof fxSiteContent !== 'undefined' ? fxSiteContent.page('rooms', L('Film Rooms', 'نشست‌های خصوصی'), 'Private, invite-only gatherings to nominate films, vote together, and talk after the credits.') : {title: 'Film Rooms', intro: 'Private, invite-only gatherings to nominate films, vote together, and talk after the credits.'};
    let h = `<header class="fx-head rm-head"><div class="fx-hrow"><h1 class="fx-h1">${esc(sc.title)}</h1>
      <div class="fx-row"><button type="button" class="fx-btn primary" data-rm-toggle="create">New room</button>
      <button type="button" class="fx-btn" data-rm-toggle="join">Join with invite</button></div></div>
      <p class="fx-muted">${esc(sc.intro)}</p></header>`;
    h += `<nav class="ct-tabs ct-hub-tabs" aria-label="Community">
      <a class="ct-tab" href="/discuss">${L('Discussions', 'گفتگوها')}</a>
      <a class="ct-tab" href="/discuss?screenings=1">${L('Screenings', 'اکران‌ها')}</a>
      <a class="ct-tab" href="/clubs">${L('Clubs', 'کلوب‌ها')}</a>
      <a class="ct-tab active" href="/rooms">${L('Rooms', 'نشست‌های خصوصی')}</a>
      <a class="ct-tab" href="/activity/people">${L('Members', 'اعضا')}</a>
    </nav>`;
    if (err) h += `<p class="fx-note bad" role="alert">${esc(err)}</p>`;
    if (showCreate) {
      h += `<form class="rm-panel" data-rm-create><h2>Start a private room</h2>
        <label class="fx-field"><span>Room title</span><input name="title" required maxlength="120" placeholder="Friday night neo-noir" dir="auto"></label>
        <label class="fx-field"><span>Host note (optional)</span><textarea name="note" rows="2" maxlength="600" placeholder="Under two hours, something wintry or nocturnal." dir="auto"></textarea></label>
        <div class="fx-row"><button type="submit" class="fx-btn primary" ${busy ? 'disabled' : ''}>Create room</button><button type="button" class="fx-btn" data-rm-toggle="create">Cancel</button></div></form>`;
    }
    if (showJoin) {
      h += `<form class="rm-panel" data-rm-join><h2>Join a Film Room</h2>
        <label class="fx-field"><span>Invite code or link</span><input name="code" required placeholder="Paste invite link or code" dir="ltr"></label>
        <div class="fx-row"><button type="submit" class="fx-btn primary" ${busy ? 'disabled' : ''}>Join room</button><button type="button" class="fx-btn" data-rm-toggle="join">Cancel</button></div></form>`;
    }
    if (busy && !list) return h + '<p class="fx-muted">Loading rooms…</p>';
    if (!list || !list.length) {
      return h + `<div class="fx-blank"><p class="fx-muted"><strong>No private rooms yet.</strong>Create a room and share its invite link with friends to nominate films, vote on tonight’s screening, and discuss privately.</p></div>`;
    }
    h += `<ul class="rm-list">${list.map(r => `<li><a class="rm-card" href="/rooms/${r.id}" data-app>
      <div class="rm-card-top"><b dir="auto">${esc(r.title)}</b><span class="rm-status rm-st-${esc(r.status)}">${esc(statusLabel(r.status))}</span></div>
      ${r.note ? `<p class="rm-note" dir="auto">${esc(r.note)}</p>` : ''}
      <div class="rm-meta">Hosted by ${esc(r.host)} · ${r.members} ${r.members === 1 ? 'member' : 'members'} · ${r.picks} ${r.picks === 1 ? 'pick' : 'picks'}${r.starts ? ' · ' + esc(fmtDate(r.starts)) : ''}</div>
    </a></li>`).join('')}</ul>`;
    return h;
  }

  function roomView() {
    if (busy && !current) return `<header class="fx-head"><a class="fx-link fx-bk" href="/rooms" data-app>← Film Rooms</a><h1 class="fx-h1">Film Room</h1></header><p class="fx-muted">Loading room…</p>`;
    if (!current) return `<header class="fx-head"><a class="fx-link fx-bk" href="/rooms" data-app>← Film Rooms</a><h1 class="fx-h1">Film Room</h1></header><p class="fx-note bad">${esc(err || 'Room unavailable.')}</p>`;
    const {room, members, picks, remarks} = current;
    const inviteUrl = `${location.origin}/rooms/join/${room.code}`;
    const totalVotes = picks.reduce((s, p) => s + p.votes, 0);
    const chosen = room.film ? (picks.find(p => p.film === room.film) || filmOf(room.film)) : null;
    const chosenTitle = chosen ? (chosen.title || chosen.t || '') : '';
    const chosenHref = room.film ? fxNav.film({tm: room.film, t: chosenTitle}) : '';

    // Search catalogue suggestions for nominating
    const C = U.get();
    const matches = (pickQuery.trim().length >= 2 && C?.films)
      ? C.films.filter(f => f.tm > 0 && f.t.toLowerCase().includes(pickQuery.trim().toLowerCase())).slice(0, 6)
      : [];

    let h = `<header class="fx-head rm-head">
      <div class="fx-hrow"><a class="fx-link fx-bk" href="/rooms" data-app>← Film Rooms</a><span class="rm-status rm-st-${esc(room.status)}">${esc(statusLabel(room.status))}</span></div>
      <div class="fx-hrow"><h1 class="fx-h1" dir="auto">${esc(room.title)}</h1>
      <div class="fx-row"><button type="button" class="fx-btn" data-rm-copy="${esc(inviteUrl)}">Copy invite link</button>
      ${room.isHost ? `<button type="button" class="fx-btn" data-rm-act="${room.status === 'closed' ? 'reopen' : 'close'}">${room.status === 'closed' ? 'Reopen' : 'Close room'}</button>` : `<button type="button" class="fx-btn" data-rm-act="leave">Leave</button>`}
      </div></div>
      ${room.note ? `<p class="fx-muted" dir="auto">${esc(room.note)}</p>` : ''}
      ${note ? `<p class="fx-note ok" role="status">${esc(note)}</p>` : ''}
      ${err ? `<p class="fx-note bad" role="alert">${esc(err)}</p>` : ''}
    </header>`;

    // Selected screening banner
    let left = '';
    if (room.film && chosenTitle) {
      left += `<section class="rm-feature"><div class="fx-eye">Selected for screening</div>
        <h2><a href="${esc(chosenHref)}" data-app>${esc(chosenTitle)}</a>${chosen?.year || chosen?.y ? ` <span class="fx-y">${chosen.year || chosen.y}</span>` : ''}</h2>
        ${room.starts ? `<p class="rm-when">Starts ${esc(fmtDate(room.starts))}${room.talk ? ` · Discussion ${esc(fmtDate(room.talk))}` : ''}</p>` : ''}
        <div class="fx-row"><a class="fx-btn" href="${esc(chosenHref)}" data-app>Open film page</a>
        ${room.starts ? `<button type="button" class="fx-btn" data-rm-ics>Add to calendar (.ics)</button>` : ''}</div></section>`;
    }

    // Nominations & Voting
    left += `<section class="rm-sec"><div class="fx-cardh"><h2>Film selection &amp; voting</h2><span class="fx-muted">${picks.length} / 12 picks · ${totalVotes} ${totalVotes === 1 ? 'vote' : 'votes'}</span></div>`;
    if (picks.length) {
      left += `<ul class="rm-picks">${picks.map(p => {
        const pct = totalVotes ? Math.round((p.votes / totalVotes) * 100) : 0;
        const voted = room.myVote === p.id;
        return `<li class="rm-pick${room.film === p.film ? ' rm-winner' : ''}">
          <div class="rm-pick-top"><div><a class="fx-film" href="${esc(fxNav.film({tm: p.film, t: p.title, y: p.year}))}" data-app>${esc(p.title)}</a>${p.year ? ` <span class="fx-y">${p.year}</span>` : ''}
          <div class="rm-meta">Nominated by ${esc(p.by)}${p.note ? ' — ' + esc(p.note) : ''}</div></div>
          <div class="fx-row"><span class="rm-vcount">${p.votes} ${p.votes === 1 ? 'vote' : 'votes'}</span>
          ${room.status !== 'closed' ? `<button type="button" class="fx-btn${voted ? ' primary' : ''}" data-rm-vote="${p.id}" aria-pressed="${voted}">${voted ? 'Voted ✓' : 'Vote'}</button>` : ''}
          ${room.isHost && room.status !== 'closed' ? `<button type="button" class="fx-btn" data-rm-lock="${p.film}">Select</button>` : ''}</div></div>
          <span class="st-mv-bar" aria-hidden="true"><i style="width:${pct}%"></i></span></li>`;
      }).join('')}</ul>`;
    } else {
      left += `<p class="fx-muted">No films nominated yet. Search the catalogue below to suggest the first title.</p>`;
    }

    if (room.status !== 'closed' && picks.length < 12) {
      left += `<div class="rm-nom">
        <label class="fx-field"><span>Nominate a film from the catalogue</span>
        <input type="search" data-rm-q value="${esc(pickQuery)}" placeholder="Search title (e.g. Close-Up, After Hours)" dir="auto"></label>
        <input type="text" data-rm-pnote value="${esc(pickNote)}" maxlength="240" placeholder="Optional short pitch for the group" dir="auto">
        ${matches.length ? `<ul class="rm-results">${matches.map(f => `<li><span><b>${esc(f.t)}</b> <span class="fx-y">${f.y || ''}</span></span>
          <button type="button" class="fx-btn" data-rm-add="${f.tm}" data-rm-t="${esc(f.t)}" data-rm-y="${f.y || 0}">Nominate</button></li>`).join('')}</ul>` : ''}
      </div>`;
    }
    left += `</section>`;

    // Discussion with spoiler protection
    left += `<section class="rm-sec"><h2>Discussion</h2>`;
    if (remarks.length) {
      left += `<ul class="rm-remarks">${remarks.map(m => {
        const hidden = m.spoiler && !revealSpoilers.has(m.id);
        return `<li><div class="rm-rtop"><b>${esc(m.name || m.username)}</b> <span class="rm-meta">@${esc(m.username)} · ${esc(fmtDate(m.at))}</span>
          ${m.canDelete ? `<button type="button" class="fx-link" data-rm-del="${m.id}">Delete</button>` : ''}</div>
          ${hidden ? `<p class="rm-sp">Spoiler hidden. <button type="button" class="fx-link" data-rm-reveal="${m.id}">Reveal</button></p>` : `<p class="rm-rbody" dir="auto">${esc(m.note)}</p>`}</li>`;
      }).join('')}</ul>`;
    } else {
      left += `<p class="fx-muted">Nothing here yet. Share a note before or after the film.</p>`;
    }
    if (room.status !== 'closed') {
      left += `<form class="rm-reply" data-rm-remark>
        <textarea name="note" rows="3" maxlength="1500" required placeholder="Add a note for the room…" dir="auto"></textarea>
        <div class="fx-row"><label class="rm-chk"><input type="checkbox" name="spoiler"> Contains spoilers</label>
        <button type="submit" class="fx-btn primary" ${busy ? 'disabled' : ''}>Post note</button></div></form>`;
    }
    left += `</section>`;

    // Right sidebar: Attendance, Schedule (host), Members & Moderation
    let right = `<aside class="rm-side">
      <section class="rm-box"><h3>Attendance</h3>
        <button type="button" class="fx-btn${room.going ? ' primary' : ''}" data-rm-rsvp="${room.going ? '0' : '1'}">${room.going ? 'Going ✓' : 'Mark as going'}</button>
        <p class="rm-meta">${members.filter(m => m.going).length} of ${members.length} attending</p></section>
      <section class="rm-box"><h3>Members (${members.length})</h3>
        <ul class="rm-members">${members.map(m => `<li><a href="/u/${esc(m.username)}" data-app>${esc(m.name || m.username)}</a>
          <span class="rm-meta">${m.role === 'host' ? 'Host' : (m.going ? 'Going' : 'Maybe')}</span>
          ${room.isHost && !m.self && m.role !== 'host' ? `<button type="button" class="fx-link" data-rm-kick="${esc(m.username)}">Remove</button>` : ''}</li>`).join('')}</ul></section>`;
    if (room.isHost) {
      right += `<section class="rm-box"><h3>Host controls</h3>
        <form class="rm-sched" data-rm-sched>
          <label class="fx-field"><span>Screening time (optional)</span><input type="datetime-local" name="starts"></label>
          <button type="submit" class="fx-btn">Update schedule</button>
        </form>
        <div class="fx-row"><button type="button" class="fx-btn" data-rm-act="rotate_invite">Reset invite link</button>
        <button type="button" class="fx-btn fx-danger" data-rm-act="delete">Delete room</button></div></section>`;
    }
    right += `</aside>`;

    return h + `<div class="rm-layout"><div class="rm-main">${left}</div>${right}</div>`;
  }

  return {
    id: 'rooms', label: {en: 'Film Rooms', fa: 'Film Rooms'},
    open,
    path: () => roomId ? '/rooms/' + roomId : '/rooms',
    view: () => roomId ? roomView() : indexView(),
    async click(b) {
      if (b.dataset.rmToggle === 'create') { showCreate = !showCreate; showJoin = false; redraw(); return true; }
      if (b.dataset.rmToggle === 'join') { showJoin = !showJoin; showCreate = false; redraw(); return true; }
      if (b.dataset.rmCopy) {
        try { await navigator.clipboard.writeText(b.dataset.rmCopy); note = 'Invite link copied.'; } catch { note = b.dataset.rmCopy; }
        redraw(); return true;
      }
      if (b.hasAttribute('data-rm-ics') && current?.room) {
        const chosen = current.picks.find(p => p.film === current.room.film);
        icsDownload(current.room, chosen ? chosen.title : ''); return true;
      }
      if (b.dataset.rmReveal) { revealSpoilers.add(+b.dataset.rmReveal); redraw(); return true; }
      if (b.dataset.rmAdd) {
        const r = await req('/api/rooms/' + roomId, 'POST', {action: 'nominate', film: +b.dataset.rmAdd, title: b.dataset.rmT, year: +b.dataset.rmY, note: pickNote});
        if (r.ok) { current = r.j; pickQuery = ''; pickNote = ''; note = 'Film nominated.'; } else err = 'Could not nominate that film.';
        redraw(); return true;
      }
      if (b.dataset.rmVote) {
        const r = await req('/api/rooms/' + roomId, 'POST', {action: 'vote', pick: +b.dataset.rmVote});
        if (r.ok) { current = r.j; note = 'Vote saved.'; }
        redraw(); return true;
      }
      if (b.dataset.rmLock) {
        const r = await req('/api/rooms/' + roomId, 'POST', {action: 'lock', film: +b.dataset.rmLock, starts: current?.room?.starts || 0});
        if (r.ok) { current = r.j; note = 'Selected for screening.'; }
        redraw(); return true;
      }
      if (b.dataset.rmRsvp !== undefined) {
        const r = await req('/api/rooms/' + roomId, 'POST', {action: 'rsvp', going: b.dataset.rmRsvp === '1'});
        if (r.ok) current = r.j;
        redraw(); return true;
      }
      if (b.dataset.rmDel) {
        const r = await req('/api/rooms/' + roomId, 'POST', {action: 'delete_remark', id: +b.dataset.rmDel});
        if (r.ok) current = r.j;
        redraw(); return true;
      }
      if (b.dataset.rmKick) {
        const r = await req('/api/rooms/' + roomId, 'POST', {action: 'remove_member', username: b.dataset.rmKick});
        if (r.ok) { current = r.j; note = 'Member removed.'; }
        redraw(); return true;
      }
      if (b.dataset.rmAct) {
        const act = b.dataset.rmAct;
        const r = await req('/api/rooms/' + roomId, 'POST', {action: act});
        if (r.ok) {
          if (act === 'delete' || act === 'leave') { roomId = 0; current = null; fxNav.open('/rooms', 'replace'); return true; }
          current = r.j;
          note = act === 'rotate_invite' ? 'Invite link reset.' : act === 'close' ? 'Room closed.' : 'Room reopened.';
        }
        redraw(); return true;
      }
      return false;
    },
    input(el) {
      if (el.hasAttribute('data-rm-q')) { pickQuery = el.value; redraw(); return true; }
      if (el.hasAttribute('data-rm-pnote')) { pickNote = el.value; return true; }
      return false;
    },
    async submit(form) {
      if (form.hasAttribute('data-rm-create')) {
        const fd = new FormData(form);
        busy = true; err = ''; redraw();
        const r = await req('/api/rooms', 'POST', {title: fd.get('title'), note: fd.get('note')});
        busy = false;
        if (r.ok && r.j.room) {
          current = r.j; roomId = r.j.room.id; showCreate = false; list = null;
          fxNav.open('/rooms/' + roomId);
        } else { err = 'Could not create room.'; redraw(); }
        return true;
      }
      if (form.hasAttribute('data-rm-join')) {
        const raw = String(new FormData(form).get('code') || '').trim();
        const m = raw.match(/([a-f0-9]{12,32})$/i);
        if (!m) { err = 'Enter a valid invite code or link.'; redraw(); return true; }
        await joinCode(m[1]);
        return true;
      }
      if (form.hasAttribute('data-rm-remark')) {
        const fd = new FormData(form);
        const r = await req('/api/rooms/' + roomId, 'POST', {action: 'remark', note: fd.get('note'), spoiler: !!fd.get('spoiler')});
        if (r.ok) { current = r.j; form.reset(); } else err = 'Could not post note.';
        redraw(); return true;
      }
      if (form.hasAttribute('data-rm-sched')) {
        const val = new FormData(form).get('starts');
        const ms = val ? Date.parse(String(val)) : 0;
        const r = await req('/api/rooms/' + roomId, 'POST', {action: 'lock', film: current?.room?.film || 0, starts: Number.isFinite(ms) ? ms : 0});
        if (r.ok) { current = r.j; note = 'Schedule updated.'; }
        redraw(); return true;
      }
      return false;
    },
  };
}
