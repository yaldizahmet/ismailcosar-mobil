import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { oku, yaz } from '../lib/depo';
import { useMisafir } from '../lib/misafir';
import { Dua, dualarGetir } from '../lib/sunucu';
import { R } from '../lib/tema';

const KAT: Record<string, string> = { tavaf: 'Tavaf', say: "Sa'y", ziyaret: 'Ziyaret', hac: 'Hac günleri', genel: 'Genel' };
const SIRA = ['tavaf', 'say', 'ziyaret', 'hac', 'genel'];

function turTipi(tur?: string | null) { return tur === 'hac' ? 'hac' : tur === 'kultur' ? 'kultur' : 'umre'; }

// Misafir: dualar (ofisin girdiği, yayındaki metinler). Telefonda saklanır; internet yoksa son indirilenler gösterilir.
export default function Dualar() {
  const m = useMisafir();
  const i = useSafeAreaInsets();
  const tip = turTipi(m.veri?.tur_turu ?? m.sonra?.tur_turu);
  const [l, setL] = useState<Dua[] | null>(null);
  const [kat, setKat] = useState<string | null>(null);
  const [acik, setAcik] = useState<number | null>(null);
  const [buyuk, setBuyuk] = useState(false);
  useEffect(() => {
    oku<Dua[] | null>('dualar', null).then((x) => setL((o) => o || x || null));
    dualarGetir().then((x) => { setL(x); yaz('dualar', x); }).catch(() => setL((o) => o || []));
  }, []);
  const liste = (l || []).filter((d) => (d.tur_turleri || []).includes(tip));
  const kategoriler = SIRA.filter((k) => liste.some((d) => d.kategori === k));
  const secili = kat && kategoriler.includes(kat) ? kat : kategoriler[0];
  const gorunen = liste.filter((d) => d.kategori === secili);
  const kapat = () => (router.canGoBack() ? router.back() : router.replace('/rehber'));
  return (
    <View style={{ flex: 1, backgroundColor: R.krem }}>
      <View style={{ backgroundColor: R.navy, paddingTop: i.top + 6, paddingBottom: 10, paddingHorizontal: 10, gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Pressable onPress={kapat} accessibilityRole="button" accessibilityLabel="Geri" style={{ padding: 8 }}><Text style={{ color: R.beyaz, fontSize: 22 }}>‹</Text></Pressable>
          <Text style={{ color: R.beyaz, fontSize: 18, fontWeight: '700', flex: 1 }}>🤲 Dualar</Text>
          <Pressable onPress={() => setBuyuk(!buyuk)} accessibilityRole="button" accessibilityLabel="Yazı boyutu" style={{ padding: 8 }}><Text style={{ color: R.goldl, fontWeight: '800' }}>{buyuk ? 'A−' : 'A+'}</Text></Pressable>
        </View>
        {kategoriler.length > 1 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {kategoriler.map((k) => (
              <Pressable key={k} onPress={() => { setKat(k); setAcik(null); }} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, backgroundColor: secili === k ? R.gold : 'transparent', borderWidth: 1, borderColor: R.gold }}>
                <Text style={{ color: secili === k ? R.navy : R.beyaz, fontWeight: '700' }}>{KAT[k] || k}</Text>
              </Pressable>
            ))}
          </ScrollView>
        ) : null}
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: i.bottom + 24 }}>
        {l == null ? <Text style={{ color: R.soluk }}>Yükleniyor…</Text> : !liste.length ? (
          <Text style={{ color: R.yazi, fontSize: 16, lineHeight: 23 }}>Dualar henüz eklenmedi. Ofisimiz ekledikçe burada görünecek.</Text>
        ) : gorunen.map((d) => {
          const ac = acik === d.id || gorunen.length === 1;
          return (
            <Pressable key={d.id} onPress={() => setAcik(ac ? null : d.id)} accessibilityRole="button"
              style={{ backgroundColor: R.beyaz, borderRadius: 14, padding: 16, gap: 10, borderWidth: 1, borderColor: ac ? R.gold : R.cizgi }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={{ flex: 1, fontSize: buyuk ? 20 : 17, fontWeight: '800', color: R.navy }}>{d.baslik}</Text>
                <Text style={{ color: R.soluk, fontSize: 18 }}>{ac ? '▾' : '▸'}</Text>
              </View>
              {ac ? (
                <>
                  {d.aciklama ? <Text style={{ color: R.altinYazi, fontSize: buyuk ? 16 : 14 }}>{d.aciklama}</Text> : null}
                  {d.arapca ? <Text selectable style={{ fontSize: buyuk ? 34 : 26, lineHeight: buyuk ? 60 : 46, color: R.navy, textAlign: 'right', writingDirection: 'rtl' }}>{d.arapca}</Text> : null}
                  {d.okunus ? <View style={{ gap: 4 }}><Text style={{ fontSize: 12, fontWeight: '700', color: R.soluk, letterSpacing: 1 }}>OKUNUŞU</Text><Text selectable style={{ fontSize: buyuk ? 20 : 16, lineHeight: buyuk ? 30 : 24, color: R.yazi, fontStyle: 'italic' }}>{d.okunus}</Text></View> : null}
                  {d.anlam ? <View style={{ gap: 4 }}><Text style={{ fontSize: 12, fontWeight: '700', color: R.soluk, letterSpacing: 1 }}>ANLAMI</Text><Text selectable style={{ fontSize: buyuk ? 20 : 16, lineHeight: buyuk ? 30 : 24, color: R.yazi }}>{d.anlam}</Text></View> : null}
                </>
              ) : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
