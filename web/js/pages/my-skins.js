/** Minhas skins: coleção do jogador logado (compras feitas na loja lúdica). */
import { initPublic } from '../core/layout.js';
import { t, fmt } from '../core/i18n.js';
import * as auth from '../core/auth.js';
import { api, friendlyError } from '../core/api.js';
import { $, esc, loadingHtml, errorHtml } from '../core/ui.js';

await initPublic();

async function load() {
  if (!auth.isLoggedIn()) { auth.goLogin('login'); return; }
  const box = $('#my-list');
  box.innerHTML = loadingHtml();
  try {
    const { data } = await api.get('/loja/minhas-skins');
    const total = data.reduce((s, x) => s + x.venda.valorPago, 0);
    const pend = data.filter((x) => x.venda.status === 'ABERTA').length;
    const kpi = (label, value) => `<div class="kpi"><div class="label">${esc(t(label))}</div><div class="value">${esc(value)}</div></div>`;
    $('#my-summary').innerHTML = kpi('mySkins.count', fmt.number(data.length)) + kpi('mySkins.spent', fmt.currency(total)) + kpi('mySkins.pending', fmt.number(pend));
    if (!data.length) {
      box.innerHTML = `<div class="empty"><p>${esc(t('mySkins.empty'))}</p><a class="btn btn-primary" href="campeoes.html">${esc(t('mySkins.browse'))}</a></div>`;
      return;
    }
    box.innerHTML = `<div class="skin-grid">${data.map((s) => `
      <article class="skin-card rarity-${s.raridade}">
        <div class="art"><img src="${esc(s.imagem.loading)}" alt="${esc(s.nome)}" loading="lazy" data-fallback="${esc(s.nome.slice(0, 2))}"><span class="rarity">${esc(t(`rarities.${s.raridade}`))}</span></div>
        <div class="body">
          <h3>${esc(s.nome)}</h3>
          <p class="bonus">“${esc(s.bonus)}”</p>
          <p class="small muted">${esc(t('mySkins.order', { id: s.venda.id, date: fmt.date(s.venda.data) }))}</p>
          <p class="small">${esc(fmt.currency(s.venda.valorPago))} · ${esc(t(`shop.method.${s.venda.pagamento}`))}</p>
          <span class="badge ${s.venda.status === 'PAGA' ? 'badge-success' : 'badge-warning'}">${esc(t(s.venda.status === 'PAGA' ? 'mySkins.paid' : 'mySkins.awaiting'))}</span>
          <a class="btn btn-sm btn-ghost full-width mt-1" href="analise.html?campeao=${encodeURIComponent(s.campeaoId)}">${esc(t('mySkins.play', { name: s.campeaoNome }))}</a>
        </div>
      </article>`).join('')}</div>`;
  } catch (err) {
    box.innerHTML = errorHtml(friendlyError(err));
    box.querySelector('[data-retry]')?.addEventListener('click', load);
  }
}
load();
document.addEventListener('langchange', load);
