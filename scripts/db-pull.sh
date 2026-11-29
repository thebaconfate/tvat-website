#!/usr/bin/env bash
# Pull the remote (production) Postgres database into the local dev database.
#
# - The remote is only read (pg_dump); nothing is ever written to it.
# - The dump is restored into a throwaway Postgres container that keeps its data in memory
#   (tmpfs), and the personal data is replaced with fake data there
#   (dev/postgres/anonymise.sql). Only that anonymised copy is written to disk: no temp file,
#   and no dead rows or WAL in the local volume, hold the real data. Users keep their roles:
#   log in as user-<id>@example.invalid with the password Dev-password1.
# - The local database is replaced atomically: if the restore fails, it is left untouched.
# - A backup of the local database is written to .db-backups/ before it is replaced, unless
#   it came from a --keep-personal-data pull (a copy of production you can pull again).
#   After a successful restore, only the 3 newest backups are kept.
#
# Remote: by default, pg_dump runs *inside* the Railway Postgres service via `railway ssh`
# and the dump is streamed back, so the database needs no public endpoint and no
# credentials are stored locally. Runs `railway login` / `railway link` when needed.
#
# Local: the PostgreSQL tools (psql, pg_restore, pg_dump) run inside the docker compose
# `database` container, so they needn't be installed and always match its Postgres version.
#
# Configuration (from the environment, falling back to the gitignored .env):
#   RAILWAY_DB_SERVICE    Railway service holding the database (default: Postgres)
#   RAILWAY_DB_ENV        Railway environment (default: the linked environment)
#   REMOTE_DATABASE_URL   optional: dump from this URL directly instead of via Railway
#                         (connects from inside the container, so not via localhost)
#   DB_USER, DB_PASSWORD, DB_DATABASE   the local DB (same as the app uses)
#
# Usage: scripts/db-pull.sh [--yes] [--keep-personal-data]
#   --yes                  don't ask for confirmation
#   --keep-personal-data   keep the real names, emails and addresses. Only for the rare case
#                          you need them; delete the copy (pull again) when you're done.
set -euo pipefail

cd "$(dirname "$0")/.."

ASSUME_YES=false
KEEP_PERSONAL_DATA=false
KEEP_BACKUPS=3
for arg in "$@"; do
  case "$arg" in
    -y|--yes) ASSUME_YES=true ;;
    --keep-personal-data) KEEP_PERSONAL_DATA=true ;;
    # Print the comment block at the top of this file.
    -h|--help) awk 'NR > 1 && /^#/ { sub(/^# ?/, ""); print; next } NR > 1 { exit }' "$0"; exit 0 ;;
    *) echo "Unknown argument: $arg" >&2; exit 1 ;;
  esac
done

die() { echo "error: $*" >&2; exit 1; }

# Read KEY from the environment, or from .env without sourcing it
# (sourcing would execute its contents and choke on unquoted values with spaces).
env_get() {
  local key="$1" value="${!1:-}"
  if [[ -z "$value" && -f .env ]]; then
    value="$(grep -E "^${key}=" .env | tail -n1 | cut -d= -f2- || true)"
    value="${value%\"}"; value="${value#\"}"
    value="${value%\'}"; value="${value#\'}"
  fi
  printf '%s' "$value"
}

# --- local database -----------------------------------------------------------

LOCAL_USER="$(env_get DB_USER)"
LOCAL_DB="$(env_get DB_DATABASE)"
LOCAL_PASSWORD="$(env_get DB_PASSWORD)"
for v in LOCAL_USER LOCAL_DB; do
  [[ -n "${!v}" ]] || die "missing local DB setting (${v/LOCAL_/DB_})"
done

# The only database this script writes to is the one in the local `database` container.
command -v docker >/dev/null || die "docker not found (the local database runs in Docker)"
[[ -n "$(docker compose ps --status running -q database 2>/dev/null)" ]] \
  || die "the local database isn't running (start it with 'docker compose up -d database')"

# Run a PostgreSQL tool inside the database container, connected to the local database.
# stdin and stdout pass through (-T: no terminal, so binary dumps arrive unchanged).
# PGPASSWORD is passed by name, so it doesn't appear in argv.
local_pg() {
  PGPASSWORD="$LOCAL_PASSWORD" docker compose exec -T \
    -e PGHOST=127.0.0.1 -e PGUSER="$LOCAL_USER" -e PGDATABASE="$LOCAL_DB" -e PGPASSWORD \
    database "$@"
}

