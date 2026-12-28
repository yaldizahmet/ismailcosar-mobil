import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { FAlan, FSecim, Ikili } from '../../bilesen/form';
import { Bos, Dugme, Ekran, Kart, s } from '../../bilesen/ortak';
import { Anahtar, Hata, KucukDugme, Rozet, Yukleniyor } from '../../bilesen/yonetim';
import { R } from '../../lib/tema';
import { al, bildir, hataYazi, onayla, sb, useVeri } from '../../lib/yonetim';

type Dua = { id?: number; kategori: string; baslik: string; arapca: string | null; okunus: string | null; anlam: string | null; aciklama: string | null; tur_turleri: string[]; sira: number; yayinda: boolean };
const KAT: Record<string, string> = { tavaf: 'Tavaf', say: "Sa'y", ziyaret: 'Ziyaret', hac: 'Hac günleri', genel: 'Genel' };
const TUR: Record<string, string> = { umre: 'Umre', hac: 'Hac', kultur: 'Kültür turu' };

// 🤲 Dualar (web: renderDualar / duaFormHtml / duaKaydet). Misafir uygulamasında Rehber → Dualar.
export default function DualarYonetim() {
  const [kat, setKat] = useState('hepsi');
  const [d, setD] = useState<Dua | null>(null);
  const [bekle, setBekle] = useState(false);
  const { veri: v, setVeri, hata, yenile, yukleniyor } = useVeri<Dua[]>(() => al<Dua[]>(sb.from('dualar').select('*').order('kategori').order('sira')));
  const geri = () => router.back();
  if (!v) return <Ekran baslik="Dualar" geri={geri}>{hata ? <Hata yazi={hata} tekrar={yenile} /> : <Yukleniyor />}</Ekran>;
  const l = v.filter((x) => kat === 'hepsi' || x.kategori === kat);

  function yeni() { const k = kat === 'hepsi' ? 'tavaf' : kat; setD({ kategori: k, baslik: '', arapca: '', okunus: '', anlam: '', aciklama: '', tur_turleri: ['umre', 'hac'], sira: v!.filter((x) => x.kategori === k).reduce((m, x) => Math.max(m, x.sira), 0) + 10, yayinda: false }); }
  async function kaydet() {
    if (!d) return;
    const t = (x: string | null) => (x || '').trim() || null;
    const k = { kategori: d.kategori, baslik: d.baslik.trim(), arapca: t(d.arapca), okunus: t(d.okunus), anlam: t(d.anlam), aciklama: t(d.aciklama), tur_turleri: d.tur_turleri, sira: Number(d.sira) || 0, yayinda: d.yayinda };
    if (k.baslik.length < 2) { bildir('Başlık gerekli.'); return; }
    if (!k.arapca && !k.okunus && !k.anlam) { bildir('Arapça metin, okunuş ya da anlamdan en az biri gerekli.'); return; }
    if (!k.tur_turleri.length) { bildir('En az bir tur tipi seçin.'); return; }
    setBekle(true);
    const { error } = d.id ? await sb.from('dualar').update(k).eq('id', d.id) : await sb.from('dualar').insert(k);
    setBekle(false);
    if (error) { bildir(hataYazi(error)); return; }
    setKat(k.kategori); setD(null); yenile();
  }
  async function yayin(x: Dua, y: boolean) {
    const { error } = await sb.from('dualar').update({ yayinda: y }).eq('id', x.id);
    if (error) bildir(hataYazi(error)); else setVeri(v!.map((z) => (z.id === x.id ? { ...z, yayinda: y } : z)));
  }
  async function sil(x: Dua) {
    if (!(await onayla('Dua silinsin mi?', x.baslik))) return;
    const { error } = await sb.from('dualar').delete().eq('id', x.id);
    if (error) bildir(hataYazi(error)); else setVeri(v!.filter((z) => z.id !== x.id));
  }

  if (d) {
    return (
      <Ekran baslik={d.id ? 'Duayı düzenle' : 'Yeni dua'} geri={() => setD(null)}>
        <Kart>
          <FAlan etiket="Başlık" value={d.baslik} onChangeText={(x) => setD({ ...d, baslik: x })} maxLength={120} placeholder="Ör. Tavafa başlarken" />
          <Ikili>
            <FSecim etiket="Bölüm" deger={d.kategori} degis={(x) => setD({ ...d, kategori: x })} secenekler={Object.entries(KAT) as [string, string][]} />
            <FAlan etiket="Sıra (küçük önce)" value={String(d.sira ?? '')} onChangeText={(x) => setD({ ...d, sira: Number(x.replace(/\D/g, '')) || 0 })} keyboardType="number-pad" />
          </Ikili>
          <FAlan etiket="Arapça metin" cok value={d.arapca || ''} onChangeText={(x) => setD({ ...d, arapca: x })} style={{ fontSize: 22, textAlign: 'right', writingDirection: 'rtl' }} />
          <FAlan etiket="Okunuşu" cok value={d.okunus || ''} onChangeText={(x) => setD({ ...d, okunus: x })} />
          <FAlan etiket="Türkçe anlamı" cok value={d.anlam || ''} onChangeText={(x) => setD({ ...d, anlam: x })} />
          <FAlan etiket="Not (isteğe bağlı: ne zaman, kaç kez)" value={d.aciklama || ''} onChangeText={(x) => setD({ ...d, aciklama: x })} maxLength={300} />
          <Text style={{ fontSize: 14, fontWeight: '600', color: R.yazi }}>Hangi turlarda görünsün</Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {Object.entries(TUR).map(([k, ad]) => {
              const var_ = d.tur_turleri.includes(k);
              return (
                <Pressable key={k} onPress={() => setD({ ...d, tur_turleri: var_ ? d.tur_turleri.filter((x) => x !== k) : [...d.tur_turleri, k] })} accessibilityRole="checkbox" accessibilityState={{ checked: var_ }}
                  style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, borderWidth: 1.5, borderColor: var_ ? R.gold : R.cizgi, backgroundColor: var_ ? R.goldp : R.beyaz }}>
                  <Text style={{ fontWeight: '600', color: R.navy }}>{var_ ? '✓ ' : ''}{ad}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={[s.satir, { alignItems: 'center' }]}><Text style={s.govde}>Yayında (uygulamada görünsün)</Text><Anahtar deger={d.yayinda} degis={(x) => setD({ ...d, yayinda: x })} etiket="Yayında" /></View>
        </Kart>
        <Dugme yazi="💾 Kaydet" onPress={kaydet} yukleniyor={bekle} />
        <Dugme yazi="Vazgeç" ikincil onPress={() => setD(null)} />
      </Ekran>
    );
  }
  const taslak = v.filter((x) => !x.yayinda).length;
  return (
    <Ekran baslik="Dualar" alt="Misafir uygulamasında Rehber → Dualar" geri={geri} yenile={yenile} yenileniyor={yukleniyor}
      sag={<KucukDugme yazi="➕ Dua" renk={R.gold} onPress={yeni} />}>
      <Text style={s.ikinci}>Taslaklar uygulamada görünmez; metni kontrol edip “Yayınla”ya basın. Değişiklik misafirin telefonuna kendiliğinden gelir.</Text>
      <ScrollView horizontal contentContainerStyle={{ gap: 6 }}>
        <KucukDugme yazi={`Tümü (${v.length}${taslak ? ', ' + taslak + ' taslak' : ''})`} renk={kat === 'hepsi' ? R.gold : undefined} onPress={() => setKat('hepsi')} />
        {Object.keys(KAT).map((k) => <KucukDugme key={k} yazi={`${KAT[k]} (${v.filter((x) => x.kategori === k).length})`} renk={k === kat ? R.gold : undefined} onPress={() => setKat(k)} />)}
      </ScrollView>
      {!l.length ? <Bos yazi="Henüz dua yok. “Dua” ile başlayın." /> : l.map((x) => (
        <Kart key={x.id}>
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
            <Rozet yazi={x.yayinda ? 'Yayında' : 'Taslak'} renk={x.yayinda ? R.yesil : R.kirmizi} />
            <Rozet yazi={KAT[x.kategori] || x.kategori} renk={R.navy3} />
          </View>
          <Text style={{ fontWeight: '700', fontSize: 15.5, color: R.navy }}>{x.baslik}</Text>
          {x.arapca ? <Text numberOfLines={2} style={{ fontSize: 20, color: R.navy, textAlign: 'right', writingDirection: 'rtl' }}>{x.arapca}</Text> : null}
          {x.anlam ? <Text numberOfLines={2} style={{ fontSize: 13.5, color: R.yazi2 }}>{x.anlam}</Text> : null}
          <Text style={{ fontSize: 12, color: R.soluk }}>{x.tur_turleri.map((t) => TUR[t] || t).join(', ')} · Sıra {x.sira}</Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <KucukDugme yazi={x.yayinda ? 'Taslağa al' : 'Yayınla'} renk={x.yayinda ? undefined : R.gold} onPress={() => yayin(x, !x.yayinda)} />
            <KucukDugme yazi="Düzenle" onPress={() => setD({ ...x })} />
            <KucukDugme yazi="Sil" tehlike onPress={() => sil(x)} />
          </View>
        </Kart>
      ))}
    </Ekran>
  );
}
