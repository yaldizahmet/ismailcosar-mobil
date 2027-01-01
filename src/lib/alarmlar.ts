import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { Kafile } from './sunucu';
import { anTarihi, gunEkle, namazVakitleri, ramazanMi, saatDk, SEHIRLER, simdi, Vakit, VAKIT_ADLARI } from './zaman';

// Telefonda kurulan yerel hatırlatmalar: internet olmasa da, uygulama kapalıyken de çalar.
export type AlarmAyar = {
  program: boolean;          // program / buluşma hatırlatması
  programDk: number;         // kaç dakika önce
  namaz: Vakit[];            // hangi vakitler
  namazDk: number;           // vakitten kaç dakika önce (0 = vakit girince)
  ilaclar?: Ilac[];          // ilaç hatırlatmaları — yalnızca bu telefonda saklanır, sunucuya gitmez
  konum?: { enlem: number; boylam: number; ad: string } | null; // tur sonrası: namaz hatırlatması bulunduğu yere göre (yalnız bu telefonda)
};
// Her gün, telefonun o anki saatine göre çalar (yurt dışında telefon saati değişince ona uyar).
export type Ilac = { id: string; ad: string; saatler: string[]; aktif: boolean };
export const VARSAYILAN_ALARM: AlarmAyar = { program: true, programDk: 30, namaz: [], namazDk: 0 };

const KANAL = 'hatirlatma';
const GUN = 7;            // önümüzdeki kaç gün
const AZAMI = 60;         // iPhone en fazla 64 yerel bildirim tutar

export async function bildirimIzni(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(KANAL, {
      name: 'Hatırlatmalar (program, namaz, ilaç)',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
      vibrationPattern: [0, 300, 200, 300],
    });
  }
  const m = await Notifications.getPermissionsAsync();
  if (m.granted) return true;
  const r = await Notifications.requestPermissionsAsync();
  return r.granted;
}

// Şehri programdan / otellerden tahmin et (web'deki vakitSehri sadeleştirilmiş hâli)
function gununSehri(v: Kafile, tarih: string): keyof typeof SEHIRLER {
  const oteller = (v.oteller || []).filter((h) => h && h.sehir);
  const o = oteller.find((h) => h.giris && h.cikis && h.giris <= tarih && tarih < h.cikis);
  const ad = (o || oteller[0])?.sehir?.toLocaleLowerCase('tr') || '';
  return ad.includes('medine') ? 'medine' : 'mekke';
}

export type Plan = { an: Date; baslik: string; metin: string };

export function alarmPlani(v: Kafile | null, a: AlarmAyar, simdiAn: Date = new Date()): Plan[] {
  if (!v) return konumNamazPlani(a, simdiAn);
  const kutsal = v.tur_turu !== 'kultur';
  const bugun = simdi(kutsal, simdiAn).tarih;
  const son = gunEkle(bugun, GUN);
  const l: Plan[] = [];
  if (a.program) {
    (v.program || []).forEach((p) => {
      const dk = saatDk(p.saat);
      if (!p.tarih || dk == null || p.tarih < bugun || p.tarih > son) return;
      const an = new Date(anTarihi(p.tarih, dk, kutsal).getTime() - a.programDk * 60000);
      l.push({ an, baslik: `${p.saat} · ${p.baslik}`, metin: `${a.programDk ? a.programDk + ' dk sonra' : 'Şimdi'}${p.yer ? ' · Buluşma: ' + p.yer : ''}` });
    });
  }
  if (a.namaz.length && kutsal) {
    for (let i = 0; i <= GUN; i++) {
      const t = gunEkle(bugun, i), x = t.split('-');
      if (t < v.baslangic || t > v.bitis) continue; // yolculuk dışında Mekke/Medine vakti çaldırma
      const s = SEHIRLER[gununSehri(v, t)];
      const vk = namazVakitleri({ y: +x[0], m: +x[1], g: +x[2] }, s.enlem, s.boylam, 3, ramazanMi(simdiAn));
      VAKIT_ADLARI.filter(([k]) => a.namaz.includes(k)).forEach(([k, ad]) => {
        const an = new Date(anTarihi(t, vk[k] * 60, true).getTime() - a.namazDk * 60000);
        const saat = new Date(anTarihi(t, vk[k] * 60, true)).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Riyadh' });
        l.push({ an, baslik: `${ad} vakti${a.namazDk ? ' yaklaşıyor' : ''}`, metin: `${s.ad} · ${saat}${a.namazDk ? ` (${a.namazDk} dk sonra)` : ''}` });
      });
    }
  }
  return l.filter((x) => x.an.getTime() > simdiAn.getTime() + 30000).sort((p, q) => p.an.getTime() - q.an.getTime()).slice(0, AZAMI);
}

