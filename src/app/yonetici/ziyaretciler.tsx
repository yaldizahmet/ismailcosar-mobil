import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ekran, Kart, s } from '../../bilesen/ortak';
import { Gosterge, Hata, KucukDugme, Yukleniyor } from '../../bilesen/yonetim';
import { R } from '../../lib/tema';
import { sb, useVeri } from '../../lib/yonetim';

type Z = { zaman: string; sayfa: string; kaynak: string | null; cihaz: string | null; ziyaretci: string; ulke: string | null };
const SAYFA: Record<string, string> = { '/': 'Ana sayfa', '/umre.html': 'Umre turları', '/hac.html': 'Hac', '/turlar.html': 'Tüm turlar', '/iletisim.html': 'İletişim', '/hakkimizda.html': 'Hakkımızda', '/belgelerimiz.html': 'Belgelerimiz', '/galeri.html': 'Galeri', '/sss.html': 'Sık sorulan sorular', '/kvkk.html': 'KVKK', '/tesekkurler.html': '✅ Başvuru gönderildi', '/kafile/': '📱 Misafir uygulaması', '/rehber-ilk-umre.html': 'Rehber: İlk umre', '/rehber-umre-donemleri.html': 'Rehber: Umre dönemleri', '/rehber-umre-valiz-listesi.html': 'Rehber: Valiz listesi', '/rehber-umre-belgeler.html': 'Rehber: Belgeler ve vize', '/rehber-ravza-ziyareti.html': 'Rehber: Ravza ve Nusuk', '/rehber-yaslilar-icin-umre.html': 'Rehber: Yaşlılar için umre', '/rehber-umre-fiyatlari.html': 'Rehber: Umre fiyatları', '/rehber-hac-nasil-yapilir.html': 'Rehber: Hac nasıl yapılır', '/rehber-hac-kayit-kura.html': 'Rehber: Hac kayıt ve kura', '/rehber-hac-valiz-listesi.html': 'Rehber: Hac valiz listesi', '/rehber-balkan-turu.html': 'Rehber: Balkan turu', '/rehber-kultur-turu-valiz-listesi.html': 'Rehber: Kültür turu valiz listesi' };
function kaynakAdi(k: string | null) {
  k = String(k || '').toLowerCase();
  if (!k) return 'Doğrudan / WhatsApp / yer imi';
  if (/google/.test(k)) return 'Google'; if (/instagram/.test(k)) return 'Instagram'; if (/facebook|^fb|\.fb\./.test(k)) return 'Facebook';
  if (/bing|yandex|duckduckgo|yahoo/.test(k)) return 'Diğer arama motorları'; if (/t\.co$|twitter|x\.com/.test(k)) return 'X (Twitter)'; if (/whatsapp|wa\.me/.test(k)) return 'WhatsApp';
  return k;
}
function ulkeAdi(k: string | null) {
  if (!k || !/^[A-Z]{2}$/.test(k)) return 'Bilinmiyor';
  let ad = k; try { ad = new Intl.DisplayNames(['tr'], { type: 'region' }).of(k) || k; } catch {}
  return String.fromCodePoint(...Array.from(k).map((c) => 0x1f1a5 + c.charCodeAt(0))) + ' ' + ad;
}
const gunA = (d: string | Date) => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };

function Barlar({ l }: { l: { ad: string; deger: number; ek?: string }[] }) {
  const en = Math.max(1, ...l.map((x) => x.deger));
  return <>{l.map((x, i) => (
    <View key={i} style={{ gap: 3, marginVertical: 4 }}>
      <View style={s.satir}><Text style={{ fontSize: 13.5, color: R.yazi, flex: 1 }} numberOfLines={1}>{x.ad}</Text><Text style={{ fontSize: 13.5, fontWeight: '700' }}>{x.deger}{x.ek ? <Text style={{ fontWeight: '400', color: R.soluk, fontSize: 12 }}> {x.ek}</Text> : null}</Text></View>
      <View style={{ height: 7, backgroundColor: '#eef1f5', borderRadius: 4 }}><View style={{ height: '100%', width: `${Math.max(2, Math.round((x.deger / en) * 100))}%`, backgroundColor: R.gold, borderRadius: 4 }} /></View>
    </View>
  ))}</>;
}

