"""Build the multi-user site (Cloudflare Pages) into public/: the shared app files plus the account layer.
The server is functions/api/[[path]].js, which Cloudflare deploys from the same folder."""
import tempfile, hashlib, json, os, re, shutil, subprocess

HERE = os.path.dirname(os.path.abspath(__file__)) + '/'
SRC = HERE + 'src/shared/'
stage = tempfile.TemporaryDirectory(dir=HERE)
OUT = stage.name + '/'

# One ordered list drives the HTML, the output assets and offline shell.
scripts = ('config.js', 'i18n.js', 'brand.js', 'store.js', 'posters.js', 'fxcal.js', 'focus.js', 'diary.js', 'fxlb.js', 'play.js', 'statistics.js', 'wrapped.js', 'share.js', 'fxlist.js', 'cloudsync.js', 'content-editor.js', 'nav.js', 'catalog.js', 'atlas.js', 'geography.js', 'programmes.js', 'recommender.js', 'recommendations.js', 'personal.js', 'first-take.js', 'friends.js', 'search.js', 'discuss.js', 'rooms.js', 'clubs.js', 'home.js', 'in-focus.js', 'home-editor.js', 'lists.js', 'popular.js', 'admin.js', 'editorial.js', 'invites.js', 'news.js', 'planmap.js', 'discover.js', 'filmpage.js', 'planner.js', 'avatar.js', 'account.js', 'cloud.js')
for f in (*scripts[1:], 'theme.js', 'app.css', 'focus.css', 'sample-plan.json'):
    shared = SRC + f
    shutil.copy(shared if os.path.isfile(shared) else HERE + 'src/' + f, OUT + f)
with open(OUT + 'catalog.js', 'a') as catalog:
    keys = open(HERE + 'lib/archive.js').read()
    catalog.write('\n' + keys.replace('export function', 'function').rstrip() + '\n')
# Lazy route. Omit from the entry scripts and the service worker install list.
subprocess.run(['node', HERE + 'src/shelf/build.cjs', OUT + 'shelf.js'], check=True)
shutil.copytree(HERE + 'src/fonts', OUT + 'fonts')
shutil.copytree(HERE + 'src/emoji', OUT + 'emoji')
with open(OUT + 'focus.css', 'a') as css:
    css.write('\n' + open(HERE + 'src/emoji.css').read())
    css.write('\n' + open(HERE + 'src/club.css').read())
    css.write('\n' + open(HERE + 'src/home.css').read())
# the logo's icons and share image, drawn by brand/render.cjs from src/brand.js (drawn again if they're missing)
if not os.path.exists(HERE + 'brand/out/og.jpg'):
    subprocess.run(['node', HERE + 'brand/render.cjs'], check=True)
for f in ('icon.svg', 'icon32.png', 'apple-touch-icon.png', 'icon192.png', 'icon512.png', 'maskable512.png', 'og.jpg'):
    shutil.copy(HERE + 'brand/out/' + f, OUT + f)
# the Discover catalog, as the GitHub Action last built it (catalog/build.mjs); without one, Discover says it's on its way
if os.path.exists(HERE + 'catalog/dist/catalog.json'):
    os.makedirs(OUT + 'catalog')
    shutil.copy(HERE + 'catalog/dist/catalog.json', OUT + 'catalog/catalog.json')

# The site's name. MOVED: an old address that now sends everyone to the new one (empty: none).
NAME = 'TVC15'
MOVED_FROM, MOVED_TO = 'film-diary-cdo.pages.dev', 'https://tvc15.pages.dev'
open(OUT + 'config.js', 'w').write(f'''// The site's name and language.
const FY_CONFIG = {{siteName: '{NAME}', siteNameFa: '{NAME}', lang: 'en'}};
''' + (f'''// the site moved: the old address sends you to the same page at the new one
if (location.hostname === '{MOVED_FROM}') location.replace('{MOVED_TO}' + location.pathname + location.search + location.hash);
''' if MOVED_TO else ''))

DESC = 'A film diary and a cineclub. Follow friends, find films and join the conversation after the credits.'
CSP = ("default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; "
       # connect-src: the offline worker fetches posters and fonts itself, and the worker obeys the policy sent with sw.js
       "img-src 'self' data: blob: https://image.tmdb.org; connect-src 'self' https://image.tmdb.org https://fonts.googleapis.com https://fonts.gstatic.com; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'self'; object-src 'none'; frame-ancestors 'none'")
# Local Archivo and Cormorant Garamond. Vazirmatn for anything written in Persian
fonts = ('<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
         '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;500;700;800&display=swap">')
