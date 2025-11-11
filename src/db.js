import initSqlJs from 'sql.js';

function rowsFromResult(res) {
  if (!res || !res.columns) return [];
  return res.values.map(row => Object.fromEntries(row.map((v, i) => [res.columns[i], v])));
}

export async function initDb() {
  const SQL = await initSqlJs({
    locateFile: file => `node_modules/sql.js/dist/${file}`
  });
  const _db = new SQL.Database();

  const db = {
    async exec(sql) {
  _db.exec(sql); // выполняет все SQL-операторы в строке, включая несколько CREATE TABLE подряд
},
    async run(sql, params = []) {
      const stmt = _db.prepare(sql);
      stmt.bind(params);
      while (stmt.step()) {}
      stmt.free();
      const res = _db.exec('SELECT last_insert_rowid() as id');
      const id = rowsFromResult(res[0] || {columns:[],values:[]})[0]?.id ?? null;
      return { lastID: id };
    },
    async get(sql, params = []) {
      const stmt = _db.prepare(sql);
      stmt.bind(params);
      let row = null;
      if (stmt.step()) {
        const cols = stmt.getColumnNames();
        const vals = stmt.get();
        row = Object.fromEntries(vals.map((v, i) => [cols[i], v]));
      }
      stmt.free();
      return row;
    },
    async all(sql, params = []) {
      const res = _db.exec(sql, params);
      if (!res || res.length === 0) return [];
      return rowsFromResult(res[0]);
    },
    async close() {
      _db.close();
    }
  };

  await db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE
    );
    CREATE TABLE IF NOT EXISTS todos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      done INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  return db;
}
