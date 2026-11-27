/**
 * Análise: campeão + rota + inimigos -> runas, itens, dicas e alertas de confronto.
 * Visitante: consulta um campeão/rota por vez, sem salvar.
 * Logado: pode salvar (POST) ou atualizar (PUT) a build em /api/me/builds.
 */
import { initPublic } from '../core/layout.js';
import { t } from '../core/i18n.js';
import * as auth from '../core/auth.js';
import { api, qs, friendlyError } from '../core/api.js';
import { getChampions, findChampion, attachAutocomplete } from '../core/champions.js';
import { $, esc, imgHtml, loadingHtml, errorHtml, toast, modal, setBusy, debounce, ROLES, roleIcon } from '../core/ui.js';
import { validateValues, showErrors, apiErrorsToMap } from '../core/validators.js';
import { skinCardsHtml, openCheckout } from '../core/shop.js';

await initPublic();

const MAX_ENEMIES = 5;
const params = new URLSearchParams(location.search);
const state = {
  champion: null,
  role: (params.get('rota') || '').toUpperCase(),
  enemies: [],
  buildId: params.get('build') ? +params.get('build') : null,
  buildName: '',
  result: null,
  seq: 0,
};

/* ---------------- passo 1: escolher campeão ---------------- */
async function start() {
  const id = params.get('campeao');
  if (!id) {
    $('#pick-step').classList.remove('hidden');
    attachAutocomplete($('#pick-search'), { onSelect: (c) => { location.href = `analise.html?campeao=${encodeURIComponent(c.id)}`; } });
    $('#pick-search').focus();
    return;
  }
  $('#analysis-root').classList.remove('hidden');
  $('#result').innerHTML = loadingHtml();
  try {
    state.champion = await findChampion(id);
    if (!state.champion) { $('#result').innerHTML = errorHtml(t('errors.CHAMPION_NOT_FOUND'), false); return; }
    const all = await getChampions();
    state.enemies = (params.get('inimigos') || '').split(',').filter(Boolean)
      .map((e) => all.find((c) => c.id.toLowerCase() === e.toLowerCase())).filter(Boolean).slice(0, MAX_ENEMIES);
    if (state.buildId && auth.isLoggedIn()) {
      try { state.buildName = (await api.get(`/me/builds/${state.buildId}`)).nome; } catch { state.buildId = null; }
    } else state.buildId = null;
    renderSetup();
    run();
    loadShop();
  } catch (err) {
    $('#result').innerHTML = errorHtml(friendlyError(err));
    $('#result [data-retry]')?.addEventListener('click', start);
  }
}

/* ---------------- configuração: rota e inimigos ---------------- */
function renderSetup() {
  const c = state.champion;
  $('#champ-name').textContent = c.name;
  $('#champ-title').textContent = c.title || c.tags.map((tg) => t(`tags.${tg}`)).join(' · ');
  $('#banner').style.backgroundImage = `url("${c.image.splash}")`;
  $('#role-badge').textContent = state.role ? t(`roles.${state.role}`) : t('analysis.noRole');
  document.title = `${c.name} · ${t('page.analysis')} · ${t('app.name')}`;

  $('#role-picker').innerHTML = ROLES.map((r) => `<button type="button" class="role-btn" data-role="${r}" aria-pressed="${state.role === r}">
    ${roleIcon(r)}<span>${esc(t(`roles.${r}`))}</span></button>`).join('');
  $('#role-hint').classList.toggle('hidden', Boolean(state.role));

  $('#enemy-chips').innerHTML = state.enemies.length ? state.enemies.map((e) => `<span class="chip">${imgHtml(e.image?.square, e.name)}${esc(e.name)}
    <button type="button" data-remove="${esc(e.id)}" aria-label="${esc(t('analysis.removeEnemy', { name: e.name }))}">×</button></span>`).join('')
    : `<span class="muted small">${esc(t('analysis.noEnemies'))}</span>`;
  $('#enemy-search').disabled = state.enemies.length >= MAX_ENEMIES;
  $('#enemy-search').placeholder = state.enemies.length >= MAX_ENEMIES ? t('analysis.maxEnemies') : t('analysis.addEnemyPlaceholder');

  const suggestions = (state.result?.suggestedEnemies || []).filter((s) => !state.enemies.some((e) => e.id === s.id));
  $('#suggested').innerHTML = !state.role ? `<span class="muted small">${esc(t('analysis.suggestedNeedsRole'))}</span>`
    : suggestions.map((s) => `<button type="button" class="chip chip-add" data-add="${esc(s.id)}" ${state.enemies.length >= MAX_ENEMIES ? 'disabled' : ''}>
      ${imgHtml(s.image?.square, s.name)}+ ${esc(s.name)}</button>`).join('') || `<span class="muted small">—</span>`;

  const saveBtn = $('#save-btn');
  saveBtn.textContent = state.buildId ? t('analysis.update', { name: state.buildName }) : t('analysis.save');
  saveBtn.disabled = !state.role;
}

