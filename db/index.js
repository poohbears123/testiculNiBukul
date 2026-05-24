const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  database: process.env.DB_NAME || 'fcu_bell',
  port: Number(process.env.DB_PORT || 3306),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});




async function query(sql, params = []) {
  const [rows] = await pool.execute(sql, params);
  return rows;
}

/**
 * Runs the provided SQL statements (split by semicolon).
 * Best-effort initializer used at app startup.
 */
async function initFromSqlFile(sqlText) {
  // Split on semicolons, but keep it simple (schema.sql is intended to be simple).
  const statements = String(sqlText)
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);

  for (const stmt of statements) {
    // Skip pure comments
    if (/^--/.test(stmt)) continue;
    await pool.execute(stmt);
  }
}

module.exports = {
  pool,
  query,
  initFromSqlFile,
};


