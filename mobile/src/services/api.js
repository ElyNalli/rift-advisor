/**
 * Cliente da API REST (fetch assíncrono — nunca trava a interface).
 * - Envia Authorization: Bearer <token> e Accept-Language.
 * - Verifica a conexão (NetInfo) e trata timeout, API fora do ar, 401 (sessão expirada) e erros de validação.
 * - Endereço da API: definido nas Configurações ou deduzido do IP do computador que roda o Expo.
 */
import Constants from 'expo-constants';
import NetInfo from '@react-native-community/netinfo';
import i18n from '../i18n';
import { getSession, clearSession, getSetting, setSetting, cacheGet, cacheSet } from './storage';

export class ApiError extends Error {
  constructor(status, code, message, details = []) { super(message); Object.assign(this, { status, code, details }); }
}

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

/** IP do computador de desenvolvimento (o mesmo que serve o Metro/Expo) */
export function defaultApiUrl() {
  const host = (Constants.expoConfig?.hostUri || '').split(':')[0];
  const port = Constants.expoConfig?.extra?.apiPort || 3000;
  return host ? `http://${host}:${port}/api` : `http://localhost:${port}/api`;
}
export async function getApiUrl() { return (await getSetting('apiUrl')) || defaultApiUrl(); }
export const setApiUrl = (url) => setSetting('apiUrl', url.replace(/\/+$/, ''));

export async function request(path, { method = 'GET', body, timeout = 12000 } = {}) {
  const net = await NetInfo.fetch();
  if (net.isConnected === false) throw new ApiError(0, 'OFFLINE', i18n.t('errors.OFFLINE'));

  const session = await getSession();
  const headers = { Accept: 'application/json', 'Accept-Language': i18n.language };
  if (session) headers.Authorization = `Bearer ${session.token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  let res;
  try {
    res = await fetch(`${await getApiUrl()}${path}`, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined, signal: ctrl.signal });
  } catch (e) {
    throw new ApiError(0, e.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK', i18n.t(e.name === 'AbortError' ? 'errors.TIMEOUT' : 'errors.NETWORK'));
  } finally {
    clearTimeout(timer);
  }
  if (res.status === 204) return null;
  let data = null;
  try { data = await res.json(); } catch { /* sem corpo */ }
  if (!res.ok) {
    const err = data?.error || {};
    if (res.status === 401 && session && ['TOKEN_EXPIRED', 'TOKEN_INVALID'].includes(err.code)) {
      await clearSession();
      onUnauthorized();
      throw new ApiError(401, err.code, i18n.t('errors.SESSION'));
    }
    throw new ApiError(res.status, err.code || `HTTP_${res.status}`, err.message || i18n.t('errors.UNEXPECTED'), err.details);
  }
  return data;
}

/**
 * GET com cache offline: se a rede/API falhar, devolve o último resultado salvo
 * no aparelho (com fromCache=true). Diferencial: consulta offline.
 */
export async function getCached(path, cacheKey) {
  const key = `${i18n.language}.${cacheKey || path}`;
  try {
    const data = await request(path);
    await cacheSet(key, data);
    return { data, fromCache: false };
  } catch (err) {
    if (['OFFLINE', 'NETWORK', 'TIMEOUT'].includes(err.code)) {
      const cached = await cacheGet(key);
      if (cached) return { data: cached.data, fromCache: true, cachedAt: cached.at };
    }
    throw err;
  }
}

export const api = {
  get: (p) => request(p),
  post: (p, b) => request(p, { method: 'POST', body: b }),
  put: (p, b) => request(p, { method: 'PUT', body: b }),
  del: (p) => request(p, { method: 'DELETE' }),
};

export const qs = (o) => {
  const s = Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
  return s ? `?${s}` : '';
};
