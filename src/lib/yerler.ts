// Gidilecek yerler haritası için noktalar: oteller, koordinatı olan program maddeleri, turun şehirlerindeki şehir rehberi yerleri
import { Kafile, Mekan, normal } from './sunucu';

export type Yer = { tur: 'otel' | 'program' | 'gezi' | 'yemek'; ad: string; alt?: string; lat: number; lng: number; link?: string };

// "21.42, 39.82" ya da Google Haritalar bağlantısındaki @lat,lng / q=lat,lng / !3dlat!4dlng
export function koordinatBul(s?: string | null): { lat: number; lng: number } | null {
  const t = String(s || '');
  const r = [/^\s*(-?\d{1,2}\.\d+)\s*[,;\s]\s*(-?\d{1,3}\.\d+)\s*$/, /@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/, /[?&](?:q|query|ll|destination)=(-?\d{1,2}\.\d+)(?:,|%2C)\s*(-?\d{1,3}\.\d+)/i, /!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/];
  for (const x of r) { const m = x.exec(t); if (m) { const lat = +m[1], lng = +m[2]; if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && (lat || lng)) return { lat, lng }; } }
  return null;
}

export function turSehirleri(v: Kafile | null, mekanlar: Mekan[]) {
  const grup = Array.from(new Set((v?.oteller || []).map((o) => (o.sehir || '').trim()).filter(Boolean)));
  const out: { ad: string; l: Mekan[] }[] = [];
  grup.forEach((gs) => {
    const g = normal(gs);
    const es = mekanlar.filter((mk) => [mk.sehir, ...(mk.diger_adlar || [])].some((a) => { const x = normal(a); return x && (x === g || (x.length >= 4 && (g.includes(x) || x.includes(g)))); }));
    if (es.length && !out.some((o) => o.ad === es[0].sehir)) out.push({ ad: es[0].sehir, l: es });
  });
  return out;
}

export function yerleriTopla(v: Kafile | null, mekanlar: Mekan[]): Yer[] {
  const l: Yer[] = [];
  (v?.oteller || []).forEach((o) => {
    const k = o.lat != null && o.lng != null && (+o.lat || +o.lng) ? { lat: +o.lat, lng: +o.lng } : koordinatBul(o.konum);
    if (o.ad && k) l.push({ tur: 'otel', ad: o.ad, alt: [o.sehir, o.giris && o.cikis ? `${o.giris.slice(8, 10)}.${o.giris.slice(5, 7)} – ${o.cikis.slice(8, 10)}.${o.cikis.slice(5, 7)}` : ''].filter(Boolean).join(' · '), ...k });
  });
  (v?.program || []).forEach((p) => {
    const k = koordinatBul(p.konum) || koordinatBul(p.yer);
    if (p.baslik && k) l.push({ tur: 'program', ad: p.baslik, alt: [p.tarih ? `${p.tarih.slice(8, 10)}.${p.tarih.slice(5, 7)}` : '', p.saat, p.yer && !koordinatBul(p.yer) ? p.yer : ''].filter(Boolean).join(' · '), ...k });
  });
  turSehirleri(v, mekanlar).forEach((s) => s.l.forEach((mk) => {
    const k = mk.lat != null && mk.lng != null ? { lat: +mk.lat, lng: +mk.lng } : koordinatBul(mk.harita);
    if (k) l.push({ tur: mk.tur === 'yemek' ? 'yemek' : 'gezi', ad: mk.ad, alt: mk.aciklama || mk.sehir, link: /^https:\/\//.test(mk.harita || '') ? mk.harita! : undefined, ...k });
  }));
  return l;
}
