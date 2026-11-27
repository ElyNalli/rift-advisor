/**
 * Internacionalização do site (i18n).
 * - Textos ficam em /i18n/<idioma>.json (nenhum texto fixo nas páginas).
 * - Escolha salva no localStorage ('ra.lang') e mantida entre páginas.
 * - Datas, números e moeda formatados com a API Intl conforme o idioma.
 */
export const LANGS = [
  { code: 'pt-BR', label: 'Português (BR)', short: 'PT' },
  { code: 'en-US', label: 'English (US)', short: 'EN' },
  { code: 'es-ES', label: 'Español (ES)', short: 'ES' },
];
const STORAGE_KEY = 'ra.lang';
const base = new URL('../../i18n/', import.meta.url);
let dict = {};
let current = null;

function detect() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (LANGS.some((l) => l.code === saved)) return saved;
  const nav = (navigator.languages || [navigator.language || 'pt-BR']).map((l) => l.toLowerCase());
  for (const n of nav) {
    const found = LANGS.find((l) => n.startsWith(l.code.slice(0, 2).toLowerCase()));
    if (found) return found.code;
  }
  return 'pt-BR';
}

export const getLang = () => current || detect();

async function load(code) {
  const res = await fetch(new URL(`${code}.json`, base));
  dict = await res.json();
  current = code;
}

const lookup = (key) => key.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), dict);

/** t('chave.sub', {param}) — devolve o texto traduzido */
export function t(key, params = {}) {
  const v = lookup(key);
  if (v === undefined) return key;
  if (typeof v !== 'string') return v;
  return v.replace(/\{(\w+)\}/g, (_, p) => (params[p] !== undefined ? params[p] : ''));
}
export const has = (key) => lookup(key) !== undefined;

/** Aplica as traduções em todos os elementos marcados com data-i18n* */
export function apply(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
  root.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });
  root.querySelectorAll('[data-i18n-aria-label]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAriaLabel)); });
  root.querySelectorAll('[data-i18n-alt]').forEach((el) => { el.alt = t(el.dataset.i18nAlt); });
  if (root === document) {
    document.documentElement.lang = current;
    const titleKey = document.querySelector('title')?.dataset.i18n;
    if (titleKey) document.title = `${t(titleKey)} · ${t('app.name')}`;
  }
}

export async function init() {
  await load(detect());
  apply();
  document.documentElement.classList.remove('i18n-loading');
}

export async function setLang(code) {
  localStorage.setItem(STORAGE_KEY, code);
  await load(code);
  apply();
  document.dispatchEvent(new CustomEvent('langchange', { detail: code }));
}

/** Preenche um <select> de idiomas */
export function bindLangSelect(select) {
  if (!select) return;
  select.innerHTML = LANGS.map((l) => `<option value="${l.code}">${l.short} · ${l.label}</option>`).join('');
  select.value = getLang();
  select.addEventListener('change', () => setLang(select.value));
}

/* ------------------- formatos regionais ------------------- */
const toDate = (v) => (v instanceof Date ? v : new Date(String(v).length === 10 ? `${v}T12:00:00` : String(v).replace(' ', 'T') + (String(v).includes('Z') || String(v).length === 10 ? '' : 'Z')));

export const fmt = {
  date(v) { return v ? new Intl.DateTimeFormat(getLang(), { dateStyle: 'short' }).format(toDate(v)) : '—'; },
  dateLong(v) { return v ? new Intl.DateTimeFormat(getLang(), { dateStyle: 'long' }).format(toDate(v)) : '—'; },
  dateTime(v) { return v ? new Intl.DateTimeFormat(getLang(), { dateStyle: 'short', timeStyle: 'short' }).format(toDate(v)) : '—'; },
  number(n, digits = 0) { return n === null || n === undefined ? '—' : new Intl.NumberFormat(getLang(), { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n); },
  percent(n) { return new Intl.NumberFormat(getLang(), { style: 'percent', maximumFractionDigits: 1 }).format(n / 100); },
  /** Valores são guardados em BRL; convertidos pela cotação de referência definida em cada arquivo de idioma */
  currency(valueBRL) {
    if (valueBRL === null || valueBRL === undefined) return '—';
    const { code, rate } = t('meta.currency');
    return new Intl.NumberFormat(getLang(), { style: 'currency', currency: code }).format(valueBRL * rate);
  },
  /** Exemplo de data no formato local (usado em placeholders) */
  datePattern() {
    return new Intl.DateTimeFormat(getLang()).formatToParts(new Date(2026, 9, 26))
      .map((p) => (p.type === 'day' ? 'dd' : p.type === 'month' ? 'mm' : p.type === 'year' ? 'aaaa' : p.value)).join('');
  },
};
