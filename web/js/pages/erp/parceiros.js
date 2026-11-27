/** Cadastro completo de Parceiros (Fornecedores) — consome /api/parceiros. */
import { initErp } from '../../core/layout.js';
import { t } from '../../core/i18n.js';
import { createCrud, show } from '../../core/crud.js';
import { $, esc } from '../../core/ui.js';
import { UFS } from '../../core/regions.js';

const TIPOS = ['COACH', 'PATROCINADOR', 'STREAMER', 'LOJA'];

if (await initErp(['admin', 'financeiro'])) {
  const tipoOpts = () => TIPOS.map((v) => ({ value: v, label: t(`partnerTypes.${v}`) }));
  const mount = () => createCrud({
    root: $('#crud-root'),
    newButton: $('#btn-new'),
    endpoint: '/parceiros',
    entity: 'erp.parceiros.entity',
    caption: 'erp.parceiros.title',
    searchPlaceholder: 'erp.parceiros.searchPlaceholder',
    defaultSort: 'razaoSocial',
    displayName: (r) => r.nomeFantasia || r.razaoSocial,
    filters: [
      { name: 'tipo', label: 'fields.tipo', options: tipoOpts },
      { name: 'uf', label: 'fields.uf', options: () => UFS.map((u) => ({ value: u, label: u })) },
    ],
    columns: [
      { key: 'razaoSocial', label: 'fields.razaoSocial', sort: 'razaoSocial', render: (r) => `<strong>${esc(r.nomeFantasia || r.razaoSocial)}</strong><br><span class="muted small">${esc(r.razaoSocial)}</span>` },
      { key: 'cnpj', label: 'fields.cnpj', render: (r) => show.masked('cnpj')(r.cnpj) },
      { key: 'tipo', label: 'fields.tipo', sort: 'tipo', render: (r) => show.enumOf('partnerTypes')(r.tipo) },
      { key: 'comissaoPercentual', label: 'fields.comissaoPercentual', sort: 'comissaoPercentual', render: (r) => show.percent(r.comissaoPercentual) },
      { key: 'dataInicio', label: 'fields.dataInicio', sort: 'dataInicio', render: (r) => show.date(r.dataInicio) },
      { key: 'ativo', label: 'fields.ativo', render: (r) => show.bool(r.ativo) },
    ],
    detail: [
      { key: 'razaoSocial', label: 'fields.razaoSocial' }, { key: 'nomeFantasia', label: 'fields.nomeFantasia' },
      { key: 'cnpj', label: 'fields.cnpj', render: (r) => show.masked('cnpj')(r.cnpj) },
      { key: 'tipo', label: 'fields.tipo', render: (r) => show.enumOf('partnerTypes')(r.tipo) },
      { key: 'email', label: 'fields.email' }, { key: 'telefone', label: 'fields.telefone', render: (r) => show.masked('phone')(r.telefone) },
      { key: 'dataInicio', label: 'fields.dataInicio', render: (r) => show.date(r.dataInicio) },
      { key: 'comissaoPercentual', label: 'fields.comissaoPercentual', render: (r) => show.percent(r.comissaoPercentual) },
      { key: 'cep', label: 'fields.cep', render: (r) => show.masked('cep')(r.cep) },
      { key: 'cidade', label: 'fields.cidade', render: (r) => esc(r.cidade ? `${r.cidade}/${r.uf || ''}` : '—') },
      { key: 'ativo', label: 'fields.ativo', render: (r) => show.bool(r.ativo) },
    ],
    form: {
      fields: [
        { name: 'razaoSocial', label: 'fields.razaoSocial', required: true, full: true, maxLength: 150, rules: { minLength: 3 } },
        { name: 'nomeFantasia', label: 'fields.nomeFantasia', maxLength: 120 },
        { name: 'cnpj', label: 'fields.cnpj', required: true, mask: 'cnpj', inputmode: 'numeric', rules: { type: 'cnpj' } },
        { name: 'tipo', label: 'fields.tipo', type: 'select', required: true, options: tipoOpts },
        { name: 'email', label: 'fields.email', type: 'email', required: true, rules: { type: 'email' } },
        { name: 'telefone', label: 'fields.telefone', mask: 'phone', inputmode: 'tel', rules: { type: 'phone' } },
        { name: 'dataInicio', label: 'fields.dataInicio', type: 'date', required: true, rules: { type: 'date' } },
        { name: 'comissaoPercentual', label: 'fields.comissaoPercentual', type: 'number', step: '0.01', min: 0, max: 100, required: true, default: 0, rules: { type: 'number', min: 0, max: 100 } },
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
