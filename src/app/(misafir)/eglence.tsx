import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Anket } from '../../bilesen/Anket';
import { Alan, Bos, Dugme, Ekran, Kart, s } from '../../bilesen/ortak';
import { cihazKimligi } from '../../lib/cihaz';
import { oku, yaz } from '../../lib/depo';
import { kutsalMi, useMisafir } from '../../lib/misafir';
import { yarismaCevap, yarismaGetir, YarismaVerisi } from '../../lib/sunucu';
import { R } from '../../lib/tema';
import { acikSorular, bugunCozulen, Cevaplar, puan, siradaki, siraliSorular, tablo, yolculukOncesi } from '../../lib/yarisma';
import { gunSayisi, simdi } from '../../lib/zaman';

export default function Eglence() {
  const m = useMisafir();
  const kod = m.kod || '';
  const ak = (a: string) => `yr-${a}-${kod}`;
  const [y, setY] = useState<YarismaVerisi | null>(null);
  const [c, setC] = useState<Cevaplar>({});
  const [elleAd, setElleAd] = useState('');
  const [soruId, setSoruId] = useState<number | null>(null);
  const [adSor, setAdSor] = useState(false);
  const [adGir, setAdGir] = useState('');
  const [yukleniyor, setYuk] = useState(false);
  const erisim = m.erisim[0] || null;
  const bugun = simdi(kutsalMi(m.veri)).tarih;

  const kisiAd = erisim ? (y?.kisi || (m.kisiler || []).find((k) => !k.cocuk && k.erisim === erisim)?.ad || '') : '';
  const ad = kisiAd || elleAd;

  // Bekleyen cevapları gönder, sonra soruları ve sıralamayı al
  const yukle = useCallback(async () => {
    if (!kod) return;
    setYuk(true);
    try {
      const cihaz = await cihazKimligi();
      const kuyruk = await oku<{ id: number; secim: number }[]>(ak('kuyruk'), []);
      const adGonder = await oku<boolean>(ak('ad-gonder'), false);
      const a = kisiAd || (await oku<string>(ak('ad'), ''));
      if (a && (kuyruk.length || adGonder)) {
        const ok = await yarismaCevap(kod, cihaz, a, kuyruk, erisim).catch(() => false);
        if (ok === true) { const simdiki = await oku<typeof kuyruk>(ak('kuyruk'), []); await yaz(ak('kuyruk'), simdiki.slice(kuyruk.length)); await yaz(ak('ad-gonder'), false); }
      }
      const v = await yarismaGetir(kod, cihaz, erisim);
      if (v && Array.isArray(v.sorular)) {
        await yaz(ak('veri'), v); setY(v);
        const cv = await oku<Cevaplar>(ak('cevap'), {});
        let degisti = false;
        (v.cevaplar || []).forEach((x) => { if (!cv[x.id]) { cv[x.id] = { s: x.secim, g: x.gun }; degisti = true; } });
        if (degisti) await yaz(ak('cevap'), cv);
        setC(cv);
      }
    } catch {}
    setYuk(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kod, erisim, kisiAd]);

  useEffect(() => {
    (async () => {
      setY(await oku<YarismaVerisi | null>(ak('veri'), null));
      setC(await oku<Cevaplar>(ak('cevap'), {}));
      setElleAd(await oku<string>(ak('ad'), ''));
      yukle();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kod]);

  const l = useMemo(() => siraliSorular(m.veri, y), [m.veri, y]);
  const acik = acikSorular(m.veri, l, bugun);
  const sonraki = siradaki(acik, c);
  const p = puan(l, c);
  const t = tablo(y, ad, p);
  const benSira = t.find((r) => r.ben)?.sira;
  const once = yolculukOncesi(m.veri, bugun);
  const anketZamani = !!(m.veri?.bitis && gunSayisi(m.veri.bitis, bugun) >= 0);

  async function cevapla(id: number, j: number) {
    if (c[id]) return;
    const cv = { ...c, [id]: { s: j, g: bugun } };
    setC(cv); await yaz(ak('cevap'), cv);
    const ku = await oku<{ id: number; secim: number }[]>(ak('kuyruk'), []); ku.push({ id, secim: j }); await yaz(ak('kuyruk'), ku);
    yukle();
  }
  function basla() {
    if (!ad) { setAdSor(true); setAdGir(''); return; }
    if (sonraki) setSoruId(sonraki.id);
  }
  async function adKaydet() {
    const a = adGir.trim().slice(0, 30);
    if (a.length < 2) return;
    await yaz(ak('ad'), a); await yaz(ak('ad-gonder'), true);
    setElleAd(a); setAdSor(false);
    if (sonraki) setSoruId(sonraki.id);
    yukle();
  }

  if (adSor) {
    return (
      <Ekran baslik="Adınız" alt="Grup sıralamasında görünecek ad">
        <Kart>
          <Text style={s.govde}>Sıralamayı yalnızca grubunuz görür. Adınızı ve soyadınızın baş harfini yazmanız yeterli.</Text>
          <Alan etiket="Ad" value={adGir} onChangeText={setAdGir} maxLength={30} placeholder="Ör. Ayşe K." autoCapitalize="words" onSubmitEditing={adKaydet} />
          <Dugme yazi="Kaydet ve başla" onPress={adKaydet} devre={adGir.trim().length < 2} />
          <Dugme ikincil yazi="Vazgeç" onPress={() => setAdSor(false)} />
        </Kart>
      </Ekran>
    );
  }

  const x = soruId != null ? l.find((q) => q.id === soruId) : null;
  if (x) {
    const sira = l.indexOf(x) + 1, cev = c[x.id], secim = cev ? cev.s : null;
    const sonra = siradaki(acik, c);
    return (
      <Ekran baslik={`Soru ${sira} / ${l.length}`} alt="Bilgi Yarışması">
        <Text style={{ fontSize: 20, fontWeight: '700', color: R.navy, lineHeight: 28 }}>{x.soru}</Text>
        {(x.siklar || []).map((sk, j) => {
          const dogru = secim != null && j === x.dogru, yanlis = secim != null && j === secim && j !== x.dogru;
          return (
            <Pressable key={j} onPress={() => cevapla(x.id, j)} disabled={secim != null} accessibilityRole="button" accessibilityState={{ disabled: secim != null, selected: secim === j }}
              style={{ flexDirection: 'row', gap: 12, alignItems: 'center', padding: 14, borderRadius: 14, borderWidth: 2, borderColor: dogru ? R.yesil : yanlis ? R.kirmizi : R.cizgi, backgroundColor: dogru ? '#e7f5ee' : yanlis ? '#fdecea' : R.beyaz }}>
              <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: R.goldp, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontWeight: '800', color: R.navy }}>{'ABCD'.charAt(j)}</Text></View>
              <Text style={[s.govde, { flex: 1 }]}>{sk}</Text>
              {dogru ? <Text style={{ fontSize: 18 }}>✅</Text> : null}
            </Pressable>
          );
        })}
        {secim != null ? (
          <Kart style={{ backgroundColor: secim === x.dogru ? '#e7f5ee' : '#fdecea' }}>
            <Text style={{ fontWeight: '700', fontSize: 16, color: R.navy }}>{secim === x.dogru ? '✅ Doğru! +10 puan' : '❌ Doğru cevap: ' + x.siklar[x.dogru]}</Text>
            {x.aciklama ? <Text style={s.govde}>{x.aciklama}</Text> : null}
          </Kart>
        ) : null}
        {secim != null ? (sonra ? <Dugme yazi="Sonraki soru →" onPress={() => setSoruId(sonra.id)} /> : <Dugme yazi="Bugünlük bu kadar · Sıralamaya bak" onPress={() => setSoruId(null)} />) : null}
        <Dugme ikincil yazi="← Yarışmaya dön" onPress={() => setSoruId(null)} />
      </Ekran>
    );
  }

  const cozulen = l.filter((q) => c[q.id]).length;
  return (
    <Ekran baslik="Bilgi Yarışması" alt="Yolculuğumuzla ilgili sorular · grubunuzla yarışın" yenile={yukle} yenileniyor={yukleniyor}>
      {anketZamani && kod ? <Anket kod={kod} /> : null}
      {!l.length ? <Bos yazi={y ? 'Bu grup için henüz soru eklenmedi. Sorular eklendiğinde burada görünecek.' : 'Sorular yükleniyor… İnternet bağlantısı gerekiyor; bir kez yüklendikten sonra internetsiz de oynayabilirsiniz.'} /> : (
        <>
          {!once ? (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {[[String(p), 'puanınız'], [benSira ? benSira + '.' : '–', 'grupta sıranız'], [String(bugunCozulen(c, bugun)), 'bugün çözülen']].map(([b, a]) => (
                <View key={a} style={{ flex: 1, backgroundColor: R.navy, borderRadius: 14, padding: 12, alignItems: 'center' }}>
                  <Text style={{ color: R.goldl, fontSize: 24, fontWeight: '800' }}>{b}</Text>
                  <Text style={{ color: R.goldp, fontSize: 12 }}>{a}</Text>
                </View>
              ))}
            </View>
          ) : null}
          {once ? (
            <Kart etiket="Sorular yolculukta açılacak"><Text style={s.govde}>Yolculuk başladığında her gün {5} yeni soru açılır. Grubunuzla yarışın!</Text></Kart>
          ) : sonraki ? (
            <Pressable onPress={basla} accessibilityRole="button">
              <Kart etiket="🧠 Günün sorusu · +10 puan" style={{ borderColor: R.gold, borderWidth: 2 }}>
                <Text style={{ fontSize: 17, fontWeight: '600', color: R.navy, lineHeight: 24 }}>{sonraki.soru}</Text>
                <Text style={{ color: R.altinYazi, fontWeight: '700' }}>Cevapla{t[0] && t[0].puan > 0 ? ` · Grupta 1. sırada: ${t[0].ad}` : ''} →</Text>
              </Kart>
            </Pressable>
          ) : cozulen >= l.length ? (
            <Kart etiket="Tebrikler 🎉"><Text style={s.govde}>Bütün soruları çözdünüz. Toplam puanınız: {p}</Text></Kart>
          ) : (
            <Kart etiket="Bugünkü sorular bitti"><Text style={s.govde}>Yarın yeni sorular açılacak. Bu arada sıralamaya göz atın.</Text></Kart>
          )}
          {t.length ? (
            <Kart etiket="Grup sıralaması">
              {t.slice(0, 15).map((r) => (
                <View key={r.ad + r.i + (r.ben ? 'b' : '')} style={[s.satir, { paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: R.cizgi }, r.ben && { backgroundColor: R.goldp, borderRadius: 8, paddingHorizontal: 6 }]}>
                  <Text style={s.govde}>{r.sira === 1 ? '🥇' : r.sira === 2 ? '🥈' : r.sira === 3 ? '🥉' : `${r.sira}.`}  {r.ad}{r.ben ? ' (siz)' : ''}</Text>
                  <Text style={{ fontWeight: '700', color: R.navy }}>{r.puan}</Text>
                </View>
              ))}
            </Kart>
          ) : null}
          <Text style={s.ikinci}>{cozulen}/{acik.length} açık soru çözüldü. Eşit puanda o puana önce ulaşan üstte yer alır.{!kisiAd && elleAd ? ` Sıralamadaki adınız: ${elleAd}.` : ''}</Text>
          {!kisiAd && elleAd ? <Pressable onPress={() => { setAdGir(elleAd); setAdSor(true); }}><Text style={{ color: R.navy3, fontWeight: '600' }}>Adımı değiştir</Text></Pressable> : null}
        </>
      )}
    </Ekran>
  );
}
