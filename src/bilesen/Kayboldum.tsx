import * as Location from 'expo-location';
import { useState } from 'react';
import { Alert, Linking, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { kutsalMi, useMisafir } from '../lib/misafir';
import { Kafile, Otel, yardimIste } from '../lib/sunucu';
import { R } from '../lib/tema';
import { Dugme } from './ortak';

const rakam = (t: string) => t.replace(/[^\d+]/g, '');
const waNo = (t: string) => { let n = t.replace(/\D/g, ''); if (n.startsWith('0')) n = '90' + n.slice(1); return n; };

// Bugün kalınan otel: giriş ≤ bugün < çıkış; yoksa ilk otel
function bugunkuOtel(v: Kafile | null): Otel | null {
  const l = (v?.oteller || []).filter((h) => h && h.ad);
  const bugun = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
  return l.find((h) => h.giris && h.cikis && h.giris <= bugun && bugun < h.cikis) || l[0] || null;
}

export default function Kayboldum() {
  const m = useMisafir();
  const v = m.veri;
  const i = useSafeAreaInsets();
  const kutsal = kutsalMi(v);
  const [bekle, setBekle] = useState(false);
  const [acik, setAcik] = useState(false);
  const [durum, setDurum] = useState('');
  const [konum, setKonum] = useState<{ lat: number; lng: number } | null>(null);
  const otel = bugunkuOtel(v);
  const ad = (m.kisiler || [])[0]?.ad || '';

  async function basla() {
    setBekle(true); setDurum(''); setAcik(true);
    try {
      const izin = await Location.requestForegroundPermissionsAsync();
      if (!izin.granted) { setDurum('Konum izni verilmedi; konumunuz gönderilemedi. Aşağıdan rehberinizi arayın.'); setBekle(false); return; }
      const k = (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }).catch(() => null)) || (await Location.getLastKnownPositionAsync());
      if (!k) { setDurum('Konum alınamadı. Açık alana çıkıp tekrar deneyin ya da rehberinizi arayın.'); setBekle(false); return; }
      const yer = { lat: k.coords.latitude, lng: k.coords.longitude };
      setKonum(yer);
      const erisim = m.erisim[0];
      let gitti = false;
      if (m.kod && erisim) gitti = await yardimIste(m.kod, erisim, yer.lat, yer.lng, k.coords.accuracy ?? null).catch(() => false);
      setDurum(gitti ? '✅ Konumunuz ofise iletildi. Rehberinize de aşağıdan gönderin.' : 'İnternet yok gibi görünüyor. Konumunuzu rehberinize SMS ile gönderin ya da arayın.');
    } catch { setDurum('Bir sorun oldu. Rehberinizi arayın.'); }
    setBekle(false);
  }

  function onayla() {
    if (Platform.OS === 'web') { basla(); return; }
    Alert.alert('Kayboldunuz mu?', 'Konumunuz rehberinize ve ofisimize gönderilecek, otel adresiniz taksiciye gösterebileceğiniz şekilde açılacak.', [
      { text: 'Vazgeç', style: 'cancel' }, { text: 'Evet, gönder', style: 'destructive', onPress: basla },
    ]);
  }

  const harita = konum ? `https://maps.google.com/?q=${konum.lat.toFixed(6)},${konum.lng.toFixed(6)}` : '';
  const metin = `${ad ? ad + ' – ' : ''}KAYBOLDUM, yardım edin. Konumum: ${harita}`;
  const tel = v?.rehber_tel || '';

  return (
    <>
      <Pressable onPress={onayla} accessibilityRole="button" accessibilityLabel="Kayboldum, yardım iste"
        style={({ pressed }) => ({ backgroundColor: R.kirmizi, borderRadius: 16, paddingVertical: 18, alignItems: 'center', gap: 2, opacity: pressed ? 0.85 : 1 })}>
        <Text style={{ color: '#fff', fontSize: 24, fontWeight: '800' }}>🆘 Kayboldum</Text>
        <Text style={{ color: '#fff', fontSize: 14 }}>Konumum rehberime gitsin, otel adresimi göster</Text>
      </Pressable>

      <Modal visible={acik} animationType="slide" onRequestClose={() => setAcik(false)}>
        <ScrollView style={{ flex: 1, backgroundColor: R.krem }} contentContainerStyle={{ padding: 18, paddingTop: i.top + 16, paddingBottom: i.bottom + 24, gap: 14 }}>
          <Text style={{ fontSize: 15, color: bekle ? R.soluk : R.navy, fontWeight: '600' }}>{bekle ? 'Konumunuz alınıyor…' : durum}</Text>

          {otel ? (
            <View style={{ backgroundColor: R.beyaz, borderRadius: 16, padding: 18, gap: 10, borderWidth: 2, borderColor: R.gold }}>
              <Text style={{ fontSize: 13, color: R.soluk, fontWeight: '700', letterSpacing: 1 }}>TAKSİCİYE GÖSTERİN</Text>
              {kutsal ? <Text style={{ fontSize: 26, color: R.navy, fontWeight: '800', textAlign: 'right', writingDirection: 'rtl' }}>أنا تائه. من فضلك أوصلني إلى هذا الفندق</Text>
                : <Text style={{ fontSize: 22, color: R.navy, fontWeight: '800' }}>I am lost. Please take me to this hotel.</Text>}
              <Text style={{ fontSize: 28, color: R.navy, fontWeight: '800' }} selectable>{otel.ad}</Text>
              {otel.adres_ar ? <Text style={{ fontSize: 22, color: R.yazi, textAlign: 'right', writingDirection: 'rtl' }} selectable>{otel.adres_ar}</Text> : null}
              {otel.adres ? <Text style={{ fontSize: 17, color: R.yazi }} selectable>{otel.adres}</Text> : null}
              {otel.sehir ? <Text style={{ fontSize: 17, color: R.soluk }}>{otel.sehir}</Text> : null}
              {otel.tel ? <Text style={{ fontSize: 20, color: R.navy3, fontWeight: '700' }} onPress={() => Linking.openURL('tel:' + rakam(otel.tel || ''))}>☎ {otel.tel}</Text> : null}
            </View>
          ) : null}

          {tel ? (
            <View style={{ gap: 10 }}>
              <Dugme yazi={`📞 Rehberi ara${v?.rehber_ad ? ' (' + v.rehber_ad + ')' : ''}`} onPress={() => Linking.openURL('tel:' + rakam(tel))} />
              {konum ? <Dugme ikincil yazi="💬 Konumumu WhatsApp'tan gönder" onPress={() => Linking.openURL(`https://wa.me/${waNo(tel)}?text=${encodeURIComponent(metin)}`)} /> : null}
              {konum ? <Dugme ikincil yazi="✉️ Konumumu SMS ile gönder (internetsiz)" onPress={() => Linking.openURL(`sms:${rakam(tel)}${Platform.OS === 'ios' ? '&' : '?'}body=${encodeURIComponent(metin)}`)} /> : null}
            </View>
          ) : null}
          {!bekle && !konum ? <Dugme ikincil yazi="Tekrar dene" onPress={basla} /> : null}
          <Dugme ikincil yazi="Kapat" onPress={() => setAcik(false)} />
        </ScrollView>
      </Modal>
    </>
  );
}
