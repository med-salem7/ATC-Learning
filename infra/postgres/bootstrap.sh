#!/bin/bash
# Creates the two least-privilege roles and the databases. Run once per PostgreSQL server as a
# superuser, either directly (PGHOST, PGPORT, PGUSER, PGPASSWORD) or as a Docker init script.
#
#   ATC_APP_PASSWORD        password of atc_app      (runtime: rows only)
#   ATC_MIGRATOR_PASSWORD   password of atc_migrator (owns the schema)
#   ATC_DATABASES           space-separated names, default "atc_learning"
#   ATC_ALLOW_SHADOW_DB     "true" in development only, lets `prisma migrate dev` work
set -euo pipefail

: "${ATC_APP_PASSWORD:?is required}" "${ATC_MIGRATOR_PASSWORD:?is required}"
export PGUSER="${PGUSER:-${POSTGRES_USER:-postgres}}"
createdb_option=NOCREATEDB
[ "${ATC_ALLOW_SHADOW_DB:-false}" = "true" ] && createdb_option=CREATEDB

# Passwords reach psql through the environment so they do not show in the process list.
export ATC_APP_PASSWORD ATC_MIGRATOR_PASSWORD
psql -v ON_ERROR_STOP=1 -d postgres <<SQL
\getenv app_password ATC_APP_PASSWORD
\getenv migrator_password ATC_MIGRATOR_PASSWORD
CREATE ROLE atc_migrator LOGIN NOSUPERUSER NOCREATEROLE ${createdb_option} PASSWORD :'migrator_password';
CREATE ROLE atc_app LOGIN NOSUPERUSER NOCREATEROLE NOCREATEDB PASSWORD :'app_password';
SQL

for database in ${ATC_DATABASES:-atc_learning}; do
  psql -v ON_ERROR_STOP=1 -v db="$database" -d postgres <<'SQL'
CREATE DATABASE :"db" OWNER atc_migrator;
REVOKE ALL ON DATABASE :"db" FROM PUBLIC;
GRANT CONNECT ON DATABASE :"db" TO atc_app;
SQL
done
