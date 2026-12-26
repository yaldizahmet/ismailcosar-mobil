import { oku, yaz } from './depo';

// Web'deki anketCihaz karşılığı: bu telefona özel rastgele kimlik (yarışma ve anket için; kişisel bilgi içermez)
let onbellek: string | null = null;
export async function cihazKimligi(): Promise<string> {
  if (onbellek) return onbellek;
  let c = await oku<string>('cihaz', '');
  if (!c) { c = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12); await yaz('cihaz', c); }
  onbellek = c;
  return c;
}
