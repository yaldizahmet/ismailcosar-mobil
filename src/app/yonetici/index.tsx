import { Redirect, router } from 'expo-router';
import React, { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Alan, Dugme } from '../../bilesen/ortak';
import { Yukleniyor } from '../../bilesen/yonetim';
import { useOturum } from '../../lib/oturum';
import { R } from '../../lib/tema';

// Yönetici / rehber girişi (web admin paneliyle aynı hesaplar)
export default function YoneticiGiris() {
  const o = useOturum();
  const i = useSafeAreaInsets();
  const [k, setK] = useState('');
  const [p, setP] = useState('');
  const [bekle, setBekle] = useState(false);
  const [hata, setHata] = useState('');
  if (!o.hazir) return <View style={{ flex: 1, backgroundColor: R.navy, justifyContent: 'center' }}><Yukleniyor /></View>;
  if (o.rol) return <Redirect href={o.rol === 'rehber' ? '/yonetici/gruplar' : '/yonetici/ana'} />;

  async function gir() {
    if (!k.trim() || !p) { setHata('Kullanıcı adı / e-posta ve şifreyi yazın.'); return; }
    setBekle(true); setHata('');
    const h = await o.giris(k, p);
    setBekle(false);
    if (h) setHata(h); else setP('');
  }
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: R.navy }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, paddingTop: i.top + 24, gap: 18 }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: 'center', gap: 10 }}>
          <View style={{ backgroundColor: R.beyaz, borderRadius: 24, padding: 14 }}>
            <Image source={require('../../../assets/logo.png')} style={{ width: 90, height: 90 }} resizeMode="contain" accessibilityLabel="İsmail Coşar Turizm" />
          </View>
          <Text style={{ color: R.beyaz, fontSize: 24, fontWeight: '800' }}>Yönetim Paneli</Text>
          <Text style={{ color: R.goldp, fontSize: 14, textAlign: 'center' }}>Ofis ve rehber hesapları için</Text>
        </View>
        <View style={{ backgroundColor: R.krem, borderRadius: 20, padding: 18, gap: 14 }}>
          {o.mesaj && !hata ? <Text style={{ color: R.altinYazi }}>{o.mesaj}</Text> : null}
          <Alan etiket="E-posta ya da rehber kullanıcı adı" value={k} onChangeText={setK} keyboardType="email-address" autoComplete="username" textContentType="username" />
          <Alan etiket="Şifre" value={p} onChangeText={setP} secureTextEntry autoComplete="password" textContentType="password" onSubmitEditing={gir} returnKeyType="go" />
          {hata ? <Text style={{ color: R.kirmizi }} accessibilityLiveRegion="polite">{hata}</Text> : null}
          <Dugme yazi="Giriş yap" onPress={gir} yukleniyor={bekle} />
          <Text style={{ fontSize: 12.5, color: R.soluk, lineHeight: 18 }}>Güvenlik için 30 dakika kullanılmazsa oturum kapanır.</Text>
        </View>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/giris'))} accessibilityRole="button" style={{ alignSelf: 'center', padding: 8 }}>
          <Text style={{ color: R.goldp, fontWeight: '600' }}>‹ Misafir girişine dön</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
