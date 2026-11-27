/** Componente de paginação reutilizável */
import { t, fmt } from './i18n.js';
import { esc } from './ui.js';

export function renderPager(el, { page, totalPages, total, limit }, onChange) {
  if (!el) return;
  if (!total) { el.innerHTML = ''; return; }
  const from = (page - 1) * limit + 1;
  const to = Math.min(total, page * limit);
  const pages = [];
  for (let p = Math.max(1, page - 2); p <= Math.min(totalPages, page + 2); p++) pages.push(p);
  el.innerHTML = `<span class="muted">${esc(t('common.showing', { from: fmt.number(from), to: fmt.number(to), total: fmt.number(total) }))}</span>
    <div class="pages">
      <button type="button" class="btn btn-sm btn-ghost" data-p="${page - 1}" ${page <= 1 ? 'disabled' : ''} aria-label="${esc(t('common.previous'))}">‹</button>
      ${pages.map((p) => `<button type="button" class="btn btn-sm btn-ghost" data-p="${p}" ${p === page ? 'aria-current="page"' : ''}>${fmt.number(p)}</button>`).join('')}
      <button type="button" class="btn btn-sm btn-ghost" data-p="${page + 1}" ${page >= totalPages ? 'disabled' : ''} aria-label="${esc(t('common.next'))}">›</button>
    </div>`;
  el.onclick = (e) => { const b = e.target.closest('[data-p]'); if (b && !b.disabled) onChange(+b.dataset.p); };
}
