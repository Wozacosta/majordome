#!/usr/bin/env bash
# Lists what happened in upstream T3 Code since a date that Majordome may need: new issues about
# banned accounts, security or lost data, fixes for the same, and news on issues we follow.
# Prints a Markdown report. Exits 3 when there is something to report, 0 when there is nothing.
# Usage: scripts/upstream-watch.sh [since, ISO 8601; default 25 hours ago]
set -euo pipefail

UPSTREAM=pingdotgg/t3code
here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
since=${1:-$(date -u -d '25 hours ago' +%Y-%m-%dT%H:%M:%SZ 2>/dev/null || date -u -v-25H +%Y-%m-%dT%H:%M:%SZ)}

# What makes an upstream change worth a look for a fork that runs people's AI accounts. Titles
# only: bodies mention security and tokens in passing and drown the list.
risk='suspend|banned|\bban\b|terms of service|\btos\b|account (was |got |is )?(disabled|restricted|locked|closed|flagged)|user.agent|impersonat|security|vulnerab|cve-|exploit|credential|tokens? (reuse|leak)|reuses? .*token|api key|privacy|data loss|lost (my |all )?(data|notes|work|files|chats|threads)|corrupt|wipe|deleted (my|all|every)|injection|xss|\brce\b|sandbox escape|internal api|private api|identifies as|allowlist|official.client|(login|sign-in|credentials?) file|keyring|borrowed'

# Issues we follow, one number per line, # for comments.
watched=$(grep -Eo '^[0-9]+' "$here/upstream-watch.txt" | paste -sd, - || true)

issues=$(gh api --paginate "repos/$UPSTREAM/issues?state=all&sort=created&direction=desc&since=$since&per_page=100" |
  jq -r --arg risk "$risk" --arg since "$since" '.[] | select(.pull_request == null)
    | select(.created_at >= $since)
    | select(.title | test($risk; "i"))
    | "- [ ] [#\(.number)](\(.html_url)) \(.title) (\(.state))"')

fixes=$(gh api --paginate "repos/$UPSTREAM/commits?sha=main&since=$since&per_page=100" |
  jq -r --arg risk "$risk" '.[] | (.commit.message | split("\n")[0]) as $subject
    | select($subject | test($risk; "i"))
    | "- [ ] [\(.sha[0:10])](\(.html_url)) \($subject)"')

news=""
if [ -n "$watched" ]; then
  news=$(gh api --paginate "repos/$UPSTREAM/issues?state=all&since=$since&per_page=100" |
    jq -r --argjson watched "[$watched]" '.[] | select(.number as $n | $watched | index($n))
      | "- [#\(.number)](\(.html_url)) \(.title): \(.state), \(.comments) comments"')
fi

if [ -z "$issues$fixes$news" ]; then
  exit 0
fi

echo "Upstream T3 Code since $since. Tick what you have looked at; close the issue when done."
if [ -n "$issues" ]; then
  printf '\n## New reports\n\n%s\n' "$issues"
fi
if [ -n "$fixes" ]; then
  printf '\n## Fixes on upstream main\n\nTake one with `git cherry-pick -x <commit>` if Majordome has the same code.\n\n%s\n' "$fixes"
fi
if [ -n "$news" ]; then
  printf '\n## Issues we follow\n\nListed in `scripts/upstream-watch.txt`.\n\n%s\n' "$news"
fi
exit 3
