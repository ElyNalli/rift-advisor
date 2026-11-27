const { Router } = require('express');
const service = require('./jogadores.service');
const { crudController, mountCrud } = require('../../core/crudController');
const { authenticate, authorize } = require('../../core/auth');

/** /api/jogadores — CRUD completo (perfis: admin e editor) */
const router = Router();
mountCrud(router, crudController(service, 'jogadores'), authenticate, authorize('admin', 'editor'));
module.exports = router;
