import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { FAlan, FSecim, FTarih, Ikili } from '../../bilesen/form';
import { FotoAlan } from '../../bilesen/FotoAlan';
import { Dugme, Ekran, Kart } from '../../bilesen/ortak';
import { Hata, Yukleniyor } from '../../bilesen/yonetim';
import { bildir, hataYazi, sb } from '../../lib/yonetim';

type T = Record<string, string | boolean | null>;
const ALANLAR = ['baslik', 'kategori', 'fiyat', 'para_birimi', 'tarih', 'donus_tarihi', 'fiyat_2', 'fiyat_3', 'fiyat_4', 'sure', 'konum', 'otel', 'gorsel', 'kapasite', 'kontenjan', 'aktif', 'aciklama', 'sezon', 'program', 'dahil', 'dahil_degil', 'notlar'];
const IKON: Record<string, string> = { hac: '🕋', umre: '🌙', diger: '✈️' };

// Yeni tur / tur düzenle (web: renderEkle+turEkle, turDuzenle+turKaydet — aynı alanlar)
export default function TurDuzenle() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [t, setT] = useState<T | null>(null);
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  useEffect(() => {
    if (!id) { setT({ baslik: '', kategori: 'umre', para_birimi: '₺', kontenjan: 'var', aktif: true, gorsel: null }); return; }
    sb.from('turlar').select('*').eq('id', id).single().then(({ data, error }) => (error || !data ? setHata(error?.message || 'Tur okunamadı') : setT(data as T)));
  }, [id]);
  const geri = () => router.back();
  if (!t) return <Ekran baslik={id ? 'Turu düzenle' : 'Yeni tur'} geri={geri}>{hata ? <Hata yazi={hata} /> : <Yukleniyor />}</Ekran>;
  const d = (a: T) => setT({ ...t, ...a });
  const m = (k: string) => String(t[k] ?? '');

  async function kaydet() {
    if (!t) return;
    const baslik = m('baslik').trim();
    if (!baslik) { bildir('Başlık zorunlu.'); return; }
    const kayit: T = {};
    ALANLAR.forEach((k) => { kayit[k] = t[k] ?? (k === 'gorsel' || k === 'donus_tarihi' ? null : ''); });
    ['fiyat_2', 'fiyat_3', 'fiyat_4', 'otel'].forEach((k) => { kayit[k] = String(kayit[k] || '').trim(); });
    kayit.baslik = baslik; kayit.donus_tarihi = m('donus_tarihi') || null; kayit.gorsel = m('gorsel') || null;
    setBekle(true);
    const { error } = id ? await sb.from('turlar').update(kayit).eq('id', id)
      : await sb.from('turlar').insert({ ...kayit, id: 'tur-' + Date.now(), icon: IKON[m('kategori')] || '✈️' });
    setBekle(false);
    if (error) bildir('Hata: ' + hataYazi(error)); else geri();
  }

  const yeni = !id;
  return (
    <Ekran baslik={yeni ? 'Yeni tur' : 'Turu düzenle'} alt={m('baslik') || undefined} geri={geri}>
      <Kart>
        <FAlan etiket="Başlık *" value={m('baslik')} onChangeText={(x) => d({ baslik: x })} placeholder="Tur adı" />
        <FSecim etiket="Kategori" deger={m('kategori') || 'umre'} degis={(x) => d({ kategori: x })} secenekler={[['hac', 'Hac'], ['umre', 'Umre'], ['diger', 'Diğer']]} />
        <Ikili>
          <FAlan etiket="Kişi başı fiyat" value={m('fiyat')} onChangeText={(x) => d({ fiyat: x })} placeholder="58.000" keyboardType="numbers-and-punctuation" ipucu="Umre'de gösterilmez" />
          <FSecim etiket="Para birimi" deger={m('para_birimi') || '₺'} degis={(x) => d({ para_birimi: x })} secenekler={[['₺', '₺'], ['$', '$'], ['€', '€']]} />
        </Ikili>
        <Ikili>
          <FAlan etiket="2 kişilik oda" value={m('fiyat_2')} onChangeText={(x) => d({ fiyat_2: x })} placeholder="Boş olabilir" />
          <FAlan etiket="3 kişilik" value={m('fiyat_3')} onChangeText={(x) => d({ fiyat_3: x })} placeholder="Boş olabilir" />
          <FAlan etiket="4 kişilik" value={m('fiyat_4')} onChangeText={(x) => d({ fiyat_4: x })} placeholder="Boş olabilir" />
        </Ikili>
        <Ikili>
          <FTarih etiket="Gidiş tarihi" deger={m('tarih')} degis={(x) => d({ tarih: x })} />
          <FTarih etiket="Dönüş tarihi" deger={m('donus_tarihi')} degis={(x) => d({ donus_tarihi: x })} />
        </Ikili>
        <Ikili>
          <FAlan etiket="Süre" value={m('sure')} onChangeText={(x) => d({ sure: x })} placeholder="10 gece" />
          <FAlan etiket="Kapasite" value={m('kapasite')} onChangeText={(x) => d({ kapasite: x })} placeholder="40 kişi" />
        </Ikili>
        <FAlan etiket="Konum" value={m('konum')} onChangeText={(x) => d({ konum: x })} placeholder="Mekke & Medine" />
        <FotoAlan etiket="Kapak fotoğrafı" deger={(t.gorsel as string) || null} degis={(u) => d({ gorsel: u })} tur="tur-" />
        <FAlan etiket="Otel" value={m('otel')} onChangeText={(x) => d({ otel: x })} placeholder="Mekke – Swissôtel / Medine – Pullman Zamzam" />
        {!yeni ? (
          <Ikili>
            <FSecim etiket="Kontenjan" deger={m('kontenjan') || 'var'} degis={(x) => d({ kontenjan: x })} secenekler={[['var', 'Yer var'], ['az', 'Az kaldı'], ['dolu', 'Dolu']]} />
            <FSecim etiket="Durum" deger={t.aktif ? 'a' : 'p'} degis={(x) => d({ aktif: x === 'a' })} secenekler={[['a', 'Aktif'], ['p', 'Pasif']]} />
          </Ikili>
        ) : null}
        <FAlan etiket="Açıklama" cok value={m('aciklama')} onChangeText={(x) => d({ aciklama: x })} placeholder="Kısa açıklama" />
        <FAlan etiket="Sezon (Umre için)" value={m('sezon')} onChangeText={(x) => d({ sezon: x })} placeholder="Ramazan, Kış, Yaz" />
        {!yeni ? (
          <>
            <FAlan etiket="Program (gün gün)" cok value={m('program')} onChangeText={(x) => d({ program: x })} style={{ minHeight: 160 }} />
            <FAlan etiket="Dahil olanlar (her satıra bir madde)" cok value={m('dahil')} onChangeText={(x) => d({ dahil: x })} />
            <FAlan etiket="Dahil olmayanlar" cok value={m('dahil_degil')} onChangeText={(x) => d({ dahil_degil: x })} />
            <FAlan etiket="Notlar" cok value={m('notlar')} onChangeText={(x) => d({ notlar: x })} />
          </>
        ) : null}
      </Kart>
      <Dugme yazi={yeni ? '➕ Tur ekle' : '💾 Kaydet'} onPress={kaydet} yukleniyor={bekle} />
      <Dugme yazi="İptal" ikincil onPress={geri} />
    </Ekran>
  );
}
