/** Administração > Usuários e perfis de acesso (somente admin). */
import { initErp } from '../../core/layout.js';
import { t } from '../../core/i18n.js';
import { createCrud, show } from '../../core/crud.js';
import { $, esc } from '../../core/ui.js';

if (await initErp(['admin'])) {
  const mount = () => createCrud({
    root: $('#crud-root'), endpoint: '/erp/usuarios', entity: 'erp.usuarios.entity', caption: 'erp.usuarios.title', readOnly: true,
    columns: [
      { key: 'nome', label: 'fields.nome', render: (r) => `<strong>${esc(r.nome)}</strong><br><span class="muted small">${esc(r.email)}</span>` },
      { key: 'perfil', label: 'fields.perfil', render: (r) => `<span class="badge">${esc(t(`profiles.${r.perfil}`))}</span>` },
      { key: 'ativo', label: 'fields.ativo', render: (r) => show.bool(r.ativo) },
      { key: 'ultimo_login', label: 'fields.ultimoLogin', render: (r) => show.dateTime(r.ultimo_login) },
      { key: 'criado_em', label: 'fields.criadoEm', render: (r) => show.dateTime(r.criado_em) },
    ],
  });
  mount();
  document.addEventListener('langchange', mount);
}
