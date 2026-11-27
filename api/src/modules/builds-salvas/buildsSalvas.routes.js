const { Router } = require('express');
const service = require('./buildsSalvas.service');
const { crudController, mountCrud } = require('../../core/crudController');
const { authenticate } = require('../../core/auth');

/** /api/me/builds — builds salvas do usuário logado (qualquer perfil) */
const router = Router();
mountCrud(router, crudController(service, 'builds_salvas'), authenticate);
module.exports = router;
