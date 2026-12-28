import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Linking, Share, Text, TextInput, View } from 'react-native';
import { Bos, Dugme, Ekran, Kart, s } from '../../../bilesen/ortak';
import { Anahtar, Cip, CipSirasi, Hata, IletisimSirasi, KucukDugme, Yukleniyor } from '../../../bilesen/yonetim';
import { KatilimciPanel } from '../../../bilesen/KatilimciPanel';
import { useOturum } from '../../../lib/oturum';
import { R } from '../../../lib/tema';
import {
  al, Anket, bildir, GrupDuyuru, GrupKayit, hataYazi, KAFILE_URL, onayla, paylasMetni, sb, trTarih, trZaman, TUR_TURLERI, useVeri,
} from '../../../lib/yonetim';

type Sekme = 'ozet' | 'duyuru' | 'kisi' | 'anket' | 'yarisma';

export default function GrupDetay() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const o = useOturum();
  const admin = o.rol === 'admin';
  const [sekme, setSekme] = useState<Sekme>('ozet');
  const { veri: g, setVeri: setG, hata, yenile } = useVeri<GrupKayit>(async () => {
    const { data, error } = await sb.from('kafileler').select('*').eq('id', id).single();
    if (error) throw new Error(error.message);
    return data as GrupKayit;
  }, [id]);
  const geri = () => (router.canGoBack() ? router.back() : router.replace('/yonetici/gruplar'));
  if (!g) return <Ekran baslik="Grup" geri={geri}>{hata ? <Hata yazi={hata} tekrar={yenile} /> : <Yukleniyor />}</Ekran>;

  const sekmeler: [Sekme, string][] = admin
    ? [['ozet', 'Özet'], ['duyuru', '📢 Duyurular'], ['kisi', '👥 Katılımcılar'], ['anket', '📝 Anket'], ...(g.yarisma_konusu ? [['yarisma', '🏆 Yarışma'] as [Sekme, string]] : [])]
    : [['ozet', 'Özet'], ['kisi', '👥 Katılımcılar']];

  return (
    <Ekran baslik={g.ad} alt={`${TUR_TURLERI[g.tur_turu] || 'Umre'} · ${trTarih(g.baslangic)} – ${trTarih(g.bitis, true)}`} geri={geri}
      sag={admin ? <KucukDugme yazi="✏️ Düzenle" onPress={() => router.push(`/yonetici/grup-duzenle?id=${g.id}`)} /> : undefined}>
      <CipSirasi>{sekmeler.map(([k, a]) => <Cip key={k} yazi={a} secili={sekme === k} onPress={() => setSekme(k)} />)}</CipSirasi>
      {sekme === 'ozet' ? <Ozet g={g} admin={admin} setG={setG} /> : null}
      {sekme === 'duyuru' ? <Duyurular g={g} /> : null}
      {sekme === 'kisi' ? <KatilimciPanel kafileId={g.id} /> : null}
      {sekme === 'anket' ? <AnketSonuc g={g} /> : null}
      {sekme === 'yarisma' ? <Yarisma g={g} /> : null}
    </Ekran>
  );
}

