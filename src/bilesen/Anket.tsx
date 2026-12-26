import React, { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { cihazKimligi } from '../lib/cihaz';
import { oku, yaz } from '../lib/depo';
import { anketGonder } from '../lib/sunucu';
import { R } from '../lib/tema';
import { Dugme, Kart, s } from './ortak';

const SORULAR: [string, string][] = [['rehber', 'Rehberimiz'], ['otel', 'Oteller'], ['genel', 'Genel memnuniyet']];

// Yolculuk sonu memnuniyet anketi (web'deki anketKarti ile aynı sunucu fonksiyonu)
export function Anket({ kod }: { kod: string }) {
  const [gonderildi, setG] = useState<boolean | null>(null);
  const [p, setP] = useState<Record<string, number>>({ rehber: 0, otel: 0, genel: 0 });
  const [yorum, setYorum] = useState('');
  const [bekle, setBekle] = useState(false);
  const [hata, setHata] = useState('');
  useEffect(() => { oku<unknown>('anket-' + kod, null).then((x) => setG(!!x)); }, [kod]);
  if (gonderildi === null) return null;
  if (gonderildi) {
    return (
      <Kart etiket="📝 Anket" style={{ backgroundColor: R.goldp, borderColor: R.gold }}>
        <Text style={s.govde}>Değerlendirmeniz bize ulaştı, teşekkür ederiz.</Text>
        <Pressable onPress={() => setG(false)} accessibilityRole="button"><Text style={{ color: R.navy3, fontWeight: '600' }}>Değiştir</Text></Pressable>
      </Kart>
    );
  }
  async function gonder() {
    if (!p.rehber || !p.otel || !p.genel) { setHata('Lütfen üç soruya da yıldız verin.'); return; }
    setBekle(true); setHata('');
    try {
      const ok = await anketGonder(kod, await cihazKimligi(), p.rehber, p.otel, p.genel, yorum.trim());
      if (ok) { await yaz('anket-' + kod, { ...p, yorum, t: Date.now() }); setG(true); } else setHata('Gönderilemedi. Biraz sonra tekrar deneyin.');
    } catch { setHata('Bağlantı kurulamadı. İnternetinizi kontrol edip tekrar deneyin.'); }
    setBekle(false);
  }
  return (
    <Kart etiket="📝 Yolculuğunuz nasıldı?" style={{ backgroundColor: R.goldp, borderColor: R.gold }}>
      <Text style={s.ikinci}>Üç kısa soru. Yanıtınız isimsizdir; yalnızca firmamız görür.</Text>
      {SORULAR.map(([k, ad]) => (
        <View key={k} style={s.satir}>
          <Text style={s.govde}>{ad}</Text>
          <View style={{ flexDirection: 'row' }} accessibilityRole="radiogroup" accessibilityLabel={ad}>
            {[1, 2, 3, 4, 5].map((i) => (
              <Pressable key={i} onPress={() => setP({ ...p, [k]: i })} accessibilityRole="radio" accessibilityState={{ checked: p[k] === i }} accessibilityLabel={`${i} yıldız`} hitSlop={4}>
                <Text style={{ fontSize: 28, color: p[k] >= i ? R.gold : '#d9d2c0', paddingHorizontal: 2 }}>★</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ))}
      <TextInput value={yorum} onChangeText={setYorum} multiline maxLength={1000} placeholder="Eklemek istediğiniz bir şey var mı? (isteğe bağlı)" placeholderTextColor={R.soluk}
        style={{ minHeight: 80, borderWidth: 1.5, borderColor: R.cizgi, borderRadius: 12, padding: 12, fontSize: 16, backgroundColor: R.beyaz, color: R.yazi, textAlignVertical: 'top' }} />
      {hata ? <Text style={{ color: R.kirmizi }}>{hata}</Text> : null}
      <Dugme yazi="Gönder" onPress={gonder} yukleniyor={bekle} />
    </Kart>
  );
}
