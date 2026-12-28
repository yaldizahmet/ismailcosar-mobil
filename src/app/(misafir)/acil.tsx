import { router } from 'expo-router';
import * as Location from 'expo-location';
import React, { useState } from 'react';
import { Alert, Linking, Platform, Text } from 'react-native';
import Kayboldum from '../../bilesen/Kayboldum';
import KonumPaylas from '../../bilesen/KonumPaylas';
import { Dugme, Ekran, Kart, s } from '../../bilesen/ortak';
import { kutsalMi, useMisafir } from '../../lib/misafir';
import { R } from '../../lib/tema';

const rakam = (t: string) => t.replace(/[^\d+]/g, '');
const waNo = (t: string) => { let n = t.replace(/\D/g, ''); if (n.startsWith('0')) n = '90' + n.slice(1); return n; };

export default function Acil() {
  const m = useMisafir();
  const v = m.veri;
  const kutsal = kutsalMi(v);
  const [bekle, setBekle] = useState(false);
  const [hata, setHata] = useState('');

  async function konumGonder() {
    setBekle(true); setHata('');
    try {
      const izin = await Location.requestForegroundPermissionsAsync();
      if (!izin.granted) { setHata('Konum izni verilmedi. Telefon ayarlarından izin verebilirsiniz.'); setBekle(false); return; }
      const k = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const ad = (m.kisiler || [])[0]?.ad || '';
      const metin = `${ad ? ad + ' – ' : ''}Konumum: https://maps.google.com/?q=${k.coords.latitude.toFixed(6)},${k.coords.longitude.toFixed(6)}`;
      await Linking.openURL(`https://wa.me/${waNo(v?.rehber_tel || '05331980781')}?text=${encodeURIComponent(metin)}`);
    } catch { setHata('Konum alınamadı. Açık alanda tekrar deneyin.'); }
    setBekle(false);
  }

  function cikis() {
    const yap = async () => { await m.cikis(); router.replace('/giris'); };
    if (Platform.OS === 'web') { yap(); return; }
    Alert.alert('Çıkış yapılsın mı?', 'Bu telefondaki grup bilgileri ve hatırlatmalar kaldırılır.', [{ text: 'Vazgeç', style: 'cancel' }, { text: 'Çıkış yap', style: 'destructive', onPress: yap }]);
  }

  return (
    <Ekran baslik="Acil durum" alt="Rehberinize ve acil numaralara tek dokunuşla ulaşın">
      {Platform.OS !== 'web' ? <Kayboldum /> : null}
      {Platform.OS !== 'web' ? <KonumPaylas /> : null}
      {v?.rehber_tel ? (
        <Kart etiket="Rehberiniz" vurgu>
          <Text style={{ color: R.beyaz, fontSize: 20, fontWeight: '700' }}>{v.rehber_ad || 'Rehber'}</Text>
          <Text style={{ color: R.goldp, fontSize: 16 }}>{v.rehber_tel}</Text>
          <Dugme yazi="📞 Ara" onPress={() => Linking.openURL('tel:' + rakam(v.rehber_tel || ''))} />
          <Dugme ikincil yazi="💬 WhatsApp'tan yaz" onPress={() => Linking.openURL('https://wa.me/' + waNo(v.rehber_tel || ''))} />
          <Dugme ikincil yazi={bekle ? 'Konum alınıyor…' : '📍 Konumumu rehberime gönder'} onPress={konumGonder} yukleniyor={bekle} />
          {hata ? <Text style={{ color: R.goldl, fontSize: 14 }}>{hata}</Text> : null}
        </Kart>
      ) : null}
      {v?.acil_tel ? (
        <Kart etiket={kutsal ? 'Ek acil numara' : 'Yerel acil numara'}>
          <Text style={s.govde}>{v.acil_tel}</Text>
          <Dugme yazi="📞 Ara" onPress={() => Linking.openURL('tel:' + rakam(v.acil_tel || ''))} />
        </Kart>
      ) : null}
      <Kart etiket="Önemli numaralar">
        {[
          ...(v?.oteller || []).filter((o) => o.tel).map((o) => [rakam(o.tel || ''), `${o.ad} resepsiyonu`, o.tel || '']),
          ['+905331980781', 'İsmail Coşar Turizm', '0533 198 07 81'],
          ...(kutsal ? [['911', 'Suudi Arabistan acil (polis, ambulans, itfaiye)', '911'], ['997', 'Kızılay ambulans', '997']] : []),
          ['+903122922929', 'Dışişleri Konsolosluk Çağrı Merkezi (7/24)', '+90 312 292 29 29'],
        ].map(([no, ad, gor]) => (
          <Text key={no + ad} style={[s.govde, { color: R.navy3, fontWeight: '600', paddingVertical: 4 }]} onPress={() => Linking.openURL('tel:' + no)} accessibilityRole="link">📞 {ad}  ·  {gor}</Text>
        ))}
        {kutsal ? <Text style={s.ikinci}>911, Mekke ve Medine dahil Suudi Arabistan'ın birçok bölgesinde tüm acil durumlar için geçerlidir.</Text> : null}
      </Kart>
      {(v?.oteller || []).length ? (
        <Kart etiket="Otel adresleri (taksiye gösterin)">
          {(v?.oteller || []).map((h, k) => (
            <Text key={k} style={s.govde} selectable><Text style={{ fontWeight: '700' }}>{h.sehir} · {h.ad}</Text>{h.adres_ar ? '\n' + h.adres_ar : h.adres ? '\n' + h.adres : ''}{h.tel ? '\n☎ ' + h.tel : ''}</Text>
          ))}
        </Kart>
      ) : null}
      <Dugme ikincil yazi="Çıkış yap" onPress={cikis} />
      <Text style={[s.ikinci, { textAlign: 'center' }]}>{v ? `Grup: ${v.ad} (${v.kod})` : ''}</Text>
    </Ekran>
  );
}
