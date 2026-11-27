const { Router } = require('express');
const service = require('./auth.service');
const { authenticate } = require('../../core/auth');
const { logAction } = require('../../core/logger');

/** /api/auth — login (JWT), cadastro de jogador e usuário atual */
const router = Router();

router.post('/login', (req, res) => {
  try {
    const result = service.login(req.body || {});
    req.user = result.usuario;
    logAction(req, 'LOGIN', 'usuarios', result.usuario.id);
    res.json(result);
  } catch (err) {
    if (err.code === 'INVALID_CREDENTIALS' || err.code === 'USER_INACTIVE') {
      logAction(req, 'LOGIN_FALHOU', 'usuarios', null, null, String((req.body && req.body.email) || '').slice(0, 160));
    }
    throw err;
  }
});

router.post('/registrar', (req, res) => {
  const result = service.register(req.body || {});
  req.user = result.usuario;
  logAction(req, 'REGISTRAR', 'usuarios', result.usuario.id);
  res.status(201).json(result);
});

router.get('/me', authenticate, (req, res) => {
  res.json(service.me(req.user.id));
});

module.exports = router;
