/** Vitrine lúdica de skins do campeão (pagamento simulado) — a compra alimenta o ERP. */
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { api, getCached, qs } from '../services/api';
import { fmt } from '../i18n';
import { Button, Muted, Title } from './ui';
import { colors } from '../theme';

const RARITY_COLOR = { COMUM: '#9aa4ad', EPICA: '#2fa3e6', LENDARIA: '#e84057', ULTIMATE: colors.gold };

export default function SkinShop({ championId, onLoaded }) {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const [skins, setSkins] = useState(null);
  const [buying, setBuying] = useState(null);

  const load = useCallback(async () => {
    try {
      const r = await getCached(`/loja/skins${qs({ campeao: championId })}`, `skins.${championId}.${user?.id || 'guest'}`);
      setSkins(r.data.data);
      onLoaded?.(r.data.data.length);
    } catch {
      setSkins([]);
      onLoaded?.(0);
    }
  }, [championId, user, i18n.language]);
  useEffect(() => { load(); }, [load]);

  async function buy(skin, pagamento) {
    setBuying(skin.id);
    try {
      const pedido = await api.post('/loja/compras', { itens: [skin.id], pagamento, canal: 'APP' });
      Alert.alert(t('shop.successTitle', { id: pedido.id }), t(pagamento === 'PIX' ? 'shop.successPix' : 'shop.successBoleto'), [
        { text: t('common.ok') },
        { text: t('mySkins.title'), onPress: () => router.push('/minhas-skins') },
      ]);
      load();
    } catch (err) {
      Alert.alert(t('errors.title'), err.message);
    } finally {
      setBuying(null);
    }
  }

  function askPayment(skin) {
    if (!user) { router.push('/login'); return; }
    if (user.perfil !== 'jogador') { Alert.alert(t('shop.title'), t('shop.onlyPlayers')); return; }
    Alert.alert(t('shop.payTitle', { name: skin.nome, price: fmt.currency(skin.preco) }), t('shop.payMsg'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('shop.boleto'), onPress: () => buy(skin, 'BOLETO') },
      { text: t('shop.pix'), onPress: () => buy(skin, 'PIX') },
    ]);
  }

  if (skins === null) return <ActivityIndicator color={colors.gold} style={{ marginVertical: 20 }} />;
  if (!skins.length) return null;

  return (
    <View style={{ marginTop: 8 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Title>{t('shop.title')}</Title>
        <Text style={{ color: colors.gold, fontSize: 10, borderWidth: 1, borderColor: colors.lineStrong, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 10 }}>{t('shop.simulated')}</Text>
      </View>
      <Muted style={{ marginBottom: 10 }}>{t('shop.subtitle')}</Muted>
      <FlatList
        horizontal
        data={skins}
        keyExtractor={(s) => String(s.id)}
        showsHorizontalScrollIndicator={false}
        renderItem={({ item: s }) => (
          <View style={{ width: 170, marginRight: 12, borderWidth: 1, borderColor: s.raridade === 'ULTIMATE' ? colors.gold : colors.lineStrong, backgroundColor: colors.panel }}>
            <View style={{ height: 220, backgroundColor: '#000' }}>
              <Image source={{ uri: s.imagem.loading }} style={{ width: '100%', height: '100%' }} contentFit="cover" contentPosition="top" cachePolicy="disk" accessibilityLabel={s.nome} />
              <Text style={{ position: 'absolute', left: 6, top: 6, backgroundColor: RARITY_COLOR[s.raridade], color: s.raridade === 'ULTIMATE' || s.raridade === 'COMUM' ? '#000' : '#fff', fontSize: 10, fontWeight: '700', paddingHorizontal: 6, paddingVertical: 2 }}>
                {t(`rarities.${s.raridade}`).toUpperCase()}
              </Text>
            </View>
            <View style={{ padding: 8, gap: 4, flex: 1 }}>
              <Text style={{ color: colors.goldLight, fontWeight: '700' }} numberOfLines={1}>{s.nome}</Text>
              <Text style={{ color: colors.text, fontSize: 11, fontStyle: 'italic', minHeight: 44 }} numberOfLines={4}>
                <Text style={{ color: colors.gold }}>{t('shop.bonus')} </Text>“{s.bonus}”
              </Text>
              <Text style={{ color: colors.goldLight, fontFamily: 'serif', fontSize: 16 }}>{fmt.currency(s.preco)}</Text>
              <Text style={{ color: s.estoque <= 3 ? colors.danger : colors.muted, fontSize: 11 }}>{s.esgotada ? t('shop.soldOut') : t('shop.stock', { n: fmt.number(s.estoque) })}</Text>
              <Button
                title={s.jaPossui ? t('shop.owned') : s.esgotada ? t('shop.soldOut') : user ? t('shop.buy') : t('shop.loginToBuy')}
                variant={s.jaPossui || s.esgotada ? 'default' : user ? 'primary' : 'ghost'}
                disabled={s.jaPossui || s.esgotada}
                loading={buying === s.id}
                onPress={() => askPayment(s)}
                style={{ minHeight: 36, paddingHorizontal: 8, marginTop: 4 }}
              />
            </View>
          </View>
        )}
      />
    </View>
  );
}
