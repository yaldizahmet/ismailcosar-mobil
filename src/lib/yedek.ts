// Yedek: yönetici oturumuyla tüm tablolar okunur, tek JSON dosyası olarak telefonda oluşturulup paylaşma menüsüyle kaydedilir.
// Veri yalnızca bu telefona ve kullanıcının seçtiği yere gider (web: yedekIndir ile aynı tablolar).
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { sb } from './yonetim';

const TABLOLAR = ['musteriler', 'kafileler', 'kafile_katilimcilar', 'kafile_rehberleri', 'kafile_duyurular', 'kafile_anketler', 'turlar', 'fiyat_tablolari',
  'sezon_programlari', 'duyurular', 'basvurular', 'yorumlar', 'sehir_rehberi', 'sehir_merkezleri', 'dualar', 'kullanici_rolleri', 'bildirim_abonelikleri', 'ziyaretler',
  'bilgi_sorulari', 'yarisma_oyuncular', 'yarisma_cevaplar', 'kafile_biletler'];

export async function yedekAl(ilerle?: (t: string) => void) {
  const y: { aciklama: string; alindi: string; tablolar: Record<string, unknown[]> } = { aciklama: 'İsmail Coşar Turizm veritabanı yedeği', alindi: new Date().toISOString(), tablolar: {} };
  const sorun: string[] = [];
  for (const t of TABLOLAR) {
    ilerle?.(t);
    let tum: unknown[] | null = [];
    for (let i = 0; ; i += 1000) {
      const { data, error } = await sb.from(t).select('*').range(i, i + 999);
      if (error) { sorun.push(t); tum = null; break; }
      tum = tum.concat(data || []);
      if (!data || data.length < 1000) break;
    }
    if (tum) y.tablolar[t] = tum;
  }
  const d = new Date(), iki = (n: number) => String(n).padStart(2, '0');
  const ad = `ismailcosar-yedek-${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}-${iki(d.getHours())}${iki(d.getMinutes())}.json`;
  const metin = JSON.stringify(y, null, 1);
  const say = Object.values(y.tablolar).reduce((t, l) => t + l.length, 0);
  if (Platform.OS === 'web') {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([metin], { type: 'application/json' })); a.download = ad; a.click();
    return { say, sorun, ad };
  }
  const f = new File(Paths.cache, ad);
  if (f.exists) f.delete();
  f.create(); await Promise.resolve(f.write(metin));
  await Sharing.shareAsync(f.uri, { mimeType: 'application/json', dialogTitle: 'Yedeği kaydedin (kimseyle paylaşmayın)', UTI: 'public.json' });
  return { say, sorun, ad };
}