BOOT = subprocess.run(['node', '-e', "process.stdout.write(require(process.argv[1]).mark({h: 77, id: 'boot'}))", HERE + 'src/brand.js'], capture_output=True, text=True, check=True).stdout
# absolute paths throughout: the same page also answers at /u/<name>
index = f'''<!doctype html>
<html dir="ltr" lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="{CSP.replace("; frame-ancestors 'none'", '')}">
<meta name="referrer" content="no-referrer">
<meta name="theme-color" content="#EDEFEA" data-palette="light" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#121D1B" data-palette="dark" media="(prefers-color-scheme: dark)">
<script src="/theme.js"></script>
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="{NAME}">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="icon" href="/icon32.png" sizes="32x32">
<meta name="description" content="{DESC}">
<meta property="og:type" content="website">
<meta property="og:title" content="{NAME}">
<meta property="og:description" content="{DESC}">
<meta property="og:image" content="/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<title>{NAME}</title>
{fonts}
<link rel="stylesheet" href="/app.css">
<link rel="stylesheet" href="/focus.css">
</head>
<body>
<main id="root"><div class="boot" role="status" aria-label="Loading {NAME}">{BOOT}</div></main>
<noscript><p class="boot">This page needs JavaScript.</p></noscript>
''' + ''.join(f'<script src="/{s}"></script>\n' for s in scripts) + '</body>\n</html>\n'
assert 'dantalebi' not in index and 'Danial' not in index
open(OUT + 'index.html', 'w').write(index)

man = json.load(open(SRC + 'manifest.webmanifest'))
man.update({'name': NAME, 'short_name': NAME, 'description': DESC, 'start_url': '/', 'scope': '/', 'background_color': '#121D1B', 'theme_color': '#121D1B'})
for ic in man.get('icons', []):
    ic['src'] = '/' + ic['src'].lstrip('./')
json.dump(man, open(OUT + 'manifest.webmanifest', 'w'), ensure_ascii=False, indent=1)

# Cloudflare Pages: headers for every file
# every screen has an address (nav.js); all of them are the same page
APP_PATHS = ['/discuss', '/discuss/*', '/rooms', '/rooms/*', '/clubs', '/clubs/*', '/u/*', '/plan/*', '/film/*', '/director/*', '/discover', '/discover/*', '/popular', '/popular/*', '/admin', '/admin/content', '/admin/editorial', '/admin/editorial/*', '/editorial', '/editorial/*', '/guest-picks', '/guest-picks/*', '/invite', '/news', '/join/*', '/reset/*', '/verify-email/*', '/forgot', '/activity', '/activity/*', '/week', '/diary', '/stats', '/settings', '/settings/*', '/plan', '/list', '/about']
# (an exact path rewritten to /index.html gets redirected to / by Pages' pretty URLs, so those go to / itself)
open(OUT + '_redirects', 'w').write(''.join(f'{p}  {"/index.html" if p.endswith("*") else "/"}  200\n' for p in APP_PATHS))
open(OUT + '_headers', 'w').write(f'''/*
  Content-Security-Policy: {CSP}
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()
  Strict-Transport-Security: max-age=31536000
  X-Frame-Options: DENY
/sw.js
  Cache-Control: no-cache
/config.js
  Cache-Control: no-cache
''')

# ---- offline shell: the app's files from the cache; pages (/, /u/<name>) are the same index.html; /api never cached ----
# no /index.html in the list: Pages answers it with a redirect to /, and a page served from a stored redirect fails to open
shell = ['/'] + ['/' + s for s in scripts] + ['/theme.js', '/focus.css', '/app.css', '/sample-plan.json', '/manifest.webmanifest', '/icon.svg', '/icon32.png', '/apple-touch-icon.png', '/icon192.png', '/icon512.png', '/maskable512.png']
shell += ['/fonts/' + f for f in sorted(os.listdir(OUT + 'fonts')) if f.endswith('.woff2')]
h = hashlib.sha256()
for f in ['/index.html'] + shell[1:]:
    h.update(open(OUT + f.lstrip('/'), 'rb').read())
sw = open(HERE + 'src/sw.template.js').read().replace('__SHELL__', json.dumps(shell))
sw = sw.replace('__HASH__', hashlib.sha256((h.hexdigest() + sw).encode()).hexdigest()[:12])
# every outside host the worker fetches must be allowed by the policy it runs under, or those images fail
for host in re.findall(r"u\.host === '([^']+)'", sw):
    assert 'https://' + host in CSP.split('connect-src')[1].split(';')[0], host
open(OUT + 'sw.js', 'w').write(sw)
# Never delete public/ or unrelated files. Publish the worker last.
for base, _, files in os.walk(OUT):
    for name in files:
        file = os.path.join(base, name)
        dest = HERE + 'public/' + os.path.relpath(file, OUT)
        if name == 'sw.js':
            continue
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        os.replace(file, dest)
os.replace(OUT + 'sw.js', HERE + 'public/sw.js')
stage.cleanup()
print('Built TVC15 in cloud/public')
