// Rehberle konum paylaşımı: misafir açıkça açarsa, yolculuk günlerinde ve uygulama açıkken
// en fazla dakikada bir son konum gönderilir. Kapatınca sunucudaki konum hemen silinir.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { Kafile, konumBirak, konumPaylas } from './sunucu';

const ANAHTAR = 'konum-paylas';
let abone: Location.LocationSubscription | null = null;
let sonGonderim = 0;
const dinleyiciler = new Set<(v: boolean) => void>();

export function paylasimGunu(v: Kafile | null) {
  if (!v) return false;
  const bugun = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
  const gun = (t: string, n: number) => { const d = new Date(t + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  return bugun >= gun(v.baslangic, -1) && bugun <= gun(v.bitis || v.baslangic, 1);
}

async function baslat(kod: string, erisim: string) {
  if (abone || Platform.OS === 'web') return;
  const izin = await Location.getForegroundPermissionsAsync();
  if (!izin.granted) return;
  const gonder = (p: Location.LocationObject) => {
    if (Date.now() - sonGonderim < 60000) return;
    sonGonderim = Date.now();
    konumPaylas(kod, erisim, p.coords.latitude, p.coords.longitude, p.coords.accuracy ?? null).catch(() => {});
  };
  abone = await Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, timeInterval: 60000, distanceInterval: 25 }, gonder);
}
function durdur() { abone?.remove(); abone = null; sonGonderim = 0; }

// (misafir) düzeni çağırır: açıksa ve yolculuk günüyse izlemeyi başlatır
export function useKonumPaylasimCalistir(kod: string | null, erisim: string | undefined, v: Kafile | null) {
  const [acik] = useKonumPaylasimDurumu();
  const gun = paylasimGunu(v);
  useEffect(() => {
    if (acik && gun && kod && erisim) { baslat(kod, erisim).catch(() => {}); return () => durdur(); }
    durdur();
  }, [acik, gun, kod, erisim]);
}

export function useKonumPaylasimDurumu(): [boolean, (v: boolean, kod?: string | null, erisim?: string) => Promise<boolean>] {
  const [acik, setAcik] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem(ANAHTAR).then((x) => setAcik(x === '1')).catch(() => {});
    dinleyiciler.add(setAcik);
    return () => { dinleyiciler.delete(setAcik); };
  }, []);
  async function ayarla(v: boolean, kod?: string | null, erisim?: string) {
    if (v) {
      const izin = await Location.requestForegroundPermissionsAsync();
      if (!izin.granted) return false;
    }
    await AsyncStorage.setItem(ANAHTAR, v ? '1' : '0');
    dinleyiciler.forEach((f) => f(v));
    if (!v) { durdur(); if (kod && erisim) konumBirak(kod, erisim).catch(() => {}); }
    else if (kod && erisim) {
      // ilk konumu hemen gönder
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })
        .then((p) => { sonGonderim = Date.now(); return konumPaylas(kod, erisim, p.coords.latitude, p.coords.longitude, p.coords.accuracy ?? null); })
        .catch(() => {});
    }
    return true;
  }
  return [acik, ayarla];
}
