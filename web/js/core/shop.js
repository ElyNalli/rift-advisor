/**
 * Loja lúdica de skins: cartões da vitrine e checkout (pagamento SIMULADO).
 * A compra chama POST /api/loja/compras — e a API registra venda, estoque e financeiro no ERP.
 */
import { t, fmt } from './i18n.js';
import * as auth from './auth.js';
import { api, friendlyError } from './api.js';
import { esc, modal, toast, setBusy } from './ui.js';

const art = (s) => `<img src="${esc(s.imagem.loading)}" alt="${esc(s.nome)}" loading="lazy" data-fallback="${esc(s.nome.slice(0, 2))}">`;

function buyButton(s) {
  const u = auth.user();
  if (s.jaPossui) return `<button type="button" class="btn btn-sm full-width" disabled>✔ ${esc(t('shop.owned'))}</button>`;
  if (s.esgotada) return `<button type="button" class="btn btn-sm full-width" disabled>${esc(t('shop.soldOut'))}</button>`;
  if (!u) return `<a class="btn btn-sm btn-ghost full-width" href="login.html?next=${encodeURIComponent(location.pathname.split('/').pop() + location.search)}">${esc(t('shop.loginToBuy'))}</a>`;
  if (u.perfil !== 'jogador') return `<button type="button" class="btn btn-sm full-width" disabled title="${esc(t('shop.onlyPlayers'))}">${esc(t('shop.onlyPlayersShort'))}</button>`;
  return `<button type="button" class="btn btn-sm btn-primary full-width" data-buy="${s.id}">${esc(t('shop.buy'))}</button>`;
}

export function skinCardsHtml(skins) {
  return `<div class="skin-grid">${skins.map((s) => `
    <article class="skin-card rarity-${s.raridade}">
      <div class="art">${art(s)}<span class="rarity">${esc(t(`rarities.${s.raridade}`))}</span></div>
      <div class="body">
        <h3>${esc(s.nome)}</h3>
        <p class="bonus"><span class="gold small">${esc(t('shop.bonus'))}</span> “${esc(s.bonus)}”</p>
        <p class="price">${esc(fmt.currency(s.preco))}</p>
        <p class="stock small ${s.estoque <= 3 ? 'low' : ''}">${esc(s.esgotada ? t('shop.soldOut') : t('shop.stock', { n: fmt.number(s.estoque) }))}</p>
        ${buyButton(s)}
      </div>
    </article>`).join('')}</div>`;
}

/** Abre o checkout de uma skin. onDone(pedido) é chamado após a compra. */
export function openCheckout(skin, onDone) {
  const form = document.createElement('form');
  form.innerHTML = `
    <div class="checkout-item">${art(skin)}<div><strong>${esc(skin.nome)}</strong>
      <span class="badge">${esc(t(`rarities.${skin.raridade}`))}</span><p class="small">“${esc(skin.bonus)}”</p>
      <p class="price">${esc(fmt.currency(skin.preco))}</p></div></div>
    <fieldset class="pay-options"><legend class="small gold">${esc(t('shop.payment'))}</legend>
      <label class="check"><input type="radio" name="pagamento" value="PIX" checked><span><strong>${esc(t('shop.pix'))}</strong><br><span class="small muted">${esc(t('shop.pixHint'))}</span></span></label>
      <label class="check mt-1"><input type="radio" name="pagamento" value="BOLETO"><span><strong>${esc(t('shop.boleto'))}</strong><br><span class="small muted">${esc(t('shop.boletoHint'))}</span></span></label>
    </fieldset>
    <p class="alert alert-info small mt-1">${esc(t('shop.disclaimer'))}</p>
    <div class="form-alert"></div>
    <div class="form-actions"><button type="button" class="btn btn-ghost" data-close>${esc(t('common.cancel'))}</button>
      <button type="submit" class="btn btn-primary">${esc(t('shop.confirm', { price: fmt.currency(skin.preco) }))}</button></div>`;
  const m = modal({ title: t('shop.checkoutTitle'), body: form });
  form.querySelector('[data-close]').addEventListener('click', m.close);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('[type=submit]');
    setBusy(btn, true);
    try {
      const pedido = await api.post('/loja/compras', { itens: [skin.id], pagamento: new FormData(form).get('pagamento'), canal: 'SITE' });
      m.body.innerHTML = `<div class="purchase-ok">
        <p class="big">✦</p><h3>${esc(t('shop.successTitle', { id: pedido.id }))}</h3>
        <p>${esc(t(pedido.pagamento === 'PIX' ? 'shop.successPix' : 'shop.successBoleto'))}</p>
        <p class="muted small">${esc(t('shop.successJoke'))}</p>
        <div class="form-actions" style="justify-content:center"><button type="button" class="btn btn-ghost" data-close>${esc(t('common.close'))}</button>
        <a class="btn btn-primary" href="minhas-skins.html">${esc(t('shop.goMySkins'))}</a></div></div>`;
      m.body.querySelector('[data-close]').addEventListener('click', m.close);
      toast(t('shop.successToast', { name: skin.nome }), 'success');
      onDone?.(pedido);
    } catch (err) {
      setBusy(btn, false);
      form.querySelector('.form-alert').innerHTML = `<p class="alert alert-error" role="alert">${esc(friendlyError(err))}</p>`;
    }
  });
}
