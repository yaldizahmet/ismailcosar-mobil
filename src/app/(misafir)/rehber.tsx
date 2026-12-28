import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Linking, Platform, Pressable, Text, Vibration, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { yerleriTopla } from '../../lib/yerler';
import DovizHesap from '../../bilesen/DovizHesap';
import IlacHatirlatici from '../../bilesen/IlacHatirlatici';
import { Dugme, Ekran, Kart, s } from '../../bilesen/ortak';
import { oku, yaz } from '../../lib/depo';
import { kutsalMi, useMisafir } from '../../lib/misafir';
import { Mekan, normal, sehirRehberi, yorumLink } from '../../lib/sunucu';
import { R } from '../../lib/tema';

const VALIZ: [string, string[]][] = [
  ['Belgeler', ['Pasaport', 'Kimlik kartı', 'Uçuş ve otel bilgileri (telefonda ya da çıktı)']],
  ['Kıyafet', ['Rahat, bol ve terletmeyen kıyafetler', 'İhram (erkekler) / tesettüre uygun rahat kıyafetler (kadınlar)', 'İnce hırka ya da ceket', 'İç çamaşırı ve çorap']],
  ['Ayakkabı', ['Rahat, daha önce giyilmiş yürüyüş ayakkabısı', 'Hafif terlik ya da sandalet', 'Ayakkabı için küçük bez torba']],
  ['Kişisel bakım', ['Diş fırçası, diş macunu, tarak', 'Kokusuz sabun ve bakım ürünleri (ihram için)', 'Güneş kremi, dudak koruyucu', 'Mendil ve ıslak mendil']],
  ['İlaçlar', ['Düzenli ilaçlar (reçete ya da raporuyla, orijinal kutusunda)', 'Ağrı kesici, yara bandı']],
  ['Para', ['Suudi Riyali (nakit)', 'Banka ya da kredi kartı']],
];
const VALIZ_KULTUR: [string, string[]][] = [
  ['Belgeler', ['Pasaport', 'Kimlik kartı', 'Uçuş ve otel bilgileri (telefonda ya da çıktı)']],
  ['Kıyafet', ['Mevsime uygun, rahat kıyafetler', 'Yağmurluk ya da ince mont', 'İç çamaşırı ve çorap']],
  ['Ayakkabı', ['Rahat, daha önce giyilmiş yürüyüş ayakkabısı', 'Hafif terlik']],
  ['Kişisel bakım', ['Diş fırçası, diş macunu, tarak', 'Güneş kremi', 'Mendil ve ıslak mendil']],
  ['İlaçlar', ['Düzenli ilaçlar (reçete ya da raporuyla, orijinal kutusunda)', 'Ağrı kesici, yara bandı']],
  ['Elektronik', ['Telefon şarj aleti', 'Taşınabilir şarj cihazı (powerbank)']],
  ['Para', ['Gidilen ülkede geçerli para (nakit)', 'Banka ya da kredi kartı']],
];

type Sayac = { mod: 'tavaf' | 'say'; tavaf: number; say: number };
type Kayit = { mod: 'tavaf' | 'say'; zaman: number };

const ac = (u: string) => Linking.openURL(u);
const titret = () => { if (Platform.OS !== 'web') Vibration.vibrate(40); };

