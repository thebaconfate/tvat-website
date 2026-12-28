import dotenv from "dotenv";
import { existsSync, readFileSync } from "node:fs";

/** Created and dropped by the tests, so it's never the database `pnpm dev` uses. */
const TEST_DATABASE = "tvat_test";

/**
 * The site's settings during the tests. Only how to reach the Postgres server comes from
 * the environment or .env; everything else is fake.
 */
export function testEnv(): Record<string, string> {
  const file = existsSync(".env") ? dotenv.parse(readFileSync(".env")) : {};
  const setting = (key: string, fallback: string) =>
    process.env[key] || file[key] || fallback;
  return {
    DB_HOST: setting("DB_HOST", "localhost"),
    DB_PORT: setting("DB_PORT", "5432"),
    DB_USER: setting("DB_USER", "tvat"),
    DB_PASSWORD: setting("DB_PASSWORD", "tvat"),
    DB_DATABASE: TEST_DATABASE,
    RESEND_API_KEY: "re_test",
    DOMAIN: "example.com",
    VATMAIL: "board@example.com",
    IBAN: "BE00 0000 0000 0000",
    BIC: "GEBABEBB",
    ACCOUNTHOLDER: "'t VAT",
    BOOTSTRAP_TOKEN: "test-bootstrap-token",
    SYNC_TOKEN: "test-sync-token",
    TZ: "UTC",
  };
}
