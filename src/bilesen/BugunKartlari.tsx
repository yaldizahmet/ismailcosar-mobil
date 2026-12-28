import { useFocusEffect } from 'expo-router';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { oku, yaz } from '../lib/depo';
import { useMisafir } from '../lib/misafir';
import { Toplanma, toplanmaGetir } from '../lib/sunucu';
import { R } from '../lib/tema';
import { Dugme, Kart } from './ortak';

const kalanYaz = (dk: number) => (dk <= 0 ? 'şimdi' : dk < 60 ? `${dk} dk sonra` : dk < 1440 ? `${Math.floor(dk / 60)} sa ${dk % 60} dk sonra` : `${Math.floor(dk / 1440)} gün sonra`);
const saatTR = (iso: string) => new Date(new Date(iso).getTime() + 3 * 3600e3).toISOString().slice(11, 16);

// Rehberin toplanma çağrısı: saat, yer, geri sayım, harita
export function ToplanmaKarti() {
  const m = useMisafir();
  const [t, setT] = useState<Toplanma | null>(null);
  const [, tik] = useState(0);
  useEffect(() => { const x = setInterval(() => tik((i) => i + 1), 30000); return () => clearInterval(x); }, []);
  const getir = useCallback(() => {
    if (!m.kod) return;
    oku<Toplanma | null>('toplanma-' + m.kod, null).then((x) => setT((o) => o || x));
    toplanmaGetir(m.kod).then((x) => { setT(x); yaz('toplanma-' + m.kod, x); }).catch(() => {});
  }, [m.kod]);
  useFocusEffect(getir);
  useEffect(() => { const x = setInterval(getir, 120000); return () => clearInterval(x); }, [getir]);
  if (!t) return null;
  const dk = Math.round((Date.parse(t.saat) - Date.now()) / 60000);
  if (dk < -30) return null;
  return (
    <Kart etiket="📍 Toplanma çağrısı" vurgu style={{ borderColor: R.gold, borderWidth: 2 }}>
      <Text style={{ color: R.beyaz, fontSize: 34, fontWeight: '800' }}>{saatTR(t.saat)}</Text>
      <Text style={{ color: R.goldl, fontSize: 16, fontWeight: '700' }}>{dk < 0 ? 'Toplanma saati geçti' : kalanYaz(dk)}</Text>
      <Text style={{ color: R.beyaz, fontSize: 19, fontWeight: '700' }}>{t.yer}</Text>
      {t.aciklama ? <Text style={{ color: R.beyaz, fontSize: 15, lineHeight: 21 }}>{t.aciklama}</Text> : null}
      {t.yazan ? <Text style={{ color: '#c9d3e3', fontSize: 13 }}>Rehber: {t.yazan}</Text> : null}
      {t.lat != null && t.lng != null ? <Dugme yazi="🗺️ Haritada göster" onPress={() => Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${t.lat},${t.lng}`)} /> : null}
    </Kart>
  );
}

// Sıradaki uçuş / tren: kişinin kendi biletlerinden
export function UcusKarti() {
  const m = useMisafir();
  const [, tik] = useState(0);
  useEffect(() => { const x = setInterval(() => tik((i) => i + 1), 60000); return () => clearInterval(x); }, []);
  const simdiTR = new Date(Date.now() + 3 * 3600e3).toISOString();
  const hepsi = (m.kisiler || []).flatMap((k) => (k.biletler || []).map((b) => ({ ...b, kisi: k.ad })));
  const yol = hepsi.filter((b) => (b.tur === 'ucak' || b.tur === 'tren') && b.tarih && b.saat)
    .map((b) => ({ ...b, an: `${b.tarih}T${(b.saat || '').slice(0, 5)}:00` }))
    .filter((b) => b.an > simdiTR.slice(0, 19)).sort((a, b) => a.an.localeCompare(b.an));
  const ilk = yol[0];
  if (!ilk) return null;
  const dk = Math.round((Date.parse(ilk.an + 'Z') - Date.parse(simdiTR.slice(0, 19) + 'Z')) / 60000);
  if (dk > 7 * 1440) return null; // bir haftadan uzaksa gösterme
  const kisa = (t: string) => t.split(' · ').slice(0, 2).join(' · ');
  const ayni = yol.filter((b) => b.an === ilk.an && kisa(b.baslik) === kisa(ilk.baslik));
  const tarihYazi = new Date(ilk.tarih + 'T12:00:00Z').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long', timeZone: 'UTC' });
  return (
    <Kart etiket={ilk.tur === 'ucak' ? '✈️ Sıradaki uçuşunuz' : '🚄 Sıradaki treniniz'}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
        <Text style={{ fontSize: 22, fontWeight: '800', color: R.navy }}>{kisa(ilk.baslik)}</Text>
        <Text style={{ fontSize: 20, fontWeight: '700', color: R.navy3 }}>{(ilk.saat || '').slice(0, 5)}</Text>
      </View>
      <Text style={{ fontSize: 15, color: R.yazi }}>{tarihYazi} · <Text style={{ fontWeight: '700', color: dk < 360 ? R.kirmizi : R.yazi }}>{kalanYaz(dk)}</Text></Text>
      {ayni.length > 1 ? <Text style={{ fontSize: 13, color: R.soluk }}>{ayni.length} kişilik biletiniz var</Text> : null}
      <Dugme ikincil yazi="Biletleri aç" onPress={() => router.push('/biletler')} />
    </Kart>
  );
}
