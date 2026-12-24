#!/bin/bash
# Checks a running site from the outside. Usage: ./check.sh https://revision.example.org
# Extra curl options for tests: CHECK_CURL_OPTIONS="--cacert file"
set -uo pipefail
site=${1:?Usage: $0 https://domain}
site=${site%/}
failures=0
# shellcheck disable=SC2086
get() { curl -sS --max-time 15 ${CHECK_CURL_OPTIONS:-} "$@"; }
expect() { # name, pattern, text
  if grep -qiE -- "$2" <<< "$3"; then echo "ok    $1"; else echo "FAIL  $1"; failures=$((failures + 1)); fi
}
status() { get -o /dev/null -w '%{http_code}' "$@"; }

expect 'http redirects to https' "^30[18] $site/" \
  "$(get -o /dev/null -w '%{http_code} %{redirect_url}' "http://${site#https://}/")"
page=$(get -i "$site/connexion")
expect 'the pages are served' '<div id="root">' "$page"
expect 'content security policy' "^content-security-policy: default-src 'none'; script-src 'self';" "$page"
expect 'strict transport security' '^strict-transport-security: max-age=[0-9]{8}' "$page"
expect 'no sniffing' '^x-content-type-options: nosniff' "$page"
expect 'the API reaches its database' '"status":"ok"' "$(get "$site/api/v1/health/ready")"
expect 'lessons need an account' '^401$' "$(status "$site/api/v1/years")"
expect 'foreign requests are refused' '^403$' \
  "$(status -X POST -H 'Origin: https://attacker.example' "$site/api/v1/auth/login")"
expect 'a missing file is not a page' '^404$' "$(status "$site/assets/missing.js")"
expect 'no configuration file is served' '^<!doctype html>' "$(get "$site/.env")"

if [ "$failures" -gt 0 ]; then
  echo "$failures check(s) failed."
  exit 1
fi
echo 'All checks passed.'
