const config = require('./config');
const { initDatabase } = require('./core/database');

initDatabase();
const app = require('./app');
const dd = require('./modules/lol/ddragon.service');

app.listen(config.port, '0.0.0.0', async () => {
  console.log(`\n⚔  Rift Advisor API rodando em http://localhost:${config.port}`);
  console.log(`   Documentação (Swagger): http://localhost:${config.port}/api/docs\n`);
  // Pré-carrega dados da Riot (sem bloquear a inicialização)
  const v = await dd.getVersion();
  console.log(v ? `   Data Dragon: patch ${v}${dd.status().offline ? ' (cache offline)' : ''}` : '   Data Dragon indisponível — usando catálogo de reserva.');
});