function Ozet({ g, admin, setG }: { g: GrupKayit; admin: boolean; setG: (g: GrupKayit) => void }) {
  const [bekle, setBekle] = useState(false);
  async function aktifDegis(v: boolean) {
    if (!v && !(await onayla('Grup pasif yapılsın mı?', 'Pasif gruplar misafir uygulamasında görünmez; misafirler giriş yapamaz.', 'Pasif yap'))) return;
    setBekle(true);
    const { error } = await sb.from('kafileler').update({ aktif: v }).eq('id', g.id);
    setBekle(false);
    if (error) bildir('Güncellenemedi: ' + hataYazi(error)); else setG({ ...g, aktif: v });
  }
  const prog = (g.program || []) as { tarih?: string; saat?: string; baslik?: string }[];
  return (
    <>
      <YardimIstekleri kafileId={g.id} />
      <Kart etiket="📣 Toplanma çağrısı">
        <Text style={s.ikinci}>Saat ve yer yazın; grubun telefonlarına bildirim gider, misafirin Bugün ekranında geri sayımla çıkar.</Text>
        <KucukDugme yazi="Toplanma çağrısı gönder" onPress={() => router.push({ pathname: '/yonetici/toplanma', params: { id: g.id, ad: g.ad } })} />
      </Kart>
      <Kart etiket="🗺️ Grup haritası">
        <Text style={s.ikinci}>Konumunu paylaşmayı açan misafirler (yolculuk günlerinde), açık yardım istekleri ve oteller haritada.</Text>
        <KucukDugme yazi="Haritayı aç" onPress={() => router.push({ pathname: '/yonetici/harita', params: { id: g.id, ad: g.ad } })} />
      </Kart>
      <Kart etiket="Misafir uygulaması">
        <Text style={s.govde}>Grup kodu: <Text style={{ fontWeight: '800', letterSpacing: 1.5 }}>{g.kod}</Text></Text>
        <Text style={s.ikinci}>{KAFILE_URL}#{g.kod}</Text>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <KucukDugme yazi="📲 Misafirlere linki gönder" renk="#25D366" onPress={() => Share.share({ message: paylasMetni(g) })} />
          <KucukDugme yazi="Uygulamayı aç" onPress={() => Linking.openURL(KAFILE_URL + '#' + g.kod)} />
        </View>
        {admin ? (
          <View style={[s.satir, { alignItems: 'center', marginTop: 6 }]}>
            <View style={{ flex: 1 }}><Text style={{ fontWeight: '700', color: R.navy }}>{g.aktif ? 'Aktif' : 'Pasif'}</Text><Text style={{ fontSize: 12.5, color: R.soluk }}>Pasif gruplar uygulamada görünmez</Text></View>
            {bekle ? <Yukleniyor style={{ padding: 0 }} /> : <Anahtar deger={g.aktif} degis={aktifDegis} etiket="Grup aktif" />}
          </View>
        ) : null}
      </Kart>
      {g.rehber_ad || g.rehber_tel ? (
        <Kart etiket="Rehber">
          <Text style={s.govde}>{g.rehber_ad}{g.rehber_tel ? ' · ' + g.rehber_tel : ''}</Text>
          <IletisimSirasi tel={g.rehber_tel} />
        </Kart>
      ) : null}
      {(g.oteller || []).filter((x) => x && x.ad).length ? (
        <Kart etiket="Oteller">
          {(g.oteller || []).filter((x) => x && x.ad).map((h, i) => <Text key={i} style={s.govde}><Text style={{ fontWeight: '700' }}>{h.sehir}</Text> · {h.ad} <Text style={s.ikinci}>({trTarih(h.giris)} – {trTarih(h.cikis)})</Text></Text>)}
        </Kart>
      ) : null}
      <Kart etiket={`Program · ${prog.length} satır`}>
        {prog.length ? prog.slice().sort((a, b) => ((a.tarih || '') + (a.saat || '')).localeCompare((b.tarih || '') + (b.saat || ''))).map((p, i) => (
          <Text key={i} style={s.ikinci}><Text style={{ fontWeight: '700', color: R.navy }}>{p.tarih ? trTarih(p.tarih) : ''} {p.saat || ''}</Text>  {p.baslik}</Text>
        )) : <Text style={s.ikinci}>Program girilmemiş.</Text>}
      </Kart>
    </>
  );
}

function bildirimYazi(d: GrupDuyuru) {
  if (d.bildirim === false) return 'bildirim gönderilmedi';
  const r = d.bildirim_sonuc;
  if (!r) return '🔔 bildirim gönderiliyor…';
  if (!r.toplam) return '🔔 bildirimi açan telefon yoktu';
  return `🔔 ${r.gonderilen} telefona gitti${r.hatali ? ` (${r.hatali} başarısız)` : ''}`;
}

