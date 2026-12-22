#!/usr/bin/env bash
# Run from cloud/. One disposable, in-memory database for each existing browser test.
set -eu
OUT=$(realpath "$1")
export OUT
node --test test/*.test.cjs > "$OUT/node.log" 2>&1 || { tail -30 "$OUT/node.log"; exit 1; }
tail -8 "$OUT/node.log"
fail=0
for suite in feat_home feat_discover feat_guest_picks feat_editorial feat_channel feat_nav feat_offline; do
  provision=0
  case "$suite" in feat_home|feat_editorial|feat_guest_picks|feat_channel) provision=1;; esac
  PROVISION_TEST_OWNER=$provision node test/server.mjs 8790 > "$OUT/$suite.server" 2>&1 &
  pid=$!
  trap 'kill "$pid" 2>/dev/null || true' EXIT
  for i in {1..100}; do
    if grep -q 'film-diary local' "$OUT/$suite.server";then break;fi
    sleep .1
  done
  grep -q 'film-diary local' "$OUT/$suite.server" || exit 1
  if node -r ./test/shelf-final/chromium.cjs "test/$suite.cjs" > "$OUT/$suite.log" 2>&1;then
    echo "$suite passed"
  else
    echo "$suite failed"
    tail -10 "$OUT/$suite.log"
    fail=1
  fi
  kill "$pid" || true
  wait "$pid" || true
  trap - EXIT
done
exit "$fail"
