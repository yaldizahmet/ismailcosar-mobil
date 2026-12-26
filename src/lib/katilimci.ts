// Katılımcı / oda / bilet mantığı — web admin panelindeki fonksiyonların birebir karşılığı
import { tarihOku } from '../bilesen/form';
import { geceSayisi, GrupKayit, KAFILE_URL, Musteri, sb, tabloOku, tarihOkuGenel, yeniKimlik } from './yonetim';

export type Oda = { no?: string; tip?: string; giris?: string; cikis?: string };
export type KatTam = { id: number; kafile_id: string; musteri_id: string; odalar: Record<string, string | Oda> | null; erisim: string | null; veli_id: number | null; kullanici_adi: string | null; sifre: string | null; ekleyebilir: boolean | null; son_giris: string | null };
export type MusteriTam = Musteri & { ileti_izni_tarih?: string | null };
export type Kisi = { kat: KatTam; m: MusteriTam };
export type BiletKayit = { id: number; katilimci_id: number; tur: string; baslik: string | null; tarih: string | null; saat: string | null; qr: string | null; resim: string | null; etkinlik: { tarih: string; saat: string; baslik: string } | null };

export const ODA_TIPLERI = ['Tek kişilik', '2 kişilik', '3 kişilik', '4 kişilik', '5 kişilik', 'Suit'];
export const BILET_TURLERI: Record<string, string> = { tren: '🚄 Tren', ucak: '✈️ Uçak', vize: '🛂 Vize', giris: '🎟️ Giriş belgesi', diger: '🎫 Diğer' };