// Tur sonrası (grup kapandı): seçilen vakitler, bulunduğu yere göre (telefonun saat dilimiyle) hesaplanır.
function konumNamazPlani(a: AlarmAyar, simdiAn: Date): Plan[] {
  const k = a.konum;
  if (!k || !a.namaz.length) return [];
  const l: Plan[] = [];
  const bugun = simdi(false, simdiAn).tarih;
  for (let i = 0; i <= GUN; i++) {
    const t = gunEkle(bugun, i), x = t.split('-');
    const dilim = -new Date(+x[0], +x[1] - 1, +x[2], 12).getTimezoneOffset() / 60;
    const vk = namazVakitleri({ y: +x[0], m: +x[1], g: +x[2] }, k.enlem, k.boylam, dilim, ramazanMi(simdiAn), 'yerel');
    VAKIT_ADLARI.filter(([kk]) => a.namaz.includes(kk)).forEach(([kk, ad]) => {
      const vakit = anTarihi(t, vk[kk] * 60, false);
      const an = new Date(vakit.getTime() - a.namazDk * 60000);
      const saat = vakit.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
      l.push({ an, baslik: `${ad} vakti${a.namazDk ? ' yaklaşıyor' : ''}`, metin: `${k.ad} · ${saat}${a.namazDk ? ` (${a.namazDk} dk sonra)` : ''}` });
    });
  }
  return l.filter((p) => p.an.getTime() > simdiAn.getTime() + 30000).sort((p, q) => p.an.getTime() - q.an.getTime()).slice(0, AZAMI);
}

// Öncekileri silip yeniden kurar. v=null ve konum yok → hepsini kaldır (çıkış). v=null ve konum var → tur sonrası (ilaç + yerel namaz).
export async function alarmlariKur(v: Kafile | null, a: AlarmAyar): Promise<number> {
  const sonra = !v && !!a.konum;
  if (Platform.OS === 'web') return 0;
  await Notifications.cancelAllScheduledNotificationsAsync();
  const ilacSaatleri = (a.ilaclar || []).filter((x) => x.aktif && x.ad.trim()).flatMap((x) => x.saatler.map((st) => ({ ad: x.ad.trim(), st })));
  if ((!v && !sonra) || (!a.program && !a.namaz.length && !ilacSaatleri.length)) return 0;
  const izin = await Notifications.getPermissionsAsync();
  if (!izin.granted) return 0;
  // İlaçlar günlük tekrarlı tek kayıt olarak kurulur; kalan yer program/namaz için.
  for (const { ad, st } of ilacSaatleri.slice(0, 20)) {
    const [hour, minute] = st.split(':').map(Number);
    await Notifications.scheduleNotificationAsync({
      content: { title: `💊 ${ad}`, body: `İlaç saatiniz (${st})`, sound: 'default' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: KANAL },
    });
  }
  const plan = alarmPlani(v, a).slice(0, AZAMI - Math.min(ilacSaatleri.length, 20));
  for (const p of plan) {
    await Notifications.scheduleNotificationAsync({
      content: { title: p.baslik, body: p.metin, sound: 'default' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: p.an, channelId: KANAL },
    });
  }
  return plan.length + Math.min(ilacSaatleri.length, 20);
}
