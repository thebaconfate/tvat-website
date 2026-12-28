import { database } from "@/lib/infrastructure/database";
import { beforeEach } from "vitest";

// Everything the tests write. The seed data (products, zones, roles, ...) stays.
// DELETE instead of TRUNCATE ... CASCADE, which would empty the pickup locations too.
beforeEach(async () => {
  for (const table of [
    "krambambouli_orders",
    "customers",
    "password_recovery_tokens",
    "users",
    "email_jobs",
    "activities",
  ])
    await database.query(`DELETE FROM ${table}`);
});