export const adNorm = (a?: string | null) => String(a || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr');
export const adDuzelt = (a?: string | null) => String(a || '').trim().replace(/\s+/g, ' ');
export const telNorm = (t?: string | null) => { const d = String(t || '').replace(/\D/g, ''); return d.length >= 10 ? d.slice(-10) : d; };
export const basNorm = (t?: string | null) => String(t || '').toLocaleUpperCase('tr').replace(/İ/g, 'I').replace(/Ş/g, 'S').replace(/Ğ/g, 'G').replace(/Ü/g, 'U').replace(/Ö/g, 'O').replace(/Ç/g, 'C').replace(/[^A-Z0-9]/g, '');
export const kisaTarih = (t?: string | null) => (t ? t.slice(8, 10) + '.' + t.slice(5, 7) : '');
export function tipOku(t: string) { t = String(t || '').replace(/\s*\/\s*/g, '/').replace(/\s+/g, ' ').trim(); const n = t.match(/^(\d)\s*(kişilik|kisilik|k)?$/i); return n ? (n[1] === '1' ? 'Tek kişilik' : n[1] + ' kişilik') : t; }

export function odaAnahtarlari(k: GrupKayit | null) {
  const l: string[] = []; ((k && k.oteller) || []).filter((o) => o && o.ad).forEach((o) => { const a = o.sehir || o.ad || ''; if (!l.includes(a)) l.push(a); });
  return l.length ? l : ['Oda'];
}
export const otelAl = (k: GrupKayit | null, a: string) => ((k && k.oteller) || []).find((x) => x && x.ad && (x.sehir || x.ad) === a) || ({} as { giris?: string; cikis?: string; ad?: string });
export function odaBilgi(k: GrupKayit | null, odalar: KatTam['odalar'], a: string): Oda {
  const v = (odalar || {})[a], o = otelAl(k, a);
  const b: Oda = typeof v === 'string' ? { no: v } : { ...(v || {}) };
  b.giris = b.giris || o.giris || ''; b.cikis = b.cikis || o.cikis || '';
  return b;
}
export function odaEtiket(k: GrupKayit | null, a: string) { const o = otelAl(k, a); return o && o.ad && o.ad !== a ? a + ' (' + o.ad + ')' : a; }
export function odaOzet(b: Oda, tarihli?: boolean) {
  const p = [b.no ? 'Oda ' + b.no : '', b.tip].filter(Boolean).join(' · ');
  const g = geceSayisi(b.giris, b.cikis);
  return tarihli && b.giris && b.cikis ? p + (p ? ' · ' : '') + kisaTarih(b.giris) + '–' + kisaTarih(b.cikis) + (g ? ' (' + g + ' gece)' : '') : p;
}
export function odaKapasite(tip?: string) {
  if (!tip) return null; const t = basNorm(tip), ek = /EKSTRA|EXTRA|ILAVE/.test(t) ? 1 : 0;
  if (/^TEK|^SNGL|^SGL|^SINGLE/.test(t)) return 1 + ek;
  if (/^DBL|^DOUBLE|^TWN|^TWIN|^DUBLE/.test(t)) return 2 + ek;
  if (/^TRPL|^TRP|^TRIPLE/.test(t)) return 3 + ek;
  if (/^QUAD|^QDR|^QUADR/.test(t)) return 4 + ek;
  const n = String(tip).match(/(\d+)/); return n ? +n[1] + ek : null;
}
export function odaSorunlari(k: GrupKayit | null, kisiler: { ad: string; odalar: KatTam['odalar'] }[]) {
  const out: { otel: string; no: string; metin: string; adlar: string[] }[] = [];
  odaAnahtarlari(k).forEach((a) => {
    const grup: Record<string, { ad: string; tip?: string }[]> = Object.create(null);
    kisiler.forEach((x) => { const b = odaBilgi(k, x.odalar, a); if (b.no) (grup[b.no] = grup[b.no] || []).push({ ad: x.ad, tip: b.tip }); });
    Object.keys(grup).forEach((no) => {
      const l = grup[no], tipler = Array.from(new Set(l.map((x) => x.tip).filter(Boolean))) as string[];
      const kap = Math.min(...(tipler.map(odaKapasite).filter(Boolean) as number[]));
      const yer = odaEtiket(k, a) + ' · Oda ' + no;
      if (isFinite(kap) && l.length > kap) out.push({ otel: a, no, adlar: l.map((x) => x.ad), metin: `${yer}: ${tipler.join(' / ')} odada ${l.length} kişi (${l.map((x) => x.ad).join(', ')})` });
      else if (tipler.length > 1) out.push({ otel: a, no, adlar: l.map((x) => x.ad), metin: `${yer}: aynı odaya farklı oda tipleri girilmiş (${tipler.join(', ')})` });
    });
  });
  return out;
}
export function turdaDogum(dt?: string | null, bas?: string, bit?: string) {
  if (!dt || !bas) return '';
  bit = bit || bas;
  const md = dt.slice(5);
  for (let y = +bas.slice(0, 4); y <= +bit.slice(0, 4); y++) { const g = y + '-' + md; if (g >= bas && g <= bit) return '🎂 ' + kisaTarih(g); }
  return '';
}

export function musteriBul(l: MusteriTam[], ad: string, tel?: string, dogum?: string) {
  const a = adNorm(ad), t = telNorm(tel);
  return l.find((m) => adNorm(m.ad) === a && ((t && telNorm(m.telefon) === t) || (dogum && m.dogum_tarihi === dogum))) || null;
}
// Bir kişiyi müşteri tablosuna (yoksa) ekler; kimliğini döner. Eksik bilgileri tamamlar, var olanı ezmez.
export async function musteriHazirla(l: MusteriTam[], v: { ad: string; telefon: string; dogum: string; izin: boolean }) {
  const var_ = musteriBul(l, v.ad, v.telefon, v.dogum);
  if (var_) {
    const ek: Partial<MusteriTam> = {};
    if (!var_.telefon && v.telefon) ek.telefon = v.telefon;
    if (!var_.dogum_tarihi && v.dogum) ek.dogum_tarihi = v.dogum;
    if (v.izin && !var_.ileti_izni) { ek.ileti_izni = true; ek.ileti_izni_tarih = new Date().toISOString(); }
    if (Object.keys(ek).length) { const { error } = await sb.from('musteriler').update(ek).eq('id', var_.id); if (error) throw new Error(error.message); Object.assign(var_, ek); }
    return var_.id;
  }
  const m: MusteriTam = { id: yeniKimlik(), ad: v.ad, telefon: v.telefon || null, dogum_tarihi: v.dogum || null, ileti_izni: !!v.izin, ileti_izni_tarih: v.izin ? new Date().toISOString() : null };
  const { error } = await sb.from('musteriler').insert(m); if (error) throw new Error(error.message);
  l.push(m); return m.id;
}

export const kisiselLink = (k: GrupKayit, x: Kisi) => KAFILE_URL + '#' + k.kod + '~' + x.kat.erisim;
export function kisiselMesaj(k: GrupKayit, x: Kisi, cocuklar: Kisi[]) {
  return `Sayın ${x.m.ad}, ${k.ad} misafir uygulamasındaki kişisel bağlantınız:\n${kisiselLink(k, x)}\n\nKullanıcı adınız: ${x.kat.kullanici_adi || ''}\nŞifreniz: ${x.kat.sifre || ''}\n(Bağlantı açılmazsa uygulamada "Biletlerim"e dokunup bunlarla giriş yapabilirsiniz.)\n\nBu bağlantıyı açınca uygulamada "🎫 Biletlerim" bölümünde size ait biletler görünür; gişede oradaki QR kodu okutursunuz. Bağlantı size özeldir, başkasıyla paylaşmayın. Eşinizin/yakınınızın bağlantısını da aynı telefonda açabilirsiniz; ikinizin biletleri birlikte görünür.${cocuklar.length ? `\n\n${cocuklar.map((y) => y.m.ad).join(', ')} bilgileri de bu bağlantıda sizinle birlikte görünür.` : ''}`;
}

export function odaListesiMetni(k: GrupKayit, liste: Kisi[]) {
  const anah = odaAnahtarlari(k);
  const tarih = k.baslangic ? kisaTarih(k.baslangic) + (k.bitis ? '–' + kisaTarih(k.bitis) : '') + ' · ' : '';
  const odaVar = liste.some((x) => anah.some((a) => odaBilgi(k, x.kat.odalar, a).no));
  const satirlar = ['*' + k.ad + ' – ' + (odaVar ? 'oda listesi' : 'katılımcı listesi') + '*', tarih + liste.length + ' kişi'];
  if (!odaVar) { satirlar.push(''); liste.forEach((x, i) => satirlar.push(i + 1 + '. ' + x.m.ad)); satirlar.push('', 'Oda numaraları henüz belli değil.'); return satirlar.join('\n'); }
  anah.forEach((a) => {
    const otel = (k.oteller || []).find((o) => (o.sehir || o.ad) === a);
    const og = otel && geceSayisi(otel.giris, otel.cikis);
    satirlar.push('', '🏨 *' + a + (otel && otel.ad && otel.ad !== a ? ' – ' + otel.ad : '') + '*' + (otel && otel.giris && otel.cikis ? ' (' + kisaTarih(otel.giris) + '–' + kisaTarih(otel.cikis) + (og ? ', ' + og + ' gece' : '') + ')' : ''));
    const grup: Record<string, string[]> = {}, tip: Record<string, string> = {}, odasiz: string[] = [];
    liste.forEach((x) => {
      const b = odaBilgi(k, x.kat.odalar, a);
      if (!b.no) { odasiz.push(x.m.ad); return; }
      const farkli = otel && (b.giris !== (otel.giris || '') || b.cikis !== (otel.cikis || '')) && b.giris && b.cikis;
      (grup[b.no] = grup[b.no] || []).push(x.m.ad + (farkli ? ' [' + kisaTarih(b.giris) + '–' + kisaTarih(b.cikis) + (geceSayisi(b.giris, b.cikis) ? ', ' + geceSayisi(b.giris, b.cikis) + ' gece' : '') + ']' : ''));
      if (b.tip && !tip[b.no]) tip[b.no] = b.tip;
    });
    Object.keys(grup).sort((p, q) => p.localeCompare(q, 'tr', { numeric: true })).forEach((o) => { satirlar.push('Oda ' + o + (tip[o] ? ' (' + tip[o] + ')' : '')); grup[o].forEach((ad) => satirlar.push('   • ' + ad)); });
    if (odasiz.length) { satirlar.push('Odası henüz belli değil (' + odasiz.length + '):'); odasiz.forEach((ad) => satirlar.push('   • ' + ad)); }
  });
  return satirlar.join('\n');
}

// ── Excel'den toplu yapıştırma (kolonlar başlık adından tanınır) ──
const KOLON_ADLARI: Record<string, string[]> = {
  sira: ['SN', 'SIRA', 'SIRANO', 'NO'],
  adsoyad: ['ADSOYAD', 'ADISOYADI', 'ADSOYADI', 'ISIMSOYISIM', 'ISIM', 'FULLNAME', 'NAME', 'YOLCU', 'MISAFIR', 'KATILIMCI'],
  ad: ['ADI', 'AD', 'FIRSTNAME'], soyad: ['SOYADI', 'SOYAD', 'SURNAME', 'LASTNAME'],
  telefon: ['TEL', 'TELEFON', 'GSM', 'CEP', 'CEPTEL', 'PHONE', 'TELNO'],
  dogum: ['DOGUMTARIHI', 'DTARIHI', 'DOGUM', 'DT', 'DTARIH', 'BIRTHDATE', 'DOB'],
  no: ['ODSY', 'ODANO', 'ODA', 'ODANUMARASI', 'ROOM', 'ROOMNO'], tip: ['TIPI', 'TIP', 'ODATIPI', 'ODATIP', 'TYPE', 'ROOMTYPE'],
  giris: ['GRSTRH', 'GIRIS', 'GIRISTARIHI', 'GRS', 'CHECKIN'], ara: ['ARATRH', 'ARA', 'ARATARIH', 'GECIS'], cikis: ['CKSTRH', 'CIKIS', 'CIKISTARIHI', 'CKS', 'CHECKOUT'],
};
export function kolonTahmin(baslik: string) { const b = basNorm(baslik); if (!b) return ''; for (const [k, l] of Object.entries(KOLON_ADLARI)) if (l.includes(b)) return k; return 'yok'; }
export function kolonSecenekleri(k: GrupKayit | null): [string, string][] {
  const anah = odaAnahtarlari(k), l: [string, string][] = [['yok', '— Kullanma'], ['adsoyad', 'Ad soyad'], ['ad', 'Ad'], ['soyad', 'Soyad'], ['telefon', 'Telefon'], ['dogum', 'Doğum tarihi'],
    ['no', 'Oda no' + (anah.length > 1 ? ' (tüm oteller)' : '')], ['tip', 'Oda tipi' + (anah.length > 1 ? ' (tüm oteller)' : '')], ['giris', 'Giriş tarihi (ilk otel)'], ['ara', 'Ara tarih'], ['cikis', 'Çıkış tarihi (son otel)']];
  if (anah.length > 1) anah.forEach((a) => l.push(['no:' + a, 'Oda no – ' + a], ['tip:' + a, 'Oda tipi – ' + a], ['giris:' + a, 'Giriş – ' + a], ['cikis:' + a, 'Çıkış – ' + a]));
  l.push(['sira', 'Sıra no (kullanma)']);
  return l;
}
function eskiSiraAlani(k: GrupKayit | null, i: number) {
  if (i < 3) return ['adsoyad', 'telefon', 'dogum'][i];
  const anah = odaAnahtarlari(k), j = i - 3, a = anah[Math.floor(j / 2)];
  return a ? (j % 2 ? 'tip:' : 'no:') + a : 'yok';
}
export const tabloImzasi = (b: string[]) => 'kt-kolon:' + b.map(basNorm).join('|');
export type Onizleme = { ad: string; telefon: string; dogumHam: string; dogum: string; odalar: Record<string, Oda>; sorun: string; uyari?: boolean; bilgi?: string; odaUyari?: string };
export function katilimciOnizle(k: GrupKayit, liste: Kisi[], musteriler: MusteriTam[], metin: string, elle?: string[] | null, kayitli?: string[] | null) {
  const tablo = tabloOku(metin);
  let bi = -1;
  for (let i = 0; i < Math.min(15, tablo.length); i++) {
    const kk = tablo[i].map(kolonTahmin), tan = kk.filter((x) => x && x !== 'yok' && x !== 'sira').length;
    if (tan >= 2 && kk.some((x) => x === 'ad' || x === 'adsoyad' || x === 'soyad') && !tablo[i].some((x) => /\d{1,2}[./]\d{1,2}[./]\d{2,4}/.test(x))) { bi = i; break; }
  }
  const basliklar = bi >= 0 ? tablo[bi] : [];
  const genislik = Math.max(0, ...tablo.map((s) => s.length));
  let es = elle;
  if (!es) { es = []; for (let i = 0; i < genislik; i++) es.push((kayitli && kayitli[i]) || (basliklar[i] ? kolonTahmin(basliklar[i]) || 'yok' : bi >= 0 ? 'yok' : eskiSiraAlani(k, i))); }
  const anah = odaAnahtarlari(k), onceki: Record<string, string> = {};
  const veri = tablo.slice(bi + 1).map((h) => {
    const al: Record<string, string> = {}; (es as string[]).forEach((kk, i) => { if (kk && kk !== 'yok' && kk !== 'sira' && h[i]) al[kk] = h[i]; });
    let ad = adDuzelt(al.adsoyad || [al.ad, al.soyad].filter(Boolean).join(' '));
    if (ad && ad === ad.toLocaleUpperCase('tr')) { const tr = /[İŞĞÜÖÇ]/.test(ad); ad = (tr ? ad.toLocaleLowerCase('tr') : ad.toLowerCase()).replace(/(^|[\s\-'])(\S)/g, (_m, x, y) => x + (tr ? y.toLocaleUpperCase('tr') : y.toUpperCase())); }
    if (!ad || ad.length < 2 || !/[a-zçğıöşüA-ZÇĞİÖŞÜ]/.test(ad)) return null;
    ['no', 'tip', 'giris', 'ara', 'cikis'].concat(anah.flatMap((a) => ['no:' + a, 'tip:' + a, 'giris:' + a, 'cikis:' + a])).forEach((kk) => {
      if ((es as string[]).includes(kk)) { if (al[kk]) onceki[kk] = al[kk]; else if (onceki[kk]) al[kk] = onceki[kk]; }
    });
    const v: Onizleme = { ad, telefon: al.telefon || '', dogumHam: al.dogum || '', dogum: '', odalar: {}, sorun: '' };
    anah.forEach((a, i) => {
      const e: Oda = {}, o = otelAl(k, a);
      const no = al['no:' + a] || al.no, tip = al['tip:' + a] || al.tip;
      let g = al['giris:' + a] || (i === 0 ? al.giris : i === 1 ? al.ara : '') || '';
      let c = al['cikis:' + a] || (i === anah.length - 1 ? al.cikis : i === 0 ? al.ara : '') || '';
      g = tarihOkuGenel(g); c = tarihOkuGenel(c);
      if (no) e.no = no; if (tip) e.tip = tipOku(tip);
      if (g && g !== o.giris) e.giris = g; if (c && c !== o.cikis) e.cikis = c;
      if (Object.keys(e).length) v.odalar[a] = e;
    });
    const dg = tarihOku(v.dogumHam, false);
    if (dg === null) { v.sorun = 'Doğum tarihi okunamadı, boş bırakılacak'; v.dogum = ''; v.uyari = true; } else v.dogum = dg;
    const m = musteriBul(musteriler, v.ad, v.telefon, v.dogum);
    if (m && liste.some((x) => x.m.id === m.id)) { v.sorun = 'Zaten listede'; v.uyari = false; } else if (m) v.bilgi = 'Kayıtlı müşteri';
    return v;
  }).filter(Boolean) as Onizleme[];
  const eklenecek = veri.filter((v) => !v.sorun || v.uyari);
  const sorunlar = odaSorunlari(k, liste.map((x) => ({ ad: x.m.ad, odalar: x.kat.odalar })).concat(eklenecek.map((v) => ({ ad: v.ad, odalar: v.odalar }))));
  eklenecek.forEach((v) => { const o = sorunlar.find((x) => x.adlar.includes(v.ad)); if (o) v.odaUyari = 'Oda ' + o.no + ' dolu: ' + o.adlar.length + ' kişi'; });
  return { veri, es: es as string[], basliklar, tablo, baslikSatiri: bi };
}
export async function katilimciTopluEkle(k: GrupKayit, liste: Kisi[], musteriler: MusteriTam[], onizleme: Onizleme[], izin: boolean) {
  const l = onizleme.filter((v) => !v.sorun || v.uyari);
  const yeniM: MusteriTam[] = [], kat: Record<string, unknown>[] = [], gorulen = new Set(liste.map((x) => x.m.id));
  for (const v of l) {
    let m = musteriBul(musteriler, v.ad, v.telefon, v.dogum);
    if (m) {
      const ek: Partial<MusteriTam> = {};
      if (!m.telefon && v.telefon) ek.telefon = v.telefon;
      if (!m.dogum_tarihi && v.dogum) ek.dogum_tarihi = v.dogum;
      if (izin && !m.ileti_izni) { ek.ileti_izni = true; ek.ileti_izni_tarih = new Date().toISOString(); }
      if (Object.keys(ek).length && !yeniM.includes(m)) { const { error } = await sb.from('musteriler').update(ek).eq('id', m.id); if (error) throw new Error(error.message); Object.assign(m, ek); }
    } else {
      m = { id: yeniKimlik(), ad: v.ad, telefon: v.telefon || null, dogum_tarihi: v.dogum || null, ileti_izni: izin, ileti_izni_tarih: izin ? new Date().toISOString() : null };
      yeniM.push(m); musteriler.push(m);
    }
    if (gorulen.has(m.id)) continue;
    gorulen.add(m.id); kat.push({ kafile_id: k.id, musteri_id: m.id, odalar: v.odalar });
  }
  if (yeniM.length) { const { error } = await sb.from('musteriler').insert(yeniM); if (error) throw new Error(error.message); }
  if (kat.length) { const { error } = await sb.from('kafile_katilimcilar').insert(kat); if (error) throw new Error(error.message); }
  return kat.length;
}

// Bir grubun katılımcı ekranları için tüm veri (web: kafileKatilimcilar)
export async function katilimciVerisi(kafileId: string) {
  const [{ data: k, error: e0 }, { data: kat, error }, { data: mus }] = await Promise.all([
    sb.from('kafileler').select('*').eq('id', kafileId).single(),
    sb.from('kafile_katilimcilar').select('*').eq('kafile_id', kafileId),
    sb.from('musteriler').select('*'),
  ]);
  if (e0 || error || !k) throw new Error((e0 || error)?.message || 'Grup okunamadı');
  const katl = (kat || []) as KatTam[];
  const ids = katl.map((x) => x.id);
  const { data: bil } = ids.length ? await sb.from('kafile_biletler').select('*').in('katilimci_id', ids) : { data: [] };
  const musteriler = (mus || []) as MusteriTam[];
  const mm: Record<string, MusteriTam> = {}; musteriler.forEach((m) => { mm[m.id] = m; });
  const g = k as GrupKayit, anah = odaAnahtarlari(g);
  const liste: Kisi[] = katl.filter((x) => mm[x.musteri_id]).map((x) => ({ kat: x, m: mm[x.musteri_id] }))
    .sort((a, b) => String(odaBilgi(g, a.kat.odalar, anah[0]).no || '~').localeCompare(String(odaBilgi(g, b.kat.odalar, anah[0]).no || '~'), 'tr', { numeric: true }) || adNorm(a.m.ad).localeCompare(adNorm(b.m.ad), 'tr'));
  return { k: g, liste, musteriler, biletler: (bil || []) as BiletKayit[] };
}
export type KatVeri = Awaited<ReturnType<typeof katilimciVerisi>>;

// ── Biletteki isimden kişi bulma (web: biletAdBul / kisiBiletUyar / ocrTamAd / ocrKisi / biletKisiTahmin) ──
export type OcrAd = { soyad: string; ad: string; yazi: string };
export const harfSade = (s?: string | null) => String(s || '').toLocaleLowerCase('tr').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim();
// "ÇELİK/NİHAT", "YILMAZ / AYSE NUR MRS" → { soyad, ad, yazi }
export function biletAdBul(metin?: string | null): OcrAd | null {
  const m = String(metin || '').toLocaleUpperCase('tr').match(/([A-ZÇĞİÖŞÜ]{2,}(?:[ -][A-ZÇĞİÖŞÜ]{2,})?)\s*\/\s*([A-ZÇĞİÖŞÜ]{2,}(?: [A-ZÇĞİÖŞÜ]{2,}){0,2})/);
  if (!m) return null;
  const ad = m[2].replace(/\s+(MR|MRS|MS|MISS|MSTR|CHD|INF)$/, '');
  return { soyad: harfSade(m[1]), ad: harfSade(ad), yazi: m[1] + '/' + ad };
}
export function kisiBiletUyar(x: Kisi, o: OcrAd) {
  const p = harfSade(x.m.ad).split(' '), soyad = p[p.length - 1], ad = p.slice(0, -1).join(' ');
  return !!soyad && soyad === o.soyad.split(' ').pop() && !!ad && (o.ad.startsWith(ad.split(' ')[0]) || ad.startsWith(o.ad.split(' ')[0]));
}
export function ocrTamAd(liste: Kisi[], metin?: string | null): OcrAd | null {
  const kel = ' ' + harfSade(metin) + ' ';
  const a = liste.filter((x) => { const p = harfSade(x.m.ad).split(' ').filter((w) => w.length > 1); return p.length > 1 && p.every((w) => kel.includes(' ' + w + ' ')); });
  if (a.length !== 1) return null;
  const p = harfSade(a[0].m.ad).split(' ');
  return { soyad: p[p.length - 1], ad: p.slice(0, -1).join(' '), yazi: String(a[0].m.ad).toLocaleUpperCase('tr') };
}
export function ocrKisi(liste: Kisi[], o: OcrAd | null) { if (!o) return ''; const a = liste.filter((x) => kisiBiletUyar(x, o)); return a.length === 1 ? String(a[0].kat.id) : ''; }
export function biletKisiTahmin(liste: Kisi[], dosya: string, qr: string) {
  const n = (s: string) => adNorm(s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[^a-z0-9]+/g, ' ').trim();
  const hedef = ' ' + n(dosya.replace(/\.[a-z0-9]+$/i, '')) + ' ' + n(qr) + ' ';
  const ad = liste.filter((x) => { const p = n(x.m.ad).split(' ').filter((w) => w.length > 1); return p.length > 1 && p.every((w) => hedef.includes(' ' + w + ' ')); });
  return ad.length === 1 ? String(ad[0].kat.id) : '';
}

// ── Uçak rezervasyon PDF'i (grup PNR'ı) — web: rezCoz / rezEslestir ──
export type Ucus = { no: string; nereden: string; nk: string; nereye: string; vk: string; tarih: string; saat: string };
export type RezYolcu = { ad: string[]; bilet: string; kuponlar: { nk: string; vk: string; tarih: string }[]; katId: number | null };
export type Rez = { pnr: string; ucuslar: Ucus[]; yolcular: RezYolcu[]; eskiSil?: boolean };
export function rezCoz(satirlar: string[]): Rez {
  const metin = satirlar.join('\n'), pm = metin.match(/PNR\s*:\s*([A-Z0-9]{5,7})\b/), ucuslar: Ucus[] = [], yolcular: RezYolcu[] = [];
  satirlar.forEach((l) => {
    const m = l.match(/\b([A-Z0-9]{2}\d{2,4})\s+(.+?)\s*\(([A-Z]{3})\)\s+(.+?)\s*\(([A-Z]{3})\)\s+[A-Z]\s+(\d{2})\/(\d{2})\/(\d{4})\s+\S+\s+(\d{1,2}:\d{2})/);
    if (m && !ucuslar.some((f) => f.no === m[1] && f.nk === m[3])) ucuslar.push({ no: m[1], nereden: m[2].trim(), nk: m[3], nereye: m[4].trim(), vk: m[5], tarih: `${m[8]}-${m[7]}-${m[6]}`, saat: m[9].padStart(5, '0') });
  });
  let bas = satirlar.findIndex((l) => /PNR\s+Biletleri/i.test(l)); if (bas < 0) bas = 0;
  const dur = ['SOYAD', 'İSİM', 'ISIM', 'UÇUŞLAR', 'UCUSLAR', 'SOYAD/İSİM', 'PNR', 'BILETLERI', 'BİLETLERİ', 'TKNE'];
  let bekleyen: string[] = [], cur: RezYolcu | null = null;
  for (const l of satirlar.slice(bas + 1)) {
    if (/SSR|Transfer|Seçenekleri/i.test(l) && yolcular.length) break;
    const m = l.match(/([A-Z]{3})-([A-Z]{3})\s+(\d{2})\/(\d{2})\/(\d{4}).*?TKNE\s+(\d{3})\s?(\d{10})C(\d)/);
    const onu = (m ? l.slice(0, m.index) : l).split(/\s+/).filter((w) => /^[A-ZÇĞİÖŞÜ]{2,}$/.test(w) && !dur.includes(w));
    if (!m) { bekleyen = bekleyen.concat(onu); continue; }
    const ad = bekleyen.concat(onu); bekleyen = [];
    const no = m[6] + '-' + m[7], kupon = { nk: m[1], vk: m[2], tarih: `${m[5]}-${m[4]}-${m[3]}` };
    if (cur && cur.bilet === no) { cur.ad = cur.ad.concat(ad); cur.kuponlar.push(kupon); }
    else yolcular.push((cur = { ad, bilet: no, kuponlar: [kupon], katId: null }));
  }
  if (cur && bekleyen.length && !yolcular.length) (cur as RezYolcu).ad = (cur as RezYolcu).ad.concat(bekleyen);
  return { pnr: pm ? pm[1] : '', ucuslar, yolcular };
}
export function rezEslestir(liste: Kisi[], r: Rez) {
  r.yolcular.forEach((y) => {
    const ys = y.ad.map((w) => harfSade(w)).join(' ').split(' ').filter(Boolean);
    const a = liste.filter((x) => { const k = harfSade(x.m.ad).split(' ').filter(Boolean); return k.length && k.length === ys.length && k.every((w) => ys.includes(w)); });
    const b = a.length ? a : liste.filter((x) => { const k = harfSade(x.m.ad).split(' ').filter(Boolean); return k.length > 1 && k.every((w) => ys.includes(w)); });
    y.katId = b.length === 1 ? b[0].kat.id : null;
  });
  return r;
}
