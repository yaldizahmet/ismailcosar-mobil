import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, Switch, Text, View } from 'react-native';
import Kible from '../../bilesen/Kible';
import { Ekran, Kart, s } from '../../bilesen/ortak';
import { alarmPlani, bildirimIzni } from '../../lib/alarmlar';
import { kutsalMi, useMisafir } from '../../lib/misafir';
import { R } from '../../lib/tema';
import { gunEkle, namazVakitleri, ramazanMi, saatYaz, SEHIRLER, simdi, tarihYaz, Vakit, VAKIT_ADLARI } from '../../lib/zaman';

function sehirAnahtari(veri: ReturnType<typeof useMisafir>['veri'], tarih: string): 'mekke' | 'medine' {
  const ot = (veri?.oteller || []).filter((h) => h && h.sehir);
  const o = ot.find((h) => h.giris && h.cikis && h.giris <= tarih && tarih < h.cikis) || (veri?.bitis && tarih > veri.bitis ? ot[ot.length - 1] : ot[0]);
  return (o?.sehir || '').toLocaleLowerCase('tr').includes('medine') ? 'medine' : 'mekke';
}

type Secim = 'mekke' | 'medine' | 'konum';
type Konum = { enlem: number; boylam: number; ad: string };
const KONUM_ANAHTAR = 'vakit-konum';

