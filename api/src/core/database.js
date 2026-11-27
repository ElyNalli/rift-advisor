/**
 * Conexão com o banco SQLite usando o módulo NATIVO do Node.js (node:sqlite).
 * Não precisa compilar nada nem instalar Python/Visual Studio (requer Node 22.5+).
 */
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const config = require('../config');

fs.mkdirSync(path.dirname(config.dbFile), { recursive: true });
const db = new DatabaseSync(config.dbFile);
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

/** Executa fn dentro de uma transação (COMMIT se der certo, ROLLBACK se falhar). */
function transaction(fn) {
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}
db.transaction = (fn) => () => transaction(fn);

/** Cria as tabelas (se não existirem) e popula dados iniciais na primeira execução. */
function initDatabase() {
  const schema = fs.readFileSync(path.join(__dirname, '..', 'database', 'schema.sql'), 'utf8');
  db.exec(schema);
  const { count } = db.prepare('SELECT COUNT(*) AS count FROM usuarios').get();
  if (count === 0) {
    require('../database/seed').run(db);
    console.log('[DB] Banco criado e populado com dados iniciais.');
  }
}

module.exports = { db, initDatabase, transaction };
