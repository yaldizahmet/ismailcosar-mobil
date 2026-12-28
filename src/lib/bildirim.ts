// Anlık bildirim (Expo push → Firebase). Jeton sunucuya kaydedilir; duyuru ve "Kayboldum" bildirimleri buraya gelir.
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { Platform } from 'react-native';

let kanallarHazir = false;
async function kanallar() {
  if (Platform.OS !== 'android' || kanallarHazir) return;
  await Notifications.setNotificationChannelAsync('duyuru', { name: 'Grup duyuruları', importance: Notifications.AndroidImportance.HIGH, sound: 'default' });
  await Notifications.setNotificationChannelAsync('yardim', { name: 'Yardım istekleri (Kayboldum)', importance: Notifications.AndroidImportance.MAX, sound: 'default', vibrationPattern: [0, 400, 200, 400, 200, 400] });
  kanallarHazir = true;
}

// İzin varsa (ya da verilirse) jetonu döndürür; Firebase ayarlı değilse ya da izin yoksa null
export async function pushJetonu(izinIste = true): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  try {
    await kanallar();
    let izin = await Notifications.getPermissionsAsync();
    if (!izin.granted && izinIste && izin.canAskAgain) izin = await Notifications.requestPermissionsAsync();
    if (!izin.granted) return null;
    const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
    const j = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
    return j.data || null;
  } catch { return null; }
}

// Bildirime dokununca ilgili ekrana git
export function bildirimDokunusunuDinle() {
  if (Platform.OS === 'web') return () => {};
  const git = (r: Notifications.NotificationResponse | null) => {
    const v = (r?.notification.request.content.data || {}) as { tip?: string; yol?: string; kafile?: string };
    if (v.tip === 'yardim' && v.kafile) router.push({ pathname: '/yonetici/grup/[id]', params: { id: v.kafile } });
    else if (v.tip === 'duyuru') router.push('/duyurular');
  };
  Notifications.getLastNotificationResponseAsync().then(git).catch(() => {});
  const a = Notifications.addNotificationResponseReceivedListener(git);
  return () => a.remove();
}
