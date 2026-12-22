// Your account, in Settings. ui(part) draws one part where Settings puts it: 'summary' (who you're signed in as, at the
// top of Settings), 'picture' (your profile picture, in Profile), 'blocked' (in Privacy), 'security' (password, recovery
// key, the devices you're signed in on), 'signout', 'delete' (in Account).
// fxAccount(CloudSync) → {ui(part), click(button, render), submit(form, render), about()}: the app passes its clicks and
// form submissions through.
function fxAccount(CS, o) {
  o = o || {};
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const st = {sessions: null, blocks: null, note: {}, rk: '', rkAsk: false, mail: false, emAsk: '', emVals: {}, outWarn: false, allWarn: false, delSure: false, busy: '', menu: false};
  const pic = (u, n, a, size) => typeof fxAvatar === 'function' ? fxAvatar(u, n, a, size) : '';
  let loadedAt = 0;
  const ago = ms => {
    const m = Math.max(0, (Date.now() - ms) / 6e4);
    if (m < 5) return 'active now';
    if (m < 60) return 'active ' + Math.round(m) + ' minutes ago';
    if (m < 1440) { const h = Math.round(m / 60); return 'active ' + h + (h === 1 ? ' hour ago' : ' hours ago'); }
    const d = Math.round(m / 1440); return d === 1 ? 'active yesterday' : d < 30 ? 'active ' + d + ' days ago' : 'last active ' + new Intl.DateTimeFormat('en-US', {month: 'short', day: 'numeric', year: 'numeric'}).format(new Date(ms));
  };
  function device(ua) {
    ua = String(ua || '');
    const b = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\/|FxiOS/.test(ua) ? 'Firefox' : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : ua ? 'A browser' : 'Unknown device';
    const os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Macintosh|Mac OS X/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /CrOS/.test(ua) ? 'Chromebook' : /Linux/.test(ua) ? 'Linux' : '';
    return b + (os ? ' on ' + os : '');
  }
  const msg = k => st.note[k] ? `<p class="fx-note ${st.note[k][0]}">${esc(st.note[k][1])}</p>` : '';
  async function load(render) {
    if (Date.now() - loadedAt < 30e3) return;
    loadedAt = Date.now();
    const [s, b, c] = await Promise.all([CS.sessions(), CS.blocks(), CS.config ? CS.config() : {}, CS.check ? CS.check() : null]);
    if (c && c.ok) st.mail = !!c.j.mail;
    if (s.ok) st.sessions = s.j.sessions || [];
    if (b.ok) st.blocks = b.j.blocks || [];
    render();
  }
  let renderRef = null;

  // who you are, at the top of Settings
  function summary() {
    const me = CS.me() || {}, sync = CS.status ? CS.status() : {};
    const syncLine = sync.state === 'err' ? `<span class="fx-bad">${esc(sync.msg || 'Not synced')}</span>` : sync.state === 'busy' ? 'Saving…' : 'Saved to your account, in sync on all your devices';
    let h = `<section class="ac-me"><a class="ac-who" href="/u/${esc(me.username || '')}">${pic(me.username, me.name, me.av, 'l')}<span><b dir="auto">${esc(me.name || me.username || '')}</b><span>@${esc(me.username || '')}</span><small>${syncLine}</small></span><em>View profile</em></a>`;
    if (me.rk === false) h += `<p class="fx-note ac-rknote">You don’t have a recovery key yet. Without one, a forgotten password can’t be reset. <button type="button" class="fx-link" data-sset="account">Make one</button></p>`;
    return h + '</section>';
  }
  // your picture, in Profile
  function picture() {
    const me = CS.me() || {};
    const act = typeof fxAvatarEditor !== 'undefined' ? `<div class="ac-avact"><label class="fx-btn ac-file">${me.av ? 'Change picture' : 'Add a picture'}<input type="file" accept="image/*" data-ac-avfile></label><button type="button" class="fx-btn" data-ac-avstill>Use a film still</button>${me.av ? '<button type="button" class="fx-link" data-ac-avrm>Remove</button>' : ''}</div>` : '';
    return `<section class="fx-card ac-pic"><h2>Picture</h2><div class="ac-picrow">${pic(me.username, me.name, me.av, 'l')}${act}</div>${msg('av')}</section>`;
  }
  function signout() {
    let h = `<div class="ac-out"><button type="button" class="fx-btn" data-ac-out>Sign out</button>`;
    if (st.outWarn) h += `<div class="fx-note bad ac-warn"><p>Some changes on this device haven’t been saved to your account yet (you may be offline). If you sign out now, they’ll be lost.</p>
      <div class="fx-row"><button type="button" class="fx-btn" data-ac-retry>Try saving again</button><button type="button" class="fx-btn fx-danger" data-ac-outforce>Sign out anyway</button></div></div>`;
    return h + msg('out') + '</div>';
  }
  function blocked() {
    let h = `<section class="fx-card"><h2>Blocked accounts</h2><p class="fx-muted">People you block can’t follow you, react to or comment on your entries, or see your profile while they’re signed in. They aren’t told.</p>`;
    if (st.blocks === null) h += `<p class="fx-muted">Loading…</p>`;
    else if (!st.blocks.length) h += `<p class="fx-muted">You haven’t blocked anyone. To block someone, open their profile.</p>`;
    else h += `<ul class="ac-list">${st.blocks.map(b => `<li><span><b dir="auto">${esc(b.name || b.username)}</b> <span class="fx-muted">@${esc(b.username)}</span></span><button type="button" class="fx-btn" data-ac-unblock="${esc(b.username)}">Unblock</button></li>`).join('')}</ul>`;
    return h + msg('blocks') + '</section>';
  }
  function security() {
    const me = CS.me() || {};
    let h = `<section class="fx-card" id="ac-security"><h2>Password</h2>
      <details class="fx-more"${st.note.pw ? ' open' : ''}><summary>Change password</summary><form class="fx-form ac-form" data-ac-pw>
        <input type="password" name="cur" autocomplete="current-password" dir="ltr" placeholder="Current password" aria-label="Current password" required>
        <input type="password" name="next" autocomplete="new-password" minlength="8" dir="ltr" placeholder="New password (at least 8 characters)" aria-label="New password" required>
        <input type="password" name="again" autocomplete="new-password" minlength="8" dir="ltr" placeholder="New password again" aria-label="New password again" required>
        <button type="submit" class="fx-btn primary">Change password</button></form>${msg('pw')}</details>
      ${st.mail ? emailPart() : ''}<div class="ac-sub"><h3>Recovery key</h3><p class="fx-muted">If you forget your password, your username and recovery key get you back in. ${me.rk ? 'You have one.' : '<b>You don’t have one yet.</b>'} Making a new key cancels the old one.</p>`;
    if (st.rk) h += `<div class="ac-key"><code dir="ltr">${esc(st.rk)}</code><div class="fx-row"><button type="button" class="fx-btn" data-ac-copyrk>Copy</button><button type="button" class="fx-btn primary" data-ac-rkdone>I’ve saved it</button></div>
      <p class="fx-muted">Keep it somewhere safe, like your password manager. It won’t be shown again.</p></div>`;
    else if (st.rkAsk) h += `<form class="fx-form ac-form" data-ac-rk><input type="password" name="pw" autocomplete="current-password" dir="ltr" placeholder="Your password" aria-label="Your password" required><button type="submit" class="fx-btn primary">Make a recovery key</button></form>`;
    else h += `<div class="fx-row"><button type="button" class="fx-btn${me.rk ? '' : ' primary'}" data-ac-rkask>${me.rk ? 'Make a new recovery key' : 'Make a recovery key'}</button></div>`;
    h += msg('rk') + `</div><div class="ac-sub"><h3>Where you’re signed in</h3>`;
    if (st.sessions === null) h += `<p class="fx-muted">Loading…</p>`;
    else {
      h += `<ul class="ac-list">${st.sessions.map(s => `<li><span><b>${esc(device(s.ua))}</b> <span class="fx-muted">${s.current ? 'This device' : esc(ago(s.seen))}</span></span>${s.current ? '' : `<button type="button" class="fx-btn" data-ac-end="${esc(s.id)}">Sign out</button>`}</li>`).join('')}</ul>`;
      if (st.sessions.length > 1) h += `<div class="fx-row"><button type="button" class="fx-btn" data-ac-endothers>Sign out of all other devices</button></div>`;
    }
    return h + msg('sessions') + `</div></section>`;
  }
  // an email for password resets (when the site can send email): add it, confirm it by the link, change or remove it
  function emailPart() {
    const me = CS.me() || {}, v = st.emVals, has = me.email || me.emailPending;
    let h = `<div class="ac-sub" id="ac-email"><h3>Email</h3><p class="fx-muted">We use your email for verification and password resets. It never appears on your profile.</p>`;
    if (me.email) h += `<p class="ac-em"><b dir="ltr">${esc(me.email)}</b> <span class="fx-ok">Confirmed</span></p>`;
    if (me.emailPending) h += `<p class="fx-note busy">We sent a link to <b dir="ltr">${esc(me.emailPending)}</b>. Open it to confirm the address${me.email ? '; until then, reset links go to ' + esc(me.email) : ''}. Not there? Check your spam folder, or send it again.</p>`;
    if (st.emAsk === 'set') h += `<form class="fx-form ac-form" data-ac-em="set" novalidate>
      <label class="fx-field"><span>Email</span><input type="email" name="em" autocomplete="email" inputmode="email" dir="ltr" maxlength="254" required value="${esc(v.em != null ? v.em : me.emailPending || '')}"${st.emBad === 'em' ? ' aria-invalid="true"' : ''}>${st.emBad === 'em' ? msg('em').replace('<p class="fx-note bad">', '<small class="fx-ferr" role="alert">').replace(/<\/p>$/, '</small>') : ''}</label>
      <label class="fx-field"><span>Your password</span><input type="password" name="pw" autocomplete="current-password" dir="ltr" required${st.emBad === 'pw' ? ' aria-invalid="true"' : ''}>${st.emBad === 'pw' ? msg('em').replace('<p class="fx-note bad">', '<small class="fx-ferr" role="alert">').replace(/<\/p>$/, '</small>') : ''}</label>
      <div class="fx-row"><button type="submit" class="fx-btn primary">Send confirmation link</button><button type="button" class="fx-btn" data-ac-emcancel>Cancel</button></div></form>`;
    else if (st.emAsk === 'remove') h += `<form class="fx-form ac-form" data-ac-em="remove" novalidate>
      <p>Without an email, only your recovery key can reset a forgotten password.</p>
      <label class="fx-field"><span>Your password</span><input type="password" name="pw" autocomplete="current-password" dir="ltr" required${st.emBad === 'pw' ? ' aria-invalid="true"' : ''}>${st.emBad === 'pw' ? msg('em').replace('<p class="fx-note bad">', '<small class="fx-ferr" role="alert">').replace(/<\/p>$/, '</small>') : ''}</label>
      <div class="fx-row"><button type="submit" class="fx-btn fx-danger">Remove email</button><button type="button" class="fx-btn" data-ac-emcancel>Cancel</button></div></form>`;
    else h += `<div class="fx-row">${has ? `<button type="button" class="fx-btn" data-ac-emset>${me.emailPending ? 'Send again or change' : 'Change email'}</button><button type="button" class="fx-btn" data-ac-emrm>Remove</button>` : `<button type="button" class="fx-btn primary" data-ac-emset>Add an email</button>`}</div>`;
    return h + (st.emBad ? '' : msg('em')) + '</div>';
  }
  function del() {
    return `<section class="fx-card"><h2>Delete your account</h2><p class="fx-muted">This deletes everything: your diary, plan, profile, follows, reactions and comments. It can’t be undone, so download your data first if you want a copy.</p>
      <div class="fx-row"><button type="button" class="fx-btn" data-dl-data>Download my data</button></div>
      <details class="fx-more"${st.delSure || st.note.del ? ' open' : ''}><summary>Delete my account</summary><form class="fx-form ac-form" data-ac-del><input type="password" name="pw" autocomplete="current-password" dir="ltr" placeholder="Your password" aria-label="Your password" required>
      <button type="submit" class="fx-btn fx-danger">${st.delSure ? 'Delete it for good' : 'Delete my account'}</button></form>${st.delSure ? '<p class="fx-note bad">This is permanent. Press the button again to delete your account.</p>' : ''}${msg('del')}</details></section>`;
  }
  const siteName = () => (typeof FY_CONFIG !== 'undefined' && FY_CONFIG.siteName) || 'TVC15';
  function ui(part, render) {
    if (render) renderRef = render;
    if ((part === 'blocked' || part === 'security') && renderRef) load(renderRef);
    return {summary, picture, blocked, security, signout, delete: del}[part] ? {summary, picture, blocked, security, signout, delete: del}[part]() : '';
  }

  async function click(b, render) {
    const d = b.dataset;
    if (b.hasAttribute('data-ac-menu')) { if (!menuTo(!st.menu)) render(); return true; }
    if (b.hasAttribute('data-ac-avstill')) { const v = await fxAvatarEditor.stills(); if (v != null) { st.note.av = ['ok', 'Picture saved.']; render(); typeof fxOSD === 'function' && fxOSD('Picture saved'); } return true; }
    if (b.hasAttribute('data-ac-avrm')) { const r = await CS.removeAvatar(); st.note.av = r.ok ? null : ['bad', CS.say(r.code)]; render(); return true; }
    if (b.hasAttribute('data-ac-out') || b.hasAttribute('data-ac-retry')) {
      st.note.out = null; b.disabled = true; st.menu = false;
      const r = await CS.disconnect();
      if (r === 'unsynced') { st.outWarn = true; render(); if (o.toSettings) o.toSettings(); }
      else if (r) { st.note.out = ['bad', r]; render(); if (typeof fxOSD === 'function') fxOSD('Couldn’t sign out'); if (o.toSettings) o.toSettings(); }  // said where it can be read, with the reason
      return true;
    }
    if (b.hasAttribute('data-ac-outforce')) { await CS.disconnect({force: true}); return true; }
    if (d.acUnblock) {
      const r = await CS.block(d.acUnblock, false);
      if (r.ok) st.blocks = (st.blocks || []).filter(x => x.username !== d.acUnblock); else st.note.blocks = ['bad', CS.say(r.code)];
      render(); return true;
    }
    if (b.hasAttribute('data-ac-emset') || b.hasAttribute('data-ac-emrm')) {
      st.emAsk = b.hasAttribute('data-ac-emset') ? 'set' : 'remove'; st.emVals = {}; st.emBad = ''; st.note.em = null; render();
      const i = document.querySelector('form[data-ac-em] input'); if (i) i.focus(); return true;
    }
    if (b.hasAttribute('data-ac-emcancel')) { st.emAsk = ''; st.emVals = {}; st.emBad = ''; st.note.em = null; render(); return true; }
    if (b.hasAttribute('data-ac-rkask')) { st.rkAsk = true; st.note.rk = null; render(); const i = document.querySelector('form[data-ac-rk] input'); if (i) i.focus(); return true; }
    if (b.hasAttribute('data-ac-copyrk')) { (navigator.clipboard ? navigator.clipboard.writeText(st.rk) : Promise.reject()).then(() => { b.textContent = 'Copied'; }, () => {}); return true; }
    if (b.hasAttribute('data-ac-rkdone')) { st.rk = ''; st.note.rk = ['ok', 'Recovery key saved.']; render(); return true; }
    if (d.acEnd) {
      const r = await CS.endSession(d.acEnd);
      if (r.ok) st.sessions = (st.sessions || []).filter(s => s.id !== d.acEnd); else st.note.sessions = ['bad', CS.say(r.code)];
      render(); return true;
    }
    if (b.hasAttribute('data-ac-endothers')) {
      const r = await CS.endSession('others');
      if (r.ok) { st.sessions = (st.sessions || []).filter(s => s.current); st.note.sessions = ['ok', 'Signed out of every other device.']; } else st.note.sessions = ['bad', CS.say(r.code)];
      render(); return true;
    }
    return false;
  }
  async function submit(f, render) {
    if (f.hasAttribute('data-ac-pw')) {
      const cur = f.elements.cur.value, nx = f.elements.next.value, again = f.elements.again.value;
      if (nx.length < 8) { st.note.pw = ['bad', 'The new password needs at least 8 characters.']; render(); return true; }
      if (nx !== again) { st.note.pw = ['bad', 'The two new passwords don’t match.']; render(); return true; }
      st.note.pw = ['busy', 'Changing…']; render();
      const r = await CS.changePassword(cur, nx);
      st.note.pw = r ? ['bad', r] : ['ok', 'Password changed. Your other devices will need to sign in again.'];
      loadedAt = 0; render(); return true;
    }
    if (f.hasAttribute('data-ac-em')) {
      const mode = f.dataset.acEm, em = f.elements.em ? f.elements.em.value.trim() : '', pw = f.elements.pw.value;
      st.emVals = {em}; st.emBad = '';
      const focus = () => { const i = document.querySelector('form[data-ac-em] [aria-invalid="true"]'); if (i) i.focus(); };
      if (mode === 'set' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) { st.emBad = 'em'; st.note.em = ['bad', CS.say('email')]; render(); focus(); return true; }
      if (!pw) { st.emBad = 'pw'; st.note.em = ['bad', 'Type your password to confirm it’s you.']; render(); focus(); return true; }
      st.note.em = ['busy', mode === 'set' ? 'Sending…' : 'Removing…']; render();
      const r = mode === 'set' ? await CS.email.set(em, pw) : await CS.email.remove(pw);
      if (r) { const c = CS.errCode(); st.emBad = c === 'wrong' ? 'pw' : c === 'email' || c === 'emailtaken' ? 'em' : ''; st.note.em = ['bad', r]; render(); focus(); return true; }
      st.emAsk = ''; st.emVals = {}; st.note.em = mode === 'set' ? null : ['ok', 'Email removed.']; render(); return true;
    }
    if (f.hasAttribute('data-ac-rk')) {
      st.note.rk = ['busy', 'Making a new key…']; render();
      const r = await CS.newRecoveryKey(f.elements.pw.value);
      if (r.err) st.note.rk = ['bad', r.err]; else { st.rk = r.rk; st.rkAsk = false; st.note.rk = null; }
      render(); return true;
    }
    if (f.hasAttribute('data-ac-del')) {
      if (!st.delSure) { st.delSure = true; const v = f.elements.pw.value; render(); const i = document.querySelector('form[data-ac-del] input'); if (i) i.value = v; return true; }
      st.note.del = ['busy', 'Deleting…']; render();
      const r = await CS.deleteAccount(f.elements.pw.value);
      if (r) { st.delSure = false; st.note.del = ['bad', r]; render(); }
      return true;
    }
    return false;
  }

  // ---- about the site, and what it keeps about you ----
  function about() {
    const n = esc(siteName());
    const question = (title, answer) => `<details><summary>${title}</summary><p>${answer}</p></details>`;
    return `<article class="club-guide"><header class="fx-head"><div class="fx-hrow"><button type="button" class="fx-link fx-bk" data-ac-back>Back</button></div><h1 class="fx-h1">Help and about</h1>
      <p class="dx-lede">${n} is a small film club. Members keep a film diary, share reviews and lists, and get together for screenings and discussions.</p>
      ${n === 'TVC15' ? '<p class="fx-muted">The club takes its name from “TVC 15” on David Bowie’s 1976 album <i>Station to Station</i>.</p>' : ''}</header>
      <section class="ac-doc ac-help" id="help"><h2>Joining the club</h2><div class="guide-rows">
        ${question('How do I join?', 'Membership is currently by invitation. Follow the link a member sends you, or choose <b>Sign up</b> and enter your invite code. You’ll need a username and password. No email address is required.')}
        ${question('Can I invite a friend?', 'Open the menu under your picture and choose <b>Invite friends</b>. If you have invitations available, create a link and send it directly to your friend. Each link works once and expires in two weeks.')}
        ${question('I’ve forgotten my password. How do I get back in?', 'Choose <b>Log in → Forgot password?</b> and use your username and recovery key to set a new password. Save the new key when it appears. The old one won’t work again.')}
      </div></section>
      <section class="ac-doc ac-help"><h2>Keeping a diary</h2><div class="guide-rows">
        ${question('How do I log a film or a rewatch?', 'Choose <b>+ Log</b>, find the film and enter the date you watched it. Log each viewing separately to keep a record of how your impressions have changed. Ratings and reviews are optional.')}
        ${question('Who can read my private notes?', 'Only you. Private notes sync across your devices and stay off your profile, even when you share a review.')}
        ${question('Can I remove a review without losing my rating?', 'Open the entry in <b>Diary</b>, choose <b>Edit → Remove review</b> and save. Deleting the whole entry also removes its rating and private note.')}
        ${question('Where are my films and reviews?', 'Open <b>Profile → Films</b> to see the titles you’ve watched, or <b>Reviews</b> to read what you wrote. <b>Diary</b> lists individual viewings by date.')}
        ${question('Can I import my Letterboxd diary?', 'On Letterboxd, go to <b>Settings → Data</b> and export your data. Back here, open <b>Settings → Letterboxd</b> and select the ZIP file.')}
      </div></section>
      <section class="ac-doc ac-help"><h2>What to watch next</h2><div class="guide-rows">
        ${question('Why was this film recommended to me?', 'In <b>Discover</b>, tap the line beneath a suggestion to see the connection. Choose <b>Not interested</b> to hide the film or <b>Show me less like this</b> for fewer similar picks. You can change your mind under <b>Manage hidden films</b>.')}
        ${question('Can I put together a weekly programme?', 'Choose <b>Build a plan</b> from your account menu and set your own pace. You can also save individual films to your <b>Watchlist</b> without setting a date.')}
      </div></section>
      <section class="ac-doc ac-help"><h2>Friends and discussions</h2><div class="guide-rows">
        ${question('How do I find my friends?', 'Open <b>Activity → Members</b> from your account menu. Search by username and choose <b>Follow</b>. Their shared diary entries, reviews and public list updates will appear under <b>Friends</b>.')}
        ${question('What does Following show in Community?', 'You’ll find conversations started by people you follow, along with any individual threads you’ve chosen to follow.')}
        ${question('How does a screening work?', 'In <b>Community</b>, choose <b>+ New → Schedule a screening</b>. Pick a film and a time. Screening times appear in your local time zone. Everyone watches their own copy of the film and returns to the same thread for the discussion.')}
        ${question('Who can read my comments?', 'All members can read posts and replies in <b>Community</b>. A comment on a diary entry is visible to anyone who can read that entry. Please mark spoilers in reviews.')}
      </div></section>
      <section class="ac-doc ac-help"><h2>Privacy and account settings</h2><div class="guide-rows">
        ${question('Who can see my diary?', 'Anyone with the link can see a public profile. In <b>Settings → Privacy</b>, turn off <b>Diary and ratings</b> to hide entries and reviews. This week’s films may still appear. You can hide your watchlist separately or make your entire profile private.')}
        ${question('Why is an entry missing on my other device?', 'Check the connection on the device you used to log the film. Leave the app open until it finishes syncing. Before signing out or clearing browser data, save a backup under <b>Settings → Your data</b>.')}
        ${question('How do I sign out on another device?', 'Open <b>Settings → Account</b> to see where you’re signed in. If you don’t recognise a device, sign it out and change your password.')}
      </div></section>
      <section class="ac-doc ac-help"><h2>What ${n} keeps</h2><div class="guide-rows">
        ${question('What information do you store?', 'We keep your account details, any email address you provide and a record of active sessions. We store your password and recovery key as hashes. Your diary, notes, lists, preferences, social connections, posts, reactions, poll choices and screening responses are stored so you can use them across devices.')}
        ${question('What can the site owner see?', 'The site owner can see account details such as your username, join date, last activity and usage counts. They can moderate discussions and suspend accounts. You can block a member to hide your profile from them while they’re signed in. A public link still works for signed-out visitors.')}
        ${question('Which services does the club use?', 'A cookie keeps you signed in. Cloudflare hosts the site. Your browser may request posters from TMDB and fonts from Google Fonts. If you connect Letterboxd, we read your public feed. When enabled, Resend delivers account emails.')}
        ${question('How do I download my data or delete my account?', 'In <b>Settings → Your data</b>, download a copy of your diary and settings, including private notes. Store it securely. You can also delete your account in Settings. Deletion is permanent.')}
      </div></section>
      <p class="fx-muted dx-attr">This product uses the TMDB API but is not endorsed or certified by TMDB.</p></article>`;
  }
  // a picture from this device: frame it, save it
  async function file(f, render) { const v = await fxAvatarEditor.open(f); if (v != null) { st.note.av = ['ok', 'Picture saved.']; render(); typeof fxOSD === 'function' && fxOSD('Picture saved'); } }
  // Account shortcuts. Films and reviews live on Profile.
  function corner(onSettings) {
    const me = CS.me() || {}, sync = CS.status ? CS.status() : {}, u = '/u/' + esc(me.username || '');
    const here = location.pathname.replace(/\/+$/, '') || '/';
    const item = ([href, label]) => `<a role="menuitem" href="${href}"${here === href || (href === '/' && here === '/week') ? ' aria-current="page"' : ''}>${label}</a>`;
    const yours = [[u, 'Profile'], ['/diary', 'Diary'], ['/activity', 'Activity'], [u + '/watchlist', 'Watchlist'], [u + '/lists', 'Lists'], ['/stats', 'Stats'], ['/plan/new', 'Build a plan']];
    return `<div class="av-top"><button type="button" class="av-me${onSettings ? ' on' : ''}" data-ac-menu aria-haspopup="menu" aria-expanded="${st.menu}" aria-label="Your account" title="Your account">${pic(me.username, me.name, me.av, 's')}${sync.state === 'err' ? '<i class="av-err" aria-hidden="true"></i>' : ''}</button>
      ${me.username ? `<div class="av-menu${st.menu ? ' on' : ''}" role="menu"${st.menu ? '' : ' inert'}><div class="av-mh"><b dir="auto">${esc(me.name || me.username || '')}</b><span>@${esc(me.username || '')}</span></div>
        <div class="av-mg">${yours.map(item).join('')}</div>
        <div class="av-mg av-msys">${(me.owner ? [['/admin', 'Your site']] : []).concat([['/invite', 'Invite friends'], ['/settings', 'Settings'], ['/about', 'Help and about']]).map(item).join('')}<button type="button" role="menuitem" data-ac-out>Sign out</button></div></div>` : ''}</div>`;
  }
  // the menu opens and closes in place (a class, not a redraw), so it can turn back half way; false: not on the page
  function menuTo(open) {
    st.menu = open;
    const m = document.querySelector('.av-top .av-menu'), b = document.querySelector('.av-top [data-ac-menu]');
    if (!m || !b) return false;
    m.classList.toggle('on', open); m.inert = !open; b.setAttribute('aria-expanded', String(open));
    return true;
  }
  // closed, in place; true only when the page has to be drawn again for it
  const closeMenu = () => { if (!st.menu) return false; return !menuTo(false); };
  return {ui, click, submit, about, device, corner, closeMenu, file};
}
