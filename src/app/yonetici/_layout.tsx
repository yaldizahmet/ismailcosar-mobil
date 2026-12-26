import Stack from 'expo-router/stack';
import { View } from 'react-native';
import { useOturum, YoneticiSaglayici } from '../../lib/oturum';

function Izleyici({ children }: { children: React.ReactNode }) {
  const o = useOturum();
  // Her dokunuş "hareket" sayılır; 30 dakika dokunulmazsa oturum kapanır
  return <View style={{ flex: 1 }} onTouchStart={o.hareket}>{children}</View>;
}

export default function YoneticiDuzen() {
  return (
    <YoneticiSaglayici>
      <Izleyici>
        <Stack screenOptions={{ headerShown: false }} />
      </Izleyici>
    </YoneticiSaglayici>
  );
}
