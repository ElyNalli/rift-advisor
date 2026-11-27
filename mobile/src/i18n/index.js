/**
 * Internacionalização do app: i18next + expo-localization.
 * - Detecta automaticamente o idioma do aparelho (getLocales()).
 * - Permite troca manual nas Configurações (salva no AsyncStorage).
 */
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ptBR from './pt-BR.json';
import enUS from './en-US.json';
import esES from './es-ES.json';

export const LANGUAGES = [
  { code: 'pt-BR', label: 'Português (Brasil)' },
  { code: 'en-US', label: 'English (US)' },
  { code: 'es-ES', label: 'Español (España)' },
];
const KEY = 'ra.lang';

/** Idioma do aparelho, mapeado para um dos suportados */
export function deviceLanguage() {
  const tag = (getLocales()[0]?.languageTag || 'pt-BR').toLowerCase();
  if (tag.startsWith('en')) return 'en-US';
  if (tag.startsWith('es')) return 'es-ES';
  return 'pt-BR';
}

i18n.use(initReactI18next).init({
  resources: { 'pt-BR': { translation: ptBR }, 'en-US': { translation: enUS }, 'es-ES': { translation: esES } },
  lng: deviceLanguage(),
  fallbackLng: 'pt-BR',
  interpolation: { escapeValue: false },
});

/** Carrega a preferência manual (se houver) */
export async function loadLanguagePreference() {
  const saved = await AsyncStorage.getItem(KEY);
  const lang = saved && saved !== 'auto' ? saved : deviceLanguage();
  if (i18n.language !== lang) await i18n.changeLanguage(lang);
  return saved || 'auto';
}

/** 'auto' segue o aparelho; ou um código fixo */
export async function setLanguagePreference(pref) {
  await AsyncStorage.setItem(KEY, pref);
  await i18n.changeLanguage(pref === 'auto' ? deviceLanguage() : pref);
}

/** Formatação regional (datas, números, moeda) conforme o idioma ativo */
// valores guardados em BRL; convertidos por cotação de referência (mesma do site)
const CURRENCY = { 'pt-BR': ['BRL', 1], 'en-US': ['USD', 0.19], 'es-ES': ['EUR', 0.16] };
const toDate = (v) => (v instanceof Date ? v : new Date(String(v).length === 10 ? `${v}T12:00:00` : `${String(v).replace(' ', 'T')}Z`));
export const fmt = {
  date: (v) => (v ? new Intl.DateTimeFormat(i18n.language, { dateStyle: 'short' }).format(toDate(v)) : '—'),
  dateTime: (v) => (v ? new Intl.DateTimeFormat(i18n.language, { dateStyle: 'short', timeStyle: 'short' }).format(toDate(v)) : '—'),
  number: (n) => new Intl.NumberFormat(i18n.language).format(n),
  percent: (n) => new Intl.NumberFormat(i18n.language, { style: 'percent' }).format(n / 100),
  currency: (brl) => {
    const [code, rate] = CURRENCY[i18n.language] || CURRENCY['pt-BR'];
    return new Intl.NumberFormat(i18n.language, { style: 'currency', currency: code }).format(brl * rate);
  },
};

export default i18n;
