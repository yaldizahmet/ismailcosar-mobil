import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { oku, sil, yaz } from './depo';
import { pushJetonu } from './bildirim';
import { biletlerim, kafileGetir, Kafile, Kisi, pushKaydet } from './sunucu';
import { alarmlariKur, AlarmAyar, VARSAYILAN_ALARM } from './alarmlar';

// Misafir oturumu: grup kodu + erişim anahtarları (web uygulamasındaki kafile-kod / kafile-kisi-* karşılığı)
type Durum = {
  hazir: boolean;
  kod: string | null;
  erisim: string[];
  veri: Kafile | null;
  kisiler: Kisi[] | null;
  guncelleme: number | null;
  cevrimdisi: boolean;
  kapali?: boolean; // grup pasife alınmış ya da silinmiş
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
  const [d, setD] = useState<Durum>({ hazir: false, kod: null, erisim: [], veri: null, kisiler: null, guncelleme: null, cevrimdisi: false, alarm: VARSAYILAN_ALARM });

  // Açılışta: telefondaki son veriyle hemen göster, sonra sunucudan tazele
  useEffect(() => {
    (async () => {
      const kod = await oku<string | null>('kod', null);
      const erisim = await oku<string[]>('erisim', []);
      const veri = kod ? await oku<Kafile | null>('veri-' + kod, null) : null;
      const kisiler = kod ? await oku<Kisi[] | null>('kisiler-' + kod, null) : null;
      const guncelleme = await oku<number | null>('guncelleme', null);
      const alarm = await oku<AlarmAyar>('alarm', VARSAYILAN_ALARM);
      setD((x) => ({ ...x, hazir: true, kod, erisim, veri, kisiler, guncelleme, alarm: { ...VARSAYILAN_ALARM, ...alarm } }));
    })();
  }, []);

  const tazele = useCallback(async (kod: string, erisim: string[], alarm: AlarmAyar) => {
    try {
      const veri = await kafileGetir(kod);
      // Grup pasife alındıysa ya da silindiyse sunucu boş döner: misafir bilgilendirilir
      if (!veri) { setD((x) => ({ ...x, veri: null, kisiler: [], cevrimdisi: false, kapali: true })); return; }
      const kisiler = erisim.length ? await biletlerim(kod, erisim) : [];
      const t = Date.now();
      await yaz('veri-' + kod, veri);
      await yaz('kisiler-' + kod, kisiler);
      await yaz('guncelleme', t);
      setD((x) => ({ ...x, veri, kisiler, guncelleme: t, cevrimdisi: false, kapali: false }));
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
    setD((x) => ({ ...x, kod, erisim: l, veri: null, kisiler: null }));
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
    if (d.kod) { await sil('veri-' + d.kod); await sil('kisiler-' + d.kod); }
    await sil('kod'); await sil('erisim');
    alarmlariKur(null, d.alarm).catch(() => {});
    setD((x) => ({ ...x, kod: null, erisim: [], veri: null, kisiler: null }));
  }, [d.kod, d.alarm]);

  const yenile = useCallback(async () => { if (d.kod) await tazele(d.kod, d.erisim, d.alarm); }, [d.kod, d.erisim, d.alarm, tazele]);

  const alarmAyarla = useCallback(async (a: AlarmAyar) => {
    await yaz('alarm', a);
    setD((x) => ({ ...x, alarm: a }));
    if (d.veri) await alarmlariKur(d.veri, a);
  }, [d.veri]);

  const deger = useMemo(() => ({ ...d, girisYap, kisiEkle, kisiKaldir, cikis, yenile, alarmAyarla }), [d, girisYap, kisiEkle, kisiKaldir, cikis, yenile, alarmAyarla]);
  return <B.Provider value={deger}>{children}</B.Provider>;
}

export const kutsalMi = (v: Kafile | null) => !v || v.tur_turu !== 'kultur';
