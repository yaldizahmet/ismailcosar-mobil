import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { FAlan, FSecim, Ikili } from '../../bilesen/form';
import { Bos, Dugme, Ekran, Kart, s } from '../../bilesen/ortak';
import { Anahtar, Hata, KucukDugme, Rozet, Yukleniyor } from '../../bilesen/yonetim';
import { R } from '../../lib/tema';
import { al, bildir, hataYazi, onayla, sb, useVeri, YARISMA_KONULARI } from '../../lib/yonetim';

type Soru = { id?: number; konu: string; soru: string; siklar: string[]; dogru: number | null; aciklama: string | null; sira: number; sehir: string | null; yayinda: boolean };
type V = { liste: Soru[]; oyuncu: { ad: string; n: number }[] };

// 🧠 Bilgi yarışması soru bankası (web: renderYarisma / yarismaFormHtml / yarismaKaydet)
export default function Sorular() {
  const [konu, setKonu] = useState('umre');
  const [d, setD] = useState<Soru | null>(null);
  const [bekle, setBekle] = useState(false);
  const { veri: v, setVeri, hata, yenile, yukleniyor } = useVeri<V>(async () => {
    const [liste, oy, kf] = await Promise.all([al<Soru[]>(sb.from('bilgi_sorulari').select('*').order('sira')), al<{ kafile_id: string }[]>(sb.from('yarisma_oyuncular').select('kafile_id')), al<{ id: string; ad: string }[]>(sb.from('kafileler').select('id,ad'))]);
    const kAd: Record<string, string> = {}; kf.forEach((k) => { kAd[k.id] = k.ad; });
    const say: Record<string, number> = {}; oy.forEach((o) => { say[o.kafile_id] = (say[o.kafile_id] || 0) + 1; });
    return { liste, oyuncu: Object.entries(say).map(([id, n]) => ({ ad: kAd[id] || 'Grup', n })) };
  });
  const geri = () => router.back();
  if (!v) return <Ekran baslik="Bilgi yarışması" geri={geri}>{hata ? <Hata yazi={hata} tekrar={yenile} /> : <Yukleniyor />}</Ekran>;
  const l = v.liste.filter((x) => x.konu === konu).sort((a, b) => a.sira - b.sira || (a.id || 0) - (b.id || 0));
  const taslak = l.filter((x) => !x.yayinda).length;

  function yeni() { setD({ konu, sira: l.reduce((m, x) => Math.max(m, x.sira || 0), 0) + 10, dogru: null, yayinda: false, soru: '', siklar: ['', '', '', ''], aciklama: '', sehir: '' }); }
  async function kaydet() {
    if (!d) return;
    const tum = [0, 1, 2, 3].map((j) => (d.siklar[j] || '').trim());
    if (d.soru.trim().length < 5) { bildir('Soru metni gerekli.'); return; }
    if (d.dogru == null || !tum[d.dogru]) { bildir('Doğru şıkkı işaretleyin (şık boş olmamalı).'); return; }
    const siklar = tum.filter(Boolean), dogru = tum.slice(0, d.dogru).filter(Boolean).length; // boş şıklar atılır
    if (siklar.length < 2) { bildir('En az iki şık gerekli.'); return; }
    const k = { konu: d.konu, soru: d.soru.trim(), siklar, dogru, aciklama: (d.aciklama || '').trim() || null, sira: Number(d.sira) || 0, sehir: (d.sehir || '').trim() || null, yayinda: d.yayinda };
    setBekle(true);
    const { error } = d.id ? await sb.from('bilgi_sorulari').update(k).eq('id', d.id) : await sb.from('bilgi_sorulari').insert(k);
    setBekle(false);
    if (error) { bildir(hataYazi(error)); return; }
    setKonu(k.konu); setD(null); yenile();
  }
  async function yayin(x: Soru, y: boolean) {
    if (!v) return;
    const { error } = await sb.from('bilgi_sorulari').update({ yayinda: y }).eq('id', x.id);
    if (error) bildir(hataYazi(error)); else setVeri({ ...v, liste: v.liste.map((z) => (z.id === x.id ? { ...z, yayinda: y } : z)) });
  }
  async function topluYayin(y: boolean) {
    if (!v) return;
    if (!(await onayla('Emin misiniz?', `${YARISMA_KONULARI[konu]} sorularının tümü ${y ? 'yayınlansın (uygulamada görünsün)' : 'taslağa alınsın (uygulamadan kalksın)'}.`, y ? 'Yayınla' : 'Taslağa al'))) return;
    const { error } = await sb.from('bilgi_sorulari').update({ yayinda: y }).eq('konu', konu);
    if (error) bildir(hataYazi(error)); else setVeri({ ...v, liste: v.liste.map((z) => (z.konu === konu ? { ...z, yayinda: y } : z)) });
  }
  async function sil(x: Soru) {
    if (!v) return;
    if (!(await onayla('Soru silinsin mi?', x.soru + '\n\nMisafirlerin bu soruya verdiği cevaplar ve puanları da silinir.'))) return;
    const { error } = await sb.from('bilgi_sorulari').delete().eq('id', x.id);
    if (error) bildir(hataYazi(error)); else setVeri({ ...v, liste: v.liste.filter((z) => z.id !== x.id) });
  }

  if (d) {
    return (
      <Ekran baslik={d.id ? 'Soruyu düzenle' : 'Yeni soru'} geri={() => setD(null)}>
        <Kart>
          <FSecim etiket="Konu" deger={d.konu} degis={(x) => setD({ ...d, konu: x })} secenekler={Object.entries(YARISMA_KONULARI) as [string, string][]} />
          <Ikili>
            <FAlan etiket="Sıra (küçük önce)" value={String(d.sira ?? '')} onChangeText={(x) => setD({ ...d, sira: Number(x.replace(/\D/g, '')) || 0 })} keyboardType="number-pad" />
            <FAlan etiket="Şehir (isteğe bağlı)" value={d.sehir || ''} onChangeText={(x) => setD({ ...d, sehir: x })} maxLength={40} placeholder="Mekke, Medine" autoCapitalize="words" />
          </Ikili>
          <Text style={{ fontSize: 12, color: R.soluk }}>Şehir yazılırsa soru, grubun o şehirde kaldığı günlerde öne alınır.</Text>
          <FAlan etiket="Soru" value={d.soru} onChangeText={(x) => setD({ ...d, soru: x })} maxLength={400} cok placeholder="Ör. Tavaf kaç şavttan oluşur?" />
          <Text style={{ fontSize: 14, fontWeight: '600', color: R.yazi }}>Şıklar — doğru şıkkın harfine dokunun</Text>
          {[0, 1, 2, 3].map((j) => (
            <View key={j} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <Pressable onPress={() => setD({ ...d, dogru: j })} accessibilityRole="radio" accessibilityState={{ checked: d.dogru === j }} accessibilityLabel={`${'ABCD'[j]} doğru`}
                style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: d.dogru === j ? R.yesil : R.goldp, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontWeight: '800', color: d.dogru === j ? R.beyaz : R.navy }}>{d.dogru === j ? '✓' : 'ABCD'[j]}</Text>
              </Pressable>
              <View style={{ flex: 1 }}><FAlan etiket="" value={d.siklar[j] || ''} onChangeText={(x) => { const sk = d.siklar.slice(); sk[j] = x; setD({ ...d, siklar: sk }); }} maxLength={120} placeholder={j < 2 ? 'Şık (zorunlu)' : 'Şık (isteğe bağlı)'} /></View>
            </View>
          ))}
          <FAlan etiket="Açıklama (cevaptan sonra gösterilir)" cok value={d.aciklama || ''} onChangeText={(x) => setD({ ...d, aciklama: x })} maxLength={800} />
          <View style={[s.satir, { alignItems: 'center' }]}><Text style={s.govde}>Yayında (uygulamada görünsün)</Text><Anahtar deger={d.yayinda} degis={(x) => setD({ ...d, yayinda: x })} etiket="Yayında" /></View>
        </Kart>
        <Dugme yazi="💾 Kaydet" onPress={kaydet} yukleniyor={bekle} />
        <Dugme yazi="Vazgeç" ikincil onPress={() => setD(null)} />
      </Ekran>
    );
  }
  return (
    <Ekran baslik="Bilgi yarışması" alt="Misafir uygulamasındaki sorular" geri={geri} yenile={yenile} yenileniyor={yukleniyor}
      sag={<KucukDugme yazi="➕ Soru" renk={R.gold} onPress={yeni} />}>
      <Text style={s.ikinci}>Her gün sıradaki 5 soru açılır; doğru cevap 10 puan. Taslak sorular uygulamada görünmez.{v.oyuncu.length ? '\nOynayanlar: ' + v.oyuncu.map((o) => `${o.ad} · ${o.n} kişi`).join(' — ') : ''}</Text>
      <KucukDugme yazi="🏆 Tüm grupların skorbordu" onPress={() => router.push('/yonetici/skorbord')} />
      <ScrollView horizontal contentContainerStyle={{ gap: 6 }}>
        {Object.keys(YARISMA_KONULARI).map((k) => { const t = v.liste.filter((x) => x.konu === k); return <KucukDugme key={k} yazi={`${YARISMA_KONULARI[k]} (${t.filter((x) => x.yayinda).length}/${t.length})`} renk={k === konu ? R.gold : undefined} onPress={() => setKonu(k)} />; })}
      </ScrollView>
      {l.length ? (
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {taslak ? <KucukDugme yazi="✅ Tümünü yayınla" renk={R.yesil} onPress={() => topluYayin(true)} /> : null}
          <KucukDugme yazi="Tümünü taslağa al" onPress={() => topluYayin(false)} />
        </View>
      ) : null}
      {!l.length ? <Bos yazi="Bu konuda henüz soru yok. “Soru” ile başlayın." /> : l.map((x, i) => (
        <Kart key={x.id}>
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
            <Rozet yazi={x.yayinda ? 'Yayında' : 'Taslak'} renk={x.yayinda ? R.yesil : R.kirmizi} />
            {x.sehir ? <Rozet yazi={'📍 ' + x.sehir} renk={R.navy3} /> : null}
          </View>
          <Text style={{ fontWeight: '700', fontSize: 15.5, color: R.navy }}>{i + 1}. {x.soru}</Text>
          {(x.siklar || []).map((c, j) => <Text key={j} style={{ fontSize: 14, color: j === x.dogru ? R.yesil : R.yazi2, fontWeight: j === x.dogru ? '700' : '400' }}>{'ABCD'[j]}) {c}{j === x.dogru ? ' ✓' : ''}</Text>)}
          {x.aciklama ? <Text style={{ fontSize: 12.5, color: R.soluk }}>{x.aciklama}</Text> : null}
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <KucukDugme yazi={x.yayinda ? 'Taslağa al' : 'Yayınla'} renk={x.yayinda ? undefined : R.gold} onPress={() => yayin(x, !x.yayinda)} />
            <KucukDugme yazi="Düzenle" onPress={() => setD({ ...x, siklar: [...(x.siklar || []), '', '', '', ''].slice(0, 4) })} />
            <KucukDugme yazi="Sil" tehlike onPress={() => sil(x)} />
          </View>
        </Kart>
      ))}
    </Ekran>
  );
}
