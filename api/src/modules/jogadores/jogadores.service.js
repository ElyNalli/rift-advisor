/** Regras de negócio + validação de back-end dos jogadores. */
const repo = require('./jogadores.repository');
const { validate } = require('../../core/validators');
const { readPagination, paginated } = require('../../core/pagination');
const { badRequest, notFound, conflict } = require('../../core/errors');
const { db } = require('../../core/database');

const ELOS = ['FERRO', 'BRONZE', 'PRATA', 'OURO', 'PLATINA', 'ESMERALDA', 'DIAMANTE', 'MESTRE', 'GRAO_MESTRE', 'DESAFIANTE'];
const ROTAS = ['TOP', 'JUNGLE', 'MID', 'ADC', 'SUPPORT'];

const schema = {
  nome: { type: 'string', required: true, minLength: 3, maxLength: 120 },
  email: { type: 'email', required: true },
  cpf: { type: 'cpf' },
  dataNascimento: { type: 'date', required: true, past: true },
  nivelConta: { type: 'int', required: true, min: 1, max: 3000 },
  elo: { type: 'enum', required: true, values: ELOS },
  rotaPrincipal: { type: 'enum', required: true, values: ROTAS },
  cep: { type: 'cep' },
  cidade: { type: 'string', maxLength: 80 },
  uf: { type: 'uf' },
  ativo: { type: 'bool', default: 1 },
};

function checkUnique(data, id) {
  if (data.email && repo.exists('email', data.email, id)) throw conflict('EMAIL_IN_USE', [{ field: 'email', code: 'EMAIL_IN_USE' }]);
  if (data.cpf && repo.exists('cpf', data.cpf, id)) throw conflict('CPF_IN_USE', [{ field: 'cpf', code: 'CPF_IN_USE' }]);
}

module.exports = {
  ELOS, ROTAS, schema,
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
    checkUnique(data);
    return repo.create(data);
  },
  update(id, body, req, partial = false) {
    this.get(id);
    const { data, errors } = validate(schema, body, { partial });
    if (errors.length) throw badRequest(errors);
    checkUnique(data, id);
    return repo.update(id, data);
  },
  remove(id) {
    const row = this.get(id);
    const inUse = db.prepare('SELECT COUNT(*) n FROM vendas WHERE jogador_id = ?').get(id).n;
    if (inUse) throw conflict('IN_USE');
    db.prepare('UPDATE usuarios SET jogador_id = NULL WHERE jogador_id = ?').run(id);
    db.prepare('UPDATE contas SET jogador_id = NULL WHERE jogador_id = ?').run(id);
    repo.remove(id);
    return row;
  },
};
