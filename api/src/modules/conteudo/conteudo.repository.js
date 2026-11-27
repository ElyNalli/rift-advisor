const BaseRepository = require('../../core/baseRepository');
const { db } = require('../../core/database');

/** Model/DAO das builds curadas */
const builds = new BaseRepository({
  table: 'builds_curadas',
  fields: {
    campeaoId: 'campeao_id', rota: 'rota', perfil: 'perfil', feiticos: 'feiticos', runas: 'runas',
    ordemHabilidades: 'ordem_habilidades', itens: 'itens', counters: 'counters', criadoEm: 'criado_em', atualizadoEm: 'atualizado_em',
  },
  json: ['feiticos', 'runas', 'itens', 'counters'],
  searchFields: ['campeao_id'],
  filters: { rota: { col: 'rota', op: '=' }, campeao: { col: 'campeao_id', op: '=' } },
  sortable: { campeaoId: 'campeao_id', rota: 'rota', atualizadoEm: 'atualizado_em' },
  defaultSort: 'campeao_id ASC, rota ASC',
});

/** Model/DAO das dicas */
const dicas = new BaseRepository({
  table: 'dicas',
  fields: {
    campeaoId: 'campeao_id', inimigoId: 'inimigo_id', tipo: 'tipo', textoPt: 'texto_pt', textoEn: 'texto_en', textoEs: 'texto_es',
    ativo: 'ativo', criadoEm: 'criado_em', atualizadoEm: 'atualizado_em',
  },
  bool: ['ativo'],
  searchFields: ['campeao_id', 'inimigo_id', 'texto_pt', 'texto_en'],
  filters: { tipo: { col: 'tipo', op: '=' }, campeao: { col: 'campeao_id', op: '=' } },
  sortable: { campeaoId: 'campeao_id', tipo: 'tipo', atualizadoEm: 'atualizado_em' },
  defaultSort: 'campeao_id ASC, tipo ASC',
});

const stmtBuild = db.prepare('SELECT * FROM builds_curadas WHERE campeao_id = ? AND rota = ?');
const stmtTips = db.prepare('SELECT * FROM dicas WHERE campeao_id = ? AND tipo = ? AND ativo = 1 ORDER BY id');
const stmtMatchup = db.prepare('SELECT * FROM dicas WHERE campeao_id = ? AND tipo = ? AND inimigo_id = ? AND ativo = 1 ORDER BY id');

module.exports = {
  builds,
  dicas,
  findBuild(campeaoId, rota) {
    return builds.toApi(stmtBuild.get(campeaoId, rota));
  },
  findTips(campeaoId, tipo, inimigoId = null) {
    return inimigoId ? stmtMatchup.all(campeaoId, tipo, inimigoId) : stmtTips.all(campeaoId, tipo);
  },
  curatedChampions() {
    return db.prepare('SELECT DISTINCT campeao_id AS id FROM builds_curadas').all().map((r) => r.id);
  },
};