db_identity="select inet_server_addr()::text || ':' || inet_server_port() || '/' || current_database() || '/' || (select system_identifier from pg_control_system())"
local_id="$(local_pg psql -XAtqc "$db_identity" </dev/null 2>/dev/null)" \
  || die "could not connect to the local database as '$LOCAL_USER' (does .env match the database?)"
# The local tools restore the dump, and they read dumps from their own major version or older.
local_major="$(local_pg psql -XAtqc "select current_setting('server_version_num')::int / 10000" </dev/null)"

# --- remote database ----------------------------------------------------------

REMOTE_URL="$(env_get REMOTE_DATABASE_URL)"

if [[ -n "$REMOTE_URL" ]]; then
  # Direct mode: the remote is reachable from the database container.
  # Run a PostgreSQL tool there against the remote; the URL goes in by environment.
  remote_pg() {
    REMOTE_URL="$REMOTE_URL" docker compose exec -T -e REMOTE_URL database \
      sh -c 'exec "$@" -d "$REMOTE_URL"' sh "$@"
  }
  remote_id="$(remote_pg psql -XAtqc "$db_identity" </dev/null 2>/dev/null)" \
    || die "could not connect to the remote database"
  [[ "$remote_id" != "$local_id" ]] || die "remote and local point to the same database"
  remote_desc="$(sed -E 's#^[a-z]+://([^@]*@)?([^/?]+)(/[^?]*)?.*#\2\3#' <<<"$REMOTE_URL") (direct)"
  # Here the local pg_dump dumps the remote server, which works up to its own major version.
  remote_major="$(remote_pg psql -XAtqc "select current_setting('server_version_num')::int / 10000" </dev/null 2>/dev/null)" || remote_major=""
  dump_remote() { remote_pg pg_dump -Fc --no-owner --no-acl </dev/null; }
