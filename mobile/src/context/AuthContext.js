/** Estado de autenticação compartilhado entre as telas. */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { router } from 'expo-router';
import { api, setUnauthorizedHandler } from '../services/api';
import { getSession, saveSession, clearSession } from '../services/storage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    getSession().then((s) => { setSession(s); setReady(true); });
    setUnauthorizedHandler(() => { setSession(null); router.replace('/login?expired=1'); });
  }, []);

  const login = useCallback(async (email, senha) => {
    const s = await api.post('/auth/login', { email, senha });
    await saveSession(s);
    setSession(s);
    return s;
  }, []);

  const logout = useCallback(async () => {
    await clearSession();
    setSession(null);
  }, []);

  const value = useMemo(() => ({ session, user: session?.usuario || null, ready, login, logout }), [session, ready, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