function Duyurular({ g }: { g: GrupKayit }) {
  const [baslik, setBaslik] = useState('');
  const [metin, setMetin] = useState('');
  const [yazan, setYazan] = useState(g.rehber_ad || '');
  const [onemli, setOnemli] = useState(false);
  const [bildirim, setBildirim] = useState(true);
  const [bekle, setBekle] = useState(false);
  const { veri, setVeri, hata, yenile } = useVeri<{ l: GrupDuyuru[]; abone: number }>(async () => {
    const [l, a] = await Promise.all([
      al<GrupDuyuru[]>(sb.from('kafile_duyurular').select('*').eq('kafile_id', g.id).order('olusturma', { ascending: false })),
      al<{ id: number }[]>(sb.from('bildirim_abonelikleri').select('id').eq('kafile_id', g.id)),
    ]);
    return { l, abone: a.length };
  }, [g.id]);
  async function yayinla() {
    if (!metin.trim()) { bildir('Duyuru metni boş olamaz.'); return; }
    setBekle(true);
    // Bildirim, web panelindeki gibi veritabanı tarafından (kayıt eklenince) gönderilir
    const { error } = await sb.from('kafile_duyurular').insert({ kafile_id: g.id, metin: metin.trim(), baslik: baslik.trim() || null, yazan: yazan.trim() || null, onemli, bildirim });
    setBekle(false);
    if (error) { bildir('Yayınlanamadı: ' + hataYazi(error)); return; }
    setBaslik(''); setMetin(''); setOnemli(false);
    await yenile(); setTimeout(yenile, 6000);
  }
  async function sil(d: GrupDuyuru) {
    if (!(await onayla('Duyuru silinsin mi?', 'Misafir uygulamasından kaldırılır. Gönderilmiş bildirim geri alınamaz.'))) return;
    const { error } = await sb.from('kafile_duyurular').delete().eq('id', d.id);
    if (error) bildir('Silinemedi: ' + hataYazi(error)); else if (veri) setVeri({ ...veri, l: veri.l.filter((x) => x.id !== d.id) });
  }
  const alan = { borderWidth: 1.5, borderColor: R.cizgi, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, backgroundColor: R.beyaz, color: R.yazi } as const;
  return (
    <>
      <Kart etiket="Yeni duyuru">
        <TextInput style={alan} value={baslik} onChangeText={setBaslik} placeholder="Başlık (ör. Medine'ye hareket)" placeholderTextColor={R.soluk} />
        <TextInput style={[alan, { minHeight: 110, textAlignVertical: 'top' }]} value={metin} onChangeText={setMetin} multiline placeholder="Duyuru metni" placeholderTextColor={R.soluk} />
        <TextInput style={alan} value={yazan} onChangeText={setYazan} placeholder="Yazan (Rehber / Ofis)" placeholderTextColor={R.soluk} />
        <View style={[s.satir, { alignItems: 'center' }]}><Text style={s.govde}>📌 Önemli (en üstte)</Text><Anahtar deger={onemli} degis={setOnemli} etiket="Önemli" /></View>
        <View style={[s.satir, { alignItems: 'center' }]}>
          <Text style={[s.govde, { flex: 1 }]}>🔔 Telefonlara bildirim{veri ? ` (${veri.abone} telefon)` : ''}</Text>
          <Anahtar deger={bildirim} degis={setBildirim} etiket="Bildirim gönder" />
        </View>
        <Dugme yazi="📢 Yayınla" onPress={yayinla} yukleniyor={bekle} />
      </Kart>
      {hata ? <Hata yazi={hata} tekrar={yenile} /> : null}
      {!veri ? <Yukleniyor /> : !veri.l.length ? <Bos yazi="Henüz duyuru yok." /> : veri.l.map((d) => (
        <Kart key={d.id} style={d.onemli ? { borderColor: R.gold, borderWidth: 2 } : undefined}>
          <Text style={{ fontWeight: '800', fontSize: 16, color: R.navy }}>{d.onemli ? '📌 ' : ''}{d.baslik || 'Duyuru'}</Text>
          <Text style={s.govde}>{d.metin}</Text>
          <Text style={{ fontSize: 12.5, color: R.soluk }}>{d.yazan ? d.yazan + ' · ' : ''}{trZaman(d.olusturma)} · {bildirimYazi(d)}</Text>
          <View style={{ alignItems: 'flex-end' }}><KucukDugme yazi="Sil" tehlike onPress={() => sil(d)} /></View>
        </Kart>
      ))}
    </>
  );
}

