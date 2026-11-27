/** Financeiro — contas a pagar e a receber, com baixa (marcar como paga). */
import { initErp } from '../../core/layout.js';
import { t, fmt } from '../../core/i18n.js';
import { request, friendlyError } from '../../core/api.js';
import { createCrud, show } from '../../core/crud.js';
import { $, esc, confirmDialog, toast, setBusy } from '../../core/ui.js';

if (await initErp(['admin', 'financeiro'])) {
  const mount = () => createCrud({
    root: $('#crud-root'), endpoint: '/erp/financeiro', entity: 'erp.financeiro.entity', caption: 'erp.financeiro.title', readOnly: true,
    searchPlaceholder: 'erp.financeiro.searchPlaceholder',
    filters: [{ name: 'tipo', label: 'fields.tipo', options: () => ['PAGAR', 'RECEBER'].map((v) => ({ value: v, label: t(`accountTypes.${v}`) })) }],
    rowActions: [{
      label: 'erp.financeiro.settle', cls: 'btn-primary',
      show: (r) => r.status === 'ABERTA' || r.status === 'ATRASADA',
      onClick: async (r, { reload, button }) => {
        const ok = await confirmDialog({ title: t('erp.financeiro.settleTitle'), danger: false, confirmText: t('erp.financeiro.settle'),
          message: t(r.tipo === 'RECEBER' ? 'erp.financeiro.settleReceive' : 'erp.financeiro.settlePay', { desc: r.descricao, value: fmt.currency(r.valor) }) });
        if (!ok) return;
        setBusy(button, true);
        try {
          await request(`/erp/financeiro/${r.id}/pagar`, { method: 'PATCH' });
          toast(t('erp.financeiro.settled'), 'success');
          reload();
        } catch (err) {
          setBusy(button, false);
          toast(friendlyError(err), 'error');
        }
      },
    }],
    columns: [
      { key: 'tipo', label: 'fields.tipo', render: (r) => `<span class="badge ${r.tipo === 'RECEBER' ? 'badge-success' : 'badge-warning'}">${esc(t(`accountTypes.${r.tipo}`))}</span>` },
      { key: 'descricao', label: 'fields.descricao', render: (r) => esc(r.descricao) },
      { key: 'origem', label: 'fields.origem', render: (r) => esc(r.parceiro || r.jogador || '—') },
      { key: 'valor', label: 'fields.valor', render: (r) => show.money(r.valor) },
      { key: 'data_vencimento', label: 'fields.vencimento', render: (r) => show.date(r.data_vencimento) },
      { key: 'status', label: 'fields.status', render: (r) => show.status(r.status) },
    ],
  });
  mount();
  document.addEventListener('langchange', mount);
}