function updateUrl() {
  const q = qs({ campeao: state.champion.id, rota: state.role, inimigos: state.enemies.map((e) => e.id).join(','), build: state.buildId || '' });
  history.replaceState(null, '', `analise.html${q}`);
}

const changed = () => { updateUrl(); renderSetup(); runDebounced(); };

$('#role-picker').addEventListener('click', (e) => {
  const b = e.target.closest('[data-role]');
  if (!b) return;
  state.role = b.dataset.role;
  changed();
});
$('#enemy-chips').addEventListener('click', (e) => {
  const b = e.target.closest('[data-remove]');
  if (!b) return;
  state.enemies = state.enemies.filter((x) => x.id !== b.dataset.remove);
  changed();
});
$('#suggested').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-add]');
  if (!b || state.enemies.length >= MAX_ENEMIES) return;
  const c = await findChampion(b.dataset.add);
  if (c) { state.enemies.push(c); changed(); }
});
attachAutocomplete($('#enemy-search'), {
  exclude: () => [state.champion?.id, ...state.enemies.map((e) => e.id)],
  onSelect: (c) => { if (state.enemies.length < MAX_ENEMIES) { state.enemies.push(c); changed(); $('#enemy-search').focus(); } },
});

/* ---------------- análise (requisição assíncrona, sem recarregar a página) ---------------- */
async function run() {
  if (!state.role) { $('#result').innerHTML = ''; return; }
  const seq = ++state.seq;
  if (!state.result) $('#result').innerHTML = loadingHtml(t('analysis.analyzing'));
  else $('#result').style.opacity = '0.55';
  try {
    const data = await api.get(`/lol/analise${qs({ campeao: state.champion.id, rota: state.role, inimigos: state.enemies.map((e) => e.id).join(',') })}`);
    if (seq !== state.seq) return; // resposta antiga
    state.result = data;
    renderSetup();
    renderResult();
  } catch (err) {
    if (seq !== state.seq) return;
    $('#result').innerHTML = errorHtml(friendlyError(err));
    $('#result [data-retry]')?.addEventListener('click', run);
  } finally {
    $('#result').style.opacity = '';
  }
}
const runDebounced = debounce(run, 250);

const tile = (obj, cls = '') => `<div class="icon-tile ${cls}" title="${esc(obj.plaintext || obj.shortDesc || obj.name)}">
  <span class="img">${obj.image || obj.icon ? `<img src="${esc(obj.image || obj.icon)}" alt="" loading="lazy" data-fallback="${esc(obj.name.slice(0, 2))}">` : `<span class="fallback">${esc(obj.name.slice(0, 2))}</span>`}</span>
  <span>${esc(obj.name)}</span></div>`;
const itemImg = (i) => (i.image ? `<img src="${esc(i.image)}" alt="" loading="lazy" data-fallback="${esc(i.name.slice(0, 2))}">` : imgHtml(null, i.name));
const pathTitle = (p) => `<div class="rune-path">${p.icon ? `<img src="${esc(p.icon)}" alt="" data-fallback="">` : ''}<span>${esc(p.name)}</span></div>`;

