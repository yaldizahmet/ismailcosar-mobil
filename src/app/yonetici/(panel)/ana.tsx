import { router } from 'expo-router';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Bos, Ekran, Kart, s } from '../../../bilesen/ortak';
import { Gosterge, Hata, IletisimSirasi, Rozet, Yukleniyor } from '../../../bilesen/yonetim';
import { useOturum } from '../../../lib/oturum';
import { R } from '../../../lib/tema';
import {
  al, Anket, Basvuru, bugunIso, DOGUM_MESAJI, FORM_AD, gunFark, GrupKayit, Katilimci, Musteri, onceYazi, sb, trTarih, TUR_TURLERI, useVeri, yaklasanDogumlar,
} from '../../../lib/yonetim';

type Ozet = { gruplar: GrupKayit[]; yeniler: Basvuru[]; katilimcilar: Pick<Katilimci, 'kafile_id' | 'son_giris' | 'veli_id'>[]; anketler: Pick<Anket, 'kafile_id' | 'genel'>[]; musteriler: Musteri[]; ziyaretci: number | null; abone: { kafile_id: string }[] };

export default function Ana() {
  const o = useOturum();
  const { veri: v, hata, yukleniyor, yenile } = useVeri<Ozet>(async () => {
    const bg = new Date(); bg.setHours(0, 0, 0, 0);
    const [gruplar, yeniler, katilimcilar, anketler, musteriler, z, abone] = await Promise.all([
      al<GrupKayit[]>(sb.from('kafileler').select('*').order('baslangic', { ascending: false })),
      al<Basvuru[]>(sb.from('basvurular').select('*').eq('durum', 'yeni').order('created_at', { ascending: false }).limit(50)),
      al<Ozet['katilimcilar']>(sb.from('kafile_katilimcilar').select('kafile_id,son_giris,veli_id')),
      al<Ozet['anketler']>(sb.from('kafile_anketler').select('kafile_id,genel')),
      al<Musteri[]>(sb.from('musteriler').select('id,ad,telefon,dogum_tarihi,ileti_izni')),
      sb.from('ziyaretler').select('ziyaretci').gte('zaman', bg.toISOString()).limit(5000),
      al<{ kafile_id: string }[]>(sb.from('bildirim_abonelikleri').select('kafile_id')),
    ]);
    const ziyaretci = z.error ? null : new Set((z.data || []).map((x: { ziyaretci: string }) => x.ziyaretci)).size;
    return { gruplar, yeniler, katilimcilar, anketler, musteriler, ziyaretci, abone };
  });

  const bugun = bugunIso();
  const saat = new Date().getHours();
  const selam = saat < 12 ? 'Günaydın' : saat < 18 ? 'İyi günler' : 'İyi akşamlar';

  return (
    <Ekran baslik={`${selam}, ${o.ad}`} alt={new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' })} yenile={yenile} yenileniyor={yukleniyor}>
      {hata ? <Hata yazi={hata} tekrar={yenile} /> : null}
      {!v ? (hata ? null : <Yukleniyor />) : (() => {
        const aktif = v.gruplar.filter((g) => g.aktif);
        const yolda = aktif.filter((g) => g.baslangic <= bugun && bugun <= g.bitis);
        const yaklasan = aktif.filter((g) => g.baslangic > bugun).sort((a, b) => a.baslangic.localeCompare(b.baslangic));
        const dogum = yaklasanDogumlar(v.musteriler, 7);
        const grupKart = (g: GrupKayit) => {
          const kl = v.katilimcilar.filter((k) => k.kafile_id === g.id), yetiskin = kl.filter((k) => k.veli_id == null), giren = yetiskin.filter((k) => k.son_giris).length;
          const an = v.anketler.filter((a) => a.kafile_id === g.id);
          const top = gunFark(g.baslangic, g.bitis) + 1, gun = gunFark(g.baslangic, bugun) + 1, kalan = gunFark(bugun, g.baslangic);
          const oran = yetiskin.length ? giren / yetiskin.length : 0;
          return (
            <Pressable key={g.id} onPress={() => router.push(`/yonetici/grup/${g.id}`)} accessibilityRole="button" style={{ paddingVertical: 10, borderTopWidth: 1, borderTopColor: R.cizgi, gap: 6 }}>
              <View style={s.satir}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: R.navy, flex: 1 }} numberOfLines={1}>{g.ad}</Text>
                <Rozet yazi={kalan > 0 ? `${kalan} gün kaldı` : `${Math.min(gun, top)}/${top}. gün`} renk={kalan > 0 ? R.navy3 : R.yesil} />
              </View>
              <Text style={s.ikinci}>{TUR_TURLERI[g.tur_turu] || 'Umre'} · {trTarih(g.baslangic)} – {trTarih(g.bitis)} · {kl.length} kişi · 🔔 {v.abone.filter((a) => a.kafile_id === g.id).length}{an.length ? ` · ${(an.reduce((t, a) => t + a.genel, 0) / an.length).toFixed(1).replace('.', ',')}★ (${an.length})` : ''}</Text>
              {yetiskin.length ? (
                <View style={{ gap: 3 }}>
                  <View style={{ height: 8, backgroundColor: '#eef2f9', borderRadius: 4, overflow: 'hidden' }}><View style={{ width: `${Math.round(oran * 100)}%`, height: '100%', backgroundColor: R.gold, borderRadius: 4 }} /></View>
                  <Text style={{ fontSize: 12, color: R.soluk }}>Uygulamaya giren: {giren}/{yetiskin.length}</Text>
                </View>
              ) : null}
            </Pressable>
          );
        };
        return (
          <>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Gosterge ikon="📥" etiket="Yeni başvuru" sayi={v.yeniler.length} renk={v.yeniler.length ? R.kirmizi : R.navy} onPress={() => router.push('/yonetici/basvurular')} />
              <Gosterge ikon="🧳" etiket="Aktif grup" sayi={aktif.length} onPress={() => router.push('/yonetici/gruplar')} />
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Gosterge ikon="✈️" etiket="Yolda" sayi={yolda.length} renk={R.yesil} />
              <Gosterge ikon="📊" etiket="Bugün site" sayi={v.ziyaretci ?? '–'} />
            </View>

            {yolda.length ? <Kart etiket="✈️ Şu an yolculukta">{yolda.map(grupKart)}</Kart> : null}
            {yaklasan.length ? <Kart etiket="🗓️ Yaklaşan gruplar">{yaklasan.slice(0, 4).map(grupKart)}</Kart> : null}

            <Kart etiket={`📥 Son yeni başvurular`}>
              {v.yeniler.length ? v.yeniler.slice(0, 4).map((b) => (
                <Pressable key={b.id} onPress={() => router.push('/yonetici/basvurular')} style={{ paddingVertical: 8, borderTopWidth: 1, borderTopColor: R.cizgi }}>
                  <View style={s.satir}><Text style={{ fontWeight: '700', color: R.navy, fontSize: 15, flex: 1 }} numberOfLines={1}>{b.ad_soyad || '(isim yok)'}</Text><Text style={{ color: R.soluk, fontSize: 12 }}>{onceYazi(b.created_at)}</Text></View>
                  <Text style={s.ikinci} numberOfLines={1}>{b.program || FORM_AD[b.form || ''] || b.form}</Text>
                </Pressable>
              )) : <Text style={s.ikinci}>Yeni başvuru yok. 👍</Text>}
              {v.yeniler.length > 4 ? <Text style={{ color: R.navy3, fontWeight: '600' }} onPress={() => router.push('/yonetici/basvurular')}>Tümünü gör ({v.yeniler.length}) ›</Text> : null}
            </Kart>

            {dogum.length ? (
              <Kart etiket="🎂 Yaklaşan doğum günleri · 7 gün">
                {dogum.map(({ m, kalan }) => {
                  const gunu = new Date(Date.now() + kalan * 86400000), yas = gunu.getFullYear() - Number((m.dogum_tarihi || '').slice(0, 4));
                  return (
                    <View key={m.id} style={{ paddingVertical: 8, borderTopWidth: 1, borderTopColor: R.cizgi, gap: 6 }}>
                      <Text style={s.govde}><Text style={{ fontWeight: '700' }}>{m.ad}</Text> · {kalan === 0 ? 'bugün 🎉' : kalan === 1 ? 'yarın' : gunu.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' })}{yas > 0 && yas < 120 ? ` · ${yas} yaş` : ''}</Text>
                      {m.ileti_izni ? <IletisimSirasi tel={m.telefon} mesaj={DOGUM_MESAJI.replace('{ad}', m.ad)} /> : <Text style={{ fontSize: 12, color: R.soluk }}>İleti izni yok</Text>}
                    </View>
                  );
                })}
              </Kart>
            ) : null}
            {!yolda.length && !yaklasan.length ? <Bos yazi="Aktif grup yok." /> : null}
          </>
        );
      })()}
    </Ekran>
  );
}
