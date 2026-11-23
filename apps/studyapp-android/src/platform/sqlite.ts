/**
 * SqlDriver over @capacitor-community/sqlite (Android).
 *  - app / state DBs: plugin-managed files in the app's databases/ folder ("<name>SQLite.db");
 *  - course packages: "non-conformed" read-only connections on the installed study.db under
 *    the app's files/ folder (written there by the course library).
 * Each page load starts with checkConnectionsConsistency(), which closes native connections
 * left over from the previous page.
 */
import { CapacitorSQLite, SQLiteConnection, type SQLiteDBConnection } from "@capacitor-community/sqlite";
import type { SqlDriver, SqlStatement } from "../app/sqlStore";

const sqlite = new SQLiteConnection(CapacitorSQLite);
let ready: Promise<void> | null = null;

function init(): Promise<void> {
  ready ??= sqlite
    .checkConnectionsConsistency()
    .then(() => undefined)
    .catch(() => undefined);
  return ready;
}

class PluginDriver implements SqlDriver {
  constructor(readonly conn: SQLiteDBConnection) {}
  async query(sql: string, values: unknown[] = []) {
    const r = await this.conn.query(sql, values as any[]);
    return (r.values ?? []) as Record<string, any>[];
  }
  async execute(statements: SqlStatement[]) {
    if (!statements.length) return;
    await this.conn.executeSet(
      statements.map((s) => ({ statement: s.sql, values: (s.values ?? []) as any[] })),
      true,
    );
  }
}

const drivers = new Map<string, PluginDriver>();

/** A read-write database managed by the plugin (created on first open). */
export async function openDb(name: string): Promise<SqlDriver> {
  await init();
  const key = "rw:" + name;
  if (drivers.has(key)) return drivers.get(key)!;
  const exists = (await sqlite.isConnection(name, false)).result;
  const conn = exists ? await sqlite.retrieveConnection(name, false) : await sqlite.createConnection(name, false, "no-encryption", 1, false);
  if (!(await conn.isDBOpen()).result) await conn.open();
  const d = new PluginDriver(conn);
  drivers.set(key, d);
  return d;
}

/** A course package at files/<dir>/<file>, opened read-only. */
export async function openPackage(dir: string, file = "study.db"): Promise<SqlDriver> {
  await init();
  const { path } = await sqlite.getNCDatabasePath("files/" + dir, file);
  if (!path) throw new Error(`course database not found: ${dir}/${file}`);
  const key = "nc:" + path;
  if (drivers.has(key)) return drivers.get(key)!;
  const exists = (await sqlite.isNCConnection(path)).result;
  const conn = exists ? await sqlite.retrieveNCConnection(path) : await sqlite.createNCConnection(path, 1);
  if (!(await conn.isDBOpen()).result) await conn.open();
  const d = new PluginDriver(conn);
  drivers.set(key, d);
  return d;
}

export async function closePackage(dir: string, file = "study.db"): Promise<void> {
  const { path } = await sqlite.getNCDatabasePath("files/" + dir, file);
  if (!path) return;
  drivers.delete("nc:" + path);
  if ((await sqlite.isNCConnection(path)).result) await sqlite.closeNCConnection(path);
}
