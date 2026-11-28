/**
 * Motor de CRUD do ERP: listagem com pesquisa, filtros, ordenação e paginação;
 * detalhe; formulário de inclusão/alteração com validação; exclusão com confirmação.
 * Todas as operações via fetch assíncrono — a tela é atualizada sem recarregar.
 */
import { t, fmt } from './i18n.js';
import { api, qs, friendlyError } from './api.js';
import { $, esc, debounce, loadingHtml, errorHtml, emptyHtml, modal, confirmDialog, toast, setBusy } from './ui.js';
import { validateValues, showErrors, apiErrorsToMap, bindMasks, masks, lookupCep } from './validators.js';
import { renderPager } from './pager.js';

export function createCrud(cfg) {
  const root = cfg.root;
  const state = { q: '', page: 1, sort: cfg.defaultSort || '', filters: {}, rows: [] };

  root.innerHTML = `
    <form class="toolbar" role="search">
      <div class="field"><label for="crud-q">${esc(t('common.search'))}</label>
        <input id="crud-q" type="search" placeholder="${esc(t(cfg.searchPlaceholder || 'common.searchPlaceholder'))}"></div>
      ${(cfg.filters || []).map((f) => `<div class="field"><label for="f-${f.name}">${esc(t(f.label))}</label>
        <select id="f-${f.name}" data-filter="${f.name}"><option value="">${esc(t('common.all'))}</option>
        ${f.options().map((o) => `<option value="${esc(o.value)}">${esc(o.label)}</option>`).join('')}</select></div>`).join('')}
    </form>
    <div class="table-wrap" id="crud-table"></div>
    <nav class="pagination" id="crud-pager" aria-label="${esc(t('common.pagination'))}"></nav>`;

  const tableBox = $('#crud-table', root);

  async function load() {
    tableBox.innerHTML = loadingHtml();
    try {
      const res = await api.get(`${cfg.endpoint}${qs({ q: state.q, page: state.page, limit: cfg.limit || 10, sort: state.sort, ...state.filters })}`);
      state.rows = res.data;
      if (!res.data.length && state.page > 1) { state.page -= 1; return load(); }
      renderTable();
      renderPager($('#crud-pager', root), res.pagination, (p) => { state.page = p; load(); });
    } catch (err) {
      tableBox.innerHTML = errorHtml(friendlyError(err));
      tableBox.querySelector('[data-retry]')?.addEventListener('click', load);
      $('#crud-pager', root).innerHTML = '';
    }
  }

  function sortIndicator(col) {
    if (!col.sort) return '';
    if (state.sort === col.sort) return ' ▲';
    if (state.sort === `-${col.sort}`) return ' ▼';
    return '';
  }

  function renderTable() {
    if (!state.rows.length) { tableBox.innerHTML = emptyHtml(t('common.noResults')); return; }
    const actions = !cfg.readOnly || cfg.detail || cfg.rowActions;
    tableBox.innerHTML = `<table class="data">
      <caption class="sr-only">${esc(t(cfg.caption || 'common.results'))}</caption>
      <thead><tr>${cfg.columns.map((c) => `<th scope="col">${c.sort
        ? `<button type="button" class="th-sort" data-sort="${c.sort}">${esc(t(c.label))}${sortIndicator(c)}</button>`
        : esc(t(c.label))}</th>`).join('')}${actions ? `<th scope="col"><span class="sr-only">${esc(t('common.actions'))}</span></th>` : ''}</tr></thead>
      <tbody>${state.rows.map((row) => `<tr>${cfg.columns.map((c) => `<td data-label="${esc(t(c.label))}"><span class="cell">${c.render ? c.render(row) : esc(row[c.key] ?? '—')}</span></td>`).join('')}
        ${actions ? `<td class="actions"><div class="btn-group" style="justify-content:flex-end">
          ${(cfg.rowActions || []).map((a, i) => (!a.show(row) ? '' : `<button type="button" class="btn btn-sm ${a.cls || ''}" data-action="${i}" data-id="${row.id}">${esc(t(a.label))}</button>`)).join('')}
          ${!cfg.readOnly || cfg.detail ? `<button type="button" class="btn btn-sm btn-ghost" data-view="${row.id}">${esc(t('common.view'))}</button>` : ''}
          ${cfg.readOnly ? '' : `<button type="button" class="btn btn-sm" data-edit="${row.id}">${esc(t('common.edit'))}</button>
          <button type="button" class="btn btn-sm btn-danger" data-del="${row.id}">${esc(t('common.delete'))}</button>`}
        </div></td>` : ''}</tr>`).join('')}</tbody></table>`;
  }

  /* ---------------- detalhe ---------------- */
  async function view(id) {
    const m = modal({ title: t(cfg.entity) , body: loadingHtml() });
    try {
      const row = cfg.readOnly ? state.rows.find((r) => r.id === id) : await api.get(`${cfg.endpoint}/${id}`);
      const items = (cfg.detail || cfg.columns).map((d) => `<div class="field"><span class="small gold">${esc(t(d.label))}</span><span>${d.render ? d.render(row) : esc(row[d.key] ?? '—')}</span></div>`).join('');
      m.body.innerHTML = `<div class="form-grid">${items}</div>
        <div class="form-actions"><button type="button" class="btn btn-ghost" data-close>${esc(t('common.close'))}</button>
        ${cfg.readOnly ? '' : `<button type="button" class="btn" data-edit-detail>${esc(t('common.edit'))}</button>`}</div>`;
      m.body.querySelector('[data-close]').addEventListener('click', m.close);
      m.body.querySelector('[data-edit-detail]')?.addEventListener('click', () => { m.close(); openForm(row); });
    } catch (err) {
      m.body.innerHTML = errorHtml(friendlyError(err), false);
    }
  }

  /* ---------------- formulário (inclusão / alteração) ---------------- */
  function fieldHtml(f, value) {
    const id = `ff-${f.name}`;
    const req = f.required ? 'req' : '';
    const v = value ?? f.default ?? '';
    const common = `id="${id}" name="${f.name}" ${f.mask ? `data-mask="${f.mask}"` : ''} ${f.maxLength ? `maxlength="${f.maxLength}"` : ''}`;
    let input;
    if (f.type === 'select') {
      input = `<select ${common}><option value="">${esc(t('common.select'))}</option>${f.options().map((o) => `<option value="${esc(o.value)}" ${String(o.value) === String(v) ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>`;
    } else if (f.type === 'textarea') {
      input = `<textarea ${common}>${esc(v)}</textarea>`;
    } else if (f.type === 'checkbox') {
      return `<div class="field ${f.full ? 'full' : ''}" data-field="${f.name}"><label class="check"><input type="checkbox" id="${id}" name="${f.name}" value="1" ${v === true || v === 1 || v === '' ? 'checked' : ''}><span>${esc(t(f.label))}</span></label><span class="error"></span></div>`;
    } else {
      const shown = f.mask && v ? masks[f.mask](v) : v;
      input = `<input ${common} type="${f.type || 'text'}" value="${esc(shown)}" ${f.min !== undefined ? `min="${f.min}"` : ''} ${f.max !== undefined ? `max="${f.max}"` : ''} ${f.step ? `step="${f.step}"` : ''} ${f.inputmode ? `inputmode="${f.inputmode}"` : ''}>`;
    }
    return `<div class="field ${f.full ? 'full' : ''}"><label for="${id}" class="${req}">${esc(t(f.label))}</label>${input}
      ${f.hint ? `<span class="hint">${esc(t(f.hint))}</span>` : ''}<span class="error" aria-live="polite"></span></div>`;
  }

  function openForm(row = null) {
    if (cfg.customForm) return cfg.customForm(row, { reload: () => { if (!row) state.page = 1; load(); } });
    const form = document.createElement('form');
    form.noValidate = true;
    const values = row ? (cfg.form.fromRow ? cfg.form.fromRow(row) : row) : {};
    form.innerHTML = `<div class="form-alert"></div><div class="form-grid">${cfg.form.fields.map((f) => fieldHtml(f, values[f.name])).join('')}</div>
      <p class="small muted mt-1">${esc(t('common.requiredNote'))}</p>
      <div class="form-actions"><button type="button" class="btn btn-ghost" data-close>${esc(t('common.cancel'))}</button>
      <button type="submit" class="btn btn-primary">${esc(t(row ? 'common.saveChanges' : 'common.create'))}</button></div>`;
    const m = modal({ title: t(row ? 'common.editTitle' : 'common.newTitle', { entity: t(cfg.entity) }), body: form });
    form.querySelector('[data-close]').addEventListener('click', m.close);
    bindMasks(form);
    cfg.form.onReady?.(form, row);

    // ViaCEP (API pública externa): preenche cidade e UF automaticamente
    const cep = form.querySelector('[name="cep"]');
    cep?.addEventListener('blur', async () => {
      const wrap = cep.closest('.field');
      try {
        const data = await lookupCep(cep.value);
        if (!data) return;
        const cidade = form.querySelector('[name="cidade"]'); if (cidade) cidade.value = data.localidade;
        const uf = form.querySelector('[name="uf"]'); if (uf) uf.value = data.uf;
        wrap.querySelector('.hint')?.remove();
        wrap.insertAdjacentHTML('beforeend', `<span class="hint">✔ ${esc(t('common.cepFound'))}</span>`);
      } catch { /* ViaCEP indisponível: usuário preenche manualmente */ }
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const raw = Object.fromEntries(new FormData(form));
      cfg.form.fields.filter((f) => f.type === 'checkbox').forEach((f) => { raw[f.name] = raw[f.name] === '1'; });
      const rules = Object.fromEntries(cfg.form.fields.map((f) => [f.name, { required: f.required, ...(f.rules || {}) }]));
      if (!showErrors(form, validateValues(raw, rules))) return;
      const payload = cfg.form.toPayload ? cfg.form.toPayload(raw) : raw;
      const btn = form.querySelector('[type=submit]');
      setBusy(btn, true);
      form.querySelector('.form-alert').innerHTML = '';
      try {
        if (row) await api.put(`${cfg.endpoint}/${row.id}`, payload);
        else await api.post(cfg.endpoint, payload);
        m.close();
        toast(t(row ? 'common.updatedOk' : 'common.createdOk', { entity: t(cfg.entity) }), 'success');
        if (!row) { state.page = 1; }
        load();
        cfg.onSaved?.();
      } catch (err) {
        setBusy(btn, false);
        if (err.details?.length) showErrors(form, apiErrorsToMap(err));
        form.querySelector('.form-alert').innerHTML = `<p class="alert alert-error" role="alert">${esc(friendlyError(err))}</p>`;
      }
    });
  }

  async function remove(id) {
    const row = state.rows.find((r) => r.id === id);
    const name = cfg.displayName ? cfg.displayName(row) : row.nome || `#${id}`;
    const ok = await confirmDialog({ title: t('common.deleteTitle'), message: t('common.confirmDelete', { entity: t(cfg.entity).toLowerCase(), name }), confirmText: t('common.delete') });
    if (!ok) return;
    try {
      await api.del(`${cfg.endpoint}/${id}`);
      toast(t('common.deletedOk', { entity: t(cfg.entity) }), 'success');
      load();
    } catch (err) {
      toast(friendlyError(err), 'error');
    }
  }

  /* ---------------- eventos ---------------- */
  $('form.toolbar', root).addEventListener('submit', (e) => e.preventDefault());
  $('#crud-q', root).addEventListener('input', debounce((e) => { state.q = e.target.value.trim(); state.page = 1; load(); }, 300));
  root.querySelectorAll('[data-filter]').forEach((sel) => sel.addEventListener('change', () => {
    state.filters[sel.dataset.filter] = sel.value; state.page = 1; load();
  }));
  tableBox.addEventListener('click', (e) => {
    const s = e.target.closest('[data-sort]');
    if (s) { state.sort = state.sort === s.dataset.sort ? `-${s.dataset.sort}` : s.dataset.sort; load(); return; }
    const v = e.target.closest('[data-view]'); if (v) view(+v.dataset.view);
    const ed = e.target.closest('[data-edit]'); if (ed) openForm(state.rows.find((r) => r.id === +ed.dataset.edit));
    const d = e.target.closest('[data-del]'); if (d) remove(+d.dataset.del);
    const a = e.target.closest('[data-action][data-id]');
    if (a) cfg.rowActions[+a.dataset.action].onClick(state.rows.find((r) => r.id === +a.dataset.id), { reload: load, button: a });
  });
  cfg.newButton?.addEventListener('click', () => openForm());

  load();
  return { reload: load, openForm };
}

/* ---------------- helpers de exibição ---------------- */
export const show = {
  date: (v) => esc(fmt.date(v)),
  dateTime: (v) => esc(fmt.dateTime(v)),
  money: (v) => esc(fmt.currency(v)),
  number: (v) => esc(fmt.number(v)),
  percent: (v) => esc(fmt.percent(v)),
  bool: (v) => `<span class="badge ${v ? 'badge-success' : 'badge-danger'}">${esc(t(v ? 'common.yes' : 'common.no'))}</span>`,
  status: (v) => {
    const cls = { PAGA: 'badge-success', ABERTA: 'badge-warning', ATRASADA: 'badge-danger', CANCELADA: 'badge-danger' }[v] || '';
    return `<span class="badge ${cls}">${esc(t(`status.${v}`))}</span>`;
  },
  masked: (mask) => (v) => esc(v ? masks[mask](v) : '—'),
  enumOf: (ns) => (v) => esc(v ? t(`${ns}.${v}`) : '—'),
};
