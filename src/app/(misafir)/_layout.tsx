import Tabs from 'expo-router/js-tabs';
import { Redirect } from 'expo-router';
import { Text } from 'react-native';
import { useMisafir } from '../../lib/misafir';
import { R } from '../../lib/tema';

const ikon = (e: string) => ({ focused }: { focused: boolean }) => <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.55 }}>{e}</Text>;

export default function MisafirDuzen() {
  const m = useMisafir();
  if (m.hazir && !m.kod) return <Redirect href="/giris" />;
  const okunmamis = (m.veri?.duyurular || []).filter((d) => d.onemli).length;
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: R.navy,
      tabBarInactiveTintColor: R.soluk,
      tabBarStyle: { backgroundColor: R.beyaz, borderTopColor: R.cizgi, height: 64, paddingBottom: 8, paddingTop: 6 },
      tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
    }}>
      <Tabs.Screen name="bugun" options={{ title: 'Bugün', tabBarIcon: ikon('🏠') }} />
      <Tabs.Screen name="biletler" options={{ title: 'Biletlerim', tabBarIcon: ikon('🎫') }} />
      <Tabs.Screen name="duyurular" options={{ title: 'Duyurular', tabBarIcon: ikon('📣'), tabBarBadge: okunmamis || undefined }} />
      <Tabs.Screen name="vakitler" options={{ title: 'Vakitler', tabBarIcon: ikon('🕌') }} />
      <Tabs.Screen name="acil" options={{ title: 'Acil', tabBarIcon: ikon('🆘') }} />
    </Tabs>
  );
}
