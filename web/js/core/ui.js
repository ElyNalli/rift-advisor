/** Componentes de interface: toasts, modais, confirmação, carregamento e imagens. */
import { t } from './i18n.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function debounce(fn, ms = 300) {
  let id;
  return (...args) => { clearTimeout(id); id = setTimeout(() => fn(...args), ms); };
}

/* ---------------- toasts ---------------- */
export function toast(message, type = 'info', ms = 4500) {
  let box = $('.toasts');
  if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); document.body.append(box); }
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span aria-hidden="true">${{ success: '✔', error: '✖', warning: '⚠' }[type] || '◆'}</span><span>${esc(message)}</span>`;
  box.append(el);
  setTimeout(() => el.remove(), ms);
}

/* ---------------- modal ---------------- */
export function modal({ title, body, size = '', onClose } = {}) {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `<div class="modal ${size}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
    <header><h2 id="modal-title">${esc(title)}</h2><button type="button" class="close" aria-label="${esc(t('common.close'))}">×</button></header>
    <div class="modal-body"></div></div>`;
  const content = backdrop.querySelector('.modal-body');
  if (typeof body === 'string') content.innerHTML = body; else if (body) content.append(body);
  const previous = document.activeElement;
  const close = () => { backdrop.remove(); document.removeEventListener('keydown', onKey); previous?.focus?.(); onClose?.(); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  backdrop.querySelector('.close').addEventListener('click', close);
  backdrop.addEventListener('mousedown', (e) => { if (e.target === backdrop) close(); });
  document.addEventListener('keydown', onKey);
  document.body.append(backdrop);
  (content.querySelector('input,select,textarea,button') || backdrop.querySelector('.close')).focus();
  return { el: backdrop, body: content, close };
}

/** Confirmação antes de ações destrutivas: resolve true/false */
export function confirmDialog({ title, message, confirmText, danger = true }) {
  return new Promise((resolve) => {
    let answered = false;
    const body = document.createElement('div');
    body.innerHTML = `<p>${esc(message)}</p><div class="form-actions">
      <button type="button" class="btn btn-ghost" data-act="no">${esc(t('common.cancel'))}</button>
      <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-act="yes">${esc(confirmText || t('common.confirm'))}</button></div>`;
    const m = modal({ title: title || t('common.confirmTitle'), body, size: 'sm', onClose: () => { if (!answered) resolve(false); } });
    body.querySelector('[data-act="no"]').addEventListener('click', () => { answered = true; m.close(); resolve(false); });
    body.querySelector('[data-act="yes"]').addEventListener('click', () => { answered = true; m.close(); resolve(true); });
    body.querySelector('[data-act="no"]').focus();
  });
}

/* ---------------- estados de carregamento ---------------- */
export const loadingHtml = (text) => `<div class="loading-block" role="status"><div class="spinner" aria-hidden="true"></div><span>${esc(text || t('common.loading'))}</span></div>`;
export const emptyHtml = (text) => `<div class="empty">${esc(text)}</div>`;
export const errorHtml = (text, retry = true) => `<div class="alert alert-error" role="alert"><p>${esc(text)}</p>${retry ? `<button type="button" class="btn btn-sm" data-retry>${esc(t('common.retry'))}</button>` : ''}</div>`;

export function setBusy(btn, busy) {
  if (!btn) return;
  if (busy) {
    btn.dataset.label = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>${esc(t('common.wait'))}</span>`;
  } else if (btn.dataset.label) {
    btn.disabled = false;
    btn.innerHTML = btn.dataset.label;
  }
}

/* ---------------- imagens de campeões/itens com fallback ---------------- */
const initials = (name = '?') => name.replace(/[^A-Za-zÀ-ÿ ]/g, '').split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();
export function imgHtml(src, name, cls = '') {
  if (!src) return `<span class="portrait-fallback ${cls}" aria-hidden="true">${esc(initials(name))}</span>`;
  return `<img src="${esc(src)}" alt="${esc(name)}" class="${cls}" loading="lazy" data-fallback="${esc(initials(name))}">`;
}
// troca imagens que falharem (sem internet) por iniciais douradas
document.addEventListener('error', (e) => {
  const img = e.target;
  if (img.tagName === 'IMG' && img.dataset.fallback !== undefined) {
    const span = document.createElement('span');
    span.className = 'portrait-fallback';
    span.textContent = img.dataset.fallback;
    img.replaceWith(span);
  }
}, true);

/* ---------------- ícones das rotas (SVG inline) ---------------- */
export const ROLES = ['TOP', 'JUNGLE', 'MID', 'ADC', 'SUPPORT'];
export const roleIcon = (role) => ({
  TOP: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 3h14l-4 4H7v6l-4 4z" fill="currentColor"/><path d="M21 7v14H7l4-4h6V7z" fill="currentColor" opacity=".35"/></svg>',
  JUNGLE: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 4 6 4 11a4 4 0 0 1-8 0c0-5 3-7 4-11zM5 6c2 2 3 4 3 7l-2 3C4 13 4 9 5 6zm14 0c1 3 1 7-1 10l-2-3c0-3 1-5 3-7z" fill="currentColor"/></svg>',
  MID: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 21 21 3" stroke="currentColor" stroke-width="3"/><path d="M3 3h7L3 10zM21 21h-7l7-7z" fill="currentColor" opacity=".35"/></svg>',
  ADC: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M21 21H7l4-4h6v-6l4-4z" fill="currentColor"/><path d="M3 17V3h14l-4 4H7v6z" fill="currentColor" opacity=".35"/></svg>',
  SUPPORT: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l1 4-4 3-4-3zM2 8h6l2 2-2 3H5zm20 0h-6l-2 2 2 3h3zM11 11h2l1 10h-4z" fill="currentColor"/></svg>',
}[role] || '');

export const ELOS = ['FERRO', 'BRONZE', 'PRATA', 'OURO', 'PLATINA', 'ESMERALDA', 'DIAMANTE', 'MESTRE', 'GRAO_MESTRE', 'DESAFIANTE'];
