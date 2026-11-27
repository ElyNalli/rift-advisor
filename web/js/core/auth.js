/** Sessão do usuário (token JWT guardado no localStorage). */
const KEY = 'ra.session';
export const STAFF = ['admin', 'editor', 'financeiro'];

export function getSession() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && new Date(s.expiresAt) > new Date()) return s;
    if (s) localStorage.removeItem(KEY);
  } catch { /* sessão corrompida */ }
  return null;
}
export const isLoggedIn = () => Boolean(getSession());
export const user = () => getSession()?.usuario || null;
export const token = () => getSession()?.token || null;
export const isStaff = () => STAFF.includes(user()?.perfil);
export const saveSession = (s) => localStorage.setItem(KEY, JSON.stringify(s));
export const logout = () => localStorage.removeItem(KEY);

/** Caminho relativo até a raiz do site (páginas do ERP ficam em /erp) */
export const root = () => (location.pathname.includes('/erp/') ? '../' : './');

export function goLogin(reason) {
  const parts = location.pathname.split('/');
  const file = parts.pop() || 'index.html';
  const next = encodeURIComponent((parts.pop() === 'erp' ? 'erp/' : '') + file + location.search);
  location.href = `${root()}login.html?next=${next}${reason ? `&reason=${reason}` : ''}`;
}

/** Para páginas do ERP: exige login e um dos perfis permitidos */
export function requireRole(perfis) {
  const u = user();
  if (!u) { goLogin('login'); return false; }
  if (!perfis.includes(u.perfil)) { location.href = `${root()}index.html?reason=forbidden`; return false; }
  return true;
}
