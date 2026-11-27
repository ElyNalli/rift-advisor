/**
 * Controller genérico (camada Controller): traduz HTTP <-> serviço.
 * Status: 200 (ok), 201 (criado + Location), 204 (excluído), erros via errorHandler.
 */
const { logAction } = require('./logger');
const { notFound } = require('./errors');

const parseId = (raw) => {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) throw notFound();
  return id;
};

function crudController(service, entity) {
  return {
    async list(req, res) {
      res.json(await service.list(req.query, req));
    },
    async get(req, res) {
      res.json(await service.get(parseId(req.params.id), req));
    },
    async create(req, res) {
      const created = await service.create(req.body || {}, req);
      logAction(req, 'INCLUIR', entity, created.id, { nome: created.nome || created.razaoSocial || created.campeaoId });
      res.status(201).location(`${req.baseUrl}/${created.id}`).json(created);
    },
    async update(req, res) {
      const partial = req.method === 'PATCH';
      const updated = await service.update(parseId(req.params.id), req.body || {}, req, partial);
      logAction(req, 'ALTERAR', entity, updated.id, { campos: Object.keys(req.body || {}) });
      res.json(updated);
    },
    async remove(req, res) {
      const id = parseId(req.params.id);
      const removed = await service.remove(id, req);
      logAction(req, 'EXCLUIR', entity, id, removed ? { nome: removed.nome || removed.razaoSocial || removed.campeaoId } : null);
      res.status(204).end();
    },
  };
}

/** Registra as 5 rotas REST padrão num router. */
function mountCrud(router, controller, ...middlewares) {
  router.get('/', ...middlewares, controller.list);
  router.get('/:id', ...middlewares, controller.get);
  router.post('/', ...middlewares, controller.create);
  router.put('/:id', ...middlewares, controller.update);
  router.patch('/:id', ...middlewares, controller.update);
  router.delete('/:id', ...middlewares, controller.remove);
  return router;
}

module.exports = { crudController, mountCrud, parseId };
