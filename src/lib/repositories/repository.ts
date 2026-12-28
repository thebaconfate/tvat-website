import { database, type DatabaseClient } from "@/lib/infrastructure/database";
import { currentTransaction } from "../infrastructure/transaction";

export class Repository {
  protected get db(): DatabaseClient {
    return currentTransaction() ?? database;
  }
}
