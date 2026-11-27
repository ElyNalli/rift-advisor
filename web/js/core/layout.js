/** Comportamentos comuns de layout: menu hambúrguer, idioma, área do usuário (site e ERP). */
import * as i18n from './i18n.js';
import * as auth from './auth.js';
import { $, $$, toast, esc } from './ui.js';

function bindHamburger(toggle, panel, overlay) {
  if (!toggle || !panel) return;
  const set = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    panel.classList.toggle('open', open);
    overlay?.classList.toggle('hidden', !open);
  };
  toggle.addEventListener('click', () => set(toggle.getAttribute('aria-expanded') !== 'true'));
  overlay?.addEventListener('click', () => set(false));
  panel.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
}

function renderUser() {
  const u = auth.user();
  $$('[data-auth]').forEach((el) => {
    const mode = el.dataset.auth;
    const show = mode === 'guest' ? !u : mode === 'user' ? Boolean(u) : mode === 'player' ? u?.perfil === 'jogador' : mode === 'staff' ? auth.isStaff() : true;
    el.classList.toggle('hidden', !show);
  });
  const badge = $('#user-badge');
  if (badge && u) badge.textContent = `${u.nome.split(' ')[0]} · ${i18n.t(`profiles.${u.perfil}`)}`;
  const box = $('#user-box');
  if (box && u) box.innerHTML = `<strong>${esc(u.nome)}</strong><span class="badge">${esc(i18n.t(`profiles.${u.perfil}`))}</span>`;
}

function bindLogout() {
  $$('[data-action="logout"]').forEach((b) => b.addEventListener('click', () => {
    auth.logout();
    sessionStorage.setItem('ra.flash', 'auth.loggedOut');
    location.href = `${auth.root()}index.html`;
  }));
}

function showFlash() {
  const flash = sessionStorage.getItem('ra.flash');
  if (flash) { sessionStorage.removeItem('ra.flash'); toast(i18n.t(flash), 'success'); }
  const reason = new URLSearchParams(location.search).get('reason');
  if (reason === 'forbidden') toast(i18n.t('errors.FORBIDDEN'), 'error');
}

/** Páginas públicas do site */
export async function initPublic() {
  await i18n.init();
  i18n.bindLangSelect($('#lang-select'));
  bindHamburger($('.nav-toggle'), $('#main-nav'));
  const page = document.body.dataset.page;
  $$('#main-nav a[data-page]').forEach((a) => { if (a.dataset.page === page) a.setAttribute('aria-current', 'page'); });
  const year = $('#year'); if (year) year.textContent = new Date().getFullYear();
  renderUser();
  bindLogout();
  showFlash();
  document.addEventListener('langchange', renderUser);
}

/** Páginas do ERP: exige login + perfil; monta menu lateral conforme o perfil */
export async function initErp(perfis) {
  if (!auth.requireRole(perfis)) return false;
  await i18n.init();
  i18n.bindLangSelect($('#lang-select'));
  bindHamburger($('.nav-toggle'), $('.erp-sidebar'), $('.overlay'));
  const u = auth.user();
  $$('.erp-sidebar [data-perfis]').forEach((li) => { li.classList.toggle('hidden', !li.dataset.perfis.split(',').includes(u.perfil)); });
  $$('.erp-sidebar section').forEach((sec) => { sec.classList.toggle('hidden', !sec.querySelector('li:not(.hidden)')); });
  const page = document.body.dataset.page;
  $$('.erp-sidebar a[data-page]').forEach((a) => { if (a.dataset.page === page) a.setAttribute('aria-current', 'page'); });
  renderUser();
  bindLogout();
  showFlash();
  document.addEventListener('langchange', renderUser);
  return true;
}
