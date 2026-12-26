import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Dugme, Ekran, Kart, s } from '../../bilesen/ortak';
import { Hata, Yukleniyor } from '../../bilesen/yonetim';
import { katilimciVerisi, KatVeri, Oda, odaAnahtarlari, odaBilgi, odaSorunlari } from '../../lib/katilimci';
import { R } from '../../lib/tema';
import { bildir, hataYazi, onayla, sb, useVeri } from '../../lib/yonetim';

// Toplu oda numarası girişi (web: topluOdaHtml/topluOdaKaydet) — rehber de kullanabilir
export default function OdaGir() {
  const { kafile } = useLocalSearchParams<{ kafile: string }>();
  const [deg, setDeg] = useState<Record<string, string>>({});
  const [bekle, setBekle] = useState(false);
  const { veri: v, hata } = useVeri<KatVeri>(() => katilimciVerisi(kafile), [kafile]);
  const geri = () => router.back();
  if (!v) return <Ekran baslik="Oda numaraları" geri={geri}>{hata ? <Hata yazi={hata} /> : <Yukleniyor />}</Ekran>;
  const anah = odaAnahtarlari(v.k);
  const anahtar = (id: number, a: string) => id + '|' + a;
  const deger = (id: number, a: string, od: Parameters<typeof odaBilgi>[1]) => deg[anahtar(id, a)] ?? (odaBilgi(v.k, od, a).no || '');

  async function kaydet() {
    if (!v) return;
    const yeni: Record<number, Record<string, string | Oda>> = {};
    v.liste.forEach((x) => {
      const od: Record<string, string | Oda> = JSON.parse(JSON.stringify(x.kat.odalar || {}));
      anah.forEach((a) => {
        const k = anahtar(x.kat.id, a); if (!(k in deg)) return;
        const val = deg[k].trim(); let e = od[a]; if (typeof e === 'string') e = { no: e }; const ee: Oda = { ...(e || {}) };
        if (val) ee.no = val; else delete ee.no;
        if (Object.keys(ee).length) od[a] = ee; else delete od[a];
      });
      yeni[x.kat.id] = od;
    });
    const degisen = v.liste.filter((x) => JSON.stringify(yeni[x.kat.id]) !== JSON.stringify(x.kat.odalar || {}));
    if (!degisen.length) { geri(); return; }
    const sorun = odaSorunlari(v.k, v.liste.map((x) => ({ ad: x.m.ad, odalar: yeni[x.kat.id] })));
    if (sorun.length && !(await onayla('Oda uyarısı', sorun.map((x) => '⚠️ ' + x.metin).join('\n') + '\n\nYine de kaydedilsin mi?', 'Kaydet'))) return;
    setBekle(true);
    for (const x of degisen) {
      const { error } = await sb.from('kafile_katilimcilar').update({ odalar: yeni[x.kat.id] }).eq('id', x.kat.id);
      if (error) { setBekle(false); bildir(x.m.ad + ': ' + hataYazi(error)); return; }
    }
    setBekle(false); bildir(`${degisen.length} kişinin odası kaydedildi.`); geri();
  }

  return (
    <Ekran baslik="Oda numaraları" alt={v.k.ad} geri={geri}>
      <Text style={s.ikinci}>Otelden gelen oda numaralarını yazın; aynı odadakilere aynı numarayı verin. Bitince en alttaki “Hepsini kaydet”e basın.</Text>
      <Kart>
        <View style={{ flexDirection: 'row', gap: 8, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: R.cizgi }}>
          <Text style={[s.etiket, { flex: 1 }]}>Ad soyad</Text>
          {anah.map((a) => <Text key={a} style={[s.etiket, { width: 84, textAlign: 'center' }]} numberOfLines={1}>{a}</Text>)}
        </View>
        {v.liste.map((x) => (
          <View key={x.kat.id} style={{ flexDirection: 'row', gap: 8, alignItems: 'center', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: R.cizgi }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, color: R.navy, fontWeight: '600' }}>{x.m.ad}</Text>
              {odaBilgi(v.k, x.kat.odalar, anah[0]).tip ? <Text style={{ fontSize: 11.5, color: R.soluk }}>{odaBilgi(v.k, x.kat.odalar, anah[0]).tip}</Text> : null}
            </View>
            {anah.map((a) => (
              <TextInput key={a} value={deger(x.kat.id, a, x.kat.odalar)} onChangeText={(t) => setDeg({ ...deg, [anahtar(x.kat.id, a)]: t })} keyboardType="numbers-and-punctuation"
                accessibilityLabel={`${x.m.ad} ${a} oda no`} style={{ width: 84, height: 44, borderWidth: 1.5, borderColor: R.cizgi, borderRadius: 10, textAlign: 'center', fontSize: 17, backgroundColor: R.beyaz, color: R.yazi }} />
            ))}
          </View>
        ))}
      </Kart>
      <Dugme yazi="💾 Hepsini kaydet" onPress={kaydet} yukleniyor={bekle} />
      <Dugme yazi="Vazgeç" ikincil onPress={geri} />
    </Ekran>
  );
}
