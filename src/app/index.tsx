import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useMisafir } from '../lib/misafir';
import { R } from '../lib/tema';

export default function Baslangic() {
  const m = useMisafir();
  if (!m.hazir) {
    return <View style={{ flex: 1, backgroundColor: R.navy, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={R.gold} /></View>;
  }
  return <Redirect href={m.kod ? '/bugun' : '/giris'} />;
}
