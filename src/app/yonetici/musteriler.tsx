import { router } from 'expo-router';
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Bos, Ekran, Kart, s } from '../../bilesen/ortak';
import { Arama, Cip, CipSirasi, Hata, IletisimSirasi, Yukleniyor } from '../../bilesen/yonetim';
import { R } from '../../lib/tema';
import { al, DOGUM_MESAJI, dogumGunuKalan, Musteri, sb, trTarih, useVeri } from '../../lib/yonetim';

export default function Musteriler() {
  const [ara, setAra] = useState('');
  const [filtre, setFiltre] = useState<'hepsi' | 'dogum'>('hepsi');
  const [sinir, setSinir] = useState(40);
  const { veri, hata, yukleniyor, yenile } = useVeri<Musteri[]>(() => al<Musteri[]>(sb.from('musteriler').select('id,ad,telefon,dogum_tarihi,ileti_izni').order('ad').limit(5000)));
  const n = ara.trim().toLocaleLowerCase('tr'), nt = ara.replace(/\D/g, '');
  const liste = (veri || [])
    .filter((m) => filtre === 'hepsi' || (m.dogum_tarihi && dogumGunuKalan(m.dogum_tarihi) <= 30))
    .filter((m) => !n || m.ad.toLocaleLowerCase('tr').includes(n) || (nt.length >= 3 && (m.telefon || '').replace(/\D/g, '').includes(nt)))
    .sort((a, b) => (filtre === 'dogum' ? dogumGunuKalan(a.dogum_tarihi as string) - dogumGunuKalan(b.dogum_tarihi as string) : a.ad.localeCompare(b.ad, 'tr')));
  return (
    <Ekran baslik="Müşteriler" alt={veri ? `${veri.length} kayıt` : undefined} geri={() => router.back()} yenile={yenile} yenileniyor={yukleniyor}>
      <Arama deger={ara} degis={(x) => { setAra(x); setSinir(40); }} ipucu="İsim ya da telefon ara…" />
      <CipSirasi>
        <Cip yazi="Tümü" secili={filtre === 'hepsi'} onPress={() => setFiltre('hepsi')} />
        <Cip yazi="🎂 30 gün içinde doğum günü" secili={filtre === 'dogum'} onPress={() => setFiltre('dogum')} />
      </CipSirasi>
      {hata ? <Hata yazi={hata} tekrar={yenile} /> : null}
      {!veri ? (hata ? null : <Yukleniyor />) : !liste.length ? <Bos yazi="Kayıt bulunamadı." /> : liste.slice(0, sinir).map((m) => {
        const k = m.dogum_tarihi ? dogumGunuKalan(m.dogum_tarihi) : null;
        return (
          <Kart key={m.id}>
            <View style={s.satir}>
              <Text style={{ fontWeight: '800', fontSize: 16, color: R.navy, flex: 1 }}>{m.ad}</Text>
              {k != null && k <= 7 ? <Text style={{ color: R.altinYazi, fontWeight: '700' }}>🎂 {k === 0 ? 'bugün' : k === 1 ? 'yarın' : k + ' gün'}</Text> : null}
            </View>
            <Text style={s.ikinci}>{[m.telefon, m.dogum_tarihi && 'Doğum: ' + trTarih(m.dogum_tarihi, true)].filter(Boolean).join(' · ') || '—'}</Text>
            {!m.ileti_izni ? <Text style={{ fontSize: 12, color: R.soluk }}>İleti izni yok — yalnız gerektiğinde arayın</Text> : null}
            <IletisimSirasi tel={m.telefon} mesaj={k === 0 && m.ileti_izni ? DOGUM_MESAJI.replace('{ad}', m.ad) : undefined} />
          </Kart>
        );
      })}
      {liste.length > sinir ? <Text style={{ textAlign: 'center', color: R.navy3, fontWeight: '700', padding: 10 }} onPress={() => setSinir(sinir + 60)}>Daha fazla göster ({liste.length - sinir})</Text> : null}
    </Ekran>
  );
}
