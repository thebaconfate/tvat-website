# Database

The site uses PostgreSQL. The connection settings are the `DB_*` variables in `.env`
([configuration.md](configuration.md)).

## The local database

The local database runs in Docker (`docker-compose.yml`). When its volume is first created,
Postgres loads:

- `dev/postgres/initialize-postgres.sql`: the starting schema
- `dev/postgres/seed.sql`: reference data (roles, products, delivery zones, pickup points),
  without any personal data

These scripts only run on a new volume. `scripts/setup.sh` then applies the migrations (below)
on top. To start over with a fresh database (this deletes your local data):

```sh
docker compose down -v && scripts/setup.sh
```

## Changing the schema: migrations

Add a migration: a new SQL file in `migrations/`, named `YYYY-MM-DD-what-it-does.sql`, in the
same commit as the code that needs it.

- Write it so the code that is still running keeps working with it (add before you remove),
  because it is applied before the new code goes live.
- `initialize-postgres.sql` stays as it is: it is the starting point every database gets the
  migrations on top of.
- Never change a migration once it has run anywhere; add a new one instead.

`pnpm db:migrate` (`scripts/migrate.ts`) applies the migrations a database doesn't have yet, in
name order, and records them in its `schema_migrations` table. Each one runs in a transaction,
so it is either applied completely or not at all, and two runs at once take turns.

- **Locally:** `scripts/setup.sh` runs it, also after copying production (below). Run
  `pnpm db:migrate` yourself after pulling a branch that adds a migration.
- **Production:** it is Railway's pre-deploy command ([deployment.md](deployment.md)), so a
  deploy only goes live once its migrations are in.

## A copy of production

`scripts/db-pull.sh` (or `mise run db:pull`) replaces your local database with a copy of
production's. It runs `pg_dump` inside the Railway Postgres service over `railway ssh`, so the
production database needs no public endpoint. You need access to the Railway project
(`railway login`, `railway link`); only give that to people who need it (#100). The
PostgreSQL tools it uses locally run inside the database container, so they needn't be
installed. Their version has to be at least production's: a dump can't be restored
into an older Postgres. The script checks this first, and tells you when to update the image
in `docker-compose.yml`.

**What it copies:** everything, but the personal data is replaced with fake data
(`dev/postgres/anonymise.sql`) before anything is written to your disk. The dump is restored
into a throwaway Postgres container that keeps its data in memory, anonymised there, and
only that copy goes into your local database. So the real data isn't in a temp file, nor in
dead rows or the write-ahead log of your database volume. (Like anything in memory, it could
reach swap.)

- customers: names, and emails become `customer-<id>@example.invalid`;
- orders: the name given with each order;
- delivery addresses: street, number and bus (postal code and city stay, the delivery fees
  depend on them);
- users: names, emails become `user-<id>@example.invalid`, and every password becomes
  `Dev-password1`. Users keep their roles, so you can log in as any of them;
- pending emails (`email_jobs`) and password reset tokens are deleted.

When you add a table or column that holds personal data, add it to `anonymise.sql` too.

`--keep-personal-data` keeps the real data, for the rare case you need it. That copy counts
as production data (GDPR): don't share it, and replace it with a normal pull when you're done.

**Backups:** before replacing your local database, the script backs it up to `.db-backups/`.
After a successful restore it keeps the 3 newest, and says which ones it removes. It doesn't
back up a database that came from a `--keep-personal-data` pull: that's a copy of production
you can pull again. Each pull records how it was made in a comment on the `public` schema.
Backups made before pulls were anonymised hold real data, and so does the first backup of a
database pulled before then; delete them (`rm -r .db-backups`).

The local database only listens on `127.0.0.1`, so it isn't reachable from the network. Use
`DB_HOST=127.0.0.1`: a client that resolves `localhost` to the IPv6 `::1` first, without
falling back to IPv4, can't connect.
