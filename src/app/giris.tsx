import { router } from 'expo-router';
import React, { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Alan, Dugme, Kart, s } from '../bilesen/ortak';
import { useMisafir } from '../lib/misafir';
import { girisHataMetni, girisKodsuz, kafileGetir, misafirTurSonrasi } from '../lib/sunucu';
import { R } from '../lib/tema';

export default function Giris() {
  const i = useSafeAreaInsets();
  const m = useMisafir();
  const [mod, setMod] = useState<'kisi' | 'kod'>('kisi');
  const [ku, setKu] = useState('');
  const [si, setSi] = useState('');
  const [kod, setKod] = useState('');
  const [goster, setGoster] = useState(false);
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);

  async function kisiGiris() {
    const k = ku.trim().toLowerCase(), p = si.trim();
    if (!k || !p) { setHata('Kullanıcı adı ve şifreyi yazın.'); return; }
    setBekle(true); setHata('');
    try {
      const r = await girisKodsuz(k, p);
      if (r && r.kod && r.erisim) { await m.girisYap(r.kod, r.erisim); router.replace('/bugun'); }
      else setHata(girisHataMetni(r && r.hata));
    } catch { setHata('Bağlantı kurulamadı. İnternetinizi kontrol edip tekrar deneyin.'); }
    setBekle(false);
  }

  async function kodGiris() {
    const k = kod.trim().toUpperCase();
    if (!k) { setHata('Grup kodunu yazın.'); return; }
    setBekle(true); setHata('');
    try {
      const v = await kafileGetir(k);
      if (v && v.kod) { await m.girisYap(v.kod, null); router.replace('/bugun'); }
      else {
        // Yolculuğu bitmiş (pasif) grup: tur sonrası moduyla girilir
        const s = await misafirTurSonrasi(k, []).catch(() => null);
        if (s) { await m.girisYap(k, null); router.replace('/bugun'); }
        else setHata('Bu kodla bir grup bulunamadı. Rehberinizin gönderdiği kodu kontrol edin.');
      }
    } catch { setHata('Bağlantı kurulamadı. İnternetinizi kontrol edip tekrar deneyin.'); }
    setBekle(false);
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: R.navy }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ paddingTop: i.top + 36, paddingHorizontal: 20, paddingBottom: i.bottom + 24, gap: 18 }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: 'center', gap: 10 }}>
          <View style={{ backgroundColor: R.beyaz, borderRadius: 16, paddingHorizontal: 18, paddingVertical: 10 }}>
            <Image source={require('../../assets/logo.png')} style={{ width: 230, height: 56 }} resizeMode="contain" accessibilityLabel="İsmail Coşar Turizm" />
          </View>
          <Text style={{ color: R.goldp, fontSize: 15, textAlign: 'center' }}>Yolculuk rehberiniz: program, biletler, duyurular ve namaz vakitleri</Text>
        </View>

        {mod === 'kisi' ? (
          <Kart etiket="Giriş yapın">
            <Text style={s.ikinci}>Kullanıcı adınız ve şifreniz rehberinizin size gönderdiği mesajda yazar.</Text>
            <Alan etiket="Kullanıcı adı" value={ku} onChangeText={setKu} textContentType="username" returnKeyType="next" />
            <View style={{ gap: 6 }}>
              <Alan etiket="Şifre" value={si} onChangeText={setSi} secureTextEntry={!goster} textContentType="password" returnKeyType="go" onSubmitEditing={kisiGiris} />
              <Pressable onPress={() => setGoster(!goster)} accessibilityRole="button"><Text style={{ color: R.navy3, fontSize: 14 }}>{goster ? 'Şifreyi gizle' : 'Şifreyi göster'}</Text></Pressable>
            </View>
            {hata ? <Text style={{ color: R.kirmizi, fontSize: 14 }} accessibilityRole="alert">{hata}</Text> : null}
            <Dugme yazi="Giriş yap" onPress={kisiGiris} yukleniyor={bekle} />
          </Kart>
        ) : (
          <Kart etiket="Grup koduyla bakın">
            <Text style={s.ikinci}>Grup kodunu yazarak program, duyurular ve namaz vakitlerini görebilirsiniz. Oda ve biletleriniz için kullanıcı adınızla giriş yapın.</Text>
            <Alan etiket="Grup kodu" value={kod} onChangeText={setKod} autoCapitalize="characters" placeholder="ÖRN. OCAK-ABC12" returnKeyType="go" onSubmitEditing={kodGiris} />
            {hata ? <Text style={{ color: R.kirmizi, fontSize: 14 }} accessibilityRole="alert">{hata}</Text> : null}
            <Dugme yazi="Devam et" onPress={kodGiris} yukleniyor={bekle} />
          </Kart>
        )}

        <Pressable onPress={() => { setMod(mod === 'kisi' ? 'kod' : 'kisi'); setHata(''); }} accessibilityRole="button" style={{ alignItems: 'center', padding: 8 }}>
          <Text style={{ color: R.goldl, fontSize: 15 }}>{mod === 'kisi' ? 'Kullanıcı adım yok, grup kodum var' : 'Kullanıcı adımla giriş yapacağım'}</Text>
        </Pressable>

        <Pressable onPress={() => router.push('/yonetici')} accessibilityRole="button" style={{ alignItems: 'center', padding: 8, marginTop: 12 }}>
          <Text style={{ color: R.soluk, fontSize: 13 }}>Yönetici girişi</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
