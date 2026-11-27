/** Administração > Log de ações (login, inclusão, alteração, exclusão). */
import { initErp } from '../../core/layout.js';
import { t } from '../../core/i18n.js';
import { createCrud, show } from '../../core/crud.js';
import { $, esc } from '../../core/ui.js';

const ACTIONS = ['LOGIN', 'LOGIN_FALHOU', 'REGISTRAR', 'INCLUIR', 'ALTERAR', 'EXCLUIR'];

if (await initErp(['admin'])) {
  const mount = () => createCrud({
    root: $('#crud-root'), endpoint: '/erp/logs', entity: 'erp.logs.entity', caption: 'erp.logs.title', readOnly: true, limit: 15,
    searchPlaceholder: 'erp.logs.searchPlaceholder',
    filters: [{ name: 'acao', label: 'fields.acao', options: () => ACTIONS.map((a) => ({ value: a, label: t(`logActions.${a}`) })) }],
    columns: [
      { key: 'criado_em', label: 'fields.data', render: (r) => show.dateTime(r.criado_em) },
      { key: 'acao', label: 'fields.acao', render: (r) => `<span class="badge ${r.acao === 'EXCLUIR' || r.acao === 'LOGIN_FALHOU' ? 'badge-danger' : ''}">${esc(t(`logActions.${r.acao}`))}</span>` },
      { key: 'entidade', label: 'fields.entidade', render: (r) => esc(r.entidade ? `${t(`entities.${r.entidade}`)}${r.entidade_id ? ` #${r.entidade_id}` : ''}` : '—') },
      { key: 'usuario_email', label: 'fields.usuario', render: (r) => esc(r.usuario_email || t('common.anonymous')) },
      { key: 'ip', label: 'fields.ip', render: (r) => esc(r.ip || '—') },
      { key: 'detalhes', label: 'fields.detalhes', render: (r) => `<span class="small muted">${esc(r.detalhes || '—')}</span>` },
    ],
  });
  mount();
  document.addEventListener('langchange', mount);
}
