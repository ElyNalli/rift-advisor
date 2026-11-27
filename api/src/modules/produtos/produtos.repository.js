const BaseRepository = require('../../core/baseRepository');

/** Model/DAO das skins (entidade "Produto" do ERP). Leitura pela VIEW vw_produtos (saldo e vendidos). */
module.exports = new BaseRepository({
  table: 'produtos',
  view: 'vw_produtos',
  fields: {
    campeaoId: 'campeao_id', skinNum: 'skin_num', nome: 'nome', raridade: 'raridade', preco: 'preco',
    parceiroId: 'parceiro_id', parceiroNome: 'parceiro_nome', bonusPt: 'bonus_pt', bonusEn: 'bonus_en', bonusEs: 'bonus_es',
    ativo: 'ativo', estoque: 'estoque', vendidos: 'vendidos', criadoEm: 'criado_em', atualizadoEm: 'atualizado_em',
  },
  bool: ['ativo'],
  searchFields: ['nome', 'campeao_id', 'parceiro_nome'],
  filters: { raridade: { col: 'raridade', op: '=' }, campeao: { col: 'campeao_id', op: '=' }, parceiro: { col: 'parceiro_id', op: '=' }, ativo: { col: 'ativo', op: '=' } },
  sortable: { nome: 'nome', campeaoId: 'campeao_id', preco: 'preco', estoque: 'estoque', vendidos: 'vendidos', raridade: 'raridade' },
  defaultSort: 'campeao_id ASC, skin_num ASC',
});