else
  # Railway mode: run pg_dump inside the database service over `railway ssh`.
  command -v railway >/dev/null || die "railway CLI not found (install it, or set REMOTE_DATABASE_URL)"
  service="$(env_get RAILWAY_DB_SERVICE)"; service="${service:-Postgres}"
  railway_env="$(env_get RAILWAY_DB_ENV)"
  ssh_args=(ssh --service "$service")
  [[ -n "$railway_env" ]] && ssh_args+=(--environment "$railway_env")
  # pg_dump picks up PGUSER/PGPASSWORD/PGDATABASE from the service's own environment.
  # stdin is /dev/null so a railway prompt fails instead of waiting for input nobody sees.
  dump_remote() { railway "${ssh_args[@]}" -- pg_dump -Fc --no-owner --no-acl </dev/null; }

  # Log in / link this directory if needed (interactive terminals only).
  interactive() { [[ -t 0 && -t 1 ]]; }
  if ! railway whoami >/dev/null 2>&1; then
    interactive || die "not logged in to Railway (run 'railway login')"
    echo "Not logged in to Railway, starting 'railway login' ..."
    railway login || die "railway login failed"
  fi
  if ! railway status >/dev/null 2>&1; then
    interactive || die "this directory is not linked to a Railway project (run 'railway link')"
    echo "Directory not linked to a Railway project, starting 'railway link' ..."
    railway link || die "railway link failed"
  fi

  # `railway ssh` asks to register a local SSH key when none is registered. Below, its
  # output is captured, which would hide that question and leave the script waiting on
  # it, so register a key here, in the open, first.
  # Succeeds when a key in ~/.ssh is registered, or when that can't be determined
  # (then the preflight below reports whatever is wrong).
  ssh_key_registered() {
    local registered pub fp
    command -v ssh-keygen >/dev/null || return 0
    registered="$(railway ssh keys list </dev/null 2>/dev/null)" || return 0
    for pub in ~/.ssh/*.pub; do
      [[ -f "$pub" ]] || continue
      fp="$(ssh-keygen -lf "$pub" 2>/dev/null | awk '{print $2}')"
      [[ -n "$fp" && "$registered" == *"$fp"* ]] && return 0
    done
    return 1
  }
  if ! ssh_key_registered; then
    interactive || die "none of your SSH keys is registered with Railway (run 'railway ssh keys add')"
    echo "None of your SSH keys is registered with Railway, starting 'railway ssh keys add' ..."
    railway ssh keys add || die "railway ssh keys add failed"
  fi

  # Preflight: checks login, link, service name and that pg_dump exists there.
  remote_version="$(railway "${ssh_args[@]}" -- pg_dump --version 2>&1 </dev/null)" || {
    echo "$remote_version" >&2
    die "could not run pg_dump in Railway service '$service' (run 'railway login' / 'railway link', or set RAILWAY_DB_SERVICE)"
  }
  remote_desc="Railway service '$service'${railway_env:+ ($railway_env)} via railway ssh, $(tr -d '\r' <<<"$remote_version" | tail -n1)"
  # The dump is made by Railway's pg_dump, e.g. "pg_dump (PostgreSQL) 18.1 (Debian ...)".
  remote_major="$(tr -d '\r' <<<"$remote_version" | sed -nE 's/^pg_dump \(PostgreSQL\) ([0-9]+).*/\1/p' | tail -n1)"
fi

# Check the versions now, before asking anything: a newer remote fails only after the dump.
if [[ -z "$remote_major" ]]; then
  echo "warning: couldn't tell the remote's Postgres version; if the dump fails, compare it with" >&2
  echo "         the local one ($local_major)." >&2
elif (( remote_major > local_major )); then
  die "the remote runs Postgres $remote_major, the local database $local_major, and a dump can't be restored into an older version. Update the image in docker-compose.yml to postgres:$remote_major (a major upgrade needs a new volume: back up first, then 'docker compose down -v')."
fi

echo "Remote: $remote_desc (read only)"
echo "Local:  $LOCAL_DB in the docker compose 'database' container (will be REPLACED)"
if $KEEP_PERSONAL_DATA; then
  echo "WARNING: --keep-personal-data: the copy keeps real customers' and users' names, emails"
  echo "         and addresses. It counts as production data: don't share it, and replace it"
  echo "         with an anonymised pull as soon as you're done."
else
  echo "Personal data is replaced with fake data (dev/postgres/anonymise.sql)."
fi

if ! $ASSUME_YES; then
  read -r -p "Continue? [y/N] " answer
  [[ "$answer" =~ ^[Yy]$ ]] || { echo "Aborted."; exit 1; }
fi

# --- sync ---------------------------------------------------------------------

# A comment on the public schema records how the local copy was pulled, so the next run
# knows whether it holds real personal data (then it isn't backed up).
marker_anonymised="db-pull: anonymised"
marker_personal="db-pull: with personal data"
$KEEP_PERSONAL_DATA && marker="$marker_personal" || marker="$marker_anonymised"

# The throwaway Postgres: same image as the local one, no network, everything it writes in
# memory.
scratch_label="tvat.db-pull.scratch"
# A run that was killed can leave its container behind (its data is still only in memory).
# Remove those, but not the container of another pull that is still running: each container
# is labelled with the PID of the run that started it.
for id in $(docker ps -aq --filter "label=$scratch_label"); do
  pid="$(docker inspect -f "{{index .Config.Labels \"$scratch_label\"}}" "$id" 2>/dev/null)" || continue
  kill -0 "$pid" 2>/dev/null || docker rm -f "$id" >/dev/null 2>&1 || true
done
image="$(docker inspect -f '{{.Config.Image}}' "$(docker compose ps -q database)")"
# tmpfs on /tmp, on the data directory, and on every VOLUME the image declares: otherwise
# Docker would mount an anonymous volume on disk there (postgres 17 and older declare
# /var/lib/postgresql/data, 18 declares /var/lib/postgresql).
pgdata="$(docker image inspect -f '{{range .Config.Env}}{{println .}}{{end}}' "$image" \
  | sed -n 's/^PGDATA=//p')"
tmpfs_args=(--tmpfs /tmp --tmpfs /var/lib/postgresql)
for dir in $pgdata $(docker image inspect -f '{{range $dir, $_ := .Config.Volumes}}{{$dir}} {{end}}' "$image"); do
  [[ "$dir" == /var/lib/postgresql ]] || tmpfs_args+=(--tmpfs "$dir")
done
# --log-driver none: Postgres's error messages can quote rows, and Docker's default log
# driver writes them to a file on disk.
scratch="$(docker run -d --rm --label "$scratch_label=$$" --network none --log-driver none \
  "${tmpfs_args[@]}" \
  -e POSTGRES_USER=pull -e POSTGRES_DB=pull -e POSTGRES_HOST_AUTH_METHOD=trust \
  "$image")" || die "could not start a temporary Postgres container"
trap 'docker rm -f "$scratch" >/dev/null 2>&1 || true' EXIT
# --tmpfs mounts aren't listed under Mounts; anything that is would be on disk.
[[ -z "$(docker inspect -f '{{range .Mounts}}{{.Destination}} {{end}}' "$scratch")" ]] \
  || die "the temporary Postgres container has a mount on disk; stopping before any data is copied"
scratch_pg() { docker exec -i -e PGHOST=127.0.0.1 -e PGUSER=pull -e PGDATABASE=pull "$scratch" "$@"; }

# Over TCP: while the image initialises the database, Postgres only listens on its socket.
for _ in $(seq 1 60); do
  scratch_pg pg_isready -q </dev/null && break
  sleep 0.5
done
scratch_pg pg_isready -q </dev/null || die "the temporary Postgres container didn't start"

echo "Dumping remote database into a temporary database in memory ..."
# --exit-on-error: a dump that is cut off or corrupted fails here, before the local
# database is touched.
dump_remote | scratch_pg pg_restore --no-owner --no-acl --exit-on-error -d pull \
  || die "dumping or restoring the remote database failed; local database left untouched"

if ! $KEEP_PERSONAL_DATA; then
  echo "Replacing personal data ..."
  scratch_pg psql -X -q -v ON_ERROR_STOP=1 --single-transaction <dev/postgres/anonymise.sql >/dev/null \
    || die "anonymising failed; local database left untouched"
fi
# pg_restore -f - wraps large objects in its own BEGIN/COMMIT, which would commit the local
# restore below halfway. The site doesn't use them; stop if a dump ever has some.
large_objects="$(scratch_pg psql -XAtq </dev/null -c "select count(*) from pg_largeobject_metadata")" \
  || die "could not inspect the temporary database; local database left untouched"
[[ "$large_objects" == 0 ]] \
  || die "the dump has large objects, which the restore can't replace atomically; local database left untouched"
scratch_pg pg_dump -Fc --no-owner --no-acl -f /tmp/pull.dump </dev/null \
  || die "dumping the temporary database failed; local database left untouched"

# to_regnamespace: NULL, not an error, when the local database has no public schema.
current_marker="$(local_pg psql -XAtq </dev/null -c \
  "select coalesce(obj_description(to_regnamespace('public'), 'pg_namespace'), '')")" \
  || die "could not read the local database; it was left untouched"

mkdir -p .db-backups
backup=""
if [[ "$current_marker" == "$marker_personal" ]]; then
  echo "Not backing up the local database: it came from a --keep-personal-data pull (a copy"
  echo "of production you can pull again), and backups shouldn't spread it."
else
  backup=".db-backups/local-$(date +%Y%m%d-%H%M%S).dump"
  echo "Backing up local database to $backup ..."
  local_pg pg_dump -Fc --no-owner --no-acl </dev/null >"$backup" \
    || { rm -f "$backup"; die "backing up the local database failed; it was left untouched"; }
fi

echo "Restoring into local database ..."
# One transaction, committed only when the whole dump has been read: if pg_restore fails
# halfway, psql gets no COMMIT and the server rolls everything back.
{
  echo "BEGIN;"
  echo "SET client_min_messages = warning;"
  echo "DROP SCHEMA IF EXISTS public CASCADE;"
  echo "CREATE SCHEMA public;"
  scratch_pg pg_restore --no-owner --no-acl -f - /tmp/pull.dump </dev/null \
    && echo "COMMENT ON SCHEMA public IS '$marker';" \
    && echo "COMMIT;"
} | local_pg psql -X -q -v ON_ERROR_STOP=1 >/dev/null \
  || die "restoring into the local database failed; it was left untouched"

# Keep the newest backups only, now that the restore worked. The names sort by date.
shopt -s nullglob
backups=(.db-backups/local-*.dump)
shopt -u nullglob
if (( ${#backups[@]} > KEEP_BACKUPS )); then
  for old in "${backups[@]:0:${#backups[@]}-KEEP_BACKUPS}"; do
    echo "Removing old backup $old"
    rm -f -- "$old"
  done
fi

if $KEEP_PERSONAL_DATA; then
  echo "Done. Local '$LOCAL_DB' now mirrors the remote, WITH real personal data."
else
  echo "Done. Local '$LOCAL_DB' now mirrors the remote, with personal data replaced."
  echo "Log in as user-<id>@example.invalid with the password Dev-password1."
fi
echo "Previous local data: ${backup:-not backed up}"
