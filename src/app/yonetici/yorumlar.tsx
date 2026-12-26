import { router } from 'expo-router';
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Bos, Ekran, Kart, s } from '../../bilesen/ortak';
import { Anahtar, Cip, CipSirasi, Hata, KucukDugme, Yukleniyor } from '../../bilesen/yonetim';
import { R } from '../../lib/tema';
import { adMaskele, al, bildir, hataYazi, onayla, sb, trTarih, useVeri, Yorum, YORUM_KATEGORI } from '../../lib/yonetim';

export default function Yorumlar() {
  const [filtre, setFiltre] = useState<'hepsi' | 'yayinda' | 'bekleyen'>('hepsi');
  const { veri, setVeri, hata, yukleniyor, yenile } = useVeri<Yorum[]>(() => al<Yorum[]>(sb.from('yorumlar').select('*').order('olusturma', { ascending: false })));
  async function yayin(y: Yorum, v: boolean) {
    const eski = veri;
    setVeri((veri || []).map((x) => (x.id === y.id ? { ...x, yayinda: v } : x)));
    const { error } = await sb.from('yorumlar').update({ yayinda: v }).eq('id', y.id);
    if (error) { setVeri(eski); bildir('Güncellenemedi: ' + hataYazi(error)); }
  }
  async function sil(y: Yorum) {
    if (!(await onayla('Yorum silinsin mi?', `${y.ad} – kalıcı olarak silinir.`))) return;
    const { error } = await sb.from('yorumlar').delete().eq('id', y.id);
    if (error) bildir(hataYazi(error)); else setVeri((veri || []).filter((x) => x.id !== y.id));
  }
  const liste = (veri || []).filter((y) => filtre === 'hepsi' || (filtre === 'yayinda' ? y.yayinda : !y.yayinda));
  return (
    <Ekran baslik="Yorumlar" alt={veri ? `${veri.length} yorum · ${veri.filter((y) => y.yayinda).length} yayında` : undefined} geri={() => router.back()} yenile={yenile} yenileniyor={yukleniyor}
      sag={<KucukDugme yazi="➕ Yeni" renk={R.gold} onPress={() => router.push('/yonetici/yorum-duzenle')} />}>
      <CipSirasi>
        <Cip yazi="Tümü" secili={filtre === 'hepsi'} onPress={() => setFiltre('hepsi')} />
        <Cip yazi="Yayında" secili={filtre === 'yayinda'} onPress={() => setFiltre('yayinda')} />
        <Cip yazi="Yayında değil" secili={filtre === 'bekleyen'} onPress={() => setFiltre('bekleyen')} />
      </CipSirasi>
      {hata ? <Hata yazi={hata} tekrar={yenile} /> : null}
      {!veri ? (hata ? null : <Yukleniyor />) : !liste.length ? <Bos yazi="Yorum yok." /> : liste.map((y) => (
        <Kart key={y.id} style={{ opacity: y.yayinda ? 1 : 0.75 }}>
          <View style={s.satir}>
            <Text style={{ fontWeight: '800', fontSize: 15.5, color: R.navy, flex: 1 }}>{y.ad}{(y as Yorum & { gorsel?: string }).gorsel ? ' 📷' : ''}</Text>
            <Anahtar deger={y.yayinda} degis={(v) => yayin(y, v)} etiket="Yayında" />
          </View>
          <Text style={{ fontSize: 12.5, color: R.soluk }}>Sitede: {y.ad_gorunen || adMaskele(y.ad)} · {[YORUM_KATEGORI[(y as Yorum & { kategori?: string }).kategori || ''] || 'Genel', y.tur, y.tarih && trTarih(y.tarih, true)].filter(Boolean).join(' · ')}</Text>
          <Text style={s.govde} numberOfLines={6}>{y.metin}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <KucukDugme yazi="✏️ Düzenle" onPress={() => router.push(`/yonetici/yorum-duzenle?id=${y.id}`)} />
            <KucukDugme yazi="Sil" tehlike onPress={() => sil(y)} />
          </View>
        </Kart>
      ))}
    </Ekran>
  );
}
