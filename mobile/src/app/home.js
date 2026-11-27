/**
 * Home: pesquisa de campeões (FlatList) e, logo abaixo da busca,
 * as builds salvas do usuário (lista horizontal). Visitante não tem builds salvas.
 */
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, Text, TextInput, View } from 'react-native';
import { router, Stack, useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { getCached } from '../services/api';
import { fmt } from '../i18n';
import { Avatar, Button, CachedNotice, ErrorView, Loading, Muted, Panel, Subtitle, styles } from '../components/ui';
import { colors } from '../theme';

const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');

export default function Home() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const [champions, setChampions] = useState(null);
  const [patch, setPatch] = useState('');
  const [saved, setSaved] = useState([]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState(null);
  const [cachedAt, setCachedAt] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const champs = await getCached('/lol/campeoes?limit=200', 'champions');
      setChampions(champs.data.data);
      setPatch(champs.data.patch?.version || '');
      let cached = champs.fromCache ? champs.cachedAt : null;
      if (user) {
        const builds = await getCached('/me/builds?limit=50', `builds.${user.id}`);
        setSaved(builds.data.data);
        if (builds.fromCache) cached = builds.cachedAt;
      } else setSaved([]);
      setCachedAt(cached);
    } catch (err) {
      setError(err.message);
    }
  }, [user, i18n.language]);

  // recarrega ao voltar para a tela (ex.: depois de salvar uma build)
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const filtered = useMemo(() => {
    if (!champions) return [];
    const q = norm(query);
    return q ? champions.filter((c) => norm(c.name).includes(q) || norm(c.id).includes(q)) : champions;
  }, [champions, query]);

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const header = (
    <View>
      <TextInput
        style={[styles.input, { marginBottom: 12 }]}
        placeholder={t('home.searchPlaceholder')}
        placeholderTextColor={colors.muted}
        value={query}
        onChangeText={setQuery}
        accessibilityLabel={t('home.searchPlaceholder')}
        clearButtonMode="while-editing"
      />
      <CachedNotice cachedAt={cachedAt} />
      {!query && (
        <View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Subtitle>{t('home.saved')}</Subtitle>
            {user?.perfil === 'jogador' && (
              <Pressable onPress={() => router.push('/minhas-skins')} accessibilityRole="button" hitSlop={8}>
                <Text style={{ color: colors.gold, fontSize: 12, fontWeight: '700' }}>✦ {t('mySkins.title')}</Text>
              </Pressable>
            )}
          </View>
          {!user ? (
            <Panel><Muted>{t('home.savedGuest')}</Muted><Button title={t('home.login')} variant="ghost" style={{ marginTop: 10 }} onPress={() => router.push('/login')} /></Panel>
          ) : saved.length === 0 ? (
            <Panel><Muted>{t('home.savedEmpty')}</Muted></Panel>
          ) : (
            <FlatList
              horizontal
              data={saved}
              keyExtractor={(b) => String(b.id)}
              showsHorizontalScrollIndicator={false}
              style={{ marginBottom: 8 }}
              renderItem={({ item: b }) => (
                <Pressable
                  onPress={() => router.push({ pathname: '/campeao/[id]', params: { id: b.campeaoId, rota: b.rota, inimigos: b.inimigos.join(','), build: b.id } })}
                  onLongPress={() => router.push({ pathname: '/build-form', params: { id: b.id } })}
                  accessibilityRole="button"
                  accessibilityHint={t('form.editTitle')}
                  style={{ width: 210, marginRight: 10, backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.lineStrong, borderRadius: 6, padding: 12 }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Avatar uri={b.campeao.image?.square} name={b.campeao.name} size={44} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.goldLight, fontWeight: '700' }} numberOfLines={1}>{b.nome}</Text>
                      <Text style={{ color: colors.gold, fontSize: 12 }}>{b.campeao.name} · {t(`roles.${b.rota}`)}</Text>
                    </View>
                  </View>
                  {b.inimigosDetalhe.length > 0 && (
                    <Text style={{ color: colors.muted, fontSize: 12, marginTop: 8 }} numberOfLines={1}>
                      {t('home.against', { names: b.inimigosDetalhe.map((e) => e.name).join(', ') })}
                    </Text>
                  )}
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
                    <Text style={{ color: colors.muted, fontSize: 11 }}>{fmt.date(b.atualizadoEm)}</Text>
                    <Pressable onPress={() => router.push({ pathname: '/build-form', params: { id: b.id } })} hitSlop={8} accessibilityRole="button">
                      <Text style={{ color: colors.gold, fontSize: 12, fontWeight: '700' }}>{t('common.edit')}</Text>
                    </Pressable>
                  </View>
                </Pressable>
              )}
            />
          )}
        </View>
      )}
      <Subtitle>{t('home.champions')}</Subtitle>
      {!!patch && <Muted style={{ marginBottom: 8 }}>{t('home.count', { count: fmt.number(filtered.length), patch })}</Muted>}
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{
        title: t('app.name'),
        headerRight: () => (
          <View style={{ flexDirection: 'row', gap: 18, alignItems: 'center' }}>
            {user?.perfil === 'jogador' && (
              <Pressable onPress={() => router.push('/minhas-skins')} hitSlop={12} accessibilityRole="button" accessibilityLabel={t('mySkins.title')}>
                <Text style={{ color: colors.gold, fontSize: 20 }}>✦</Text>
              </Pressable>
            )}
            <Pressable onPress={() => router.push('/configuracoes')} hitSlop={12} accessibilityRole="button" accessibilityLabel={t('settings.title')}>
              <Text style={{ color: colors.gold, fontSize: 22 }}>⚙</Text>
            </Pressable>
          </View>
        ),
      }} />
      {error && !champions ? <ErrorView message={error} onRetry={load} /> : !champions ? <Loading /> : (
        <FlatList
          data={filtered}
          keyExtractor={(c) => c.id}
          ListHeaderComponent={header}
          ListEmptyComponent={<Muted style={{ textAlign: 'center', marginTop: 20 }}>{t('home.noResults')}</Muted>}
          contentContainerStyle={{ padding: 16 }}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.gold} colors={[colors.gold]} />}
          initialNumToRender={20}
          renderItem={({ item: c }) => (
            <Pressable
              onPress={() => router.push({ pathname: '/campeao/[id]', params: { id: c.id } })}
              accessibilityRole="button"
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: 'rgba(200,170,110,0.08)', opacity: pressed ? 0.7 : 1 })}
            >
              <Avatar uri={c.image?.square} name={c.name} size={46} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.goldLight, fontSize: 16, fontWeight: '600' }}>{c.name}</Text>
                <Text style={{ color: colors.muted, fontSize: 12 }}>{c.tags.map((tg) => t(`tags.${tg}`)).join(' · ')}</Text>
              </View>
              {c.curated && <Text style={{ color: colors.gold, fontSize: 12 }} accessibilityLabel={t('home.curated')}>★</Text>}
              <Text style={{ color: colors.goldDark, fontSize: 20 }}>›</Text>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}
