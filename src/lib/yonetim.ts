// Yönetici bölümü veri katmanı: web admin paneliyle aynı Supabase tabloları ve aynı güvenlik kuralları (RLS).
// Yetkiyi veritabanı uygular; burada yalnız ekranlar seçilir. Web panelinin tablo/alan sözleşmesi değiştirilmez.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { useFocusEffect } from 'expo-router';
import { useCallback as _uc, useState as _us } from 'react';
import { Alert, Platform } from 'react-native';
import { SB_KEY, SB_URL } from './sunucu';

export const sb = createClient(SB_URL, SB_KEY, {
  auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false, storageKey: 'yonetici-oturum' },
});

export const SITE = 'https://ismailcosarturizm.com.tr/';
export const KAFILE_URL = SITE + 'kafile/';
export const REHBER_ALAN = '@rehber.ismailcosarturizm.com.tr';
export const TUR_TURLERI: Record<string, string> = { umre: 'Umre', hac: 'Hac', kultur: 'Kültür turu' };

export type Rol = 'admin' | 'rehber';
export type Basvuru = { id: number; created_at: string; form: string | null; program: string | null; ad_soyad: string | null; telefon: string | null; eposta: string | null; hizmet: string | null; kisi_sayisi: string | null; mesaj: string | null; veri: Record<string, string> | null; durum: string };
export type GrupKayit = { id: string; kod: string; ad: string; baslangic: string; bitis: string; rehber_ad: string | null; rehber_tel: string | null; oteller: (Partial<OtelForm> & { ad?: string })[] | null; program: Partial<ProgSatir>[] | null; aktif: boolean; tur_turu: string; yarisma_konusu: string | null; acil_tel?: string | null; inis_sehri?: string | null; donus_sehri?: string | null; yorum_link?: string | null; olusturma?: string };
export type Katilimci = { id: number; kafile_id: string; musteri_id: string | null; odalar: Record<string, string | { no?: string; tip?: string }> | null; veli_id: number | null; kullanici_adi: string | null; son_giris: string | null };
export type Musteri = { id: string; ad: string; telefon: string | null; dogum_tarihi: string | null; ileti_izni: boolean | null };
export type GrupDuyuru = { id: number; kafile_id: string; baslik: string | null; metin: string; onemli: boolean; yazan: string | null; olusturma: string; bildirim: boolean | null; bildirim_sonuc: { toplam?: number; gonderilen?: number; hatali?: number } | null };
export type Anket = { id: number; kafile_id: string; rehber: number; otel: number; genel: number; yorum: string | null; olusturma: string };
export type Tur = { id: string; kategori: string; baslik: string; icon: string | null; tarih: string | null; sure: string | null; fiyat: string | null; para_birimi: string | null; aktif: boolean; one_cikan: boolean | null; kontenjan: string | null; gorsel: string | null };
export type SiteDuyuru = { id: number; metin: string; aktif: boolean; sira: number | null };
export type Yorum = { id: number; ad: string; ad_gorunen: string | null; tur: string | null; metin: string; tarih: string | null; yayinda: boolean; kaynak: string | null };

export const DURUMLAR: [string, string, string][] = [
  ['yeni', '🆕 Yeni', '#dc3545'], ['arandi', '📞 Arandı', '#C9972B'], ['kayit', '✅ Kayıt oldu', '#2e7d32'], ['iptal', '✖️ İlgilenmiyor', '#8a8a8a'], ['spam', '🚫 Spam', '#6c757d'],
];
export const FORM_AD: Record<string, string> = { 'umre-kayit': 'Umre Kayıt', 'hac-kayit': 'Hac Kayıt', 'tur-kayit': 'Tur Kayıt', 'iletisim-formu': 'İletişim Formu', 'ana-sayfa-iletisim': 'Ana Sayfa Formu' };
export const DOGUM_MESAJI = 'Sayın {ad}, doğum gününüzü en içten dileklerimizle kutlarız. Nice sağlıklı, huzurlu ve hayırlı yıllara… İsmail Coşar Turizm';

