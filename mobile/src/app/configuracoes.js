/** Configurações: idioma (automático ou manual), conta, endereço da API. */
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { LANGUAGES, deviceLanguage, loadLanguagePreference, setLanguagePreference, fmt } from '../i18n';
import { getApiUrl, setApiUrl } from '../services/api';
import { Button, Muted, Panel, Subtitle, Title, styles } from '../components/ui';
import { colors } from '../theme';

export default function Settings() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const [pref, setPref] = useState('auto');
  const [url, setUrl] = useState('');

  useEffect(() => { loadLanguagePreference().then(setPref); getApiUrl().then(setUrl); }, []);

  const choose = async (code) => { setPref(code); await setLanguagePreference(code); };
  const deviceLabel = LANGUAGES.find((l) => l.code === deviceLanguage())?.label;
  const options = [{ code: 'auto', label: t('settings.auto', { lang: deviceLabel }) }, ...LANGUAGES];

  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <Panel>
        <Title>{t('settings.language')}</Title>
        {options.map((o) => (
          <Pressable key={o.code} onPress={() => choose(o.code)} accessibilityRole="radio" accessibilityState={{ checked: pref === o.code }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 }}>
            <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center' }}>
              {pref === o.code && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.gold }} />}
            </View>
            <Text style={styles.text}>{o.label}</Text>
          </Pressable>
        ))}
      </Panel>

      <Panel>
        <Title>{t('settings.account')}</Title>
        {user ? (
          <>
            <Text style={styles.text}>{t('settings.loggedAs', { name: user.nome })}</Text>
            <Muted>{user.email}</Muted>
            <Button title={t('settings.logout')} variant="danger" style={{ marginTop: 12 }} onPress={async () => { await logout(); router.replace('/login'); }} />
          </>
        ) : (
          <>
            <Text style={styles.text}>{t('settings.guest')}</Text>
            <Button title={t('settings.login')} variant="primary" style={{ marginTop: 12 }} onPress={() => router.push('/login')} />
          </>
        )}
      </Panel>

      <Panel>
        <Title>{t('settings.premiumTitle')}</Title>
        <Text style={styles.text}>{t('settings.premium', { price: fmt.currency(14.9), count: fmt.number(20) })}</Text>
      </Panel>

      <Panel>
        <Title>{t('settings.server')}</Title>
        <Subtitle>{t('settings.serverHint')}</Subtitle>
        <TextInput style={styles.input} value={url} onChangeText={setUrl} autoCapitalize="none" autoCorrect={false} keyboardType="url" accessibilityLabel={t('settings.server')} />
        <Button title={t('settings.saveServer')} variant="ghost" style={{ marginTop: 10 }}
          onPress={async () => { await setApiUrl(url.trim()); Alert.alert(t('app.name'), t('settings.serverSaved')); }} />
      </Panel>
      <Muted style={{ textAlign: 'center', marginTop: 8 }}>{t('settings.about')}</Muted>
    </ScrollView>
  );
}
