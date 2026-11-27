const { Router } = require('express');
const c = require('./lol.controller');
const { optionalAuth } = require('../../core/auth');

/** /api/lol — dados do jogo (públicos: visitante pode consultar sem conta) */
const router = Router();
router.get('/status', c.status);
router.get('/campeoes', c.listChampions);
router.get('/campeoes/:id', c.getChampion);
router.get('/campeoes/:id/skins', c.championSkins);
router.get('/catalogo', c.catalog);
router.get('/analise', optionalAuth, c.analyze);
module.exports = router;
