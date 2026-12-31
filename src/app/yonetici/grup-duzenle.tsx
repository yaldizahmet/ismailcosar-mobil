import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { FAlan, FSaat, FSecim, FTarih, Ikili } from '../../bilesen/form';
import { Dugme, Ekran, Kart, s } from '../../bilesen/ortak';
import { Hata, KucukDugme, Yukleniyor } from '../../bilesen/yonetim';
import { useOturum } from '../../lib/oturum';
import { R } from '../../lib/tema';
import {
  bildir, geceSayisi, GrupKayit, hataYazi, HavuzOteli, kafileKodUret, onayla, otelHavuzu, otelKonumlariCoz, otelKoordinat, OtelForm, otelSade, programYapistir, ProgSatir, sb, TUR_TURLERI, YARISMA_KONULARI, yeniKimlik,
} from '../../lib/yonetim';

type RehberRol = { user_id: string; ad: string | null; kullanici_adi: string | null };
const bosOtel = (sehir = ''): OtelForm => ({ sehir, ad: '', adres: '', adres_ar: '', tel: '', konum: '' });
const bosSatir = (tarih = ''): ProgSatir => ({ tarih, saat: '', baslik: '', yer: '', konum: '' });

// Web panelindeki "Yeni Grup / Grup Düzenle" formunun telefon karşılığı (aynı alanlar, aynı kontroller)
export default function GrupDuzenle() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const yeni = !id;
  const [k, setK] = useState<GrupKayit | null>(null);
  const [oteller, setOteller] = useState<OtelForm[]>([]);
  const [program, setProgram] = useState<ProgSatir[]>([]);
  const [rehberler, setRehberler] = useState<RehberRol[]>([]);
  const [secili, setSecili] = useState<string[]>([]);
  const [once, setOnce] = useState<string[]>([]);
  const [kodElle, setKodElle] = useState(false);
  const [yapistir, setYapistir] = useState('');
  const [acikSatir, setAcikSatir] = useState<number | null>(null);
  const [bekle, setBekle] = useState(false);
  const [hata, setHata] = useState('');
  const { finans } = useOturum();
  const [havuz, setHavuz] = useState<HavuzOteli[]>([]);
  const [oto, setOto] = useState<Record<number, Partial<OtelForm>>>({}); // listeden doldurulan alanlar (elle yazılan ezilmesin diye)

  useEffect(() => { otelHavuzu(finans).then(setHavuz); }, [finans]);

  useEffect(() => {
    (async () => {
      try {
        const [{ data: rl }, at] = await Promise.all([
          sb.from('kullanici_rolleri').select('*').eq('rol', 'rehber'),
          id ? sb.from('kafile_rehberleri').select('*').eq('kafile_id', id) : Promise.resolve({ data: [] as { user_id: string }[] }),
        ]);
        setRehberler((rl || []) as RehberRol[]);
        const o = ((at.data || []) as { user_id: string }[]).map((x) => x.user_id); setOnce(o); setSecili(o);
        if (id) {
          const { data, error } = await sb.from('kafileler').select('*').eq('id', id).single();
          if (error || !data) throw new Error(error?.message || 'Grup okunamadı');
          const g = data as GrupKayit;
          setK(g);
          const ot = (g.oteller || []).map((x) => ({ ...bosOtel(), ...x } as OtelForm));
          while (ot.length < 2) ot.push(bosOtel(ot.length === 0 ? 'Mekke' : 'Medine'));
          setOteller(ot);
          setProgram((g.program || []).map((p) => ({ ...bosSatir(), ...p } as ProgSatir)));
          setKodElle(true);
        } else {
          const { data } = await sb.from('kafileler').select('yorum_link,olusturma').order('olusturma', { ascending: false });
          const son = ((data || []) as GrupKayit[]).find((x) => x.yorum_link);
          setK({ id: '', kod: kafileKodUret(''), ad: '', baslangic: '', bitis: '', rehber_ad: '', rehber_tel: '', oteller: [], program: [], aktif: true, tur_turu: 'umre', yarisma_konusu: null, yorum_link: son?.yorum_link || '' });
          setOteller([bosOtel('Mekke'), bosOtel('Medine')]);
          setProgram([bosSatir()]);
        }
      } catch (e) { setHata(hataYazi(e)); }
    })();
  }, [id]);

  const geri = () => (router.canGoBack() ? router.back() : router.replace('/yonetici/gruplar'));
  if (!k) return <Ekran baslik={yeni ? 'Yeni grup' : 'Grubu düzenle'} geri={geri}>{hata ? <Hata yazi={hata} /> : <Yukleniyor />}</Ekran>;
  const d = (a: Partial<GrupKayit>) => setK({ ...k, ...a });
  const otelD = (i: number, a: Partial<OtelForm>) => setOteller(oteller.map((o, j) => (j === i ? { ...o, ...a } : o)));
  // Ortak otel listesinden seçim: boş alanlar ve daha önce listeden dolan alanlar güncellenir, elle yazılan bilgiye dokunulmaz
  const otelSec = (i: number, h: HavuzOteli) => {
    const o = oteller[i], once = oto[i] || {}, yeni: Partial<OtelForm> = { ad: h.ad }, dolan: Partial<OtelForm> = {};
    (['sehir', 'adres', 'adres_ar', 'tel'] as const).forEach((f) => { if (h[f] && (!o[f].trim() || o[f] === once[f])) { yeni[f] = h[f]; dolan[f] = h[f]; } });
    if (h.konum && (!o.konum.trim() || o.konum === once.konum)) { yeni.konum = h.konum; dolan.konum = h.konum; const kk = otelKoordinat(h); yeni.lat = kk?.lat; yeni.lng = kk?.lng; }
    otelD(i, yeni); setOto({ ...oto, [i]: dolan });
  };
  const oneriler = (o: OtelForm) => {
    const a = otelSade(o.ad); if (a.length < 2) return [];
    const sh = otelSade(o.sehir);
    return havuz.filter((h) => otelSade(h.ad).includes(a) && !(otelSade(h.ad) === a && (!h.adres || h.adres === o.adres) && (!h.konum || h.konum === o.konum)))
      .sort((x, y) => Number(otelSade(y.sehir) === sh) - Number(otelSade(x.sehir) === sh)).slice(0, 4);
  };
  const satirD = (i: number, a: Partial<ProgSatir>) => setProgram(program.map((p, j) => (j === i ? { ...p, ...a } : p)));

  async function kaydet() {
    if (!k) return;
    const kod = (k.kod || '').toLocaleUpperCase('en').replace(/\s+/g, '');
    if (!k.ad.trim()) { bildir('Grup adı gerekli.'); return; }
    if (!/^[A-Z0-9-]{4,40}$/.test(kod)) { bildir('Kod en az 4 karakter olmalı; yalnızca harf, rakam ve tire.'); return; }
    if (k.yorum_link && !/^https:\/\//.test(k.yorum_link)) { bildir('Google yorum bağlantısı https:// ile başlamalı.'); return; }
    const ot = oteller.map((o) => {
      const x: OtelForm = { sehir: o.sehir.trim(), ad: o.ad.trim(), adres: o.adres.trim(), adres_ar: o.adres_ar.trim(), tel: o.tel.trim(), konum: o.konum.trim() };
      if (o.lat != null && otelKoordinat(o)) { x.lat = o.lat; x.lng = o.lng; }
      if (o.giris) x.giris = o.giris; if (o.cikis) x.cikis = o.cikis;
      return x;
    }).filter((o) => o.ad);
    const pr = program.map((p) => ({ tarih: p.tarih, saat: p.saat, baslik: p.baslik.trim(), yer: p.yer.trim(), konum: p.konum.trim() })).filter((p) => p.baslik)
      .sort((a, b) => ((a.tarih || '9999') + (a.saat || '99:99')).localeCompare((b.tarih || '9999') + (b.saat || '99:99')));
    const kayit: Record<string, unknown> = {
      ad: k.ad.trim(), kod, baslangic: k.baslangic || null, bitis: k.bitis || null, rehber_ad: (k.rehber_ad || '').trim(), rehber_tel: (k.rehber_tel || '').trim(),
      inis_sehri: (k.inis_sehri || '').trim() || null, donus_sehri: (k.donus_sehri || '').trim() || null, yorum_link: (k.yorum_link || '').trim() || null,
      tur_turu: k.tur_turu || 'umre', acil_tel: (k.acil_tel || '').trim() || null, yarisma_konusu: k.yarisma_konusu || null, aktif: k.aktif !== false, oteller: ot, program: pr,
    };
    setBekle(true);
    const gid = id || yeniKimlik();
    if (!id) kayit.id = gid;
    const konumSorun = await otelKonumlariCoz(ot);
    const { error } = id ? await sb.from('kafileler').update(kayit).eq('id', id) : await sb.from('kafileler').insert(kayit);
    if (error) { setBekle(false); bildir(/duplicate|unique/i.test(error.message) ? 'Bu kod başka bir grupta kullanılıyor; "Yeni kod" ile değiştirin.' : error.message); return; }
    try {
      const ekle = secili.filter((u) => !once.includes(u)), cikar = once.filter((u) => !secili.includes(u));
      if (ekle.length) { const r = await sb.from('kafile_rehberleri').insert(ekle.map((u) => ({ kafile_id: gid, user_id: u }))); if (r.error) throw r.error; }
      for (const u of cikar) { const r = await sb.from('kafile_rehberleri').delete().eq('kafile_id', gid).eq('user_id', u); if (r.error) throw r.error; }
    } catch (e) { setBekle(false); bildir('Grup kaydedildi ama rehber ataması yapılamadı: ' + hataYazi(e)); router.replace(`/yonetici/grup/${gid}`); return; }
    setBekle(false);
    if (konumSorun.length) bildir('Grup kaydedildi; ' + konumSorun.join(', ') + ' için konum bağlantısından yer bulunamadı. Haritada yere uzun basıp çıkan koordinatı (ör. 21.4189, 39.8262) konum kutusuna yazabilirsiniz.');
    else if (kayit.tur_turu === 'kultur' && !kayit.yarisma_konusu) bildir('Grup kaydedildi; ama Bilgi yarışması konusu seçilmedi, bu grupta yarışma soruları görünmez.');
    router.replace(`/yonetici/grup/${gid}`);
  }

  async function sil() {
    if (!id || !(await onayla('Grup silinsin mi?', 'Grup, tüm duyuruları ve katılımcı/oda listesi silinir (müşteri kayıtları silinmez). Bu geri alınamaz.'))) return;
    const { error } = await sb.from('kafileler').delete().eq('id', id);
    if (error) bildir('Silinemedi: ' + hataYazi(error)); else router.replace('/yonetici/gruplar');
  }

  function yapistirEkle() {
    const yeniler = programYapistir(yapistir);
    if (!yeniler.length) { bildir('Tarihli satır bulunamadı.'); return; }
    setProgram([...program.filter((p) => p.baslik.trim()), ...yeniler]); setYapistir('');
    bildir(`${yeniler.length} satır programa eklendi; kontrol edip Kaydet'e basın.`);
  }

  const sirali = program.map((p, i) => ({ p, i }));
  return (
    <Ekran baslik={yeni ? 'Yeni grup' : 'Grubu düzenle'} alt={k.ad || undefined} geri={geri}>
      <Kart etiket="Grup bilgileri">
        <FAlan etiket="Grup adı" value={k.ad} placeholder="Kasım 2026 Umre Grubu" autoCapitalize="characters"
          onChangeText={(x) => d({ ad: x, ...(yeni && !kodElle ? { kod: kafileKodUret(x).split('-')[0] + '-' + (k.kod.split('-')[1] || kafileKodUret('').split('-')[1]) } : {}) })} />
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
          <View style={{ flex: 1 }}><FAlan etiket="Grup kodu (misafirler bununla girer)" value={k.kod} autoCapitalize="characters" onChangeText={(x) => { setKodElle(true); d({ kod: x.toUpperCase() }); }} /></View>
          <View style={{ paddingBottom: 4 }}><KucukDugme yazi="Yeni kod" onPress={() => d({ kod: kafileKodUret(k.ad) })} /></View>
        </View>
        <Ikili>
          <FTarih etiket="Gidiş tarihi" deger={k.baslangic} degis={(v) => d({ baslangic: v })} />
          <FTarih etiket="Dönüş tarihi" deger={k.bitis} degis={(v) => d({ bitis: v })} />
        </Ikili>
        <Ikili>
          <FAlan etiket="✈️ Gidiş – iniş şehri" value={k.inis_sehri || ''} onChangeText={(x) => d({ inis_sehri: x })} placeholder="Ör. Cidde" autoCapitalize="words" />
          <FAlan etiket="✈️ Dönüş – kalkış şehri" value={k.donus_sehri || ''} onChangeText={(x) => d({ donus_sehri: x })} placeholder="Ör. Medine" autoCapitalize="words" />
        </Ikili>
        <Ikili>
          <FAlan etiket="Rehber adı" value={k.rehber_ad || ''} onChangeText={(x) => d({ rehber_ad: x })} autoCapitalize="words" />
          <FAlan etiket="Rehber tel (WhatsApp)" value={k.rehber_tel || ''} onChangeText={(x) => d({ rehber_tel: x })} keyboardType="phone-pad" placeholder="0533 ..." />
        </Ikili>
        <FSecim etiket="Tur türü" deger={k.tur_turu || 'umre'} degis={(v) => d({ tur_turu: v })} secenekler={Object.entries(TUR_TURLERI) as [string, string][]}
          ipucu="Umre/Hac: tavaf sayacı, Mekke-Medine vakitleri ve Suudi acil numaraları görünür. Kültür turu: bunlar gizlenir." />
        <FAlan etiket="Yerel acil numara (isteğe bağlı)" value={k.acil_tel || ''} onChangeText={(x) => d({ acil_tel: x })} placeholder="Ör. 112" keyboardType="phone-pad"
          ipucu="Kültür turlarında gidilen ülkenin acil numarası. Umre/Hac'da 911 ve 997 zaten gösterilir." />
        <FSecim etiket="Bilgi yarışması" deger={k.yarisma_konusu || ''} degis={(v) => d({ yarisma_konusu: v || null })}
          secenekler={[['', 'Tur türüne göre'], ...(Object.entries(YARISMA_KONULARI) as [string, string][]), ['kapali', 'Kapalı']]}
          ipucu="Kültür turlarında konuyu seçin (Balkan, Özbekistan…); seçilmezse yarışma çıkmaz." />
        <FAlan etiket="Google yorum bağlantısı (isteğe bağlı)" value={k.yorum_link || ''} onChangeText={(x) => d({ yorum_link: x })} placeholder="https://g.page/r/.../review" keyboardType="url" autoCapitalize="none"
          ipucu="Misafir uygulamasında turun son günü “Google'da yorum yap” butonu çıkar." />
        <FSecim etiket="Durum" deger={k.aktif !== false ? 'a' : 'p'} degis={(v) => d({ aktif: v === 'a' })} secenekler={[['a', 'Aktif'], ['p', 'Pasif']]} />
      </Kart>

      <Kart etiket="🧭 Rehber hesapları">
        <Text style={s.ikinci}>İşaretlenen rehber, kendi kullanıcı adıyla girince bu grubun katılımcı ve oda listesini görür, düzeltebilir.</Text>
        {rehberler.length ? rehberler.map((r) => {
          const v = secili.includes(r.user_id);
          return (
            <Pressable key={r.user_id} onPress={() => setSecili(v ? secili.filter((x) => x !== r.user_id) : [...secili, r.user_id])} accessibilityRole="checkbox" accessibilityState={{ checked: v }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
              <View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: v ? R.gold : R.cizgi, backgroundColor: v ? R.gold : R.beyaz, alignItems: 'center', justifyContent: 'center' }}>{v ? <Text style={{ fontWeight: '800', color: R.navy }}>✓</Text> : null}</View>
              <Text style={s.govde}>{r.ad || r.kullanici_adi} <Text style={s.ikinci}>({r.kullanici_adi})</Text></Text>
            </Pressable>
          );
        }) : <Text style={s.ikinci}>Henüz rehber hesabı yok (Diğer › Rehber hesapları).</Text>}
      </Kart>

      <Kart etiket="Oteller">
        <Text style={s.ikinci}>Otel adını yazınca daha önce kullanılan oteller çıkar; seçince adres, telefon ve konum dolar. Finans modülündeki otel listesiyle aynıdır.</Text>
        {oteller.map((o, i) => {
          const kk = otelKoordinat(o), gece = geceSayisi(o.giris, o.cikis);
          return (
            <View key={i} style={{ gap: 10, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: R.cizgi }}>
              <Ikili>
                <FAlan etiket="Şehir" value={o.sehir} onChangeText={(x) => otelD(i, { sehir: x })} autoCapitalize="words" />
                <FAlan etiket="Otel adı" value={o.ad} onChangeText={(x) => otelD(i, { ad: x })} placeholder="Yazın, listeden seçin" autoCapitalize="characters" />
              </Ikili>
              {oneriler(o).length ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {oneriler(o).map((h) => (
                    <Pressable key={h.sehir + '|' + h.ad} onPress={() => otelSec(i, h)} accessibilityRole="button"
                      style={{ borderWidth: 1, borderColor: R.gold, borderRadius: 16, paddingVertical: 6, paddingHorizontal: 10, backgroundColor: '#fffaf0' }}>
                      <Text style={{ color: R.navy, fontSize: 13 }}>🏨 {h.ad}{h.sehir ? <Text style={{ color: R.soluk }}> · {h.sehir}</Text> : null}</Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
              <FAlan etiket="Adres" value={o.adres} onChangeText={(x) => otelD(i, { adres: x })} />
              <FAlan etiket="Adres (yerel dilde – taksiye göstermek için)" value={o.adres_ar} onChangeText={(x) => otelD(i, { adres_ar: x })} />
              <FAlan etiket="Resepsiyon telefonu" value={o.tel} onChangeText={(x) => otelD(i, { tel: x })} keyboardType="phone-pad" placeholder="+966 ..." />
              <FAlan etiket="Konum linki ya da koordinat" value={o.konum} autoCapitalize="none" placeholder="https://maps.app.goo.gl/… ya da 21.4189, 39.8262"
                onChangeText={(x) => otelD(i, { konum: x, lat: undefined, lng: undefined })}
                ipucu={kk ? '📍 Uygulamadaki haritada işaretli' : o.konum ? 'Kaydedince konum haritaya işlenecek' : 'Konum girilirse misafir uygulamasında "Otelim nerede?" haritası çıkar'} />
              <Ikili>
                <FTarih etiket="Otele giriş" deger={o.giris} degis={(v) => otelD(i, { giris: v || undefined })} />
                <FTarih etiket="Otelden çıkış" deger={o.cikis} degis={(v) => otelD(i, { cikis: v || undefined })} />
              </Ikili>
              <View style={s.satir}><Text style={s.ikinci}>{gece ? gece + ' gece' : ''}</Text><KucukDugme yazi="Oteli kaldır" tehlike onPress={() => { setOteller(oteller.filter((_, j) => j !== i)); setOto({}); }} /></View>
            </View>
          );
        })}
        <KucukDugme yazi="➕ Otel ekle" onPress={() => setOteller([...oteller, bosOtel()])} />
      </Kart>

      <Kart etiket={`Gün gün program · ${program.filter((p) => p.baslik.trim()).length} satır`}>
        <Text style={s.ikinci}>Her satır bir etkinlik. Uygulamada tarihe ve saate göre sıralanır. Düzenlemek için satıra dokunun.</Text>
        {sirali.map(({ p, i }) => acikSatir === i ? (
          <View key={i} style={{ gap: 10, padding: 12, borderRadius: 12, backgroundColor: R.krem, borderWidth: 1, borderColor: R.gold }}>
            <Ikili>
              <FTarih etiket="Tarih" deger={p.tarih} degis={(v) => satirD(i, { tarih: v })} />
              <FSaat etiket="Saat" deger={p.saat} degis={(v) => satirD(i, { saat: v })} />
            </Ikili>
            <FAlan etiket="Etkinlik" value={p.baslik} onChangeText={(x) => satirD(i, { baslik: x })} placeholder="Ör. Mekke ziyaretleri" />
            <FAlan etiket="Buluşma yeri" value={p.yer} onChangeText={(x) => satirD(i, { yer: x })} placeholder="Ör. Otel lobisi" />
            <FAlan etiket="Konum linki (isteğe bağlı)" value={p.konum} onChangeText={(x) => satirD(i, { konum: x })} autoCapitalize="none" keyboardType="url" />
            <View style={s.satir}>
              <KucukDugme yazi="Tamam" renk={R.gold} onPress={() => setAcikSatir(null)} />
              <KucukDugme yazi="Satırı sil" tehlike onPress={() => { setProgram(program.filter((_, j) => j !== i)); setAcikSatir(null); }} />
            </View>
          </View>
        ) : (
          <Pressable key={i} onPress={() => setAcikSatir(i)} accessibilityRole="button" style={{ paddingVertical: 8, borderTopWidth: 1, borderTopColor: R.cizgi }}>
            <Text style={s.govde}><Text style={{ fontWeight: '700', color: R.navy }}>{p.tarih ? p.tarih.split('-').reverse().slice(0, 2).join('.') : '—'} {p.saat}</Text>  {p.baslik || <Text style={{ color: R.soluk }}>(boş satır)</Text>}</Text>
            {p.yer ? <Text style={s.ikinci}>📍 {p.yer}</Text> : null}
          </Pressable>
        ))}
        <KucukDugme yazi="➕ Satır ekle" onPress={() => { const son = program[program.length - 1]; setProgram([...program, bosSatir(son?.tarih || '')]); setAcikSatir(program.length); }} />
        <View style={{ marginTop: 8, gap: 8 }}>
          <FAlan etiket="📋 Transfer / program listesini yapıştır" cok value={yapistir} onChangeText={setYapistir}
            ipucu="Excel'deki transfer listesini (ör. BUS · MAKKAH · MAZARAT · 07.11.2026 · 08:00) kopyalayıp yapıştırın. Tarih ve saati olan her satır programa eklenir." />
          {yapistir.trim() ? <KucukDugme yazi="➕ Programa ekle" renk={R.gold} onPress={yapistirEkle} /> : null}
        </View>
      </Kart>

      <Dugme yazi="💾 Kaydet" onPress={kaydet} yukleniyor={bekle} />
      <Dugme yazi="İptal" ikincil onPress={geri} />
      {!yeni ? <View style={{ alignItems: 'center', marginTop: 8 }}><KucukDugme yazi="Grubu sil" tehlike onPress={sil} /></View> : null}
    </Ekran>
  );
}