function AnketSonuc({ g }: { g: GrupKayit }) {
  const { veri, hata, yenile } = useVeri<Anket[]>(() => al<Anket[]>(sb.from('kafile_anketler').select('*').eq('kafile_id', g.id).order('olusturma', { ascending: false })), [g.id]);
  if (hata) return <Hata yazi={hata} tekrar={yenile} />;
  if (!veri) return <Yukleniyor />;
  if (!veri.length) return <Bos yazi={`Henüz yanıt yok. Anket, misafir uygulamasında dönüş gününden itibaren çıkar (${trTarih(g.bitis)}).`} />;
  const ort = (k: 'rehber' | 'otel' | 'genel') => veri.reduce((t, a) => t + a[k], 0) / veri.length;
  const yildiz = (n: number) => '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n));
  const yorumlu = veri.filter((a) => (a.yorum || '').trim());
  return (
    <>
      <Kart etiket={`${veri.length} yanıt`}>
        {([['rehber', 'Rehber'], ['otel', 'Oteller'], ['genel', 'Genel memnuniyet']] as const).map(([k, a]) => {
          const o = ort(k);
          return (
            <View key={k} style={{ gap: 4, paddingVertical: 4 }}>
              <View style={s.satir}><Text style={s.govde}>{a}</Text><Text style={{ fontWeight: '800', color: R.navy }}><Text style={{ color: R.gold }}>{yildiz(o)}</Text>  {o.toFixed(1).replace('.', ',')}</Text></View>
              <View style={{ height: 8, backgroundColor: '#eef2f9', borderRadius: 4, overflow: 'hidden' }}><View style={{ width: `${(o / 5) * 100}%`, height: '100%', backgroundColor: R.gold }} /></View>
              <Text style={{ fontSize: 12, color: R.soluk }}>{[5, 4, 3, 2, 1].map((p) => p + '★: ' + veri.filter((x) => x[k] === p).length).join(' · ')}</Text>
            </View>
          );
        })}
      </Kart>
      <Kart etiket={`Yorumlar (${yorumlu.length})`}>
        {yorumlu.length ? yorumlu.map((a) => (
          <View key={a.id} style={{ paddingVertical: 8, borderTopWidth: 1, borderTopColor: R.cizgi, gap: 4 }}>
            <Text style={{ fontSize: 12.5, color: R.soluk }}>{trTarih(a.olusturma)} · Rehber {a.rehber}★ · Otel {a.otel}★ · Genel {a.genel}★</Text>
            <Text style={s.govde}>{a.yorum}</Text>
          </View>
        )) : <Text style={s.ikinci}>Yorum yazan olmadı.</Text>}
      </Kart>
      <Text style={{ fontSize: 12.5, color: R.soluk, textAlign: 'center' }}>Yanıtlar isimsizdir; rehberler bu sayfayı görmez.</Text>
    </>
  );
}

