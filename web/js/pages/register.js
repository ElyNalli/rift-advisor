/** Cadastro de jogador (cria a conta e já faz login). */
import { initPublic } from '../core/layout.js';
import { t } from '../core/i18n.js';
import * as auth from '../core/auth.js';
import { api, friendlyError } from '../core/api.js';
import { $, esc, setBusy, ROLES, ELOS } from '../core/ui.js';
import { validateValues, showErrors, apiErrorsToMap } from '../core/validators.js';

await initPublic();

function fillSelects() {
  for (const [sel, list, ns] of [['#r-elo', ELOS, 'elos'], ['#r-rota', ROLES, 'roles']]) {
    const el = $(sel);
    const v = el.value;
    el.innerHTML = `<option value="">${esc(t('common.select'))}</option>` + list.map((x) => `<option value="${x}">${esc(t(`${ns}.${x}`))}</option>`).join('');
    el.value = v;
  }
}
fillSelects();
$('#r-nasc').max = new Date().toISOString().slice(0, 10);
document.addEventListener('langchange', fillSelects);

$('#register-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const values = Object.fromEntries(new FormData(form));
  const errors = validateValues(values, {
    nome: { required: true, minLength: 3, maxLength: 120 },
    email: { required: true, type: 'email' },
    senha: { required: true, minLength: 8, maxLength: 72, pattern: /^(?=.*[A-Za-z])(?=.*\d).+$/, patternMessage: 'validation.PASSWORD_WEAK' },
    confirmarSenha: { required: true, match: 'senha' },
    dataNascimento: { required: true, type: 'date', past: true },
    elo: { required: true },
    rotaPrincipal: { required: true },
  });
  if (!values.termos) errors.termos = t('validation.TERMS');
  if (!showErrors(form, errors)) return;
  const btn = form.querySelector('[type=submit]');
  setBusy(btn, true);
  $('#form-alert').innerHTML = '';
  try {
    const { confirmarSenha, termos, ...payload } = values;
    const session = await api.post('/auth/registrar', payload);
    auth.saveSession(session);
    sessionStorage.setItem('ra.flash', 'register.success');
    location.href = 'index.html';
  } catch (err) {
    setBusy(btn, false);
    if (err.details?.length) showErrors(form, apiErrorsToMap(err));
    $('#form-alert').innerHTML = `<p class="alert alert-error" role="alert">${esc(friendlyError(err))}</p>`;
  }
});
