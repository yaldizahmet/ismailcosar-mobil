import { useState } from 'react';
import { Alert, Pressable, Switch, Text, TextInput, View } from 'react-native';
import { bildirimIzni, Ilac } from '../lib/alarmlar';
import { useMisafir } from '../lib/misafir';
import { R } from '../lib/tema';
import { saatOku } from './form';
import { Dugme, Kart, s } from './ortak';

const kutu = { borderWidth: 1.5, borderColor: R.cizgi, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, color: R.yazi, backgroundColor: R.beyaz } as const;

// İlaç adları ve saatleri yalnızca bu telefonda tutulur (sağlık bilgisi sunucuya gönderilmez).
export default function IlacHatirlatici() {
  const m = useMisafir();
  const ilaclar = m.alarm.ilaclar || [];
  const [acik, setAcik] = useState(false);
  const [ad, setAd] = useState('');
  const [saat, setSaat] = useState('');
  const [saatler, setSaatler] = useState<string[]>([]);
  const [uyari, setUyari] = useState('');

  async function kaydet(l: Ilac[]) {
    if (l.some((x) => x.aktif)) {
      const ok = await bildirimIzni();
      setUyari(ok ? '' : 'Hatırlatmaların çalması için telefon ayarlarından bu uygulamaya bildirim izni verin.');
    }
    await m.alarmAyarla({ ...m.alarm, ilaclar: l });
  }

  function saatEkle() {
    const t = saatOku(saat);
    if (!t) { setUyari('Saati 08:30 gibi yazın.'); return; }
    setUyari('');
    if (!saatler.includes(t)) setSaatler([...saatler, t].sort());
    setSaat('');
  }

  async function ekle() {
    const t = saatOku(saat);
    const tum = t && !saatler.includes(t) ? [...saatler, t].sort() : saatler;
    if (!ad.trim()) { setUyari('İlacın adını yazın.'); return; }
    if (!tum.length) { setUyari('En az bir saat ekleyin.'); return; }
    await kaydet([...ilaclar, { id: Date.now().toString(36), ad: ad.trim().slice(0, 40), saatler: tum, aktif: true }]);
    setAd(''); setSaat(''); setSaatler([]); setAcik(false);
  }

  function sil(x: Ilac) {
    Alert.alert('Silinsin mi?', `${x.ad} hatırlatması kaldırılsın mı?`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => kaydet(ilaclar.filter((y) => y.id !== x.id)) },
    ]);
  }

  return (
    <Kart etiket="💊 İlaç hatırlatıcı">
      {ilaclar.length ? ilaclar.map((x) => (
        <View key={x.id} style={[s.satir, { paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: R.cizgi }]}>
          <Pressable onLongPress={() => sil(x)} style={{ flex: 1 }} accessibilityHint="Silmek için basılı tutun">
            <Text style={[s.govde, { fontWeight: '700' }, !x.aktif && { color: R.soluk }]}>{x.ad}</Text>
            <Text style={s.ikinci}>Her gün {x.saatler.join(', ')}</Text>
          </Pressable>
          <Pressable onPress={() => sil(x)} accessibilityRole="button" accessibilityLabel={`${x.ad} sil`} style={{ padding: 8 }}>
            <Text style={{ fontSize: 18 }}>🗑️</Text>
          </Pressable>
          <Switch value={x.aktif} onValueChange={(v) => kaydet(ilaclar.map((y) => (y.id === x.id ? { ...y, aktif: v } : y)))} trackColor={{ true: R.gold }} accessibilityLabel={`${x.ad} hatırlatması`} />
        </View>
      )) : <Text style={s.ikinci}>Düzenli kullandığınız ilacı ekleyin; telefonunuz her gün o saatte hatırlatsın.</Text>}

      {acik ? (
        <View style={{ gap: 10, marginTop: 6 }}>
          <TextInput value={ad} onChangeText={setAd} placeholder="İlacın adı (ör. Tansiyon ilacı)" placeholderTextColor={R.soluk} style={kutu} maxLength={40} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput value={saat} onChangeText={setSaat} placeholder="Saat (08:30)" placeholderTextColor={R.soluk} keyboardType="numbers-and-punctuation" maxLength={5} style={[kutu, { flex: 1 }]} onSubmitEditing={saatEkle} />
            <Pressable onPress={saatEkle} accessibilityRole="button" style={{ paddingHorizontal: 16, justifyContent: 'center', borderRadius: 10, borderWidth: 1.5, borderColor: R.gold, backgroundColor: R.goldp }}>
              <Text style={{ fontWeight: '700', color: R.navy }}>+ Saat</Text>
            </Pressable>
          </View>
          {saatler.length ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {saatler.map((t) => (
                <Pressable key={t} onPress={() => setSaatler(saatler.filter((y) => y !== t))} accessibilityLabel={`${t} kaldır`} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: R.goldp }}>
                  <Text style={{ color: R.navy, fontWeight: '600' }}>{t} ✕</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
          <Dugme yazi="Kaydet" onPress={ekle} />
          <Dugme yazi="Vazgeç" ikincil onPress={() => { setAcik(false); setUyari(''); }} />
        </View>
      ) : <Dugme yazi="+ İlaç ekle" ikincil onPress={() => setAcik(true)} />}

      {uyari ? <Text style={{ color: R.kirmizi, fontSize: 14 }}>{uyari}</Text> : null}
      <Text style={s.ikinci}>Bilgiler yalnızca bu telefonda saklanır, kimseyle paylaşılmaz. Hatırlatma telefonun saatine göre çalar.</Text>
    </Kart>
  );
}
