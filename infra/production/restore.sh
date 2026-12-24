#!/bin/bash
# Replaces the database with a backup. The current one is kept under another name.
# Usage: ./restore.sh <backup.tar.age> <age-private-key-file>
set -euo pipefail
umask 077
[ $# -eq 2 ] || { echo "Usage: $0 <backup.tar.age> <age-private-key-file>" >&2; exit 2; }
backup=$(realpath "$1")
key=$(realpath "$2")
cd "$(dirname "$0")"

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

# Everything that can fail without consequence comes first.
age -d -i "$key" "$backup" | tar -C "$work" -xf - database.dump uploads.tar
docker compose up -d --wait postgres
sql() { docker compose exec -T postgres psql -U postgres -v ON_ERROR_STOP=1 -qAt "$@"; }
docker compose exec -T postgres pg_restore --list < "$work/database.dump" > /dev/null
tar -tf "$work/uploads.tar" > /dev/null

if [ "${RESTORE_CONFIRM:-}" != yes ]; then
  read -r -p "The site stops and its data returns to $(basename "$backup"). Type yes: " answer
  [ "$answer" = yes ] || { echo 'Nothing was changed.'; exit 1; }
fi

fresh="atc_learning_restoring_$$"
previous="atc_learning_before_$(date -u +%Y%m%dT%H%M%SZ)"
sql -d postgres <<SQL
CREATE DATABASE "$fresh" OWNER atc_migrator TEMPLATE template0;
REVOKE ALL ON DATABASE "$fresh" FROM PUBLIC;
GRANT CONNECT ON DATABASE "$fresh" TO atc_app;
SQL
if ! docker compose exec -T postgres pg_restore -U postgres -d "$fresh" \
  --exit-on-error --single-transaction < "$work/database.dump"; then
  sql -d postgres -c "DROP DATABASE \"$fresh\""
  echo 'The backup could not be loaded. The site was not touched.' >&2
  exit 1
fi

docker compose stop web api
sql -d postgres <<SQL
BEGIN;
SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = 'atc_learning' \g /dev/null
ALTER DATABASE atc_learning RENAME TO "$previous";
ALTER DATABASE "$fresh" RENAME TO atc_learning;
COMMIT;
SQL
# Pictures have random names, so adding the saved ones never overwrites another.
docker compose run --rm --no-deps -T api tar -C /data/uploads -xf - < "$work/uploads.tar"

# Applies migrations newer than the backup, then starts the site.
docker compose up -d --wait
echo "Restored. The replaced database is kept as $previous; once everything is checked:"
echo "  docker compose exec postgres dropdb -U postgres $previous"
