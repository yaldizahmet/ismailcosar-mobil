import { router } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Bos, Ekran, Kart, s } from '../../bilesen/ortak';
import { Hata, KucukDugme, Yukleniyor } from '../../bilesen/yonetim';
import { R } from '../../lib/tema';
import { al, GrupKayit, sb, trZaman, useVeri } from '../../lib/yonetim';

type Oy = { kafile_id: string; oyuncu: string; ad: string; katilimci_id: number | null };
type Ce = { kafile_id: string; oyuncu: string; dogru: boolean; zaman: string };
type Satir = { ad: string; kafile: string; kayitli: boolean; cevap: number; dogru: number; puan: number; son: string | null; sira: number };

// Web: yrSkor — 10 puan / doğru; eşit puanda o puana önce ulaşan üstte; eşitler aynı sırada
function skor(oy: Oy[], ce: Ce[]): Satir[] {
  const t = oy.map((o) => {
    const c = ce.filter((x) => x.oyuncu === o.oyuncu && x.kafile_id === o.kafile_id), d = c.filter((x) => x.dogru);
    const son = d.reduce<string | null>((m, x) => (!m || x.zaman > m ? x.zaman : m), null);
    return { ad: o.ad, kafile: o.kafile_id, kayitli: o.katilimci_id != null, cevap: c.length, dogru: d.length, puan: 10 * d.length, son, sira: 0 };
  }).filter((r) => r.cevap > 0).sort((a, b) => b.puan - a.puan || String(a.son || '9').localeCompare(String(b.son || '9')));
  let sira = 0, onceki: number | null = null;
  t.forEach((r, i) => { if (r.puan !== onceki) { sira = i + 1; onceki = r.puan; } r.sira = sira; });
  return t;
}

