/**
 * Formulário de inclusão/alteração de build salva (POST/PUT /api/me/builds)
 * com validação e exclusão com confirmação.
 */
import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { api, getCached } from '../services/api';
import { fmt } from '../i18n';
import { Avatar, Button, Chip, ErrorView, Loading, Muted, Panel, styles } from '../components/ui';
import { colors } from '../theme';

const ROLES = ['TOP', 'JUNGLE', 'MID', 'ADC', 'SUPPORT'];

export default function BuildForm() {
  const { t } = useTranslation();
  const p = useLocalSearchParams();
  const editing = Boolean(p.id);
  const [build, setBuild] = useState(null);
  const [nome, setNome] = useState('');
  const [obs, setObs] = useState('');
  const [rota, setRota] = useState(p.rota || '');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(editing);
  const [loadError, setLoadError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [champ, setChamp] = useState(null);
  const campeaoId = p.campeaoId || build?.campeaoId;
  const inimigos = p.inimigos !== undefined ? String(p.inimigos).split(',').filter(Boolean) : build?.inimigos || [];

  async function load() {
    if (!editing) return;
    setLoading(true);
    setLoadError(null);
    try {
      const b = await api.get(`/me/builds/${p.id}`);
      setBuild(b);
      setNome(b.nome);
      setObs(b.observacao || '');
      if (!p.rota) setRota(b.rota);
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, [p.id]);
  // Em uma build nova ainda não há "build.campeao": busca o campeão (com cache) para mostrar a imagem
  useEffect(() => {
    if (editing || !p.campeaoId) return;
    getCached('/lol/campeoes?limit=200', 'champions')
      .then((r) => setChamp(r.data.data.find((c) => c.id === p.campeaoId) || null))
      .catch(() => {});
  }, [p.campeaoId]);
  useEffect(() => { if (!editing && !nome && p.campeaoId) setNome(`${p.campeaoId} ${p.rota ? t(`roles.${p.rota}`) : ''}`.trim()); }, []);

  async function submit() {
    const e = {};
    if (nome.trim().length < 2) e.nome = t('form.minName');
    if (!rota) e.rota = t('common.required');
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    const payload = { campeaoId, rota, inimigos, nome: nome.trim(), observacao: obs.trim() || null };
    try {
      if (editing) await api.put(`/me/builds/${p.id}`, payload); else await api.post('/me/builds', payload);
      Alert.alert(t('app.name'), t(editing ? 'form.updated' : 'form.created'));
      router.dismissTo ? router.dismissTo('/home') : router.replace('/home');
    } catch (err) {
      setErrors(Object.fromEntries((err.details || []).map((d) => [d.field, d.message])));
      Alert.alert(t('errors.title'), err.message);
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete() {
    Alert.alert(t('form.confirmDeleteTitle'), t('form.confirmDelete', { name: build?.nome }), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'), style: 'destructive', onPress: async () => {
          setDeleting(true);
          try {
            await api.del(`/me/builds/${p.id}`);
            Alert.alert(t('app.name'), t('form.deleted'));
            router.dismissTo ? router.dismissTo('/home') : router.replace('/home');
          } catch (err) {
            Alert.alert(t('errors.title'), err.message);
          } finally {
            setDeleting(false);
          }
        },
      },
    ]);
  }

  if (loading) return <Loading />;
  if (loadError) return <ErrorView message={loadError} onRetry={load} />;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: t(editing ? 'form.editTitle' : 'form.newTitle') }} />
      <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
        <Panel>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar uri={(build?.campeao || champ)?.image?.square} name={(build?.campeao || champ)?.name || campeaoId} size={52} />
            <View style={{ flex: 1 }}>
              <Muted>{t('form.champion')}</Muted>
              <Text style={{ color: colors.goldLight, fontSize: 18, fontWeight: '700' }}>{build?.campeao?.name || campeaoId}</Text>
              {build && <Muted>{t('form.savedOn', { date: fmt.dateTime(build.criadoEm) })}</Muted>}
            </View>
          </View>
          {inimigos.length > 0 && <Muted style={{ marginTop: 8 }}>{t('form.enemies')}: {inimigos.map((id) => build?.inimigosDetalhe?.find((e) => e.id === id)?.name || id).join(', ')}</Muted>}
        </Panel>

        <Text style={styles.label}>{t('form.name')} *</Text>
        <TextInput style={styles.input} value={nome} onChangeText={setNome} maxLength={80} accessibilityLabel={t('form.name')} />
        {!!errors.nome && <Text style={styles.error}>{errors.nome}</Text>}

        <Text style={styles.label}>{t('form.role')} *</Text>
        <View style={styles.row}>{ROLES.map((r) => <Chip key={r} label={t(`roles.${r}`)} active={rota === r} onPress={() => setRota(r)} />)}</View>
        {!!errors.rota && <Text style={styles.error}>{errors.rota}</Text>}

        <Text style={styles.label}>{t('form.notes')}</Text>
        <TextInput style={[styles.input, { minHeight: 100, textAlignVertical: 'top' }]} value={obs} onChangeText={setObs} multiline maxLength={500}
          placeholder={t('form.notesPlaceholder')} placeholderTextColor={colors.muted} accessibilityLabel={t('form.notes')} />
        {!!errors.observacao && <Text style={styles.error}>{errors.observacao}</Text>}

        <Button title={t('common.save')} variant="primary" onPress={submit} loading={saving} style={{ marginTop: 20 }} />
        {editing && (
          <>
            <Button title={t('form.open')} variant="ghost" style={{ marginTop: 10 }}
              onPress={() => router.push({ pathname: '/campeao/[id]', params: { id: campeaoId, rota, inimigos: inimigos.join(','), build: p.id } })} />
            <Button title={t('common.delete')} variant="danger" onPress={confirmDelete} loading={deleting} style={{ marginTop: 10 }} />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
