/** Login: autentica na API, guarda o token e redireciona. */
import { initPublic } from '../core/layout.js';
import { t } from '../core/i18n.js';
import * as auth from '../core/auth.js';
import { api, friendlyError } from '../core/api.js';
import { $, esc, setBusy } from '../core/ui.js';
import { validateValues, showErrors, apiErrorsToMap } from '../core/validators.js';

await initPublic();

const params = new URLSearchParams(location.search);
const alertBox = $('#form-alert');
const showAlert = (key, type = 'info') => { alertBox.innerHTML = `<p class="alert alert-${type}" role="alert">${esc(t(key))}</p>`; };
const reason = params.get('reason');
if (reason === 'expired') showAlert('errors.TOKEN_EXPIRED', 'error');
else if (reason === 'login') showAlert('login.required');

function destination(u) {
  const next = params.get('next');
  if (next && /^[\w/.-]+\.html(\?.*)?$/.test(decodeURIComponent(next))) return decodeURIComponent(next);
  return auth.STAFF.includes(u.perfil) ? 'erp/index.html' : 'index.html';
}

$('#demo-accounts').addEventListener('click', (e) => {
  const b = e.target.closest('[data-demo]');
  if (!b) return;
  const [email, senha] = b.dataset.demo.split('|');
  $('#l-email').value = email;
  $('#l-senha').value = senha;
});

$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const values = Object.fromEntries(new FormData(form));
  if (!showErrors(form, validateValues(values, { email: { required: true, type: 'email' }, senha: { required: true } }))) return;
  const btn = form.querySelector('[type=submit]');
  setBusy(btn, true);
  alertBox.innerHTML = '';
  try {
    const session = await api.post('/auth/login', values);
    auth.saveSession(session);
    sessionStorage.setItem('ra.flash', 'login.welcome');
    location.href = destination(session.usuario);
  } catch (err) {
    setBusy(btn, false);
    if (err.details?.length) showErrors(form, apiErrorsToMap(err));
    alertBox.innerHTML = `<p class="alert alert-error" role="alert">${esc(friendlyError(err))}</p>`;
  }
});
