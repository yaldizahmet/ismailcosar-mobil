import { router } from 'expo-router';
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { FAlan, FTarih, Ikili } from '../../bilesen/form';
import { Bos, Dugme, Ekran, Kart, s } from '../../bilesen/ortak';
import { Anahtar, Arama, Cip, CipSirasi, Hata, IletisimSirasi, KucukDugme, Yukleniyor } from '../../bilesen/yonetim';
import { adDuzelt, adNorm, MusteriTam, telNorm } from '../../lib/katilimci';
import { R } from '../../lib/tema';
import { al, bildir, DOGUM_MESAJI, dogumGunuKalan, hataYazi, onayla, sb, trTarih, useVeri } from '../../lib/yonetim';

type V = { liste: MusteriTam[]; kat: { musteri_id: string; kafile_id: string }[]; kafAd: Record<string, string> };

// 🧑‍🤝‍🧑 Müşteriler — tüm turlara katılanlar (web: renderMusteriler / musteriKaydet / musteriSil)
export default function Musteriler() {
  const [ara, setAra] = useState('');
  const [sira, setSira] = useState<'ad' | 'dogum'>('ad');
  const [sinir, setSinir] = useState(40);
  const [d, setD] = useState<MusteriTam | null>(null);
  const [bekle, setBekle] = useState(false);
  const { veri: v, hata, yukleniyor, yenile } = useVeri<V>(async () => {
    const [liste, kat, kaf] = await Promise.all([al<MusteriTam[]>(sb.from('musteriler').select('*').limit(10000)), al<V['kat']>(sb.from('kafile_katilimcilar').select('musteri_id,kafile_id')), al<{ id: string; ad: string }[]>(sb.from('kafileler').select('id,ad'))]);
    const kafAd: Record<string, string> = {}; kaf.forEach((k) => { kafAd[k.id] = k.ad; });
    return { liste, kat, kafAd };
  });
  const geri = () => router.back();

  async function kaydet() {
    if (!d || !v) return;
    const ad = adDuzelt(d.ad);
    if (ad.length < 2) { bildir('Ad soyad gerekli.'); return; }
    const eski = v.liste.find((m) => m.id === d.id);
    const ek: Record<string, unknown> = { ad, telefon: (d.telefon || '').trim() || null, dogum_tarihi: d.dogum_tarihi || null };
    if (!!d.ileti_izni !== !!eski?.ileti_izni) { ek.ileti_izni = !!d.ileti_izni; ek.ileti_izni_tarih = d.ileti_izni ? new Date().toISOString() : null; }
    setBekle(true);
    const { error } = await sb.from('musteriler').update(ek).eq('id', d.id);
    setBekle(false);
    if (error) bildir(hataYazi(error)); else { setD(null); yenile(); }
  }
  async function sil() {
    if (!d) return;
    if (!(await onayla('Müşteri tamamen silinsin mi?', `${d.ad} tüm grup listelerinden de çıkar. Bu geri alınamaz.`))) return;
    const { error } = await sb.from('musteriler').delete().eq('id', d.id);
    if (error) bildir(hataYazi(error)); else { setD(null); yenile(); }
  }

  if (d) {
    return (
      <Ekran baslik={d.ad || 'Müşteri'} alt="Müşteriyi düzenle" geri={() => setD(null)}>
        <Kart>
          <FAlan etiket="Ad soyad" value={d.ad} onChangeText={(x) => setD({ ...d, ad: x })} autoCapitalize="words" />
          <Ikili>
            <FAlan etiket="Telefon" value={d.telefon || ''} onChangeText={(x) => setD({ ...d, telefon: x })} keyboardType="phone-pad" />
            <FTarih etiket="Doğum tarihi" deger={d.dogum_tarihi} degis={(x) => setD({ ...d, dogum_tarihi: x || null })} gecmis />
          </Ikili>
          <View style={[s.satir, { alignItems: 'center' }]}>
            <Text style={[s.govde, { flex: 1 }]}>Doğum günü / kampanya mesajı göndermemize izin verdi{d.ileti_izni_tarih ? ` (${trTarih(d.ileti_izni_tarih, true)})` : ''}</Text>
            <Anahtar deger={!!d.ileti_izni} degis={(x) => setD({ ...d, ileti_izni: x })} etiket="İleti izni" />
          </View>
        </Kart>
        <Dugme yazi="💾 Kaydet" onPress={kaydet} yukleniyor={bekle} />
        <Dugme yazi="Vazgeç" ikincil onPress={() => setD(null)} />
        <View style={{ alignItems: 'center', marginTop: 8 }}><KucukDugme yazi="Müşteriyi tamamen sil" tehlike onPress={sil} /></View>
      </Ekran>
    );
  }

  const n = adNorm(ara), nt = telNorm(ara);
  const turlari = (id: string) => (v?.kat || []).filter((k) => k.musteri_id === id).map((k) => v?.kafAd[k.kafile_id]).filter(Boolean);
  const liste = (v?.liste || [])
    .filter((m) => !n || adNorm(m.ad).includes(n) || (nt.length >= 3 && telNorm(m.telefon).includes(nt)))
    .sort((a, b) => (sira === 'dogum' ? (a.dogum_tarihi ? dogumGunuKalan(a.dogum_tarihi) : 999) - (b.dogum_tarihi ? dogumGunuKalan(b.dogum_tarihi) : 999) : adNorm(a.ad).localeCompare(adNorm(b.ad), 'tr')));
  return (
    <Ekran baslik="Müşteriler" alt={v ? `${v.liste.length} kayıt` : undefined} geri={geri} yenile={yenile} yenileniyor={yukleniyor}>
      <Text style={s.ikinci}>Grupların katılımcılarından eklenen herkes burada birikir. Doğum günü ya da kampanya mesajını yalnızca izni olanlara gönderin (İYS ve KVKK için).</Text>
      <Arama deger={ara} degis={(x) => { setAra(x); setSinir(40); }} ipucu="İsim ya da telefon ara…" />
      <CipSirasi>
        <Cip yazi="A → Z" secili={sira === 'ad'} onPress={() => setSira('ad')} />
        <Cip yazi="🎂 Yaklaşan doğum günü" secili={sira === 'dogum'} onPress={() => setSira('dogum')} />
      </CipSirasi>
      {hata ? <Hata yazi={hata} tekrar={yenile} /> : null}
      {!v ? (hata ? null : <Yukleniyor />) : !liste.length ? <Bos yazi={v.liste.length ? 'Aramaya uyan kişi yok.' : 'Henüz müşteri yok.'} /> : liste.slice(0, sinir).map((m) => {
        const k = m.dogum_tarihi ? dogumGunuKalan(m.dogum_tarihi) : null, t = turlari(m.id);
        return (
          <Kart key={m.id}>
            <View style={s.satir}>
              <Text style={{ fontWeight: '800', fontSize: 16, color: R.navy, flex: 1 }}>{m.ad}{m.ileti_izni ? ' ✅' : ''}</Text>
              {k != null && k <= 30 ? <Text style={{ color: R.altinYazi, fontWeight: '700' }}>🎂 {k === 0 ? 'bugün' : k === 1 ? 'yarın' : k + ' gün'}</Text> : null}
            </View>
            <Text style={s.ikinci}>{[m.telefon, m.dogum_tarihi && 'Doğum: ' + m.dogum_tarihi.split('-').reverse().join('.')].filter(Boolean).join(' · ') || '—'}</Text>
            {t.length ? <Text style={{ fontSize: 12.5, color: R.soluk }}>🧳 {t.join(', ')}</Text> : null}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <IletisimSirasi tel={m.telefon} mesaj={k === 0 && m.ileti_izni ? DOGUM_MESAJI.replace('{ad}', m.ad) : undefined} />
              <KucukDugme yazi="✏️ Düzenle" onPress={() => setD({ ...m })} />
            </View>
          </Kart>
        );
      })}
      {liste.length > sinir ? <Text style={{ textAlign: 'center', color: R.navy3, fontWeight: '700', padding: 10 }} onPress={() => setSinir(sinir + 60)}>Daha fazla göster ({liste.length - sinir})</Text> : null}
    </Ekran>
  );
}
