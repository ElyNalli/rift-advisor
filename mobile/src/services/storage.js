/**
 * Armazenamento local:
 * - Sessão/token JWT no SecureStore (Keychain no iOS / Keystore no Android) — armazenamento seguro.
 * - Cache de dados e preferências no AsyncStorage (para consulta offline).
 */
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const SESSION_KEY = 'ra.session';
// SecureStore só existe em Android/iOS; na versão web (npm run web) usa o AsyncStorage.
const secure = Platform.OS === 'web'
  ? { getItemAsync: (k) => AsyncStorage.getItem(k), setItemAsync: (k, v) => AsyncStorage.setItem(k, v), deleteItemAsync: (k) => AsyncStorage.removeItem(k) }
  : SecureStore;

export async function getSession() {
  try {
    const raw = await secure.getItemAsync(SESSION_KEY);
    const s = raw ? JSON.parse(raw) : null;
    if (s && new Date(s.expiresAt) > new Date()) return s;
    if (s) await secure.deleteItemAsync(SESSION_KEY);
  } catch { /* sem sessão */ }
  return null;
}
export const saveSession = (s) => secure.setItemAsync(SESSION_KEY, JSON.stringify(s));
export const clearSession = () => secure.deleteItemAsync(SESSION_KEY);

/** Cache offline com data de gravação */
export async function cacheSet(key, data) {
  try { await AsyncStorage.setItem(`ra.cache.${key}`, JSON.stringify({ at: new Date().toISOString(), data })); } catch { /* cheio */ }
}
export async function cacheGet(key) {
  try { const raw = await AsyncStorage.getItem(`ra.cache.${key}`); return raw ? JSON.parse(raw) : null; } catch { return null; }
}

export const getSetting = (k) => AsyncStorage.getItem(`ra.setting.${k}`);
export const setSetting = (k, v) => AsyncStorage.setItem(`ra.setting.${k}`, v);
