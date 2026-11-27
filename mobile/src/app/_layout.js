/** Layout raiz: i18n, autenticação, aviso de offline e navegação em pilha. */
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { loadLanguagePreference } from '../i18n';
import { AuthProvider } from '../context/AuthContext';
import { OfflineBanner, Loading } from '../components/ui';
import { colors } from '../theme';

export default function RootLayout() {
  const { t } = useTranslation();
  const [ready, setReady] = useState(false);
  useEffect(() => { loadLanguagePreference().finally(() => setReady(true)); }, []);

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="light" />
        <SafeAreaView edges={['top']} style={{ flex: 0, backgroundColor: colors.bg }} />
        <OfflineBanner />
        <View style={{ flex: 1, backgroundColor: colors.bg }}>
          {!ready ? <Loading /> : (
            <Stack
              screenOptions={{
                headerStyle: { backgroundColor: colors.bg },
                headerTintColor: colors.gold,
                headerTitleStyle: { color: colors.goldLight, fontFamily: 'serif', fontWeight: '700' },
                contentStyle: { backgroundColor: colors.bg },
                headerShadowVisible: false,
              }}
            >
              <Stack.Screen name="index" options={{ headerShown: false }} />
              <Stack.Screen name="login" options={{ title: t('login.title'), headerShown: false }} />
              <Stack.Screen name="home" options={{ title: t('app.name') }} />
              <Stack.Screen name="campeao/[id]" options={{ title: t('analysis.title') }} />
              <Stack.Screen name="build-form" options={{ title: t('form.newTitle'), presentation: 'modal' }} />
              <Stack.Screen name="configuracoes" options={{ title: t('settings.title') }} />
              <Stack.Screen name="minhas-skins" options={{ title: t('mySkins.title') }} />
            </Stack>
          )}
        </View>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
