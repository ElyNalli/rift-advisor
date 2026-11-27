/** Regras e validação do catálogo de skins (cadastro completo no ERP). */
const repo = require('./produtos.repository');
const dd = require('../lol/ddragon.service');
const { db, transaction } = require('../../core/database');
const { validate } = require('../../core/validators');
const { readPagination, paginated } = require('../../core/pagination');
const { badRequest, notFound, conflict } = require('../../core/errors');

const RARIDADES = ['COMUM', 'EPICA', 'LENDARIA', 'ULTIMATE'];
const schema = {
  campeaoId: { type: 'string', required: true, maxLength: 40 },
  skinNum: { type: 'int', required: true, min: 1, max: 200 },
  nome: { type: 'string', required: true, minLength: 3, maxLength: 120 },
  raridade: { type: 'enum', required: true, values: RARIDADES },
  preco: { type: 'number', required: true, min: 0.01, max: 9999 },
  parceiroId: { type: 'int', min: 1 },
  bonusPt: { type: 'string', required: true, minLength: 5, maxLength: 200 },
  bonusEn: { type: 'string', required: true, minLength: 5, maxLength: 200 },
  bonusEs: { type: 'string', maxLength: 200 },
  ativo: { type: 'bool', default: 1 },
};

/** Acrescenta as imagens oficiais da skin (Data Dragon). */
const withImages = (p) => (p ? { ...p, imagem: dd.skinImages(p.campeaoId, p.skinNum) } : p);

async function check(body, partial, id) {
  const { data, errors } = validate(schema, body, { partial });
  let estoqueInicial = 0;
  if (!partial && !id) {
    const e = validate({ estoqueInicial: { type: 'int', min: 0, max: 100000, default: 0 } }, body);
    errors.push(...e.errors);
    estoqueInicial = e.data.estoqueInicial || 0;
  }
  if (data.campeaoId) {
    const c = (await dd.getChampionMap('en-US')).get(String(data.campeaoId).toLowerCase());
    if (!c) errors.push({ field: 'campeaoId', code: 'UNKNOWN_CHAMPION' }); else data.campeaoId = c.id;
  }
  if (data.parceiroId && !db.prepare('SELECT 1 FROM parceiros WHERE id = ?').get(data.parceiroId)) errors.push({ field: 'parceiroId', code: 'INVALID_OPTION' });
  if (errors.length) throw badRequest(errors);
  const current = id ? repo.findById(id) : {};
  const champ = data.campeaoId || current.campeaoId;
  const num = data.skinNum || current.skinNum;
  const dup = db.prepare('SELECT id FROM produtos WHERE campeao_id = ? AND skin_num = ? AND id <> ?').get(champ, num, id || 0);
  if (dup) throw conflict('PRODUCT_EXISTS', [{ field: 'skinNum', code: 'PRODUCT_EXISTS' }]);
  return { data, estoqueInicial };
}

module.exports = {
  RARIDADES,
  list(query) {
    const page = readPagination(query);
    const { rows, total } = repo.list(query, page);
    return paginated(rows.map(withImages), total, page);
  },
  get(id) {
    const row = repo.findById(id);
    if (!row) throw notFound();
    return withImages(row);
  },
  async create(body, req) {
    const { data, estoqueInicial } = await check(body, false, null);
    const created = transaction(() => {
      const p = repo.create(data);
      if (estoqueInicial > 0) {
        db.prepare("INSERT INTO estoque_movimentos (produto_id, tipo, quantidade, motivo, data_movimento, usuario_id) VALUES (?, 'ENTRADA', ?, 'Estoque inicial', date('now'), ?)")
          .run(p.id, estoqueInicial, req.user.id);
      }
      return p;
    });
    return this.get(created.id);
  },
  async update(id, body, req, partial = false) {
    this.get(id);
    const { data } = await check(body, partial, id);
    repo.update(id, data);
    return this.get(id);
  },
  remove(id) {
    const row = this.get(id);
    if (row.vendidos > 0) throw conflict('PRODUCT_SOLD');
    transaction(() => {
      db.prepare('DELETE FROM estoque_movimentos WHERE produto_id = ?').run(id);
      repo.remove(id);
    });
    return row;
  },
};