export default function Vakitler() {
  const m = useMisafir();
  const [, tik] = useState(0);
  useEffect(() => { const t = setInterval(() => tik((x) => x + 1), 30000); return () => clearInterval(t); }, []);
  const [secim, setSecim] = useState<Secim | null>(null);
  const [izinUyari, setIzinUyari] = useState('');
  const [konum, setKonum] = useState<Konum | null>(null);
  const [konumDurum, setKonumDurum] = useState<'yok' | 'aliniyor' | 'hata' | 'tamam'>('yok');
  const kutsal = kutsalMi(m.veri);
  const sonraMod = !!m.kapali && !m.veri; // tur sonrası: bulunduğu yer, hatırlatmalar da ona göre
  const nS = simdi(true);
  // Program tarihleri içinde: otel programına göre Mekke/Medine. Dışında (yola çıkmadan önce, dönüşten sonra): bulunduğu yer.
  const yolda = !!m.veri && nS.tarih >= m.veri.baslangic && nS.tarih <= m.veri.bitis;
  const sk: Secim = secim || (yolda ? sehirAnahtari(m.veri, nS.tarih) : 'konum');

  async function konumAl() {
    setKonumDurum('aliniyor');
    try {
      const izin = await Location.requestForegroundPermissionsAsync();
      if (!izin.granted) { setKonumDurum('hata'); return; }
      const k = (await Location.getLastKnownPositionAsync()) || (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
      if (!k) { setKonumDurum('hata'); return; }
      let ad = 'Bulunduğunuz konum';
      try {
        const g = (await Location.reverseGeocodeAsync({ latitude: k.coords.latitude, longitude: k.coords.longitude }))[0];
        const yer = g && (g.subregion || g.city || g.district || g.region);
        if (yer) ad = yer;
      } catch { /* adres bulunamazsa genel ad kalır */ }
      const yeni = { enlem: k.coords.latitude, boylam: k.coords.longitude, ad };
      setKonum(yeni); setKonumDurum('tamam');
      if (sonraMod && m.alarm.namaz.length) m.alarmAyarla({ ...m.alarm, konum: yeni }).catch(() => {});
      AsyncStorage.setItem(KONUM_ANAHTAR, JSON.stringify(yeni)).catch(() => {});
    } catch { setKonumDurum('hata'); }
  }
  useEffect(() => {
    if (sk !== 'konum' || konumDurum !== 'yok') return;
    AsyncStorage.getItem(KONUM_ANAHTAR).then((x) => { if (x) { try { setKonum(JSON.parse(x)); } catch { /* bozuk kayıt */ } } }).catch(() => {});
    konumAl();
  }, [sk, konumDurum]);

  // Konum yoksa (izin verilmedi) Mekke'ye düş.
  const etkin: 'mekke' | 'medine' | 'konum' = sk === 'konum' && !konum ? 'mekke' : sk;
  const n = etkin === 'konum' ? simdi(false) : nS;
  const yer = etkin === 'konum' ? { ad: konum!.ad, enlem: konum!.enlem, boylam: konum!.boylam } : SEHIRLER[etkin];
  const dilim = etkin === 'konum' ? -new Date().getTimezoneOffset() / 60 : 3;
  const yontem = etkin === 'konum' ? 'yerel' as const : null;
  const ram = ramazanMi();
  const vk = namazVakitleri(n, yer.enlem, yer.boylam, dilim, ram, yontem);
  const sira = VAKIT_ADLARI.find(([k]) => vk[k] * 60 > n.dk);
  let siraAd: string, siraSaat: string, kalan: number;
  if (sira) { siraAd = sira[1]; siraSaat = saatYaz(vk[sira[0]]); kalan = vk[sira[0]] * 60 - n.dk; }
  else {
    const y = gunEkle(n.tarih, 1).split('-');
    const vy = namazVakitleri({ y: +y[0], m: +y[1], g: +y[2] }, yer.enlem, yer.boylam, dilim, ram, yontem);
    siraAd = 'İmsak (yarın)'; siraSaat = saatYaz(vy.imsak); kalan = vy.imsak * 60 + 1440 - n.dk;
  }
  const a = m.alarm;
  const plan = m.veri ? alarmPlani(m.veri, a) : sonraMod ? alarmPlani(null, a) : [];

  async function degistir(yeni: typeof a) {
    if (Platform.OS !== 'web' && (yeni.program || yeni.namaz.length)) {
      const ok = await bildirimIzni();
      if (!ok) { setIzinUyari('Hatırlatmaların çalması için telefon ayarlarından bu uygulamaya bildirim izni verin.'); }
      else setIzinUyari('');
    }
    await m.alarmAyarla(yeni);
  }
  const vakitAc = (k: Vakit, ac: boolean) => {
    if (sonraMod && ac && !konum) { setIzinUyari('Bulunduğunuz yerin vakitlerine göre hatırlatma için önce konum izni verin (yukarıdaki 📍 Konumum).'); return; }
    degistir({ ...a, namaz: ac ? [...a.namaz, k] : a.namaz.filter((x) => x !== k), ...(sonraMod ? { konum } : {}) });
  };

  return (
    <Ekran baslik="Namaz Vakitleri" alt={`${yer.ad} · ${tarihYaz(n.tarih)} · ${etkin === 'konum' ? 'yerel saat' : 'Suudi Arabistan saati'}`}>
      {sk === 'konum' && !konum ? (
        <Text style={s.ikinci}>{konumDurum === 'aliniyor' ? 'Konumunuz alınıyor…' : 'Bulunduğunuz yerin vakitleri için konum izni gerekiyor; şimdilik Mekke gösteriliyor.'}</Text>
      ) : null}
      <Kart etiket="Sıradaki vakit" vurgu>
        <Text style={{ color: R.beyaz, fontSize: 22, fontWeight: '700' }}>{siraAd}</Text>
        <Text style={{ color: R.beyaz, fontSize: 40, fontWeight: '800' }}>{siraSaat}</Text>
        <Text style={{ color: R.goldl, fontSize: 15, fontWeight: '600' }}>{Math.floor(kalan / 60) ? `${Math.floor(kalan / 60)} sa ` : ''}{Math.round(kalan % 60)} dk kaldı</Text>
      </Kart>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(['konum', 'mekke', 'medine'] as const).map((k) => (
          <Pressable key={k} onPress={() => { setSecim(k); if (k === 'konum' && !konum) setKonumDurum('yok'); }} accessibilityRole="button" accessibilityState={{ selected: sk === k }}
            style={{ flex: 1, padding: 10, borderRadius: 10, borderWidth: 1.5, borderColor: sk === k ? R.gold : R.cizgi, backgroundColor: sk === k ? R.goldp : R.beyaz, alignItems: 'center' }}>
            <Text style={{ fontWeight: '700', color: R.navy }}>{k === 'konum' ? '📍 Konumum' : SEHIRLER[k].ad}</Text>
          </Pressable>
        ))}
      </View>

      <Kart etiket="Bugün">
        {VAKIT_ADLARI.map(([k, ad]) => (
          <View key={k} style={[s.satir, { paddingVertical: 6, borderBottomWidth: k === 'yatsi' ? 0 : 1, borderBottomColor: R.cizgi }]}>
            <Text style={[s.govde, sira && sira[0] === k && { fontWeight: '800', color: R.gold }]}>{ad}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Text style={{ fontSize: 20, fontWeight: '700', color: R.navy }}>{saatYaz(vk[k])}</Text>
              {(kutsal || sonraMod) && Platform.OS !== 'web' ? <Switch value={a.namaz.includes(k)} onValueChange={(v) => vakitAc(k, v)} accessibilityLabel={`${ad} hatırlatması`} trackColor={{ true: R.gold }} /> : null}
            </View>
          </View>
        ))}
        <Text style={s.ikinci}>{etkin === 'konum'
          ? 'Bulunduğunuz yere göre hesaplanır (imsak 18°, yatsı 17°); resmi takvimle birkaç dakika fark olabilir.'
          : `Ümmü'l-Kurâ takvimi (Mekke ve Medine'de resmi). ${ram ? 'Ramazan: yatsı akşamdan 2 saat sonra.' : ''}`}
          {yolda || sonraMod ? '' : ' Yolculuk günlerinde otomatik olarak programdaki şehrin vakitlerine geçer.'}</Text>
      </Kart>

      {Platform.OS !== 'web' ? <Kible /> : null}

      {Platform.OS !== 'web' ? (
        <Kart etiket="Hatırlatmalar">
          <Text style={s.ikinci}>Hatırlatmalar telefonunuza kurulur; internet olmasa da, uygulama kapalıyken de çalar.</Text>
          {sonraMod ? null : (
            <>
              <View style={s.satir}>
                <Text style={s.govde}>Program ve buluşmalar</Text>
                <Switch value={a.program} onValueChange={(v) => degistir({ ...a, program: v })} trackColor={{ true: R.gold }} accessibilityLabel="Program hatırlatması" />
              </View>
              <Secenek etiket="Buluşmadan önce" deger={a.programDk} secenekler={[15, 30, 60]} onSec={(d) => degistir({ ...a, programDk: d })} />
            </>
          )}
          <Text style={s.ikinci}>{sonraMod ? 'Vakitlerin yanındaki düğmeyle namaz hatırlatmasını açın; bulunduğunuz yerin vakitlerine göre çalar.' : 'Namaz hatırlatmaları yolculuk günlerinde, programdaki şehrin (Mekke/Medine) vakitlerine göre çalar.'}</Text>
          <Secenek etiket="Namaz vaktinden önce" deger={a.namazDk} secenekler={[0, 10, 20, 30]} onSec={(d) => degistir({ ...a, namazDk: d })} />
          {izinUyari ? <Text style={{ color: R.kirmizi, fontSize: 14 }}>{izinUyari}</Text> : null}
          <Text style={s.ikinci}>{plan.length ? `Önümüzdeki günler için ${plan.length} hatırlatma kurulu. İlki: ${plan[0].baslik} (${plan[0].an.toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })})` : 'Kurulu hatırlatma yok.'}</Text>
        </Kart>
      ) : null}
    </Ekran>
  );
}

function Secenek({ etiket, deger, secenekler, onSec }: { etiket: string; deger: number; secenekler: number[]; onSec: (d: number) => void }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.ikinci}>{etiket}</Text>
      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
        {secenekler.map((d) => (
          <Pressable key={d} onPress={() => onSec(d)} accessibilityRole="button" accessibilityState={{ selected: deger === d }}
            style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18, borderWidth: 1.5, borderColor: deger === d ? R.gold : R.cizgi, backgroundColor: deger === d ? R.goldp : R.beyaz }}>
            <Text style={{ color: R.navy, fontWeight: '600' }}>{d === 0 ? 'Vakit girince' : `${d} dk`}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
