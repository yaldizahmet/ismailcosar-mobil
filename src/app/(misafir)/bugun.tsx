import React, { useEffect, useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Anket } from '../../bilesen/Anket';
import { ToplanmaKarti, UcusKarti } from '../../bilesen/BugunKartlari';
import { Bos, Ekran, Kart, s } from '../../bilesen/ortak';
import { oku } from '../../lib/depo';
import { YarismaVerisi } from '../../lib/sunucu';
import { acikSorular, Cevaplar, siradaki, siraliSorular } from '../../lib/yarisma';
import { kutsalMi, useMisafir } from '../../lib/misafir';
import { ProgramMaddesi } from '../../lib/sunucu';
import { R } from '../../lib/tema';
import { gunEtiketi, gunSayisi, saatDk, simdi, tarihYaz } from '../../lib/zaman';

function useDakika() {
  const [, set] = useState(0);
  useEffect(() => { const t = setInterval(() => set((x) => x + 1), 30000); return () => clearInterval(t); }, []);
}

// Şehir adını Google'ın tanıdığı biçime çevir (aramada yanlış ülkeye/yakın yere gitmesin)
const SEHIR_EN: Record<string, string> = { mekke: 'Makkah, Saudi Arabia', medine: 'Madinah, Saudi Arabia', cidde: 'Jeddah, Saudi Arabia', taif: 'Taif, Saudi Arabia' };
const sehirEn = (s?: string) => { const k = (s || '').toLocaleLowerCase('tr').replace(/[^a-zçğıöşü]/g, ''); return SEHIR_EN[k] || s || ''; };
type OtelBilgi = { ad?: string; sehir?: string; lat?: number | string | null; lng?: number | string | null; konum?: string; giris?: string; cikis?: string };
const koordinat = (t?: string) => (t && /-?\d+\.\d+\s*,\s*-?\d+\.\d+/.test(t) ? t.match(/-?\d+\.\d+\s*,\s*-?\d+\.\d+/)![0].replace(/\s/g, '') : '');
function otelHedef(h: OtelBilgi) {
  if (h.lat != null && h.lng != null && h.lat !== '' && (+h.lat || +h.lng)) return `${h.lat},${h.lng}`;
  return koordinat(h.konum) || [h.ad, sehirEn(h.sehir)].filter(Boolean).join(', ');
}
function haritaAc(p: { yer?: string; konum?: string; tarih?: string }, oteller: OtelBilgi[] = []) {
  let q = koordinat(p.konum);
  // "Otel lobisi" gibi genel yerler: o gün kalınan otelin konumu/adı
  if (!q && /otel|lobi|hotel/i.test(p.yer || '') && oteller.length) {
    const t = p.tarih || '';
    const h = oteller.find((o) => o.giris && o.cikis && t >= o.giris && t <= o.cikis) || oteller[0];
    if (h?.ad) q = otelHedef(h);
  }
  if (!q) q = p.yer || '';
  if (q) Linking.openURL('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q));
}

export default function Bugun() {
  useDakika();
  const m = useMisafir();
  const [yenileniyor, setY] = useState(false);
  const v = m.veri;
  const kutsal = kutsalMi(v);
  const n = simdi(kutsal);
  const prog = (v?.program || []).filter((p) => p && p.tarih).slice().sort((a, b) => (a.tarih + (a.saat || '')).localeCompare(b.tarih + (b.saat || '')));
  const sonraki = prog.find((p) => p.tarih > n.tarih || (p.tarih === n.tarih && (saatDk(p.saat) ?? 1440) >= n.dk));
  const bugunku = prog.filter((p) => p.tarih === n.tarih);
  const gunler = Array.from(new Set(prog.map((p) => p.tarih)));
  const [tumu, setTumu] = useState(false);

  const yenile = async () => { setY(true); await m.yenile(); setY(false); };

  if (!v) {
    return (
      <Ekran baslik="İsmail Coşar Turizm" yenile={yenile} yenileniyor={yenileniyor}>
        <Bos yazi={m.cevrimdisi ? 'İnternet bağlantısı yok. Bağlantı gelince bilgiler yüklenecek.' : 'Bilgiler yükleniyor…'} />
      </Ekran>
    );
  }

  const basla = gunSayisi(n.tarih, v.baslangic);
  const gunNo = gunSayisi(v.baslangic, n.tarih) + 1;
  const alt = basla > 0 ? `Yolculuğa ${basla} gün kaldı` : v.bitis && n.tarih > v.bitis ? 'Yolculuk tamamlandı' : `${gunNo}. gün · ${tarihYaz(n.tarih, true)}`;
  const kalan = sonraki ? (gunSayisi(n.tarih, sonraki.tarih) * 1440 + (saatDk(sonraki.saat) ?? 0) - n.dk) : 0;
  const kalanYazi = kalan < 60 ? `${Math.max(0, Math.round(kalan))} dk sonra` : kalan < 1440 ? `${Math.floor(kalan / 60)} sa ${Math.round(kalan % 60)} dk sonra` : '';

  return (
    <Ekran baslik={v.ad} alt={alt} yenile={yenile} yenileniyor={yenileniyor}>
      {m.cevrimdisi ? <Text style={{ color: R.altinYazi, fontSize: 13 }}>Çevrimdışı: son indirilen bilgiler gösteriliyor.</Text> : null}

      <ToplanmaKarti />
      <UcusKarti />

      {sonraki ? (
        <Kart etiket={`Sıradaki buluşma · ${gunEtiketi(sonraki.tarih, n.tarih)}`} vurgu>
          <Text style={{ color: R.beyaz, fontSize: 30, fontWeight: '800' }}>{sonraki.saat || '—'}</Text>
          <Text style={{ color: R.beyaz, fontSize: 18, fontWeight: '700' }}>{sonraki.baslik}</Text>
          {sonraki.yer ? (
            <Pressable onPress={() => haritaAc(sonraki, v.oteller || [])} accessibilityRole="link">
              <Text style={{ color: R.goldp, fontSize: 15 }}>📍 {sonraki.yer}  ·  Haritada aç</Text>
            </Pressable>
          ) : null}
          {kalanYazi ? <Text style={{ color: R.goldl, fontSize: 14, fontWeight: '600' }}>{kalanYazi}</Text> : null}
        </Kart>
      ) : null}

      {v.bitis && gunSayisi(v.bitis, n.tarih) >= 0 && m.kod ? <Anket kod={m.kod} /> : null}
      <GununSorusu />

      <Kart etiket={`Bugünün programı · ${tarihYaz(n.tarih)}`}>
        {bugunku.length ? bugunku.map((p, k) => <Madde key={k} p={p} gecti={(saatDk(p.saat) ?? 0) < n.dk} />) : <Text style={s.ikinci}>Bugün için program girilmemiş.</Text>}
      </Kart>

      {(v.oteller || []).length ? (
        <Kart etiket="Otelleriniz">
          {(v.oteller || []).map((h, k) => (
            <Pressable key={k} onPress={() => haritaAc({ konum: otelHedef(h), yer: otelHedef(h) })} accessibilityRole="link" style={{ paddingVertical: 4 }}>
              <Text style={s.govde}><Text style={{ fontWeight: '700' }}>{h.sehir}</Text> · {h.ad}</Text>
              <Text style={s.ikinci}>{h.giris ? tarihYaz(h.giris) : ''}{h.cikis ? ' – ' + tarihYaz(h.cikis) : ''}  ·  Haritada aç</Text>
            </Pressable>
          ))}
        </Kart>
      ) : null}

      <Kart etiket="Tüm program">
        {(tumu ? gunler : gunler.filter((t) => t >= n.tarih).slice(0, 3)).map((t) => (
          <View key={t} style={{ gap: 4, marginBottom: 6 }}>
            <Text style={{ fontWeight: '700', color: t === n.tarih ? R.gold : R.navy, fontSize: 15 }}>{gunEtiketi(t, n.tarih)}{t === n.tarih ? '' : ''}</Text>
            {prog.filter((p) => p.tarih === t).map((p, k) => <Madde key={k} p={p} gecti={t < n.tarih} />)}
          </View>
        ))}
        {gunler.length ? (
          <Pressable onPress={() => setTumu(!tumu)} accessibilityRole="button"><Text style={{ color: R.navy3, fontWeight: '600' }}>{tumu ? 'Daha az göster' : 'Bütün günleri göster'}</Text></Pressable>
        ) : <Text style={s.ikinci}>Program henüz eklenmedi.</Text>}
      </Kart>

      {v.rehber_ad ? (
        <Kart etiket="Rehberiniz">
          <Text style={s.govde}>{v.rehber_ad}</Text>
          {v.rehber_tel ? <Pressable onPress={() => Linking.openURL('tel:' + v.rehber_tel)} accessibilityRole="link"><Text style={{ color: R.navy3, fontSize: 16, fontWeight: '600' }}>📞 {v.rehber_tel}</Text></Pressable> : null}
        </Kart>
      ) : null}
    </Ekran>
  );
}

function Madde({ p, gecti }: { p: ProgramMaddesi; gecti: boolean }) {
  return (
    <View style={{ flexDirection: 'row', gap: 12, paddingVertical: 5, opacity: gecti ? 0.5 : 1 }}>
      <Text style={{ width: 52, fontWeight: '700', fontSize: 16, color: R.navy }}>{p.saat || '—'}</Text>
      <View style={{ flex: 1 }}>
        <Text style={s.govde}>{p.baslik}</Text>
        {p.yer ? <Text style={s.ikinci}>{p.yer}</Text> : null}
      </View>
    </View>
  );
}

// Günün sorusu kartı: son indirilen yarışma verisinden; dokununca Eğlence sekmesine gider
function GununSorusu() {
  const m = useMisafir();
  const [soru, setSoru] = useState<string | null>(null);
  const bugun = simdi(kutsalMi(m.veri)).tarih;
  useEffect(() => {
    if (!m.kod) return;
    (async () => {
      const y = await oku<YarismaVerisi | null>(`yr-veri-${m.kod}`, null);
      const c = await oku<Cevaplar>(`yr-cevap-${m.kod}`, {});
      const q = siradaki(acikSorular(m.veri, siraliSorular(m.veri, y), bugun), c);
      setSoru(q ? q.soru : null);
    })();
  }, [m.kod, m.veri, bugun]);
  if (!soru) return null;
  return (
    <Pressable onPress={() => router.push('/eglence')} accessibilityRole="button">
      <Kart etiket="🧠 Günün sorusu · +10 puan" style={{ borderColor: R.gold, borderWidth: 2 }}>
        <Text style={{ fontSize: 16, fontWeight: '600', color: R.navy, lineHeight: 22 }}>{soru}</Text>
        <Text style={{ color: R.altinYazi, fontWeight: '700' }}>Cevapla →</Text>
      </Kart>
    </Pressable>
  );
}
