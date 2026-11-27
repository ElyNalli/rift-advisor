/** Tela de login (token guardado com segurança) ou acesso como visitante. */
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View, Linking } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Image } from 'expo-image';
import { useAuth } from '../context/AuthContext';
import { getApiUrl } from '../services/api';
import { Button, Muted, Panel, Title, styles } from '../components/ui';
import { colors } from '../theme';

export default function Login() {
  const { t } = useTranslation();
  const { login } = useAuth();
  const params = useLocalSearchParams();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(params.expired ? t('errors.SESSION') : '');
  const [loading, setLoading] = useState(false);

  async function submit() {
    const e = {};
    if (!email.trim()) e.email = t('common.required');
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) e.email = t('login.invalidEmail');
    if (!senha) e.senha = t('common.required');
    setErrors(e);
    if (Object.keys(e).length) return;
    setLoading(true);
    setMessage('');
    try {
      await login(email.trim(), senha);
      router.replace('/home');
    } catch (err) {
      setMessage(err.message);
      setErrors(Object.fromEntries((err.details || []).map((d) => [d.field, d.message])));
    } finally {
      setLoading(false);
    }
  }

  async function openSite() {
    const api = await getApiUrl();
    Linking.openURL(api.replace(/:\d+\/api$/, ':5500/cadastro.html'));
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 20, flexGrow: 1, justifyContent: 'center' }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: 'center', marginBottom: 24 }}>
          <Image source={require('../../assets/icon.png')} style={{ width: 96, height: 96 }} accessibilityIgnoresInvertColors />
          <Title style={{ fontSize: 26, marginTop: 12 }}>{t('app.name')}</Title>
          <Muted style={{ textAlign: 'center' }}>{t('app.tagline')}</Muted>
        </View>
        <Panel>
          <Title>{t('login.title')}</Title>
          {!!message && <Text style={[styles.error, { fontSize: 14, marginBottom: 6 }]} accessibilityRole="alert">{message}</Text>}
          <Text style={styles.label}>{t('login.email')}</Text>
          <TextInput style={styles.input} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email"
            placeholderTextColor={colors.muted} accessibilityLabel={t('login.email')} />
          {!!errors.email && <Text style={styles.error}>{errors.email}</Text>}
          <Text style={styles.label}>{t('login.password')}</Text>
          <TextInput style={styles.input} value={senha} onChangeText={setSenha} secureTextEntry autoComplete="password"
            onSubmitEditing={submit} accessibilityLabel={t('login.password')} />
          {!!errors.senha && <Text style={styles.error}>{errors.senha}</Text>}
          <Button title={t('login.submit')} variant="primary" onPress={submit} loading={loading} style={{ marginTop: 18 }} />
          <Muted style={{ marginTop: 10, fontSize: 11 }}>{t('login.demo')}</Muted>
        </Panel>
        <Button title={t('login.guest')} variant="ghost" onPress={() => router.replace('/home')} />
        <Muted style={{ textAlign: 'center', marginTop: 8 }}>{t('login.guestNote')}</Muted>
        <Button title={t('login.createOnSite')} variant="ghost" onPress={openSite} style={{ marginTop: 16, borderWidth: 0 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
