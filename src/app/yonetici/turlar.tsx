import { router } from 'expo-router';
import React from 'react';
import { Linking, Text, View } from 'react-native';
import { Bos, Ekran, Kart, s } from '../../bilesen/ortak';
import { Anahtar, Hata, KucukDugme, Yukleniyor } from '../../bilesen/yonetim';
import { R } from '../../lib/tema';
import { al, bildir, hataYazi, sb, SITE, Tur, useVeri } from '../../lib/yonetim';

const KAT: Record<string, string> = { hac: '🕋 Hac', umre: '🌙 Umre', diger: '✈️ Diğer' };

export default function Turlar() {
  const { veri, setVeri, hata, yukleniyor, yenile } = useVeri<Tur[]>(() => al<Tur[]>(sb.from('turlar').select('id,kategori,baslik,icon,tarih,sure,fiyat,para_birimi,aktif,one_cikan,kontenjan,gorsel').order('kategori').order('tarih')));
  async function degis(t: Tur, alan: 'aktif' | 'one_cikan', v: boolean) {
    const eski = veri;
    setVeri((veri || []).map((x) => (x.id === t.id ? { ...x, [alan]: v } : x)));
    const { error } = await sb.from('turlar').update({ [alan]: v }).eq('id', t.id);
    if (error) { setVeri(eski); bildir('Güncellenemedi: ' + hataYazi(error)); }
  }
  const gruplar = Object.keys(KAT).concat(Array.from(new Set((veri || []).map((t) => t.kategori))).filter((k) => !KAT[k]));
  return (
    <Ekran baslik="Turlar" alt={veri ? `${veri.length} tur · ${veri.filter((t) => t.aktif).length} yayında` : undefined} geri={() => router.back()} yenile={yenile} yenileniyor={yukleniyor}>
      {hata ? <Hata yazi={hata} tekrar={yenile} /> : null}
      {!veri ? (hata ? null : <Yukleniyor />) : !veri.length ? <Bos yazi="Tur yok." /> : gruplar.map((k) => {
        const l = veri.filter((t) => t.kategori === k);
        if (!l.length) return null;
        return (
          <Kart key={k} etiket={`${KAT[k] || k} · ${l.length}`}>
            {l.map((t, i) => (
              <View key={t.id} style={{ paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: R.cizgi, gap: 6, opacity: t.aktif ? 1 : 0.6 }}>
                <Text style={{ fontWeight: '800', fontSize: 15.5, color: R.navy }}>{t.icon ? t.icon + ' ' : ''}{t.baslik}</Text>
                <Text style={s.ikinci}>{[t.tarih, t.sure, t.fiyat && `${t.fiyat} ${t.para_birimi || ''}`, t.kontenjan && 'Kontenjan: ' + t.kontenjan].filter(Boolean).join(' · ')}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <Anahtar deger={t.aktif} degis={(v) => degis(t, 'aktif', v)} etiket="Yayında" /><Text style={s.ikinci}>Yayında</Text>
                  <Anahtar deger={!!t.one_cikan} degis={(v) => degis(t, 'one_cikan', v)} etiket="Öne çıkan" /><Text style={s.ikinci}>Öne çıkan</Text>
                </View>
              </View>
            ))}
          </Kart>
        );
      })}
      <Text style={{ fontSize: 12.5, color: R.soluk, textAlign: 'center' }}>Fiyat, program, fotoğraf düzenleme ve yeni tur web panelinde.</Text>
      <KucukDugme yazi="🌐 Siteyi aç" onPress={() => Linking.openURL(SITE + 'turlar.html')} />
    </Ekran>
  );
}
