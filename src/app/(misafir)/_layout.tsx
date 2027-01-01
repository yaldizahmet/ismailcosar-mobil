import Tabs from 'expo-router/js-tabs';
import { Redirect } from 'expo-router';
import { Text } from 'react-native';
import { useKonumPaylasimCalistir } from '../../lib/konumPaylasim';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { kutsalMi, useMisafir } from '../../lib/misafir';
import { R } from '../../lib/tema';

const ikon = (e: string) => ({ focused }: { focused: boolean }) => <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.55 }}>{e}</Text>;

export default function MisafirDuzen() {
  const alt = useSafeAreaInsets().bottom;
  const m = useMisafir();
  useKonumPaylasimCalistir(m.kod, m.erisim[0], m.veri);
  if (m.hazir && !m.kod) return <Redirect href="/giris" />;
  const kutsal = kutsalMi(m.veri);
  const okunmamis = (m.veri?.duyurular || []).filter((d) => d.onemli).length;
  // Tur sonrası (grup kapandı): yalnız Ana sayfa (hatıra, dualar, turlar) ve Vakit
  const sonra = !!m.kapali && !m.veri;
  const gizle = sonra ? null : undefined;
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: R.navy,
      tabBarInactiveTintColor: R.soluk,
      tabBarStyle: { backgroundColor: R.beyaz, borderTopColor: R.cizgi, height: 64 + alt, paddingBottom: 8 + alt, paddingTop: 6 },
      tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
    }}>
      <Tabs.Screen name="bugun" options={{ title: sonra ? 'Ana sayfa' : 'Bugün', tabBarIcon: ikon('🏠') }} />
      <Tabs.Screen name="biletler" options={{ title: 'Bilet', tabBarIcon: ikon('🎫'), href: gizle }} />
      <Tabs.Screen name="duyurular" options={{ title: 'Duyuru', tabBarIcon: ikon('📣'), tabBarBadge: okunmamis || undefined, href: gizle }} />
      <Tabs.Screen name="rehber" options={{ title: 'Rehber', tabBarIcon: ikon(kutsal ? '🕋' : '🧭'), href: gizle }} />
      <Tabs.Screen name="eglence" options={{ title: 'Yarışma', tabBarIcon: ikon('🧠'), href: gizle }} />
      <Tabs.Screen name="vakitler" options={{ title: 'Vakit', tabBarIcon: ikon('🕌'), href: kutsal || sonra ? undefined : null }} />
      <Tabs.Screen name="acil" options={{ title: 'Acil', tabBarIcon: ikon('🆘'), href: gizle }} />
    </Tabs>
  );
}
