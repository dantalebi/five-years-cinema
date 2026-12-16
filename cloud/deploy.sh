#!/usr/bin/env bash
# Deploy an already committed, clean and verified revision via Cloudflare Pages.
set -eu
cd "$(dirname "$0")"
clean() {
  if [[ -n $(git status --porcelain) ]]; then
    echo 'Commit the intended changes, including rebuilt public assets, before deploying.' >&2
    exit 1
  fi
}
clean
git fetch origin main
git merge-base --is-ancestor FETCH_HEAD HEAD || { echo 'Integrate the latest main first.' >&2; exit 1; }
bash test/all.sh
clean
git push origin HEAD:main
