import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { FAlan, FSecim, FTarih, Ikili } from '../../bilesen/form';
import { Dugme, Ekran, Kart, s } from '../../bilesen/ortak';
import { Anahtar, Hata, Yukleniyor } from '../../bilesen/yonetim';
import { adDuzelt, katilimciVerisi, KatVeri, musteriHazirla, Oda, ODA_TIPLERI, odaAnahtarlari, odaBilgi, odaEtiket, odaSorunlari, otelAl } from '../../lib/katilimci';
import { useOturum } from '../../lib/oturum';
import { R } from '../../lib/tema';
import { bildir, geceSayisi, hataYazi, onayla, sb } from '../../lib/yonetim';

// Kişi ekle / düzenle (web: katilimciFormHtml + katilimciKaydet)
export default function KisiFormu() {
  const { kafile, kat } = useLocalSearchParams<{ kafile: string; kat?: string }>();
  const o = useOturum();
  const rehber = o.rol === 'rehber';
  const [v, setV] = useState<KatVeri | null>(null);
  const [hata, setHata] = useState('');
  const [ad, setAd] = useState('');
  const [tel, setTel] = useState('');
  const [dogum, setDogum] = useState('');
  const [izin, setIzin] = useState(false);
  const [veli, setVeli] = useState<string>('');
  const [odalar, setOdalar] = useState<Record<string, Oda>>({});
  const [bekle, setBekle] = useState(false);

  useEffect(() => {
    katilimciVerisi(kafile).then((x) => {
      setV(x);
      const d = kat ? x.liste.find((y) => String(y.kat.id) === kat) : null;
      const od: Record<string, Oda> = {};
      odaAnahtarlari(x.k).forEach((a) => { od[a] = odaBilgi(x.k, d ? d.kat.odalar : null, a); });
      setOdalar(od);
      if (d) { setAd(d.m.ad); setTel(d.m.telefon || ''); setDogum(d.m.dogum_tarihi || ''); setIzin(!!d.m.ileti_izni); setVeli(d.kat.veli_id ? String(d.kat.veli_id) : ''); }
    }, (e) => setHata(hataYazi(e)));
  }, [kafile, kat]);

  const geri = () => router.back();
  if (!v) return <Ekran baslik={kat ? 'Kişiyi düzenle' : 'Kişi ekle'} geri={geri}>{hata ? <Hata yazi={hata} /> : <Yukleniyor />}</Ekran>;
  const d = kat ? v.liste.find((y) => String(y.kat.id) === kat) || null : null;
  const anah = odaAnahtarlari(v.k);

  async function kaydet() {
    if (!v) return;
    const a = adDuzelt(ad);
    if (a.length < 2) { bildir('Ad soyad gerekli.'); return; }
    const od: Record<string, Oda> = {};
    anah.forEach((x) => {
      const b = odalar[x] || {}, ot = otelAl(v.k, x), e: Oda = {};
      if (b.no?.trim()) e.no = b.no.trim(); if (b.tip) e.tip = b.tip;
      if (b.giris && b.giris !== ot.giris) e.giris = b.giris; if (b.cikis && b.cikis !== ot.cikis) e.cikis = b.cikis; // grubun otel tarihinden farklıysa kişiye özel
      if (Object.keys(e).length) od[x] = e;
    });
    const kisiler = v.liste.filter((x) => !d || x.kat.id !== d.kat.id).map((x) => ({ ad: x.m.ad, odalar: x.kat.odalar })).concat([{ ad: a, odalar: od }]);
    const sorun = odaSorunlari(v.k, kisiler).filter((x) => x.adlar.includes(a));
    if (sorun.length && !(await onayla('Oda uyarısı', sorun.map((x) => '⚠️ ' + x.metin).join('\n') + '\n\nYine de kaydedilsin mi? (Ek yatak vb. durumlar için)', 'Kaydet'))) return;
    const vid = veli ? +veli : null;
    setBekle(true);
    try {
      if (d) {
        const ek: Record<string, unknown> = { ad: a, telefon: tel.trim() || null, dogum_tarihi: dogum || null };
        if (!rehber && izin !== !!d.m.ileti_izni) { ek.ileti_izni = izin; ek.ileti_izni_tarih = izin ? new Date().toISOString() : null; }
        let r = await sb.from('musteriler').update(ek).eq('id', d.m.id); if (r.error) throw r.error;
        r = await sb.from('kafile_katilimcilar').update({ odalar: od, veli_id: vid }).eq('id', d.kat.id); if (r.error) throw r.error;
        if (vid) { const b = await sb.from('kafile_katilimcilar').update({ veli_id: null }).eq('veli_id', d.kat.id); if (b.error) throw b.error; } // zincir olmasın
      } else {
        const mid = await musteriHazirla(v.musteriler, { ad: a, telefon: tel.trim(), dogum, izin });
        if (v.liste.some((x) => x.m.id === mid)) { setBekle(false); bildir('Bu kişi listede zaten var.'); return; }
        const { error } = await sb.from('kafile_katilimcilar').insert({ kafile_id: v.k.id, musteri_id: mid, odalar: od, veli_id: vid }); if (error) throw error;
      }
    } catch (e) { setBekle(false); bildir(hataYazi(e)); return; }
    setBekle(false);
    if (d) geri();
    else { bildir(`${a} eklendi.`); setAd(''); setTel(''); setDogum(''); setVeli(''); katilimciVerisi(kafile).then(setV); }
  }

  const adaylar = v.liste.filter((y) => !(d && y.kat.id === d.kat.id) && y.kat.veli_id == null);
  return (
    <Ekran baslik={d ? 'Kişiyi düzenle' : 'Kişi ekle'} alt={v.k.ad} geri={geri}>
      <Kart>
        <FAlan etiket="Ad soyad" value={ad} onChangeText={setAd} autoCapitalize="words" />
        <Ikili>
          <FAlan etiket="Telefon" value={tel} onChangeText={setTel} keyboardType="phone-pad" placeholder="05.. (isteğe bağlı)" />
          <FTarih etiket="Doğum tarihi" deger={dogum} degis={setDogum} gecmis />
        </Ikili>
      </Kart>
      {anah.map((a) => {
        const b = odalar[a] || {}, ot = (x: Partial<Oda>) => setOdalar({ ...odalar, [a]: { ...b, ...x } });
        const tipler = !b.tip || ODA_TIPLERI.includes(b.tip) ? ODA_TIPLERI : [b.tip, ...ODA_TIPLERI];
        const g = geceSayisi(b.giris, b.cikis);
        return (
          <Kart key={a} etiket={'🛏 ' + odaEtiket(v.k, a)}>
            <FAlan etiket="Oda no" value={b.no || ''} onChangeText={(x) => ot({ no: x })} keyboardType="numbers-and-punctuation" />
            <FSecim etiket="Oda tipi" deger={b.tip || ''} degis={(x) => ot({ tip: x || undefined })} secenekler={[['', '—'], ...tipler.map((t) => [t, t] as [string, string])]} />
            <Ikili>
              <FTarih etiket="Giriş" deger={b.giris} degis={(x) => ot({ giris: x })} />
              <FTarih etiket="Çıkış" deger={b.cikis} degis={(x) => ot({ cikis: x })} />
            </Ikili>
            {g ? <Text style={s.ikinci}>{g} gece</Text> : null}
          </Kart>
        );
      })}
      <Kart etiket="Birlikte görüneceği kişi (isteğe bağlı)">
        <Text style={s.ikinci}>Çocuk ya da telefonu olmayan yakın için. Seçilen kişi uygulamaya girince bu kişinin oda ve biletlerini de görür.</Text>
        {[{ id: '', ad: '— Yok (kendi girişi olur) —' }, ...adaylar.map((y) => ({ id: String(y.kat.id), ad: y.m.ad }))].map((y) => (
          <Pressable key={y.id} onPress={() => setVeli(y.id)} accessibilityRole="radio" accessibilityState={{ checked: veli === y.id }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
            <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: veli === y.id ? R.gold : R.cizgi, alignItems: 'center', justifyContent: 'center' }}>{veli === y.id ? <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: R.gold }} /> : null}</View>
            <Text style={s.govde}>{y.ad}</Text>
          </Pressable>
        ))}
      </Kart>
      {!rehber ? (
        <Kart>
          <View style={[s.satir, { alignItems: 'center' }]}><Text style={[s.govde, { flex: 1 }]}>Doğum günü / kampanya mesajı göndermemize izin verdi</Text><Anahtar deger={izin} degis={setIzin} etiket="İleti izni" /></View>
        </Kart>
      ) : null}
      <Dugme yazi={d ? '💾 Kaydet' : '➕ Ekle'} onPress={kaydet} yukleniyor={bekle} />
      <Dugme yazi={d ? 'Vazgeç' : 'Bitti'} ikincil onPress={geri} />
    </Ekran>
  );
}
