const BaseRepository = require('../../core/baseRepository');

/** Model/DAO de jogadores (entidade "Cliente" do ERP). */
module.exports = new BaseRepository({
  table: 'jogadores',
  fields: {
    nome: 'nome', email: 'email', cpf: 'cpf', dataNascimento: 'data_nascimento', nivelConta: 'nivel_conta',
    elo: 'elo', rotaPrincipal: 'rota_principal', cep: 'cep', cidade: 'cidade', uf: 'uf', ativo: 'ativo',
    criadoEm: 'criado_em', atualizadoEm: 'atualizado_em',
  },
  bool: ['ativo'],
  searchFields: ['nome', 'email', 'cpf', 'cidade'],
  filters: { elo: { col: 'elo', op: '=' }, rota: { col: 'rota_principal', op: '=' }, uf: { col: 'uf', op: '=' }, ativo: { col: 'ativo', op: '=' } },
  sortable: { nome: 'nome', elo: 'elo', nivelConta: 'nivel_conta', dataNascimento: 'data_nascimento', criadoEm: 'criado_em' },
  defaultSort: 'nome ASC',
});
