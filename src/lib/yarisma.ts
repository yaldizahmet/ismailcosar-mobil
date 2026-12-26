// Bilgi yarışması kuralları: web misafir uygulamasındaki yr* fonksiyonlarının karşılığı.
// Günde 5 soru açılır; şehir etiketli sorular grubun o gün bulunduğu şehre göre öne alınır.
import { Kafile, Soru, YarismaVerisi } from './sunucu';
import { gunEkle, gunSayisi } from './zaman';

export const YR_GUNLUK = 5;
export type Cevaplar = Record<string, { s: number; g: string }>;

const sehirAnahtar = (s?: string | null) => {
  const n = (s || '').toLocaleLowerCase('tr');
  return /mek|makk/.test(n) ? 'mekke' : /medin|madin/.test(n) ? 'medine' : n;
};

function gunSehri(v: Kafile, t: string): string {
  const o = v.oteller || [];
  for (const h of o) if (h && h.sehir && h.giris && h.cikis && h.giris <= t && t < h.cikis) return sehirAnahtar(h.sehir);
  for (const h of o) if (h && h.sehir && h.giris && h.cikis && h.giris <= t && t <= h.cikis) return sehirAnahtar(h.sehir);
  return '';
}

export function siraliSorular(v: Kafile | null, y: YarismaVerisi | null): Soru[] {
  const l = y && Array.isArray(y.sorular) ? y.sorular : [];
  if (!v || !v.baslangic || !v.bitis || !l.some((q) => q.sehir)) return l;
  const kalan = l.slice(), sonuc: Soru[] = [];
  const gun = Math.max(1, gunSayisi(v.baslangic, v.bitis) + 1);
  const al = (f: (q: Soru) => boolean) => { for (let i = 0; i < kalan.length; i++) if (f(kalan[i])) return kalan.splice(i, 1)[0]; return null; };
  for (let d = 0; d < gun && kalan.length; d++) {
    const sh = gunSehri(v, gunEkle(v.baslangic, d));
    for (let j = 0; j < YR_GUNLUK && kalan.length; j++) {
      const q = (sh && al((q) => !!q.sehir && sehirAnahtar(q.sehir) === sh)) || al((q) => !q.sehir) || kalan.shift();
      if (q) sonuc.push(q);
    }
  }
  return sonuc.concat(kalan);
}

export const yolculukOncesi = (v: Kafile | null, bugun: string) => !!(v && v.baslangic && gunSayisi(v.baslangic, bugun) < 0);

export function acikSorular(v: Kafile | null, l: Soru[], bugun: string): Soru[] {
  if (v && v.bitis && gunSayisi(v.bitis, bugun) > 0) return l;     // tur bitti: hepsi açık
  if (yolculukOncesi(v, bugun)) return [];
  const gunNo = v && v.baslangic ? Math.max(0, gunSayisi(v.baslangic, bugun)) : 0;
  return l.slice(0, YR_GUNLUK * (gunNo + 1));
}

export const siradaki = (acik: Soru[], c: Cevaplar) => acik.find((q) => !c[q.id]) || null;
export const puan = (l: Soru[], c: Cevaplar) => l.reduce((p, q) => p + (c[q.id] && c[q.id].s === q.dogru ? 10 : 0), 0);
export const bugunCozulen = (c: Cevaplar, bugun: string) => Object.values(c).filter((x) => x.g === bugun).length;

// Grup sıralaması: puan çok olan üstte; eşit puanda o puana önce ulaşan üstte; eşitler aynı sırayı paylaşır.
export function tablo(y: YarismaVerisi | null, ad: string, benimPuan: number) {
  const tum = (y && y.tablo) || [], sunucuBen = tum.find((r) => r.ben);
  const zaman = (t?: string) => { const n = t ? Date.parse(t) : NaN; return isNaN(n) ? Infinity : n; };
  const l: { ad: string; puan: number; son: number; i: number; ben?: boolean; sira?: number }[] =
    tum.filter((r) => !r.ben).map((r, i) => ({ ad: r.ad, puan: +r.puan || 0, son: zaman(r.son), i }));
  if (ad) {
    const ayni = !!sunucuBen && (+sunucuBen.puan || 0) === benimPuan;
    l.push({ ad, puan: benimPuan, ben: true, son: benimPuan === 0 ? Infinity : ayni ? zaman(sunucuBen!.son) : Date.now(), i: ayni ? tum.indexOf(sunucuBen!) : tum.length });
  }
  l.sort((a, b) => b.puan - a.puan || a.son - b.son || a.i - b.i);
  l.forEach((r, i) => { r.sira = i && r.puan === l[i - 1].puan ? l[i - 1].sira : i + 1; });
  return l;
}
