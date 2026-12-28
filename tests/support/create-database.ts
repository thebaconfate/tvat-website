import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import pg from "pg";
import type { TestProject } from "vitest/node";

const LOCAL_HOSTS = ["localhost", "127.0.0.1", "::1"];

/**
 * Creates the test database from scratch, the way a real one is made: the starting schema,
 * the seed data, and then every migration.
 */
export default async function setup(project: TestProject) {
  const env = project.config.env as Record<string, string>;
  const name = env.DB_DATABASE;
  // This drops a database, so never do it on a server that isn't on this machine.
  if (!LOCAL_HOSTS.includes(env.DB_HOST))
    throw new Error(
      `The tests only run on a local database, not ${env.DB_HOST}`,
    );

  const connection = {
    host: env.DB_HOST,
    port: Number(env.DB_PORT),
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    connectionTimeoutMillis: 5_000,
  };

  const server = new pg.Client({ ...connection, database: "postgres" });
  try {
    await server.connect();
  } catch (cause) {
    throw new Error(
      `No Postgres on ${env.DB_HOST}:${env.DB_PORT} for the tests. ` +
        "Start it with `docker compose up -d`, or run only `pnpm test:unit`.",
      { cause },
    );
  }
  await server.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
  await server.query(`CREATE DATABASE ${name}`);
  await server.end();

  const client = new pg.Client({ ...connection, database: name });
  await client.connect();
  for (const file of ["initialize-postgres.sql", "seed.sql"])
    await client.query(readFileSync(`dev/postgres/${file}`, "utf8"));
  await client.end();

  execFileSync(process.execPath, ["scripts/migrate.ts"], {
    env: { ...process.env, ...env },
    stdio: ["ignore", "ignore", "inherit"],
  });
}
