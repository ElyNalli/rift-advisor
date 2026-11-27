/** npm run db:reset — apaga o banco e recria com os dados iniciais. */
const fs = require('fs');
const config = require('../config');

for (const suffix of ['', '-wal', '-shm']) {
  try { fs.unlinkSync(config.dbFile + suffix); } catch { /* não existia */ }
}
const { initDatabase } = require('../core/database');
initDatabase();
console.log('Banco recriado em', config.dbFile);
