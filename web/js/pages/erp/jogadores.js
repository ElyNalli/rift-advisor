/** Cadastro completo de Jogadores (Clientes) — consome /api/jogadores. */
import { initErp } from '../../core/layout.js';
import { t } from '../../core/i18n.js';
import { createCrud, show } from '../../core/crud.js';
import { $, esc, ROLES, ELOS } from '../../core/ui.js';
import { UFS } from '../../core/regions.js';

if (await initErp(['admin', 'editor'])) {
  const opts = (list, ns) => () => list.map((v) => ({ value: v, label: t(`${ns}.${v}`) }));
  const mount = () => createCrud({
    root: $('#crud-root'),
    newButton: $('#btn-new'),
    endpoint: '/jogadores',
    entity: 'erp.jogadores.entity',
    caption: 'erp.jogadores.title',
    searchPlaceholder: 'erp.jogadores.searchPlaceholder',
    defaultSort: 'nome',
    filters: [
      { name: 'elo', label: 'fields.elo', options: opts(ELOS, 'elos') },
      { name: 'rota', label: 'fields.rotaPrincipal', options: opts(ROLES, 'roles') },
      { name: 'uf', label: 'fields.uf', options: () => UFS.map((u) => ({ value: u, label: u })) },
    ],
    columns: [
      { key: 'nome', label: 'fields.nome', sort: 'nome', render: (r) => `<strong>${esc(r.nome)}</strong><br><span class="muted small">${esc(r.email)}</span>` },
      { key: 'elo', label: 'fields.elo', sort: 'elo', render: (r) => show.enumOf('elos')(r.elo) },
      { key: 'rotaPrincipal', label: 'fields.rotaPrincipal', render: (r) => show.enumOf('roles')(r.rotaPrincipal) },
      { key: 'nivelConta', label: 'fields.nivelConta', sort: 'nivelConta', render: (r) => show.number(r.nivelConta) },
      { key: 'dataNascimento', label: 'fields.dataNascimento', sort: 'dataNascimento', render: (r) => show.date(r.dataNascimento) },
      { key: 'cidade', label: 'fields.cidade', render: (r) => esc(r.cidade ? `${r.cidade}/${r.uf || ''}` : '—') },
      { key: 'ativo', label: 'fields.ativo', render: (r) => show.bool(r.ativo) },
    ],
    detail: [
      { key: 'nome', label: 'fields.nome' }, { key: 'email', label: 'fields.email' },
      { key: 'cpf', label: 'fields.cpf', render: (r) => show.masked('cpf')(r.cpf) },
      { key: 'dataNascimento', label: 'fields.dataNascimento', render: (r) => show.date(r.dataNascimento) },
      { key: 'nivelConta', label: 'fields.nivelConta', render: (r) => show.number(r.nivelConta) },
      { key: 'elo', label: 'fields.elo', render: (r) => show.enumOf('elos')(r.elo) },
      { key: 'rotaPrincipal', label: 'fields.rotaPrincipal', render: (r) => show.enumOf('roles')(r.rotaPrincipal) },
      { key: 'cep', label: 'fields.cep', render: (r) => show.masked('cep')(r.cep) },
      { key: 'cidade', label: 'fields.cidade', render: (r) => esc(r.cidade ? `${r.cidade}/${r.uf || ''}` : '—') },
      { key: 'ativo', label: 'fields.ativo', render: (r) => show.bool(r.ativo) },
      { key: 'criadoEm', label: 'fields.criadoEm', render: (r) => show.dateTime(r.criadoEm) },
      { key: 'atualizadoEm', label: 'fields.atualizadoEm', render: (r) => show.dateTime(r.atualizadoEm) },
    ],
    form: {
      fields: [
        { name: 'nome', label: 'fields.nome', required: true, full: true, maxLength: 120, rules: { minLength: 3 } },
        { name: 'email', label: 'fields.email', type: 'email', required: true, rules: { type: 'email' } },
        { name: 'cpf', label: 'fields.cpf', mask: 'cpf', inputmode: 'numeric', rules: { type: 'cpf' }, hint: 'erp.jogadores.cpfHint' },
        { name: 'dataNascimento', label: 'fields.dataNascimento', type: 'date', required: true, max: new Date().toISOString().slice(0, 10), rules: { type: 'date', past: true } },
        { name: 'nivelConta', label: 'fields.nivelConta', type: 'number', required: true, min: 1, max: 3000, default: 1, rules: { type: 'int', min: 1, max: 3000 } },
        { name: 'elo', label: 'fields.elo', type: 'select', required: true, options: opts(ELOS, 'elos') },
        { name: 'rotaPrincipal', label: 'fields.rotaPrincipal', type: 'select', required: true, options: opts(ROLES, 'roles') },
        { name: 'cep', label: 'fields.cep', mask: 'cep', inputmode: 'numeric', rules: { type: 'cep' }, hint: 'common.cepHint' },
        { name: 'cidade', label: 'fields.cidade', maxLength: 80 },
        { name: 'uf', label: 'fields.uf', type: 'select', options: () => UFS.map((u) => ({ value: u, label: u })) },
        { name: 'ativo', label: 'fields.ativo', type: 'checkbox', full: true },
      ],
    },
  });
  mount();
  document.addEventListener('langchange', () => { const b = $('#btn-new'); b.replaceWith(b.cloneNode(true)); mount(); });
}
