/** node:sqlite stand-ins for the phone's SQLite (shared by the SQL tests). */
import { DatabaseSync } from "node:sqlite";
import type { SqlDriver } from "../src/app/sqlStore";
import type { ContentDump } from "../src/core/store";

export class NodeSqlDriver implements SqlDriver {
  constructor(readonly db: DatabaseSync) {}
  async query(sql: string, values: unknown[] = []) {
    return this.db.prepare(sql).all(...(values as any[])) as Record<string, any>[];
  }
  async execute(statements: { sql: string; values?: unknown[] }[]) {
    this.db.exec("BEGIN");
    try {
      for (const s of statements) this.db.prepare(s.sql).run(...((s.values ?? []) as any[]));
      this.db.exec("COMMIT");
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }
  }
}

/** a course package DB from golden/content.json (tables with the dumped columns) */
export function contentDb(dump: ContentDump): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  for (const [table, rows] of Object.entries(dump)) {
    if (table === "plan_subtopics" || !Array.isArray(rows) || !rows.length) continue;
    const cols = Object.keys(rows[0]);
    db.exec(`CREATE TABLE ${table} (${cols.join(", ")})`);
    const ins = db.prepare(`INSERT INTO ${table} (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`);
    for (const r of rows as Record<string, any>[]) ins.run(...cols.map((c) => r[c]));
  }
  return db;
}
