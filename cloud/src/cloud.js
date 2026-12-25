// The multi-user site. One page, three faces:
//   /u/<username>  a member's public profile (anyone can read it; members can follow and compare tastes)
//   /              signed out: sign in or create an account. Signed in: your own diary app, with a Friends tab.
// Everything you change goes to the site's server (CloudSync) and comes back on your other devices.
(function () {
  let root = document.getElementById('root'), FX = null, PF = null, kind = '', sig = '', busy = false;
  // The preview has the same proportions as the full-width still, even after rotation.
  function sizeBackdrop() {
    const w = innerWidth, height = w >= 1000 ? Math.min(330,innerHeight*.46) : Math.min(460,w*.48);
    document.documentElement.style.setProperty('--frame-ratio', String(w/Math.max(230,height)));
  }
  sizeBackdrop();
  window.addEventListener('resize',sizeBackdrop);
  const C = typeof FY_CONFIG !== 'undefined' ? FY_CONFIG : {};
  const S = {all: () => Store.data, set: (k, v) => Store.set(k, v)};
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const fresh = () => { if (PF) { PF.stop(); PF = null; } FX = null; const r = root.cloneNode(false); root.replaceWith(r); root = r; };
  const lang = () => typeof fxLocale !== 'undefined' ? fxLocale.get() : 'en';
  const num = n => lang() === 'fa' ? Number(n).toLocaleString('fa-IR') : Number(n).toLocaleString('en-US');
  const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim();
  if (typeof fxTune !== 'undefined' && !window.fxFetch0) {
    const f0 = window.fxFetch0 = window.fetch.bind(window);
    // (not for what happens in the background: syncing, the inbox, poster and film-detail lookups, pictures, the catalog)
    window.fetch = (u, o) => /\/api\/(sync|inbox|me|tmdb|avatar)\b|\/catalog\//.test(String(u && u.url || u)) ? f0(u, o) : fxTune.wrap(f0(u, o));
  }
  Posters.setProxy('/api/tmdb');
  // a poster the catalog already knows needs no search
  if (typeof fxCat !== 'undefined') Posters.setResolver((t, y) => { if (!fxCat.get()) return ''; const f = fxCat.find({t: String(t || ''), y: +y || 0}); return f && f.p || ''; });
  CloudSync.setLang(() => lang());
  Posters.setChosen(k => Store.data['ps:' + k] || '');

  const GT = {
    en: {
      site: C.siteName || 'Film Diary', tag: 'Log the films you see. Find the next one in a friend’s favourites or a programme of your own.', langL: 'فارسی',
      about: 'Named after “TVC 15,” David Bowie’s song about a television set that swallows people whole.',
      signin: 'Log in', signup: 'Create an account', user: 'Username', userPh: 'Letters, numbers and underscores', pass: 'Password', passNew: 'Password (at least 8 characters)', name: 'Your name', namePh: 'Shown on your profile', code: 'Invite code',
      pub: 'Public profile · Anyone can read my diary and reviews. Members can follow me.', go: 'Log in', make: 'Create account', working: 'One moment…', short: 'Your password needs at least 8 characters.',
      privacy: 'We’ll give you a recovery key when you join. Keep it safe in case you forget your password.',
      h0: 'Build your plan', p0: 'Choose how long and how many films a week, and get a schedule made for you from the Discover catalog: film history, great directors, recent films and popular favorites, mixed week by week. It leaves out what you’ve already logged.', b0: 'Build your plan',
      h1: 'Make your own list', p1: 'Search for films and add them. Your list is split into weeks, so you only ever see this week’s films.', b1: 'Start a list',
      h2: 'Start from your Letterboxd watchlist', p2: 'Export your data on letterboxd.com (Settings → Data → Export your data), then upload watchlist.csv or any list. You can bring in your full history (the .zip) from Settings later.', b2: 'Upload a .csv',
      h4: 'Coming from the old site?', p4: 'On the old site, go to Settings → Backup → “Download everything,” then choose that file here. Your diary, plan and settings all come with you.', b4: 'Choose file',
      per: 'Films per week', importing: (d, n) => 'Matching films with TMDB… ' + d + ' / ' + n, bad: 'That doesn’t look like a Letterboxd export.', nodates: 'This file has no watch dates. To bring in your history, use the .zip in Settings.',
      moving: n => 'Moving ' + n + ' entries…', moved: 'Everything’s here.', badMove: 'That file isn’t from the old site.', signOut: 'Sign out', hi: u => 'Signed in as @' + u,
      followers: n => n + (n === 1 ? ' follower' : ' followers'), following: n => n + ' following', follow: 'Follow', unfollow: 'Following', join: 'Log in to follow', mine: 'Go to my diary',
    },
    fa: {
      site: C.siteNameFa || 'TVC15', tag: 'دفترچه تماشا، آرشیو دست‌چین‌شده و نوشته‌های سینمایی.', langL: 'English',
      signin: 'ورود', signup: 'ساخت حساب', user: 'نام کاربری', userPh: 'حروف انگلیسی، عدد و _', pass: 'رمز عبور', passNew: 'رمز عبور (حداقل ۸ نویسه)', name: 'نام شما', namePh: 'نمایش در پروفایل', code: 'کد دعوت',
      pub: 'پروفایل عمومی (دیگران می‌توانند دفترچه تماشای شما را ببینند و فالوتان کنند)', go: 'ورود', make: 'ساخت حساب', working: 'لطفاً صبر کنید…', short: 'رمز عبور باید حداقل ۸ نویسه باشد.',
      privacy: 'هنگام عضویت یک کلید بازیابی دریافت می‌کنید. آن را جای امنی نگه دارید.',
      h1: 'فهرست خودتان را بسازید', p1: 'فیلم‌ها را جستجو و اضافه کنید تا برنامه‌ی هفتگی خودتان را داشته باشید.', b1: 'شروع فهرست',
      h2: 'شروع با واچ‌لیست لترباکسد', p2: 'از letterboxd.com خروجی بگیرید (Settings → Data → Export your data) و watchlist.csv را بارگذاری کنید. کل تاریخچه (فایل zip) را می‌توانید بعداً از تنظیمات وارد کنید.', b2: 'بارگذاری فایل csv',
      h4: 'از نسخه قدیمی می‌آیید؟', p4: 'در نسخه قدیمی از تنظیمات → پشتیبان فایل خروجی را دانلود و اینجا انتخاب کنید.', b4: 'انتخاب فایل',
      per: 'فیلم در هفته', importing: (d, n) => 'تطبیق فیلم‌ها با TMDB… ' + d + ' از ' + n, bad: 'این فایل شبیه خروجی لترباکسد نیست.', nodates: 'این فایل تاریخ تماشا ندارد؛ برای تاریخچه فایل zip را از تنظیمات وارد کنید.',
      moving: n => 'در حال انتقال ' + n + ' مورد…', moved: 'همه چیز منتقل شد.', badMove: 'این فایل متعلق به نسخه قدیمی نیست.', signOut: 'خروج', hi: u => 'وارد شده با @' + u,
      followers: n => n + ' دنبال‌کننده', following: n => n + ' دنبال‌شونده', follow: 'فالو', unfollow: 'فالو شده', join: 'برای فالو وارد شوید', mine: 'رفتن به دفترچه من',
    },
  };
  const T = () => GT[lang() === 'fa' ? 'fa' : 'en'];
  const shell = (inner, extra) => {
    const L = lang(), dir = L === 'fa' ? 'rtl' : 'ltr';
    document.documentElement.lang = L; document.documentElement.dir = dir;
    root.innerHTML = `<div class="fx fx-onb ${extra || ''}" dir="${dir}" lang="${L}">${inner}</div>`;
  };

  // ================= signed out =================
  let proof = null;
  let authMode = 'welcome', authNote = '', cfg = null, join = null, authVals = {}, authField = '';  // join: an invite link being used ({code, by})
  const progress = step => `<div class="join-steps" aria-label="Step ${step} of 3">${['Account','Recovery','First steps'].map((label,i)=>`<span ${i+1===step?'aria-current="step"':''} class="${i<step?'reached':''}">${label}</span>`).join('')}</div>`;
  async function authScreen() {
    fresh();
    if (!cfg || (authMode === 'up' && cfg.verification && !cfg.mail)) {
      const r = await CloudSync.config(); cfg = r.ok ? r.j : {verification:true,mail:false};
    }
    if (authMode === 'welcome' && (cfg.verification || cfg.club)) {
      const L = (en, fa) => typeof fxLocale !== 'undefined' ? fxLocale.t(en, fa) : en;
      shell(`<main class="welcome-flagship">
        <div class="wf-top">${FX_BRAND.word({h:22})}${typeof fxLocale !== 'undefined' ? fxLocale.switcherHtml() : ''}</div>
        <section class="wf-hero">
          <div class="wf-copy">
            <h1>${L('A quieter home for <em>cinema.</em>', 'خانه‌ای آرام‌تر برای <em>سینما.</em>')}</h1>
            <p>${L('Keep your personal film diary, explore 14,954 hand-indexed films by movement and era, open tactile box-set editions on The Shelf, and read essays &amp; Guest Picks.', 'دفترچه تماشای خودتان را نگه دارید، در آرشیو ۱۴٬۹۵۴ فیلمی بر اساس جریان‌ها و دوره‌ها پرسه بزنید، نسخه‌های کلکسیونی «قفسه» را ورق بزنید و جستارها و گزیده مهمان را بخوانید.')}</p>
            <div class="welcome-actions">
              <button class="fx-btn primary" data-amode="up">${L('Join TVC15', 'عضویت در TVC15')}</button>
              <button class="fx-btn" data-amode="in">${L('Log in', 'ورود')}</button>
            </div>
            <div class="wf-nums">
              <div><b>${L('14,954', '۱۴٬۹۵۴')}</b><span>${L('Curated films', 'فیلم فهرست‌شده')}</span></div>
              <div><b>${L('61', '۶۱')}</b><span>${L('Movements &amp; waves', 'جریان و موج سینمایی')}</span></div>
              <div><b>${L('153', '۱۵۳')}</b><span>${L('National cinemas', 'سینمای ملی')}</span></div>
            </div>
          </div>
          <div class="wf-art">${FX_BRAND.mark({h:180,id:'welcome'})}</div>
        </section>
        <section class="wf-bento" aria-label="${L('What is inside TVC15', 'درون TVC15')}">
          <article>
            <small>${L('The Shelf', 'قفسه')}</small>
            <h2>${L('Tactile box-set editions', 'چیدمان‌های کلکسیونی')}</h2>
            <p>${L('Browse curated ten-film programmes as physical spines with programme notes and custom artwork.', 'مجموعه‌های ده فیلمه را مثل نسخه‌های فیزیکی ورق بزنید و یادداشت اختصاصی هر فیلم را بخوانید.')}</p>
          </article>
          <article>
            <small>${L('Diary &amp; Stats', 'دفترچه و کارنامه تماشا')}</small>
            <h2>${L('Track your cinema history', 'نقشه‌ی سینمایی خودتان را ببینید')}</h2>
            <p>${L('Every film you log (or import from Letterboxd) maps your progress across 61 movements, 8 eras, and 153 countries.', 'با هر فیلمی که ثبت یا از لترباکسد وارد می‌کنید، کارنامه تماشای شما روی ۶۱ جریان و ۱۵۳ کشور به‌روز می‌شود.')}</p>
          </article>
          <article>
            <small>${L('Editorial &amp; Friends', 'نوشته‌ها و دوستان')}</small>
            <h2>${L('Guest Picks &amp; quiet following', 'گزیده مهمان و فید آرام دوستان')}</h2>
            <p>${L('Read invited essays and Guest Picks under each contributor’s name, and quietly follow friends’ diaries.', 'جستارها و گزیده مهمان نویسنده‌ها و سینمادوست‌ها را بخوانید و بی‌هیاهو دفترچه تماشای دوستانتان را دنبال کنید.')}</p>
          </article>
        </section>
        <footer class="wf-foot">
          <a class="fx-link" href="/editorial">${L('Read Editorial →', 'خواندن نوشته‌ها ←')}</a>
          <a class="fx-link" href="/about">${L('Help and about', 'راهنما و درباره ما')}</a>
        </footer>
      </main>`, 'welcome');
      root.addEventListener('click', e => {
        if (e.target.closest('[data-lang-toggle]')) { if (typeof fxLocale !== 'undefined') fxLocale.toggle(); authScreen(); return; }
        const mode = e.target.closest('[data-amode]')?.dataset.amode;
        if (mode) { authMode = mode; authScreen(); }
      });
      return;
    }
    if (authMode === 'welcome') authMode = 'in';
    const t = T(), up = authMode === 'up';
    if (authMode === 'rec') { recoverScreen(); return; }
    // an error belongs to the field it's about: said under it, and the field marked
    const bad = k => authField === k && authNote ? ' aria-invalid="true"' : '';
    const fieldNote = k => authField === k && authNote ? `<small class="fx-ferr" role="alert">${esc(authNote)}</small>` : (k === 'u' && up ? '<small class="fx-fhint" data-uhint hidden></small>' : '');
    // an invite link: who it's from (or that it's no good); sign-ups closed; where to ask for an invite
    if (cfg.verification && join) { join = null; history.replaceState(null,'','/'); }
    if (join && join.by === undefined) { const r = await CloudSync.invites.who(join.code); join.by = r.ok ? r.j.by : null; }
    const inviter = join && join.by ? `<p class="fx-card au-inv">${typeof fxAvatar === 'function' ? fxAvatar(join.by.username, join.by.name, join.by.av, 'm') : ''}<span><b dir="auto">${esc(join.by.name || '@' + join.by.username)}</b> invited you to ${esc(C.siteName || 'TVC15')}. Choose a username and a password, and you’re in.</span></p>`
      : join ? `<p class="fx-note bad au-inv">This invite link doesn’t work any more: it’s been used, taken back or it’s expired. Ask for a new one.</p>` : '';
    const contact = /^https:\/\//.test(cfg.contact || '') ? `, or <a href="${esc(cfg.contact)}" target="_blank" rel="noopener noreferrer">message the site’s owner${/^https:\/\/(t\.me|telegram\.me)\//.test(cfg.contact) ? ' on Telegram' : ''}</a>` : '';
    const ask = up && cfg.code && !(join && join.by) ? `<p class="fx-muted fx-small au-ask">No invite? Ask someone on ${esc(C.siteName || 'TVC15')} for a link${contact}.</p>` : '';
    const closed = up && cfg.closed;
    const header = `<header class="fx-authhead">
      ${cfg.verification || cfg.club ? '<button type="button" class="fx-link" data-amode="welcome">← Back</button>' : ''}
      <div class="auth-brand">${FX_BRAND.mark({h:40,id:'auth'})}${FX_BRAND.word({h:23})}</div>
      <h1>${up ? 'Create your account' : 'Log in'}</h1>
      ${up && !closed ? progress(1) : ''}</header>`;
    const switcher = `<div class="auth-switch">${up?'Already a member?':'New to TVC15?'}
      <button type="button" class="fx-link" data-amode="${up?'in':'up'}">${up?'Log in':'Sign up'}</button></div>`;
    const renderAccess = content => {
      shell(`<section class="auth-panel">${header}${content}${switcher}</section>
        <p class="fx-muted fx-small fx-authfoot"><a href="/about">Help and about</a></p>`, 'fx-auth auth-access');
      root.addEventListener('click', e => {
        const mode = e.target.closest('[data-amode]')?.dataset.amode;
        if (!mode) return;
        proof = null; authMode = mode; authNote = ''; authField = ''; authVals = {};
        window.scrollTo(0,0);
        authScreen();
      });
    };
    if (up && cfg.verification && !cfg.mail) {
      renderAccess('<p class="fx-muted">Registration is paused while we set up email verification. Existing members can still log in.</p>');
      return;
    }
    if (closed) {
      renderAccess(`<p class="fx-muted">Registration is currently closed.${contact ? ' You can '+contact.replace(/^, or /,'')+'.' : ''}</p>`);
      return;
    }
    const verify = up && cfg.verification;
    renderAccess(`${up ? inviter : ''}
      <form class="fx-card fx-authf" data-auth="${authMode}" novalidate>
        <label class="fx-field"><span>${t.user}</span><input name="u" type="text" dir="ltr" autocomplete="username" autocapitalize="off" spellcheck="false" required maxlength="24" placeholder="${esc(t.userPh)}"${bad('u')}>${fieldNote('u')}</label>
        ${up ? `<label class="fx-field"><span>${t.name}</span><input name="n" type="text" dir="auto" maxlength="60" autocomplete="name" placeholder="${esc(t.namePh)}"></label>` : ''}
        <label class="fx-field"><span>${up ? t.passNew : t.pass}</span><input name="p" type="password" dir="ltr" autocomplete="${up ? 'new-password' : 'current-password'}" required ${up ? 'minlength="8"' : ''}${bad('p')}>${fieldNote('p')}</label>
        ${up && cfg.mail && !cfg.club ? `<label class="fx-field"><span>Email ${verify ? '' : '<span class="au-optl">(optional)</span>'}</span><input name="e" ${verify ? 'required' : ''} ${proof ? 'readonly' : ''} type="email" dir="ltr" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" maxlength="254"${bad('e')}>${fieldNote('e') || (verify ? '<small class="fx-fsub">For verification and password resets. Your email stays private.</small>' : '<small class="fx-fsub">Only to reset your password if you forget it. Nobody else sees it.</small>')}</label>` : ''}
        ${verify && proof ? `<label class="fx-field"><span>Verification code</span>
          <input name="pin" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required ${bad('pin')}>
          ${fieldNote('pin') || '<small>Check your inbox for the six-digit code. It expires in 10 minutes.</small>'}</label>
          <div class="fx-row"><button type="button" class="fx-link" data-resend>Resend code</button><button type="button" class="fx-link" data-edit-email>Change email</button></div>` : ''}
        ${up && cfg.code && !join ? `<label class="fx-field"><span>${t.code}</span><input name="c" type="text" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" required${bad('c')}>${fieldNote('c')}</label>` : ''}
        ${up && join ? `<input type="hidden" name="c" value="${esc(join.code)}">` : ''}
        ${up ? `<label class="fx-check"><input type="checkbox" name="pub" ${authVals.pub === false ? '' : 'checked'}> ${t.pub}</label>` : ''}
        <div class="fx-row"><button type="submit" class="fx-btn primary">${verify && !proof ? 'Send verification code' : up ? t.make : t.go}</button></div>
        ${authNote && !authField ? `<p class="fx-note ${authNote === t.working ? 'busy' : 'bad'}">${esc(authNote)}</p>` : ''}
        ${up ? '' : `<p class="fx-small"><button type="button" class="fx-link" data-amode="rec">Forgot password?</button></p>`}
        ${up ? `<p class="fx-muted fx-small">${t.privacy}</p>` : ''}
      </form>${ask}`);
    pwToggles();
    // what was typed before an error, back in place; the field the error's about, ready to fix
    const F = root.querySelector('form[data-auth]');
    ['u', 'n', 'e', 'c', 'p'].forEach(k => { const el = F.elements[k]; if (el && el.type !== 'hidden' && authVals[k]) el.value = authVals[k]; });
    if (authField && F.elements[authField]) { const el = F.elements[authField]; el.focus(); if (el.select && authField !== 'p') el.select(); }
    // fixing the field clears its error; a username's rules are said while it's typed, before anything is sent
    if (authField && F.elements[authField]) F.elements[authField].addEventListener('input', () => { const el = F.elements[authField], n = el && el.closest('label').querySelector('.fx-ferr'); if (n) n.remove(); if (el) el.removeAttribute('aria-invalid'); }, {once: true});
    if (verify && proof) {
      if (!authField) F.elements.pin.focus();
      F.querySelector('[data-edit-email]').onclick = () => {
        for (const k of ['u','p','n']) authVals[k] = F.elements[k].value;
        authVals.pub = F.elements.pub.checked;
        proof = null; authNote = authField = ''; authScreen();
        root.querySelector('[name=e]')?.focus();
      };
      F.querySelector('[data-resend]').onclick = () => { F.dataset.resend = 'yes'; F.requestSubmit(); };
    }
    const uh = F.querySelector('[data-uhint]');
    if (uh) F.elements.u.addEventListener('input', () => {
      const v = F.elements.u.value, ch = /[^A-Za-z0-9_]/.exec(v);
      const msg = ch ? (ch[0] === ' ' ? 'No spaces. Use letters, numbers and underscores (_).' : `“${ch[0]}” can’t be used. Use letters, numbers and underscores (_).`) : '';
      uh.textContent = msg; uh.hidden = !msg; if (msg) F.elements.u.setAttribute('aria-invalid', 'true'); else F.elements.u.removeAttribute('aria-invalid');
    });
    root.querySelector('form[data-auth]').addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target, u = f.elements.u.value.trim().toLowerCase(), p = f.elements.p.value, t2 = T();
      // what was typed stays typed, whatever goes wrong
      const resend = f.dataset.resend === 'yes';
      delete f.dataset.resend;
      const em = f.elements.e ? f.elements.e.value.trim() : '';
      authVals = {pub: f.elements.pub?.checked ?? authVals.pub, u: f.elements.u.value, n: f.elements.n ? f.elements.n.value : '', e: em, c: f.elements.c && f.elements.c.type !== 'hidden' ? f.elements.c.value : '', p};
      if (authMode === 'up' && !/^[a-z0-9_]{3,24}$/.test(u)) { authNote = CloudSync.say('username'); authField = 'u'; authScreen(); return; }
      if (!u || !p) {
        authField = !u ? 'u' : 'p';
        authNote = !u ? 'Enter your username.' : 'Enter your password.';
        authScreen(); return;
      }
      if (authMode === 'up' && p.length < 8) { authNote = t2.short; authField = 'p'; authScreen(); return; }
      if (authMode === 'up' && (verify || em) && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) { authNote = CloudSync.say('email'); authField = 'e'; authScreen(); return; }
      const note = f.querySelector('.fx-note') || f.appendChild(Object.assign(document.createElement('p'), {className: 'fx-note busy'}));
      note.className = 'fx-note busy'; note.textContent = t2.working; note.setAttribute('role', 'status');
      // still waiting after a while: say why, and that waiting is fine
      const slowT = setTimeout(() => { note.textContent = 'Still working… TVC15 is slow right now. You can wait: nothing you typed is lost.'; }, 8000);
      f.querySelectorAll('input, button').forEach(x => { x.disabled = true; });
      const name = authMode === 'up' ? f.elements.n.value.trim() : '', pub = authMode === 'up' && f.elements.pub.checked;
      if (verify && (!proof || resend)) {
        const r = await CloudSync.signupCode(em);
        clearTimeout(slowT);
        if (!f.isConnected) return;
        if (r.ok) { proof = r.j.challenge; authNote = authField = ''; }
        else { authNote = CloudSync.say(r.code); authField = r.code === 'email' ? 'e' : ''; }
        authScreen(); return;
      }
      const err = authMode === 'up' ? await CloudSync.signup(u, p, name, f.elements.c ? f.elements.c.value.trim() : '', em, proof, f.elements.pin?.value.trim()) : await CloudSync.login(u, p);
      clearTimeout(slowT);
      if (err) {
        const c = CloudSync.errCode();
        // an invite link that's been used up or taken back: the form asks for a code instead, with the reason under it
        if (c === 'code' && join) { join = null; history.replaceState(null, '', '/'); authField = cfg.code ? 'c' : ''; authNote = 'This invite link doesn’t work any more: it’s been used, taken back or it’s expired. Ask for a new one' + (cfg.code ? ', or type an invite code.' : '.'); authScreen(); return; }
        if (c === 'emailtaken') proof = null;
        authField = {pin:'pin',emailtaken:'e',username: 'u', taken: 'u', suspended: 'u', none: 'u', wrong: 'p', code: 'c', email: 'e'}[c] || '';
        if (authField === 'c' && !f.elements.c) authField = '';
        if (c === 'wrong') authVals.p = '';  // a wrong password is typed again
        authNote = err; authScreen(); return;
      }
      proof = null; authNote = ''; authField = ''; authVals = {};
      if (join) { join = null; history.replaceState(null, '', '/'); }
      await Store.load();
      if (authMode === 'up') {
        Store.set('cfg:lang', lang());
        if (name) Store.set('cfg:name', name);
        if (pub) Store.set('cfg:share', u);
      }
      await CloudSync.run();
      const rk = CloudSync.takeKey(), sent = CloudSync.email.sentTo();
      if (rk) keyScreen(rk, true, home, sent); else home();
    });
  }
  // forgot your password: a link by email (when the site can send email), or the recovery key; and who to ask if neither
  let rec = {};  // {sent, who, err, field, vals, open}
  // a Show button in each password field, so what's typed can be checked before it's sent
  function pwToggles() {
    root.querySelectorAll('.fx-authf input[type=password]').forEach(i => {
      if (i.parentNode.classList.contains('au-pw')) return;
      const w = document.createElement('span'), b = document.createElement('button');
      w.className = 'au-pw'; i.replaceWith(w); w.appendChild(i);
      b.type = 'button'; b.className = 'au-eye'; b.textContent = 'Show'; b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', 'Show password');
      b.addEventListener('click', e => { e.preventDefault(); const on = i.type === 'password'; i.type = on ? 'text' : 'password'; b.textContent = on ? 'Hide' : 'Show'; b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'Hide password' : 'Show password'); });
      w.appendChild(b);
    });
  }
  const fieldErr = (on, text) => on ? `<small class="fx-ferr" role="alert">${esc(text)}</small>` : '';
  function recoverScreen() {
    fresh();
    const mail = !!(cfg && cfg.mail), R = rec, v = R.vals || {}, bad = k => R.field === k ? ' aria-invalid="true"' : '';
    const contact = /^https:\/\//.test((cfg && cfg.contact) || '') ? `<a href="${esc(cfg.contact)}" target="_blank" rel="noopener noreferrer">message the site’s owner${/^https:\/\/(t\.me|telegram\.me)\//.test(cfg.contact) ? ' on Telegram' : ''}</a>` : 'ask whoever runs the site';
    const rkForm = `<form class="fx-authf" data-recover novalidate>
        <label class="fx-field"><span>Username</span><input name="u" type="text" dir="ltr" autocomplete="username" autocapitalize="off" spellcheck="false" required value="${esc(v.u || '')}"${bad('u')}>${fieldErr(R.field === 'u', R.err)}</label>
        <label class="fx-field"><span>Recovery key</span><input name="k" type="text" dir="ltr" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXXX-XXXXX-XXXXX-XXXXX" required value="${esc(v.k || '')}"${bad('k')}>${fieldErr(R.field === 'k', R.err)}</label>
        <label class="fx-field"><span>New password (at least 8 characters)</span><input name="p" type="password" dir="ltr" autocomplete="new-password" minlength="8" required${bad('p')}>${fieldErr(R.field === 'p', R.err)}</label>
        <label class="fx-field"><span>New password again</span><input name="p2" type="password" dir="ltr" autocomplete="new-password" minlength="8" required${bad('p2')}>${fieldErr(R.field === 'p2', R.err)}</label>
        <div class="fx-row"><button type="submit" class="fx-btn${mail ? '' : ' primary'}">Reset password</button></div>
        ${R.err && !R.field && R.form === 'rk' ? `<p class="fx-note bad">${esc(R.err)}</p>` : ''}
      </form>`;
    const byMail = !mail ? '' : R.sent ? `<section class="fx-card" data-fsent role="status"><h2>Check your email</h2>
        <p>If <b dir="ltr">${esc(R.who)}</b> has a confirmed email, a link to reset the password is on its way. It works for 60 minutes.</p>
        <p class="fx-muted fx-small">Nothing after a few minutes? Check your spam folder, or <button type="button" class="fx-link" data-fagain>try again</button>.</p></section>`
      : `<form class="fx-card fx-authf" data-forgot novalidate><h2>Email me a link</h2>
        <label class="fx-field"><span>Username or email</span><input name="w" type="text" dir="ltr" autocomplete="username" autocapitalize="off" spellcheck="false" required value="${esc(v.w || '')}"${bad('w')}>${fieldErr(R.field === 'w', R.err)}</label>
        <div class="fx-row"><button type="submit" class="fx-btn primary">Send link</button></div>
        ${R.err && !R.field && R.form === 'mail' ? `<p class="fx-note bad">${esc(R.err)}</p>` : ''}</form>`;
    shell(`<header class="fx-head"><div class="fx-hrow"><button type="button" class="fx-link fx-bk" data-amode="in">Log in</button></div><h1 class="fx-h1">Forgot your password?</h1>
      <p class="fx-lede">${mail ? 'We’ll email you a link to choose a new one. No email on your account? Use your recovery key.' : 'Use the recovery key you saved when you made your account (or later, in Settings).'}</p></header>
      ${byMail}
      ${mail ? `<details class="fx-card fx-more au-rk"${R.form === 'rk' || R.open ? ' open' : ''}><summary>Use your recovery key</summary>${rkForm}</details>` : `<section class="fx-card">${rkForm}</section>`}
      <p class="fx-muted fx-small au-ask">${mail ? 'No email and no recovery key?' : 'No recovery key?'} You can ${contact} for help verifying your identity.</p>`, 'fx-auth');
    pwToggles();
    root.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.amode) { authMode = b.dataset.amode; authNote = ''; rec = {}; if (location.pathname !== '/') history.replaceState(null, '', '/'); authScreen(); }
      if (b.hasAttribute('data-fagain')) { rec = {vals: {w: R.who}}; recoverScreen(); }
    });
    const focusBad = () => { const i = root.querySelector('[aria-invalid="true"]'); if (i) { i.focus(); if (i.select && i.type !== 'password') i.select(); i.addEventListener('input', () => { i.removeAttribute('aria-invalid'); const n = i.closest('label').querySelector('.fx-ferr'); if (n) n.remove(); }, {once: true}); } };
    focusBad();
    const mf = root.querySelector('form[data-forgot]');
    if (mf) mf.addEventListener('submit', async e => {
      e.preventDefault();
      const w = mf.elements.w.value.trim();
      if (!w) { rec = {form: 'mail', field: 'w', err: 'Type your username or the email on your account.', vals: {w}}; recoverScreen(); return; }
      mf.querySelectorAll('input, button').forEach(x => { x.disabled = true; });
      const err = await CloudSync.forgot(w);
      rec = err ? {form: 'mail', err, vals: {w}} : {sent: true, who: w};
      recoverScreen();
    });
    root.querySelector('form[data-recover]').addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target, u = f.elements.u.value.trim().toLowerCase(), k = f.elements.k.value.trim(), p = f.elements.p.value, vals = {u: f.elements.u.value, k};
      const no = (field, err) => { rec = {form: 'rk', field, err, vals}; recoverScreen(); };
      if (!u) return no('u', 'Type your username.');
      if (!k) return no('k', 'Type your recovery key.');
      if (p.length < 8) return no('p', 'Your new password needs at least 8 characters.');
      if (p !== f.elements.p2.value) return no('p2', 'The two passwords don’t match.');
      f.querySelectorAll('input, button').forEach(x => { x.disabled = true; });
      const err = await CloudSync.recover(u, k, p);
      if (err) return no({wrongrk: 'k', suspended: 'u'}[CloudSync.errCode && CloudSync.errCode()] || (/recovery key/.test(err) ? 'k' : ''), err);
      authMode = 'in'; rec = {};
      await Store.load(); await CloudSync.run();
      keyScreen(CloudSync.takeKey(), false, home);
    });
  }
  // the link in a reset email: whose account it is, then a new password
  async function resetScreen(token, R) {
    R = R || {};
    if (!R.who && !R.dead) { const r = await CloudSync.resetWho(token); if (r.err) R.dead = r.err; else R.who = r.username; }
    fresh();
    if (R.dead) {
      shell(`<header class="fx-head"><h1 class="fx-h1">This link doesn’t work</h1><p class="fx-lede">${esc(R.dead)}</p></header>
        <div class="fx-row"><button type="button" class="fx-btn primary" data-amode="rec">Get a new link</button><button type="button" class="fx-btn" data-amode="in">Log in</button></div>`, 'fx-auth');
    } else {
      shell(`<header class="fx-head"><h1 class="fx-h1">Choose a new password</h1><p class="fx-lede">For <b>@${esc(R.who)}</b>. You’ll stay signed in here, and be signed out everywhere else.</p></header>
        <form class="fx-card fx-authf" data-reset novalidate>
          <input class="fx-sr" name="u" type="text" autocomplete="username" value="${esc(R.who)}" readonly tabindex="-1" aria-hidden="true">
          <label class="fx-field"><span>New password (at least 8 characters)</span><input name="p" type="password" dir="ltr" autocomplete="new-password" minlength="8" required${R.field === 'p' ? ' aria-invalid="true"' : ''}>${fieldErr(R.field === 'p', R.err)}</label>
          <label class="fx-field"><span>New password again</span><input name="p2" type="password" dir="ltr" autocomplete="new-password" minlength="8" required${R.field === 'p2' ? ' aria-invalid="true"' : ''}>${fieldErr(R.field === 'p2', R.err)}</label>
          <div class="fx-row"><button type="submit" class="fx-btn primary">Save new password</button></div>
          ${R.err && !R.field ? `<p class="fx-note bad">${esc(R.err)}</p>` : ''}
        </form>`, 'fx-auth');
      pwToggles();
      const i = root.querySelector('[aria-invalid="true"]') || root.querySelector('input[name=p]'); if (i) i.focus();
      root.querySelector('form[data-reset]').addEventListener('submit', async e => {
        e.preventDefault();
        const f = e.target, p = f.elements.p.value;
        if (p.length < 8) { resetScreen(token, {who: R.who, field: 'p', err: 'Your new password needs at least 8 characters.'}); return; }
        if (p !== f.elements.p2.value) { resetScreen(token, {who: R.who, field: 'p2', err: 'The two passwords don’t match.'}); return; }
        f.querySelectorAll('input, button').forEach(x => { x.disabled = true; });
        const err = await CloudSync.reset(token, R.who, p);
        if (err) { resetScreen(token, CloudSync.errCode && CloudSync.errCode() === 'link' || /link/.test(err) ? {dead: err} : {who: R.who, err}); return; }
        history.replaceState(null, '', '/');
        await Store.load(); await CloudSync.run(); home();
      });
    }
    root.addEventListener('click', e => { const b = e.target.closest('button[data-amode]'); if (b) { authMode = b.dataset.amode; rec = {}; history.replaceState(null, '', '/'); authScreen(); } });
  }
  // the link that confirms an email
  async function verifyScreen(token) {
    fresh(); shell(`<header class="fx-head"><h1 class="fx-h1">Confirming your email…</h1></header>`, 'fx-auth');
    const r = await CloudSync.email.verify(token), me = CloudSync.me();
    history.replaceState(null, '', '/');
    fresh();
    shell(r.err ? `<header class="fx-head"><h1 class="fx-h1">This link doesn’t work</h1><p class="fx-lede">${esc(r.err)}</p></header>
        <div class="fx-row"><a class="fx-btn primary" href="${me ? '/settings/account' : '/'}">${me ? 'Go to Settings' : 'Log in'}</a></div>`
      : `<header class="fx-head"><div class="fx-eye">Email confirmed</div><h1 class="fx-h1">You’re all set</h1>
        <p class="fx-lede"><b dir="ltr">${esc(r.email)}</b> is now the email for <b>@${esc(r.username)}</b>. If you ever forget your password, choose “Forgot your password?” when you sign in, and we’ll send a link there.</p></header>
        <div class="fx-row"><a class="fx-btn primary" href="/">Continue</a></div>`, 'fx-auth');
  }
  // a recovery key, shown once: copy it or download it, then carry on
  // while the recovery key is on screen, nothing (a sync bringing your plan in, say) replaces it
  let keyHold = false, firstSetup = false;
  function keyScreen(rk, isNew, then, sentTo) {
    keyHold = true;
    fresh();
    shell(`<header class="fx-head"><div class="fx-eye">${isNew ? progress(2) : 'Password reset'}</div><h1 class="fx-h1">Your recovery key</h1>
      <p class="fx-lede">${isNew ? 'Use this key with your username to reset your password.' : 'Your password has changed. We’ve logged you out on your other devices. This key replaces your previous one.'} Copy or download it now. You’ll only see it once.</p></header>
      <section class="fx-card ac-key"><code class="ac-keybig" dir="ltr">${esc(rk)}</code>
        <div class="fx-row"><button type="button" class="fx-btn" data-kcopy>Copy</button><button type="button" class="fx-btn" data-kdl>Download as a text file</button></div>
        <label class="fx-check"><input type="checkbox" data-kok> I’ve saved my recovery key somewhere safe</label>
        <div class="fx-row"><button type="button" class="fx-btn primary" data-knext disabled>Continue</button></div></section>
      ${sentTo ? `<p class="fx-note ok au-sent">We also sent a link to <b dir="ltr">${esc(sentTo)}</b>. Open it to confirm your email, so you can reset your password that way too.</p>` : ''}`, 'fx-auth auth-recovery');
    root.addEventListener('change', e => { if (e.target.matches('[data-kok]')) root.querySelector('[data-knext]').disabled = !e.target.checked; });
    root.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-kcopy')) (navigator.clipboard ? navigator.clipboard.writeText(rk) : Promise.reject()).then(() => { b.textContent = 'Copied'; }, () => {});
      if (b.hasAttribute('data-kdl')) {
        const me = CloudSync.me() || {}, a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([`${C.siteName || 'TVC15'} recovery key\nUsername: ${me.username || ''}\nRecovery key: ${rk}\n\nKeep this somewhere safe. With your username, it resets your password.\n`], {type: 'text/plain'}));
        a.download = (C.siteName || 'TVC15') + '-recovery-key.txt'; document.body.appendChild(a); a.click(); a.remove();
      }
      if (b.hasAttribute('data-knext')) { keyHold = false; firstSetup = isNew; then(); }
    });
  }

  // ================= signed in: your diary =================
  let sampleCache = null;
  async function planData() {
    const k = Store.data['cfg:plan'];
    if (k === 'sample') {
      if (!sampleCache) sampleCache = await (await fetch('/sample-plan.json')).json();
      return sampleCache;
    }
    if (k === 'own') {
      const cached = CloudSync.cachedPlan();
      const latest = CloudSync.loadPlan().then(D => { if (D && cached && FX && JSON.stringify(D) !== JSON.stringify(cached)) { window.D = D; FX.setPlan(D); } return D; });
      const D = cached || await latest;
      if (!D) throw new Error('noplan');
      (D.posters || []).forEach(([kk, p]) => { if (p && !Posters.src(kk)) Posters.put(kk, p); });
      return D;
    }
    const D = FXL.plan(Store.data);
    D.posters.forEach(([kk, p]) => { if (p) Posters.put(kk, p); });
    return D;
  }
  const listAdapter = () => ({
    add: o => FXL.add(S, o), remove: id => FXL.remove(S, id), move: (id, d) => FXL.move(S, id, d),
    setPerWeek: n => S.set('cfg:perweek', Math.max(1, Math.min(14, n))),
    importFile: (text, name, progress) => importCsv(text, name, progress),
  });
  async function importCsv(text, name, progress) {
    const r = FXL.readLetterboxd(text, name);
    if (r.kind === 'list') return Object.assign({kind: 'list'}, await FXL.importList(S, Posters, r.rows, progress));
    if (r.kind === 'diary') { const res = await FXL.importDiary(S, Posters, r.rows, progress); enrichSoon(); return Object.assign({kind: 'diary'}, res); }
    return {kind: r.kind};
  }
  // plan films logged on Letterboxd from this day on tick the plan; older ones are just diary entries
  const since = () => Store.data['cfg:since'] || today();

  // ---- Letterboxd: the export once (Settings), then new logs from your public feed, read through this site ----
  let lbPulling = false;
  async function lbPull() {
    const u = Store.data['cfg:lb'];
    if (lbPulling || !window.D || !/^[A-Za-z0-9_]{1,40}$/.test(u || '')) return;
    lbPulling = true;
    try {
      const r = await fetch('/api/lb/' + encodeURIComponent(u), {credentials: 'same-origin'});
      if (!r.ok) return;
      const res = FXLB.merge(FXLB.fromRss(await r.text()), Store.data, window.D.F, since());
      res.sets.forEach(([k, v]) => Store.set(k, v));
      Store.set('lbsync:at', new Date().toISOString());
      if (res.added + res.ticked + res.merged) { Store.set('lbsync:n', res.added + res.ticked + res.merged); if (FX) FX.render(); enrichSoon(); }
    } catch (e) {} finally { lbPulling = false; }
  }
  async function pool(list, n, fn) { let i = 0; await Promise.all(Array.from({length: Math.min(n, list.length)}, async () => { while (i < list.length) await fn(list[i++]); })); }
  const LBX = {
    status: () => ({at: Store.data['lbsync:at'] || '', n: +Store.data['lbsync:n'] || 0}),
    async importFiles(files, progress) {
      let rows = [];
      const fw = {}, FILMS = {'watched.csv': 'w', 'ratings.csv': 'r', 'likes/films.csv': 'l', 'watchlist.csv': 'wl'};
      for (const f of files) {
        const head = new Uint8Array(await f.slice(0, 2).arrayBuffer());
        if (head[0] === 0x50 && head[1] === 0x4b) {
          const z = await FXLB.unzip(await f.arrayBuffer(), ['diary.csv', 'reviews.csv'].concat(Object.keys(FILMS))) || {};
          ['diary.csv', 'reviews.csv'].forEach(n => { const r = z[n] && FXLB.fromCsv(z[n]); if (r) rows = rows.concat(r); });
          Object.keys(FILMS).forEach(n => { if (z[n]) fw[FILMS[n]] = z[n]; });
        } else {
          const txt = await f.text(), r = FXLB.fromCsv(txt);
          if (r) rows = rows.concat(r);
          else {
            // a file downloaded twice comes out as "watchlist (1).csv" or "watchlist-1.csv"
            const nm = f.name.toLowerCase().replace(/(\s*\(\d+\)|[-_ ]\d+)?\.csv$/, '.csv');
            if (nm === 'watched.csv') fw.w = txt; else if (nm === 'ratings.csv') fw.r = txt; else if (nm === 'films.csv') fw.l = txt; else if (nm === 'watchlist.csv') fw.wl = txt;
          }
        }
      }
      const films = FXLB.fromFilms(fw.w, fw.r, fw.l) || [];
      // (the catalog first: films it knows go straight under their TMDB id, with a poster, so they're written once)
      if (fw.wl && FR && typeof fxCat !== 'undefined' && !fxCat.get() && fxCat.status() === 'idle') await fxCat.load().catch(() => {});
      const wlN = fw.wl && FR ? importWatchlist(fw.wl) : null;  // null: no watchlist.csv (or not one)
      if (!rows.length && !films.length) return wlN != null ? {added: 0, ticked: 0, merged: 0, wl: wlN} : {bad: true};
      const D = window.D, isPlan = FXLB.matcher(D.F), need = {};
      rows.forEach(r => { if (!isPlan(r)) { const k = FXLB.norm(r.t) + '|' + r.y; (need[k] = need[k] || []).push(r); } });
      const keys = Object.keys(need); let done = 0;
      progress(0, keys.length);
      await pool(keys, 4, async k => {
        const r0 = need[k][0];
        try {
          const m = await Posters.match(r0.t, r0.y);
          if (m) {
            const d = m.id ? await Posters.details(m.id).catch(() => ({})) : {}, p = d.p || m.p || '';
            need[k].forEach(r => { r.tm = m.id; r.md = {d: d.d || '', m: d.m || 0, p}; });
            if (p) Posters.put('tx:' + r0.t + (r0.y ? ' (' + r0.y + ')' : ''), p);
          }
        } catch (e) {}
        progress(++done, keys.length);
      });
      const res = FXLB.merge(rows, Store.data, D.F, since());
      res.sets.forEach(([kk, v]) => Store.set(kk, v));
      const fr = FXLB.mergeFilms(films, Store.data, D.F);
      fr.sets.forEach(([kk, v]) => Store.set(kk, v));
      enrichSoon();
      return Object.assign(res, {liked: fr.liked, undated: fr.undated, wl: wlN});
    },
  };
  // Letterboxd's watchlist.csv → your watchlist here (films you've already seen are left out)
  function importWatchlist(text) {
    const rows = FXLB.csv(text), hi = rows.findIndex(r => r.includes('Name') && r.includes('Year')); if (hi < 0) return null;
    const H = rows[hi], cN = H.indexOf('Name'), cY = H.indexOf('Year'), cD = H.indexOf('Date');
    const seen = new Set(); try { fxDiary(window.D, Store.data).concat(fxWatched(window.D, Store.data)).forEach(e => seen.add(norm(String(e.t).replace(/\s*\(\d{4}\)\s*$/, '')) + '|' + (+e.y || 0))); } catch (e) {}
    // already on the watchlist, under its TMDB id since an earlier import: importing the same file again adds only what's new
    Object.keys(Store.data).forEach(k => { if (k.startsWith('wl:') && Store.data[k]) try { const o = JSON.parse(Store.data[k]); if (o && o.t) seen.add(norm(o.t) + '|' + (+o.y || 0)); } catch (e) {} });
    let n = 0;
    rows.slice(hi + 1).slice(0, 20000).forEach(r => {
      const t = String(r[cN] || '').trim(), y = +(r[cY] || 0) || 0; if (!t || seen.has(norm(t) + '|' + y)) return;
      const c = typeof fxCat !== 'undefined' && fxCat.get() ? fxCat.find({t, y}) : null, tm = c && c.tm > 0 ? c.tm : 0;
      const k = FR.wl.key({t, y, tm}); if (Store.data[k]) return;
      Store.set(k, JSON.stringify({t, y, tm, p: tm && /^\/[A-Za-z0-9._-]+$/.test(c.p || '') ? 'https://image.tmdb.org/t/p/w185' + c.p : '', u: '', at: Date.parse(r[cD] || '') || Date.now()})); n++;
    });
    return n;
  }
  // fill in director, runtime and poster where only a TMDB id or a bare title is known; then genres and cast for the stats
  let enriching = false; const tried = new Set();
  async function enrichSome() {
    if (enriching) return;  // (no plan needed: a watchlist fills in whatever plan, or none, is chosen)
    enriching = true; let n = 0, more = false, paused = false;  // paused: the site asked to slow down, so the rest waits a little
    try {
      const bare = Object.keys(Store.data).filter(k => /^wx:[^:]+$/.test(k) && String(Store.data[k]).startsWith('t:') && !Store.data['md:' + k] && !tried.has('md:' + k));
      await pool(bare, 3, async k => {
        tried.add('md:' + k);
        try {
          const v = String(Store.data[k]).slice(2), t = v.replace(/\s*\(\d{4}\)\s*$/, ''), y = +(v.match(/\((\d{4})\)\s*$/) || [])[1] || 0;
          const m = await Posters.match(t, y); if (!m) return;
          const d = m.id ? await Posters.details(m.id).catch(() => ({})) : {};
          Store.set('md:' + k, JSON.stringify({tm: m.id || 0, t, y, d: d.d || '', m: d.m || 0, p: d.p || m.p || ''})); n++;
        } catch (e) {}
      });
      const todo = Object.keys(Store.data).filter(k => (k.startsWith('md:log:') || k.startsWith('md:wx:')) && !tried.has(k)).map(k => { try { return [k, JSON.parse(Store.data[k]), Store.data[k]]; } catch (e) { return [k, null]; } })
        .filter(([, md]) => md && +md.tm > 0 && (!String(md.d || '').trim() || !md.p));
      await pool(todo, 3, async ([k, md, before]) => {
        tried.add(k);
        try {
          if (Store.data[k] !== before) return;
          const d = await Posters.details(md.tm);
          if (Store.data[k] !== before || !Store.data[k.slice(3)]) return;
          const next = {...md, d: String(md.d || '').trim() || d.d || '', m: md.m || d.m || 0, p: md.p || d.p || ''};
          if (JSON.stringify(next) === before) return;
          Store.set(k, JSON.stringify(next));
          const v = Store.data[k.slice(3)]; if (d.p && v) Posters.put('tx:' + String(v).slice(2), d.p);
          if (++n % 10 === 0 && FX) FX.render();
        } catch (e) {}
      });
      // watchlist films brought in from Letterboxd with only a title and year: their TMDB id and poster, from the
      // catalog when it has them, else from TMDB (a few hundred a visit, so a big watchlist fills in over a few)
      // (a series or mini-series, which TMDB keeps apart from films, keeps its title key, with tm set to minus its TV id)
      const tvDone = k => { try { const o = JSON.parse(Store.data[k]); return +o.tm < 0 && !!o.p; } catch (e) { return true; } };
      const allBare = Object.keys(Store.data).filter(k => k.startsWith('wl:') && !/^wl:tm\d+$/.test(k) && Store.data[k] && !tried.has(k) && !tvDone(k)), bareWl = allBare.slice(0, 400);
      if (bareWl.length > 30 && typeof fxCat !== 'undefined' && !fxCat.get() && fxCat.status() === 'idle') await fxCat.load().catch(() => {});
      const C = typeof fxCat !== 'undefined' ? fxCat.get() : null;
      more = allBare.length > bareWl.length;
      await pool(bareWl, 3, async k => {
        if (paused) return;
        tried.add(k);
        let o; try { o = JSON.parse(Store.data[k]); } catch (e) { return; }
        if (!o || !o.t || +o.tm > 0) return;
        let tm = 0, p = '';
        const c = C ? fxCat.find({t: o.t, y: o.y}) : null;
        if (c && c.tm > 0) { tm = c.tm; p = c.p || ''; }
        else {
          let m = null; try { m = await Posters.match(o.t, o.y); } catch (e) { if (e && e.slow) { tried.delete(k); paused = true; return; } }
          if (m && m.id) { tm = m.id; p = m.p || ''; } else if (m && m.tv) { tm = -m.tv; p = m.p || ''; }
        }
        if (!tm) return;
        const url = /^\/[A-Za-z0-9._-]+$/.test(p) ? 'https://image.tmdb.org/t/p/w185' + p : (o.p || '');
        if (tm < 0) { Store.set(k, JSON.stringify(Object.assign({}, o, {tm, p: url}))); if (++n % 25 === 0 && FX) FX.render(); return; }
        // under its TMDB id from now on (the key the film's page and everything else use)
        const nk = 'wl:tm' + tm;
        if (!Store.data[nk]) Store.set(nk, JSON.stringify(Object.assign({}, o, {tm, p: url})));
        Store.set(k, null);
        if (++n % 25 === 0 && FX) FX.render();
      });
    } finally { enriching = false; }
    if (n && FX) FX.render();
    if (more || paused) setTimeout(enrichSome, paused ? 30e3 : 3000);  // the rest of a big watchlist (after a pause, if asked)
    if (window.D) fxMetaFill(window.D, () => Store.data, Store.set, Posters).catch(() => {});
  }
  let et = null; const enrichSoon = () => { clearTimeout(et); et = setTimeout(enrichSome, 1500); };

  const FR = typeof fxFriendsTab === 'function' ? fxFriendsTab(CloudSync) : null;
  const AC = typeof fxAccount === 'function' ? fxAccount(CloudSync, {toSettings: () => { if (FX && (FX.view() !== 'settings' || FX.section())) fxNav.open('/settings'); }}) : null;
  const ABOUT = AC ? {id: 'about', hidden: true, label: {en: 'About', fa: 'About'}, view: () => AC.about(), click: b => { if (b.hasAttribute('data-ac-back')) { fxNav.back('/settings'); return true; } return false; }} : null;
  let DX = null, FP = null;
  // lists of films (yours and everyone's); a public one opens for anyone, signed in or not
  const LISTS = typeof fxLists === 'function' ? fxLists(CloudSync, {redraw: force => redrawAll(force), member: () => !!CloudSync.me(), open: url => { if (FX) fxNav.open(url); else location.href = url; }}) : null;
  // Popular: what the people you follow, or everyone, watched most lately
  const POP = typeof fxPopular === 'function' ? fxPopular(CloudSync, {redraw: () => FX && FX.render(), wl: FR ? FR.wl : null}) : null;
  const INV = typeof fxInvites === 'function' ? fxInvites(CloudSync, {redraw: () => FX && FX.render()}) : null;
  const HM = typeof fxHome === 'function' ? fxHome({FR, pop: POP, redraw: () => {
    const intro = root.querySelector('[data-home-welcome]');
    if (intro) intro.innerHTML = HM.welcome();
    else if (FX?.view()==='discover') DX?.refreshFrame();
    else if (['week','home-editor','focus-editor','channel-editor'].includes(FX?.view())) FX.render();
  }}) : null;
  const CE = fxHomeEditor(CloudSync, HM, () => FX?.renderNow(), 'channel');
  const FE = fxHomeEditor(CloudSync, HM, () => FX?.renderNow(), 'in-focus');
  const HE = fxHomeEditor(CloudSync, HM, () => FX?.render());
  const SCE = typeof fxContentEditor === 'function' ? fxContentEditor(CloudSync, () => FX?.render()) : null;
  // the owner's page: the site's numbers and every account (the server answers only its owner)
  const ADMIN = typeof fxAdmin === 'function' ? fxAdmin(CloudSync, {redraw: () => FX && FX.render()}) : null;
  const ED = fxEditorial(CloudSync, () => redrawAll(), url => FX ? fxNav.open(url) : location.assign(url));
  // the top of each main screen: the wordmark, which takes you home
  const brandBar = (corner = null) => {
    const L = (en, fa) => typeof fxLocale !== 'undefined' ? fxLocale.t(en, fa) : en;
    return `<div class="fx-topbar${corner === null ? '' : ' cinema-nav'}"><a class="fx-brand" href="/" aria-label="${esc(C.siteName || 'TVC15')}, ${L('home', 'پیش‌خوان')}">${FX_BRAND.word({h: 18})}</a>
    ${corner === null ? '' : `<nav aria-label="${L('Quick actions', 'دسترسی سریع')}">${typeof fxLocale !== 'undefined' ? fxLocale.switcherHtml() : ''}<button type="button" data-find-film aria-label="${L('Search films and directors', 'جستجوی فیلم و فیلم‌ساز')}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg><span>${L('Search', 'جستجو')}</span></button><button type="button" data-qlog aria-label="${L('Log a film', 'ثبت تماشا')}"><svg aria-hidden="true" viewBox="0 0 16 16"><path d="M8 2v12M2 8h12"/></svg><span>${L('Log film', 'ثبت تماشا')}</span></button></nav>${corner}`}</div>`;
  };
  // ---- addresses: each screen has one (nav.js), so Back steps through the app and any screen can be reloaded or shared ----
  const VIEWS = {'/plan/new': 'build', '/about': 'about', '/admin': 'admin', '/invite': 'invite', '/week': 'week', '/diary': 'diary', '/stats': 'stats', '/settings': 'settings', '/plan': 'plan', '/list': 'list'};
  const pathOf = v => v === 'content-editor' ? '/admin/content' : v === 'channel-editor' ? '/admin/editorial/channel' : v === 'focus-editor' ? '/admin/editorial/in-focus' : v === 'home-editor' ? '/admin/editorial/home' : v === 'profile' ? PV.url() : v === 'week' && HM ? '/' : v === 'settings' ? '/settings' + (FX && FX.section() ? '/' + FX.section() : '') : v === 'build' ? '/plan/new' : v === 'friends' ? (FR ? FR.path() : '/activity') : v === 'discover' && DX ? DX.url() : v === 'popular' && POP ? POP.url() : v === 'film' && FP ? FP.url() : v === 'director' && FP ? FP.dirUrl() : '/' + v;
  // Only the route adapter belongs to the shell. Load art and the viewer on entry.
  let shelfGeneration=0, closeShelf, shelfError='';
  const shelfTab={
    id:'shelf',hidden:true,label:{en:'The Shelf'},
    view:()=>'<p role="status">'+(shelfError||'Loading The Shelf…')+'</p><a href="/discover">Discover</a>',
    left(){
      shelfGeneration++;
      closeShelf?.();closeShelf=null;
    }
  };
  async function showShelf(slug,how){
    shelfTab.left();shelfError='';
    const current=shelfGeneration;
    try{
      if(slug&&!/^[0-9]{1,12}-[a-z0-9-]{1,60}$/.test(slug))throw Error();
      const [viewer,catalogue,article,sc]=await Promise.all([
        import('/shelf.js'),fxCat.load(),slug?CloudSync.editorial('/'+slug):null,
        !slug&&typeof fxSiteContent!=='undefined'?fxSiteContent.ready():null
      ]);
      if(current!==shelfGeneration||FX?.view()!=='shelf')return;
      const prog=viewer.programme;
      const liveShelf=!slug&&sc&&sc.shelf?sc.shelf:null;
      const item=slug?(article?.ok&&article.j.item):{
        ...prog,
        title:(liveShelf?.title||'').trim()||prog.title,
        introduction:(liveShelf?.introduction||'').trim()||prog.introduction,
        films:liveShelf?.films?.length?liveShelf.films:prog.films
      };
      if(!item?.films?.length)throw Error();
      const library={};
      const films=item.films.filter(({tm})=>{
        const f=fxCat.find({tm});
        if(!f||f.tm!==tm||library[tm])return false;
        library[tm]={tm,slug:f.slug,title:f.t,year:f.y,minutes:f.rt,poster:fxCat.artwork(f),
          director:f.d.map(i=>catalogue.dirs[i]).join(', '),country:f.c.map(i=>catalogue.cnames[i]).join(' · ')};
        return true;
      });
      if(!films.length)throw Error();
      const collection={title:item.title,introduction:item.introduction||'',coverFilm:item.coverFilm,
        attribution:item.type==='guest-picks'?item.attribution:'',films};
      const key=slug||'after';
      const art=await CloudSync.editorial('/shelf-art?scope='+key+'&films='+films.map(f=>f.tm).join(','));
      if(current!==shelfGeneration||FX?.view()!=='shelf')return;
      closeShelf=viewer.mount({
        bindings:art.ok?art.j.bindings:null,
        publish:data=>CloudSync.editorialAdmin('POST','/shelf-art',data),
        library,collection,key,owner:!!CloudSync.me()?.owner,wl:FR?.wl,
        images:tm=>Posters.images(tm),
        returnY:how==='pop'?history.state?.shelfY:undefined,
        exit:()=>fxNav.back(slug?'/editorial/'+slug:'/discover'),
        visit(f,y){
          history.replaceState({...history.state,shelfY:y},'');
          fxNav.open(fxNav.film(f));
        }
      });
    }catch{
      if(current!==shelfGeneration)return;
      shelfError='This selection could not be opened. Please try again later.';
      FX?.render();
    }
  }
  function route(url, how) {
    if (!FX) return;
    const u = new URL(url, location.origin), p = u.pathname.replace(/\/+$/, '') || '/';
    let v;
    if (p === '/discover/shelf') { showShelf(u.searchParams.get('selection'),how); v = 'shelf'; }
    else if (p === '/') v = 'week';
    else if (p === '/editorial' || p.startsWith('/editorial/')) { ED.openPublic(p, u.searchParams); v = 'editorial'; }
    else if (p === '/admin/editorial/channel') { CE.open(); v = 'channel-editor'; }
    else if (p === '/admin/editorial/in-focus') { FE.open(); v = 'focus-editor'; }
    else if (p === '/admin/content' && SCE) { SCE.open(); v = 'content-editor'; }
    else if (p === '/admin/editorial/home') { HE.open(); v = 'home-editor'; }
    else if (p === '/admin/editorial' || p.startsWith('/admin/editorial/')) { ED.openAdmin(p, u.searchParams); v = 'editorial-admin'; }
    else if (p === '/guest-picks' || p.startsWith('/guest-picks/')) { ED.openGuest(p, u.searchParams); v = 'guest-picks'; }
    else if (p === '/activity' || p.startsWith('/activity/')) { if (FR) FR.fromPath(p); v = 'friends'; }
    else if ((p === '/discover' || p.startsWith('/discover/')) && DX) { DX.fromUrl(p, u.searchParams); v = 'discover'; }
    else if ((p === '/popular' || p.startsWith('/popular/')) && POP) { POP.fromUrl(p); v = 'popular'; }
    else if (p.startsWith('/film/') && FP) { FP.openFilm(fxNav.parseFilm(p)); v = 'film'; }
    else if (p.startsWith('/u/')) { const m = p.match(U_PATH); if (m) { PV.open(m[1], m[2] || '', (location.hash.match(/^#([a-z0-9-]{1,120})$/i) || [])[1]); v = 'profile'; } else v = 'week'; }
    else if (p === '/settings' || p.startsWith('/settings/')) { FX.setSection(p.slice(10)); v = 'settings'; }
    else if (p.startsWith('/director/') && FP) { FP.openDirector(p.slice(10).replace(/[^a-z0-9-]/g, '').slice(0, 120)); v = 'director'; }
    else v = VIEWS[p] || 'week';
    if (AC) AC.closeMenu();
    Recommendations.clearUndo();
    FX.go(v);
    if (v !== 'film' && v !== 'director' && v !== 'editorial') document.title = C.siteName || 'TVC15';
    // Back and a reload return to the same place; anything else starts at the top
    if (how === 'pop' || how === 'init') fxNav.restore(fxNav.savedY()); else fxNav.top();
  }
  fxNav.setHandler(route);
  document.addEventListener('click', e => { if (AC && FX && !e.target.closest('.av-top') && AC.closeMenu()) FX.render(); }, true);
  // Instant close of full-width mega-menu on click or Escape; re-enable cleanly when pointer leaves.
  document.addEventListener('pointerleave', e => {
    const item = e.target && e.target.closest && e.target.closest('.nav-item.has-mega');
    if (item) item.classList.remove('mega-closed');
  }, true);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      const openMega = document.querySelector('.nav-item.has-mega:hover, .nav-item.has-mega:focus-within');
      if (openMega) {
        openMega.classList.add('mega-closed');
        if (document.activeElement && openMega.contains(document.activeElement)) document.activeElement.blur();
      }
    }
    const menu = document.querySelector('.av-menu.on');
    if (!AC || !menu) return;
    if (e.key === 'Escape') {
      AC.closeMenu();
      document.querySelector('[data-ac-menu]')?.focus();
    } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
      e.preventDefault();
      const items = [...menu.querySelectorAll('[role=menuitem]')];
      const i = items.indexOf(document.activeElement);
      const down = e.key === 'ArrowDown';
      const index = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1
        : ((i < 0 && !down ? 0 : i) + (down ? 1 : -1) + items.length) % items.length;
      items[index]?.focus();
    }
  });
  if (typeof document !== 'undefined' && !document.getElementById('fx-top-btn')) {
    const tb = document.createElement('button');
    tb.id = 'fx-top-btn'; tb.type = 'button'; tb.className = 'fx-top-btn';
    tb.setAttribute('aria-label', 'Back to top'); tb.textContent = '↑'; tb.hidden = true;
    document.body.append(tb);
    let tbTick = false;
    window.addEventListener('scroll', () => {
      if (tbTick) return; tbTick = true;
      requestAnimationFrame(() => { tbTick = false; tb.hidden = (window.scrollY || 0) < 560; });
    }, {passive: true});
    tb.addEventListener('click', () => {
      const red = document.documentElement.dataset.motion === 'reduced' || (document.documentElement.dataset.motion !== 'standard' && matchMedia('(prefers-reduced-motion: reduce)').matches);
      window.scrollTo({top: 0, behavior: red ? 'auto' : 'smooth'});
    });
  }
  document.addEventListener('focusin', e => {
    if (AC && !e.target.closest('.av-top')) AC.closeMenu();
  });
  // links to the app's own screens stay inside the app (a new tab, with ⌘ or Ctrl, still works)
  document.addEventListener('click', e => {
    if (!FX || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (e.target.closest('[data-lang-toggle]')) { e.preventDefault(); if (typeof fxLocale !== 'undefined') fxLocale.toggle(); return; }
    if (e.target.closest('[data-find-film]')) { fxSearch(); return; }
    const megaItem = e.target.closest && e.target.closest('.nav-item.has-mega');
    if (megaItem && (e.target.closest('.nav-mega a') || e.target.closest('button[data-nav]'))) {
      megaItem.classList.add('mega-closed');
      if (document.activeElement && megaItem.contains(document.activeElement)) document.activeElement.blur();
    }
    const a = e.target.closest && e.target.closest('a[href]'); if (!a || a.target) return;
    const href = a.getAttribute('href');
    if (!/^\/((u|film|director|discover|popular|activity|week|diary|stats|settings|plan|list|about|admin|editorial|guest-picks|invite)(\/|\?|#|$)|$)/.test(href)) return;
    if (/^\/film\//.test(href)) seqFrom(a, href);
    e.preventDefault(); FX.closeSheet(); fxNav.open(href);
  });
  // a film opened from a row or grid of films: its page steps to the one before or after it (buttons, a swipe, the arrow
  // keys) in place of this page, so Back still returns to the row or grid in one step, however many films you went through
  let filmSeq = null;  // {list: [film addresses], i, loose: the address may be rewritten once the film is found}
  function seqFrom(a, href) {
    const box = a.closest('.dx-row, .dx-grid, .fx-pgrid, .hm-strip, .hm-feed, .pp-grid, ul, ol');
    const list = box ? [...new Set([...box.querySelectorAll('a[href^="/film/"]')].map(x => x.getAttribute('href')))] : [];
    filmSeq = list.length > 1 ? {list, i: Math.max(0, list.indexOf(href)), loose: /^\/film\/find\//.test(href)} : null;
  }
  function seqNow() {
    if (!filmSeq || !location.pathname.startsWith('/film/')) return null;
    let i = filmSeq.list.indexOf(location.pathname);
    if (i < 0 && filmSeq.loose) { filmSeq.list[filmSeq.i] = location.pathname; i = filmSeq.i; }
    if (i < 0) return null;
    filmSeq.i = i; filmSeq.loose = false;
    return {i, n: filmSeq.list.length};
  }
  function stepFilm(d) {
    const q = seqNow(); if (!q) return false;
    const j = q.i + d; if (j < 0 || j >= q.n) return false;
    filmSeq.i = j; filmSeq.loose = /^\/film\/find\//.test(filmSeq.list[j]);
    if (FX) FX.closeSheet();
    fxNav.open(filmSeq.list[j], 'replace');
    return true;
  }
  document.addEventListener('keydown', e => {
    if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.metaKey || e.ctrlKey || e.altKey || !location.pathname.startsWith('/film/')) return;
    if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]') || document.querySelector('.fx-sheetwrap:not([hidden]):not(.out)')) return;
    if (stepFilm(e.key === 'ArrowRight' ? 1 : -1)) e.preventDefault();
  });
  // where a plan film sits in your plan, for its page
  function planWeek(key) {
    const D = window.D; if (!D || !Array.isArray(D.W) || !key || kind === 'list') return null;
    const WK = fxCompact(D), cur = fxCur(WK, Store.data);
    for (let w = 1; w <= WK.length; w++) if (WK[w - 1][0].includes(key)) return {w, now: w === cur, done: !!Store.data[key]};
    return null;
  }
  // Stats: the profile's Letterboxd-style stats, built from your own diary on this device (even with the diary hidden from your profile)
  const statsKeep = {};
  const diaryNav = on => {
    const L = (en, fa) => typeof fxLocale !== 'undefined' ? fxLocale.t(en, fa) : en;
    return `<nav class="fx-years fx-seg fx-dseg" aria-label="${L('Diary', 'دفترچه تماشا')}">${[['diary', L('Diary', 'دفترچه تماشا')], ['stats', L('Stats', 'کارنامه تماشا')]].map(([v, l]) => `<button type="button" data-nav="${v}" aria-pressed="${on === v}">${l}</button>`).join('')}</nav>`;
  };
  const STATS = {
    id: 'stats', hidden: true, label: {en: 'Stats', fa: 'کارنامه تماشا'},
    view: () => {
      const L = (en, fa) => typeof fxLocale !== 'undefined' ? fxLocale.t(en, fa) : en;
      return `<header class="fx-head"><div class="fx-hrow"><h1 class="fx-h1">${L('Stats', 'کارنامه تماشا')}</h1></div>${diaryNav('stats')}</header><div class="fx-statsroot"></div>`;
    },
    after(el) {
      const box = el.querySelector('.fx-statsroot'); if (!box || typeof fxProfile !== 'function' || !FX) return;
      let data;
      try { data = fxDiarySnapshot(FX.plan(), Store.data, k => Posters.src(k)); }
      catch (err) {
        console.error('Stats unavailable', err);
        box.textContent = 'Stats couldn’t load. Try reloading this page.';
        return;
      }
      if (!(data.diary || []).length && !(data.seen || []).length) { box.innerHTML = '<div class="fx-blank"><p class="fx-muted"><strong>Your viewing patterns will take shape here.</strong>Log a few films using + Log film in the top bar to see your directors, decades, countries, and annual highlights.</p></div>'; return; }
      fxProfile(box, 'me', '', {data, only: 'stats', keep: statsKeep, lang: () => typeof fxLocale !== 'undefined' ? fxLocale.get() : 'en', filmHref: fxNav.film, dirHref: fxNav.director});
    },
    click: b => !!b.closest('.fx-statsroot'),
  };
  // what your current plan is, in a few words (the builder says it will replace it)
  function planName() {
    const k = Store.data['cfg:plan'];
    if (k === 'sample') return '“Five Years of Cinema”';
    if (k === 'list') return 'your list';
    if (k === 'own') return window.D && window.D.gen ? 'the plan you built on ' + fxCat.longDay(window.D.gen.made) : 'your own plan';
    return '';
  }
  let PB = null;
  function planner(inApp) {
    if (!PB && typeof fxPlanner === 'function') PB = fxPlanner({wl: FR ? FR.wl : null, plan: planName, save: savePlanAndStart, leave: () => onboard()});
    if (PB) PB.inApp = inApp;
    return PB;
  }
  async function savePlanAndStart(D) {
    const old = kind && window.D && window.D !== D ? window.D : null;
    const ok = await CloudSync.savePlan(D);
    if (!ok) return false;
    if (old) unlinkPlan(old);  // a new plan in place of another: the diary keeps everything logged through the old one
    (D.posters || []).forEach(([k, p]) => { if (p) Posters.put(k, p); });
    Store.set('cfg:since', today());
    history.replaceState(Object.assign({}, history.state), '', '/week');
    if (Store.data['cfg:plan'] === 'own') start(); else Store.set('cfg:plan', 'own');
    window.scrollTo(0, 0);
    return true;
  }
  async function start() {
    fresh();
    if (typeof fxLocale !== 'undefined') fxLocale.syncFromStore();
    kind = Store.data['cfg:plan'];
    let D;
    try { D = await planData(); } catch (e) { kind = ''; Store.set('cfg:plan', null); onboard(); return; }
    // "Five Years of Cinema" was one person's plan and isn't offered anymore: whoever still follows it moves off it
    // (their diary rewritten so nothing in it depends on the plan) and chooses a plan of their own. The plan's file
    // stays on the site until then, since the move needs it.
    if (kind === 'sample') {
      // everything this account has must be here first (a new device gets it from the site page by page)
      try { await CloudSync.run(); } catch (e) {}
      for (let t = 0; t < 100 && CloudSync.status && CloudSync.status().state === 'busy'; t++) await new Promise(r => setTimeout(r, 200));
      if (Store.data['cfg:plan'] !== 'sample') { kind = ''; if (Store.data['cfg:plan']) start(); else onboard(); return; }
      unlinkPlan(D); Store.set('cfg:since', null); Store.set('cfg:plan', null); kind = ''; onboard('', '', 'retired'); return;
    }
    window.D = D;
    sig = kind === 'list' ? FXL.sig(Store.data) : '';
    // Keep the full plan accessible from This Week.
    const PM = kind !== 'list' && typeof fxPlanMap === 'function' ? fxPlanMap() : null;
    // Keep the catalog and the last Discover filters across screens.
    if (!DX && typeof fxDiscover === 'function') DX = fxDiscover({wl: FR ? FR.wl : null, home: HM});
    if (!FP && typeof fxFilmPages === 'function') FP = fxFilmPages({seq: seqNow, step: stepFilm, wl: FR ? FR.wl : null, friendsOn: FR ? FR.friendsOn : null, ratings: keys => CloudSync.filmRatings(keys).then(r => r.ok ? r.j : null), addToList: LISTS ? f => LISTS.addTo(f) : null, planWeek, openEntry: ek => FX && FX.openEntry(ek)});
    // mountFocus paints the initial week synchronously before route() opens the URL.
    // Avoid starting Home's editorial and social requests on unrelated deep links.
    let mounting=/^\/(?:film|discover)(?:\/|$)/.test(location.pathname);
    FX = mountFocus(root, D, S, {posters: Posters, settings: CloudSync, letterboxd: LBX, list: kind === 'list' ? listAdapter() : null, plan: {reset, own: kind === 'own'},
      tabs: [FR, PM, DX, shelfTab, FP && FP.film, FP && FP.director, STATS, planner(true), ABOUT, PV, POP, ADMIN, SCE, ED.admin, HE, FE, CE, ED.guest, ED.public, INV].filter(Boolean), tabsFirst: !!FR, settingsGear: true, noLang: true, quickLog: true, startView: 'week', settingsExtra: planSettings,
      fullView: PM ? 'plan' : '', filmHref: fxNav.film, diaryNav, accountUI: AC ? where => AC.ui(where, () => FX && FX.render()) : null,
      primaryNav: [
        ['week','Home','M3 10 12 3l9 7v11h-6v-7H9v7H3z'],
        ['discover','Discover','M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M16 8l-2.5 5.5L8 16l2.5-5.5z'],
        ['editorial','Editorial','M4 4h16v16H4zM8 8h8M8 12h8M8 16h4'],
        ['diary','My Diary','M5 4h14a1 1 0 0 1 1 1v15l-4-2.5-4 2.5-4-2.5L4 20V5a1 1 0 0 1 1-1z']
      ],
      navigate: v => {
        if (v==='profile') fxNav.open('/u/'+CloudSync.me().username);
        else if (v==='editorial') fxNav.open('/editorial');
        else if (v==='diary') fxNav.open('/diary');
        else return false;
        return true;
      },
      afterDelete: view => { if (view === 'profile' && location.hash) fxNav.replace(location.pathname); },
      theme: TvTheme, topButton: AC ? on => AC.corner(on) : null, brand: (v, corner) => brandBar(corner), homeLabel: HM ? 'Home' : '', homeExtra: HM ? week => mounting ? '' : HM.html(week) : null, weekFold: HM ? 4 : 0, profileMore: true, onView: v => fxNav.note(pathOf(v)), onSettings: x => fxNav.note('/settings' + (x ? '/' + x : ''), x ? {fromIdx: 1} : {}),
      // a section's back link: to the list it was opened from, or to Settings when it was opened some other way
      settingsBack: () => { if (fxNav.state().fromIdx) history.back(); else fxNav.open('/settings', 'replace'); }, modal: {open: fxNav.modal, close: fxNav.unmodal}});
    const logTo = (t, y, md) => FX && FX.logFilm(t, y, md);
    if (FR) { FR.attach(() => FX && FX.render()); FR.setLogger(logTo); }
    if (PM) PM.attach(root, () => FX && FX.render());
    if (DX) DX.attach(root, () => FX && FX.render());
    if (FP) { FP.attach(root, () => FX && FX.render()); FP.setLogger(logTo); }
    if (PB) PB.attach(root, () => FX && FX.render());
    if (AC) {
      const isAc = b => [...b.attributes].some(a => a.name.startsWith('data-ac-'));
      root.addEventListener('click', e => { const b = e.target.closest('button'); if (b && isAc(b)) AC.click(b, () => FX && FX.render()); });
      root.addEventListener('submit', e => { const f = e.target.closest('form'); if (f && isAc(f)) { e.preventDefault(); AC.submit(f, () => FX && FX.render()); } });
      root.addEventListener('change', e => { if (e.target.matches && e.target.matches('input[data-ac-avfile]')) { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) AC.file(f, () => FX && FX.render()); } });
    }
    mounting=false;
    route(location.pathname + location.search, 'init');
    if (typeof fxSiteContent !== 'undefined') fxSiteContent.load(() => FX && FX.render());
    if (typeof fxLocale !== 'undefined') fxLocale.onChange(() => { if (FX) FX.renderNow(); else authScreen(); });
    root.addEventListener('input', e => { if (FR) FR.input(e.target); if (LISTS) LISTS.input(e.target); if (SCE && FX && FX.view() === 'content-editor') SCE.input(e.target); });
    root.addEventListener('change', e => { if (LISTS && e.target.matches && e.target.matches('input[type=checkbox][data-ls-f]')) LISTS.input(e.target); });
    root.addEventListener('submit', e => { const f = e.target.closest('form'); if (f && LISTS && LISTS.submit(f)) e.preventDefault(); });
    root.addEventListener('toggle', e => { if (FR && e.target.matches && e.target.matches('details.fx-wl')) FR.wlOpen(e.target.open); }, true);
    root.addEventListener('click', e => {
      const h = e.target.closest('button'); if (h && HM && HM.click(h)) return;
      if (h && h.dataset.pvfollow) { pvFollow(h.dataset.pvfollow); return; }
      if (h && LISTS && LISTS.click(h)) return;
    });
    CloudSync.setPayload(() => {
      const out = fxShare(FX.plan(), Store.data, k => Posters.src(k));
      if (!FR || Store.data['cfg:pubdiary'] === '0' || Store.data['cfg:pubwl'] === '0') return out;
      const o = JSON.parse(out); o.wl = FR.wl.list().slice(0, 6000).map(x => ({t: x.t, y: x.y || 0, tm: x.tm || 0, p: x.p || ''}));
      return JSON.stringify(o);
    });
    enrichSoon(); setTimeout(lbPull, 2500);
  }
  function planSettings() {
    return typeof fxPlanner === 'function' ? `<section class="fx-card"><h2>Build a new plan</h2><p class="fx-muted">A schedule made from the Discover catalog, with your choice of length, pace and balance. It leaves out everything you’ve logged, so it’s worth rebuilding after you bring in your Letterboxd history.</p><div class="fx-row"><a class="fx-btn" href="/plan/new" data-app>Build a new plan</a></div></section>` : '';
  }
  function reset() { firstSetup = false; unlinkPlan(window.D); Store.set('cfg:since', null); Store.set('cfg:plan', null); kind = ''; onboard(); window.scrollTo(0, 0); }
  // before a plan goes: the diary entries that lean on it are rewritten to stand on their own (focus.js, fxUnlink)
  function unlinkPlan(D) {
    if (!D || !Array.isArray(D.F) || typeof fxUnlink !== 'function') return 0;
    const path = k => { const m = String(Posters.src(k) || '').match(/\/t\/p\/(?:w\d+|original)(\/[A-Za-z0-9._-]+)$/); return m ? m[1] : ''; };
    const sets = fxUnlink(D, Store.data, path);
    sets.forEach(([k, v]) => Store.set(k, v));
    return sets.length;
  }
  let rt = null;
  function planChanged() {
    clearTimeout(rt);
    rt = setTimeout(async () => {
      if (!CloudSync.me() || keyHold) return;
      const want = Store.data['cfg:plan'] || '';
      if (want !== kind) { if (want) start(); else if (FX) onboard(); return; }
      if (FX && kind === 'list') { const sg = FXL.sig(Store.data); if (sg !== sig) { sig = sg; const D = await planData(); window.D = D; FX.setPlan(D); return; } }
      if (FX) FX.render();
    }, 60);
  }
  function choose(k) { firstSetup = false; Store.set('cfg:plan', k); if (!Store.data['cfg:since']) Store.set('cfg:since', today()); start(); window.scrollTo(0, 0); }

  // ---- first time in: how to fill the weeks, or bring everything over from the old site ----
  function onboard(note, cls, intro) {
    fresh();
    const t = T(), pw = FXL.perWeek(Store.data), me = CloudSync.me();
    const opening = firstSetup && intro !== 'retired' && HM;
    const welcome = opening ? `<header class="he-bar">${FX_BRAND.word({h:18})}
      <button class="fx-btn primary" data-ostart="list">Explore TVC15</button></header>
      <div class="take-invite"><button class="fx-btn" data-first-take>First Take</button>
        <span>Pick a few films to guide Tonight, or <button class="fx-link" data-skip-take>skip for now</button>.</span></div>
      <div class="hm-page" data-home-welcome>${HM.welcome()}</div>
      <h2>Other ways to begin</h2><p>You can also find these options in Settings.</p>` : '';
    shell(opening ? welcome + options() : `<header class="fx-head"><div class="fx-hrow"><div class="fx-eye">${esc(t.hi(me ? me.username : ''))}</div></div><h1 class="fx-h1">${intro === 'retired' ? 'Your diary is all here' : 'You’re in'}</h1>
      <p class="fx-lede">Where would you like to begin? You can change your plan in Settings and keep every diary entry.</p></header>
      ${intro === 'retired' ? `<section class="fx-card ob-retired"><h2>Time for a plan of your own</h2><p>“Five Years of Cinema” was one person’s plan, and TVC15 doesn’t offer it anymore. Your diary, ratings, reviews and likes are all still here. Choose how you’d like to fill your weeks from now on.</p></section>` : ''}
      ${options()}`, opening ? 'home-intro' : '');
    function options() { return `<div class="ob-opts">
        <button type="button" class="ob-opt" ${opening ? 'data-diary-start' : 'data-ostart="list"'}><b>Just keep a diary</b><span>Keep notes on the films you see.</span></button>
        ${typeof fxPlanner === 'function' ? `<button type="button" class="ob-opt" data-obuild><b>Make me a plan</b><span>Choose your pace and interests, then preview your first few weeks.</span></button>` : ''}
        <label class="ob-opt fx-file"><b>Start from my Letterboxd watchlist</b><span>On Letterboxd, open Settings → Data → Export your data. Unzip it and choose watchlist.csv here to start a plan. To import into your TVC15 Watchlist instead, choose that CSV in Settings → Letterboxd. Use the ZIP there for your full history.</span><input type="file" accept=".csv,text/csv" data-oimport multiple></label>
      </div>
      <p class="fx-note" data-oprog ${busy ? '' : 'hidden'}></p>
      ${note ? `<p class="fx-note ${cls || 'bad'}">${esc(note)}</p>` : ''}
      <details class="fx-more ob-old"><summary>${t.h4}</summary><p class="fx-muted">${t.p4}</p><div class="fx-row"><label class="fx-btn fx-file">${t.b4}<input type="file" accept=".json,application/json" data-omove></label></div></details>
      <div class="fx-row"><button type="button" class="fx-link" data-osignout>${t.signOut}</button></div>`; }
    root.addEventListener('click', async e => {
      if (opening) {
        if (e.target.closest('[data-first-take]')) { firstTake(()=>choose('list')); return; }
        if (e.target.closest('[data-skip-take]')) { choose('list'); return; }
        const link = e.target.closest('[data-home-welcome] a');
        if (link || e.target.closest('[data-diary-start]')) {
          e.preventDefault();
          history.replaceState(null,'',link?.href || '/diary');
          choose('list'); return;
        }
        const action = e.target.closest('button');
        if (action && HM.click(action)) return;
      }
      const b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-osignout')) { await CloudSync.disconnect(); return; }
      if (b.dataset.opw) { S.set('cfg:perweek', Math.max(1, Math.min(14, FXL.perWeek(Store.data) + +b.dataset.opw))); onboard(); return; }
      if (b.dataset.ostart) choose(b.dataset.ostart);
      if (b.hasAttribute('data-obuild')) { fresh(); planner(false).host(root); window.scrollTo(0, 0); }
    });
    root.addEventListener('change', async e => {
      if (e.target.matches('[data-omove]')) { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) moveIn(f); return; }
      if (!e.target.matches('[data-oimport]')) return;
      const files = [...(e.target.files || [])]; e.target.value = '';
      if (!files.length) return;
      files.sort((a, b) => (/diary|reviews/i.test(a.name) ? 0 : 1) - (/diary|reviews/i.test(b.name) ? 0 : 1));
      busy = true; let gotList = false, msg = '';
      const prog = root.querySelector('[data-oprog]'); if (prog) prog.hidden = false;
      for (const f of files) {
        const r = await importCsv(await f.text(), f.name, (d, n) => { const el = root.querySelector('[data-oprog]'); if (el) el.textContent = T().importing(num(d), num(n)); });
        if (r.kind === 'list') gotList = true;
        else if (r.kind !== 'diary') msg = r.kind === 'nodates' ? T().nodates : T().bad;
      }
      busy = false;
      if (gotList) choose('list'); else onboard(msg, 'bad');
    });
  }
  // the file the old site downloads (Settings → Backup → Download everything): entries as they were, plus the plan
  async function moveIn(file) {
    let o;
    try { o = JSON.parse(await file.text()); } catch (e) { o = null; }
    if (!o || o.app !== 'five-years-cinema' || !o.e || typeof o.e !== 'object') { onboard(T().badMove); return; }
    const e = {};
    Object.entries(o.e).forEach(([k, v]) => { if (Array.isArray(v) && v.length === 2 && typeof k === 'string' && k.length <= 200 && !/^(cfg:tmdb|cfg:share|lbsync:)/.test(k)) e[k] = v; });
    onboard(T().moving(num(Object.keys(e).length)), 'busy');
    Store.mergeIn(e);
    CloudSync.touch(Object.keys(e));
    if (o.plan && Array.isArray(o.plan.F) && Array.isArray(o.plan.W)) {
      await CloudSync.savePlan(o.plan);
      // the plan started the day its first film was ticked
      const KI = fxKeyIdx(o.plan), first = Object.keys(KI).map(k => Store.data[k]).filter(v => /^\d{4}-\d\d-\d\d$/.test(v || '')).sort()[0];
      if (!Store.data['cfg:since']) Store.set('cfg:since', first || today());
      Store.set('cfg:plan', 'own');
    }
    const me = CloudSync.me();
    if (me && !Store.data['cfg:share']) Store.set('cfg:share', me.username);
    await CloudSync.run();
    if (Store.data['cfg:plan']) start(); else onboard(T().moved, 'ok');
  }

  // ================= /u/<name>: a member's profile =================
  // For members it's a screen of the app (the tab bar, Back, the corner); for visitors, a page of its own. Each tab has
  // an address, the way Letterboxd's do (/u/<name>/films, /diary, /reviews, /watchlist, /lists, /stats, /week; /u/<name> is
  // the first, the diary); and its other
  // parts: /u/<name>/followers, /u/<name>/following, /u/<name>/list/<slug> (a list anyone can open when it's public).
  // Your own profile, inside the app, is built from this device, so it shows everything, the private parts too.
  let curPF = null;
  const U_PATH = /^\/u\/([a-z0-9_]{3,24})(?:\/(followers|following|films|diary|reviews|watchlist|lists|stats|week|list\/[a-z0-9-]{1,80}))?\/?$/;
  const TAB_OF = {films: 'films', diary: 'diary', reviews: 'reviews', watchlist: 'wl', lists: 'lists', stats: 'stats', week: 'now'};
  const SLUG_OF = Object.fromEntries(Object.entries(TAB_OF).map(([s, t]) => [t, s]));
  const tabPath = (name, t) => '/u/' + name + (SLUG_OF[t] ? '/' + SLUG_OF[t] : '');
  // what's private on your own profile, in a sentence (nothing when it's all public)
  function privNote() {
    const S = Store.data;
    if (!S['cfg:share']) return 'Your profile is private. Only you can see it.';
    if (S['cfg:pubdiary'] === '0') return 'Only you can see your films, diary, reviews, stats and watchlist.';
    if (S['cfg:pubwl'] === '0') return 'Only you can see your watchlist.';
    return '';
  }
  // Private projection for this device only. Publishing still respects cfg:pubdiary.
  function localDiary() {
    const plan = FX ? FX.plan() : (window.D || {F: [], W: []});
    return fxProfileData(plan, {...Store.data, 'cfg:pubdiary': null}, k => Posters.src(k));
  }
  function ownData() {
    let d;
    try { d = localDiary(); } catch (err) { console.error('Diary unavailable', err); d = {diary: []}; }
    if (FR && FR.wl) d.wl = FR.wl.list().map(x => ({t: x.t, y: x.y || 0, tm: x.tm || 0, p: x.p || ''}));
    d.av = +((CloudSync.me() || {}).av) || 0;
    return d;
  }
  let ownStamp = 0;
  function makeProfile(name, eid, el, inApp, tab) {
    const me = CloudSync.me(), own = !!inApp && !!me && me.username === name;
    let meta = null, mine = null, pmore = false, pblock = false, pnote = '', PF = null;
    const rer = () => PF && PF.render();
    const metaHtml = L => {
      const t = GT[L === 'fa' ? 'fa' : 'en'], fa = n => L === 'fa' ? Number(n).toLocaleString('fa-IR') : String(n);
      const note = own && privNote() ? `<p class="pf-priv"><svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="7.5" rx="1.6"/><path d="M5.2 7V5.2a2.8 2.8 0 0 1 5.6 0V7" fill="none"/></svg><span>${esc(privNote())} <a href="/settings/privacy">Privacy settings</a></span></p>` : '';
      const edit = '<a class="fx-btn" href="/settings/profile">Edit profile</a>' +
        (own ? '<button type="button" class="fx-btn" data-first-take>First Take</button>' : '');
      if (!meta) return own ? `<div class="fx-pmeta">${edit}</div>${note}` : '';
      let btn = '';
      if (!me) btn = `<a class="fx-btn" href="/">${t.join}</a>`;
      else if (meta.self) btn = edit;
      else btn = `<button type="button" class="fx-btn${meta.follows ? '' : ' primary'}" data-pfollow aria-pressed="${!!meta.follows}">${meta.follows ? t.unfollow : t.follow}</button>`
        + `<button type="button" class="fx-link" data-pmore aria-expanded="${pmore}">More</button>`;
      let more = '';
      if (me && !meta.self && pmore) {
        more = `<div class="fx-pmore">${meta.followsYou ? `<button type="button" class="fx-btn" data-prmfollower>Remove @${esc(name)} as a follower</button>` : ''}`
          + (pblock ? `<p class="fx-note bad">Block @${esc(name)}? They won’t be able to follow you, react to or comment on your entries, or see your profile while signed in. They aren’t told.</p><div class="fx-row"><button type="button" class="fx-btn fx-danger" data-pblockyes>Block</button><button type="button" class="fx-btn" data-pblockno>Cancel</button></div>`
            : `<button type="button" class="fx-btn" data-pblock>Block @${esc(name)}</button>`) + (pnote ? `<p class="fx-note ok">${esc(pnote)}</p>` : '') + '</div>';
      }
      const cnt = (n, which, label) => `<a class="pf-cnt" href="/u/${esc(name)}/${which}"><b>${esc(fa(n))}</b> ${label}</a>`;
      return `<div class="fx-pmeta"><span class="pf-cnts">${cnt(meta.followers, 'followers', meta.followers === 1 ? 'follower' : 'followers')}${cnt(meta.following, 'following', 'following')}${meta.followsYou && !meta.self ? '<span class="fx-badge">Follows you</span>' : ''}</span>${btn}</div>${more}${note}`;
    };
    PF = fxProfile(el, name, eid, {
      clean: true, base: location.origin + '/u/' + name, lbProxy: '/api/lb/', mine: () => mine, site: C.siteName || 'Film Diary', top: inApp ? '' : brandBar(),
      // someone's profile as they published it; yours, as it is on this device
      source: own ? null : '/api/u/' + name, data: own ? ownData() : null,
      // a film shown without a poster (a watchlist brought in from Letterboxd, say): the catalog's, if it has the film
      fill: f => {
        if (typeof fxCat === 'undefined') return null;
        if (!fxCat.get()) { if (fxCat.status() === 'idle') fxCat.load().then(rer, () => {}); return null; }
        const c = fxCat.credit(f);
        return c && c.tm > 0 ? {tm: c.tm, p: /^\/[A-Za-z0-9._-]+$/.test(c.p || '') ? 'https://image.tmdb.org/t/p/w185' + c.p : ''} : null;
      },
      // the tab's address follows the tab (Back still leaves the profile in one step)
      profileHref: '/u/' + name,
      canShare: () => !own || (Store.data['cfg:share'] === name && Store.data['cfg:pubdiary'] !== '0'),
      editEntry: own ? (id,remove) => {
        if (!FX || CloudSync.me()?.username !== name) return;
        const entry = fxDiary(FX.plan(),Store.data).find(e => fxEid(Store.data,e.k) === id);
        if (entry) FX.openEntry(entry.k, remove);
      } : null,
      // inside the app an entry is a screen of its own: Back returns to wherever you were (the feed, the film, the diary)
      openEntry: inApp ? eid => fxNav.open(location.pathname + '#' + eid) : null,
      back: inApp ? () => fxNav.back('/u/' + name) : null, canBack: inApp ? () => fxNav.depth() > 0 : null,
      tab: tab || '', noWeek: own, onTab: t => { const u = tabPath(name, t); if (inApp) fxNav.replace(u); else if (u !== location.pathname) history.replaceState(history.state, '', u); },
      // a member's films open on the site's own film pages; a visitor's go to Letterboxd
      filmHref: me ? fxNav.film : null, dirHref: me ? fxNav.director : null,
      // on someone else's grids, the films you've seen too
      seenMine: f => !!mine && mine.has(+f.tm > 0 ? 'tm' + f.tm : norm(String(f.t || '').replace(/\s*\(\d{4}\)\s*$/, '')) + '|' + (+f.y || 0)),
      wlMine: f => !!(FR && FR.wl && FR.wl.has(f)),
      avatar: d => typeof fxAvatar === 'function' ? fxAvatar(name, d.name, d.av, 'xl') : '',
      lang: () => typeof fxLocale !== 'undefined' ? fxLocale.get() : 'en',
      // their lists, as a tab of the profile
      extraTabs: LISTS ? [{id: 'lists', label: 'Lists', view: () => LISTS.profileTab(name, !!me && me.username === name)}] : [],
      headerExtra: metaHtml,
      onButton: (b, render) => {
        if (own && b.hasAttribute('data-first-take')) { firstTake(); return true; }
        if (LISTS && LISTS.click(b)) return true;
        if (!meta) return false;
        if (b.hasAttribute('data-pmore')) { pmore = !pmore; pblock = false; pnote = ''; render(); return true; }
        if (b.hasAttribute('data-pblock')) { pblock = true; render(); return true; }
        if (b.hasAttribute('data-pblockno')) { pblock = false; render(); return true; }
        if (b.hasAttribute('data-pblockyes')) { CloudSync.block(name, true).then(r => { if (r.ok) { HM?.refresh(); if (inApp) fxNav.open('/settings/privacy'); else location.href = '/settings/privacy'; } }); return true; }
        if (b.hasAttribute('data-prmfollower')) { CloudSync.removeFollower(name).then(r => { if (r.ok) { meta.followsYou = false; meta.followers = Math.max(0, meta.followers - 1); pnote = '@' + name + ' no longer follows you.'; render(); } }); return true; }
        if (!b.hasAttribute('data-pfollow')) return false;
        const on = !meta.follows; meta.follows = on; meta.followers += on ? 1 : -1; render(); typeof fxOSD === 'function' && fxOSD(on ? 'Following' : 'Unfollowed');
        CloudSync.follow(name, on).then(r => { if (!r.ok) { meta.follows = !on; meta.followers += on ? -1 : 1; render(); } });
        ppl.clear();
        return true;
      },
    });
    CloudSync.meta(name).then(r => { if (r.ok) { meta = r.j; rer(); } });
    // a member visiting someone else: their own diary, ready for the taste match
    if (me && me.username !== name) myFilms(me.username).then(x => { mine = x; rer(); });
    curPF = PF;
    return PF;
  }
  // who follows someone, and whom they follow
  const ppl = new Map();
  function peopleView(name, which, inApp) {
    const k = name + '/' + which; let st = ppl.get(k);
    if (!st) { st = {state: 'loading', people: []}; ppl.set(k, st); CloudSync.follows(name, which).then(r => { st.state = r.ok ? 'ready' : 'none'; st.people = r.ok ? r.j.people || [] : []; redrawAll(); }); }
    const me = CloudSync.me(), seg = ['followers', 'following'].map(w => `<a class="fx-btn${w === which ? ' primary' : ''}" href="/u/${esc(name)}/${w}" aria-current="${w === which ? 'page' : 'false'}">${w === 'followers' ? 'Followers' : 'Following'}</a>`).join('');
    let h = `<header class="fx-head"><div class="fx-hrow"><a class="fx-link fx-bk" href="/u/${esc(name)}">@${esc(name)}</a></div><h1 class="fx-h1">${which === 'followers' ? 'Followers' : 'Following'}</h1><div class="fx-row pf-seg">${seg}</div></header>`;
    if (st.state === 'loading') return h + '<p class="fx-muted">Tuning in…</p>';
    if (st.state === 'none') return h + '<p class="fx-muted">This profile isn’t public.</p>';
    if (!st.people.length) return h + `<div class="fx-blank"><p class="fx-muted">${which === 'followers' ? 'No followers yet.' : 'Not following anyone yet.'}</p></div>`;
    return h + `<ul class="fx-people pf-people">${st.people.map(x => `<li><a class="pf-who" href="/u/${esc(x.username)}">${typeof fxAvatar === 'function' ? fxAvatar(x.username, x.name, x.av, 'm') : ''}<span><b dir="auto">${esc(x.name || x.username)}</b><small>@${esc(x.username)}</small></span></a>`
      + (me && !x.you ? `<button type="button" class="fx-btn${x.following ? '' : ' primary'}" data-pvfollow="${esc(x.username)}" aria-pressed="${x.following}">${x.following ? 'Following' : 'Follow'}</button>` : x.you ? '<span class="fx-muted">You</span>' : '') + '</li>').join('')}</ul>`;
  }
  async function pvFollow(u) {
    const all = [...ppl.values()].flatMap(st => st.people.filter(x => x.username === u));
    if (!all.length) return;
    const on = !all[0].following; all.forEach(x => { x.following = on; }); redrawAll();
    typeof fxOSD === 'function' && fxOSD(on ? 'Following' : 'Unfollowed');
    const r = await CloudSync.follow(u, on);
    if (!r.ok) { all.forEach(x => { x.following = !on; }); redrawAll(); }
  }
  // inside the app: a screen that isn't in the bar
  const PV = (() => {
    let name = '', sub = '', el = null, PFi = null, built = -1;
    return {
      id: 'profile', hidden: true, label: {en: 'Profile', fa: 'Profile'},
      open(n, s, eid) {
        const tab = TAB_OF[s || ''] || '';
        sub = tab ? '' : s || '';
        const me = CloudSync.me(), own = !!me && me.username === n;
        // your own profile is built again when something changed since (a film logged, a watchlist film added)
        if (n !== name || !PFi || (own && built !== ownStamp)) {
          if (PFi) PFi.stop();
          name = n; el = document.createElement('div'); el.className = 'pf-in'; built = ownStamp;
          // the profile's own buttons are its own: the app around it doesn't act on them too
          el.addEventListener('click', e => { if (e.target.closest('button')) e.stopPropagation(); });
          PFi = makeProfile(n, eid || '', el, true, tab);
        } else { curPF = PFi; if (!sub) { PFi.setEntry(eid || ''); PFi.setTab(tab || 'now'); } }
      },
      view() {
        if (sub === 'followers' || sub === 'following') return peopleView(name, sub, true);
        if (sub.startsWith('list/')) return LISTS ? LISTS.page(name, sub.slice(5), true) : '';
        return '<div class="pf-host"></div>';
      },
      after(root) {
        if (sub) return;
        const h = root.querySelector('.pf-host');
        if (!h || !el) return;
        if (el.parentNode !== h) h.appendChild(el);
        if (PFi && built !== ownStamp && CloudSync.me()?.username === name) {
          PFi.updateLocal(ownData());
          built = ownStamp;
        }
      },
      url: () => (sub ? '/u/' + name + '/' + sub : tabPath(name, PFi ? PFi.tab() : '')) + (!sub && /^#[a-z0-9-]{1,120}$/i.test(location.hash) ? location.hash : ''),
      left() { if (LISTS) LISTS.reset(); },
    };
  })();
  // a visitor: the page on its own
  let standalone = null;
  function redrawAll(force) { if (FX) { if (force) FX.renderNow(); else FX.render(); } if (curPF) curPF.render(); if (standalone) standalone(); }
  function profilePage(name, sub) {
    fresh();
    if (sub === 'followers' || sub === 'following') { standalone = () => shell(brandBar() + peopleView(name, sub, false), 'fx-share'); standalone(); return; }
    if (sub && sub.startsWith('list/')) { standalone = () => shell(brandBar() + (LISTS ? LISTS.page(name, sub.slice(5), false) : ''), 'fx-share'); standalone(); return; }
    const m = location.hash.match(/^#([a-z0-9-]{1,120})$/i), eid = m ? m[1] : '';
    if (!eid) fxNav.restore(fxNav.savedY());  // back from a film opened here: the same place on the profile
    PF = makeProfile(name, eid, root, false, TAB_OF[sub] || '');
  }
  async function myFilms(username) {
    const out = new Map();
    const add = e => { if (!e || typeof e.t !== 'string') return; const k = +e.tm > 0 ? 'tm' + e.tm : norm(e.t) + '|' + (+e.y || 0), o = out.get(k); if (!o) out.set(k, {t: e.t, y: +e.y || 0, tm: +e.tm || 0, r: +e.r || 0}); else if (!o.r && e.r) o.r = +e.r; };
    try {
      const r = await fetch('/api/u/' + username, {cache: 'no-store'});
      if (r.ok) { const j = await r.json(); ((j.data && j.data.diary) || []).forEach(add); ((j.data && j.data.seen) || []).forEach(add); return out; }
    } catch (e) {}
    // a private profile: build it from this device's copy
    try {
      await Store.load();
      const D = Store.data['cfg:plan'] ? await planData() : {F: [], W: []};
      const p = fxDiarySnapshot(D, Store.data, () => '');
      (p.diary || []).forEach(add); (p.seen || []).forEach(add);
    } catch (e) {}
    return out;
  }

  // ================= which face =================
  async function home() {
    const um = location.pathname.match(U_PATH), jm = location.pathname.match(/^\/join\/([a-z0-9]{8,24})\/?$/);
    await Store.load();
    // links from emails: confirming an address, resetting a password; and the forgot-password page
    const vm = location.pathname.match(/^\/verify-email\/([A-Za-z0-9_-]{40,50})\/?$/), rm = location.pathname.match(/^\/reset\/([A-Za-z0-9_-]{40,50})\/?$/);
    if (vm) { verifyScreen(vm[1]); return; }
    if (rm) { resetScreen(rm[1]); return; }
    if (/^\/forgot\/?$/.test(location.pathname) && !CloudSync.me()) { authMode = 'rec'; authScreen(); return; }
    // an invite link: the sign-up page, saying who it's from; already a member: Home
    if (jm) { if (CloudSync.me()) history.replaceState(null, '', '/'); else { join = {code: jm[1]}; authMode = 'up'; authScreen(); return; } }
    // a visitor sees a profile (or a list) on its own; a member, inside the app
    if (um && !CloudSync.me()) { profilePage(um[1], um[2] || ''); return; }
    let me = CloudSync.me();
    if (!me && /^\/editorial(?:\/|$)/.test(location.pathname)) {
      fresh();
      ED.openPublic(location.pathname.replace(/\/+$/, ''), new URLSearchParams(location.search));
      standalone = () => shell(brandBar() + ED.public.view(), 'fx-about');
      standalone(); return;
    }
    if (!me && /^\/about\/?$/.test(location.pathname)) { fresh(); shell(AC.about(), 'fx-about'); root.addEventListener('click', e => { if (e.target.closest('[data-ac-back]')) { if (history.length > 1) history.back(); else location.href = '/'; } }); return; }
    if (!me) { authScreen(); return; }
    HM?.refresh();
    if (Store.data['cfg:plan']) start();
    else { firstSetup = true; onboard(); }
    me = await CloudSync.check();
    if (!me) { authScreen(); return; }
    CloudSync.run();
  }
  // offline: said at the top while it lasts (what you do is kept on this device and goes up when you're back)
  const offBar = document.createElement('div');
  offBar.className = 'fx-offline'; offBar.setAttribute('role', 'status'); offBar.hidden = navigator.onLine !== false;
  offBar.textContent = 'You’re offline. Everything you do is saved on this device and syncs when you’re back.';
  document.body.appendChild(offBar);
  const OFF = offBar.textContent, SLOW = 'TVC15 is slow right now. Everything you do is saved on this device and syncs when it’s back.';
  const LIMIT = 'TVC15 has used up today’s free database allowance. What you do is saved on this device and syncs after 3:30 Tehran time (midnight UTC).';
  const bar = () => { const st = CloudSync.status(), slow = st.state === 'err' && /^(timeout|server|dblimit|http5\d\d)$/.test(st.code || ''); offBar.textContent = navigator.onLine === false ? OFF : st.code === 'dblimit' ? LIMIT : SLOW; offBar.hidden = navigator.onLine !== false && !slow; };
  window.addEventListener('offline', bar); window.addEventListener('online', bar); CloudSync.onStatus(bar);
  CloudSync.onSignOut(() => { location.href = '/'; });
  CloudSync.onStatus(() => FX && FX.render());
  Store.onChange(() => { planChanged(); enrichSoon(); ownStamp++; });
  // Coalesce a whole log/import into one redraw, even offline with no sync response.
  let refreshDiary = 0;
  Store.onLocalChange(() => {
    ownStamp++;
    if (!refreshDiary && FX && (FX.view() === 'stats' || FX.view() === 'profile')) {
      refreshDiary = requestAnimationFrame(() => {
        refreshDiary = 0;
        if (FX && root.querySelector('.fx-statsroot, .pf-host')) FX.render();
      });
    }
  });
  Store.onLocalChange(k => {
    if (/^(v:|wx:|md:log:)/.test(k) || /^\d{4}-\d\d-\d\d$/.test(Store.data[k] || '')) enrichSoon();
  });
  Store.onLocalChange(k => {  // logging a film (or ticking it in the plan) takes it off the watchlist
    if (!FR || !/^\d{4}-\d\d-\d\d$/.test(Store.data[k] || '')) return;
    if (/^v:/.test(k)) setTimeout(() => FR.wlSeen(k.slice(2)), 0);
    else if (window.D && fxKeyIdx(window.D)[k] !== undefined) setTimeout(() => FR.wlSeen(k), 0);
  });
  Store.onLocalChange(k => { if (k === 'cfg:plan' || k === 'cfg:perweek' || String(k).startsWith('pl:')) planChanged(); if (k === 'cfg:lb') setTimeout(lbPull, 500); });
  setInterval(() => { if (document.visibilityState === 'visible') lbPull(); }, 30 * 60e3);
  home();
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
    // a phone keeps the site open in the background for days: coming back to it checks for a new version (which then loads)
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {}); });
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloaded && navigator.serviceWorker.controller) { reloaded = true; location.reload(); } });
  }
})();
