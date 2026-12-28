import { database } from "@/lib/infrastructure/database";
import { expect, test } from "vitest";

const insert =
  "INSERT INTO email_jobs (job_type, payload, recipient) VALUES ('test', '{}', 'x')";
const stored = async () =>
  (await database.query("SELECT 1 FROM email_jobs")).rowCount;

test("a transaction commits all of its queries", async () => {
  const result = await database.withTransaction(async (client) => {
    await client.query(insert);
    await client.query(insert);
    expect(await stored(), "not visible outside yet").toBe(0);
    return "done";
  });
  expect(result).toBe("done");
  expect(await stored()).toBe(2);
});

test("a transaction that throws leaves nothing behind, and passes the error on", async () => {
  await expect(
    database.withTransaction(async (client) => {
      await client.query(insert);
      throw new Error("halfway");
    }),
  ).rejects.toThrow("halfway");
  expect(await stored()).toBe(0);
});