export default function Skorbord() {
  const [sekme, setSekme] = useState('genel');
  const { veri: v, hata, yenile, yukleniyor } = useVeri<{ gruplar: GrupKayit[]; tum: Satir[] }>(async () => {
    const gr = (await al<GrupKayit[]>(sb.from('kafileler').select('*').order('baslangic', { ascending: false }))).filter((k) => k.yarisma_konusu);
    const ids = gr.map((k) => k.id);
    if (!ids.length) return { gruplar: gr, tum: [] };
    const [oy, ce] = await Promise.all([al<Oy[]>(sb.from('yarisma_oyuncular').select('*').in('kafile_id', ids)), al<Ce[]>(sb.from('yarisma_cevaplar').select('kafile_id,oyuncu,dogru,zaman').in('kafile_id', ids))]);
    return { gruplar: gr, tum: skor(oy, ce) };
  });
  const geri = () => router.back();
  if (!v) return <Ekran baslik="Yarışma skorbordu" geri={geri}>{hata ? <Hata yazi={hata} tekrar={yenile} /> : <Yukleniyor />}</Ekran>;
  const sekmeler = v.gruplar.filter((k) => v.tum.some((r) => r.kafile === k.id));
  const ad = (id: string) => (v.gruplar.find((k) => k.id === id) || { ad: '?' }).ad;
  const genel = sekme === 'genel';
  let liste = genel ? v.tum : v.tum.filter((r) => r.kafile === sekme).map((r) => ({ ...r }));
  if (!genel) { let sira = 0, onceki: number | null = null; liste = liste.map((r, i) => { if (r.puan !== onceki) { sira = i + 1; onceki = r.puan; } return { ...r, sira }; }); }
  const ilk3 = liste.filter((r) => r.puan > 0 && r.sira <= 3).slice(0, 3);
  const gk = sekmeler.map((k) => { const r = v.tum.filter((x) => x.kafile === k.id), top = r.reduce((t, x) => t + x.puan, 0); return { k, n: r.length, ort: r.length ? top / r.length : 0, lider: r[0] }; }).filter((g) => g.n).sort((a, b) => b.ort - a.ort);
  const enCok = Math.max(1, ...gk.map((g) => g.ort));
  return (
    <Ekran baslik="Yarışma skorbordu" alt="Tur sonu ödülü için" geri={geri} yenile={yenile} yenileniyor={yukleniyor}>
      <ScrollView horizontal contentContainerStyle={{ gap: 6 }}>
        <KucukDugme yazi="🌍 Genel" renk={genel ? R.gold : undefined} onPress={() => setSekme('genel')} />
        {sekmeler.map((k) => <KucukDugme key={k.id} yazi={k.ad} renk={sekme === k.id ? R.gold : undefined} onPress={() => setSekme(k.id)} />)}
      </ScrollView>
      {ilk3.length ? (
        <Kart>
          <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', gap: 8 }}>
            {[1, 0, 2].filter((i) => ilk3[i]).map((i) => {
              const r = ilk3[i], h = [120, 90, 70][i], renk = ['#d4a017', '#9aa4b2', '#c07a3e'][i];
              return (
                <View key={i} style={{ flex: 1, alignItems: 'center' }}>
                  <Text style={{ fontSize: 28 }}>{['🥇', '🥈', '🥉'][r.sira - 1] || ''}</Text>
                  <Text style={{ fontWeight: '700', fontSize: 13.5, color: R.navy }} numberOfLines={1}>{r.ad}</Text>
                  {genel && sekmeler.length > 1 ? <Text style={{ fontSize: 11, color: R.soluk }} numberOfLines={1}>{ad(r.kafile)}</Text> : null}
                  <View style={{ height: h, alignSelf: 'stretch', marginTop: 6, backgroundColor: renk, borderTopLeftRadius: 10, borderTopRightRadius: 10, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: '#fff', fontWeight: '800', fontSize: 22 }}>{r.puan}</Text><Text style={{ color: '#fff', fontSize: 11 }}>puan</Text>
                  </View>
                </View>
              );
            })}
          </View>
        </Kart>
      ) : null}
      {genel && gk.length > 1 ? (
        <Kart etiket="Gruplar arası (yarışmacı başına ortalama)">
          {gk.map((g, i) => (
            <View key={g.k.id} style={{ gap: 4, marginBottom: 6 }}>
              <View style={s.satir}><Text style={{ fontSize: 13.5, color: R.navy, flex: 1 }}><Text style={{ fontWeight: '800' }}>{i + 1}.</Text> {g.k.ad}</Text><Text style={{ fontSize: 13 }}><Text style={{ fontWeight: '800' }}>{g.ort.toFixed(1).replace('.', ',')}</Text> · {g.n} kişi</Text></View>
              <View style={{ height: 12, backgroundColor: '#eef2f9', borderRadius: 6, overflow: 'hidden' }}><View style={{ height: '100%', width: `${Math.max(4, Math.round((100 * g.ort) / enCok))}%`, backgroundColor: i === 0 ? '#d4a017' : '#1e3a6e', borderRadius: 6 }} /></View>
              {g.lider ? <Text style={{ fontSize: 12, color: R.soluk }}>Grup birincisi: {g.lider.ad} · {g.lider.puan} puan</Text> : null}
            </View>
          ))}
        </Kart>
      ) : null}
      {!liste.length ? <Bos yazi="Henüz cevap veren yok. Sorular yolculuğun ilk günü açılır." /> : (
        <Kart etiket={`${genel ? 'Genel sıralama' : 'Grup sıralaması'} · ${liste.length} yarışmacı`}>
          {liste.map((r, i) => (
            <View key={i} style={[s.satir, { alignItems: 'center', paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderTopColor: R.cizgi }]}>
              <Text style={{ width: 34, fontWeight: '700', fontSize: r.puan > 0 && r.sira <= 3 ? 20 : 15 }}>{(r.puan > 0 && ['🥇', '🥈', '🥉'][r.sira - 1]) || r.sira}</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', color: R.navy }}>{r.ad} <Text style={{ fontSize: 11.5, color: r.kayitli ? R.yesil : R.soluk }}>{r.kayitli ? 'kayıtlı' : 'takma ad'}</Text></Text>
                <Text style={{ fontSize: 12, color: R.soluk }}>{genel && sekmeler.length > 1 ? ad(r.kafile) + ' · ' : ''}{r.dogru}/{r.cevap} doğru · son: {trZaman(r.son)}</Text>
              </View>
              <Text style={{ fontWeight: '800', fontSize: 18, color: R.navy }}>{r.puan}</Text>
            </View>
          ))}
        </Kart>
      )}
      <Text style={{ fontSize: 12.5, color: R.soluk, textAlign: 'center' }}>Her doğru cevap 10 puan. Eşit puanda o puana önce ulaşan üstte. Bu ekran yalnızca ofiste görünür.</Text>
    </Ekran>
  );
}