export default function Rehber() {
  const m = useMisafir();
  const v = m.veri;
  const kutsal = kutsalMi(v);
  const hac = v?.tur_turu === 'hac';
  const [sc, setSc] = useState<Sayac>({ mod: 'tavaf', tavaf: 0, say: 0 });
  const [gecmis, setGecmis] = useState<Kayit[]>([]);
  const [valiz, setValiz] = useState<Record<string, boolean>>({});
  const [mekanlar, setMekanlar] = useState<Mekan[]>([]);
  const [sehir, setSehir] = useState<string | null>(null);

  useEffect(() => {
    oku<Sayac>('sayac', { mod: 'tavaf', tavaf: 0, say: 0 }).then(setSc);
    oku<Kayit[]>('gecmis', []).then(setGecmis);
    oku<Record<string, boolean>>('valiz', {}).then(setValiz);
    oku<Mekan[]>('mekanlar', []).then(setMekanlar);
    if (!kutsal) sehirRehberi().then((l) => { setMekanlar(l); yaz('mekanlar', l); }).catch(() => {});
  }, [kutsal]);

  const scYaz = (x: Sayac) => { setSc(x); yaz('sayac', x); };
  const mod = sc.mod, n = Math.max(0, Math.min(7, sc[mod] || 0)), bitti = n >= 7;
  function arttir() {
    if (n >= 7) return;
    titret();
    const yeni = { ...sc, [mod]: n + 1 };
    scYaz(yeni);
    if (n + 1 === 7) { const g = [{ mod, zaman: Date.now() }, ...gecmis].slice(0, 50); setGecmis(g); yaz('gecmis', g); if (Platform.OS !== 'web') Vibration.vibrate([0, 120, 80, 120]); }
  }
  const valizDegis = (k: string) => { const x = { ...valiz, [k]: !valiz[k] }; setValiz(x); yaz('valiz', x); };

  const sehirler = useMemo(() => {
    const grup = Array.from(new Set((v?.oteller || []).map((o) => (o.sehir || '').trim()).filter(Boolean)));
    const out: { ad: string; l: Mekan[] }[] = [];
    grup.forEach((gs) => {
      const g = normal(gs);
      const es = mekanlar.filter((mk) => [mk.sehir, ...(mk.diger_adlar || [])].some((a) => { const x = normal(a); return x && (x === g || (x.length >= 4 && (g.includes(x) || x.includes(g)))); }));
      if (es.length && !out.some((o) => o.ad === es[0].sehir)) out.push({ ad: es[0].sehir, l: es });
    });
    return out;
  }, [mekanlar, v]);
  const secili = sehirler.find((x) => x.ad === sehir) || sehirler[0];
  const haritaYerSayisi = useMemo(() => yerleriTopla(v, mekanlar).length, [v, mekanlar]);

  const r = 78, cevre = 2 * Math.PI * r;
  const ipucu = mod === 'tavaf'
    ? (bitti ? 'Tavafınız tamamlandı. Allah kabul etsin.' : "Hacerü'l-Esved hizasından başlayın. Her şavtı bitirdiğinizde büyük butona dokunun.")
    : (bitti ? "Sa'yiniz Merve'de tamamlandı. Allah kabul etsin." : "Safa'dan Merve'ye her geçiş bir tur sayılır. Yedinci tur Merve'de biter.");

  const linkler: [string, string][] = kutsal
    ? [...(hac ? [['rehber-hac-nasil-yapilir.html', 'Hac nasıl yapılır? Adım adım'], ['rehber-hac-kayit-kura.html', 'Hac kayıt ve kura süreci'], ['rehber-hac-valiz-listesi.html', 'Hac valiz listesi (ayrıntılı)']] as [string, string][]
      : [['rehber-ilk-umre.html', 'İlk kez umreye gideceklere rehber'], ['rehber-umre-valiz-listesi.html', 'Umre valiz listesi (ayrıntılı)']] as [string, string][]),
      ['rehber-ravza-ziyareti.html', 'Ravza ziyareti ve Nusuk randevusu'], ['rehber-yaslilar-icin-umre.html', hac ? 'İleri yaştakiler için öneriler' : 'Yaşlılar için umre önerileri'], ['sss.html', 'Sıkça sorulan sorular']]
    : [['rehber-kultur-turu-valiz-listesi.html', 'Kültür turu valiz listesi (ayrıntılı)'], ['turlar.html', 'Kültür turlarımız'], ['sss.html', 'Sıkça sorulan sorular']];

  return (
    <Ekran baslik={kutsal ? (hac ? 'Hac Rehberi' : 'Umre Rehberi') : 'Yolculuk Rehberi'} alt={kutsal ? 'Tavaf ve sa\'y sayacı, ilaç hatırlatıcı, faydalı bilgiler, valiz listesi' : 'Gezilecek yerler, yeme-içme, valiz listesi'}>
      {kutsal ? (
        <Kart>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(['tavaf', 'say'] as const).map((k) => (
              <Pressable key={k} onPress={() => scYaz({ ...sc, mod: k })} accessibilityRole="button" accessibilityState={{ selected: mod === k }}
                style={{ flex: 1, padding: 10, borderRadius: 10, borderWidth: 1.5, borderColor: mod === k ? R.gold : R.cizgi, backgroundColor: mod === k ? R.goldp : R.beyaz, alignItems: 'center' }}>
                <Text style={{ fontWeight: '700', color: R.navy }}>{k === 'tavaf' ? 'Tavaf sayacı' : "Sa'y sayacı"}</Text>
              </Pressable>
            ))}
          </View>
          <View style={{ alignItems: 'center', justifyContent: 'center', marginVertical: 8 }}>
            <Svg width={184} height={184} viewBox="0 0 184 184">
              <Circle cx={92} cy={92} r={r} fill="#fff" stroke="#ece6d6" strokeWidth={12} />
              <Circle cx={92} cy={92} r={r} fill="none" stroke={R.gold} strokeWidth={12} strokeLinecap="round" strokeDasharray={`${cevre}`} strokeDashoffset={cevre * (1 - n / 7)} transform="rotate(-90 92 92)" />
            </Svg>
            <View style={{ position: 'absolute', alignItems: 'center' }} accessibilityLiveRegion="polite">
              <Text style={{ fontSize: 56, fontWeight: '800', color: R.navy }}>{n}</Text>
              <Text style={{ color: R.soluk }}>/ 7 {mod === 'tavaf' ? 'şavt' : 'tur'}</Text>
            </View>
          </View>
          <Text style={[s.ikinci, { textAlign: 'center' }]}>{ipucu}</Text>
          {bitti ? (mod === 'tavaf'
            ? <><Dugme yazi="Sa'y sayacına geç →" onPress={() => scYaz({ ...sc, mod: 'say', say: 0 })} /><Dugme ikincil yazi="Yeni tavafa başla" onPress={() => scYaz({ ...sc, tavaf: 0 })} /></>
            : <Dugme ikincil yazi="Yeni sa'y başlat" onPress={() => scYaz({ ...sc, say: 0 })} />)
            : <Pressable onPress={arttir} accessibilityRole="button" style={({ pressed }) => ({ minHeight: 84, borderRadius: 18, backgroundColor: R.navy, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.85 : 1 })}>
                <Text style={{ color: R.goldl, fontSize: 22, fontWeight: '800' }}>{mod === 'tavaf' ? 'Şavt tamamlandı +1' : 'Tur tamamlandı +1'}</Text>
              </Pressable>}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Dugme ikincil yazi="Geri al" onPress={() => n > 0 && scYaz({ ...sc, [mod]: n - 1 })} /></View>
            <View style={{ flex: 1 }}><Dugme ikincil yazi="Sıfırla" onPress={() => scYaz({ ...sc, [mod]: 0 })} /></View>
          </View>
          <Text style={[s.ikinci, { textAlign: 'center' }]}>Sayaç telefonda saklanır; uygulama kapansa da kaldığınız yerden devam eder.</Text>
        </Kart>
      ) : null}

      {kutsal && gecmis.length ? (
        <Kart etiket="Tamamladıklarınız">
          {gecmis.slice(0, 10).map((g, i) => (
            <Text key={i} style={s.govde}>{g.mod === 'tavaf' ? '🕋 Tavaf' : "🚶 Sa'y"} · {new Date(g.zaman).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</Text>
          ))}
        </Kart>
      ) : null}

      {!kutsal && secili ? (
        <Kart etiket="Şehir rehberi">
          {sehirler.length > 1 ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {sehirler.map((x) => (
                <Pressable key={x.ad} onPress={() => setSehir(x.ad)} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18, borderWidth: 1.5, borderColor: x === secili ? R.gold : R.cizgi, backgroundColor: x === secili ? R.goldp : R.beyaz }}>
                  <Text style={{ fontWeight: '600', color: R.navy }}>{x.ad}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
          {([['gezi', '📍 Gezilecek yerler'], ['yemek', '🍽️ Yeme-içme']] as const).map(([tur, b]) => {
            const k = secili.l.filter((mk) => mk.tur === tur);
            if (!k.length) return null;
            return (
              <View key={tur} style={{ gap: 8, marginTop: 6 }}>
                <Text style={s.etiket}>{b}</Text>
                {k.map((mk) => (
                  <Pressable key={mk.id} onPress={() => ac(/^https:\/\//.test(mk.harita || '') ? (mk.harita as string) : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(mk.ad + ' ' + mk.sehir))} accessibilityRole="link"
                    style={{ paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: R.cizgi }}>
                    <Text style={{ fontWeight: '700', fontSize: 16, color: R.navy }}>{mk.ad}</Text>
                    {mk.aciklama ? <Text style={s.ikinci}>{mk.aciklama}</Text> : null}
                    <Text style={{ color: R.navy3, fontSize: 13 }}>🗺️ Haritada aç</Text>
                  </Pressable>
                ))}
                {tur === 'yemek' ? <Text style={s.ikinci}>Helal hassasiyetiniz varsa siparişten önce sormanızı öneririz.</Text> : null}
              </View>
            );
          })}
        </Kart>
      ) : null}

      {Platform.OS !== 'web' && haritaYerSayisi ? (
        <Kart etiket="🗺️ Gidilecek yerler haritası">
          <Text style={s.ikinci}>{`Oteller, program durakları${!kutsal ? ' ve şehir rehberindeki yerler' : ''} tek haritada (${haritaYerSayisi} yer). Bir yere dokunup yol tarifi alabilirsiniz.`}</Text>
          <Dugme yazi="Haritayı aç" onPress={() => router.push('/yerler')} />
        </Kart>
      ) : null}

      {kutsal ? (
        <Kart etiket="🤲 Dualar">
          <Text style={s.ikinci}>Tavaf, sa'y ve ziyaret duaları; Arapça, okunuşu ve anlamıyla. İnternetsiz de açılır.</Text>
          <Dugme yazi="Duaları aç" onPress={() => router.push('/dualar')} />
        </Kart>
      ) : null}

      <DovizHesap kutsal={kutsal} />

      {Platform.OS !== 'web' ? <IlacHatirlatici /> : null}

      <Kart etiket="Faydalı bilgiler">
        {linkler.map(([u, ad]) => (
          <Pressable key={u} onPress={() => router.push({ pathname: '/sayfa', params: { yol: u, baslik: ad } })} accessibilityRole="link" style={[s.satir, { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: R.cizgi }]}>
            <Text style={[s.govde, { flex: 1 }]}>{ad}</Text><Text style={{ color: R.soluk, fontSize: 18 }}>›</Text>
          </Pressable>
        ))}
        <Pressable onPress={() => ac(yorumLink(v))} accessibilityRole="link" style={[s.satir, { paddingVertical: 8 }]}>
          <Text style={[s.govde, { flex: 1, fontWeight: '700' }]}>⭐ Google'da yorum yapın</Text><Text style={{ color: R.soluk, fontSize: 18 }}>›</Text>
        </Pressable>
      </Kart>

      <Kart etiket="Valiz listesi">
        {(kutsal ? VALIZ : VALIZ_KULTUR).map(([grup, l]) => (
          <View key={grup} style={{ gap: 4, marginBottom: 6 }}>
            <Text style={{ fontWeight: '700', color: R.navy }}>{grup}</Text>
            {l.map((x) => {
              const k = grup + '|' + x, d = !!valiz[k];
              return (
                <Pressable key={k} onPress={() => valizDegis(k)} accessibilityRole="checkbox" accessibilityState={{ checked: d }} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', paddingVertical: 4 }}>
                  <View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: d ? R.gold : R.cizgi, backgroundColor: d ? R.gold : R.beyaz, alignItems: 'center', justifyContent: 'center' }}>{d ? <Text style={{ color: R.navy, fontWeight: '800' }}>✓</Text> : null}</View>
                  <Text style={[s.govde, { flex: 1 }, d && { textDecorationLine: 'line-through', color: R.soluk }]}>{x}</Text>
                </Pressable>
              );
            })}
          </View>
        ))}
        <Text style={s.ikinci}>İşaretleriniz telefonda saklanır.</Text>
      </Kart>
      {kutsal ? <Text style={s.ikinci}>Zemzem: Her misafirimiz için 5 litre zemzem tarafımızdan alınıp dönüşte teslim edilir; ayrıca almanıza gerek yok.</Text> : null}
    </Ekran>
  );
}
