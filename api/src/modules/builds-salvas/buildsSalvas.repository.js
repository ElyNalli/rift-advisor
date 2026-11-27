const BaseRepository = require('../../core/baseRepository');

module.exports = new BaseRepository({
  table: 'builds_salvas',
  fields: {
    usuarioId: 'usuario_id', campeaoId: 'campeao_id', rota: 'rota', inimigos: 'inimigos', nome: 'nome',
    observacao: 'observacao', criadoEm: 'criado_em', atualizadoEm: 'atualizado_em',
  },
  json: ['inimigos'],
  searchFields: ['nome', 'campeao_id', 'observacao'],
  filters: { usuarioId: { col: 'usuario_id', op: '=' }, rota: { col: 'rota', op: '=' }, campeao: { col: 'campeao_id', op: '=' } },
  sortable: { nome: 'nome', campeaoId: 'campeao_id', atualizadoEm: 'atualizado_em' },
  defaultSort: 'atualizado_em DESC',
});
