/** Regras de negócio + validação dos parceiros (coaches, patrocinadores, streamers, lojas). */
const repo = require('./parceiros.repository');
const { validate } = require('../../core/validators');
const { readPagination, paginated } = require('../../core/pagination');
const { badRequest, notFound, conflict } = require('../../core/errors');
const { db } = require('../../core/database');

const TIPOS = ['ATELIE', 'ARTISTA', 'PATROCINADOR', 'STREAMER'];
const schema = {
  razaoSocial: { type: 'string', required: true, minLength: 3, maxLength: 150 },
  nomeFantasia: { type: 'string', maxLength: 120 },
  cnpj: { type: 'cnpj', required: true },
  tipo: { type: 'enum', required: true, values: TIPOS },
  email: { type: 'email', required: true },
  telefone: { type: 'phone' },
  dataInicio: { type: 'date', required: true },
  comissaoPercentual: { type: 'number', required: true, min: 0, max: 100 },
  cep: { type: 'cep' },
  cidade: { type: 'string', maxLength: 80 },
  uf: { type: 'uf' },
  ativo: { type: 'bool', default: 1 },
};

module.exports = {
  TIPOS, schema,
  list(query) {
    const page = readPagination(query);
    const { rows, total } = repo.list(query, page);
    return paginated(rows, total, page);
  },
  get(id) {
    const row = repo.findById(id);
    if (!row) throw notFound();
    return row;
  },
  create(body) {
    const { data, errors } = validate(schema, body);
    if (errors.length) throw badRequest(errors);
    if (repo.exists('cnpj', data.cnpj)) throw conflict('CNPJ_IN_USE', [{ field: 'cnpj', code: 'CNPJ_IN_USE' }]);
    return repo.create(data);
  },
  update(id, body, req, partial = false) {
    this.get(id);
    const { data, errors } = validate(schema, body, { partial });
    if (errors.length) throw badRequest(errors);
    if (data.cnpj && repo.exists('cnpj', data.cnpj, id)) throw conflict('CNPJ_IN_USE', [{ field: 'cnpj', code: 'CNPJ_IN_USE' }]);
    return repo.update(id, data);
  },
  remove(id) {
    const row = this.get(id);
    db.prepare('UPDATE produtos SET parceiro_id = NULL WHERE parceiro_id = ?').run(id);
    db.prepare('UPDATE contas SET parceiro_id = NULL WHERE parceiro_id = ?').run(id);
    repo.remove(id);
    return row;
  },
};
