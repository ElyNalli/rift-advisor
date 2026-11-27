const { Router } = require('express');
const service = require('./loja.service');
const { authenticate, optionalAuth } = require('../../core/auth');
const { logAction } = require('../../core/logger');

/**
 * /api/loja — loja lúdica de skins (pagamento simulado).
 * GET  /skins?campeao=Ahri   vitrine (pública; logado mostra "já possui")
 * POST /compras              compra (jogador logado) -> 201 com o pedido
 * GET  /minhas-skins         skins do jogador logado
 */
const router = Router();
router.get('/skins', optionalAuth, async (req, res) => {
  res.json(await service.listSkins({ campeao: req.query.campeao, user: req.user, lang: req.lang }));
});
router.post('/compras', authenticate, async (req, res) => {
  const pedido = await service.comprar(req.body || {}, req.user, req.lang);
  logAction(req, 'COMPRAR', 'vendas', pedido.id, { itens: pedido.itens.map((i) => i.nome), total: pedido.total, pagamento: pedido.pagamento });
  res.status(201).location(`/api/loja/compras/${pedido.id}`).json(pedido);
});
router.get('/minhas-skins', authenticate, async (req, res) => {
  res.json(await service.minhasSkins(req.user, req.lang));
});
module.exports = router;
