/**
 * Montagem da aplicação Express: middlewares globais, CORS, i18n,
 * documentação Swagger e registro dos módulos (núcleo + módulos do ERP).
 */
const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const YAML = require('yaml');
const swaggerUi = require('swagger-ui-express');
const config = require('./config');
const { langMiddleware } = require('./core/i18n');
const { routeNotFound, errorHandler } = require('./core/errors');

const app = express();
app.set('trust proxy', true);
app.disable('x-powered-by');

// CORS: libera o front-end web (EX6) e o app mobile (EX7)
app.use(cors({
  origin: config.corsOrigins.includes('*') ? true : config.corsOrigins,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept-Language'],
  exposedHeaders: ['Location', 'Content-Language'],
}));
app.use(express.json({ limit: '200kb' }));
app.use(langMiddleware);

// Documentação: Swagger UI em /api/docs e o arquivo em /api/openapi.yaml
const specPath = path.join(__dirname, '..', 'docs', 'openapi.yaml');
if (fs.existsSync(specPath)) {
  const spec = YAML.parse(fs.readFileSync(specPath, 'utf8'));
  app.get('/api/openapi.yaml', (req, res) => res.type('text/yaml').sendFile(specPath));
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(spec, { customSiteTitle: 'Rift Advisor API' }));
}

app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

// Núcleo
app.use('/api/auth', require('./modules/auth/auth.routes'));
app.use('/api/lol', require('./modules/lol/lol.routes'));
app.use('/api/me/builds', require('./modules/builds-salvas/buildsSalvas.routes'));
app.use('/api/loja', require('./modules/loja/loja.routes'));
// Módulos do ERP
app.use('/api/jogadores', require('./modules/jogadores/jogadores.routes'));
app.use('/api/parceiros', require('./modules/parceiros/parceiros.routes'));
app.use('/api/produtos', require('./modules/produtos/produtos.routes'));
app.use('/api/conteudo', require('./modules/conteudo/conteudo.routes'));
app.use('/api/erp', require('./modules/erp/erp.routes'));

app.use(routeNotFound);
app.use(errorHandler);

module.exports = app;
