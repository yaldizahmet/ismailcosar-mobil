import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Image, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { FAlan, FSaat, FSecim, FTarih, Ikili } from '../../bilesen/form';
import { Dugme, Ekran, Kart, s } from '../../bilesen/ortak';
import { Anahtar, Hata, KucukDugme, Yukleniyor } from '../../bilesen/yonetim';
import { BILET_TURLERI, katilimciVerisi, KatVeri, kisaTarih } from '../../lib/katilimci';
import { qrlarOku, resimSec } from '../../lib/medya';
import { R } from '../../lib/tema';
import { bildir, hataYazi, onayla, sb, useVeri } from '../../lib/yonetim';

type Yeni = { dosya: string; resim: string | null; qr: string; qrlar: string[]; katId: string; herkes: boolean; qrOrtak?: boolean };

// Bilet / vize / giriş belgesi ekleme (web: biletPanelHtml + biletleriKaydet). QR, telefonun kendi okuyucusuyla resimden ya da kameradan okunur.
export default function BiletEkle() {
  const { kafile } = useLocalSearchParams<{ kafile: string }>();
  const { veri: v, hata } = useVeri<KatVeri>(() => katilimciVerisi(kafile), [kafile]);
  const [tur, setTur] = useState('tren');
  const [baslik, setBaslik] = useState('');
  const [tarih, setTarih] = useState('');
  const [saat, setSaat] = useState('');
  const [etkinlik, setEtkinlik] = useState('');
  const [yb, setYb] = useState<Yeni[]>([]);
  const [okunuyor, setOkunuyor] = useState(false);
  const [kisiSec, setKisiSec] = useState<number | null>(null);
  const [kamera, setKamera] = useState<number | null>(null);
  const [izin, izinIste] = useCameraPermissions();
  const [bekle, setBekle] = useState(false);
  const geri = () => router.back();
  if (!v) return <Ekran baslik="Bilet ekle" geri={geri}>{hata ? <Hata yazi={hata} /> : <Yukleniyor />}</Ekran>;
  const etkinlikler = (v.k.program || []).filter((p) => p && p.baslik && p.tarih).slice().sort((a, b) => String(a.tarih).localeCompare(String(b.tarih)) || String(a.saat || '').localeCompare(String(b.saat || '')));
  const ad = (id: string) => v.liste.find((x) => String(x.kat.id) === id)?.m.ad;

  async function resimEkle(kameradan: boolean) {
    try {
      const l = await resimSec(1100, !kameradan, kameradan);
      if (!l.length) return;
      setOkunuyor(true);
      const yeni: Yeni[] = [];
      for (const r of l) { const q = await qrlarOku(r.uri); yeni.push({ dosya: r.ad, resim: r.dataUrl, qr: q[0] || '', qrlar: q, katId: '', herkes: false }); }
      // Birden çok belgede aynı çıkan QR kişiye özel değildir (vizelerdeki genel bağlantı) → kullanılmaz
      const tum = [...yb, ...yeni], say: Record<string, number> = {};
      tum.forEach((b) => b.qrlar.forEach((q) => { say[q] = (say[q] || 0) + 1; }));
      tum.forEach((b) => { if (!b.qrlar.length) return; const oz = b.qrlar.find((q) => say[q] === 1); if (oz) { b.qr = oz; b.qrOrtak = false; } else if (tur === 'vize') { b.qr = ''; b.qrOrtak = true; } });
      setYb(tum);
    } catch (e) { bildir(hataYazi(e)); }
    setOkunuyor(false);
  }
  const d = (i: number, a: Partial<Yeni>) => setYb(yb.map((b, j) => (j === i ? { ...b, ...a } : b)));

  async function kaydet() {
    if (!v) return;
    if (!yb.length) return;
    if (yb.some((b) => !b.katId && !b.herkes)) { bildir('Her biletin kime ait olduğunu seçin.'); return; }
    const hedefler = (b: Yeni) => (b.herkes ? v.liste.map((x) => x.kat.id) : [+b.katId]);
    const herkesSay = yb.filter((b) => b.herkes).length;
    if (herkesSay && !(await onayla('Herkese eklensin mi?', `${herkesSay > 1 ? herkesSay + ' belgenin her biri' : 'Bu belge'} gruptaki ${v.liste.length} kişinin hepsine ayrı ayrı eklenecek.`, 'Devam'))) return;
    const bas = tur === 'vize' && !baslik ? 'Vize' : baslik.trim();
    if (!bas && !tarih) { bildir('Başlık ya da tarih yazın (ör. Haremeyn treni · 17 Aralık).'); return; }
    const kb = v.k.baslangic, kbi = v.k.bitis || v.k.baslangic;
    if (tur !== 'vize' && tarih && kb && (tarih < kb || tarih > kbi) && !(await onayla('Tarih uyarısı', `Bilet tarihi (${kisaTarih(tarih)} ${tarih.slice(0, 4)}) grubun tarihleri dışında (${kisaTarih(kb)} – ${kisaTarih(kbi)} ${kbi.slice(0, 4)}). Yıl ya da gün yanlış olabilir. Yine de kaydedilsin mi?`, 'Kaydet'))) return;
    const eskiVize = tur === 'vize' ? v.biletler.filter((b) => b.tur === 'vize' && yb.some((y) => hedefler(y).includes(b.katilimci_id))) : [];
    if (eskiVize.length && !(await onayla('Vize değişecek', `${new Set(eskiVize.map((b) => b.katilimci_id)).size} kişinin daha önce yüklenmiş vizesi yenisiyle değiştirilecek.`, 'Devam'))) return;
    const et = etkinlik !== '' ? etkinlikler[+etkinlik] : null;
    const satirlar = yb.flatMap((b) => hedefler(b).map((kid) => ({ katilimci_id: kid, tur, baslik: bas, tarih: tarih || null, saat: saat || null, qr: b.qr || null, resim: b.resim, etkinlik: et ? { tarih: et.tarih, saat: et.saat || '', baslik: et.baslik } : null })));
    setBekle(true);
    const { error } = await sb.from('kafile_biletler').insert(satirlar);
    if (error) { setBekle(false); bildir(hataYazi(error)); return; }
    if (eskiVize.length) { const r = await sb.from('kafile_biletler').delete().in('id', eskiVize.map((b) => b.id)); if (r.error) bildir('Eski vizeler silinemedi: ' + r.error.message); }
    setBekle(false); bildir(`${satirlar.length} bilet kaydedildi.`); geri();
  }

  async function kameraAc(i: number) {
    if (!izin?.granted) { const r = await izinIste(); if (!r.granted) { bildir('Kamera izni verilmedi.'); return; } }
    setKamera(i);
  }

  return (
    <Ekran baslik="Bilet / vize ekle" alt={v.k.ad} geri={geri}>
      <Kart>
        <FSecim etiket="Tür" deger={tur} degis={setTur} secenekler={Object.entries(BILET_TURLERI) as [string, string][]} />
        <FAlan etiket="Başlık" value={baslik} onChangeText={setBaslik} placeholder="Haremeyn treni · Mekke → Medine" />
        <Ikili>
          <FTarih etiket="Tarih" deger={tarih} degis={setTarih} />
          <FSaat etiket="Saat" deger={saat} degis={setSaat} />
        </Ikili>
        {etkinlikler.length ? (
          <View style={{ gap: 6 }}>
            <Text style={{ fontSize: 14, fontWeight: '600', color: R.yazi }}>Programdaki etkinlik (isteğe bağlı)</Text>
            <Text style={{ fontSize: 12, color: R.soluk }}>Seçilirse misafirde o satırda “Biletimi göster” çıkar (Ravza randevusu gibi). Tren/uçak kendiliğinden eşleşir.</Text>
            <ScrollView horizontal contentContainerStyle={{ gap: 6 }}>
              <KucukDugme yazi="— Seçilmedi" renk={etkinlik === '' ? R.navy : undefined} onPress={() => setEtkinlik('')} />
              {etkinlikler.map((p, i) => <KucukDugme key={i} yazi={`${kisaTarih(p.tarih)} ${p.saat || ''} · ${p.baslik}`} renk={etkinlik === String(i) ? R.navy : undefined} onPress={() => { setEtkinlik(String(i)); setBaslik(p.baslik || ''); setTarih(p.tarih || ''); setSaat(p.saat || ''); }} />)}
            </ScrollView>
          </View>
        ) : null}
      </Kart>
      <Kart etiket="Belgeler">
        <Text style={s.ikinci}>Bilet ekran görüntülerini ya da fotoğrafını seçin (birden çok seçebilirsiniz). QR kod otomatik okunur; okunamazsa “QR okut” ile kamerayı tutun. Kişiyi seçip kaydedin. PDF ve isimden kişi tanıma web panelinde.</Text>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <KucukDugme yazi="🖼️ Galeriden seç" renk={R.navy} onPress={() => resimEkle(false)} yukleniyor={okunuyor} />
          <KucukDugme yazi="📷 Fotoğraf çek" onPress={() => resimEkle(true)} />
          <KucukDugme yazi="🔳 Yalnız QR okut" onPress={() => { setYb([...yb, { dosya: 'QR', resim: null, qr: '', qrlar: [], katId: '', herkes: false }]); kameraAc(yb.length); }} />
        </View>
        {yb.map((b, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: 10, borderWidth: 1, borderColor: R.cizgi, borderRadius: 12, padding: 10, backgroundColor: R.beyaz }}>
            {b.resim ? <Image source={{ uri: b.resim }} style={{ width: 60, height: 82, borderRadius: 6, borderWidth: 1, borderColor: R.cizgi }} /> : <View style={{ width: 60, height: 82, borderRadius: 6, backgroundColor: R.krem, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 26 }}>🔳</Text></View>}
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={{ fontSize: 12.5, color: b.qr ? R.yesil : R.soluk, fontWeight: '600' }}>{b.qr ? '✓ QR kod okundu' : b.qrOrtak ? 'ℹ️ QR herkeste aynı; misafire resim gösterilecek' : 'QR okunamadı — misafire resim gösterilecek'}</Text>
              <Pressable onPress={() => !b.herkes && setKisiSec(kisiSec === i ? null : i)} style={{ borderWidth: 1.5, borderColor: b.katId || b.herkes ? R.gold : R.kirmizi, borderRadius: 10, padding: 8, opacity: b.herkes ? 0.5 : 1 }}>
                <Text style={{ color: R.navy, fontWeight: '700' }}>{b.herkes ? `👥 Herkes (${v.liste.length})` : ad(b.katId) || '— Kişi seçin —'}</Text>
              </Pressable>
              {kisiSec === i ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {v.liste.map((x) => <KucukDugme key={x.kat.id} yazi={x.m.ad} renk={b.katId === String(x.kat.id) ? R.gold : undefined} onPress={() => { d(i, { katId: String(x.kat.id) }); setKisiSec(null); }} />)}
                </View>
              ) : null}
              <View style={[s.satir, { alignItems: 'center' }]}><Text style={{ fontSize: 12.5, color: R.yazi2, flex: 1 }}>Gruptaki herkese ekle</Text><Anahtar deger={b.herkes} degis={(x) => d(i, { herkes: x })} etiket="Herkese ekle" /></View>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {Platform.OS !== 'web' ? <KucukDugme yazi="🔳 QR okut" onPress={() => kameraAc(i)} /> : null}
                <KucukDugme yazi="Kaldır" tehlike onPress={() => setYb(yb.filter((_, j) => j !== i))} />
              </View>
            </View>
          </View>
        ))}
      </Kart>
      {yb.length ? <Dugme yazi={`💾 ${yb.length} bileti kaydet`} onPress={kaydet} yukleniyor={bekle} /> : null}
      <Modal visible={kamera != null} animationType="slide" onRequestClose={() => setKamera(null)}>
        <View style={{ flex: 1, backgroundColor: '#000' }}>
          {kamera != null ? (
            <CameraView style={{ flex: 1 }} facing="back" barcodeScannerSettings={{ barcodeTypes: ['qr', 'pdf417', 'aztec', 'datamatrix'] }}
              onBarcodeScanned={(r) => { if (kamera == null || !r.data) return; d(kamera, { qr: r.data, qrlar: [r.data] }); setKamera(null); }} />
          ) : null}
          <View style={{ position: 'absolute', bottom: 40, left: 0, right: 0, alignItems: 'center', gap: 12 }}>
            <Text style={{ color: '#fff', fontSize: 16 }}>QR kodu çerçeveye getirin</Text>
            <KucukDugme yazi="Vazgeç" onPress={() => setKamera(null)} />
          </View>
        </View>
      </Modal>
    </Ekran>
  );
}
