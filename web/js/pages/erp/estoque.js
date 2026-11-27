/** Estoque — saldo das skins (sim, skins digitais com estoque: faz parte da piada) + reposição/ajuste. */
import { initErp } from '../../core/layout.js';
import { t, fmt } from '../../core/i18n.js';
import { api, friendlyError } from '../../core/api.js';
import { createCrud, show } from '../../core/crud.js';
import { $, esc, loadingHtml, errorHtml } from '../../core/ui.js';

if (await initErp(['admin', 'financeiro'])) {
  let produtos = [];
  async function balance() {
    $('#balance').innerHTML = loadingHtml();
    try {
      const { data } = await api.get('/erp/estoque');
      $('#balance').innerHTML = `<p class="muted small">${esc(t('erp.estoque.balanceHint'))}</p><div class="kpis">${data.map((p) => `<div class="kpi">
        <div class="label">${esc(p.nome)}</div>
        <div class="value" style="color:${p.saldo <= 3 ? '#ff8a9b' : ''}">${fmt.number(p.saldo)}</div>
        <div class="small muted">${esc(t('erp.estoque.sold', { n: fmt.number(p.vendidos) }))} · ${esc(t('erp.estoque.lastMove', { date: fmt.date(p.ultimoMovimento) }))}</div></div>`).join('')}</div>`;
    } catch (err) {
      $('#balance').innerHTML = errorHtml(friendlyError(err));
      $('#balance [data-retry]')?.addEventListener('click', balance);
    }
  }
  async function mount() {
    balance();
    produtos = await api.get('/produtos?limit=100&sort=nome').then((r) => r.data).catch(() => []);
    const b = $('#btn-new'); b.replaceWith(b.cloneNode(true));
    createCrud({
      root: $('#crud-root'), newButton: $('#btn-new'), endpoint: '/erp/estoque/movimentos', entity: 'erp.estoque.entity',
      caption: 'erp.estoque.movements', readOnly: true, onSaved: balance,
      columns: [
        { key: 'data_movimento', label: 'fields.data', render: (r) => show.date(r.data_movimento) },
        { key: 'produto', label: 'fields.skin', render: (r) => esc(r.produto) },
        { key: 'tipo', label: 'fields.tipo', render: (r) => `<span class="badge ${r.tipo === 'SAIDA' ? 'badge-warning' : r.tipo === 'ENTRADA' ? 'badge-success' : ''}">${esc(t(`movementTypes.${r.tipo}`))}</span>` },
        { key: 'quantidade', label: 'fields.quantidade', render: (r) => show.number(r.tipo === 'SAIDA' ? -r.quantidade : r.quantidade) },
        { key: 'motivo', label: 'fields.motivo', render: (r) => esc(r.motivo || '—') },
      ],
      form: {
        fields: [
          { name: 'produtoId', label: 'fields.skin', type: 'select', required: true, full: true,
            options: () => produtos.map((p) => ({ value: p.id, label: `${p.nome} — ${t('erp.estoque.current', { n: p.estoque })}` })) },
          { name: 'tipo', label: 'fields.tipo', type: 'select', required: true, options: () => ['ENTRADA', 'AJUSTE'].map((v) => ({ value: v, label: t(`movementTypes.${v}`) })) },
          { name: 'quantidade', label: 'fields.quantidade', type: 'number', required: true, rules: { type: 'int' }, hint: 'erp.estoque.qtyHint' },
          { name: 'motivo', label: 'fields.motivo', required: true, full: true, maxLength: 200, rules: { minLength: 3 } },
        ],
      },
    });
  }
  mount();
  document.addEventListener('langchange', mount);
}
