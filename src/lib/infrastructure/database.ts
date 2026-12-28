import {
  Pool,
  type PoolClient,
  type QueryResult,
  type QueryResultRow,
} from "pg";
import { config } from "../config";

/** How long to keep trying to reach the database, which may be asleep (serverless). */
const CONNECT_DEADLINE_MS = 30_000;
const FIRST_RETRY_DELAY_MS = 500;
const MAX_RETRY_DELAY_MS = 4_000;

/** Connection errors that waiting can't fix. */
const PERMANENT_CONNECT_ERRORS = new Set([
  "28P01", // wrong password
  "28000", // this user may not connect
  "3D000", // the database doesn't exist
]);

function isPermanent(error: unknown): boolean {
  const code = (error as { code?: string } | null)?.code;
  return code !== undefined && PERMANENT_CONNECT_ERRORS.has(code);
}

class Database {
  private pool: Pool;

  constructor() {
    this.pool = new Pool({
      ...config.database,
      max: 5,
      // Open connections keep a serverless database awake, so close idle ones quickly.
      idleTimeoutMillis: 10_000,
      // Per attempt; connect() makes several.
      connectionTimeoutMillis: 5_000,
    });

    this.pool.on("error", (err) => {
      console.error("Idle pool client error:", err.message);
    });
  }

  /**
   * Gets a client, waiting for a sleeping database to wake up. Retrying is safe here
   * because no query has been sent yet.
   */
  private async connect(): Promise<PoolClient> {
    const deadline = Date.now() + CONNECT_DEADLINE_MS;
    let delay = FIRST_RETRY_DELAY_MS;
    for (let attempt = 1; ; attempt++) {
      try {
        return await this.pool.connect();
      } catch (error) {
        if (isPermanent(error) || Date.now() + delay >= deadline) throw error;
        console.warn(
          `Database not reachable (attempt ${attempt}), retrying in ${delay} ms:`,
          error instanceof Error ? error.message : error,
        );
        await new Promise((resolve) => setTimeout(resolve, delay));
        delay = Math.min(delay * 2, MAX_RETRY_DELAY_MS);
      }
    }
  }

  /**
   * Runs `work` once with a client of its own. Only connecting is retried: when a
   * connection breaks later on, a write may already have been committed.
   * `discard` keeps the client from being used again.
   */
  private async withClient<T>(
    work: (client: PoolClient, discard: (error: Error) => void) => Promise<T>,
  ): Promise<T> {
    const client = await this.connect();
    // A client in use has no error listener of its own, so without this a dropped
    // connection would crash the process.
    let discardReason: Error | undefined;
    const discard = (error: Error) => {
      discardReason = error;
    };
    client.on("error", discard);
    try {
      return await work(client, discard);
    } finally {
      client.off("error", discard);
      client.release(discardReason); // with an error, the pool discards the client
    }
  }

  public async query<T extends QueryResultRow = QueryResultRow>(
    sql: string,
    params?: any[],
  ): Promise<QueryResult<T>> {
    return this.withClient((client) => client.query<T>(sql, params));
  }

  /** Use transactional() (./transaction) instead, so that repositories take part. */
  public async withTransaction<T>(
    transaction: (client: PoolClient) => Promise<T>,
  ): Promise<T> {
    return this.withClient(async (client, discard) => {
      try {
        await client.query("BEGIN");
        const result = await transaction(client);
        await client.query("COMMIT");
        return result;
      } catch (e) {
        try {
          await client.query("ROLLBACK");
        } catch (rollbackError) {
          // Log it instead of throwing it, so the error that caused the rollback isn't lost.
          console.error("ROLLBACK failed:", rollbackError);
          discard(rollbackError as Error);
        }
        throw e;
      }
    });
  }
}

export const database = new Database();

export interface DatabaseClient {
  query<T extends QueryResultRow = QueryResultRow>(
    sql: string,
    params?: any[],
  ): Promise<QueryResult<T>>;
}
