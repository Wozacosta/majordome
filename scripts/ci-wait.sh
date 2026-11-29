#!/bin/sh
# Waits for every GitHub Actions run of a commit on the fork, then prints each result.
# Exits 1 when a run did not succeed, 2 when no run shows up. Takes any git ref.
# `gh run list --commit` matches only a full commit id and prints nothing for a short one.
set -eu
REPO=Wozacosta/majordome
sha=$(git rev-parse --verify "${1:-HEAD}^{commit}")
empty=0
while :; do
  runs=$(gh run list -R "$REPO" --commit "$sha" --json name,status,conclusion \
    -q '.[] | "\(.name)\t\(.status)\t\(.conclusion)"')
  if [ -z "$runs" ]; then
    empty=$((empty + 1))
    if [ "$empty" -ge 3 ]; then
      echo "No run for $sha on $REPO. Is it pushed?" >&2
      exit 2
    fi
  elif ! printf '%s\n' "$runs" | grep -qv "	completed	"; then
    printf '%s\n' "$runs"
    if printf '%s\n' "$runs" | grep -qv "	success$"; then exit 1; fi
    exit 0
  fi
  sleep 120
done
