// Yönetici oturumu: Supabase girişi + kullanici_rolleri'nden rol. 30 dakika kullanılmazsa oturum kapanır (web paneliyle aynı kural).
import { pushJetonu } from './bildirim';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { oku, yaz } from './depo';
import { REHBER_ALAN, Rol, sb } from './yonetim';

const HAREKETSIZ = 30 * 60 * 1000;
type Durum = {
  hazir: boolean; rol: Rol | null; ad: string; eposta: string; finans: boolean; mesaj: string;
  giris: (k: string, s: string) => Promise<string | null>; cikis: (mesaj?: string) => Promise<void>; hareket: () => void;
};
const Bag = createContext<Durum | null>(null);
export const useOturum = () => { const d = useContext(Bag); if (!d) throw new Error('YoneticiSaglayici yok'); return d; };

export function YoneticiSaglayici({ children }: { children: React.ReactNode }) {
  const [hazir, setHazir] = useState(false);
  const [rol, setRol] = useState<Rol | null>(null);
  const [ad, setAd] = useState('');
  const [eposta, setEposta] = useState('');
  const [finans, setFinans] = useState(false);
  const [mesaj, setMesaj] = useState('');
  const son = useRef(0);

  const hareket = useCallback(() => { const t = Date.now(); if (t - son.current > 15000) { son.current = t; yaz('yonetici-son-hareket', t); } }, []);

  const cikis = useCallback(async (m?: string) => {
    try { await sb.auth.signOut(); } catch {}
    setRol(null); setAd(''); setFinans(false); setMesaj(m || '');
  }, []);

  const rolYukle = useCallback(async (): Promise<string | null> => {
    const { data: u } = await sb.auth.getUser();
    const uid = u?.user?.id; if (!uid) return 'Oturum açılamadı.';
    const { data: r } = await sb.from('kullanici_rolleri').select('*').eq('user_id', uid).maybeSingle();
    if (!r || (r.rol !== 'admin' && r.rol !== 'rehber')) { await sb.auth.signOut(); return 'Bu hesaba yetki tanımlanmamış.'; }
    setRol(r.rol); setEposta(u.user?.email || ''); setAd(r.ad || (u.user?.email || '').split('@')[0]);
    pushJetonu(true).then((jt) => { if (jt) sb.rpc('mobil_push_yonetici_kaydet', { p_jeton: jt }).then(() => {}, () => {}); });
    if (r.rol === 'admin') sb.rpc('finans_yetkili_mi').then(({ data }) => setFinans(data === true), () => setFinans(false));
    return null;
  }, []);

  useEffect(() => {
    (async () => {
      const { data } = await sb.auth.getSession();
      if (data.session) {
        const t = await oku<number>('yonetici-son-hareket', 0);
        if (t && Date.now() - t > HAREKETSIZ) await cikis('Güvenlik için oturumunuz kapatıldı. Lütfen yeniden giriş yapın.');
        else { const h = await rolYukle().catch(() => 'Bağlantı kurulamadı.'); if (h) setMesaj(h); else hareket(); }
      }
      setHazir(true);
    })();
  }, [cikis, rolYukle, hareket]);

  // Uygulama arka plandan dönünce süreyi denetle
  useEffect(() => {
    const a = AppState.addEventListener('change', async (st) => {
      if (st !== 'active' || !rol) return;
      const t = await oku<number>('yonetici-son-hareket', 0);
      if (t && Date.now() - t > HAREKETSIZ) cikis('Güvenlik için oturumunuz kapatıldı. Lütfen yeniden giriş yapın.');
      else hareket();
    });
    const z = setInterval(async () => {
      if (!rol) return;
      const t = await oku<number>('yonetici-son-hareket', 0);
      if (t && Date.now() - t > HAREKETSIZ) cikis('Güvenlik için oturumunuz kapatıldı. Lütfen yeniden giriş yapın.');
    }, 60000);
    return () => { a.remove(); clearInterval(z); };
  }, [rol, cikis, hareket]);

  const giris = useCallback(async (k: string, s: string) => {
    let e = k.trim();
    if (e && !e.includes('@')) e = e.toLocaleLowerCase('en') + REHBER_ALAN; // rehber: yalnız kullanıcı adı
    try {
      const { error } = await sb.auth.signInWithPassword({ email: e, password: s });
      if (error) return 'Kullanıcı adı / e-posta veya şifre yanlış.';
      son.current = 0; hareket(); setMesaj('');
      return await rolYukle();
    } catch { return 'Bağlantı kurulamadı. İnternetinizi kontrol edin.'; }
  }, [rolYukle, hareket]);

  return <Bag.Provider value={{ hazir, rol, ad, eposta, finans, mesaj, giris, cikis, hareket }}>{children}</Bag.Provider>;
}