export function waNumara(tel?: string | null) {
  let d = String(tel || '').replace(/\D/g, '');
  if (d.length === 10 && d[0] === '5') d = '90' + d; else if (d.length === 11 && d[0] === '0') d = '9' + d; else if (d.startsWith('00')) d = d.slice(2);
  return d.length >= 11 ? d : '';
}
export const telTemiz = (t?: string | null) => String(t || '').replace(/[^0-9+]/g, '');
export const epostaGecerli = (e?: string | null) => /^[^\s@<>"',;:()\\[\]]+@[^\s@<>"',;:()\\[\]]+\.[a-z]{2,}$/i.test(String(e || '').trim());

export const trTarih = (t?: string | null, yil = false) => (t ? new Date(t.length === 10 ? t + 'T12:00:00' : t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', ...(yil ? { year: 'numeric' } : {}) }) : '—');
export const trZaman = (t?: string | null) => (t ? new Date(t).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '—');
export function onceYazi(t?: string | null) {
  if (!t) return '';
  const dk = Math.round((Date.now() - Date.parse(t)) / 60000);
  if (dk < 1) return 'az önce'; if (dk < 60) return dk + ' dk önce';
  const sa = Math.round(dk / 60); if (sa < 24) return sa + ' sa önce';
  const g = Math.round(sa / 24); return g < 30 ? g + ' gün önce' : trTarih(t);
}
export const bugunIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const gunFark = (a: string, b: string) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000);

export function dogumGunuKalan(dt: string) {
  const b = new Date(); b.setHours(0, 0, 0, 0);
  const [, a, g] = dt.split('-').map(Number);
  let d = new Date(b.getFullYear(), a - 1, g);
  if (d < b) d = new Date(b.getFullYear() + 1, a - 1, g);
  return Math.round((d.getTime() - b.getTime()) / 86400000);
}
export const yaklasanDogumlar = (l: Musteri[], gun: number) =>
  l.filter((m) => m.dogum_tarihi && dogumGunuKalan(m.dogum_tarihi) <= gun)
    .map((m) => ({ m, kalan: dogumGunuKalan(m.dogum_tarihi as string) }))
    .sort((x, y) => x.kalan - y.kalan || x.m.ad.localeCompare(y.m.ad, 'tr'));

export const paylasMetni = (k: GrupKayit) =>
  `${k.ad} – Misafir uygulamanız:\n${KAFILE_URL}#${k.kod}\n\nBağlantıyı açıp "Ana ekrana ekle" ile telefonunuzun ana ekranına ekleyebilirsiniz.\nYola çıkmadan önce internet varken bir kez açın; yolculukta internet olmasa da program, otel ve namaz vakitleri görünür.\nGrup kodu: ${k.kod}`;

export const odaYazi = (v?: string | { no?: string; tip?: string }) => (!v ? '' : typeof v === 'string' ? v : [v.no, v.tip].filter(Boolean).join(' · '));

// Silme gibi geri alınamaz işlemlerden önce onay (web önizlemede tarayıcı onayı)
export function onayla(baslik: string, mesaj: string, evet = 'Sil'): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(typeof window !== 'undefined' && window.confirm(baslik + '\n\n' + mesaj));
  return new Promise((ok) => Alert.alert(baslik, mesaj, [{ text: 'Vazgeç', style: 'cancel', onPress: () => ok(false) }, { text: evet, style: 'destructive', onPress: () => ok(true) }], { cancelable: true, onDismiss: () => ok(false) }));
}
export function bildir(mesaj: string) {
  if (Platform.OS === 'web') { if (typeof window !== 'undefined') window.alert(mesaj); return; }
  Alert.alert('', mesaj);
}
export const hataYazi = (e: unknown) => {
  const m = (e as { message?: string })?.message || String(e);
  return /fetch|network/i.test(m) ? 'Bağlantı kurulamadı. İnternetinizi kontrol edin.' : m;
};

// Ekran verisi: yükle / yenile / hata (ekran her açıldığında tazelenir)
export function useVeri<T>(getir: () => Promise<T>, bag: unknown[] = []) {
  const [veri, setVeri] = _us<T | null>(null);
  const [hata, setHata] = _us('');
  const [yukleniyor, setY] = _us(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const yenile = _uc(async () => {
    setY(true);
    try { setVeri(await getir()); setHata(''); } catch (e) { setHata(hataYazi(e)); }
    setY(false);
  }, bag);
  useFocusEffect(_uc(() => { yenile(); }, [yenile]));
  return { veri, setVeri, hata, yukleniyor, yenile };
}
export async function al<T>(q: PromiseLike<{ data: T | null; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (data ?? ([] as unknown)) as T;
}

// ── Web panelinden aynen taşınan yardımcılar ──
export const yeniKimlik = () => 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => ((Math.random() * 16) | 0).toString(16));
const KOD_HARF = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function kafileKodUret(ad: string) {
  const tr: Record<string, string> = { Ç: 'C', Ğ: 'G', İ: 'I', I: 'I', Ö: 'O', Ş: 'S', Ü: 'U' };
  let on = String(ad || '').toLocaleUpperCase('tr').replace(/[ÇĞİIÖŞÜ]/g, (c) => tr[c]).replace(/[^A-Z]/g, ' ').trim().split(/\s+/)[0] || 'GRUP';
  on = on.slice(0, 8);
  return on + '-' + Array.from({ length: 5 }, () => KOD_HARF[Math.floor(Math.random() * KOD_HARF.length)]).join('');
}
export function tabloOku(metin: string): string[][] {
  const satirlar: string[][] = []; let satir: string[] = [], hucre = '', tirnak = false;
  const ayir = metin.includes('\t') ? '\t' : ';';
  for (let i = 0; i < metin.length; i++) {
    const c = metin[i];
    if (tirnak) {
      if (c === '"' && metin[i + 1] === '"') { hucre += '"'; i++; } else if (c === '"') tirnak = false; else hucre += c;
    } else if (c === '"' && hucre === '') tirnak = true;
    else if (c === ayir) { satir.push(hucre); hucre = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && metin[i + 1] === '\n') i++; satir.push(hucre); satirlar.push(satir); satir = []; hucre = ''; }
    else hucre += c;
  }
  if (hucre !== '' || satir.length) { satir.push(hucre); satirlar.push(satir); }
  return satirlar.map((s) => s.map((x) => x.replace(/\s+/g, ' ').trim())).filter((s) => s.some(Boolean));
}
export function tarihOkuGenel(s: string) {
  s = String(s || '').trim(); let m: RegExpMatchArray | null, g: number, a: number, y: number;
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) { y = +m[1]; a = +m[2]; g = +m[3]; }
  else if ((m = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4}|\d{2})$/))) { g = +m[1]; a = +m[2]; y = +m[3]; if (m[3].length === 2) y += 2000; }
  else return '';
  const t = new Date(Date.UTC(y, a - 1, g));
  return t.getUTCMonth() === a - 1 && t.getUTCDate() === g && y > 2000 ? `${y}-${String(a).padStart(2, '0')}-${String(g).padStart(2, '0')}` : '';
}
export function buyukHarfDuzelt(t: string) {
  t = String(t || ''); const tr = /[ÇĞİÖŞÜçğıöşü]/.test(t);
  return (tr ? t.toLocaleLowerCase('tr') : t.toLowerCase()).replace(/(^|[\s\-/(])(\S)/g, (_m, a, b) => a + (tr ? b.toLocaleUpperCase('tr') : b.toUpperCase()));
}
export type ProgSatir = { tarih: string; saat: string; baslik: string; yer: string; konum: string };
// Transfer listesi: her satırda tarih ve saat aranır; kalan yazılar sırayla "nereden → nereye"
export function programYapistir(metin: string): ProgSatir[] {
  const yeni: ProgSatir[] = [];
  tabloOku(metin || '').forEach((h) => {
    let tarih = '', saat = ''; const yazi: string[] = [];
    h.forEach((x) => {
      if (!tarih && tarihOkuGenel(x)) { tarih = tarihOkuGenel(x); return; }
      const sa = x.match(/^(\d{1,2})[:.](\d{2})$/); if (!saat && sa && +sa[1] < 24) { saat = sa[1].padStart(2, '0') + ':' + sa[2]; return; }
      if (!x || /^\d+$/.test(x) || /^(BUS|OTOBUS|OTOBÜS|VAN|ARAC|ARAÇ|MINIBUS|MİNİBÜS|TREN|TRAIN)$/i.test(x)) return;
      yazi.push(x);
    });
    if (!tarih || !yazi.length) return;
    const nereye = yazi[yazi.length - 1], nereden = yazi.length > 1 ? yazi[yazi.length - 2] : '';
    yeni.push({ tarih, saat, baslik: '🚌 ' + buyukHarfDuzelt(nereye), yer: buyukHarfDuzelt(nereden), konum: '' });
  });
  return yeni;
}
export type OtelForm = { sehir: string; ad: string; adres: string; adres_ar: string; tel: string; konum: string; giris?: string; cikis?: string; lat?: number; lng?: number };
export function otelKoordinat(o: { lat?: unknown; lng?: unknown } | null | undefined) {
  const a = Number(o && o.lat), b = Number(o && o.lng);
  return o && o.lat != null && o.lat !== '' && isFinite(a) && isFinite(b) && Math.abs(a) <= 90 && Math.abs(b) <= 180 && !(a === 0 && b === 0) ? { lat: a, lng: b } : null;
}
export function koordinatOku(s: string) { const m = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/.exec(String(s || '')); return m ? otelKoordinat({ lat: +m[1], lng: +m[2] }) : null; }
// Kaydetmeden önce: koordinatı olmayan oteller için konum bağlantısından enlem/boylam bul (web ile aynı sunucu fonksiyonu)
export async function otelKonumlariCoz(oteller: OtelForm[]) {
  const sorun: string[] = [];
  for (const o of oteller) {
    if (otelKoordinat(o) || !o.konum) continue;
    const k = koordinatOku(o.konum);
    if (k) { o.lat = k.lat; o.lng = k.lng; continue; }
    if (!/^https:\/\//.test(o.konum)) { sorun.push(o.ad); continue; }
    try {
      const { data, error } = await sb.functions.invoke('konum-bul', { body: { islem: 'link', url: o.konum } });
      const kk = !error && data && otelKoordinat(data);
      if (kk) { o.lat = kk.lat; o.lng = kk.lng; } else sorun.push(o.ad);
    } catch { sorun.push(o.ad); }
  }
  return sorun;
}
// Ortak otel listesi (web paneliyle aynı): bütün gruplarda girilmiş oteller + yeni finans modülünde eklenen oteller.
// Ayrı tablo yok; aynı şehir+ad bir kez, bilgisi en dolu (konumlu, en yeni) kayıt kullanılır.
export type HavuzOteli = { ad: string; sehir: string; adres: string; adres_ar: string; tel: string; konum: string; lat?: number; lng?: number };
export const otelSade = (s?: string | null) => String(s || '').replace(/[İIı]/g, 'i').replace(/[Şş]/g, 's').replace(/[Ğğ]/g, 'g').replace(/[Üü]/g, 'u').replace(/[Öö]/g, 'o').replace(/[Çç]/g, 'c').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
type HamOtel = { ad?: string; sehir?: string; adres?: string; adres_ar?: string; tel?: string; konum?: string; lat?: number; lng?: number };
type FinansOteli = { ad?: string; sehir?: string; adres?: string; adresAr?: string; telefon?: string; harita?: string; konum?: string; durum?: string };
export function otelHavuzuKur(gruplar: { oteller?: HamOtel[] | null; olusturma?: string | null }[], ekOteller: FinansOteli[]): HavuzOteli[] {
  const m = new Map<string, HavuzOteli & { zaman: string }>();
  const puan = (o: HavuzOteli) => (otelKoordinat(o) || o.konum ? 4 : 0) + (o.adres ? 1 : 0) + (o.adres_ar ? 1 : 0) + (o.tel ? 1 : 0);
  const ekle = (o: HamOtel, zaman: string) => {
    const ad = String(o.ad || '').trim(); if (!ad) return;
    const x = { ad, sehir: String(o.sehir || '').trim(), adres: o.adres || '', adres_ar: o.adres_ar || '', tel: o.tel || '', konum: o.konum || '', lat: o.lat, lng: o.lng, zaman };
    const a = otelSade(x.sehir) + '|' + otelSade(ad), v = m.get(a);
    if (!v || puan(x) > puan(v) || (puan(x) === puan(v) && x.zaman > v.zaman)) m.set(a, x);
  };
  gruplar.forEach((g) => (Array.isArray(g.oteller) ? g.oteller : []).forEach((o) => ekle(o || {}, g.olusturma || '')));
  ekOteller.filter((o) => o && o.durum !== 'iptal').forEach((o) => ekle({ ad: o.ad, sehir: o.sehir, adres: o.adres, adres_ar: o.adresAr, tel: o.telefon, konum: o.harita || o.konum }, ''));
  return [...m.values()].map(({ zaman: _z, ...o }) => o).sort((a, b) => (a.sehir + a.ad).localeCompare(b.sehir + b.ad, 'tr'));
}
export async function otelHavuzu(finans: boolean): Promise<HavuzOteli[]> {
  try {
    const [g, f] = await Promise.all([
      sb.from('kafileler').select('oteller,olusturma'),
      finans ? sb.from('finans_belge').select('ekOteller:veri->ekOteller').eq('id', 3).maybeSingle() : Promise.resolve({ data: null }),
    ]);
    const ek = (f.data as { ekOteller?: FinansOteli[] } | null)?.ekOteller;
    return otelHavuzuKur((g.data || []) as { oteller?: HamOtel[]; olusturma?: string }[], Array.isArray(ek) ? ek : []);
  } catch { return []; }
}
export const geceSayisi = (g?: string, c?: string) => { if (!g || !c) return null; const n = Math.round((Date.parse(c + 'T12:00:00Z') - Date.parse(g + 'T12:00:00Z')) / 86400000); return n > 0 ? n : null; };
export const YARISMA_KONULARI: Record<string, string> = { umre: 'Umre', hac: 'Hac', balkan: 'Balkan', ozbekistan: 'Özbekistan' };
export const YORUM_KATEGORI: Record<string, string> = { umre: 'Umre', hac: 'Hac', kultur: 'Kültür turu', genel: 'Genel' };
// Sitede görünen isim: soyadının ilk harfi hariç yıldız (veritabanındaki ad_maskele ile aynı kural)
export function adMaskele(ad?: string | null) {
  const t = String(ad || '').trim().replace(/\s+/g, ' ');
  const i = t.lastIndexOf(' ');
  if (i < 0) return t;
  const soy = Array.from(t.slice(i + 1));
  return t.slice(0, i) + ' ' + soy[0] + '*'.repeat(soy.length - 1);
}
export const turPaylasimLinki = (id: string, kaynak?: string) => 'https://ismailcosarturizm.com.tr/t/' + encodeURIComponent(id) + '.html' + (kaynak ? '?utm_source=' + kaynak : '');
export const turTarihYaz = (t?: string | null) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(t || '')); return m ? m[3] + '.' + m[2] + '.' + m[1] : String(t || ''); };
