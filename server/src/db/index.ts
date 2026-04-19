import { drizzle } from "drizzle-orm/bun-sqlite";
import { Database } from "bun:sqlite";
import * as schema from "./schema";

let db: ReturnType<typeof drizzle<typeof schema>>;

function ensureMarketsColumns(sqlite: Database) {
  const columns = sqlite.query("PRAGMA table_info(markets)").all() as Array<{ name: string }>;
  if (columns.length === 0) {
    // Table is not created yet (for example in test setup before migrations).
    return;
  }

  const columnNames = new Set(columns.map((column) => column.name));

  if (!columnNames.has("asset_symbol")) {
    sqlite.exec("ALTER TABLE markets ADD COLUMN asset_symbol text");
  }

  if (!columnNames.has("category")) {
    sqlite.exec("ALTER TABLE markets ADD COLUMN category text NOT NULL DEFAULT 'general'");
  }

  if (!columnNames.has("resolved_by")) {
    sqlite.exec("ALTER TABLE markets ADD COLUMN resolved_by integer");
  }
}

function ensureAuditLogTable(sqlite: Database) {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_user_id INTEGER,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id INTEGER,
      metadata TEXT,
      created_at INTEGER NOT NULL DEFAULT (unixepoch())
    );
  `);

  sqlite.exec("CREATE INDEX IF NOT EXISTS audit_logs_actor_user_id_idx ON audit_logs(actor_user_id);");
  sqlite.exec("CREATE INDEX IF NOT EXISTS audit_logs_entity_type_idx ON audit_logs(entity_type);");
  sqlite.exec("CREATE INDEX IF NOT EXISTS audit_logs_created_at_idx ON audit_logs(created_at);");
}

export function getDb() {
  if (!db) {
    const dbFile = process.env.DB_FILE_NAME || "prediction_market.db";
    const sqlite = new Database(dbFile);
    
    // Enable WAL mode for concurrency
    sqlite.run("PRAGMA journal_mode = WAL");
    sqlite.run("PRAGMA synchronous = NORMAL");
    
    ensureMarketsColumns(sqlite);
    ensureAuditLogTable(sqlite);
    db = drizzle(sqlite, { schema });
  }
  return db;
}

export default getDb();
