// Web misafir uygulamasının kullandığı aynı Supabase fonksiyonları (yalnız okuma / misafir girişi).
// Bu dosya web uygulamasının veritabanı sözleşmesini değiştirmez; yeni bir şey eklenirse yalnız EKLEME yapılır.
export const SB_URL = 'https://wpkjxwbvewwgdclbsdya.supabase.co';
export const SB_KEY = 'sb_publishable_bEXKjIeKKN4JrMkOPy3LQg_ZuSlEQNK';

export type ProgramMaddesi = { tarih: string; saat?: string; baslik: string; yer?: string; konum?: string };
export type Otel = { ad: string; sehir?: string; giris?: string; cikis?: string; tel?: string; adres?: string; adres_ar?: string; konum?: string; lat?: number; lng?: number };
export type Duyuru = { id: number; baslik: string; metin: string; onemli: boolean; yazan?: string; olusturma: string };
export type Kafile = {
  kod: string; ad: string; tur_turu: string; acil_tel: string | null; baslangic: string; bitis: string;
  rehber_ad: string | null; rehber_tel: string | null; oteller: Otel[] | null; program: ProgramMaddesi[] | null;
  yorum_link: string | null; duyurular: Duyuru[];
};
export type Bilet = { id: number; tur: string; baslik: string; tarih: string | null; saat: string | null; qr: string | null; resim: string | null; etkinlik: string | null };
export type OdaBilgisi = string | { no?: string; tip?: string };
export type Kisi = { erisim: string; ad: string; cocuk: boolean; odalar: Record<string, OdaBilgisi>; ekleyebilir: boolean; biletler: Bilet[] };
export type GirisSonucu = { kod?: string; erisim?: string; ad?: string; hata?: 'yanlis' | 'bekle' | 'oda' | 'izin' | string };

export async function rpc<T>(ad: string, govde: Record<string, unknown>): Promise<T> {
  const r = await fetch(`${SB_URL}/rest/v1/rpc/${ad}`, {
    method: 'POST',
    headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(govde),
  });
  if (!r.ok) throw new Error(`sunucu ${r.status}`);
  return (await r.json()) as T;
}

export const kafileGetir = (kod: string) => rpc<Kafile | null>('kafile_getir', { p_kod: kod });
export const girisKodsuz = (kullanici: string, sifre: string) => rpc<GirisSonucu>('misafir_giris_kodsuz', { p_kullanici: kullanici, p_sifre: sifre });
export const misafirEkle = (kod: string, kullanici: string, sifre: string, erisim: string[]) =>
  rpc<GirisSonucu>('misafir_ekle', { p_kod: kod, p_kullanici: kullanici, p_sifre: sifre, p_erisim: erisim });
export const biletlerim = (kod: string, erisim: string[]) => rpc<Kisi[]>('biletlerim', { p_kod: kod, p_erisim: erisim });

// Yeni finans modülü: kişinin kendi paketi (otel, tarih, oda, uçuş, dahil hizmetler) ve pakete özel program.
// Sunucuda filtrelenir; fiyat/maliyet gelmez. Pasif grupta ya da paket tanımlı değilse boş döner.
export type PaketOteli = { ad: string; adres?: string; adresAr?: string; telefon?: string; konum?: string } | null;
export type PaketKonaklama = { otel: PaketOteli; giris?: string; cikis?: string; odaNo?: string };
export type PaketUcus = { no?: string; guzergah?: string; tarih?: string; kalkis?: string; varis?: string };
export type Paket = {
  ad: string; sure?: number | string | null; gidis?: string; donus?: string;
  mekke?: PaketKonaklama; medine?: PaketKonaklama; gidisUcusu?: PaketUcus; donusUcusu?: PaketUcus;
  hizmetler?: string[]; not?: string;
};
export type PaketProgram = ProgramMaddesi & { aciklama?: string };
export type KisiPaketi = { erisim: string; paket: Paket | null; program: PaketProgram[] };
export const misafirPaketim = (kod: string, erisim: string[]) => rpc<KisiPaketi[]>('misafir_paketim', { p_kod: kod, p_erisim: erisim });

export function girisHataMetni(h?: string): string {
  return h === 'bekle' ? 'Çok fazla deneme yapıldı. Biraz bekleyip tekrar deneyin ya da rehberinize sorun.'
    : h === 'oda' ? 'Bu kişi sizinle aynı odada görünmüyor. Yalnızca oda arkadaşlarınızı ekleyebilirsiniz; farklıysa rehberinize sorun.'
    : h === 'izin' ? 'Başka kişi ekleme izniniz yok. Rehberinize danışın.'
    : 'Kullanıcı adı ya da şifre hatalı. Rehberinizin mesajındaki gibi yazın.';
}

// ── Bilgi yarışması ve anket (web uygulamasıyla aynı fonksiyonlar) ──
export type Soru = { id: number; soru: string; siklar: string[]; dogru: number; aciklama?: string; sehir?: string | null };
export type YarismaVerisi = { sorular: Soru[]; tablo?: { ad: string; puan: number; son?: string; ben?: boolean }[]; cevaplar?: { id: number; secim: number; gun: string }[]; kisi?: string };
export const yarismaGetir = (kod: string, oyuncu: string, erisim: string | null) => rpc<YarismaVerisi | null>('yarisma_getir', { p_kod: kod, p_oyuncu: oyuncu, p_erisim: erisim });
export const yarismaCevap = (kod: string, oyuncu: string, ad: string, cevaplar: { id: number; secim: number }[], erisim: string | null) =>
  rpc<boolean>('yarisma_cevap', { p_kod: kod, p_oyuncu: oyuncu, p_ad: ad, p_cevaplar: cevaplar, p_erisim: erisim });
