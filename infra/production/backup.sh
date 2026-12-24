#!/bin/bash
# Writes one encrypted file with the database and the profile pictures. See docs/DEPLOYMENT.md.
set -euo pipefail
umask 077
cd "$(dirname "$0")"

setting() { sed -n "s/^$1=//p" .env | tail -n 1; }
recipient=$(setting BACKUP_AGE_RECIPIENT)
directory=$(setting BACKUP_DIR)
keep_days=$(setting BACKUP_KEEP_DAYS)
directory=${directory:-/var/backups/atc-learning}
keep_days=${keep_days:-30}
[[ $recipient == age1* ]] || { echo 'BACKUP_AGE_RECIPIENT is not set in .env' >&2; exit 1; }
[[ $keep_days =~ ^[1-9][0-9]*$ ]] || { echo 'BACKUP_KEEP_DAYS must be a number' >&2; exit 1; }

mkdir -p "$directory"
work=$(mktemp -d "$directory/.work.XXXXXX")
trap 'rm -rf "$work"' EXIT

# Sessions and links are left out: a restored database must not reopen old ones.
docker compose exec -T postgres pg_dump -U postgres -Fc \
  --exclude-table-data=sessions --exclude-table-data=verification_tokens \
  --exclude-table-data=rate_limits atc_learning > "$work/database.dump"
docker compose exec -T api tar -C /data/uploads -cf - . > "$work/uploads.tar"

# Refuses to call an unreadable or empty dump a backup.
docker compose exec -T postgres pg_restore --list < "$work/database.dump" | grep 'TABLE DATA public users ' > /dev/null

name="atc-learning-$(date -u +%Y%m%dT%H%M%SZ).tar.age"
tar -C "$work" -cf - database.dump uploads.tar | age -r "$recipient" -o "$work/$name"
mv "$work/$name" "$directory/$name"

# Only after a success, and only files this script named.
find "$directory" -maxdepth 1 -type f -name 'atc-learning-*.tar.age' -mtime "+$keep_days" -delete
echo "$directory/$name"
