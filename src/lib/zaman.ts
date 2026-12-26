// Web misafir uygulamasındaki (kafile/index.html) tarih ve namaz vakti hesaplarının birebir karşılığı.
// Kutsal topraklarda (umre/hac) saatler Suudi Arabistan saatidir (UTC+3, yaz saati yok).

export type An = { tarih: string; dk: number; y: number; m: number; g: number };

export function saatDilimi(kutsal: boolean): string | undefined {
  return kutsal ? 'Asia/Riyadh' : undefined;
}

export function simdi(kutsal: boolean, d: Date = new Date()): An {
  const p: Record<string, string> = {};
  new Intl.DateTimeFormat('en-CA', {
    timeZone: saatDilimi(kutsal), year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(d).forEach((x) => { p[x.type] = x.value; });
  return { tarih: `${p.year}-${p.month}-${p.day}`, dk: +p.hour * 60 + +p.minute + +p.second / 60, y: +p.year, m: +p.month, g: +p.day };
}

export function gunSayisi(a: string, b: string): number {
  const x = a.split('-'), y = b.split('-');
  return Math.round((Date.UTC(+y[0], +y[1] - 1, +y[2]) - Date.UTC(+x[0], +x[1] - 1, +x[2])) / 864e5);
}

export function tarihYaz(t: string, gunAdi = false): string {
  if (!t) return '';
  const x = t.split('-');
  return new Date(Date.UTC(+x[0], +x[1] - 1, +x[2], 12)).toLocaleDateString('tr-TR', gunAdi
    ? { day: 'numeric', month: 'long', weekday: 'long', timeZone: 'UTC' }
    : { day: 'numeric', month: 'long', timeZone: 'UTC' });
}

export function gunEtiketi(t: string, bugun: string): string {
  const f = gunSayisi(bugun, t);
  return f === 0 ? 'Bugün' : f === 1 ? 'Yarın' : f === -1 ? 'Dün' : tarihYaz(t, true);
}

export function saatDk(s?: string | null): number | null {
  const m = /^(\d{1,2}):(\d{2})/.exec(s || '');
  return m ? +m[1] * 60 + +m[2] : null;
}

export function saatYaz(h: number): string {
  let dk = Math.round(h * 60);
  dk = ((dk % 1440) + 1440) % 1440;
  return String(Math.floor(dk / 60)).padStart(2, '0') + ':' + String(dk % 60).padStart(2, '0');
}

export function gunEkle(t: string, n: number): string {
  const x = t.split('-');
  const d = new Date(Date.UTC(+x[0], +x[1] - 1, +x[2] + n));
  return d.toISOString().slice(0, 10);
}

// "YYYY-AA-GG" + dakika → gerçek an. Kutsal topraklarda Suudi saati (UTC+3), değilse telefonun saati.
export function anTarihi(tarih: string, dk: number, kutsal: boolean): Date {
  const x = tarih.split('-');
  const h = Math.floor(dk / 60), m = Math.round(dk % 60);
  if (kutsal) return new Date(Date.UTC(+x[0], +x[1] - 1, +x[2], h - 3, m));
  return new Date(+x[0], +x[1] - 1, +x[2], h, m);
}

export const SEHIRLER: Record<string, { ad: string; enlem: number; boylam: number }> = {
  mekke: { ad: 'Mekke', enlem: 21.4225, boylam: 39.8262 },
  medine: { ad: 'Medine', enlem: 24.4672, boylam: 39.6111 },
};
export const KABE = { enlem: 21.4225, boylam: 39.8262 };

export const VAKIT_ADLARI: [Vakit, string][] = [
  ['imsak', 'İmsak'], ['gunes', 'Güneş'], ['ogle', 'Öğle'], ['ikindi', 'İkindi'], ['aksam', 'Akşam'], ['yatsi', 'Yatsı'],
];
export type Vakit = 'imsak' | 'gunes' | 'ogle' | 'ikindi' | 'aksam' | 'yatsi';

// Ümmü'l-Kurâ (Mekke/Medine'de resmi): imsak 18.5°, yatsı akşamdan 90 dk sonra (Ramazan'da 120), ikindi Şâfiî.
// yontem 'yerel' (kültür turları): imsak 18°, yatsı 17° — yaklaşık değerdir.
export function namazVakitleri(t: { y: number; m: number; g: number }, enlem: number, boylam: number, dilim: number, ramazan: boolean, yontem?: 'yerel' | null): Record<Vakit, number> {
  const yerel = yontem === 'yerel';
  const D = Math.PI / 180;
  const sin = (d: number) => Math.sin(d * D), cos = (d: number) => Math.cos(d * D), tan = (d: number) => Math.tan(d * D);
  const asin = (x: number) => Math.asin(x) / D, acos = (x: number) => Math.acos(x) / D, atan2 = (y: number, x: number) => Math.atan2(y, x) / D;
  let y = t.y, m = t.m;
  const g = t.g;
  if (m <= 2) { y -= 1; m += 12; }
  const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
  const jd = Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + g + B - 1524.5 - boylam / 360;
  function gunes(k: number) {
    const d = jd + k - 2451545.0;
    const gq = (357.529 + 0.98560028 * d) % 360, q = (280.459 + 0.98564736 * d) % 360;
    const L = (q + 1.915 * sin(gq) + 0.02 * sin(2 * gq)) % 360, e = 23.439 - 0.00000036 * d;
    let RA = atan2(cos(e) * sin(L), cos(L)) / 15; RA = ((RA % 24) + 24) % 24;
    let eqt = q / 15 - RA; eqt = eqt - 24 * Math.round(eqt / 24);
    return { dek: asin(sin(e) * sin(L)), eqt };
  }
  function ogle(k: number) { const x = 12 - gunes(k).eqt; return ((x % 24) + 24) % 24; }
  function aci(a: number, k: number, yon: number) {
    const s = gunes(k), c = (-sin(a) - sin(s.dek) * sin(enlem)) / (cos(s.dek) * cos(enlem));
    return ogle(k) + (yon * acos(Math.max(-1, Math.min(1, c)))) / 15;
  }
  function ikindi(k: number) { const s = gunes(k); return aci(-Math.atan(1 / (1 + tan(Math.abs(enlem - s.dek)))) / D, k, 1); }
  let v: Record<Vakit, number> = { imsak: 5, gunes: 6, ogle: 12, ikindi: 13, aksam: 18, yatsi: 19.5 };
  for (let i = 0; i < 2; i++) {
    v = { imsak: aci(yerel ? 18 : 18.5, v.imsak / 24, -1), gunes: aci(0.833, v.gunes / 24, -1), ogle: ogle(v.ogle / 24), ikindi: ikindi(v.ikindi / 24), aksam: aci(0.833, v.aksam / 24, 1), yatsi: aci(17, v.yatsi / 24, 1) };
  }
  const fark = dilim - boylam / 15;
  const r = {} as Record<Vakit, number>;
  (Object.keys(v) as Vakit[]).forEach((k) => { r[k] = v[k] + fark; });
  if (!yerel) r.yatsi = r.aksam + (ramazan ? 2 : 1.5);
  return r;
}

export function ramazanMi(d: Date = new Date()): boolean {
  try {
    return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { month: 'numeric', timeZone: 'Asia/Riyadh' }).format(d) === '9';
  } catch {
    return false;
  }
}
