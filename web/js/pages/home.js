/** Página inicial: busca de campeões + builds salvas (logado) + destaques. */
import { initPublic } from '../core/layout.js';
import { t, fmt } from '../core/i18n.js';
import * as auth from '../core/auth.js';
import { api, friendlyError } from '../core/api.js';
import { getChampions, attachAutocomplete } from '../core/champions.js';
import { $, esc, imgHtml, loadingHtml, errorHtml, emptyHtml, confirmDialog, toast, modal, setBusy } from '../core/ui.js';
import { validateValues, showErrors, apiErrorsToMap } from '../core/validators.js';

await initPublic();

const openAnalysis = (c) => { location.href = `analise.html?campeao=${encodeURIComponent(c.id)}`; };
attachAutocomplete($('#champ-search'), { onSelect: openAnalysis });
$('#hero-search').addEventListener('submit', (e) => e.preventDefault());

/* ---------------- builds salvas ---------------- */
let saved = [];
async function loadSaved() {
  const box = $('#saved-list');
  if (!auth.isLoggedIn()) {
    box.innerHTML = `<div class="panel" style="text-align:center"><p>${esc(t('home.savedGuest'))}</p>
      <div class="btn-group" style="justify-content:center"><a class="btn btn-primary" href="cadastro.html">${esc(t('nav.register'))}</a>
      <a class="btn btn-ghost" href="login.html">${esc(t('nav.login'))}</a></div></div>`;
    return;
  }
  box.innerHTML = loadingHtml(t('home.loadingSaved'));
  try {
    saved = (await api.get('/me/builds?limit=50')).data;
    renderSaved();
  } catch (err) {
    box.innerHTML = errorHtml(friendlyError(err));
    box.querySelector('[data-retry]')?.addEventListener('click', loadSaved);
  }
}

function renderSaved() {
  const box = $('#saved-list');
  if (!saved.length) { box.innerHTML = emptyHtml(t('home.savedEmpty')); return; }
  box.innerHTML = `<div class="grid-3">${saved.map((b) => `
    <article class="panel build-card">
      <div class="top">${imgHtml(b.campeao.image?.square, b.campeao.name)}
        <div><h3>${esc(b.nome)}</h3><span class="badge">${esc(b.campeao.name)} · ${esc(t(`roles.${b.rota}`))}</span></div></div>
      ${b.inimigosDetalhe.length ? `<div><span class="muted small">${esc(t('home.against'))}</span><div class="mini-portraits">${b.inimigosDetalhe.map((e) => imgHtml(e.image?.square, e.name)).join('')}</div></div>` : ''}
      ${b.observacao ? `<p class="small">${esc(b.observacao)}</p>` : ''}
      <p class="muted small">${esc(t('home.updatedAt', { date: fmt.dateTime(b.atualizadoEm) }))}</p>
      <div class="btn-group">
        <a class="btn btn-sm btn-primary" href="analise.html?build=${b.id}&campeao=${encodeURIComponent(b.campeaoId)}&rota=${b.rota}&inimigos=${encodeURIComponent(b.inimigos.join(','))}">${esc(t('common.open'))}</a>
        <button type="button" class="btn btn-sm" data-edit="${b.id}">${esc(t('common.edit'))}</button>
        <button type="button" class="btn btn-sm btn-danger" data-del="${b.id}">${esc(t('common.delete'))}</button>
      </div>
    </article>`).join('')}</div>`;
}

$('#saved-list').addEventListener('click', async (e) => {
  const del = e.target.closest('[data-del]');
  const edit = e.target.closest('[data-edit]');
  if (del) {
    const b = saved.find((x) => x.id === +del.dataset.del);
    if (!await confirmDialog({ message: t('home.confirmDelete', { name: b.nome }), confirmText: t('common.delete') })) return;
    try {
      await api.del(`/me/builds/${b.id}`);
      saved = saved.filter((x) => x.id !== b.id);
      renderSaved();
      toast(t('home.deleted'), 'success');
    } catch (err) { toast(friendlyError(err), 'error'); }
  }
  if (edit) openEdit(saved.find((x) => x.id === +edit.dataset.edit));
});

function openEdit(b) {
  const form = document.createElement('form');
  form.noValidate = true;
  form.innerHTML = `<div class="field"><label class="req" for="e-nome">${esc(t('fields.nome'))}</label><input id="e-nome" name="nome" maxlength="80" value="${esc(b.nome)}"><span class="error"></span></div>
    <div class="field mt-1"><label for="e-obs">${esc(t('fields.observacao'))}</label><textarea id="e-obs" name="observacao" maxlength="500">${esc(b.observacao || '')}</textarea><span class="error"></span></div>
    <div class="form-actions"><button type="button" class="btn btn-ghost" data-close>${esc(t('common.cancel'))}</button><button class="btn btn-primary">${esc(t('common.save'))}</button></div>`;
  const m = modal({ title: t('home.editTitle'), body: form, size: 'sm' });
  form.querySelector('[data-close]').addEventListener('click', m.close);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(form));
    if (!showErrors(form, validateValues(values, { nome: { required: true, minLength: 2, maxLength: 80 }, observacao: { maxLength: 500 } }))) return;
    const btn = form.querySelector('button.btn-primary');
    setBusy(btn, true);
    try {
      const updated = await api.put(`/me/builds/${b.id}`, { campeaoId: b.campeaoId, rota: b.rota, inimigos: b.inimigos, ...values });
      saved = saved.map((x) => (x.id === b.id ? updated : x));
      renderSaved();
      m.close();
      toast(t('home.updated'), 'success');
    } catch (err) {
      setBusy(btn, false);
      if (err.details?.length) showErrors(form, apiErrorsToMap(err)); else toast(friendlyError(err), 'error');
    }
  });
}

/* ---------------- destaques (campeões com build revisada) ---------------- */
async function loadFeatured() {
  const box = $('#featured');
  box.innerHTML = loadingHtml();
  try {
    const list = (await getChampions()).filter((c) => c.curated);
    box.innerHTML = list.map((c) => `<a class="champ-card" href="analise.html?campeao=${encodeURIComponent(c.id)}">
      <span class="portrait">${imgHtml(c.image?.square, c.name)}<span class="star" title="${esc(t('champions.curated'))}">★</span></span>
      <span class="name">${esc(c.name)}</span></a>`).join('');
  } catch (err) {
    box.innerHTML = errorHtml(friendlyError(err));
    box.querySelector('[data-retry]')?.addEventListener('click', loadFeatured);
  }
}

loadSaved();
loadFeatured();
document.addEventListener('langchange', () => { loadSaved(); loadFeatured(); });
