/**
 * Cadastros > Skins (produtos) — CRUD completo do catálogo da loja lúdica.
 * Ao escolher o campeão, o formulário busca as skins oficiais dele na Riot
 * (via API) para escolher a skin certa com imagem e nome.
 */
import { initErp } from '../../core/layout.js';
import { t } from '../../core/i18n.js';
import { api } from '../../core/api.js';
import { createCrud, show } from '../../core/crud.js';
import { getChampions } from '../../core/champions.js';
import { $, esc, imgHtml, loadingHtml } from '../../core/ui.js';

const RARIDADES = ['COMUM', 'EPICA', 'LENDARIA', 'ULTIMATE'];

if (await initErp(['admin', 'financeiro'])) {
  let champions = [];
  let parceiros = [];
  const champOpts = () => champions.map((c) => ({ value: c.id, label: c.name }));
  const rarOpts = () => RARIDADES.map((r) => ({ value: r, label: t(`rarities.${r}`) }));
  const parOpts = () => parceiros.map((p) => ({ value: p.id, label: `${p.nomeFantasia || p.razaoSocial} (${t(`partnerTypes.${p.tipo}`)})` }));
  const skinThumb = (r) => `<span style="display:inline-flex;align-items:center;gap:.6rem">
    <span style="width:2.4rem;height:3.2rem;flex:none;overflow:hidden;border:1px solid var(--gold-dark)">${imgHtml(r.imagem?.loading, r.nome)}</span>
    <span><strong>${esc(r.nome)}</strong><br><span class="muted small">${esc(champions.find((c) => c.id === r.campeaoId)?.name || r.campeaoId)}</span></span></span>`;
  const bonusOf = (r) => ({ 'en-US': r.bonusEn, 'es-ES': r.bonusEs || r.bonusEn }[document.documentElement.lang] || r.bonusPt);

  /** Quando escolhe o campeão: carrega as skins oficiais no select de skin e preenche o nome */
  function onReady(form, row) {
    const champSel = form.querySelector('[name="campeaoId"]');
    const numInput = form.querySelector('[name="skinNum"]');
    const nameInput = form.querySelector('[name="nome"]');
    const wrap = numInput.closest('.field');
    const preview = document.createElement('div');
    preview.className = 'skin-preview mt-1';
    wrap.append(preview);
    let list = [];
    const renderPreview = () => {
      const s = list.find((x) => x.num === +numInput.value);
      preview.innerHTML = s ? `<img src="${esc(s.loading)}" alt="${esc(s.name)}" data-fallback="${esc(s.name.slice(0, 2))}">` : '';
    };
    async function loadSkins() {
      if (!champSel.value) return;
      preview.innerHTML = loadingHtml();
      try { list = (await api.get(`/lol/campeoes/${encodeURIComponent(champSel.value)}/skins`)).data; } catch { list = []; }
      const current = numInput.value;
      if (list.length) {
        // troca o campo numérico por um select com as skins oficiais
        const sel = document.createElement('select');
        sel.name = 'skinNum'; sel.id = numInput.id;
        sel.innerHTML = `<option value="">${esc(t('common.select'))}</option>` + list.map((s) => `<option value="${s.num}">${esc(s.name)} (#${s.num})</option>`).join('');
        sel.value = current;
        form.querySelector('[name="skinNum"]').replaceWith(sel);
        sel.addEventListener('change', () => { const s = list.find((x) => x.num === +sel.value); if (s && (!nameInput.value || !row)) nameInput.value = s.name; renderPreview2(sel); });
        renderPreview2(sel);
      } else {
        preview.innerHTML = `<span class="hint">${esc(t('erp.produtos.offlineHint'))}</span>`;
      }
    }
    function renderPreview2(sel) {
      const s = list.find((x) => x.num === +sel.value);
      preview.innerHTML = s ? `<img src="${esc(s.loading)}" alt="${esc(s.name)}" data-fallback="${esc(s.name.slice(0, 2))}">` : '';
    }
    champSel.addEventListener('change', () => { numInput.value = ''; loadSkins(); });
    numInput.addEventListener('input', renderPreview);
    loadSkins();
  }

  async function mount() {
    $('#crud-root').innerHTML = loadingHtml();
    [champions, parceiros] = await Promise.all([
      getChampions(),
      api.get('/parceiros?limit=100').then((r) => r.data).catch(() => []),
    ]);
    const b = $('#btn-new'); b.replaceWith(b.cloneNode(true));
    createCrud({
      root: $('#crud-root'), newButton: $('#btn-new'), endpoint: '/produtos', entity: 'erp.produtos.entity',
      caption: 'erp.produtos.title', searchPlaceholder: 'erp.produtos.searchPlaceholder',
      filters: [
        { name: 'raridade', label: 'fields.raridade', options: rarOpts },
        { name: 'campeao', label: 'fields.campeaoId', options: champOpts },
      ],
      columns: [
        { key: 'nome', label: 'fields.skin', sort: 'nome', render: skinThumb },
        { key: 'raridade', label: 'fields.raridade', sort: 'raridade', render: (r) => `<span class="badge">${esc(t(`rarities.${r.raridade}`))}</span>` },
        { key: 'preco', label: 'fields.preco', sort: 'preco', render: (r) => show.money(r.preco) },
        { key: 'estoque', label: 'fields.estoque', sort: 'estoque', render: (r) => `<span class="${r.estoque <= 3 ? 'badge badge-danger' : ''}">${show.number(r.estoque)}</span>` },
        { key: 'vendidos', label: 'fields.vendidos', sort: 'vendidos', render: (r) => show.number(r.vendidos) },
        { key: 'parceiroNome', label: 'fields.parceiroId', render: (r) => esc(r.parceiroNome || '—') },
        { key: 'ativo', label: 'fields.ativo', render: (r) => show.bool(r.ativo) },
      ],
      detail: [
        { key: 'nome', label: 'fields.skin', render: skinThumb },
        { key: 'raridade', label: 'fields.raridade', render: (r) => esc(t(`rarities.${r.raridade}`)) },
        { key: 'preco', label: 'fields.preco', render: (r) => show.money(r.preco) },
        { key: 'estoque', label: 'fields.estoque', render: (r) => show.number(r.estoque) },
        { key: 'vendidos', label: 'fields.vendidos', render: (r) => show.number(r.vendidos) },
        { key: 'parceiroNome', label: 'fields.parceiroId', render: (r) => esc(r.parceiroNome || '—') },
        { key: 'bonus', label: 'fields.bonus', render: (r) => `<em>“${esc(bonusOf(r))}”</em>` },
        { key: 'ativo', label: 'fields.ativo', render: (r) => show.bool(r.ativo) },
      ],
      form: {
        fields: [
          { name: 'campeaoId', label: 'fields.campeaoId', type: 'select', required: true, options: champOpts },
          { name: 'skinNum', label: 'fields.skin', type: 'number', required: true, min: 1, rules: { type: 'int', min: 1 }, hint: 'erp.produtos.skinHint' },
          { name: 'nome', label: 'fields.nome', required: true, full: true, maxLength: 120, rules: { minLength: 3 } },
          { name: 'raridade', label: 'fields.raridade', type: 'select', required: true, options: rarOpts },
          { name: 'preco', label: 'fields.preco', type: 'number', step: '0.01', min: 0.01, required: true, rules: { type: 'number', min: 0.01 }, hint: 'erp.produtos.priceHint' },
          { name: 'parceiroId', label: 'fields.parceiroId', type: 'select', options: parOpts },
          { name: 'estoqueInicial', label: 'fields.estoqueInicial', type: 'number', min: 0, default: 10, rules: { type: 'int', min: 0 }, hint: 'erp.produtos.stockHint' },
          { name: 'bonusPt', label: 'fields.bonusPt', type: 'textarea', required: true, full: true, maxLength: 200, rules: { minLength: 5 } },
          { name: 'bonusEn', label: 'fields.bonusEn', type: 'textarea', required: true, full: true, maxLength: 200, rules: { minLength: 5 } },
          { name: 'bonusEs', label: 'fields.bonusEs', type: 'textarea', full: true, maxLength: 200 },
          { name: 'ativo', label: 'fields.ativo', type: 'checkbox', full: true },
        ],
        // no modo edição o estoque é ajustado pelo módulo Estoque
        fromRow: (r) => ({ ...r, estoqueInicial: undefined }),
        toPayload: (v) => { const p = { ...v, parceiroId: v.parceiroId || null }; if (!p.estoqueInicial && p.estoqueInicial !== 0) delete p.estoqueInicial; return p; },
        onReady: (form, row) => { if (row) form.querySelector('[name="estoqueInicial"]')?.closest('.field')?.remove(); onReady(form, row); },
      },
    });
  }
  mount();
  document.addEventListener('langchange', mount);
}
