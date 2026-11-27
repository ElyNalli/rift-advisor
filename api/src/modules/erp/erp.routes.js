const { Router } = require('express');
const repo = require('./erp.repository');
const { authenticate, authorize } = require('../../core/auth');
const { readPagination, paginated } = require('../../core/pagination');
const { validate } = require('../../core/validators');
const { badRequest, notFound, conflict } = require('../../core/errors');
const { logAction } = require('../../core/logger');
const { db } = require('../../core/database');

/**
 * /api/erp — dashboard e telas iniciais dos módulos Vendas, Estoque, Financeiro,
 * Produtos, Usuários e Logs (somente leitura nesta versão do esqueleto).
 */
const router = Router();
router.use(authenticate);
const list = (fn) => (req, res) => {
  const p = readPagination(req.query, 10);
  const { rows, total } = fn(String(req.query.q || ''), req.query, p);
  res.json(paginated(rows, total, p));
};

router.get('/dashboard', authorize('admin', 'editor', 'financeiro'), (req, res) => res.json(repo.dashboard()));
router.get('/vendas', authorize('admin', 'financeiro'), list((q, query, p) => repo.vendas(q, p)));
router.get('/estoque', authorize('admin', 'financeiro'), (req, res) => res.json({ data: repo.estoque() }));
router.get('/estoque/movimentos', authorize('admin', 'financeiro'), list((q, query, p) => repo.movimentos(q, p)));
// Reposição/ajuste de estoque
router.post('/estoque/movimentos', authorize('admin', 'financeiro'), (req, res) => {
  const { data, errors } = validate({
    produtoId: { type: 'int', required: true, min: 1 },
    tipo: { type: 'enum', required: true, values: ['ENTRADA', 'AJUSTE'] },
    quantidade: { type: 'int', required: true, min: -1000, max: 100000 },
    motivo: { type: 'string', required: true, minLength: 3, maxLength: 200 },
  }, req.body || {});
  if (data.tipo === 'ENTRADA' && data.quantidade <= 0) errors.push({ field: 'quantidade', code: 'MIN_VALUE', params: { min: 1 } });
  if (data.quantidade === 0) errors.push({ field: 'quantidade', code: 'NOT_ZERO' });
  if (data.produtoId && !db.prepare('SELECT 1 FROM produtos WHERE id = ?').get(data.produtoId)) errors.push({ field: 'produtoId', code: 'INVALID_OPTION' });
  if (errors.length) throw badRequest(errors);
  const mov = repo.addMovimento(data, req.user.id);
  logAction(req, 'INCLUIR', 'estoque_movimentos', mov.id, { produto: mov.produto, tipo: mov.tipo, quantidade: mov.quantidade });
  res.status(201).json(mov);
});
// Baixa de conta (marcar como paga)
router.patch('/financeiro/:id/pagar', authorize('admin', 'financeiro'), (req, res) => {
  const id = Number(req.params.id);
  const c = repo.contaById(id);
  if (!c) throw notFound();
  if (c.status === 'PAGA' || c.status === 'CANCELADA') throw conflict('ACCOUNT_CLOSED');
  const paid = repo.pagarConta(id);
  logAction(req, 'ALTERAR', 'contas', id, { status: 'PAGA' });
  res.json(paid);
});
router.get('/financeiro', authorize('admin', 'financeiro'), list((q, query, p) => repo.contas(q, query.tipo, p)));
router.get('/usuarios', authorize('admin'), list((q, query, p) => repo.usuarios(q, p)));
router.get('/logs', authorize('admin'), list((q, query, p) => repo.logs(q, query.acao, p)));

module.exports = router;