function renderResult() {
  const r = state.result;
  const tipClass = { interaction: 'interaction', matchup: 'matchup' };
  $('#result').innerHTML = `<div class="analysis-layout">
    <div class="stack">
      <section class="panel panel-gold adapted" aria-labelledby="adapted-title">
        <h2 id="adapted-title">${esc(t('analysis.adaptedTitle'))}</h2>
        <p class="muted small">${esc(t(state.enemies.length ? 'analysis.adaptedHint' : 'analysis.adaptedNoEnemies'))}</p>
        <ol class="buy-order">
          <li class="boots">${itemImg(r.items.adapted.boots.item)}<div><span class="step">${esc(t('analysis.stepBoots'))}</span>
            <strong>${esc(r.items.adapted.boots.item.name)}</strong><p>${esc(r.items.adapted.boots.reason)}</p></div></li>
          ${r.items.adapted.order.map((o) => `<li class="${o.kind}">${itemImg(o.item)}<div>
            <span class="step">${esc(t('analysis.stepN', { n: o.step }))} · <span class="badge ${o.kind === 'counter' ? 'badge-high' : ''}">${esc(t(o.kind === 'counter' ? 'analysis.kindCounter' : 'analysis.kindCore'))}</span></span>
            <strong>${esc(o.item.name)}</strong><p>${esc(o.reason)}</p></div></li>`).join('')}
        </ol>
      </section>

      <section class="panel panel-gold" aria-labelledby="runes-title">
        <div class="panel-header"><h2 id="runes-title">${esc(t('analysis.runes'))}</h2>
          <span class="badge ${r.source === 'curated' ? 'badge-success' : ''}" title="${esc(r.sourceNote)}">${esc(t(`analysis.source.${r.source}`))}</span></div>
        <div class="grid-2">
          <div>${pathTitle(r.runes.primary.path)}
            <div class="icon-row">${tile(r.runes.primary.keystone, 'big')}${r.runes.primary.runes.map((x) => tile(x, 'round')).join('')}</div></div>
          <div>${pathTitle(r.runes.secondary.path)}
            <div class="icon-row">${r.runes.secondary.runes.map((x) => tile(x, 'round')).join('')}</div>
            <p class="small mt-1"><strong class="gold">${esc(t('analysis.shards'))}:</strong> ${esc(r.runes.shards)}</p></div>
        </div>
      </section>

      <section class="panel" aria-labelledby="items-title">
        <h2 id="items-title">${esc(t('analysis.items'))}</h2>
        <div class="grid-2">
          <div><h3>${esc(t('analysis.start'))}</h3><div class="icon-row">${r.items.start.map((i) => tile(i)).join('')}</div></div>
          <div><h3>${esc(t('analysis.boots'))}</h3><div class="icon-row">${tile(r.items.boots)}</div></div>
        </div>
        <h3 class="mt-1">${esc(t('analysis.core'))}</h3>
        <div class="icon-row">${r.items.core.map((i, idx) => (idx ? '<span class="arrow" aria-hidden="true">›</span>' : '') + tile(i)).join('')}</div>
        <h3 class="mt-1">${esc(t('analysis.situational'))}</h3>
        ${r.items.situational.length ? `<ul class="situational">${r.items.situational.map((s) => `<li>
            ${s.item.image ? `<img src="${esc(s.item.image)}" alt="" data-fallback="${esc(s.item.name.slice(0, 2))}">` : ''}
            <div><strong>${esc(s.item.name)}</strong>${s.reasons.map((reason) => `<p>${esc(reason)}</p>`).join('')}</div></li>`).join('')}</ul>`
          : `<p class="muted">${esc(t(state.enemies.length ? 'analysis.noSituational' : 'analysis.addEnemiesForItems'))}</p>`}
      </section>

      <section class="panel" aria-labelledby="tips-title">
        <h2 id="tips-title">${esc(t('analysis.howToPlay', { name: r.champion.name }))}</h2>
        <ul class="tips">${r.tips.map((tip) => `<li>${esc(tip)}</li>`).join('')}</ul>
      </section>
    </div>

    <div class="stack">
      <section class="panel" aria-labelledby="spells-title">
        <h2 id="spells-title">${esc(t('analysis.spells'))}</h2>
        <div class="icon-row">${r.summoners.map((s) => tile(s)).join('')}</div>
        <h3 class="mt-1">${esc(t('analysis.skillOrder'))}</h3>
        <p class="gold" style="font-family:var(--font-display);font-size:1.2rem">${esc(r.skillOrder)}</p>
        <p class="muted small">${esc(r.sourceNote)} ${esc(t('analysis.patch', { patch: r.patch }))}</p>
      </section>

      <section class="panel" aria-labelledby="comp-title">
        <h2 id="comp-title">${esc(t('analysis.composition'))}</h2>
        ${state.enemies.length ? `<div class="meter" role="img" aria-label="${esc(r.composition.notes[0])}">
          <span class="ap" style="width:${r.composition.ap}%"></span><span class="ad" style="width:${r.composition.ad}%"></span></div>
          <div class="legend"><span>${esc(t('analysis.magic'))} ${r.composition.ap}%</span><span>${esc(t('analysis.physical'))} ${r.composition.ad}%</span></div>` : ''}
        <ul class="tips mt-1">${r.composition.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
      </section>

      <section class="stack" aria-labelledby="enemies-title">
        <h2 id="enemies-title" class="title-ornament">${esc(t('analysis.enemyTips'))}</h2>
        ${r.enemies.length ? r.enemies.map((e) => `<article class="panel enemy-card">
          <header>${imgHtml(e.champion.image?.square, e.champion.name)}<div><h3>${esc(e.champion.name)}</h3>
            ${e.threat === 'high' ? `<span class="badge badge-high">${esc(t('analysis.threatHigh'))}</span>` : `<span class="muted small">${e.champion.tags.map((tg) => esc(t(`tags.${tg}`))).join(' · ')}</span>`}</div></header>
          ${e.counterItems?.length ? `<div><h4 class="small gold">${esc(t('analysis.itemsAgainst', { name: e.champion.name }))}</h4>
            <ul class="situational">${e.counterItems.map((c) => `<li>${itemImg(c.item)}<div><strong>${esc(c.item.name)}</strong>
              ${c.inBuild ? `<span class="badge badge-success">✔ ${esc(t('analysis.inBuild'))}</span>` : ''}<p>${esc(c.reason)}</p></div></li>`).join('')}</ul></div>` : ''}
          <ul class="tips">${e.tips.map((tip) => `<li class="${tipClass[tip.type] || ''}">${esc(tip.text)}</li>`).join('')}</ul>
        </article>`).join('') : `<p class="muted panel">${esc(t('analysis.enemiesEmpty'))}</p>`}
      </section>
    </div>
  </div>`;
}

