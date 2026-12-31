// Applies the SQL files in migrations/ that the database doesn't have yet, in name order.
//
//   pnpm db:migrate
//   node scripts/migrate.ts --check   only checks the file names, without a database
//
// Each database records the files it got in `schema_migrations`. A file runs in one
// transaction together with that record, so it is either fully applied and recorded,
// or not at all. Name new files `YYYY-MM-DD-NNN-what-it-does.sql`, with NNN counting the
// migrations of that day (001, 002, ...), so they sort in the order they were written.
// Never change or rename a file once it has run anywhere: add a new one instead.
//
// Connects with DB_HOST, DB_PORT, DB_USER, DB_PASSWORD and DB_DATABASE, like the site. A
// database that is asleep wakes up on the first connection attempt but
// takes a few seconds to accept it, so connecting is retried for up to a minute.
// Runs on Node's built-in TypeScript support, so it may only use erasable syntax.
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const MIGRATIONS_DIR = path.join(import.meta.dirname, "..", "migrations");
// Any fixed number: two runs at once (e.g. overlapping deploys) take turns.
const LOCK_ID = 7_202_611;
const CONNECT_FOR_MS = 60_000;
const RETRY_AFTER_MS = 3_000;

// Network errors while the server is unreachable, and 57P03: "the database system is starting up".
const RETRYABLE = new Set([
  "ETIMEDOUT",
  "ECONNREFUSED",
  "ECONNRESET",
  "EHOSTUNREACH",
  "ENOTFOUND",
  "EAI_AGAIN",
  "57P03",
]);

// Files from before this day have no number, and can't get one: databases know them by name.
const NUMBERED_SINCE = "2026-12-31";
const DATED_NAME = /^\d{4}-\d{2}-\d{2}-/;
const NUMBERED_NAME =
  /^(\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])-\d{3})-[^/]+\.sql$/;

function isUnnumbered(file: string): boolean {
  return DATED_NAME.test(file) && file < NUMBERED_SINCE;
}

/** The migrations in the order they run. Throws when a name is wrong or a number is taken. */
async function migrationFiles(): Promise<string[]> {
  const files = (await readdir(MIGRATIONS_DIR))
    .filter((file) => file.endsWith(".sql"))
    .sort();
  const problems: string[] = [];
  const byNumber = new Map<string, string>();
  for (const file of files) {
    if (isUnnumbered(file)) continue;
    const number = NUMBERED_NAME.exec(file)?.[1];
    if (!number) {
      problems.push(`${file} isn't named YYYY-MM-DD-NNN-what-it-does.sql`);
      continue;
    }
    const other = byNumber.get(number);
    if (other) problems.push(`${other} and ${file} are both ${number}`);
    else byNumber.set(number, file);
  }
  if (problems.length > 0)
    throw new Error(`Wrong migration names:\n  ${problems.join("\n  ")}`);
  return files;
}

function env(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`Missing env variable: ${key}`);
  return value;
}

async function connect(): Promise<pg.Client> {
  const giveUpAt = Date.now() + CONNECT_FOR_MS;
  for (;;) {
    const client = new pg.Client({
      host: env("DB_HOST"),
      port: Number(env("DB_PORT")),
      user: env("DB_USER"),
      password: env("DB_PASSWORD"),
      database: env("DB_DATABASE"),
      connectionTimeoutMillis: 5_000,
    });
    try {
      await client.connect();
      return client;
    } catch (error) {
      await client.end().catch(() => {});
      const code = (error as { code?: string }).code;
      const timedOut = (error as Error).message?.includes("timeout");
      if (
        !(timedOut || (code && RETRYABLE.has(code))) ||
        Date.now() >= giveUpAt
      ) {
        throw error;
      }
      console.log(
        `Database not reachable yet (${code ?? "timeout"}), retrying ...`,
      );
      await new Promise((resolve) => setTimeout(resolve, RETRY_AFTER_MS));
    }
  }
}

async function migrate() {
  const files = await migrationFiles();
  if (process.argv.includes("--check")) {
    console.log(`The names of all ${files.length} migrations are fine.`);
    return;
  }
  const client = await connect();
  try {
    await client.query("SELECT pg_advisory_lock($1)", [LOCK_ID]);
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`);
    const { rows } = await client.query<{ name: string }>(
      "SELECT name FROM schema_migrations",
    );
    const applied = new Set(rows.map((row) => row.name));
    const pending = files.filter((file) => !applied.has(file));

    // One slipped in before the newest would run last here, but earlier on a new database.
    const newest = [...applied].sort().at(-1) ?? "";
    const tooEarly = pending.filter(
      (file) => file < newest && !isUnnumbered(file),
    );
    if (tooEarly.length > 0)
      throw new Error(
        `This database already has ${newest}. Give these a later date or number:\n  ${tooEarly.join("\n  ")}`,
      );

    if (pending.length === 0) {
      console.log(`Database is up to date (${files.length} migrations).`);
      return;
    }
    for (const file of pending) {
      const sql = await readFile(path.join(MIGRATIONS_DIR, file), "utf8");
      console.log(`Applying ${file} ...`);
      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [
          file,
        ]);
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw new Error(`${file} failed; nothing from it was applied`, {
          cause: error,
        });
      }
    }
    console.log(`Applied ${pending.length} migration(s).`);
  } finally {
    await client.end();
  }
}

migrate().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
