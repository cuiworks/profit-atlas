import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

export function createDatabase(databasePath) {
  if (databasePath !== ":memory:") {
    fs.mkdirSync(path.dirname(databasePath), { recursive: true });
  }

  const db = new DatabaseSync(databasePath);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");

  db.exec(`
    CREATE TABLE IF NOT EXISTS graphs (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      prompt TEXT NOT NULL,
      source_mode TEXT NOT NULL DEFAULT 'seed',
      unit_price REAL NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT '¥',
      node_count INTEGER NOT NULL DEFAULT 0,
      ai_model TEXT NOT NULL DEFAULT '',
      prompt_tokens INTEGER NOT NULL DEFAULT 0,
      completion_tokens INTEGER NOT NULL DEFAULT 0,
      reasoning_tokens INTEGER NOT NULL DEFAULT 0,
      total_tokens INTEGER NOT NULL DEFAULT 0,
      duration_ms INTEGER NOT NULL DEFAULT 0,
      schema_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_graphs_updated_at ON graphs(updated_at DESC);
  `);

  // Idempotent migration for existing SQLite databases
  const cols = new Set(db.prepare("PRAGMA table_info(graphs)").all().map((c) => c.name));
  if (!cols.has("ai_model")) db.exec("ALTER TABLE graphs ADD COLUMN ai_model TEXT NOT NULL DEFAULT ''");
  if (!cols.has("prompt_tokens")) db.exec("ALTER TABLE graphs ADD COLUMN prompt_tokens INTEGER NOT NULL DEFAULT 0");
  if (!cols.has("completion_tokens")) db.exec("ALTER TABLE graphs ADD COLUMN completion_tokens INTEGER NOT NULL DEFAULT 0");
  if (!cols.has("reasoning_tokens")) db.exec("ALTER TABLE graphs ADD COLUMN reasoning_tokens INTEGER NOT NULL DEFAULT 0");
  if (!cols.has("total_tokens")) db.exec("ALTER TABLE graphs ADD COLUMN total_tokens INTEGER NOT NULL DEFAULT 0");
  if (!cols.has("duration_ms")) db.exec("ALTER TABLE graphs ADD COLUMN duration_ms INTEGER NOT NULL DEFAULT 0");

  return db;
}
