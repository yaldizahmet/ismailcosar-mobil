import { useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { paylasimGunu, useKonumPaylasimDurumu } from '../lib/konumPaylasim';
import { useMisafir } from '../lib/misafir';
import { R } from '../lib/tema';
import { Kart, s } from './ortak';

export default function KonumPaylas() {
  const m = useMisafir();
  const [acik, ayarla] = useKonumPaylasimDurumu();
  const [uyari, setUyari] = useState('');
  if (!paylasimGunu(m.veri)) return null;
  async function degistir(v: boolean) {
    setUyari('');
    const ok = await ayarla(v, m.kod, m.erisim[0]);
    if (!ok) setUyari('Konum izni verilmedi. Telefon ayarlarından bu uygulamaya konum izni verebilirsiniz.');
  }
  return (
    <Kart etiket="📍 Konumumu rehberimle paylaş">
      <View style={[s.satir, { alignItems: 'center' }]}>
        <Text style={[s.govde, { flex: 1 }]}>{acik ? 'Açık — rehberiniz sizi grup haritasında görebilir.' : 'Kapalı'}</Text>
        <Switch value={acik} onValueChange={degistir} trackColor={{ true: R.gold }} accessibilityLabel="Konum paylaşımı" />
      </View>
      {uyari ? <Text style={{ color: R.kirmizi, fontSize: 14 }}>{uyari}</Text> : null}
      <Text style={s.ikinci}>Yalnızca yolculuk günlerinde ve uygulama açıkken, en fazla dakikada bir gönderilir. Sadece rehberiniz ve ofisimiz görür; geçmiş tutulmaz, yolculuk bitince silinir. İstediğiniz an kapatabilirsiniz.</Text>
    </Kart>
  );
}
