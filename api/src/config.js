require('dotenv').config();
const path = require('path');

module.exports = {
  port: Number(process.env.PORT || 3000),
  jwtSecret: process.env.JWT_SECRET || 'troque-este-segredo-em-producao',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '2h',
  dbFile: process.env.DB_FILE || path.join(__dirname, '..', 'data', 'rift-advisor.db'),
  cacheDir: process.env.CACHE_DIR || path.join(__dirname, '..', 'data', 'cache'),
  // Origens liberadas no CORS (separadas por vírgula). "*" libera todas.
  corsOrigins: (process.env.CORS_ORIGINS || '*').split(',').map((s) => s.trim()),
  ddragonCdn: 'https://ddragon.leagueoflegends.com/cdn',
  ddragonApi: 'https://ddragon.leagueoflegends.com/api',
  ddragonFallbackVersion: '15.20.1',
  ddragonTimeoutMs: 6000,
};
