const { Router } = require('express');
const service = require('./parceiros.service');
const { crudController, mountCrud } = require('../../core/crudController');
const { authenticate, authorize } = require('../../core/auth');

/** /api/parceiros — CRUD completo (perfis: admin e financeiro) */
const router = Router();
mountCrud(router, crudController(service, 'parceiros'), authenticate, authorize('admin', 'financeiro'));
module.exports = router;
