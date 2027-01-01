import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { oku, sil, yaz } from './depo';
import { pushJetonu } from './bildirim';
import { biletlerim, kafileGetir, Kafile, Kisi, KisiPaketi, misafirPaketim, misafirTurSonrasi, ProgramMaddesi, pushKaydet, TurSonrasi } from './sunucu';
import { alarmlariKur, AlarmAyar, VARSAYILAN_ALARM } from './alarmlar';

// Misafir oturumu: grup kodu + erişim anahtarları (web uygulamasındaki kafile-kod / kafile-kisi-* karşılığı)
type Durum = {
  hazir: boolean;
  kod: string | null;
  erisim: string[];
  veri: Kafile | null;
  kisiler: Kisi[] | null;
  paketler: KisiPaketi[] | null; // yeni finans modülünden kişinin paketi (yoksa boş)
  guncelleme: number | null;
  cevrimdisi: boolean;
  kapali?: boolean; // grup pasife alınmış ya da silinmiş
  sonra?: TurSonrasi | null; // kapalı grupta tur sonrası modu (hatıra bilgisi); grup silinmişse null
  alarm: AlarmAyar;
};
type Baglam = Durum & {
  girisYap: (kod: string, erisim: string | null) => Promise<void>;
  kisiEkle: (erisim: string) => Promise<void>;
  kisiKaldir: (erisim: string) => Promise<void>;
  cikis: () => Promise<void>;
  yenile: () => Promise<void>;
  alarmAyarla: (a: AlarmAyar) => Promise<void>;
};

const B = createContext<Baglam | null>(null);
export const useMisafir = () => {
  const b = useContext(B);
  if (!b) throw new Error('MisafirSaglayici dışında');
  return b;
};

