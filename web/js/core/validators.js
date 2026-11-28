/** Validação no front-end (campos obrigatórios, e-mail, CPF, CNPJ, CEP, datas) e máscaras. */
import { t } from './i18n.js';

export const onlyDigits = (v) => String(v || '').replace(/\D/g, '');
export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
export function isCPF(v) {
  const c = onlyDigits(v);
  if (c.length !== 11 || /^(\d)\1{10}$/.test(c)) return false;
  const dv = (n) => { let s = 0; for (let i = 0; i < n; i++) s += +c[i] * (n + 1 - i); const r = (s * 10) % 11; return r === 10 ? 0 : r; };
  return dv(9) === +c[9] && dv(10) === +c[10];
}
export function isCNPJ(v) {
  const c = onlyDigits(v);
  if (c.length !== 14 || /^(\d)\1{13}$/.test(c)) return false;
  const dv = (n) => { const w = n === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]; const s = w.reduce((a, x, i) => a + +c[i] * x, 0) % 11; return s < 2 ? 0 : 11 - s; };
  return dv(12) === +c[12] && dv(13) === +c[13];
}
export const isCEP = (v) => onlyDigits(v).length === 8;

export const masks = {
  cpf: (v) => onlyDigits(v).slice(0, 11).replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2'),
  cnpj: (v) => onlyDigits(v).slice(0, 14).replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d)/, '$1-$2'),
  cep: (v) => onlyDigits(v).slice(0, 8).replace(/(\d{5})(\d)/, '$1-$2'),
  phone: (v) => { const d = onlyDigits(v).slice(0, 11); return d.length > 10 ? d.replace(/(\d{2})(\d{5})(\d{0,4})/, '($1) $2-$3') : d.replace(/(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3').replace(/-$/, ''); },
  uf: (v) => String(v).replace(/[^a-z]/gi, '').slice(0, 2).toUpperCase(),
};

/** Liga máscaras aos inputs com data-mask="cpf|cnpj|cep|phone|uf" */
export function bindMasks(root) {
  root.querySelectorAll('[data-mask]').forEach((el) => {
    el.addEventListener('input', () => { el.value = masks[el.dataset.mask](el.value); });
  });
}

/**
 * Regras: { campo: { required, type: 'email|cpf|cnpj|cep|date|int|number|phone', min, max, minLength, maxLength, past, match } }
 * Retorna { campo: 'mensagem traduzida' }
 */
export function validateValues(values, rules) {
  const errors = {};
  for (const [field, r] of Object.entries(rules)) {
    const v = values[field];
    const label = t(`fields.${field}`);
    const empty = v === undefined || v === null || String(v).trim() === '';
    if (empty) { if (r.required) errors[field] = t('validation.REQUIRED', { field: label }); continue; }
    const s = String(v).trim();
    if (r.type === 'email' && !isEmail(s)) errors[field] = t('validation.INVALID_EMAIL');
    else if (r.type === 'cpf' && !isCPF(s)) errors[field] = t('validation.INVALID_CPF');
    else if (r.type === 'cnpj' && !isCNPJ(s)) errors[field] = t('validation.INVALID_CNPJ');
    else if (r.type === 'cep' && !isCEP(s)) errors[field] = t('validation.INVALID_CEP');
    else if (r.type === 'phone' && ![10, 11].includes(onlyDigits(s).length)) errors[field] = t('validation.INVALID_PHONE');
    else if (r.type === 'date' && Number.isNaN(Date.parse(s))) errors[field] = t('validation.INVALID_DATE');
    else if (r.type === 'date' && r.past && s > new Date().toISOString().slice(0, 10)) errors[field] = t('validation.DATE_IN_FUTURE');
    else if ((r.type === 'int' || r.type === 'number') && Number.isNaN(Number(s.replace(',', '.')))) errors[field] = t('validation.INVALID_NUMBER', { field: label });
    else if (r.type === 'int' && !Number.isInteger(Number(s))) errors[field] = t('validation.INVALID_INTEGER', { field: label });
    else if (r.min !== undefined && Number(s.replace(',', '.')) < r.min) errors[field] = t('validation.MIN_VALUE', { field: label, min: r.min });
    else if (r.max !== undefined && Number(s.replace(',', '.')) > r.max) errors[field] = t('validation.MAX_VALUE', { field: label, max: r.max });
    else if (r.minLength && s.length < r.minLength) errors[field] = t('validation.MIN_LENGTH', { field: label, min: r.minLength });
    else if (r.maxLength && s.length > r.maxLength) errors[field] = t('validation.MAX_LENGTH', { field: label, max: r.maxLength });
    else if (r.pattern && !r.pattern.test(s)) errors[field] = t(r.patternMessage);
    else if (r.match && s !== String(values[r.match] || '')) errors[field] = t('validation.PASSWORD_MATCH');
  }
  return errors;
}

/** Mostra/limpa erros nos campos (.field > .error) */
export function showErrors(form, errors) {
  form.querySelectorAll('.field').forEach((f) => { f.classList.remove('invalid'); const e = f.querySelector('.error'); if (e) e.textContent = ''; });
  form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
  let first = null;
  for (const [field, msg] of Object.entries(errors)) {
    const input = form.querySelector(`[name="${field}"]`);
    const wrap = input?.closest('.field') || form.querySelector(`[data-field="${field}"]`);
    if (!wrap) continue;
    wrap.classList.add('invalid');
    input?.setAttribute('aria-invalid', 'true');
    const box = wrap.querySelector('.error');
    if (box) box.textContent = msg;
    first = first || input;
  }
  first?.focus();
  return Object.keys(errors).length === 0;
}

/** Converte os erros devolvidos pela API (details[]) para o formato {campo: mensagem} */
export const apiErrorsToMap = (err) => Object.fromEntries((err.details || []).map((d) => [
  d.field,
  // Se a API devolver só a chave (ex.: "validation.EMAIL_IN_USE"), usa a mensagem geral do erro
  !d.message || /^[a-z]+\.[A-Z_]+$/.test(d.message) ? err.message : d.message,
]));

/** ViaCEP (API pública): preenche cidade/UF a partir do CEP */
export async function lookupCep(cep) {
  const d = onlyDigits(cep);
  if (d.length !== 8) return null;
  const res = await fetch(`https://viacep.com.br/ws/${d}/json/`);
  const data = await res.json();
  return data.erro ? null : data;
}
