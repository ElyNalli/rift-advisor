const { t } = require('./i18n');

/** Erro de aplicação com status HTTP e código padronizado. */
class AppError extends Error {
  constructor(status, code, details, params) {
    super(code);
    this.status = status;
    this.code = code;
    this.details = details || undefined;
    this.params = params || {};
  }
}

const badRequest = (details) => new AppError(400, 'VALIDATION_ERROR', details);
const unauthorized = (code = 'UNAUTHORIZED') => new AppError(401, code);
const forbidden = () => new AppError(403, 'FORBIDDEN');
const notFound = (code = 'NOT_FOUND') => new AppError(404, code);
const conflict = (code, details) => new AppError(409, code, details);

/** 404 para rotas inexistentes */
function routeNotFound(req, res, next) {
  next(new AppError(404, 'ROUTE_NOT_FOUND'));
}

/** Middleware final: toda resposta de erro sai no mesmo formato JSON. */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const lang = req.lang || 'pt-BR';
  let status = err.status || 500;
  let code = err.code || 'INTERNAL_ERROR';

  if (err.type === 'entity.parse.failed') { status = 400; code = 'INVALID_JSON'; }
  if (status >= 500) console.error('[ERRO]', err);
  if (!(err instanceof AppError) && status !== 400) code = 'INTERNAL_ERROR';

  const body = {
    error: {
      status,
      code,
      message: t(lang, `errors.${code}`, err.params),
    },
  };
  if (err.details) {
    body.error.details = err.details.map((d) => ({
      field: d.field,
      code: d.code,
      message: t(lang, `validation.${d.code}`, { field: t(lang, `fields.${d.field}`), ...d.params }),
    }));
  }
  res.status(status).json(body);
}

module.exports = { AppError, badRequest, unauthorized, forbidden, notFound, conflict, routeNotFound, errorHandler };
