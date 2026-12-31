import React from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { Kart, s } from './ortak';
import { KisiPaketi, PaketKonaklama, PaketUcus } from '../lib/sunucu';
import { R } from '../lib/tema';
import { tarihYaz } from '../lib/zaman';

// Yeni finans modülünden gelen "Paketiniz" kartı (web misafir uygulamasındaki kartın karşılığı).
// Paket tanımlı değilse hiçbir şey göstermez.
const KOOR = /-?\d{1,2}\.\d+\s*,\s*-?\d{1,3}\.\d+/;
function haritaAdresi(konum?: string): string {
  const t = (konum || '').trim();
  if (!t) return '';
  if (/^https:\/\//i.test(t)) return t;
  const m = t.match(KOOR);
  return m ? `https://www.google.com/maps/search/?api=1&query=${m[0].replace(/\s/g, '')}` : '';
}

function Konaklama({ sehir, k }: { sehir: string; k?: PaketKonaklama }) {
  if (!k || (!k.otel && !k.giris)) return null;
  const o = k.otel;
  const harita = haritaAdresi(o?.konum);
  const tel = (o?.telefon || '').replace(/[^0-9+]/g, '');
  return (
    <View style={{ paddingTop: 8, marginTop: 8, borderTopWidth: 1, borderTopColor: R.cizgi, gap: 2 }}>
      <Text style={{ fontSize: 15, color: R.yazi }}><Text style={{ fontWeight: '700' }}>{sehir}</Text>{o?.ad ? ` · ${o.ad}` : ''}</Text>
      {k.giris ? <Text style={s.ikinci}>{tarihYaz(k.giris)}{k.cikis ? ` – ${tarihYaz(k.cikis)}` : ''}{k.odaNo ? ` · Oda ${k.odaNo}` : ''}</Text> : null}
      {o?.adres ? <Text style={[s.ikinci, { fontSize: 13 }]}>{o.adres}</Text> : null}
      {o?.adresAr ? <Text style={[s.ikinci, { fontSize: 13, writingDirection: 'rtl', textAlign: 'right' }]}>{o.adresAr}</Text> : null}
      {harita || tel ? (
        <View style={{ flexDirection: 'row', gap: 16, marginTop: 2 }}>
          {harita ? <Pressable onPress={() => Linking.openURL(harita)} accessibilityRole="link"><Text style={{ color: R.navy, fontSize: 14 }}>📍 Haritada aç</Text></Pressable> : null}
          {tel ? <Pressable onPress={() => Linking.openURL('tel:' + tel)} accessibilityRole="link"><Text style={{ color: R.navy, fontSize: 14 }}>📞 {o?.telefon}</Text></Pressable> : null}
        </View>
      ) : null}
    </View>
  );
}

function Ucus({ baslik, u }: { baslik: string; u?: PaketUcus }) {
  if (!u || (!u.no && !u.tarih)) return null;
  return (
    <View style={{ paddingTop: 8, marginTop: 8, borderTopWidth: 1, borderTopColor: R.cizgi }}>
      <Text style={{ fontSize: 15, color: R.yazi }}><Text style={{ fontWeight: '700' }}>{baslik}</Text> {[u.no, u.guzergah].filter(Boolean).join(' · ')}</Text>
      <Text style={s.ikinci}>{u.tarih ? tarihYaz(u.tarih) : ''}{u.kalkis ? ` · ${u.kalkis}${u.varis ? ' → ' + u.varis : ''}` : ''}</Text>
    </View>
  );
}

export function PaketKarti({ kp }: { kp?: KisiPaketi | null }) {
  const p = kp?.paket;
  if (!p) return null;
  return (
    <Kart etiket="📦 Paketiniz">
      <Text style={{ fontSize: 17, fontWeight: '700', color: R.navy }}>{p.ad}{p.sure ? <Text style={[s.ikinci, { fontWeight: '400' }]}>  · {String(p.sure)} gün</Text> : null}</Text>
      <Konaklama sehir="Mekke" k={p.mekke} />
      <Konaklama sehir="Medine" k={p.medine} />
      <Ucus baslik="✈️ Gidiş" u={p.gidisUcusu} />
      <Ucus baslik="✈️ Dönüş" u={p.donusUcusu} />
      {p.hizmetler && p.hizmetler.length ? (
        <Text style={[s.ikinci, { paddingTop: 8, marginTop: 8, borderTopWidth: 1, borderTopColor: R.cizgi }]}>Paketinize dahil: {p.hizmetler.join(', ')}</Text>
      ) : null}
    </Kart>
  );
}
