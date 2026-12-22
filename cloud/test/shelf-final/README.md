# Local Phase 3D checks

Work from the cloud directory at staging revision 18acdc49 with the package changes applied. Use Node 24, Python 3, Playwright, Pillow and system Chromium. The comparison also uses only the earlier motion excerpts in stack.txt and prior.txt. These are test inputs only.

## Build and standalone

```sh
python build_cloud.py
mkdir -p evidence
(cd test/shelf-final && node build.cjs ../../evidence/Shelf.html)
python test/shelf-final/check.py evidence/Shelf.html
python test/shelf-final/focus.py evidence/Shelf.html evidence/focus.json
python test/shelf-final/boundaries.py evidence/Shelf.html evidence/boundaries.json
python test/shelf-final/previews.py evidence/Shelf.html
python test/shelf-final/compare.py evidence/Shelf.html evidence/performance.json
```

The standalone viewer embeds all scripts, styles, data and fonts. It only requests remote pictures at catalogue paths. The review controls store no account data. Testing intercepts requests locally. The comparison uses a uniform decode fixture for all variants. The A and previous C references take their movement and mounting code from the earlier studies, with common current data, artwork, CSS treatments and controls. The earlier unapproved graphics are never read. The JSON correct flag checks a mathematical fractional scroll target. Rounding to a browser pixel can change the nearest film for half-step ties. boundaries.py explicitly compares the observed index against actual CSS scroll positions. focus.py checks every exact stop.

## Local authenticated integration

Use only the supplied in-memory test server and its disposable identity. Start the server in a separate terminal, then run the checks from cloud. No external service or real account is required.

```sh
PROVISION_TEST_OWNER=1 node test/server.mjs 8798
```

```sh
python test/shelf-final/integration.py evidence
bash test/shelf-final/regression.sh evidence
```

The integration test intercepts the CDN with solid colour test data, and intercepts one public Guest Picks response for the optional route. It checks the real local image API fixture, saves and removes one cleared test override in temporary SQLite and toggles the disposable Watchlist. No synthetic image or fictional guest is built into the application. The regression script needs port 8790 free.

## Application audit

Prepare a clean copy of the exact staging revision. Start the two disposable servers in separate terminals. The same sql.cjs preload counts executions without SQL text or parameters. Use distinct log paths and do not send other requests during runs.

```sh
mkdir -p evidence/base
git archive 18acdc49 . | tar -x -C evidence/base
PROVISION_TEST_OWNER=1 node -r ./test/shelf-final/sql.cjs evidence/base/test/server.mjs 8796 > evidence/base.log
```

```sh
PROVISION_TEST_OWNER=1 node -r ./test/shelf-final/sql.cjs test/server.mjs 8797 > evidence/current.log
```

```sh
python test/shelf-final/audit.py evidence/site-before.json 2 8796 evidence/base.log
python test/shelf-final/audit.py evidence/site-after.json 2 8797 evidence/current.log
python test/shelf-final/report.py evidence
```

The baseline server copy contains no new route. For timing work, run browser benchmarks sequentially and close other intensive workloads. This harness reports the local uncompressed network path and counts, with blocked images and no service worker. It cannot provide production Core Web Vitals or remote D1 performance. The offline suite separately verifies service worker behaviour.
