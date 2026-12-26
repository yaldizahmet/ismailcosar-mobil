import { router } from 'expo-router';
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Bos, Ekran, Kart, s } from '../../bilesen/ortak';
import { Anahtar, Cip, CipSirasi, Hata, Yukleniyor } from '../../bilesen/yonetim';
import { R } from '../../lib/tema';
import { al, bildir, hataYazi, sb, trTarih, useVeri, Yorum } from '../../lib/yonetim';

export default function Yorumlar() {
  const [filtre, setFiltre] = useState<'hepsi' | 'yayinda' | 'bekleyen'>('hepsi');
  const { veri, setVeri, hata, yukleniyor, yenile } = useVeri<Yorum[]>(() => al<Yorum[]>(sb.from('yorumlar').select('id,ad,ad_gorunen,tur,metin,tarih,yayinda,kaynak').order('olusturma', { ascending: false })));
  async function yayin(y: Yorum, v: boolean) {
    const eski = veri;
    setVeri((veri || []).map((x) => (x.id === y.id ? { ...x, yayinda: v } : x)));
    const { error } = await sb.from('yorumlar').update({ yayinda: v }).eq('id', y.id);
    if (error) { setVeri(eski); bildir('Güncellenemedi: ' + hataYazi(error)); }
  }
  const liste = (veri || []).filter((y) => filtre === 'hepsi' || (filtre === 'yayinda' ? y.yayinda : !y.yayinda));
  return (
    <Ekran baslik="Yorumlar" alt={veri ? `${veri.length} yorum · ${veri.filter((y) => y.yayinda).length} yayında` : undefined} geri={() => router.back()} yenile={yenile} yenileniyor={yukleniyor}>
      <CipSirasi>
        <Cip yazi="Tümü" secili={filtre === 'hepsi'} onPress={() => setFiltre('hepsi')} />
        <Cip yazi="Yayında" secili={filtre === 'yayinda'} onPress={() => setFiltre('yayinda')} />
        <Cip yazi="Yayında değil" secili={filtre === 'bekleyen'} onPress={() => setFiltre('bekleyen')} />
      </CipSirasi>
      {hata ? <Hata yazi={hata} tekrar={yenile} /> : null}
      {!veri ? (hata ? null : <Yukleniyor />) : !liste.length ? <Bos yazi="Yorum yok." /> : liste.map((y) => (
        <Kart key={y.id} style={{ opacity: y.yayinda ? 1 : 0.75 }}>
          <View style={s.satir}>
            <Text style={{ fontWeight: '800', fontSize: 15.5, color: R.navy, flex: 1 }}>{y.ad_gorunen || y.ad}</Text>
            <Anahtar deger={y.yayinda} degis={(v) => yayin(y, v)} etiket="Yayında" />
          </View>
          <Text style={{ fontSize: 12.5, color: R.soluk }}>{[y.tur, y.tarih && trTarih(y.tarih, true), y.kaynak].filter(Boolean).join(' · ')}</Text>
          <Text style={s.govde} numberOfLines={6}>{y.metin}</Text>
        </Kart>
      ))}
      <Text style={{ fontSize: 12.5, color: R.soluk, textAlign: 'center' }}>Yeni yorum ekleme ve fotoğraf web panelinde.</Text>
    </Ekran>
  );
}
