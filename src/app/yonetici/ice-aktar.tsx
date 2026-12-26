import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { FAlan } from '../../bilesen/form';
import { Dugme, Ekran, Kart, s } from '../../bilesen/ortak';
import { Anahtar, Hata, KucukDugme, Yukleniyor } from '../../bilesen/yonetim';
import { oku, yaz } from '../../lib/depo';
import { katilimciOnizle, katilimciTopluEkle, katilimciVerisi, KatVeri, kolonSecenekleri, odaAnahtarlari, odaBilgi, odaEtiket, odaOzet, Onizleme, tabloImzasi } from '../../lib/katilimci';
import { R } from '../../lib/tema';
import { bildir, hataYazi, useVeri } from '../../lib/yonetim';

// Excel'den toplu yapıştırma (web: katilimciOnizle / kolon eşleştirme / katilimciTopluEkle)
export default function IceAktar() {
  const { kafile } = useLocalSearchParams<{ kafile: string }>();
  const { veri: v, hata, yenile } = useVeri<KatVeri>(() => katilimciVerisi(kafile), [kafile]);
  const [metin, setMetin] = useState('');
  const [sonuc, setSonuc] = useState<ReturnType<typeof katilimciOnizle> | null>(null);
  const [secKolon, setSecKolon] = useState<number | null>(null);
  const [izin, setIzin] = useState(false);
  const [bekle, setBekle] = useState(false);
  const geri = () => router.back();
  if (!v) return <Ekran baslik="Excel'den yapıştır" geri={geri}>{hata ? <Hata yazi={hata} /> : <Yukleniyor />}</Ekran>;

  async function onizle(elle?: string[]) {
    if (!v) return;
    const ilk = katilimciOnizle(v.k, v.liste, v.musteriler, metin, elle || null, null);
    if (!elle) {
      const kayitli = await oku<string[] | null>(tabloImzasi(ilk.basliklar), null); // daha önce elle seçilen kolonlar hatırlanır
      if (kayitli) { setSonuc(katilimciOnizle(v.k, v.liste, v.musteriler, metin, null, kayitli)); return; }
    }
    setSonuc(ilk);
  }
  async function kolonDegis(i: number, deger: string) {
    if (!sonuc) return;
    const es = sonuc.es.slice(); es[i] = deger;
    await yaz(tabloImzasi(sonuc.basliklar), es);
    setSecKolon(null); onizle(es);
  }
  async function ekle() {
    if (!v || !sonuc) return;
    setBekle(true);
    try { const n = await katilimciTopluEkle(v.k, v.liste, v.musteriler, sonuc.veri, izin); bildir(`${n} kişi eklendi.`); geri(); }
    catch (e) { bildir(hataYazi(e)); yenile(); }
    setBekle(false);
  }
  const anah = odaAnahtarlari(v.k), secenek = kolonSecenekleri(v.k);
  const eklenecek = (sonuc?.veri || []).filter((x) => !x.sorun || x.uyari).length;
  const ornek = sonuc ? sonuc.tablo[sonuc.baslikSatiri + 1] || [] : [];

  return (
    <Ekran baslik="Excel'den yapıştır" alt={v.k.ad} geri={geri}>
      <Text style={s.ikinci}>Excel'deki oda listesini başlık satırıyla birlikte kopyalayıp aşağıya yapıştırın. Kolonlar (Adı, Soyadı, Oda no, Tipi, Giriş/Ara/Çıkış tarihi, Telefon…) başlıklarından tanınır; birleştirilmiş oda hücreleri odadaki herkese uygulanır.</Text>
      <FAlan etiket="Liste" cok value={metin} onChangeText={(t) => { setMetin(t); setSonuc(null); }} style={{ minHeight: 140, fontSize: 13 }} placeholder={'Adı\tSoyadı\tOda\tTipi\nAyşe\tKaya\t512\t3'} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <KucukDugme yazi="📋 Panodan yapıştır" onPress={async () => { const t = await Clipboard.getStringAsync(); setMetin(t); setSonuc(null); }} />
        <KucukDugme yazi="👀 Önizle" renk={R.navy} onPress={() => onizle()} />
      </View>
      {sonuc && sonuc.tablo.length ? (
        <>
          <Text style={s.ikinci}>Kolonlar{sonuc.baslikSatiri >= 0 ? ' (başlıklardan tanındı; yanlışsa dokunup değiştirin, seçiminiz hatırlanır)' : ' (başlık bulunamadı; sırayla eşleştirildi)'}:</Text>
          <ScrollView horizontal contentContainerStyle={{ gap: 6 }}>
            {sonuc.es.map((kk, i) => (
              <Pressable key={i} onPress={() => setSecKolon(secKolon === i ? null : i)} style={{ width: 130, borderWidth: 1.5, borderColor: secKolon === i ? R.gold : R.cizgi, borderRadius: 8, padding: 8, backgroundColor: R.beyaz }}>
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: R.navy }} numberOfLines={1}>{sonuc.basliklar[i] || 'Kolon ' + (i + 1)}</Text>
                <Text style={{ fontSize: 11, color: R.soluk }} numberOfLines={1}>{ornek[i] || ''}</Text>
                <Text style={{ fontSize: 12.5, color: kk === 'yok' ? R.soluk : R.altinYazi, fontWeight: '700', marginTop: 2 }} numberOfLines={1}>{(secenek.find((x) => x[0] === kk) || ['', kk])[1]}</Text>
              </Pressable>
            ))}
          </ScrollView>
          {secKolon != null ? (
            <Kart etiket={`“${sonuc.basliklar[secKolon] || 'Kolon ' + (secKolon + 1)}” ne?`}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {secenek.map(([k, a]) => <KucukDugme key={k} yazi={a} renk={sonuc.es[secKolon] === k ? R.gold : undefined} onPress={() => kolonDegis(secKolon, k)} />)}
              </View>
            </Kart>
          ) : null}
          {sonuc.veri.map((x: Onizleme, i) => (
            <View key={i} style={{ backgroundColor: R.beyaz, borderRadius: 12, borderWidth: 1, borderColor: R.cizgi, padding: 10, gap: 2, opacity: x.sorun && !x.uyari ? 0.5 : 1 }}>
              <View style={s.satir}><Text style={{ fontWeight: '700', color: R.navy, flex: 1 }}>{x.ad}</Text><Text style={{ fontSize: 12, color: x.sorun ? R.kirmizi : R.yesil }}>{x.sorun || x.bilgi || 'Yeni'}</Text></View>
              <Text style={{ fontSize: 12.5, color: R.yazi2 }}>{[x.telefon, x.dogum ? x.dogum.split('-').reverse().join('.') : x.dogumHam].filter(Boolean).join(' · ')}</Text>
              {anah.map((a) => { const oz = odaOzet(odaBilgi(v.k, x.odalar, a), true); return oz ? <Text key={a} style={{ fontSize: 12.5, color: R.yazi2 }}>🛏 {odaEtiket(v.k, a)}: {oz}</Text> : null; })}
              {x.odaUyari ? <Text style={{ fontSize: 12, color: '#b26a00' }}>⚠️ {x.odaUyari}</Text> : null}
            </View>
          ))}
          <Kart><View style={[s.satir, { alignItems: 'center' }]}><Text style={[s.govde, { flex: 1 }]}>Bu kişilerin hepsi doğum günü / kampanya mesajına izin verdi</Text><Anahtar deger={izin} degis={setIzin} etiket="İleti izni" /></View></Kart>
          <Dugme yazi={`✅ ${eklenecek} kişiyi ekle`} onPress={ekle} yukleniyor={bekle} devre={!eklenecek} />
        </>
      ) : sonuc ? <Text style={s.ikinci}>Yapıştırılan metinde satır bulunamadı.</Text> : null}
    </Ekran>
  );
}