export function MisafirSaglayici({ children }: { children: React.ReactNode }) {
  const [d, setD] = useState<Durum>({ hazir: false, kod: null, erisim: [], veri: null, kisiler: null, paketler: null, guncelleme: null, cevrimdisi: false, alarm: VARSAYILAN_ALARM });

  // Açılışta: telefondaki son veriyle hemen göster, sonra sunucudan tazele
  useEffect(() => {
    (async () => {
      const kod = await oku<string | null>('kod', null);
      const erisim = await oku<string[]>('erisim', []);
      const veri = kod ? await oku<Kafile | null>('veri-' + kod, null) : null;
      const kisiler = kod ? await oku<Kisi[] | null>('kisiler-' + kod, null) : null;
      const paketler = kod ? await oku<KisiPaketi[] | null>('paketler-' + kod, null) : null;
      const guncelleme = await oku<number | null>('guncelleme', null);
      const sonra = kod && !veri ? await oku<TurSonrasi | null>('sonra-' + kod, null) : null;
      const alarm = await oku<AlarmAyar>('alarm', VARSAYILAN_ALARM);
      setD((x) => ({ ...x, hazir: true, kod, erisim, veri, kisiler, paketler, guncelleme, ...(sonra ? { kapali: true, sonra } : {}), alarm: { ...VARSAYILAN_ALARM, ...alarm } }));
    })();
  }, []);

  const tazele = useCallback(async (kod: string, erisim: string[], alarm: AlarmAyar) => {
    try {
      const ham = await kafileGetir(kod);
      // Grup pasife alındıysa ya da silindiyse sunucu boş döner: misafir bilgilendirilir
      if (!ham) {
        // Tur sonrası modu: uygulama kapanmaz; hatıra bilgisi, vakitler, dualar ve yaklaşan turlar kalır
        let sonra: TurSonrasi | null = null;
        try { sonra = await misafirTurSonrasi(kod, erisim); } catch { sonra = await oku<TurSonrasi | null>('sonra-' + kod, null); }
        await sil('veri-' + kod); await sil('kisiler-' + kod); await sil('paketler-' + kod);
        if (sonra) await yaz('sonra-' + kod, sonra); else await sil('sonra-' + kod);
        setD((x) => ({ ...x, veri: null, kisiler: [], paketler: [], cevrimdisi: false, kapali: true, sonra }));
        alarmlariKur(null, alarm).catch(() => {});
        return;
      }
      const kisiler = erisim.length ? await biletlerim(kod, erisim) : [];
      // Paket bilgisi ek bilgidir: alınamazsa (eski sunucu, ağ hatası) son bilinen hâli kalır, ekranlar etkilenmez
      let paketler: KisiPaketi[] | null = null;
      if (erisim.length) { try { const r = await misafirPaketim(kod, erisim); if (Array.isArray(r)) paketler = r; } catch { /* sessizce atla */ } } else paketler = [];
      if (paketler === null) paketler = await oku<KisiPaketi[] | null>('paketler-' + kod, null);
      const veri = programaPaketiEkle(ham, paketler);
      const t = Date.now();
      await yaz('veri-' + kod, veri);
      await yaz('kisiler-' + kod, kisiler);
      await yaz('paketler-' + kod, paketler);
      await yaz('guncelleme', t);
      setD((x) => ({ ...x, veri, kisiler, paketler, guncelleme: t, cevrimdisi: false, kapali: false, sonra: null }));
      sil('sonra-' + kod).catch(() => {});
      if (veri) alarmlariKur(veri, alarm).catch(() => {});
    } catch {
      setD((x) => ({ ...x, cevrimdisi: true }));
    }
  }, []);

  // Anlık bildirim: giriş yapılınca telefonun jetonunu bu gruba kaydet (duyurular telefona düşsün)
  const ilkErisim = d.erisim[0];
  useEffect(() => {
    if (!d.hazir || !d.kod || !ilkErisim) return;
    pushJetonu(true).then((j) => { if (j) pushKaydet(d.kod!, ilkErisim, j).catch(() => {}); });
  }, [d.hazir, d.kod, ilkErisim]);

  useEffect(() => {
    if (d.hazir && d.kod) tazele(d.kod, d.erisim, d.alarm);
    // yalnız açılışta ve oturum değişince
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d.hazir, d.kod]);

  const girisYap = useCallback(async (kod: string, erisim: string | null) => {
    const l = erisim ? [erisim] : [];
    await yaz('kod', kod);
    await yaz('erisim', l);
    setD((x) => ({ ...x, kod, erisim: l, veri: null, kisiler: null, paketler: null, kapali: false, sonra: null }));
  }, []);

  const kisiEkle = useCallback(async (e: string) => {
    const l = Array.from(new Set([...d.erisim, e]));
    await yaz('erisim', l);
    setD((x) => ({ ...x, erisim: l }));
    if (d.kod) await tazele(d.kod, l, d.alarm);
  }, [d.erisim, d.kod, d.alarm, tazele]);

  const kisiKaldir = useCallback(async (e: string) => {
    const l = d.erisim.filter((x) => x !== e);
    await yaz('erisim', l);
    setD((x) => ({ ...x, erisim: l }));
    if (d.kod) await tazele(d.kod, l, d.alarm);
  }, [d.erisim, d.kod, d.alarm, tazele]);

  const cikis = useCallback(async () => {
    if (d.kod) { await sil('veri-' + d.kod); await sil('kisiler-' + d.kod); await sil('paketler-' + d.kod); await sil('sonra-' + d.kod); }
    await sil('kod'); await sil('erisim');
    alarmlariKur(null, { ...d.alarm, konum: null }).catch(() => {}); // çıkışta bütün hatırlatmalar kalkar
    setD((x) => ({ ...x, kod: null, erisim: [], veri: null, kisiler: null, paketler: null, kapali: false, sonra: null }));
  }, [d.kod, d.alarm]);

  const yenile = useCallback(async () => { if (d.kod) await tazele(d.kod, d.erisim, d.alarm); }, [d.kod, d.erisim, d.alarm, tazele]);

  const alarmAyarla = useCallback(async (a: AlarmAyar) => {
    await yaz('alarm', a);
    setD((x) => ({ ...x, alarm: a }));
    if (d.veri) await alarmlariKur(d.veri, a);
    else if (d.kapali) await alarmlariKur(null, a); // tur sonrası: ilaç + bulunduğu yere göre namaz
  }, [d.veri, d.kapali]);

  const deger = useMemo(() => ({ ...d, girisYap, kisiEkle, kisiKaldir, cikis, yenile, alarmAyarla }), [d, girisYap, kisiEkle, kisiKaldir, cikis, yenile, alarmAyarla]);
  return <B.Provider value={deger}>{children}</B.Provider>;
}

// Grubun ortak programına, bu telefondaki kişilerin paketlerine özel satırları ekler (tekrarsız, tarihe göre).
// Böylece Bugün ekranı, hatırlatmalar ve harita pakete özel satırları da kapsar. Paket yoksa program aynen kalır.
function programaPaketiEkle(v: Kafile, paketler: KisiPaketi[] | null): Kafile {
  const ek: ProgramMaddesi[] = [];
  (paketler || []).forEach((p) => (p.program || []).forEach((x) => { if (x && x.tarih && x.baslik) ek.push({ tarih: x.tarih, saat: x.saat || undefined, baslik: x.baslik, yer: x.yer || undefined, konum: x.konum || undefined }); }));
  if (!ek.length) return v;
  const anahtar = (p: ProgramMaddesi) => `${p.tarih}|${p.saat || ''}|${p.baslik}`;
  const gor = new Set((v.program || []).map(anahtar));
  const yeni = ek.filter((p) => { const a = anahtar(p); if (gor.has(a)) return false; gor.add(a); return true; });
  if (!yeni.length) return v;
  return { ...v, program: [...(v.program || []), ...yeni].sort((a, b) => (a.tarih + (a.saat || '')).localeCompare(b.tarih + (b.saat || ''))) };
}

export const kutsalMi = (v: Kafile | null) => !v || v.tur_turu !== 'kultur';
