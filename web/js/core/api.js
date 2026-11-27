/**
 * Cliente HTTP da API REST (fetch assíncrono).
 * - Envia o token JWT e o idioma (Accept-Language) em toda requisição.
 * - Mostra a barra de carregamento global enquanto houver requisições pendentes.
 * - Trata API fora do ar, sessão expirada (401), permissão (403), 404 e validação (400).
 */
import { API_URL } from '../config.js';
import * as auth from './auth.js';
import { getLang, t } from './i18n.js';

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message || code);
    Object.assign(this, { status, code, details: details || [] });
  }
}

let pending = 0;
function loading(delta) {
  pending = Math.max(0, pending + delta);
  let bar = document.querySelector('.loading-bar');
  if (!bar) { bar = document.createElement('div'); bar.className = 'loading-bar'; bar.setAttribute('aria-hidden', 'true'); document.body.prepend(bar); }
  if (pending > 0) { bar.classList.remove('done'); requestAnimationFrame(() => bar.classList.add('active')); document.body.setAttribute('aria-busy', 'true'); }
  else { bar.classList.remove('active'); bar.classList.add('done'); document.body.removeAttribute('aria-busy'); }
}

export async function request(path, { method = 'GET', body, authRequired = false, timeout = 15000 } = {}) {
  const headers = { Accept: 'application/json', 'Accept-Language': getLang() };
  const tk = auth.token();
  if (tk) headers.Authorization = `Bearer ${tk}`;
  else if (authRequired) { auth.goLogin('login'); throw new ApiError(401, 'TOKEN_MISSING', t('errors.TOKEN_MISSING')); }
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  loading(+1);
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined, signal: ctrl.signal });
  } catch (e) {
    throw new ApiError(0, e.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK', t(e.name === 'AbortError' ? 'errors.TIMEOUT' : 'errors.NETWORK'));
  } finally {
    clearTimeout(timer);
    loading(-1);
  }

  if (res.status === 204) return null;
  let data = null;
  try { data = await res.json(); } catch { /* resposta sem corpo */ }

  if (!res.ok) {
    const err = data && data.error ? data.error : {};
    const apiErr = new ApiError(res.status, err.code || `HTTP_${res.status}`, err.message || t('errors.INTERNAL_ERROR'), err.details);
    if (res.status === 401 && ['TOKEN_EXPIRED', 'TOKEN_INVALID'].includes(apiErr.code) && tk) {
      auth.logout();
      auth.goLogin('expired');
    }
    throw apiErr;
  }
  return data;
}

export const api = {
  get: (p, o) => request(p, { ...o, method: 'GET' }),
  post: (p, body, o) => request(p, { ...o, method: 'POST', body }),
  put: (p, body, o) => request(p, { ...o, method: 'PUT', body }),
  del: (p, o) => request(p, { ...o, method: 'DELETE' }),
};

/** Mensagem amigável para qualquer erro da API */
export function friendlyError(err) {
  if (!(err instanceof ApiError)) return t('errors.UNEXPECTED');
  if (err.code === 'NETWORK') return t('errors.NETWORK');
  if (err.status === 404 && err.code === 'ROUTE_NOT_FOUND') return t('errors.ROUTE_NOT_FOUND');
  return err.message;
}

export const qs = (obj) => {
  const p = new URLSearchParams();
  Object.entries(obj).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') p.set(k, v); });
  const s = p.toString();
  return s ? `?${s}` : '';
};