type Oyuncu = { kafile_id: string; oyuncu: string; ad: string; katilimci_id: number | null };
type Cevap = { kafile_id: string; oyuncu: string; dogru: boolean; zaman: string };
function Yarisma({ g }: { g: GrupKayit }) {
  const { veri, hata, yenile } = useVeri<{ oy: Oyuncu[]; ce: Cevap[] }>(async () => {
    const [oy, ce] = await Promise.all([
      al<Oyuncu[]>(sb.from('yarisma_oyuncular').select('*').eq('kafile_id', g.id)),
      al<Cevap[]>(sb.from('yarisma_cevaplar').select('kafile_id,oyuncu,dogru,zaman').eq('kafile_id', g.id)),
    ]);
    return { oy, ce };
  }, [g.id]);
  if (hata) return <Hata yazi={hata} tekrar={yenile} />;
  if (!veri) return <Yukleniyor />;
  // Web panelindeki skor kuralı: 10 puan / doğru; eşit puanda o puana önce ulaşan üstte; eşitler aynı sırada
  const t = veri.oy.map((o) => {
    const c = veri.ce.filter((x) => x.oyuncu === o.oyuncu), d = c.filter((x) => x.dogru);
    const son = d.reduce<string | null>((m, x) => (!m || x.zaman > m ? x.zaman : m), null);
    return { ad: o.ad, kayitli: o.katilimci_id != null, cevap: c.length, dogru: d.length, puan: 10 * d.length, son, sira: 0 };
  }).filter((r) => r.cevap > 0).sort((a, b) => b.puan - a.puan || String(a.son || '9').localeCompare(String(b.son || '9')));
  let sira = 0, onceki: number | null = null;
  t.forEach((r, i) => { if (r.puan !== onceki) { sira = i + 1; onceki = r.puan; } r.sira = sira; });
  if (!t.length) return <Bos yazi="Henüz cevap veren yok. Sorular yolculuğun ilk günü açılır." />;
  const madalya = (r: (typeof t)[0]) => (r.puan > 0 && ['🥇', '🥈', '🥉'][r.sira - 1]) || `${r.sira}.`;
  return (
    <>
      <Kart etiket={`Grup sıralaması · ${t.length} yarışmacı`}>
        {t.map((r, i) => (
          <View key={i} style={[s.satir, { paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderTopColor: R.cizgi, alignItems: 'center' }]}>
            <Text style={{ width: 34, fontSize: r.sira <= 3 && r.puan > 0 ? 20 : 15, fontWeight: '700' }}>{madalya(r)}</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '700', color: R.navy, fontSize: 15 }}>{r.ad} <Text style={{ fontSize: 11.5, color: r.kayitli ? R.yesil : R.soluk }}>{r.kayitli ? 'kayıtlı' : 'takma ad'}</Text></Text>
              <Text style={{ fontSize: 12, color: R.soluk }}>{r.dogru}/{r.cevap} doğru{r.son ? ' · son: ' + trZaman(r.son) : ''}</Text>
            </View>
            <Text style={{ fontWeight: '800', fontSize: 18, color: R.navy }}>{r.puan}</Text>
          </View>
        ))}
      </Kart>
      <Text style={{ fontSize: 12.5, color: R.soluk, textAlign: 'center' }}>“Kayıtlı” misafirler kullanıcı adıyla girenlerdir; “takma ad” olanlar kendi yazdığı adla oynar.</Text>
    </>
  );
}

// Misafirin "Kayboldum" düğmesiyle gönderdiği konumlar (son 3 gün, çözülmemişler üstte)
type Yardim = { id: number; ad: string | null; lat: number; lng: number; dogruluk: number | null; zaman: string; cozuldu: boolean };
function YardimIstekleri({ kafileId }: { kafileId: string }) {
  const { veri, setVeri } = useVeri<Yardim[]>(() => al<Yardim[]>(sb.from('yardim_istekleri').select('id, ad, lat, lng, dogruluk, zaman, cozuldu')
    .eq('kafile_id', kafileId).gte('zaman', new Date(Date.now() - 3 * 864e5).toISOString()).order('cozuldu').order('zaman', { ascending: false }).limit(20)), [kafileId]);
  if (!veri || !veri.length) return null;
  async function coz(y: Yardim) {
    const { error } = await sb.from('yardim_istekleri').update({ cozuldu: true }).eq('id', y.id);
    if (error) bildir('Güncellenemedi: ' + hataYazi(error)); else setVeri(veri!.map((x) => (x.id === y.id ? { ...x, cozuldu: true } : x)));
  }
  const acik = veri.filter((y) => !y.cozuldu).length;
  return (
    <Kart etiket={`🆘 Yardım istekleri${acik ? ' · ' + acik + ' açık' : ''}`} style={acik ? { borderColor: R.kirmizi, borderWidth: 2 } : undefined}>
      {veri.map((y) => (
        <View key={y.id} style={{ paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: R.cizgi, gap: 4, opacity: y.cozuldu ? 0.5 : 1 }}>
          <Text style={[s.govde, { fontWeight: '700' }]}>{y.ad || 'Misafir'} · {trZaman(y.zaman)}{y.cozuldu ? ' · çözüldü' : ''}</Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <KucukDugme yazi="📍 Haritada aç" onPress={() => Linking.openURL(`https://maps.google.com/?q=${y.lat},${y.lng}`)} />
            {!y.cozuldu ? <KucukDugme yazi="✓ Bulundu" onPress={() => coz(y)} /> : null}
          </View>
          {y.dogruluk ? <Text style={s.ikinci}>Konum doğruluğu ±{Math.round(y.dogruluk)} m</Text> : null}
        </View>
      ))}
    </Kart>
  );
}
