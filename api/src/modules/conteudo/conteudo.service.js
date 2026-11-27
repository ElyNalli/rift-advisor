/** Regras e validação do conteúdo editorial (builds curadas e dicas). */
const repo = require('./conteudo.repository');
const dd = require('../lol/ddragon.service');
const { validate } = require('../../core/validators');
const { readPagination, paginated } = require('../../core/pagination');
const { badRequest, notFound, conflict } = require('../../core/errors');

const ROTAS = ['TOP', 'JUNGLE', 'MID', 'ADC', 'SUPPORT'];
const PERFIS = ['MARKSMAN', 'FIGHTER', 'ASSASSIN', 'MAGE', 'APFIGHTER', 'TANK', 'ENCHANTER', 'SUPPORTTANK'];
const TIPOS = ['JOGAR', 'CONTRA', 'MATCHUP'];

async function championIds() {
  const map = await dd.getChampionMap('en-US');
  return map;
}
async function normalizeChampion(map, value, field, errors) {
  if (!value) return value;
  const c = map.get(String(value).toLowerCase());
  if (!c) { errors.push({ field, code: 'UNKNOWN_CHAMPION' }); return value; }
  return c.id;
}
const isIntArray = (a, len) => Array.isArray(a) && a.length === len && a.every((n) => Number.isInteger(Number(n)) && Number(n) > 0);

const buildSchema = {
  campeaoId: { type: 'string', required: true, maxLength: 40 },
  rota: { type: 'enum', required: true, values: ROTAS },
  perfil: { type: 'enum', required: true, values: PERFIS },
  feiticos: { type: 'array', required: true, maxItems: 2 },
  runas: { type: 'object', required: true },
  ordemHabilidades: { type: 'string', required: true, maxLength: 30 },
  itens: { type: 'object', required: true },
  counters: { type: 'array', maxItems: 10, default: [] },
};

async function validateBuild(body, partial, currentId) {
  const { data, errors } = validate(buildSchema, body, { partial });
  if (data.perfil) data.perfil = data.perfil.toLowerCase();
  const map = await championIds();
  data.campeaoId = await normalizeChampion(map, data.campeaoId, 'campeaoId', errors);
  if (data.feiticos && (data.feiticos.length !== 2 || !data.feiticos.every((s) => /^Summoner\w+$/.test(s)))) errors.push({ field: 'feiticos', code: 'INVALID_LIST' });
  if (data.runas) {
    const r = data.runas;
    const ok = r && Number(r.primaryPath) && Number(r.keystone) && Number(r.secondaryPath) && isIntArray(r.primary, 3) && isIntArray(r.secondary, 2);
    if (!ok) errors.push({ field: 'runas', code: 'INVALID_LIST' });
    else data.runas = { primaryPath: +r.primaryPath, keystone: +r.keystone, primary: r.primary.map(Number), secondaryPath: +r.secondaryPath, secondary: r.secondary.map(Number) };
  }
  if (data.itens) {
    const i = data.itens;
    const ok = i && Array.isArray(i.start) && i.start.length >= 1 && Number(i.boots) && Array.isArray(i.core) && i.core.length >= 1 && i.core.length <= 6;
    if (!ok) errors.push({ field: 'itens', code: 'INVALID_LIST' });
    else data.itens = { start: i.start.map(Number), boots: Number(i.boots), core: i.core.map(Number) };
  }
  if (Array.isArray(data.counters)) {
    const fixed = [];
    for (const id of data.counters) {
      const c = map.get(String(id).toLowerCase());
      if (!c) { errors.push({ field: 'counters', code: 'UNKNOWN_CHAMPION' }); break; }
      fixed.push(c.id);
    }
    data.counters = fixed;
  }
  if (errors.length) throw badRequest(errors);
  if (data.campeaoId && data.rota) {
    const existing = repo.findBuild(data.campeaoId, data.rota);
    if (existing && existing.id !== currentId) throw conflict('BUILD_EXISTS', [{ field: 'rota', code: 'BUILD_EXISTS' }]);
  }
  return data;
}

const dicaSchema = {
  campeaoId: { type: 'string', required: true, maxLength: 40 },
  inimigoId: { type: 'string', maxLength: 40 },
  tipo: { type: 'enum', required: true, values: TIPOS },
  textoPt: { type: 'string', required: true, minLength: 10, maxLength: 500 },
  textoEn: { type: 'string', required: true, minLength: 10, maxLength: 500 },
  textoEs: { type: 'string', maxLength: 500 },
  ativo: { type: 'bool', default: 1 },
};

async function validateDica(body, partial, current) {
  const { data, errors } = validate(dicaSchema, body, { partial });
  const map = await championIds();
  data.campeaoId = await normalizeChampion(map, data.campeaoId, 'campeaoId', errors);
  if (data.inimigoId) data.inimigoId = await normalizeChampion(map, data.inimigoId, 'inimigoId', errors);
  const tipo = data.tipo || (current && current.tipo);
  const inimigo = 'inimigoId' in data ? data.inimigoId : current && current.inimigoId;
  if (tipo === 'MATCHUP' && !inimigo) errors.push({ field: 'inimigoId', code: 'REQUIRED' });
  if (tipo && tipo !== 'MATCHUP') data.inimigoId = null;
  if (errors.length) throw badRequest(errors);
  return data;
}

function crudFor(r, validator) {
  return {
    list(query) {
      const page = readPagination(query);
      const { rows, total } = r.list(query, page);
      return paginated(rows, total, page);
    },
    get(id) {
      const row = r.findById(id);
      if (!row) throw notFound();
      return row;
    },
    async create(body) {
      return r.create(await validator(body, false, null));
    },
    async update(id, body, req, partial = false) {
      const current = this.get(id);
      return r.update(id, await validator(body, partial, r === repo.builds ? id : current));
    },
    remove(id) {
      const row = this.get(id);
      r.remove(id);
      return row;
    },
  };
}

module.exports = {
  builds: crudFor(repo.builds, validateBuild),
  dicas: crudFor(repo.dicas, validateDica),
  ROTAS, PERFIS, TIPOS,
};
