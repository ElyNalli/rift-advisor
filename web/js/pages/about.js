/** Sobre + formulário de contato (validação no front-end). */
import { initPublic } from '../core/layout.js';
import { t } from '../core/i18n.js';
import { $, esc, toast, setBusy } from '../core/ui.js';
import { validateValues, showErrors } from '../core/validators.js';

await initPublic();

const SUBJECTS = ['duvida', 'sugestao', 'parceria', 'erro'];
function fillSubjects() {
  const sel = $('#c-assunto');
  const v = sel.value;
  sel.innerHTML = `<option value="">${esc(t('common.select'))}</option>` + SUBJECTS.map((s) => `<option value="${s}">${esc(t(`contact.subjects.${s}`))}</option>`).join('');
  sel.value = v;
}
fillSubjects();
document.addEventListener('langchange', fillSubjects);

$('#contact-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const form = e.target;
  const values = Object.fromEntries(new FormData(form));
  const ok = showErrors(form, validateValues(values, {
    nome: { required: true, minLength: 3, maxLength: 120 },
    email: { required: true, type: 'email' },
    assunto: { required: true },
    mensagem: { required: true, minLength: 10, maxLength: 1000 },
  }));
  if (!ok) return;
  const btn = form.querySelector('[type=submit]');
  setBusy(btn, true);
  // Demonstração: o envio é simulado (não há endpoint de e-mail na API).
  setTimeout(() => { setBusy(btn, false); form.reset(); toast(t('contact.sent'), 'success'); }, 700);
});
