import { AsyncLocalStorage } from "node:async_hooks";
import type { PoolClient } from "pg";
import { database } from "./database";

// The client of the transaction that the current async call chain runs in. Not exported,
// so only transactional() can set it.
const storage = new AsyncLocalStorage<PoolClient>();

export function currentTransaction(): PoolClient | undefined {
  return storage.getStore();
}

/**
 * Runs `work` in a transaction: commits when it resolves, rolls back when it throws.
 *
 *   const order = await transactional(async () => {
 *     await this.repository.first();
 *     return this.repository.second();
 *   });
 *
 * - Only queries through a repository's `this.db` take part. `database.query` runs
 *   outside the transaction, also when it's called inside `work`.
 * - Await every query in `work`: the transaction ends when its promise settles.
 * - Don't send emails or call other services in `work`, since those can't be rolled
 *   back. Do that after transactional() returns.
 * - A nested call joins the outer transaction. Don't catch an error from it and carry
 *   on: Postgres has aborted the whole transaction by then, so later queries fail.
 */
export async function transactional<T>(work: () => Promise<T>): Promise<T> {
  if (storage.getStore()) return work();
  return database.withTransaction((client) => storage.run(client, work));
}
