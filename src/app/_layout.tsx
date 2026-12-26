import Stack from 'expo-router/stack';
import { StatusBar } from 'expo-status-bar';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MisafirSaglayici } from '../lib/misafir';

// Uygulama açıkken gelen hatırlatma da ekranda görünsün
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

export default function KokDuzen() {
  return (
    <SafeAreaProvider>
      <MisafirSaglayici>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false }} />
      </MisafirSaglayici>
    </SafeAreaProvider>
  );
}
