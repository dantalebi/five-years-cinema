"""Generate measurements from the two audit runs and the matched renderer comparison."""
import json,sys,statistics,re,gzip
from pathlib import Path
art=Path(sys.argv[1])
site=[json.loads((art/('site-'+k+'.json')).read_text()) for k in ('before','after')]
perf=json.loads((art/'performance.json').read_text())
out=['# Phase 3D · measurement record', '', '## Application', '', 'Matched local Chromium runs against the staging snapshot and the integration candidate. Each value is the median of two fresh contexts with a signed-in disposable owner. Times are milliseconds. Ready measures from navigation to the first visible route-specific control or heading. Blocked is the sum above 50 ms across observed long tasks. The observer stops before the separate scroll sample.', '',
'| Page | View | Ready before → after | LCP before → after | Blocked before → after | API requests before → after | SQL calls before → after |',
'|---|---:|---:|---:|---:|---:|---:|']
def fmt(x):return str(round(x,1)) if x!=None else 'timeout'
def med(values):
    values=list(values)
    return statistics.median(values) if all(x!=None for x in values) else None
for i in range(6):
    groups=[a[i::6] for a in site]
    def pair(fn):
        return ' → '.join(fmt(med(fn(row) for row in group)) for group in groups)
    title=['Home','Discover','Film'][i%3]
    out.append('| '+' | '.join([title,str(groups[0][0]['width'])]+[pair(fn) for fn in [lambda r:r['ready'],lambda r:r['lcp'] if r['ready'] else None,lambda r:r['blocking'],lambda r:len(r['api']),lambda r:sum(r['sql'].values())]])+' |')
out+=['','A timed-out view never produced the requested content. Its early paint and empty scroll are excluded from comparisons. Blocking and call counts still cover the observation window. A two-run sample is sensitive to scheduling noise and cannot establish a trend.','','| Candidate | Width | Style + layout ms | Longest task ms | Heap MiB | Scroll p95 ms | API median / max ms | Media attempts / unique URLs |','|---|---:|---:|---:|---:|---:|---:|---:|']
for i in range(6):
    rows=site[1][i::6]
    times=[t for row in rows for path,t in row['api']]
    values=[fmt(med(fn(row) for row in rows)) for fn in [lambda r:r['RecalcStyleDuration']+r['LayoutDuration'],lambda r:r['longest'],lambda r:r['heapMiB'],lambda r:r['scroll'][2]]]
    out.append('| '+' | '.join([['Home','Discover','Film'][i%3],str(rows[0]['width'])]+values+[fmt(med(times))+' / '+fmt(max(times)),fmt(med(r['images'] for r in rows))+' / '+fmt(med(r['uniqueImages'] for r in rows))])+' |')
out+=['','The mobile profile uses 390 × 844, 4× CPU slowdown, 65 ms latency, 12 Mbps down and 3 Mbps up. Desktop uses 1280 × 800 without emulated throttling. The local server sends uncompressed assets without caching. Service workers are disabled for the cold run. SQL counts come from the disposable SQLite D1 adapter, including auth and background calls. They measure executions, excluding schema setup and transactions. They say nothing about remote D1 latency, billing, rows scanned, or edge cache performance. The browser’s API timings include network emulation and local scheduling.', '',
'The audit blocks external hosts. Media attempts include Chromium error paths and retries, with zero external image bytes delivered. Repeated attempts for a URL do not establish duplicate successful transfers. See the JSON records for exact local URL duplicates. The app JPEG, poster CDN and real TMDB response sizes still need a permitted staging capture.',
'', '## Matched shelf traversal','', 'Chromium '+perf['chromium']+', one run per cell, full length in 120 animation-frame steps, then 36 intervals during a reveal. All variants use the same local edition renderer and the same 342 × 513 solid-colour PNG decode fixture at every poster URL. No test fixture is included as review artwork. A runs the earlier Stack projection and keeps its complete collection mounted. Previous C uses the earlier entrance, moving rail and stand logic. Final C fixes the viewing line and virtualizes cases. These comparisons isolate layout and motion under a common renderer. They cannot establish real CDN or authentic poster decode performance. Larger sets traverse more films per second.','','| Width | Films | Layout | Scroll median / p95 / max ms | Reveal p95 ms | Peak mounted rail / DOM | Canvas MiB | JS heap MiB | First → last centre px |','|---|---:|---|---:|---:|---:|---:|---:|---:|']
for r in perf['data']:
    out.append('| '+' | '.join(map(str,[r['width'],r['count'],r['name'],' / '.join(map(str,r['frames'])),r['openingFrames'][1],str(r['slots'])+' / '+str(r['dom']),r['canvasMiB'],r['jsHeapMiB'],str(r['firstY'])+' → '+str(r['lastY'])]))+' |')
out+=['','Canvas memory estimates count distinct canvas backing surfaces at four bytes per pixel. Heap is a CDP sample after dismissal. Neither includes total GPU or decoded-image memory. All recorded frame intervals include browser scheduling. Both the common renderer and the test harness affect the result. Inspect performance.json for selection, restoration, outliers, and synchronous update work.']
(art/'Measurements.md').write_text('\n'.join(out)+'\n')
