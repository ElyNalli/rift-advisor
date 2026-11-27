const { Router } = require('express');
const service = require('./conteudo.service');
const { crudController, mountCrud } = require('../../core/crudController');
const { authenticate, authorize } = require('../../core/auth');

/** /api/conteudo/builds e /api/conteudo/dicas (perfis: admin e editor) */
const router = Router();
const guard = [authenticate, authorize('admin', 'editor')];
const builds = Router();
const dicas = Router();
mountCrud(builds, crudController(service.builds, 'builds_curadas'), ...guard);
mountCrud(dicas, crudController(service.dicas, 'dicas'), ...guard);
router.use('/builds', builds);
router.use('/dicas', dicas);
module.exports = router;
