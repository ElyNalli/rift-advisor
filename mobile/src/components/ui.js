/** Componentes de interface reutilizáveis (tema preto e dourado). */
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import NetInfo from '@react-native-community/netinfo';
import { useTranslation } from 'react-i18next';
import { colors } from '../theme';
import { fmt } from '../i18n';

export function Button({ title, onPress, variant = 'default', disabled, loading, style, accessibilityLabel }) {
  const v = styles[`btn_${variant}`] || {};
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [styles.btn, v, (disabled || loading) && { opacity: 0.5 }, pressed && { opacity: 0.8 }, style]}
    >
      {loading ? <ActivityIndicator color={variant === 'primary' ? '#000' : colors.gold} /> : (
        <Text style={[styles.btnText, variant === 'primary' && { color: '#0a0a0a' }, variant === 'danger' && { color: '#ffd6dc' }]}>{title}</Text>
      )}
    </Pressable>
  );
}

export const Panel = ({ children, style }) => <View style={[styles.panel, style]}>{children}</View>;
export const Title = ({ children, style }) => <Text style={[styles.title, style]} accessibilityRole="header">{children}</Text>;
export const Subtitle = ({ children, style }) => <Text style={[styles.subtitle, style]}>{children}</Text>;
export const Muted = ({ children, style }) => <Text style={[styles.muted, style]}>{children}</Text>;

export function Loading({ text }) {
  const { t } = useTranslation();
  return (
    <View style={styles.center} accessibilityLiveRegion="polite">
      <ActivityIndicator size="large" color={colors.gold} />
      <Muted style={{ marginTop: 12 }}>{text || t('common.loading')}</Muted>
    </View>
  );
}

export function ErrorView({ message, onRetry }) {
  const { t } = useTranslation();
  return (
    <View style={styles.center} accessibilityRole="alert">
      <Text style={[styles.title, { color: colors.danger }]}>{t('errors.title')}</Text>
      <Text style={[styles.text, { textAlign: 'center', marginVertical: 12 }]}>{message}</Text>
      {onRetry && <Button title={t('common.retry')} onPress={onRetry} />}
    </View>
  );
}

/** Faixa exibida quando o aparelho fica sem internet */
export function OfflineBanner() {
  const { t } = useTranslation();
  const [offline, setOffline] = useState(false);
  useEffect(() => NetInfo.addEventListener((s) => setOffline(s.isConnected === false)), []);
  if (!offline) return null;
  return <View style={styles.offline} accessibilityLiveRegion="assertive"><Text style={styles.offlineText}>⚠ {t('offline.banner')}</Text></View>;
}

export function CachedNotice({ cachedAt }) {
  const { t } = useTranslation();
  if (!cachedAt) return null;
  return (
    <View style={styles.notice}>
      <Text style={styles.noticeText}>{t('offline.cached')} {t('offline.cachedAt', { date: fmt.dateTime(cachedAt) })}</Text>
    </View>
  );
}

/** Imagem do campeão/item com iniciais douradas se não carregar */
export function Avatar({ uri, name = '?', size = 48, round = false, border = colors.goldDark }) {
  const [failed, setFailed] = useState(!uri);
  const radius = round ? size / 2 : 4;
  const initials = name.replace(/[^A-Za-zÀ-ÿ ]/g, '').split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();
  return (
    <View style={{ width: size, height: size, borderRadius: radius, borderWidth: 1, borderColor: border, overflow: 'hidden', backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' }}>
      {failed ? <Text style={{ color: colors.gold, fontFamily: 'serif', fontSize: size * 0.32 }}>{initials}</Text> : (
        <Image source={{ uri }} style={{ width: size, height: size }} contentFit="cover" cachePolicy="disk" onError={() => setFailed(true)} accessibilityIgnoresInvertColors />
      )}
    </View>
  );
}

export function Chip({ label, onPress, onRemove, uri, active, dashed }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      style={[styles.chip, active && styles.chipActive, dashed && { borderStyle: 'dashed' }]}
    >
      {uri !== undefined && <Avatar uri={uri} name={label} size={24} round />}
      <Text style={[styles.chipText, active && { color: colors.goldLight }]}>{label}</Text>
      {onRemove && <Pressable onPress={onRemove} hitSlop={10} accessibilityLabel={`× ${label}`}><Text style={{ color: colors.danger, fontSize: 16, marginLeft: 2 }}>×</Text></Pressable>}
    </Pressable>
  );
}

export function IconTile({ uri, name, size = 44, round }) {
  return (
    <View style={{ width: size + 24, alignItems: 'center', marginRight: 6, marginBottom: 8 }}>
      <Avatar uri={uri} name={name} size={size} round={round} />
      <Text style={styles.tileText} numberOfLines={2}>{name}</Text>
    </View>
  );
}

export const styles = StyleSheet.create({
  btn: { minHeight: 46, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.gold, backgroundColor: '#15191e', borderRadius: 2 },
  btn_primary: { backgroundColor: colors.gold, borderColor: colors.goldLight },
  btn_ghost: { backgroundColor: 'transparent', borderColor: colors.lineStrong },
  btn_danger: { backgroundColor: '#2a0e14', borderColor: colors.danger },
  btnText: { color: colors.goldLight, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', fontSize: 13 },
  panel: { backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.line, borderRadius: 6, padding: 14, marginBottom: 12 },
  title: { color: colors.goldLight, fontFamily: 'serif', fontSize: 20, fontWeight: '700', letterSpacing: 0.5, marginBottom: 8 },
  subtitle: { color: colors.gold, fontSize: 13, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginTop: 10, marginBottom: 6 },
  text: { color: colors.text, fontSize: 15, lineHeight: 21 },
  muted: { color: colors.muted, fontSize: 13 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  offline: { backgroundColor: colors.danger, paddingVertical: 6, alignItems: 'center' },
  offlineText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  notice: { borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: 'rgba(200,170,110,0.08)', padding: 10, marginBottom: 12, borderRadius: 4 },
  noticeText: { color: colors.goldLight, fontSize: 12 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: colors.lineStrong, borderRadius: 20, paddingVertical: 5, paddingHorizontal: 10, marginRight: 8, marginBottom: 8, backgroundColor: colors.panel },
  chipActive: { borderColor: colors.gold, backgroundColor: 'rgba(200,170,110,0.18)' },
  chipText: { color: colors.text, fontSize: 13, fontWeight: '600' },
  tileText: { color: colors.text, fontSize: 11, textAlign: 'center', marginTop: 4 },
  input: { borderWidth: 1, borderColor: colors.line, backgroundColor: '#07090c', color: colors.goldLight, paddingHorizontal: 12, paddingVertical: 11, fontSize: 15, borderRadius: 2 },
  label: { color: colors.gold, fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6, marginTop: 12 },
  error: { color: '#ff8a9b', fontSize: 12, marginTop: 4 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start' },
});
