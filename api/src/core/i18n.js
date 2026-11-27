/**
 * Internacionalização da API: mensagens de erro, validação e textos gerados
 * pela análise. Idioma vem de ?lang=xx ou do cabeçalho Accept-Language.
 */
const SUPPORTED = ['pt-BR', 'en-US', 'es-ES'];
const DEFAULT_LANG = 'pt-BR';
const dictionaries = {
  'pt-BR': require('../i18n/pt-BR.json'),
  'en-US': require('../i18n/en-US.json'),
  'es-ES': require('../i18n/es-ES.json'),
};

function normalizeLang(raw) {
  if (!raw) return null;
  const v = String(raw).toLowerCase();
  if (v.startsWith('pt')) return 'pt-BR';
  if (v.startsWith('en')) return 'en-US';
  if (v.startsWith('es')) return 'es-ES';
  return null;
}

function langMiddleware(req, res, next) {
  const fromQuery = normalizeLang(req.query.lang);
  const fromHeader = (req.headers['accept-language'] || '')
    .split(',')
    .map((p) => normalizeLang(p.split(';')[0].trim()))
    .find(Boolean);
  req.lang = fromQuery || fromHeader || DEFAULT_LANG;
  res.setHeader('Content-Language', req.lang);
  next();
}

function lookup(dict, key) {
  return key.split('.').reduce((acc, k) => (acc && acc[k] !== undefined ? acc[k] : undefined), dict);
}

/** t('pt-BR', 'errors.NOT_FOUND', {name:'Ahri'}) */
function t(lang, key, params = {}) {
  let value = lookup(dictionaries[lang] || dictionaries[DEFAULT_LANG], key);
  if (value === undefined) value = lookup(dictionaries[DEFAULT_LANG], key);
  if (value === undefined) return key;
  if (typeof value !== 'string') return value;
  return value.replace(/\{(\w+)\}/g, (_, p) => (params[p] !== undefined ? params[p] : `{${p}}`));
}

/** Escolhe a coluna de texto certa de um registro {texto_pt, texto_en, texto_es}. */
function pickText(row, lang) {
  if (lang === 'en-US') return row.texto_en || row.texto_pt;
  if (lang === 'es-ES') return row.texto_es || row.texto_en || row.texto_pt;
  return row.texto_pt;
}

module.exports = { SUPPORTED, DEFAULT_LANG, langMiddleware, t, pickText, normalizeLang };
