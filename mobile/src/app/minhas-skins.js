/** Minhas skins: coleção do jogador (FlatList em grade, com cache offline). */
import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, Text, View } from 'react-native';
import { Stack, useFocusEffect } from 'expo-router';
import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { getCached } from '../services/api';
import { fmt } from '../i18n';
import { CachedNotice, ErrorView, Loading, Muted, Panel } from '../components/ui';
import { colors } from '../theme';

export default function MySkins() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [cachedAt, setCachedAt] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const r = await getCached('/loja/minhas-skins', `myskins.${user?.id}`);
      setData(r.data.data);
      setCachedAt(r.fromCache ? r.cachedAt : null);
    } catch (err) { setError(err.message); }
  }, [user, i18n.language]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (error && !data) return <ErrorView message={error} onRetry={load} />;
  if (!data) return <Loading />;
  const total = data.reduce((s, x) => s + x.venda.valorPago, 0);

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: t('mySkins.title') }} />
      <FlatList
        data={data}
        numColumns={2}
        keyExtractor={(s) => `${s.venda.id}-${s.id}`}
        contentContainerStyle={{ padding: 12 }}
        columnWrapperStyle={{ gap: 12 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={colors.gold} colors={[colors.gold]} />}
        ListHeaderComponent={<View><CachedNotice cachedAt={cachedAt} />{data.length > 0 && <Muted style={{ marginBottom: 12 }}>{t('mySkins.count', { count: fmt.number(data.length), total: fmt.currency(total) })}</Muted>}</View>}
        ListEmptyComponent={<Panel><Muted>{t('mySkins.empty')}</Muted></Panel>}
        renderItem={({ item: s }) => (
          <View style={{ flex: 1, marginBottom: 12, borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.panel }}>
            <Image source={{ uri: s.imagem.loading }} style={{ width: '100%', height: 200, backgroundColor: '#000' }} contentFit="cover" contentPosition="top" cachePolicy="disk" accessibilityLabel={s.nome} />
            <View style={{ padding: 8, gap: 3 }}>
              <Text style={{ color: colors.goldLight, fontWeight: '700' }} numberOfLines={1}>{s.nome}</Text>
              <Text style={{ color: colors.gold, fontSize: 11 }}>{t(`rarities.${s.raridade}`)}</Text>
              <Text style={{ color: colors.text, fontSize: 11, fontStyle: 'italic' }} numberOfLines={3}>“{s.bonus}”</Text>
              <Text style={{ color: colors.muted, fontSize: 11 }}>{t('mySkins.order', { id: s.venda.id, date: fmt.date(s.venda.data) })}</Text>
              <Text style={{ color: colors.text, fontSize: 12 }}>{fmt.currency(s.venda.valorPago)} · {t(`shop.method.${s.venda.pagamento}`)}</Text>
              <Text style={{ color: s.venda.status === 'PAGA' ? colors.success : '#e9a23b', fontSize: 11, fontWeight: '700' }}>
                {t(s.venda.status === 'PAGA' ? 'mySkins.paid' : 'mySkins.awaiting')}
              </Text>
            </View>
          </View>
        )}
      />
    </View>
  );
}
