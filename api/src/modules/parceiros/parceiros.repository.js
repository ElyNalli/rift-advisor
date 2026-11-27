const BaseRepository = require('../../core/baseRepository');

/** Model/DAO de parceiros (entidade "Fornecedor" do ERP). */
module.exports = new BaseRepository({
  table: 'parceiros',
  fields: {
    razaoSocial: 'razao_social', nomeFantasia: 'nome_fantasia', cnpj: 'cnpj', tipo: 'tipo', email: 'email', telefone: 'telefone',
    dataInicio: 'data_inicio', comissaoPercentual: 'comissao_percentual', cep: 'cep', cidade: 'cidade', uf: 'uf', ativo: 'ativo',
    criadoEm: 'criado_em', atualizadoEm: 'atualizado_em',
  },
  bool: ['ativo'],
  searchFields: ['razao_social', 'nome_fantasia', 'cnpj', 'email', 'cidade'],
  filters: { tipo: { col: 'tipo', op: '=' }, uf: { col: 'uf', op: '=' }, ativo: { col: 'ativo', op: '=' } },
  sortable: { razaoSocial: 'razao_social', tipo: 'tipo', dataInicio: 'data_inicio', comissaoPercentual: 'comissao_percentual' },
  defaultSort: 'razao_social ASC',
});
