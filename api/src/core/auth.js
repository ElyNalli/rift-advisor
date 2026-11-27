const jwt = require('jsonwebtoken');
const config = require('../config');
const { unauthorized, forbidden } = require('./errors');

function signToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, nome: user.nome, perfil: user.perfil },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

function readToken(req) {
  const header = req.headers.authorization || '';
  const [type, token] = header.split(' ');
  return type === 'Bearer' && token ? token : null;
}

function decode(token) {
  try {
    const p = jwt.verify(token, config.jwtSecret);
    return { user: { id: p.sub, email: p.email, nome: p.nome, perfil: p.perfil, exp: p.exp } };
  } catch (e) {
    return { error: e.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'TOKEN_INVALID' };
  }
}

/** Exige token JWT válido (Authorization: Bearer <token>). */
function authenticate(req, res, next) {
  const token = readToken(req);
  if (!token) return next(unauthorized('TOKEN_MISSING'));
  const { user, error } = decode(token);
  if (error) return next(unauthorized(error));
  req.user = user;
  next();
}

/** Lê o token se existir, mas não exige (rotas públicas que mudam com login). */
function optionalAuth(req, res, next) {
  const token = readToken(req);
  if (token) {
    const { user } = decode(token);
    if (user) req.user = user;
  }
  next();
}

/** Controle de acesso por perfil: authorize('admin','editor') */
function authorize(...perfis) {
  return (req, res, next) => {
    if (!req.user) return next(unauthorized('TOKEN_MISSING'));
    if (!perfis.includes(req.user.perfil)) return next(forbidden());
    next();
  };
}

module.exports = { signToken, authenticate, optionalAuth, authorize };
