import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { FAlan, FSecim, FTarih } from '../../bilesen/form';
import { FotoAlan } from '../../bilesen/FotoAlan';
import { Dugme, Ekran, Kart, s } from '../../bilesen/ortak';
import { Anahtar, Hata, KucukDugme, Yukleniyor } from '../../bilesen/yonetim';
import { R } from '../../lib/tema';
import { adMaskele, bildir, hataYazi, sb, YORUM_KATEGORI } from '../../lib/yonetim';

type Y = { ad: string; tur: string; tur_id: string | null; kategori: string; tarih: string; metin: string; gorsel: string | null; izin: boolean; yayinda: boolean };
type TurK = { id: string; baslik: string; kategori: string; tarih: string | null; aktif: boolean };
const KAT: Record<string, string> = { umre: 'umre', hac: 'hac', diger: 'kultur' };

// Yeni yorum / yorum düzenle (web: yorumFormu + yorumKaydet)
export default function YorumDuzenle() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [y, setY] = useState<Y | null>(null);
  const [turlar, setTurlar] = useState<TurK[]>([]);
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  useEffect(() => {
    (async () => {
      const { data: tl } = await sb.from('turlar').select('id,baslik,kategori,tarih,aktif').order('tarih', { ascending: false });
      setTurlar((tl || []) as TurK[]);
      if (!id) { setY({ ad: '', tur: '', tur_id: null, kategori: 'umre', tarih: '', metin: '', gorsel: null, izin: false, yayinda: true }); return; }
      const { data, error } = await sb.from('yorumlar').select('*').eq('id', id).single();
      if (error || !data) { setHata('Yorum okunamadı'); return; }
      setY({ ad: data.ad || '', tur: data.tur || '', tur_id: data.tur_id || null, kategori: data.kategori || 'umre', tarih: data.tarih || '', metin: data.metin || '', gorsel: data.gorsel || null, izin: !!data.izin, yayinda: data.yayinda !== false });
    })().catch((e) => setHata(hataYazi(e)));
  }, [id]);
  const geri = () => router.back();
  if (!y) return <Ekran baslik={id ? 'Yorumu düzenle' : 'Yeni yorum'} geri={geri}>{hata ? <Hata yazi={hata} /> : <Yukleniyor />}</Ekran>;
  const d = (a: Partial<Y>) => setY({ ...y, ...a });

  async function kaydet() {
    if (!y) return;
    const k = { ad: y.ad.trim(), tur: y.tur.trim() || null, tur_id: y.tur_id, kategori: y.kategori, tarih: y.tarih || null, metin: y.metin.trim(), gorsel: y.gorsel, izin: y.izin, yayinda: y.yayinda };
    if (!k.ad) { bildir('İsim gerekli.'); return; }
    if (!k.metin) { bildir('Mesaj boş olamaz.'); return; }
    if (!k.izin) { bildir('Yolcunun izni alınmadan yorum eklenemez.'); return; }
    setBekle(true);
    const { error } = id ? await sb.from('yorumlar').update(k).eq('id', id) : await sb.from('yorumlar').insert(k);
    setBekle(false);
    if (error) bildir(hataYazi(error)); else geri();
  }
  const secili = turlar.find((t) => t.id === y.tur_id);
  return (
    <Ekran baslik={id ? 'Yorumu düzenle' : 'Yeni yorum'} geri={geri}>
      <Text style={s.ikinci}>WhatsApp'tan gelen teşekkür mesajlarını ekleyin; ana sayfada kayan şeritte görünür. Eklemeden önce yolcunun iznini alın. Sitede soyadı gizlenir; ekran görüntüsünde telefon numarası ve profil fotoğrafı görünmesin.</Text>
      <Kart>
        <FAlan etiket="Ad soyad" value={y.ad} onChangeText={(x) => d({ ad: x })} maxLength={80} placeholder="Ayşe Kaya" autoCapitalize="words" ipucu={`Sitede: ${adMaskele(y.ad) || '—'}`} />
        {turlar.length ? (
          <View style={{ gap: 6 }}>
            <Text style={{ fontSize: 14, fontWeight: '600', color: R.yazi }}>Tur (isteğe bağlı)</Text>
            <ScrollView horizontal contentContainerStyle={{ gap: 6 }}>
              <KucukDugme yazi="— Listeden seçme" renk={!y.tur_id ? R.navy : undefined} onPress={() => d({ tur_id: null })} />
              {turlar.map((t) => <KucukDugme key={t.id} yazi={t.baslik + (t.tarih ? ' (' + String(t.tarih).slice(0, 7) + ')' : '')} renk={y.tur_id === t.id ? R.navy : undefined} onPress={() => d({ tur_id: t.id, tur: t.baslik, kategori: KAT[t.kategori] || 'genel' })} />)}
            </ScrollView>
          </View>
        ) : null}
        <FAlan etiket="Tur adı" value={y.tur} onChangeText={(x) => d({ tur: x })} maxLength={120} placeholder="Kasım 2026 Umre" />
        {secili ? <Text style={s.ikinci}>Kategori seçilen turdan geliyor: {YORUM_KATEGORI[y.kategori]}</Text>
          : <FSecim etiket="Kategori" deger={y.kategori} degis={(x) => d({ kategori: x })} secenekler={Object.entries(YORUM_KATEGORI) as [string, string][]} ipucu="“Umre” olanlar Umre sayfasında da görünür." />}
        <FTarih etiket="Mesaj tarihi (isteğe bağlı)" deger={y.tarih} degis={(x) => d({ tarih: x })} gecmis />
        <FAlan etiket="Mesaj (WhatsApp'tan kopyalayıp yapıştırın)" cok value={y.metin} onChangeText={(x) => d({ metin: x })} maxLength={3000} style={{ minHeight: 140 }} />
        <FotoAlan etiket="Fotoğraf / ekran görüntüsü (isteğe bağlı)" deger={y.gorsel} degis={(u) => d({ gorsel: u })} tur="yorum-" />
        <View style={[s.satir, { alignItems: 'center' }]}><Text style={[s.govde, { flex: 1, fontWeight: '700' }]}>Yolcudan sitede yayınlama izni alındı</Text><Anahtar deger={y.izin} degis={(x) => d({ izin: x })} etiket="İzin alındı" /></View>
        <View style={[s.satir, { alignItems: 'center' }]}><Text style={[s.govde, { flex: 1 }]}>Sitede yayınla</Text><Anahtar deger={y.yayinda} degis={(x) => d({ yayinda: x })} etiket="Yayında" /></View>
      </Kart>
      <Dugme yazi="💾 Kaydet" onPress={kaydet} yukleniyor={bekle} />
      <Dugme yazi="İptal" ikincil onPress={geri} />
    </Ekran>
  );
}
