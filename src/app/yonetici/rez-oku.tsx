import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useBelgeIsci } from '../../bilesen/BelgeIsci';
import { Dugme, Ekran, Kart, s } from '../../bilesen/ortak';
import { Anahtar, Hata, KucukDugme, Yukleniyor } from '../../bilesen/yonetim';
import { katilimciVerisi, KatVeri, kisaTarih, Rez, rezCoz, rezEslestir } from '../../lib/katilimci';
import { R } from '../../lib/tema';
import { bildir, hataYazi, onayla, sb, useVeri } from '../../lib/yonetim';

// ✈️ Uçak rezervasyonu (grup PNR'ı) PDF'inden uçuşları ve bilet numaralarını okuma (web: rezPdfOku / rezKaydet).
// PDF'in kendisi kaydedilmez (içinde herkesin kimlik bilgileri olabilir); her misafire yalnızca kendi uçuşları yazılır.
export default function RezOku() {
  const { kafile } = useLocalSearchParams<{ kafile: string }>();
  const { veri: v, hata } = useVeri<KatVeri>(() => katilimciVerisi(kafile), [kafile]);
  const isci = useBelgeIsci();
  const [r, setR] = useState<Rez | null>(null);
  const [okunuyor, setOkunuyor] = useState(false);
  const [sec, setSec] = useState<number | null>(null);
  const [bekle, setBekle] = useState(false);
  const geri = () => router.back();
  if (!v) return <Ekran baslik="Rezervasyon PDF'i" geri={geri}>{hata ? <Hata yazi={hata} /> : <Yukleniyor />}</Ekran>;
  const ad = (id: number | null) => v.liste.find((x) => x.kat.id === id)?.m.ad;

  async function oku() {
    try {
      const d = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true });
      if (d.canceled || !v) return;
      setOkunuyor(true);
      const b64 = await new File(d.assets[0].uri).base64();
      const satirlar = await isci.calistir<string[]>('pdfSatirlari', { b64 });
      const x = rezEslestir(v.liste, rezCoz(satirlar));
      if (!x.yolcular.length) { bildir("PDF'te bilet numarası bulunamadı. Bu PDF taranmış bir resim olabilir; biletleri resim/PDF olarak “Bilet / vize ekle”den yükleyin."); setR(null); }
      else setR({ ...x, eskiSil: true });
      try { new File(d.assets[0].uri).delete(); } catch {} // geçici kopya telefonda kalmasın
    } catch (e) { bildir(hataYazi(e)); }
    setOkunuyor(false);
  }
  async function kaydet() {
    if (!r || !v) return;
    const ys = r.yolcular.filter((y) => y.katId);
    if (!ys.length) { bildir('Eşleşen kişi yok.'); return; }
    const satirlar: Record<string, unknown>[] = [];
    ys.forEach((y) => y.kuponlar.forEach((k) => {
      const f = r.ucuslar.find((u) => u.nk === k.nk && u.vk === k.vk);
      satirlar.push({ katilimci_id: y.katId, tur: 'ucak', baslik: [f?.no, `${f?.nereden || k.nk} → ${f?.nereye || k.vk}`, r.pnr ? 'PNR ' + r.pnr : '', 'Bilet ' + y.bilet].filter(Boolean).join(' · '), tarih: f?.tarih || k.tarih, saat: f?.saat || null, qr: null, resim: null, etkinlik: null });
    }));
    const eski = r.eskiSil !== false ? v.biletler.filter((b) => b.tur === 'ucak' && ys.some((y) => y.katId === b.katilimci_id)) : [];
    if (!(await onayla('Kaydedilsin mi?', `${ys.length} kişiye ${satirlar.length} uçuş eklenecek${eski.length ? `, eski ${eski.length} uçak bileti kaldırılacak` : ''}.`, 'Kaydet'))) return;
    setBekle(true);
    const { error } = await sb.from('kafile_biletler').insert(satirlar);
    if (error) { setBekle(false); bildir(hataYazi(error)); return; }
    if (eski.length) { const e2 = await sb.from('kafile_biletler').delete().in('id', eski.map((b) => b.id)); if (e2.error) bildir('Eski biletler silinemedi: ' + e2.error.message); }
    setBekle(false); bildir(`${ys.length} kişinin uçuşları kaydedildi.`); geri();
  }
  const eksik = r ? v.liste.filter((x) => !r.yolcular.some((y) => y.katId === x.kat.id)) : [];
  return (
    <Ekran baslik="Rezervasyon PDF'i" alt={v.k.ad} geri={geri}>
      {isci.eleman}
      <Text style={s.ikinci}>Havayolu sisteminden alınan grup rezervasyonu PDF'ini seçin. PNR, uçuşlar ve her yolcunun bilet numarası okunur; isimler gruptaki kişilerle eşleştirilir. PDF'in kendisi kaydedilmez; her misafir yalnızca kendi uçuşlarını ve bilet numarasını görür.</Text>
      <Dugme yazi={okunuyor ? 'PDF okunuyor…' : "📄 Rezervasyon PDF'ini seç"} onPress={oku} yukleniyor={okunuyor} />
      {r ? (
        <>
          <Kart etiket="Rezervasyon">
            <Text style={s.govde}><Text style={{ fontWeight: '700' }}>PNR:</Text> {r.pnr || '—'}</Text>
            {r.ucuslar.map((f, i) => <Text key={i} style={s.ikinci}>✈️ {f.no} {f.nk}→{f.vk} · {kisaTarih(f.tarih)} {f.saat}</Text>)}
          </Kart>
          <Kart etiket={`Yolcular (${r.yolcular.length})`}>
            {r.yolcular.map((y, i) => (
              <View key={i} style={{ paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderTopColor: R.cizgi, gap: 4 }}>
                <Text style={{ fontSize: 13, color: R.soluk }}>PDF'te: {y.ad.join(' ')} · Bilet {y.bilet} · {y.kuponlar.length} kupon</Text>
                <Pressable onPress={() => setSec(sec === i ? null : i)} style={{ borderWidth: 1.5, borderColor: y.katId ? R.yesil : R.kirmizi, borderRadius: 10, padding: 8 }}>
                  <Text style={{ fontWeight: '700', color: y.katId ? R.yesil : R.kirmizi }}>{y.katId ? '✅ ' + ad(y.katId) : '— Eşleşmedi (atlanacak) · seçmek için dokunun'}</Text>
                </Pressable>
                {sec === i ? (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    <KucukDugme yazi="— Atla" onPress={() => { setR({ ...r, yolcular: r.yolcular.map((z, j) => (j === i ? { ...z, katId: null } : z)) }); setSec(null); }} />
                    {v.liste.map((x) => <KucukDugme key={x.kat.id} yazi={x.m.ad} renk={y.katId === x.kat.id ? R.gold : undefined} onPress={() => { setR({ ...r, yolcular: r.yolcular.map((z, j) => (j === i ? { ...z, katId: x.kat.id } : z)) }); setSec(null); }} />)}
                  </View>
                ) : null}
              </View>
            ))}
            {eksik.length ? <Text style={{ color: '#b54708', fontSize: 13 }}>PDF'te bulunamayan kişiler: {eksik.map((x) => x.m.ad).join(', ')}</Text> : null}
          </Kart>
          <Kart>
            <View style={[s.satir, { alignItems: 'center' }]}><Text style={[s.govde, { flex: 1 }]}>Bu kişilerin daha önce eklenmiş uçak biletlerini kaldır (yenisiyle değiştir)</Text><Anahtar deger={r.eskiSil !== false} degis={(x) => setR({ ...r, eskiSil: x })} etiket="Eski biletleri kaldır" /></View>
          </Kart>
          <Dugme yazi={`💾 ${r.yolcular.filter((y) => y.katId).length} kişinin uçuşlarını kaydet`} onPress={kaydet} yukleniyor={bekle} />
          <Dugme yazi="Vazgeç" ikincil onPress={() => setR(null)} />
        </>
      ) : null}
    </Ekran>
  );
}
