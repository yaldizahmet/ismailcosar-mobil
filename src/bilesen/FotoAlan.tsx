import React, { useState } from 'react';
import { Image, Text, View } from 'react-native';
import { gorselYukle, resimSec } from '../lib/medya';
import { R } from '../lib/tema';
import { hataYazi } from '../lib/yonetim';
import { KucukDugme } from './yonetim';

// Kapak / yorum fotoğrafı: seç → küçült → tur-gorselleri deposuna yükle (web: gorselYukle)
export function FotoAlan({ etiket, deger, degis, tur }: { etiket: string; deger: string | null; degis: (u: string | null) => void; tur: 'tur-' | 'yorum-' }) {
  const [durum, setDurum] = useState('');
  const [bekle, setBekle] = useState(false);
  async function sec(kamera: boolean) {
    try {
      const l = await resimSec(tur === 'yorum-' ? 1000 : 1600, false, kamera);
      if (!l.length) return;
      setBekle(true); setDurum('Yükleniyor…');
      const u = await gorselYukle(l[0], tur);
      degis(u); setDurum('Yüklendi – kaydetmeyi unutmayın');
    } catch (e) { setDurum('Yüklenemedi: ' + hataYazi(e)); }
    setBekle(false);
  }
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 14, fontWeight: '600', color: R.yazi }}>{etiket}</Text>
      {deger ? <Image source={{ uri: deger }} style={tur === 'yorum-' ? { width: 120, height: 120, borderRadius: 8 } : { width: '100%', aspectRatio: 16 / 9, borderRadius: 10 }} resizeMode="cover" /> : <Text style={{ color: R.soluk, fontSize: 13 }}>Henüz fotoğraf yok</Text>}
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <KucukDugme yazi="🖼️ Galeriden" renk={R.navy} onPress={() => sec(false)} yukleniyor={bekle} />
        <KucukDugme yazi="📷 Çek" onPress={() => sec(true)} />
        {deger ? <KucukDugme yazi="Kaldır" tehlike onPress={() => { degis(null); setDurum('Kaydettiğinizde fotoğraf kaldırılır'); }} /> : null}
      </View>
      {durum ? <Text style={{ fontSize: 12.5, color: R.soluk }}>{durum}</Text> : null}
    </View>
  );
}
