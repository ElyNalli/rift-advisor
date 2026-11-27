const { Router } = require('express');
const service = require('./produtos.service');
const { crudController, mountCrud } = require('../../core/crudController');
const { authenticate, authorize } = require('../../core/auth');

/** /api/produtos — catálogo de skins, CRUD completo (perfis: admin e financeiro) */
const router = Router();
mountCrud(router, crudController(service, 'produtos'), authenticate, authorize('admin', 'financeiro'));
module.exports = router;
