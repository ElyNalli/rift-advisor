/**
 * Conteúdo editorial: builds curadas (editor visual de runas/itens) e dicas
 * (como jogar, como jogar contra, confronto específico) em 3 idiomas.
 */
import { initErp } from '../../core/layout.js';
import { t, getLang } from '../../core/i18n.js';
import { api, friendlyError } from '../../core/api.js';
import { createCrud, show } from '../../core/crud.js';
import { getChampions, attachAutocomplete } from '../../core/champions.js';
import { $, $$, esc, imgHtml, modal, toast, setBusy, loadingHtml, errorHtml, ROLES } from '../../core/ui.js';
import { validateValues, showErrors, apiErrorsToMap } from '../../core/validators.js';

const PROFILES = ['MARKSMAN', 'FIGHTER', 'ASSASSIN', 'MAGE', 'APFIGHTER', 'TANK', 'ENCHANTER', 'SUPPORTTANK'];
const TIP_TYPES = ['JOGAR', 'CONTRA', 'MATCHUP'];

if (await initErp(['admin', 'editor'])) {
  let tab = 'builds';
  let champions = [];
  let catalog = null;
  const champ = (id) => champions.find((c) => c.id === id) || { id, name: id || '—' };
  const champCell = (id) => { const c = champ(id); return `<span style="display:inline-flex;align-items:center;gap:.5rem">${imgHtml(c.image?.square, c.name)}<strong>${esc(c.name)}</strong></span>`; };
  const champOpts = () => champions.map((c) => ({ value: c.id, label: c.name }));
  const textOf = (r) => (getLang() === 'en-US' ? r.textoEn : getLang() === 'es-ES' ? (r.textoEs || r.textoEn) : r.textoPt);

  async function prepare() {
    $('#crud-root').innerHTML = loadingHtml();
    try {
      [champions, catalog] = await Promise.all([getChampions(), api.get('/lol/catalogo')]);
      return true;
    } catch (err) {
      $('#crud-root').innerHTML = errorHtml(friendlyError(err));
      $('#crud-root [data-retry]')?.addEventListener('click', start);
      return false;
    }
  }

  /* ======================= DICAS ======================= */
  function mountDicas() {
    createCrud({
      root: $('#crud-root'), newButton: $('#btn-new'), endpoint: '/conteudo/dicas', entity: 'erp.conteudo.tipEntity',
      caption: 'erp.conteudo.tabTips', searchPlaceholder: 'erp.conteudo.searchTips',
      displayName: (r) => `${champ(r.campeaoId).name} (${t(`tipTypes.${r.tipo}`)})`,
      filters: [
        { name: 'tipo', label: 'fields.tipo', options: () => TIP_TYPES.map((v) => ({ value: v, label: t(`tipTypes.${v}`) })) },
        { name: 'campeao', label: 'fields.campeaoId', options: champOpts },
      ],
      columns: [
        { key: 'campeaoId', label: 'fields.campeaoId', sort: 'campeaoId', render: (r) => champCell(r.campeaoId) },
        { key: 'tipo', label: 'fields.tipo', sort: 'tipo', render: (r) => `<span class="badge">${esc(t(`tipTypes.${r.tipo}`))}</span>` },
        { key: 'inimigoId', label: 'fields.inimigoId', render: (r) => (r.inimigoId ? esc(champ(r.inimigoId).name) : '—') },
        { key: 'texto', label: 'fields.texto', render: (r) => `<span class="small">${esc(textOf(r))}</span>` },
        { key: 'ativo', label: 'fields.ativo', render: (r) => show.bool(r.ativo) },
      ],
      detail: [
        { key: 'campeaoId', label: 'fields.campeaoId', render: (r) => esc(champ(r.campeaoId).name) },
        { key: 'tipo', label: 'fields.tipo', render: (r) => esc(t(`tipTypes.${r.tipo}`)) },
        { key: 'inimigoId', label: 'fields.inimigoId', render: (r) => esc(r.inimigoId ? champ(r.inimigoId).name : '—') },
        { key: 'textoPt', label: 'fields.textoPt' }, { key: 'textoEn', label: 'fields.textoEn' }, { key: 'textoEs', label: 'fields.textoEs' },
        { key: 'ativo', label: 'fields.ativo', render: (r) => show.bool(r.ativo) },
      ],
      form: {
        fields: [
          { name: 'campeaoId', label: 'fields.campeaoId', type: 'select', required: true, options: champOpts },
          { name: 'tipo', label: 'fields.tipo', type: 'select', required: true, options: () => TIP_TYPES.map((v) => ({ value: v, label: t(`tipTypes.${v}`) })) },
          { name: 'inimigoId', label: 'fields.inimigoId', type: 'select', full: true, options: champOpts, hint: 'erp.conteudo.enemyHint' },
          { name: 'textoPt', label: 'fields.textoPt', type: 'textarea', required: true, full: true, maxLength: 500, rules: { minLength: 10 } },
          { name: 'textoEn', label: 'fields.textoEn', type: 'textarea', required: true, full: true, maxLength: 500, rules: { minLength: 10 } },
          { name: 'textoEs', label: 'fields.textoEs', type: 'textarea', full: true, maxLength: 500 },
          { name: 'ativo', label: 'fields.ativo', type: 'checkbox', full: true },
        ],
      },
    });
  }

  /* ======================= BUILDS ======================= */
  const runeName = (id) => {
    for (const p of catalog.runes) { if (p.id === id) return p.name; for (const s of p.slots) for (const r of s) if (r.id === id) return r.name; }
    return `#${id}`;
  };
  const itemOf = (id) => catalog.items.find((i) => i.id === id) || { id, name: `#${id}` };
  const itemIcons = (ids) => `<span class="mini-portraits">${ids.map((id) => { const i = itemOf(id); return `<img src="${esc(i.image || '')}" alt="${esc(i.name)}" title="${esc(i.name)}" data-fallback="${esc(i.name.slice(0, 2))}" style="border-radius:0;border-color:var(--gold-dark)">`; }).join('')}</span>`;

  function mountBuilds() {
    createCrud({
      root: $('#crud-root'), newButton: $('#btn-new'), endpoint: '/conteudo/builds', entity: 'erp.conteudo.buildEntity',
      caption: 'erp.conteudo.tabBuilds', searchPlaceholder: 'erp.conteudo.searchBuilds',
      displayName: (r) => `${champ(r.campeaoId).name} — ${t(`roles.${r.rota}`)}`,
      filters: [{ name: 'rota', label: 'fields.rota', options: () => ROLES.map((r) => ({ value: r, label: t(`roles.${r}`) })) }],
      columns: [
        { key: 'campeaoId', label: 'fields.campeaoId', sort: 'campeaoId', render: (r) => champCell(r.campeaoId) },
        { key: 'rota', label: 'fields.rota', sort: 'rota', render: (r) => esc(t(`roles.${r.rota}`)) },
        { key: 'perfil', label: 'fields.perfil', render: (r) => esc(t(`buildProfiles.${r.perfil.toUpperCase()}`)) },
        { key: 'keystone', label: 'fields.keystone', render: (r) => esc(runeName(r.runas.keystone)) },
        { key: 'itens', label: 'fields.itens', render: (r) => itemIcons(r.itens.core) },
        { key: 'atualizadoEm', label: 'fields.atualizadoEm', sort: 'atualizadoEm', render: (r) => show.dateTime(r.atualizadoEm) },
      ],
      detail: [
        { key: 'campeaoId', label: 'fields.campeaoId', render: (r) => esc(champ(r.campeaoId).name) },
        { key: 'rota', label: 'fields.rota', render: (r) => esc(t(`roles.${r.rota}`)) },
        { key: 'feiticos', label: 'fields.feiticos', render: (r) => esc(r.feiticos.map((s) => catalog.summoners.find((x) => x.id === s)?.name || s).join(' + ')) },
        { key: 'runas', label: 'fields.runas', render: (r) => esc([r.runas.keystone, ...r.runas.primary, ...r.runas.secondary].map(runeName).join(', ')) },
        { key: 'ordemHabilidades', label: 'fields.ordemHabilidades' },
        { key: 'itens', label: 'fields.itens', render: (r) => itemIcons([...r.itens.start, r.itens.boots, ...r.itens.core]) },
        { key: 'counters', label: 'fields.counters', render: (r) => esc(r.counters.map((c) => champ(c).name).join(', ') || '—') },
      ],
      customForm: openBuildForm,
    });
  }

  function itemPicker(box, selected, max, filter = () => true) {
    const render = (q = '') => {
      const n = q.toLowerCase();
      const list = catalog.items.filter((i) => filter(i) && (!n || i.name.toLowerCase().includes(n))).slice(0, 80);
      box.querySelector('.selected-items').innerHTML = selected.length
        ? selected.map((id, idx) => { const i = itemOf(id); return `<button type="button" data-rm="${idx}" title="${esc(t('common.remove'))}: ${esc(i.name)}"><img src="${esc(i.image || '')}" alt="${esc(i.name)}" data-fallback="${esc(i.name.slice(0, 2))}"></button>`; }).join('')
        : `<span class="muted small">${esc(t('erp.conteudo.noItems'))}</span>`;
      box.querySelector('.picker-list').innerHTML = list.map((i) => `<button type="button" data-add="${i.id}" title="${esc(i.name)}" ${selected.length >= max ? 'disabled' : ''}><img src="${esc(i.image || '')}" alt="${esc(i.name)}" loading="lazy" data-fallback="${esc(i.name.slice(0, 2))}"></button>`).join('');
    };
    box.innerHTML = `<div class="selected-items"></div><input class="input mt-1" type="search" placeholder="${esc(t('erp.conteudo.searchItem'))}" aria-label="${esc(t('erp.conteudo.searchItem'))}"><div class="picker-list mt-1"></div>`;
    box.querySelector('input').addEventListener('input', (e) => render(e.target.value));
    box.addEventListener('click', (e) => {
      const add = e.target.closest('[data-add]'); const rm = e.target.closest('[data-rm]');
      if (add && selected.length < max) selected.push(+add.dataset.add);
      if (rm) selected.splice(+rm.dataset.rm, 1);
      if (add || rm) render(box.querySelector('input').value);
    });
    render();
  }

  function openBuildForm(row, { reload }) {
    const b = row || { campeaoId: '', rota: '', perfil: '', feiticos: ['SummonerFlash', 'SummonerDot'], ordemHabilidades: 'Q > E > W',
      runas: { primaryPath: 8000, keystone: null, primary: [], secondaryPath: 8400, secondary: [] }, itens: { start: [], boots: null, core: [] }, counters: [] };
    const start = [...b.itens.start]; const core = [...b.itens.core]; const counters = [...b.counters];
    const opt = (list, v) => list.map((o) => `<option value="${esc(o.value)}" ${String(o.value) === String(v) ? 'selected' : ''}>${esc(o.label)}</option>`).join('');
    const sel = (name, list, v, label, req = true) => `<div class="field"><label class="${req ? 'req' : ''}" for="b-${name}">${esc(t(label))}</label>
      <select id="b-${name}" name="${name}"><option value="">${esc(t('common.select'))}</option>${opt(list, v)}</select><span class="error"></span></div>`;
    const spells = catalog.summoners.map((s) => ({ value: s.id, label: s.name }));
    const boots = catalog.items.filter((i) => i.tags?.includes('Boots') && (i.gold == null || i.gold > 300)).map((i) => ({ value: i.id, label: i.name }));
    if (b.itens.boots && !boots.some((x) => x.value === b.itens.boots)) boots.push({ value: b.itens.boots, label: itemOf(b.itens.boots).name });

    const form = document.createElement('form');
    form.noValidate = true;
    form.innerHTML = `<div class="form-alert"></div>
      <div class="form-grid">
        ${sel('campeaoId', champOpts(), b.campeaoId, 'fields.campeaoId')}
        ${sel('rota', ROLES.map((r) => ({ value: r, label: t(`roles.${r}`) })), b.rota, 'fields.rota')}
        ${sel('perfil', PROFILES.map((p) => ({ value: p, label: t(`buildProfiles.${p}`) })), (b.perfil || '').toUpperCase(), 'fields.perfil')}
        <div class="field"><label class="req" for="b-ordem">${esc(t('fields.ordemHabilidades'))}</label><input id="b-ordem" name="ordemHabilidades" maxlength="30" value="${esc(b.ordemHabilidades)}"><span class="error"></span></div>
        ${sel('spell1', spells, b.feiticos[0], 'erp.conteudo.spell1')}
        ${sel('spell2', spells, b.feiticos[1], 'erp.conteudo.spell2')}
      </div>
      <h3 class="mt-2">${esc(t('fields.runas'))}</h3>
      <div class="form-grid" id="runes-box" data-field="runas"></div>
      <p class="error small" data-runes-error></p>
      <h3 class="mt-2">${esc(t('fields.itens'))}</h3>
      <div class="form-grid" data-field="itens">
        <div class="field full"><span class="small gold">${esc(t('erp.conteudo.startItems'))}</span><div id="pick-start"></div></div>
        ${sel('boots', boots, b.itens.boots, 'erp.conteudo.boots')}
        <div class="field full"><span class="small gold">${esc(t('erp.conteudo.coreItems'))}</span><div id="pick-core"></div></div>
        <span class="error"></span>
      </div>
      <h3 class="mt-2">${esc(t('fields.counters'))}</h3>
      <div class="chips" id="counter-chips"></div>
      <div class="search-box full mt-1"><input id="counter-search" type="search" placeholder="${esc(t('erp.conteudo.addCounter'))}" aria-label="${esc(t('erp.conteudo.addCounter'))}"></div>
      <div class="form-actions"><button type="button" class="btn btn-ghost" data-close>${esc(t('common.cancel'))}</button>
        <button type="submit" class="btn btn-primary">${esc(t(row ? 'common.saveChanges' : 'common.create'))}</button></div>`;
    const m = modal({ title: t(row ? 'common.editTitle' : 'common.newTitle', { entity: t('erp.conteudo.buildEntity') }), body: form });
    form.querySelector('[data-close]').addEventListener('click', m.close);

    // ---- runas: árvore dependente (caminho -> pedra angular -> runas de cada linha)
    const runes = { ...b.runas, primary: [...b.runas.primary], secondary: [...b.runas.secondary] };
    const paths = catalog.runes;
    const renderRunes = () => {
      const p = paths.find((x) => x.id === runes.primaryPath) || paths[0];
      const s = paths.find((x) => x.id === runes.secondaryPath && x.id !== p.id) || paths.find((x) => x.id !== p.id);
      runes.primaryPath = p.id; runes.secondaryPath = s.id;
      const runeSel = (id, list, v, label) => `<div class="field"><label for="${id}">${esc(label)}</label><select id="${id}"><option value="">—</option>${opt(list.map((r) => ({ value: r.id, label: r.name })), v)}</select></div>`;
      const secAll = s.slots.slice(1).flat();
      $('#runes-box', form).innerHTML = `
        ${runeSel('rp-path', paths, p.id, t('erp.conteudo.primaryPath'))}
        ${runeSel('rp-key', p.slots[0], runes.keystone, t('fields.keystone'))}
        ${[1, 2, 3].map((i) => runeSel(`rp-${i}`, p.slots[i], runes.primary[i - 1], `${t('erp.conteudo.row')} ${i}`)).join('')}
        ${runeSel('rs-path', paths.filter((x) => x.id !== p.id), s.id, t('erp.conteudo.secondaryPath'))}
        ${[0, 1].map((i) => runeSel(`rs-${i}`, secAll, runes.secondary[i], `${t('erp.conteudo.secondaryRune')} ${i + 1}`)).join('')}`;
    };
    $('#runes-box', form).addEventListener('change', (e) => {
      const v = +e.target.value || null;
      const id = e.target.id;
      if (id === 'rp-path') { runes.primaryPath = v; runes.keystone = null; runes.primary = []; renderRunes(); }
      else if (id === 'rs-path') { runes.secondaryPath = v; runes.secondary = []; renderRunes(); }
      else if (id === 'rp-key') runes.keystone = v;
      else if (id.startsWith('rp-')) runes.primary[+id.slice(3) - 1] = v;
      else if (id.startsWith('rs-')) runes.secondary[+id.slice(3)] = v;
    });
    renderRunes();

    itemPicker($('#pick-start', form), start, 3, (i) => i.gold == null || i.gold <= 500);
    itemPicker($('#pick-core', form), core, 6, (i) => (i.gold == null || i.gold > 1000) && !i.tags?.includes('Boots'));

    const renderCounters = () => {
      $('#counter-chips', form).innerHTML = counters.map((id, idx) => { const c = champ(id); return `<span class="chip">${imgHtml(c.image?.square, c.name)}${esc(c.name)}<button type="button" data-rmc="${idx}" aria-label="${esc(t('common.remove'))}">×</button></span>`; }).join('') || `<span class="muted small">—</span>`;
    };
    $('#counter-chips', form).addEventListener('click', (e) => { const x = e.target.closest('[data-rmc]'); if (x) { counters.splice(+x.dataset.rmc, 1); renderCounters(); } });
    attachAutocomplete($('#counter-search', form), { exclude: () => counters, onSelect: (c) => { if (counters.length < 10) { counters.push(c.id); renderCounters(); } } });
    renderCounters();

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = Object.fromEntries(new FormData(form));
      const errors = validateValues(v, { campeaoId: { required: true }, rota: { required: true }, perfil: { required: true }, ordemHabilidades: { required: true, maxLength: 30 }, spell1: { required: true }, spell2: { required: true }, boots: { required: true } });
      if (v.spell1 && v.spell1 === v.spell2) errors.spell2 = t('erp.conteudo.sameSpell');
      const runesOk = runes.keystone && runes.primary.filter(Boolean).length === 3 && runes.secondary.filter(Boolean).length === 2;
      form.querySelector('[data-runes-error]').textContent = runesOk ? '' : t('erp.conteudo.runesIncomplete');
      if (!start.length || !core.length) errors.itens = t('erp.conteudo.itemsIncomplete');
      if (!showErrors(form, errors) || !runesOk) return;
      const payload = {
        campeaoId: v.campeaoId, rota: v.rota, perfil: v.perfil, ordemHabilidades: v.ordemHabilidades,
        feiticos: [v.spell1, v.spell2], runas: runes, itens: { start, boots: +v.boots, core }, counters,
      };
      const btn = form.querySelector('[type=submit]');
      setBusy(btn, true);
      try {
        if (row) await api.put(`/conteudo/builds/${row.id}`, payload); else await api.post('/conteudo/builds', payload);
        m.close();
        toast(t(row ? 'common.updatedOk' : 'common.createdOk', { entity: t('erp.conteudo.buildEntity') }), 'success');
        reload();
      } catch (err) {
        setBusy(btn, false);
        if (err.details?.length) showErrors(form, apiErrorsToMap(err));
        form.querySelector('.form-alert').innerHTML = `<p class="alert alert-error" role="alert">${esc(friendlyError(err))}</p>`;
      }
    });
  }

  /* ======================= abas ======================= */
  function mount() {
    const btn = $('#btn-new');
    btn.replaceWith(btn.cloneNode(true));
    $$('[data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
    if (tab === 'builds') mountBuilds(); else mountDicas();
  }
  async function start() { if (await prepare()) mount(); }
  $$('[data-tab]').forEach((b) => b.addEventListener('click', () => { tab = b.dataset.tab; mount(); }));
  document.addEventListener('langchange', start);
  start();
}
