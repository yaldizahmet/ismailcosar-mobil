import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Linking, Share, Text, TextInput, View } from 'react-native';
import { Bos, Dugme, Ekran, Kart, s } from '../../../bilesen/ortak';
import { Anahtar, Arama, Cip, CipSirasi, Hata, IletisimSirasi, KucukDugme, Rozet, Yukleniyor } from '../../../bilesen/yonetim';
import { useOturum } from '../../../lib/oturum';
import { R } from '../../../lib/tema';
import {
  al, Anket, bildir, GrupDuyuru, GrupKayit, hataYazi, Katilimci, KAFILE_URL, Musteri, odaYazi, onayla, onceYazi, paylasMetni, sb, trTarih, trZaman, TUR_TURLERI, useVeri,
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
    <Ekran baslik={g.ad} alt={`${TUR_TURLERI[g.tur_turu] || 'Umre'} · ${trTarih(g.baslangic)} – ${trTarih(g.bitis, true)}`} geri={geri}>
      <CipSirasi>{sekmeler.map(([k, a]) => <Cip key={k} yazi={a} secili={sekme === k} onPress={() => setSekme(k)} />)}</CipSirasi>
      {sekme === 'ozet' ? <Ozet g={g} admin={admin} setG={setG} /> : null}
      {sekme === 'duyuru' ? <Duyurular g={g} /> : null}
      {sekme === 'kisi' ? <Katilimcilar g={g} /> : null}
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
        {admin ? <Text style={{ fontSize: 12.5, color: R.soluk }}>Program, otel ve rehber düzenleme web panelinde.</Text> : null}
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

type KisiV = { l: Katilimci[]; m: Record<string, Musteri> };
function Katilimcilar({ g }: { g: GrupKayit }) {
  const [ara, setAra] = useState('');
  const [filtre, setFiltre] = useState<'hepsi' | 'girmedi' | 'girdi'>('hepsi');
  const { veri, hata, yukleniyor, yenile } = useVeri<KisiV>(async () => {
    const l = await al<Katilimci[]>(sb.from('kafile_katilimcilar').select('id,kafile_id,musteri_id,odalar,veli_id,kullanici_adi,son_giris').eq('kafile_id', g.id).order('id'));
    const ids = Array.from(new Set(l.map((k) => k.musteri_id).filter(Boolean))) as string[];
    const ml = ids.length ? await al<Musteri[]>(sb.from('musteriler').select('id,ad,telefon,dogum_tarihi,ileti_izni').in('id', ids)) : [];
    const m: Record<string, Musteri> = {}; ml.forEach((x) => { m[x.id] = x; });
    return { l, m };
  }, [g.id]);
  if (hata) return <Hata yazi={hata} tekrar={yenile} />;
  if (!veri) return <Yukleniyor />;
  const ad = (k: Katilimci) => (k.musteri_id && veri.m[k.musteri_id]?.ad) || '(adsız)';
  const yetiskin = veri.l.filter((k) => k.veli_id == null), giren = yetiskin.filter((k) => k.son_giris).length;
  const n = ara.trim().toLocaleLowerCase('tr');
  const cocuklari = (k: Katilimci) => veri.l.filter((c) => c.veli_id === k.id);
  const liste = yetiskin
    .filter((k) => filtre === 'hepsi' || (filtre === 'girdi' ? !!k.son_giris : !k.son_giris))
    .filter((k) => !n || [ad(k), k.kullanici_adi, veri.m[k.musteri_id || '']?.telefon, ...Object.values(k.odalar || {}).map((x) => odaYazi(x))].some((x) => (x || '').toLocaleLowerCase('tr').includes(n)))
    .sort((a, b) => ad(a).localeCompare(ad(b), 'tr'));
  return (
    <>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1, backgroundColor: R.navy, borderRadius: 14, padding: 12 }}><Text style={{ color: R.goldp, fontSize: 12 }}>Toplam</Text><Text style={{ color: R.beyaz, fontSize: 24, fontWeight: '800' }}>{veri.l.length}</Text></View>
        <View style={{ flex: 1, backgroundColor: R.navy, borderRadius: 14, padding: 12 }}><Text style={{ color: R.goldp, fontSize: 12 }}>Uygulamaya giren</Text><Text style={{ color: R.beyaz, fontSize: 24, fontWeight: '800' }}>{giren}/{yetiskin.length}</Text></View>
      </View>
      <CipSirasi>
        <Cip yazi="Tümü" secili={filtre === 'hepsi'} onPress={() => setFiltre('hepsi')} />
        <Cip yazi="Giriş yapmadı" secili={filtre === 'girmedi'} onPress={() => setFiltre('girmedi')} />
        <Cip yazi="Giriş yaptı" secili={filtre === 'girdi'} onPress={() => setFiltre('girdi')} />
      </CipSirasi>
      <Arama deger={ara} degis={setAra} ipucu="İsim, oda no, telefon ara…" />
      {yukleniyor && !veri.l.length ? <Yukleniyor /> : null}
      {!liste.length ? <Bos yazi={veri.l.length ? 'Aramaya uyan kişi yok.' : 'Bu gruba henüz katılımcı eklenmemiş.'} /> : liste.map((k) => {
        const m = veri.m[k.musteri_id || ''];
        const cl = cocuklari(k);
        return (
          <Kart key={k.id}>
            <View style={s.satir}>
              <Text style={{ fontWeight: '800', fontSize: 16, color: R.navy, flex: 1 }}>{ad(k)}</Text>
              <Rozet yazi={k.son_giris ? '✓ ' + onceYazi(k.son_giris) : 'girmedi'} renk={k.son_giris ? R.yesil : R.soluk} />
            </View>
            {Object.entries(k.odalar || {}).filter(([, v]) => odaYazi(v)).map(([o, v]) => <Text key={o} style={s.ikinci}>🛏 {o}: <Text style={{ fontWeight: '700' }}>{odaYazi(v)}</Text></Text>)}
            {k.kullanici_adi ? <Text style={{ fontSize: 12.5, color: R.soluk }}>Kullanıcı adı: {k.kullanici_adi}</Text> : null}
            {cl.length ? <Text style={s.ikinci}>👶 {cl.map(ad).join(', ')}</Text> : null}
            <IletisimSirasi tel={m?.telefon} />
          </Kart>
        );
      })}
      <Text style={{ fontSize: 12.5, color: R.soluk, textAlign: 'center' }}>Kişi ekleme, Excel'den aktarma ve oda dağıtımı web panelinde.</Text>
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
