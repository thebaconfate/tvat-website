# Tests

The tests cover the backend and run with [Vitest](https://vitest.dev):

- `pnpm test`: everything. Needs the local database server (`docker compose up -d`).
- `pnpm test:unit`: only the tests without a database.
- `pnpm test:watch`: runs the affected tests again whenever a file changes.

The **Build** workflow runs them on every pull request and every push to `main` or `test`. A
failing test blocks the merge and the deploy.

## Two kinds

- **`tests/unit/`**: schemas, helpers, and which API routes can be reached without a login.
- **`tests/database/`**: the API routes, services and repositories, against a real Postgres.
  Most of the logic is in the SQL, which a mocked database wouldn't run.

## The test database

Before the database tests, `tests/support/create-database.ts` creates a database called
`tvat_test` from scratch: the starting schema, `seed.sql` and every migration. So a migration
that doesn't run on a new database fails the tests. Your own local database, `tvat`, isn't
touched, and the tests refuse to run against a server on another machine.

Before each test, everything except the seed data is deleted. A test creates the orders, users
or activities it needs. Never use a copy of production: it holds personal data, and the tests
would depend on what happens to be in it.

In CI, the workflow starts an empty Postgres container next to the job and throws it away
afterwards.

## What is faked

- **Resend** (`tests/support/mail.ts`): no email is ever sent. `sendEmail` records the calls,
  and can be made to fail.
- **The BSK calendar**: the activity tests replace `fetch`.
- **Astro's request context** (`tests/support/api.ts`): `apiContext()` makes what a route
  handler gets, so the tests call `GET`, `POST` or `PATCH` directly without starting the site.

## A new API route

Routes need a login unless the middleware lists them as public. The test "only these API
endpoints can be reached" fails when a route becomes public, until you add it to the test's
list too.