/* ---------------- salvar build (somente logado) ---------------- */
$('#save-btn').addEventListener('click', async () => {
  if (!auth.isLoggedIn()) { auth.goLogin('login'); return; }
  const payload = { campeaoId: state.champion.id, rota: state.role, inimigos: state.enemies.map((e) => e.id) };
  const btn = $('#save-btn');
  if (state.buildId) {
    setBusy(btn, true);
    try {
      const current = await api.get(`/me/builds/${state.buildId}`);
      await api.put(`/me/builds/${state.buildId}`, { ...payload, nome: current.nome, observacao: current.observacao });
      toast(t('analysis.updated'), 'success');
    } catch (err) { toast(friendlyError(err), 'error'); }
    setBusy(btn, false);
    return;
  }
  const defaultName = `${state.champion.name} ${t(`roles.${state.role}`)}${state.enemies[0] ? ` vs ${state.enemies[0].name}` : ''}`.slice(0, 80);
  const form = document.createElement('form');
  form.noValidate = true;
  form.innerHTML = `<div class="field"><label class="req" for="s-nome">${esc(t('fields.nome'))}</label><input id="s-nome" name="nome" maxlength="80" value="${esc(defaultName)}"><span class="error"></span></div>
    <div class="field mt-1"><label for="s-obs">${esc(t('fields.observacao'))}</label><textarea id="s-obs" name="observacao" maxlength="500" placeholder="${esc(t('analysis.notesPlaceholder'))}"></textarea><span class="error"></span></div>
    <div class="form-actions"><button type="button" class="btn btn-ghost" data-close>${esc(t('common.cancel'))}</button><button class="btn btn-primary">${esc(t('common.save'))}</button></div>`;
  const m = modal({ title: t('analysis.saveTitle'), body: form, size: 'sm' });
  form.querySelector('[data-close]').addEventListener('click', m.close);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(form));
    if (!showErrors(form, validateValues(values, { nome: { required: true, minLength: 2, maxLength: 80 }, observacao: { maxLength: 500 } }))) return;
    const submit = form.querySelector('.btn-primary');
    setBusy(submit, true);
    try {
      const saved = await api.post('/me/builds', { ...payload, ...values });
      state.buildId = saved.id;
      state.buildName = saved.nome;
      m.close();
      updateUrl();
      renderSetup();
      toast(t('analysis.saved'), 'success');
    } catch (err) {
      setBusy(submit, false);
      if (err.details?.length) showErrors(form, apiErrorsToMap(err)); else toast(friendlyError(err), 'error');
    }
  });
});

/* ---------------- loja de skins (lúdica) do campeão escolhido ---------------- */
let skins = [];
async function loadShop() {
  const box = $('#shop-list');
  try {
    skins = (await api.get(`/loja/skins${qs({ campeao: state.champion.id })}`)).data;
  } catch {
    skins = [];
  }
  const has = skins.length > 0;
  $('#shop').classList.toggle('hidden', !has);
  $('#shop-link').classList.toggle('hidden', !has);
  if (!has) return;
  $('#shop-title').textContent = t('shop.title', { name: state.champion.name });
  $('#shop-link').textContent = t('shop.link', { n: skins.length });
  box.innerHTML = skinCardsHtml(skins);
}
$('#shop-list').addEventListener('click', (e) => {
  const b = e.target.closest('[data-buy]');
  if (!b) return;
  openCheckout(skins.find((s) => s.id === +b.dataset.buy), loadShop);
});

document.addEventListener('langchange', async () => {
  if (!state.champion) return;
  state.champion = await findChampion(state.champion.id);
  const all = await getChampions();
  state.enemies = state.enemies.map((e) => all.find((c) => c.id === e.id) || e);
  renderSetup();
  run();
  loadShop();
});

start();
