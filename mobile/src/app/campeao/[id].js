/**
 * Detalhe/Análise: escolhe a rota e os inimigos e mostra runas, itens,
 * itens situacionais, dicas e alertas de confronto. Chamada assíncrona à API.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { getCached, qs } from '../../services/api';
import { Avatar, Button, CachedNotice, Chip, ErrorView, IconTile, Loading, Muted, Panel, Subtitle, Title, styles } from '../../components/ui';
import { colors } from '../../theme';
import SkinShop from '../../components/SkinShop';

const ROLES = ['TOP', 'JUNGLE', 'MID', 'ADC', 'SUPPORT'];
const MAX = 5;
const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');

export default function Analysis() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const params = useLocalSearchParams();
  const [champions, setChampions] = useState([]);
  const [role, setRole] = useState(params.rota ? String(params.rota) : '');
  const [enemies, setEnemies] = useState(params.inimigos ? String(params.inimigos).split(',').filter(Boolean).slice(0, MAX) : []);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [cachedAt, setCachedAt] = useState(null);
  const [picker, setPicker] = useState(false);
  const [search, setSearch] = useState('');
  const seq = useRef(0);
  const scrollRef = useRef(null);
  const [skinCount, setSkinCount] = useState(0);

  useEffect(() => {
    getCached('/lol/campeoes?limit=200', 'champions').then((r) => setChampions(r.data.data)).catch(() => {});
  }, [i18n.language]);

  const champ = useMemo(() => champions.find((c) => c.id === params.id), [champions, params.id]);
  const byId = (id) => champions.find((c) => c.id === id) || { id, name: id, image: {} };

  const analyze = useCallback(async () => {
    if (!role) { setResult(null); return; }
    const my = ++seq.current;
    setLoading(true);
    setError(null);
    try {
      const path = `/lol/analise${qs({ campeao: params.id, rota: role, inimigos: enemies.join(',') })}`;
      const r = await getCached(path, `analysis.${params.id}.${role}.${enemies.join('-')}`);
      if (my !== seq.current) return;
      setResult(r.data);
      setCachedAt(r.fromCache ? r.cachedAt : null);
    } catch (err) {
      if (my === seq.current) setError(err.message);
    } finally {
      if (my === seq.current) setLoading(false);
    }
  }, [params.id, role, enemies, i18n.language]);

  useEffect(() => { analyze(); }, [analyze]);

  const addEnemy = (id) => { if (enemies.length < MAX && !enemies.includes(id) && id !== params.id) setEnemies([...enemies, id]); };
  const pickList = useMemo(() => {
    const q = norm(search);
    return champions.filter((c) => c.id !== params.id && !enemies.includes(c.id) && (!q || norm(c.name).includes(q)));
  }, [champions, search, enemies, params.id]);

  function save() {
    if (!user) { router.push('/login'); return; }
    router.push({ pathname: '/build-form', params: { id: params.build || '', campeaoId: params.id, rota: role, inimigos: enemies.join(',') } });
  }

  const r = result;
  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: champ?.name || t('analysis.title') }} />
      <ScrollView ref={scrollRef} contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {/* Banner do campeão */}
        <View style={{ height: 180, backgroundColor: '#000', borderBottomWidth: 1, borderBottomColor: colors.lineStrong }}>
          {champ?.image?.splash && <Image source={{ uri: champ.image.splash }} style={[StyleSheet.absoluteFillObject, { opacity: 0.55 }]} contentFit="cover" contentPosition="top" cachePolicy="disk" />}
          <View style={{ flex: 1, justifyContent: 'flex-end', padding: 16 }}>
            <Title style={{ fontSize: 30, marginBottom: 0 }}>{champ?.name || params.id}</Title>
            <Text style={{ color: colors.gold, fontStyle: 'italic' }}>{champ?.title || (champ?.tags || []).map((tg) => t(`tags.${tg}`)).join(' · ')}</Text>
            {skinCount > 0 && (
              <Text onPress={() => scrollRef.current?.scrollToEnd({ animated: true })} accessibilityRole="button"
                style={{ alignSelf: 'flex-start', marginTop: 8, color: '#000', backgroundColor: colors.gold, fontWeight: '700', fontSize: 12, paddingHorizontal: 10, paddingVertical: 4 }}>
                {t('shop.link', { n: skinCount })}
              </Text>
            )}
          </View>
        </View>

        <View style={{ padding: 16 }}>
          <Subtitle>{t('analysis.role')}</Subtitle>
          <View style={styles.row} accessibilityRole="radiogroup">
            {ROLES.map((ro) => <Chip key={ro} label={t(`roles.${ro}`)} active={role === ro} onPress={() => setRole(ro)} />)}
          </View>
          {!role && <Panel style={{ borderColor: colors.lineStrong }}><Text style={styles.text}>{t('analysis.chooseRole')}</Text></Panel>}

          <Subtitle>{t('analysis.enemies', { count: enemies.length })}</Subtitle>
          <View style={styles.row}>
            {enemies.map((id) => { const e = byId(id); return <Chip key={id} label={e.name} uri={e.image?.square} onRemove={() => setEnemies(enemies.filter((x) => x !== id))} />; })}
            {enemies.length < MAX && <Chip label={t('analysis.addEnemy')} dashed onPress={() => { setSearch(''); setPicker(true); }} />}
          </View>
          {r && r.suggestedEnemies.filter((s) => !enemies.includes(s.id)).length > 0 && enemies.length < MAX && (
            <>
              <Muted style={{ marginBottom: 6 }}>{t('analysis.suggested')}</Muted>
              <View style={styles.row}>
                {r.suggestedEnemies.filter((s) => !enemies.includes(s.id)).slice(0, 6).map((s) => (
                  <Chip key={s.id} label={`+ ${s.name}`} uri={s.image?.square} dashed onPress={() => addEnemy(s.id)} />
                ))}
              </View>
            </>
          )}

          {role && (
            <Button
              title={user ? (params.build ? t('analysis.update') : t('analysis.save')) : t('analysis.loginToSave')}
              variant={user ? 'primary' : 'ghost'} onPress={save} style={{ marginVertical: 12 }}
            />
          )}

          <CachedNotice cachedAt={cachedAt} />
          {role && loading && !r && <Loading />}
          {error && !r && <ErrorView message={error} onRetry={analyze} />}

          {r && role && (
            <View style={{ opacity: loading ? 0.5 : 1 }}>
              <Panel style={{ borderColor: colors.gold }}>
                <Title>{t('analysis.adaptedTitle')}</Title>
                <Muted style={{ marginBottom: 10 }}>{t(enemies.length ? 'analysis.adaptedHint' : 'analysis.adaptedNoEnemies')}</Muted>
                {[{ key: 'boots', label: t('analysis.stepBoots'), item: r.items.adapted.boots.item, reason: r.items.adapted.boots.reason, kind: 'boots' },
                  ...r.items.adapted.order.map((o) => ({ key: `o${o.step}`, label: `${t('analysis.stepN', { n: o.step })} · ${t(o.kind === 'counter' ? 'analysis.kindCounter' : 'analysis.kindCore')}`, item: o.item, reason: o.reason, kind: o.kind }))]
                  .map((s) => (
                    <View key={s.key} style={{ flexDirection: 'row', gap: 10, marginBottom: 8, padding: 8, borderWidth: 1,
                      borderColor: s.kind === 'counter' ? 'rgba(232,64,87,0.5)' : colors.line, backgroundColor: s.kind === 'counter' ? 'rgba(232,64,87,0.06)' : 'transparent' }}>
                      <Avatar uri={s.item.image} name={s.item.name} size={44} border={colors.gold} />
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: s.kind === 'counter' ? '#ffb3bf' : colors.gold, fontSize: 11, fontWeight: '700', textTransform: 'uppercase' }}>{s.label}</Text>
                        <Text style={{ color: colors.goldLight, fontWeight: '700' }}>{s.item.name}</Text>
                        <Text style={[styles.text, { fontSize: 13 }]}>{s.reason}</Text>
                      </View>
                    </View>
                  ))}
              </Panel>
              <Panel>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Title>{t('analysis.runes')}</Title>
                  <Text style={{ color: r.source === 'curated' ? colors.success : colors.muted, fontSize: 12 }}>{t(`analysis.${r.source}`)}</Text>
                </View>
                <Text style={{ color: colors.gold, fontFamily: 'serif', marginBottom: 6 }}>{r.runes.primary.path.name}</Text>
                <View style={styles.row}>
                  <IconTile uri={r.runes.primary.keystone.icon} name={r.runes.primary.keystone.name} size={52} round />
                  {r.runes.primary.runes.map((x) => <IconTile key={x.id} uri={x.icon} name={x.name} size={38} round />)}
                </View>
                <Text style={{ color: colors.gold, fontFamily: 'serif', marginBottom: 6 }}>{r.runes.secondary.path.name}</Text>
                <View style={styles.row}>{r.runes.secondary.runes.map((x) => <IconTile key={x.id} uri={x.icon} name={x.name} size={38} round />)}</View>
                <Muted>{t('analysis.shards')}: {r.runes.shards}</Muted>
              </Panel>

              <Panel>
                <Title>{t('analysis.spells')}</Title>
                <View style={styles.row}>{r.summoners.map((s) => <IconTile key={s.id} uri={s.image} name={s.name} />)}</View>
                <Subtitle>{t('analysis.skillOrder')}</Subtitle>
                <Text style={{ color: colors.gold, fontFamily: 'serif', fontSize: 20 }}>{r.skillOrder}</Text>
                <Muted style={{ marginTop: 6 }}>{t('analysis.patch', { patch: r.patch })}</Muted>
              </Panel>

              <Panel>
                <Title>{t('analysis.items')}</Title>
                <Subtitle>{t('analysis.start')} · {t('analysis.boots')}</Subtitle>
                <View style={styles.row}>
                  {r.items.start.map((i) => <IconTile key={`s${i.id}`} uri={i.image} name={i.name} />)}
                  <IconTile uri={r.items.boots.image} name={r.items.boots.name} />
                </View>
                <Subtitle>{t('analysis.core')}</Subtitle>
                <View style={styles.row}>{r.items.core.map((i) => <IconTile key={`c${i.id}`} uri={i.image} name={i.name} />)}</View>
                <Subtitle>{t('analysis.situational')}</Subtitle>
                {r.items.situational.length === 0 ? <Muted>{t('analysis.noSituational')}</Muted> : r.items.situational.map((s) => (
                  <View key={s.item.id} style={{ flexDirection: 'row', gap: 10, marginBottom: 10, padding: 8, borderWidth: 1, borderColor: colors.line }}>
                    <Avatar uri={s.item.image} name={s.item.name} size={40} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.goldLight, fontWeight: '700' }}>{s.item.name}</Text>
                      {s.reasons.map((reason) => <Text key={reason} style={[styles.text, { fontSize: 13 }]}>{reason}</Text>)}
                    </View>
                  </View>
                ))}
              </Panel>

              <Panel>
                <Title>{t('analysis.howToPlay', { name: r.champion.name })}</Title>
                {r.tips.map((tip) => <Text key={tip} style={[styles.text, { marginBottom: 8 }]}>◆ {tip}</Text>)}
              </Panel>

              {enemies.length > 0 && (
                <Panel>
                  <Title>{t('analysis.composition')}</Title>
                  <View style={{ flexDirection: 'row', height: 10, borderWidth: 1, borderColor: colors.line, marginVertical: 8 }}
                    accessible accessibilityLabel={r.composition.notes[0]}>
                    <View style={{ flex: r.composition.ap || 0.001, backgroundColor: colors.magic }} />
                    <View style={{ flex: r.composition.ad || 0.001, backgroundColor: colors.physical }} />
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Muted>{t('analysis.magic')} {r.composition.ap}%</Muted><Muted>{t('analysis.physical')} {r.composition.ad}%</Muted>
                  </View>
                  {r.composition.notes.slice(1).map((n) => <Text key={n} style={[styles.text, { marginTop: 6 }]}>◆ {n}</Text>)}
                </Panel>
              )}

              {r.enemies.length > 0 && <Title style={{ marginTop: 8 }}>{t('analysis.watchOut')}</Title>}
              {r.enemies.map((e) => (
                <Panel key={e.champion.id} style={e.threat === 'high' ? { borderColor: colors.danger } : null}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                    <Avatar uri={e.champion.image?.square} name={e.champion.name} size={44} />
                    <View>
                      <Text style={{ color: colors.goldLight, fontWeight: '700', fontSize: 16 }}>{e.champion.name}</Text>
                      {e.threat === 'high' && <Text style={{ color: colors.danger, fontSize: 12, fontWeight: '700' }}>{t('analysis.threatHigh')}</Text>}
                    </View>
                  </View>
                  {e.counterItems?.length > 0 && (
                    <View style={{ marginBottom: 8 }}>
                      <Text style={[styles.subtitle, { marginTop: 0 }]}>{t('analysis.itemsAgainst', { name: e.champion.name })}</Text>
                      {e.counterItems.map((c) => (
                        <View key={c.item.id} style={{ flexDirection: 'row', gap: 10, marginBottom: 8 }}>
                          <Avatar uri={c.item.image} name={c.item.name} size={38} />
                          <View style={{ flex: 1 }}>
                            <Text style={{ color: colors.goldLight, fontWeight: '700' }}>{c.item.name}</Text>
                            {c.inBuild && <Text style={{ color: colors.success, fontSize: 11 }}>{t('analysis.inBuild')}</Text>}
                            <Text style={[styles.text, { fontSize: 13 }]}>{c.reason}</Text>
                          </View>
                        </View>
                      ))}
                    </View>
                  )}
                  {e.tips.map((tip) => (
                    <Text key={tip.text} style={[styles.text, { marginBottom: 8 }, tip.type === 'interaction' && { color: '#c8f5f1', backgroundColor: 'rgba(10,200,185,0.08)', borderWidth: 1, borderColor: 'rgba(10,200,185,0.4)', padding: 8 }]}>
                      {tip.type === 'interaction' ? '⚠ ' : '◆ '}{tip.text}
                    </Text>
                  ))}
                </Panel>
              ))}
            </View>
          )}
          <SkinShop championId={params.id} onLoaded={setSkinCount} />
        </View>
      </ScrollView>

      {/* Seletor de inimigo */}
      <Modal visible={picker} animationType="slide" onRequestClose={() => setPicker(false)} transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' }}>
          <View style={{ height: '80%', backgroundColor: colors.bg2, borderTopWidth: 1, borderColor: colors.gold, padding: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Title>{t('analysis.pickEnemy')}</Title>
              <Pressable onPress={() => setPicker(false)} hitSlop={12} accessibilityRole="button" accessibilityLabel={t('common.close')}>
                <Text style={{ color: colors.gold, fontSize: 26 }}>×</Text>
              </Pressable>
            </View>
            <TextInput style={[styles.input, { marginBottom: 10 }]} placeholder={t('home.searchPlaceholder')} placeholderTextColor={colors.muted}
              value={search} onChangeText={setSearch} autoFocus accessibilityLabel={t('home.searchPlaceholder')} />
            <FlatList
              data={pickList}
              keyExtractor={(c) => c.id}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item: c }) => (
                <Pressable onPress={() => { addEnemy(c.id); setPicker(false); }} accessibilityRole="button"
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 }}>
                  <Avatar uri={c.image?.square} name={c.name} size={38} />
                  <Text style={{ color: colors.goldLight, fontSize: 15 }}>{c.name}</Text>
                </Pressable>
              )}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}
