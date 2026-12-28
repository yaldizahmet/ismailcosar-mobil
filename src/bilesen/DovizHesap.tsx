import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { R } from '../lib/tema';
import { Kart, s } from './ortak';

// TL ↔ Riyal / Euro / Dolar. Kur: Frankfurter (api.frankfurter.dev, anahtarsız, günlük referans kur).
// Riyal dolara sabitlenmiş (1 USD = 3,75 SAR), o yüzden SAR kuru USD/TRY'den hesaplanır. İnternet yoksa son kur kullanılır.
type Kur = { tarih: string; TRY: number; EUR: number; alindi: number };
const ANAHTAR = 'doviz-kur';
const BIRIM = { SAR: { ad: 'Riyal', isaret: '﷼' }, EUR: { ad: 'Euro', isaret: '€' }, USD: { ad: 'Dolar', isaret: '$' } } as const;
type Birim = keyof typeof BIRIM;

const sayiOku = (t: string) => { const n = parseFloat(t.replace(/\./g, '').replace(',', '.')); return isFinite(n) ? n : 0; };
const yaz = (n: number) => n.toLocaleString('tr-TR', { maximumFractionDigits: 2, minimumFractionDigits: n % 1 ? 2 : 0 });

export default function DovizHesap({ kutsal }: { kutsal: boolean }) {
  const [kur, setKur] = useState<Kur | null>(null);
  const [hata, setHata] = useState(false);
  const [birim, setBirim] = useState<Birim>(kutsal ? 'SAR' : 'EUR');
  const [yon, setYon] = useState<'yabanci' | 'tl'>('yabanci');
  const [tutar, setTutar] = useState('100');

  useEffect(() => {
    AsyncStorage.getItem(ANAHTAR).then((x) => { if (x) try { setKur(JSON.parse(x)); } catch { /* bozuk */ } }).catch(() => {});
    fetch('https://api.frankfurter.dev/v1/latest?base=USD&symbols=TRY,EUR')
      .then((r) => r.json())
      .then((j) => {
        if (!j?.rates?.TRY) throw new Error('kur yok');
        const k = { tarih: j.date, TRY: j.rates.TRY, EUR: j.rates.EUR, alindi: Date.now() };
        setKur(k); AsyncStorage.setItem(ANAHTAR, JSON.stringify(k)).catch(() => {});
      })
      .catch(() => setHata(true));
  }, []);

  // 1 birim kaç TL
  const tlKarsilik = kur ? (birim === 'USD' ? kur.TRY : birim === 'SAR' ? kur.TRY / 3.75 : kur.TRY / kur.EUR) : 0;
  const n = sayiOku(tutar);
  const sonuc = yon === 'yabanci' ? n * tlKarsilik : tlKarsilik ? n / tlKarsilik : 0;
  const b = BIRIM[birim];
  const kutu = { flex: 1, borderWidth: 1.5, borderColor: R.cizgi, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 20, fontWeight: '700' as const, color: R.navy, backgroundColor: R.beyaz };

  return (
    <Kart etiket="💱 Döviz hesaplayıcı">
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {(Object.keys(BIRIM) as Birim[]).map((k) => (
          <Pressable key={k} onPress={() => setBirim(k)} style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, borderWidth: 1.5, borderColor: birim === k ? R.gold : R.cizgi, backgroundColor: birim === k ? R.goldp : R.beyaz }}>
            <Text style={{ fontWeight: '700', color: R.navy }}>{BIRIM[k].isaret} {BIRIM[k].ad}</Text>
          </Pressable>
        ))}
      </View>
      {!kur ? <Text style={s.ikinci}>{hata ? 'Kur alınamadı. İnternete bağlanınca tekrar deneyin.' : 'Güncel kur alınıyor…'}</Text> : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <TextInput value={tutar} onChangeText={setTutar} keyboardType="decimal-pad" style={kutu} selectTextOnFocus accessibilityLabel="Tutar" />
            <Text style={{ fontSize: 18, fontWeight: '700', color: R.navy, minWidth: 54 }}>{yon === 'yabanci' ? b.ad : 'TL'}</Text>
          </View>
          <Pressable onPress={() => { setYon(yon === 'yabanci' ? 'tl' : 'yabanci'); setTutar(sonuc ? String(Math.round(sonuc * 100) / 100).replace('.', ',') : tutar); }} accessibilityRole="button" accessibilityLabel="Yönü değiştir" style={{ alignSelf: 'flex-start', paddingVertical: 4 }}>
            <Text style={{ color: R.navy3, fontWeight: '700' }}>⇅ Yönü değiştir</Text>
          </Pressable>
          <Text style={{ fontSize: 28, fontWeight: '800', color: R.navy }}>= {yaz(sonuc)} {yon === 'yabanci' ? 'TL' : b.ad}</Text>
          <Text style={s.ikinci}>1 {b.ad} ≈ {yaz(tlKarsilik)} TL · {kur.tarih.split('-').reverse().join('.')} tarihli referans kur{hata ? ' (internet yok, son alınan kur)' : ''}. Döviz bürosu ve bankalarda fiyat biraz farklı olur.</Text>
        </>
      )}
    </Kart>
  );
}