// 📊 Ziyaretçiler — sitenin çerezsiz sayacı (web: renderZiyaret / zyCiz)
export default function Ziyaretciler() {
  const [gun, setGun] = useState(7);
  const [sec, setSec] = useState<number | null>(null);
  const { veri: v, hata, yenile, yukleniyor } = useVeri<{ z: Z[]; turAd: Record<string, string>; bas: Date; gun: number }>(async () => {
    const bg = new Date(); bg.setHours(0, 0, 0, 0);
    const bas = new Date(bg.getTime() - (gun - 1) * 86400000);
    let tum: Z[] = [];
    for (let i = 0; i < 50000; i += 1000) { // Supabase bir istekte en çok 1000 satır döndürür
      const { data, error } = await sb.from('ziyaretler').select('zaman,sayfa,kaynak,cihaz,ziyaretci,ulke').gte('zaman', bas.toISOString()).order('zaman', { ascending: true }).order('id', { ascending: true }).range(i, i + 999);
      if (error) throw new Error(error.message);
      tum = tum.concat((data || []) as Z[]); if (!data || data.length < 1000) break;
    }
    const { data: tl } = await sb.from('turlar').select('id,baslik');
    const turAd: Record<string, string> = {}; (tl || []).forEach((x: { id: string; baslik: string }) => { turAd[x.id] = x.baslik; });
    setSec(null);
    return { z: tum, turAd, bas, gun };
  }, [gun]);
  const geri = () => router.back();
  const donem = (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {[[1, 'Bugün'], [7, 'Son 7 gün'], [30, 'Son 30 gün']].map(([g, a]) => <KucukDugme key={g} yazi={String(a)} renk={gun === g ? R.gold : undefined} onPress={() => setGun(Number(g))} />)}
    </View>
  );
  if (!v) return <Ekran baslik="Ziyaretçiler" geri={geri}>{donem}{hata ? <Hata yazi={hata} tekrar={yenile} /> : <Yukleniyor />}</Ekran>;
  const { z, turAd, bas } = v;
  const sayfaAdi = (x: string) => { const m = /^\/tur-detay\.html\?id=(.+)$/.exec(x); return m ? 'Tur: ' + (turAd[m[1]] || m[1]) : SAYFA[x] || x; };
  const dilim: { ad: string; uzun: string; f: (x: Z) => boolean; deger: number }[] = [];
  if (v.gun === 1) for (let h = 0; h < 24; h++) dilim.push({ ad: String(h).padStart(2, '0'), uzun: `Bugün ${String(h).padStart(2, '0')}:00–${String(h + 1).padStart(2, '0')}:00`, f: (x) => new Date(x.zaman).getHours() === h, deger: 0 });
  else for (let i = 0; i < v.gun; i++) { const d = new Date(bas.getTime() + i * 86400000), a = gunA(d); dilim.push({ ad: d.toLocaleDateString('tr-TR', v.gun > 7 ? { day: 'numeric' } : { weekday: 'short' }), uzun: d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' }), f: (x) => gunA(x.zaman) === a, deger: 0 }); }
  dilim.forEach((d) => { d.deger = new Set(z.filter(d.f).map((x) => gunA(x.zaman) + x.ziyaretci)).size; });
  const enCok = Math.max(1, ...dilim.map((d) => d.deger));
  const secili = sec != null ? dilim[sec] : null;
  const zz = secili ? z.filter(secili.f) : z;
  const kisiler = new Set(zz.map((x) => gunA(x.zaman) + x.ziyaretci));
  const grupla = (f: (x: Z) => string) => { const g: Record<string, { kisi: Set<string>; sayi: number }> = Object.create(null); zz.forEach((x) => { const a = f(x); (g[a] = g[a] || { kisi: new Set(), sayi: 0 }); g[a].kisi.add(gunA(x.zaman) + x.ziyaretci); g[a].sayi++; }); return g; };
  const sirala = (g: ReturnType<typeof grupla>) => Object.entries(g).map(([ad, x]) => ({ ad, deger: x.kisi.size, sayi: x.sayi })).sort((a, b) => b.deger - a.deger || b.sayi - a.sayi);
  const cg = grupla((x) => x.cihaz || 'bilinmiyor');
  const tel = (cg.telefon?.kisi.size || 0) + (cg.tablet?.kisi.size || 0);
  const donemAdi = ({ 1: 'Bugün', 7: 'Son 7 gün', 30: 'Son 30 gün' } as Record<number, string>)[v.gun];
  return (
    <Ekran baslik="Ziyaretçiler" alt="Sitenin çerezsiz sayacı" geri={geri} yenile={yenile} yenileniyor={yukleniyor}>
      {donem}
      <Pressable onPress={() => setSec(null)} style={{ padding: 10, borderRadius: 12, backgroundColor: secili ? R.navy : R.beyaz }}>
        <Text style={{ color: secili ? R.beyaz : R.yazi2, fontSize: 14 }}>{secili ? `📅 ${secili.uzun}  ·  ✕ ${donemAdi} toplamına dön` : `📅 ${donemAdi} toplamı${z.length ? ' · bir güne dokunun' : ''}`}</Text>
      </Pressable>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Gosterge sayi={kisiler.size} etiket="ziyaretçi" /><Gosterge sayi={zz.length} etiket="görüntüleme" /><Gosterge sayi={kisiler.size ? Math.round((tel / kisiler.size) * 100) + '%' : '–'} etiket="telefondan" />
      </View>
      {z.length ? (
        <Kart etiket={v.gun === 1 ? 'Saat saat ziyaretçi' : 'Gün gün ziyaretçi'}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: v.gun > 7 ? 2 : 6, height: 150, paddingTop: 16 }}>
            {dilim.map((d, i) => { const bu = sec === i; return (
              <Pressable key={i} onPress={() => setSec(bu ? null : i)} accessibilityLabel={`${d.uzun}: ${d.deger} ziyaretçi`} style={{ flex: 1, height: '100%', alignItems: 'center', justifyContent: 'flex-end' }}>
                {d.deger && (v.gun <= 7 || bu) ? <Text style={{ fontSize: 10.5, fontWeight: '700' }}>{d.deger}</Text> : null}
                <View style={{ width: '100%', maxWidth: 34, height: `${Math.round((d.deger / enCok) * 100)}%`, minHeight: d.deger ? 3 : 1, backgroundColor: !d.deger ? '#e3e7ee' : bu ? R.navy : R.gold, opacity: secili && !bu ? 0.35 : 1, borderTopLeftRadius: 4, borderTopRightRadius: 4 }} />
                <Text style={{ fontSize: 9.5, color: bu ? R.navy : R.soluk, marginTop: 3 }} numberOfLines={1}>{v.gun === 1 ? (+d.ad % 3 === 0 || bu ? d.ad : '') : d.ad}</Text>
              </Pressable>
            ); })}
          </View>
        </Kart>
      ) : <Text style={s.ikinci}>Bu dönemde henüz ziyaret kaydı yok.</Text>}
      {zz.length ? (
        <>
          <Kart etiket="En çok bakılan sayfalar"><Barlar l={sirala(grupla((x) => x.sayfa)).slice(0, 15).map((x) => ({ ad: sayfaAdi(x.ad), deger: x.deger, ek: x.sayi > x.deger ? '(' + x.sayi + ')' : '' }))} /></Kart>
          <Kart etiket="Nereden geldiler"><Barlar l={sirala(grupla((x) => kaynakAdi(x.kaynak))).slice(0, 10)} /></Kart>
          <Kart etiket="Ülkeler"><Barlar l={sirala(grupla((x) => ulkeAdi(x.ulke))).slice(0, 12)} /></Kart>
          <Kart etiket="Cihaz"><Barlar l={sirala(cg).map((x) => ({ ad: ({ telefon: '📱 Telefon', tablet: '📱 Tablet', bilgisayar: '💻 Bilgisayar' } as Record<string, string>)[x.ad] || x.ad, deger: x.deger }))} /></Kart>
        </>
      ) : null}
      <Text style={{ fontSize: 12.5, color: R.soluk, lineHeight: 18 }}>Sayaç çerez kullanmaz; kim olduğu bilinmez. Aynı kişi aynı gün bir kez “ziyaretçi” sayılır. Botlar sayılmaz. WhatsApp'tan açılan bağlantılar çoğunlukla “Doğrudan” görünür.</Text>
    </Ekran>
  );
}
