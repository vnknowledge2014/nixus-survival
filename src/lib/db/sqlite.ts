import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import { clearSqliteBlob, loadSqliteBlob, saveSqliteBlob } from './idb';
import { SCHEMA_SQL, SCHEMA_VERSION } from './schema';

const SQLITE_MAGIC = 'SQLite format 3\0';

let sqlModulePromise: Promise<SqlJsStatic> | null = null;
let dbPromise: Promise<Database> | null = null;
let activeDb: Database | null = null;
let persistTimer: ReturnType<typeof setTimeout> | null = null;
let listenersAttached = false;

async function getSqlStatic(): Promise<SqlJsStatic> {
  if (!sqlModulePromise) {
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      sqlModulePromise = import('sql.js/dist/sql-wasm-browser.wasm?url').then((wasm) =>
        initSqlJs({ locateFile: () => wasm.default }),
      );
    } else {
      sqlModulePromise = initSqlJs();
    }
  }
  return sqlModulePromise;
}

export function initSchema(db: Database) {
  let prevVersion: string | null = null;
  try {
    const res = db.exec(`SELECT value FROM meta WHERE key = 'schema_version' LIMIT 1;`);
    if (res.length > 0 && res[0].values.length > 0) {
      prevVersion = String(res[0].values[0][0]);
    }
  } catch {
    // fresh DB before meta exists
  }

  db.run(SCHEMA_SQL);

  // Ensure question_spec_json column exists when upgrading from schema v1
  const colsRes = db.exec(`PRAGMA table_info(chat_messages);`);
  const hasQuestionCol =
    colsRes.length > 0 && colsRes[0].values.some((row) => String(row[1]) === 'question_spec_json');
  if (!hasQuestionCol) {
    db.run(`ALTER TABLE chat_messages ADD COLUMN question_spec_json TEXT;`);
  }

  // Upgrade existing v1 ai_config row so new default skills are enabled automatically
  if (prevVersion === '1') {
    try {
      const cfgRes = db.exec(`SELECT enabled_skills_json FROM ai_config WHERE id = 'default' LIMIT 1;`);
      if (cfgRes.length > 0 && cfgRes[0].values.length > 0) {
        const raw = String(cfgRes[0].values[0][0] ?? '[]');
        const list = JSON.parse(raw) as unknown;
        if (Array.isArray(list)) {
          const next = new Set(list.filter((s): s is string => typeof s === 'string'));
          next.add('ste100-clarity');
          next.add('grill-me');
          db.run(`UPDATE ai_config SET enabled_skills_json = ? WHERE id = 'default';`, [
            JSON.stringify(Array.from(next)),
          ]);
        }
      }
    } catch {
      // ignore non-critical migration parsing error
    }
  }

  db.run(`INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', ?)`, [SCHEMA_VERSION]);
}

function attachUnloadFlush() {
  if (listenersAttached || typeof window === 'undefined' || typeof document === 'undefined') return;
  listenersAttached = true;
  const flush = () => {
    if (persistTimer) {
      clearTimeout(persistTimer);
      persistTimer = null;
    }
    if (activeDb) {
      void saveSqliteBlob(activeDb.export());
    }
  };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });
  window.addEventListener('pagehide', flush);
}

export function isSingletonDbReady(): boolean {
  return activeDb !== null;
}

export async function getDatabase(): Promise<Database> {
  if (activeDb) return activeDb;
  if (!dbPromise) {
    dbPromise = (async () => {
      const SQL = await getSqlStatic();
      const saved = await loadSqliteBlob();
      const db = saved && saved.byteLength > 16 ? new SQL.Database(saved) : new SQL.Database();
      initSchema(db);
      activeDb = db;
      attachUnloadFlush();
      if (!saved) {
        await saveSqliteBlob(db.export());
      }
      return db;
    })();
  }
  return dbPromise;
}

export async function createInMemoryTestDb(): Promise<Database> {
  const SQL = await getSqlStatic();
  const db = new SQL.Database();
  initSchema(db);
  return db;
}

export async function persistNow(): Promise<void> {
  if (persistTimer) {
    clearTimeout(persistTimer);
    persistTimer = null;
  }
  if (!activeDb) return;
  await saveSqliteBlob(activeDb.export());
}

export function schedulePersist(delayMs = 350): void {
  if (!activeDb || typeof window === 'undefined') return;
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    persistTimer = null;
    if (activeDb) {
      void saveSqliteBlob(activeDb.export());
    }
  }, delayMs);
}

export async function exportSqliteBytes(): Promise<Uint8Array> {
  const db = await getDatabase();
  return db.export();
}

export async function importSqliteBytes(bytes: Uint8Array): Promise<void> {
  if (bytes.byteLength < 100) {
    throw new Error('Invalid SQLite file (too small).');
  }
  const header = new TextDecoder().decode(bytes.slice(0, 16));
  if (header !== SQLITE_MAGIC) {
    throw new Error('Invalid SQLite header signature.');
  }
  const SQL = await getSqlStatic();
  const candidate = new SQL.Database(bytes);
  try {
    initSchema(candidate);
    candidate.exec('SELECT key FROM meta LIMIT 1;');
  } catch (err) {
    candidate.close();
    throw err;
  }
  if (activeDb) {
    activeDb.close();
  }
  activeDb = candidate;
  dbPromise = Promise.resolve(candidate);
  await saveSqliteBlob(candidate.export());
}

export async function resetDatabase(): Promise<void> {
  if (persistTimer) {
    clearTimeout(persistTimer);
    persistTimer = null;
  }
  if (activeDb) {
    activeDb.close();
    activeDb = null;
  }
  dbPromise = null;
  await clearSqliteBlob();
  await getDatabase();
}
