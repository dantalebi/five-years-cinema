#!/usr/bin/env bash
# Every browser suite owns a fresh local DB. Stop only the server started here.
set -eu
cd "$(dirname "$0")/.."
OUT=${OUT:-$(mktemp -d)}
mkdir -p "$OUT"
export OUT
echo "Test output in $OUT"
pid=
stop_server() {
  if [[ -n $pid ]]; then
    kill "$pid" 2>/dev/null || true
    wait "$pid" 2>/dev/null || true
    pid=
  fi
}
trap stop_server EXIT
fail=0
run() {
  local name log
  name=$(basename "$1")
  log="$OUT/$name.log"
  echo "== $name"
  : > "$OUT/$name.server.log"
  local policy=legacy
  local provision_owner=0
  if [[ "$name" == feat_club_signup.cjs ]]; then policy=invite; local -x SIGNUP_CODE=club-test MAIL=0; fi
  if [[ "$name" == feat_verification.cjs ]]; then policy=email; fi
  case "$name" in feat_channel.cjs|feat_archive.cjs|feat_home.cjs|feat_admin.cjs|feat_editorial.cjs|feat_email.cjs|feat_guest_picks.cjs|feat_invite.cjs) provision_owner=1 ;; esac
  SIGNUP_POLICY=$policy PROVISION_TEST_OWNER=$provision_owner node test/server.mjs 8790 >> "$OUT/$name.server.log" 2>&1 &
  pid=$!
  for i in {1..100}; do
    if grep -q 'film-diary local' "$OUT/$name.server.log"; then break; fi
    if ! kill -0 "$pid" 2>/dev/null; then cat "$OUT/$name.server.log"; exit 1; fi
    sleep 0.1
  done
  grep -q 'film-diary local' "$OUT/$name.server.log" || exit 1
  if node "$@" > "$log" 2>&1; then tail -1 "$log"
  else fail=1; tail -14 "$log"; fi
  stop_server
}
python3 build_cloud.py
node --test test/*.test.cjs
run test/api_test.mjs
run test/discuss_api.mjs
run test/e2e.cjs
run test/poster_csp.cjs 8790
run test/catalog_test.mjs
for t in test/feat_*.cjs; do run "$t"; done
if ((fail)); then echo 'SOMETHING FAILED'; exit 1; fi
echo 'EVERYTHING PASSED'
