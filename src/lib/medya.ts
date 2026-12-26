// Fotoğraf seçme / küçültme / QR okuma / depoya yükleme (web panelindeki resimKucult, gorselYukle, qrOku karşılıkları)
import { scanFromURLAsync } from 'expo-camera';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import { sb } from './yonetim';

export type SecilenResim = { uri: string; dataUrl: string; base64: string; ad: string; genislik: number; yukseklik: number };

async function kucult(uri: string, enFazla: number) {
  const ref = await ImageManipulator.manipulate(uri).resize({ width: enFazla }).renderAsync();
  const r = await ref.saveAsync({ base64: true, compress: 0.82, format: SaveFormat.JPEG });
  return { uri: r.uri, base64: r.base64 || '', genislik: r.width, yukseklik: r.height };
}

// Galeriden (ya da kameradan) resim seç; en fazla `enFazla` px genişliğe küçültülmüş JPEG döner
export async function resimSec(enFazla = 1600, coklu = false, kamera = false): Promise<SecilenResim[]> {
  if (kamera) {
    const izin = await ImagePicker.requestCameraPermissionsAsync();
    if (!izin.granted) throw new Error('Kamera izni verilmedi.');
  }
  const ayar: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1, allowsMultipleSelection: coklu, selectionLimit: coklu ? 30 : 1 };
  const r = kamera ? await ImagePicker.launchCameraAsync(ayar) : await ImagePicker.launchImageLibraryAsync(ayar);
  if (r.canceled) return [];
  const out: SecilenResim[] = [];
  for (const a of r.assets) {
    const k = await kucult(a.uri, Math.min(enFazla, a.width || enFazla));
    out.push({ uri: a.uri, dataUrl: 'data:image/jpeg;base64,' + k.base64, base64: k.base64, ad: a.fileName || 'resim.jpg', genislik: k.genislik, yukseklik: k.yukseklik });
  }
  return out;
}

// Resimdeki QR kodları (telefonun kendi okuyucusuyla; resim hiçbir yere gönderilmez)
export async function qrlarOku(uri: string): Promise<string[]> {
  if (Platform.OS === 'web') return [];
  try {
    const l = await scanFromURLAsync(uri, ['qr', 'pdf417', 'aztec', 'datamatrix']);
    return Array.from(new Set(l.map((x) => x.data).filter(Boolean)));
  } catch { return []; }
}

function base64Bayt(b64: string) {
  const ikili = globalThis.atob(b64);
  const u = new Uint8Array(ikili.length);
  for (let i = 0; i < ikili.length; i++) u[i] = ikili.charCodeAt(i);
  return u;
}

// tur-gorselleri deposuna yükle (web ile aynı adlandırma); herkese açık adresi döner
export async function gorselYukle(r: SecilenResim, onEk: 'tur-' | 'yorum-') {
  const yol = onEk + Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '.jpg';
  const { error } = await sb.storage.from('tur-gorselleri').upload(yol, base64Bayt(r.base64), { contentType: 'image/jpeg', cacheControl: '31536000' });
  if (error) throw new Error(error.message);
  return sb.storage.from('tur-gorselleri').getPublicUrl(yol).data.publicUrl;
}
