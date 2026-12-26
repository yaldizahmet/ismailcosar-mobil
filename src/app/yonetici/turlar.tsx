import { router } from 'expo-router';
import React, { useState } from 'react';
import { Image, Linking, Pressable, Text, View } from 'react-native';
import { Bos, Ekran, Kart, s } from '../../bilesen/ortak';
import { Anahtar, Hata, KucukDugme, Yukleniyor } from '../../bilesen/yonetim';
import { R } from '../../lib/tema';
import { al, bildir, hataYazi, onayla, sb, SITE, Tur, turTarihYaz, useVeri } from '../../lib/yonetim';

const KAT: Record<string, string> = { hac: '🕋 Hac', umre: '🌙 Umre', diger: '✈️ Diğer' };
type TurL = Tur & { donus_tarihi?: string | null };

export default function Turlar() {
  const [acik, setAcik] = useState<string | null>(null);
  const { veri, setVeri, hata, yukleniyor, yenile } = useVeri<TurL[]>(() => al<TurL[]>(sb.from('turlar').select('*').order('kategori').order('tarih')));
  async function degis(t: TurL, alan: 'aktif' | 'one_cikan', v: boolean) {
    const eski = veri;
    setVeri((veri || []).map((x) => (x.id === t.id ? { ...x, [alan]: v } : x)));
    const { error } = await sb.from('turlar').update({ [alan]: v }).eq('id', t.id);
    if (error) { setVeri(eski); bildir('Güncellenemedi: ' + hataYazi(error)); }
  }
  // Mevcut turun bilgileriyle pasif bir kopya oluşturur, sonra kopyanın düzenleme ekranı açılır (web: turKopyala)
  async function kopyala(t: TurL) {
    if (!(await onayla('Kopya oluşturulsun mu?', `"${t.baslik}" turunun kopyası pasif olarak oluşur; tarihleri ve başlığı düzenleyip Aktif yaptığınızda sitede görünür.`, 'Kopyala'))) return;
    const { data, error: e0 } = await sb.from('turlar').select('*').eq('id', t.id).single();
    if (e0 || !data) { bildir('Tur okunamadı.'); return; }
    const kopya = { ...data, id: 'tur-' + Date.now(), baslik: '(KOPYA) ' + String(data.baslik || '').replace(/^\(KOPYA\)\s*/, ''), aktif: false, kontenjan: 'var' };
    const { error } = await sb.from('turlar').insert(kopya);
    if (error) { bildir('Kopyalanamadı: ' + hataYazi(error)); return; }
    router.push(`/yonetici/tur-duzenle?id=${kopya.id}`);
  }
  async function sil(t: TurL) {
    if (!(await onayla('Tur silinsin mi?', `"${t.baslik}" kalıcı olarak silinir.`))) return;
    const { error } = await sb.from('turlar').delete().eq('id', t.id);
    if (error) bildir('Silinemedi: ' + hataYazi(error)); else setVeri((veri || []).filter((x) => x.id !== t.id));
  }
  const gruplar = Object.keys(KAT).concat(Array.from(new Set((veri || []).map((t) => t.kategori))).filter((k) => !KAT[k]));
  return (
    <Ekran baslik="Turlar" alt={veri ? `${veri.length} tur · ${veri.filter((t) => t.aktif).length} yayında` : undefined} geri={() => router.back()} yenile={yenile} yenileniyor={yukleniyor}
      sag={<KucukDugme yazi="➕ Yeni" renk={R.gold} onPress={() => router.push('/yonetici/tur-duzenle')} />}>
      {hata ? <Hata yazi={hata} tekrar={yenile} /> : null}
      {!veri ? (hata ? null : <Yukleniyor />) : !veri.length ? <Bos yazi="Tur yok." /> : gruplar.map((k) => {
        const l = veri.filter((t) => t.kategori === k);
        if (!l.length) return null;
        return (
          <Kart key={k} etiket={`${KAT[k] || k} · ${l.length}`}>
            {l.map((t, i) => (
              <View key={t.id} style={{ paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: R.cizgi, gap: 6 }}>
                <Pressable onPress={() => setAcik(acik === t.id ? null : t.id)} style={{ flexDirection: 'row', gap: 10, opacity: t.aktif ? 1 : 0.6 }}>
                  {t.gorsel ? <Image source={{ uri: t.gorsel }} style={{ width: 64, height: 48, borderRadius: 6 }} /> : null}
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: '800', fontSize: 15.5, color: R.navy }}>{t.icon ? t.icon + ' ' : ''}{t.baslik}</Text>
                    <Text style={s.ikinci}>{[turTarihYaz(t.tarih) + (t.donus_tarihi ? ' → ' + turTarihYaz(t.donus_tarihi) : ''), t.sure, t.fiyat && `${t.fiyat} ${t.para_birimi || ''}`, t.kontenjan === 'az' ? 'Az kaldı' : t.kontenjan === 'dolu' ? 'Dolu' : ''].filter(Boolean).join(' · ')}</Text>
                  </View>
                </Pressable>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <Anahtar deger={t.aktif} degis={(v) => degis(t, 'aktif', v)} etiket="Yayında" /><Text style={s.ikinci}>Yayında</Text>
                  <Anahtar deger={!!t.one_cikan} degis={(v) => degis(t, 'one_cikan', v)} etiket="Öne çıkan" /><Text style={s.ikinci}>Öne çıkan</Text>
                </View>
                {acik === t.id ? (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    <KucukDugme yazi="✏️ Düzenle" onPress={() => router.push(`/yonetici/tur-duzenle?id=${t.id}`)} />
                    <KucukDugme yazi="📣 Duyur" renk="#25D366" onPress={() => router.push(`/yonetici/tur-duyur?id=${t.id}`)} />
                    <KucukDugme yazi="📄 Kopyala" onPress={() => kopyala(t)} />
                    <KucukDugme yazi="🌐 Detay" onPress={() => Linking.openURL(SITE + 'tur-detay.html?id=' + encodeURIComponent(t.id))} />
                    <KucukDugme yazi="Sil" tehlike onPress={() => sil(t)} />
                  </View>
                ) : <Text style={{ color: R.navy3, fontSize: 13, fontWeight: '600' }} onPress={() => setAcik(t.id)}>İşlemler ›</Text>}
              </View>
            ))}
          </Kart>
        );
      })}
    </Ekran>
  );
}
