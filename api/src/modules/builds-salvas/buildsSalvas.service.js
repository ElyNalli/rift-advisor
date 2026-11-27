/**
 * Builds salvas pelo jogador logado. Cada usuário só enxerga as próprias
 * (o filtro por usuário vem do token, nunca da requisição).
 */
const repo = require('./buildsSalvas.repository');
const dd = require('../lol/ddragon.service');
const { validate } = require('../../core/validators');
const { readPagination, paginated } = require('../../core/pagination');
const { badRequest, notFound } = require('../../core/errors');

const schema = {
  campeaoId: { type: 'string', required: true, maxLength: 40 },
  rota: { type: 'enum', required: true, values: ['TOP', 'JUNGLE', 'MID', 'ADC', 'SUPPORT'] },
  inimigos: { type: 'array', maxItems: 5, default: [] },
  nome: { type: 'string', required: true, minLength: 2, maxLength: 80 },
  observacao: { type: 'string', maxLength: 500 },
};

async function enrich(rows, lang) {
  const map = await dd.getChampionMap(lang);
  const brief = (id) => { const c = map.get(String(id).toLowerCase()); return c ? { id: c.id, name: c.name, image: c.image } : { id, name: id }; };
  return rows.map((r) => ({ ...r, campeao: brief(r.campeaoId), inimigosDetalhe: (r.inimigos || []).map(brief) }));
}

async function check(body, partial) {
  const { data, errors } = validate(schema, body, { partial });
  const map = await dd.getChampionMap('en-US');
  if (data.campeaoId) {
    const c = map.get(String(data.campeaoId).toLowerCase());
    if (!c) errors.push({ field: 'campeaoId', code: 'UNKNOWN_CHAMPION' }); else data.campeaoId = c.id;
  }
  if (Array.isArray(data.inimigos)) {
    const ids = [];
    for (const id of data.inimigos) {
      const c = map.get(String(id).toLowerCase());
      if (!c) { errors.push({ field: 'inimigos', code: 'UNKNOWN_CHAMPION' }); break; }
      if (!ids.includes(c.id)) ids.push(c.id);
    }
    data.inimigos = ids;
  }
  if (errors.length) throw badRequest(errors);
  return data;
}

module.exports = {
  async list(query, req) {
    const page = readPagination(query, 20);
    const { rows, total } = repo.list({ ...query, usuarioId: req.user.id }, page);
    return paginated(await enrich(rows, req.lang), total, page);
  },
  async get(id, req) {
    const row = repo.findById(id);
    if (!row || row.usuarioId !== req.user.id) throw notFound();
    return (await enrich([row], req.lang))[0];
  },
  async create(body, req) {
    const data = await check(body, false);
    const row = repo.create({ ...data, usuarioId: req.user.id });
    return (await enrich([row], req.lang))[0];
  },
  async update(id, body, req, partial = false) {
    await this.get(id, req);
    const data = await check(body, partial);
    return (await enrich([repo.update(id, data)], req.lang))[0];
  },
  async remove(id, req) {
    const row = await this.get(id, req);
    repo.remove(id);
    return row;
  },
};
