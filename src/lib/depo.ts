import AsyncStorage from '@react-native-async-storage/async-storage';

// Telefonda saklanan küçük ayarlar ve son indirilen veri (çevrimdışı açılış için)
export async function oku<T>(anahtar: string, varsayilan: T): Promise<T> {
  try {
    const v = await AsyncStorage.getItem(anahtar);
    return v == null ? varsayilan : (JSON.parse(v) as T);
  } catch {
    return varsayilan;
  }
}

export async function yaz(anahtar: string, deger: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(anahtar, JSON.stringify(deger));
  } catch {
    // depolama dolu ya da erişilemez: sessizce geç, uygulama çalışmaya devam eder
  }
}

export async function sil(anahtar: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(anahtar);
  } catch {}
}
