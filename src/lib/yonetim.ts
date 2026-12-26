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
export type GrupKayit = { id: string; kod: string; ad: string; baslangic: string; bitis: string; rehber_ad: string | null; rehber_tel: string | null; oteller: { ad?: string; sehir?: string; giris?: string; cikis?: string }[] | null; program: unknown[] | null; aktif: boolean; tur_turu: string; yarisma_konusu: string | null };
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
