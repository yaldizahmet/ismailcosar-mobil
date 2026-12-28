import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Share, Text, View } from 'react-native';
import { Bos, Ekran, s } from '../../../bilesen/ortak';
import { Arama, Cip, CipSirasi, Hata, KucukDugme, Rozet, Yukleniyor } from '../../../bilesen/yonetim';
import { useOturum } from '../../../lib/oturum';
import { golge, R } from '../../../lib/tema';
import { al, bugunIso, gunFark, GrupKayit, paylasMetni, sb, trTarih, TUR_TURLERI, useVeri } from '../../../lib/yonetim';
import { gunEkle } from '../../../lib/zaman';

type V = { gruplar: GrupKayit[]; say: Record<string, number>; konum: Record<string, number>; yardim: Record<string, number> };

export default function Gruplar() {
  const o = useOturum();
  const [filtre, setFiltre] = useState<'aktif' | 'gecmis' | 'hepsi'>('aktif');
  const [ara, setAra] = useState('');
  const { veri, hata, yukleniyor, yenile } = useVeri<V>(async () => {
    const [gruplar, kat, kon, yar] = await Promise.all([
      al<GrupKayit[]>(sb.from('kafileler').select('*').order('baslangic', { ascending: false })),
      al<{ kafile_id: string }[]>(sb.from('kafile_katilimcilar').select('kafile_id')),
      sb.from('konum_paylasim').select('kafile_id').then((r) => r.data || []),
      sb.from('yardim_istekleri').select('kafile_id').eq('cozuldu', false).gte('zaman', new Date(Date.now() - 864e5).toISOString()).then((r) => r.data || []),
    ]);
    const sayac = (l: { kafile_id: string }[]) => { const o: Record<string, number> = {}; l.forEach((k) => { o[k.kafile_id] = (o[k.kafile_id] || 0) + 1; }); return o; };
    return { gruplar, say: sayac(kat), konum: sayac(kon), yardim: sayac(yar) };
  });
  const bugun = bugunIso();
  const n = ara.trim().toLocaleLowerCase('tr');
  const liste = (veri?.gruplar || [])
    .filter((g) => filtre === 'hepsi' || (filtre === 'aktif' ? g.aktif && g.bitis >= bugun : !g.aktif || g.bitis < bugun))
    .filter((g) => !n || (g.ad + ' ' + g.kod).toLocaleLowerCase('tr').includes(n));
  const admin = o.rol === 'admin';

  return (
    <Ekran baslik={admin ? 'Gruplar' : 'Gruplarım'} alt={admin ? 'Misafir uygulaması grupları' : 'Size atanan gruplar'} yenile={yenile} yenileniyor={yukleniyor}
      sag={admin ? <KucukDugme yazi="➕ Yeni" renk={R.gold} onPress={() => router.push('/yonetici/grup-duzenle')} /> : undefined}>
      <CipSirasi>
        <Cip yazi="Güncel" secili={filtre === 'aktif'} onPress={() => setFiltre('aktif')} />
        <Cip yazi="Geçmiş / pasif" secili={filtre === 'gecmis'} onPress={() => setFiltre('gecmis')} />
        <Cip yazi="Tümü" secili={filtre === 'hepsi'} onPress={() => setFiltre('hepsi')} />
      </CipSirasi>
      {(veri?.gruplar.length || 0) > 6 ? <Arama deger={ara} degis={setAra} ipucu="Grup adı ya da kod ara…" /> : null}
      {hata ? <Hata yazi={hata} tekrar={yenile} /> : null}
      {!veri ? (hata ? null : <Yukleniyor />) : !liste.length ? <Bos yazi={admin ? 'Bu listede grup yok.' : 'Size atanmış grup yok. Ofisten gruba atanmanızı isteyin.'} /> : liste.map((g) => {
        const kalan = gunFark(bugun, g.baslangic), top = gunFark(g.baslangic, g.bitis) + 1, gun = gunFark(g.baslangic, bugun) + 1;
        const durum = !g.aktif ? ['Pasif', R.soluk] : g.bitis < bugun ? ['Bitti', R.soluk] : kalan > 0 ? [`${kalan} gün kaldı`, R.navy3] : [`Yolda · ${gun}/${top}. gün`, R.yesil];
        return (
          <Pressable key={g.id} onPress={() => router.push(`/yonetici/grup/${g.id}`)} accessibilityRole="button"
            style={({ pressed }) => ({ backgroundColor: R.beyaz, borderRadius: 16, padding: 16, gap: 6, borderWidth: 1, borderColor: R.cizgi, opacity: pressed ? 0.85 : 1, ...golge })}>
            <View style={s.satir}>
              <Text style={{ fontSize: 17, fontWeight: '800', color: R.navy, flex: 1 }}>{g.ad}</Text>
              <Rozet yazi={durum[0]} renk={durum[1]} />
            </View>
            <Text style={s.ikinci}>{TUR_TURLERI[g.tur_turu] || 'Umre'} · {trTarih(g.baslangic)} – {trTarih(g.bitis, true)}</Text>
            <Text style={s.ikinci}>👥 {veri.say[g.id] || 0} kişi · Kod: <Text style={{ fontWeight: '700', letterSpacing: 1 }}>{g.kod}</Text>{g.rehber_ad ? ` · 🧭 ${g.rehber_ad}` : ''}</Text>
            {(() => {
              const nk = veri.konum[g.id] || 0, ny = veri.yardim[g.id] || 0;
              const gunIci = g.aktif && bugun >= gunEkle(g.baslangic, -1) && bugun <= gunEkle(g.bitis || g.baslangic, 1);
              if (!gunIci && !nk && !ny) return null;
              return (
                <Pressable onPress={() => router.push({ pathname: '/yonetici/harita', params: { id: g.id, ad: g.ad } })} accessibilityRole="button"
                  style={{ borderWidth: 1, borderColor: ny ? R.kirmizi : R.cizgi, backgroundColor: ny ? '#fff5f4' : R.krem, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={{ flex: 1, fontSize: 14, color: R.yazi }}>🗺️ Grup haritası · <Text style={{ fontWeight: '700' }}>{nk}</Text> kişi konum paylaşıyor{ny ? <Text style={{ color: R.kirmizi, fontWeight: '700' }}>{` · 🆘 ${ny} açık yardım`}</Text> : null}</Text>
                  <Text style={{ color: R.navy3, fontWeight: '700' }}>Aç ›</Text>
                </Pressable>
              );
            })()}
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
              <KucukDugme yazi="📲 Linki paylaş" renk="#25D366" onPress={() => Share.share({ message: paylasMetni(g) })} />
              <KucukDugme yazi="Aç ›" onPress={() => router.push(`/yonetici/grup/${g.id}`)} />
            </View>
          </Pressable>
        );
      })}
      {admin && (veri?.gruplar || []).some((g) => g.yarisma_konusu) ? <KucukDugme yazi="🏆 Tüm grupların yarışma skorbordu" onPress={() => router.push('/yonetici/skorbord')} /> : null}
      <View style={{ height: 8 }} />
    </Ekran>
  );
}
