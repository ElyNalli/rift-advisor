/** Módulo Vendas/Pedidos — tela inicial (listagem). */
import { initErp } from '../../core/layout.js';
import { t } from '../../core/i18n.js';
import { createCrud, show } from '../../core/crud.js';
import { $, esc } from '../../core/ui.js';

if (await initErp(['admin', 'financeiro'])) {
  const mount = () => createCrud({
    root: $('#crud-root'), endpoint: '/erp/vendas', entity: 'erp.vendas.entity', caption: 'erp.vendas.title', readOnly: true,
    searchPlaceholder: 'erp.vendas.searchPlaceholder',
    columns: [
      { key: 'id', label: 'fields.numero', render: (r) => `#${r.id}` },
      { key: 'data_venda', label: 'fields.data', render: (r) => show.date(r.data_venda) },
      { key: 'jogador', label: 'fields.cliente', render: (r) => esc(r.jogador) },
      { key: 'itens', label: 'fields.itens', render: (r) => esc(r.itens || '—') },
      { key: 'canal', label: 'fields.canal', render: (r) => `<span class="badge">${esc(t(`channels.${r.canal}`))}</span>` },
      { key: 'forma_pagamento', label: 'fields.pagamento', render: (r) => esc(t(`shop.method.${r.forma_pagamento}`)) },
      { key: 'valor_total', label: 'fields.valor', render: (r) => show.money(r.valor_total) },
      { key: 'status', label: 'fields.status', render: (r) => show.status(r.status) },
    ],
  });
  mount();
  document.addEventListener('langchange', mount);
}
