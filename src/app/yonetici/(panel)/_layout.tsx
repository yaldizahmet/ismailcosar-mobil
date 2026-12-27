import Tabs from 'expo-router/js-tabs';
import { Redirect } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useOturum } from '../../../lib/oturum';
import { R } from '../../../lib/tema';
import { sb } from '../../../lib/yonetim';

const ikon = (e: string) => ({ focused }: { focused: boolean }) => <Text style={{ fontSize: 21, opacity: focused ? 1 : 0.55 }}>{e}</Text>;

export default function PanelDuzen() {
  const alt = useSafeAreaInsets().bottom;
  const o = useOturum();
  const [yeni, setYeni] = useState(0);
  const say = useCallback(async () => {
    if (o.rol !== 'admin') return;
    const { count } = await sb.from('basvurular').select('id', { count: 'exact', head: true }).eq('durum', 'yeni');
    setYeni(count || 0);
  }, [o.rol]);
  useEffect(() => { say(); const t = setInterval(say, 120000); return () => clearInterval(t); }, [say]);
  if (o.hazir && !o.rol) return <Redirect href="/yonetici" />;
  const admin = o.rol === 'admin';
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: R.navy, tabBarInactiveTintColor: R.soluk,
      tabBarStyle: { backgroundColor: R.beyaz, borderTopColor: R.cizgi, height: 64 + alt, paddingBottom: 8 + alt, paddingTop: 6 },
      tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
    }} screenListeners={{ focus: say }}>
      <Tabs.Screen name="ana" options={{ title: 'Panel', tabBarIcon: ikon('📊'), href: admin ? undefined : null }} />
      <Tabs.Screen name="basvurular" options={{ title: 'Başvurular', tabBarIcon: ikon('📥'), tabBarBadge: yeni || undefined, href: admin ? undefined : null }} />
      <Tabs.Screen name="gruplar" options={{ title: admin ? 'Gruplar' : 'Gruplarım', tabBarIcon: ikon('🧳') }} />
      <Tabs.Screen name="diger" options={{ title: admin ? 'Diğer' : 'Hesap', tabBarIcon: ikon(admin ? '☰' : '👤') }} />
    </Tabs>
  );
}