export const anketGonder = (kod: string, cihaz: string, rehber: number, otel: number, genel: number, yorum: string) =>
  rpc<boolean>('anket_gonder', { p_kod: kod, p_cihaz: cihaz, p_rehber: rehber, p_otel: otel, p_genel: genel, p_yorum: yorum || null });

// ── Şehir rehberi (kültür turları) ──
export type Mekan = { id: number; sehir: string; diger_adlar?: string[] | null; tur: 'gezi' | 'yemek' | string; ad: string; aciklama?: string | null; harita?: string | null; sira?: number; lat?: number | null; lng?: number | null };
export async function sehirRehberi(): Promise<Mekan[]> {
  const r = await fetch(`${SB_URL}/rest/v1/sehir_rehberi?select=id,sehir,diger_adlar,tur,ad,aciklama,harita,sira,lat,lng&yayinda=eq.true&order=sira.desc`, {
    headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` },
  });
  if (!r.ok) throw new Error(`sunucu ${r.status}`);
  return (await r.json()) as Mekan[];
}

export const SITE = 'https://ismailcosarturizm.com.tr/';
export const VARSAYILAN_YORUM = 'https://maps.app.goo.gl/kcsyZAUVKr1JB5UH9';
export const yorumLink = (v: Kafile | null) => (v && /^https:\/\//.test(v.yorum_link || '') ? (v.yorum_link as string) : VARSAYILAN_YORUM);
export const normal = (s: string) => (s || '').toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');

// ── Kayboldum: konumu rehbere/ofise bildir (Telegram'a da düşer) ──
export const yardimIste = (kod: string, erisim: string, lat: number, lng: number, dogruluk: number | null) =>
  rpc<boolean>('yardim_iste', { p_kod: kod, p_erisim: erisim, p_lat: lat, p_lng: lng, p_dogruluk: dogruluk });

// ── Anlık bildirim jetonu ve rehberle konum paylaşımı ──
export const pushKaydet = (kod: string, erisim: string, jeton: string) => rpc<boolean>('mobil_push_kaydet', { p_kod: kod, p_erisim: erisim, p_jeton: jeton });
export const konumPaylas = (kod: string, erisim: string, lat: number, lng: number, dogruluk: number | null) =>
  rpc<string>('konum_paylas', { p_kod: kod, p_erisim: erisim, p_lat: lat, p_lng: lng, p_dogruluk: dogruluk });
export const konumBirak = (kod: string, erisim: string) => rpc<boolean>('konum_birak', { p_kod: kod, p_erisim: erisim });

// ── Toplanma çağrısı (rehberin gönderdiği) ──
export type Toplanma = { id: number; saat: string; yer: string; lat: number | null; lng: number | null; aciklama: string | null; yazan: string | null };
export const toplanmaGetir = (kod: string) => rpc<Toplanma | null>('toplanma_getir', { p_kod: kod });

// ── Tur sonrası (grup pasife alınınca): yalnız hatıra bilgisi — otel, program, bilet, duyuru gelmez ──
export type TurSonrasi = { ad: string; baslangic: string | null; bitis: string | null; tur_turu: string | null; rehber_ad: string | null; yorum_link: string | null; aktif: boolean; kisiler: string[] };
export const misafirTurSonrasi = (kod: string, erisim: string[]) => rpc<TurSonrasi | null>('misafir_tur_sonrasi', { p_kod: kod, p_erisim: erisim });
// Sitedeki yayındaki, henüz başlamamış turlar (sitenin kendi listesi; ayrıca veri girilmez)
export type YaklasanTur = { id: string; kategori: string; baslik: string; tarih: string | null; donus_tarihi: string | null; sure: string | null };
export async function yaklasanTurlar(bugun: string): Promise<YaklasanTur[]> {
  const r = await fetch(`${SB_URL}/rest/v1/turlar?select=id,kategori,baslik,tarih,donus_tarihi,sure&aktif=eq.true&tarih=gte.${encodeURIComponent(bugun)}&order=tarih.asc&limit=6`, {
    headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` },
  });
  if (!r.ok) throw new Error('turlar alınamadı');
  return r.json();
}

// ── Dualar (yönetici panelinden girilir; telefonda saklanır, internetsiz açılır) ──
export type Dua = { id: number; kategori: string; baslik: string; arapca: string | null; okunus: string | null; anlam: string | null; aciklama: string | null; tur_turleri: string[]; sira: number };
export async function dualarGetir(): Promise<Dua[]> {
  const r = await fetch(`${SB_URL}/rest/v1/dualar?select=id,kategori,baslik,arapca,okunus,anlam,aciklama,tur_turleri,sira&yayinda=eq.true&order=kategori.asc,sira.asc`, {
    headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` },
  });
  if (!r.ok) throw new Error('dualar alınamadı');
  return r.json();
}
