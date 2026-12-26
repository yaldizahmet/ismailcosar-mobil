import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Image, Linking, Pressable, Share, Text, View } from 'react-native';
import { useOturum } from '../lib/oturum';
import { R } from '../lib/tema';
import {
  BILET_TURLERI, kisaTarih, Kisi, kisiselMesaj, katilimciVerisi, KatVeri, odaAnahtarlari, odaBilgi, odaEtiket, odaListesiMetni, odaOzet, odaSorunlari, turdaDogum,
} from '../lib/katilimci';
import { bildir, hataYazi, onayla, onceYazi, sb, useVeri, waNumara } from '../lib/yonetim';
import { Bos, Kart, s } from './ortak';
import { Anahtar, Arama, Cip, CipSirasi, Hata, IletisimSirasi, KucukDugme, Rozet, Yukleniyor } from './yonetim';

// Grup › Katılımcılar: web panelindeki liste + bilet/link tablosunun telefon karşılığı
export function KatilimciPanel({ kafileId }: { kafileId: string }) {
  const o = useOturum();
  const rehber = o.rol === 'rehber';
  const [ara, setAra] = useState('');
  const [filtre, setFiltre] = useState<'hepsi' | 'girmedi' | 'girdi'>('hepsi');
  const [acik, setAcik] = useState<number | null>(null);
  const { veri: v, setVeri, hata, yenile } = useVeri<KatVeri>(() => katilimciVerisi(kafileId), [kafileId]);
  if (hata) return <Hata yazi={hata} tekrar={yenile} />;
  if (!v) return <Yukleniyor />;
  const { k, liste } = v;
  const anah = odaAnahtarlari(k);
  const cocuklari = (x: Kisi) => liste.filter((y) => y.kat.veli_id === x.kat.id);
  const yetiskin = liste.filter((x) => x.kat.veli_id == null), giren = yetiskin.filter((x) => x.kat.son_giris).length;
  const odaSay = new Set(liste.map((x) => odaBilgi(k, x.kat.odalar, anah[0]).no).filter(Boolean)).size;
  const sorunlar = odaSorunlari(k, liste.map((x) => ({ ad: x.m.ad, odalar: x.kat.odalar })));
  const n = ara.trim().toLocaleLowerCase('tr');
  const goster = liste
    .filter((x) => filtre === 'hepsi' || (x.kat.veli_id == null && (filtre === 'girdi' ? !!x.kat.son_giris : !x.kat.son_giris)))
    .filter((x) => !n || [x.m.ad, x.m.telefon, x.kat.kullanici_adi, ...anah.map((a) => odaBilgi(k, x.kat.odalar, a).no)].some((y) => (y || '').toLocaleLowerCase('tr').includes(n)));

  async function guncelle(x: Kisi, alan: Record<string, unknown>, mesaj: string) {
    const { error } = await sb.from('kafile_katilimcilar').update(alan).eq('id', x.kat.id);
    if (error) { bildir(hataYazi(error)); return; }
    if (v) setVeri({ ...v, liste: v.liste.map((y) => (y.kat.id === x.kat.id ? { ...y, kat: { ...y.kat, ...alan } } : y)) });
    if (mesaj) bildir(mesaj);
  }
  async function cikar(x: Kisi) {
    if (!(await onayla('Gruptan çıkarılsın mı?', `${x.m.ad} bu gruptan çıkarılır. (Müşteri kaydı silinmez.)`, 'Çıkar'))) return;
    const { error } = await sb.from('kafile_katilimcilar').delete().eq('id', x.kat.id);
    if (error) bildir(hataYazi(error)); else yenile();
  }
  async function biletSil(id: number, ad: string) {
    if (!(await onayla('Bilet silinsin mi?', ad))) return;
    const { error } = await sb.from('kafile_biletler').delete().eq('id', id);
    if (error) bildir(hataYazi(error)); else yenile();
  }

  return (
    <>
      <Text style={s.ikinci}>{rehber ? 'Oda numaralarını ve kişi bilgilerini “Düzenle” ile düzeltebilirsiniz. Kişi ekleme/çıkarma için ofise haber verin.' : 'Bu liste yalnızca yönetim panelinde (ve atanan rehberde) görünür; misafir uygulamasında çıkmaz.'}</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1, backgroundColor: R.navy, borderRadius: 14, padding: 12 }}><Text style={{ color: R.goldp, fontSize: 12 }}>Kişi{odaSay ? ' · oda' : ''}</Text><Text style={{ color: R.beyaz, fontSize: 22, fontWeight: '800' }}>{liste.length}{odaSay ? ` · ${odaSay}` : ''}</Text></View>
        <View style={{ flex: 1, backgroundColor: R.navy, borderRadius: 14, padding: 12 }}><Text style={{ color: R.goldp, fontSize: 12 }}>Uygulamaya giren</Text><Text style={{ color: R.beyaz, fontSize: 22, fontWeight: '800' }}>{giren}/{yetiskin.length}</Text></View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {!rehber ? <KucukDugme yazi="➕ Kişi ekle" renk={R.gold} onPress={() => router.push(`/yonetici/kisi?kafile=${kafileId}`)} /> : null}
        {!rehber ? <KucukDugme yazi="📋 Excel'den yapıştır" onPress={() => router.push(`/yonetici/ice-aktar?kafile=${kafileId}`)} /> : null}
        {liste.length ? <KucukDugme yazi="🔢 Oda numaralarını gir" onPress={() => router.push(`/yonetici/oda-gir?kafile=${kafileId}`)} /> : null}
        {liste.length && !rehber ? <KucukDugme yazi="🎫 Bilet / vize ekle" onPress={() => router.push(`/yonetici/bilet-ekle?kafile=${kafileId}`)} /> : null}
        {liste.length ? <KucukDugme yazi="📤 Oda listesini paylaş" renk="#25D366" onPress={() => Share.share({ message: odaListesiMetni(k, liste) })} /> : null}
      </View>
      {sorunlar.length ? (
        <View style={{ backgroundColor: '#fff4e0', borderColor: '#f0d9a8', borderWidth: 1, borderRadius: 10, padding: 12, gap: 4 }}>
          {sorunlar.map((x, i) => <Text key={i} style={{ color: R.altinYazi, fontSize: 13.5 }}>⚠️ {x.metin}</Text>)}
        </View>
      ) : null}
      <CipSirasi>
        <Cip yazi="Tümü" secili={filtre === 'hepsi'} onPress={() => setFiltre('hepsi')} />
        <Cip yazi="Giriş yapmadı" secili={filtre === 'girmedi'} onPress={() => setFiltre('girmedi')} />
        <Cip yazi="Giriş yaptı" secili={filtre === 'girdi'} onPress={() => setFiltre('girdi')} />
      </CipSirasi>
      {liste.length > 5 ? <Arama deger={ara} degis={setAra} ipucu="İsim, oda no, telefon ara…" /> : null}
      {!goster.length ? <Bos yazi={liste.length ? 'Aramaya uyan kişi yok.' : 'Henüz kimse eklenmedi.'} /> : goster.map((x) => {
        const cocuk = x.kat.veli_id != null, veli = cocuk ? liste.find((y) => y.kat.id === x.kat.veli_id) : null;
        const bl = v.biletler.filter((b) => b.katilimci_id === x.kat.id).sort((a, b) => String(a.tarih || '').localeCompare(String(b.tarih || '')) || String(a.saat || '').localeCompare(String(b.saat || '')));
        const ac = acik === x.kat.id, td = turdaDogum(x.m.dogum_tarihi, k.baslangic, k.bitis);
        return (
          <Kart key={x.kat.id}>
            <Pressable onPress={() => setAcik(ac ? null : x.kat.id)} accessibilityRole="button" style={{ gap: 4 }}>
              <View style={s.satir}>
                <Text style={{ fontWeight: '800', fontSize: 16, color: R.navy, flex: 1 }}>{x.m.ad}{td ? <Text style={{ color: R.gold }}>  {td}</Text> : null}</Text>
                {cocuk ? <Rozet yazi={'🔗 ' + (veli?.m.ad || '?')} renk={R.navy3} /> : <Rozet yazi={x.kat.son_giris ? '✓ ' + onceYazi(x.kat.son_giris) : 'girmedi'} renk={x.kat.son_giris ? R.yesil : R.soluk} />}
              </View>
              {anah.map((a) => { const b = odaBilgi(k, x.kat.odalar, a), oz = odaOzet(b, true); return oz ? <Text key={a} style={s.ikinci}>🛏 {odaEtiket(k, a)}: <Text style={{ fontWeight: '700' }}>{oz}</Text></Text> : null; })}
              {bl.length ? <Text style={s.ikinci}>{bl.map((b) => (BILET_TURLERI[b.tur] || '🎫').split(' ')[0] + ' ' + (b.baslik || 'Bilet') + (b.tarih ? ' · ' + kisaTarih(b.tarih) : '')).join('   ')}</Text> : null}
              {cocuklari(x).length ? <Text style={s.ikinci}>👶 {cocuklari(x).map((y) => y.m.ad).join(', ')}</Text> : null}
            </Pressable>
            {ac ? (
              <View style={{ gap: 10, marginTop: 6, paddingTop: 10, borderTopWidth: 1, borderTopColor: R.cizgi }}>
                {x.m.telefon || x.m.dogum_tarihi ? <Text style={s.ikinci}>{[x.m.telefon && '📞 ' + x.m.telefon, x.m.dogum_tarihi && 'Doğum: ' + x.m.dogum_tarihi.split('-').reverse().join('.')].filter(Boolean).join('   ')}</Text> : null}
                {!cocuk && !rehber ? (
                  <View style={{ backgroundColor: R.krem, borderRadius: 10, padding: 10, gap: 6 }}>
                    <Text style={{ fontSize: 13, color: R.yazi2 }}>Kullanıcı adı: <Text style={{ fontWeight: '700' }}>{x.kat.kullanici_adi || '—'}</Text>   Şifre: <Text style={{ fontWeight: '700' }}>{x.kat.sifre || '—'}</Text></Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                      {waNumara(x.m.telefon) ? <KucukDugme yazi="💬 Kişisel linki gönder" renk="#25D366" onPress={() => Linking.openURL(`https://wa.me/${waNumara(x.m.telefon)}?text=${encodeURIComponent(kisiselMesaj(k, x, cocuklari(x)))}`)} /> : null}
                      <KucukDugme yazi="📋 Kopyala" onPress={async () => { await Clipboard.setStringAsync(kisiselMesaj(k, x, cocuklari(x))); bildir('Mesaj ve link kopyalandı.'); }} />
                      <KucukDugme yazi="Paylaş" onPress={() => Share.share({ message: kisiselMesaj(k, x, cocuklari(x)) })} />
                    </View>
                    <View style={[s.satir, { alignItems: 'center' }]}>
                      <Text style={[s.ikinci, { flex: 1 }]}>Giriş yapınca başka kişileri (eşi, çocuğu) ekleyebilir</Text>
                      <Anahtar deger={!!x.kat.ekleyebilir} degis={(d) => guncelle(x, { ekleyebilir: d }, '')} etiket="Başkasını ekleyebilir" />
                    </View>
                  </View>
                ) : null}
                {cocuk && !rehber ? <KucukDugme yazi={`🔗 ${veli?.m.ad || ''} kişisinden ayır`} onPress={() => guncelle(x, { veli_id: null }, 'Ayrıldı; artık kendi girişi var.')} /> : null}
                {bl.map((b) => (
                  <View key={b.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#eef2f9', borderRadius: 10, padding: 8 }}>
                    {b.resim ? <Image source={{ uri: b.resim }} style={{ width: 40, height: 54, borderRadius: 4 }} /> : <Text style={{ fontSize: 22 }}>{(BILET_TURLERI[b.tur] || '🎫').split(' ')[0]}</Text>}
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontWeight: '700', color: R.navy }}>{b.baslik || 'Bilet'}</Text>
                      <Text style={{ fontSize: 12, color: R.soluk }}>{[b.tarih && kisaTarih(b.tarih), b.saat, b.qr ? 'QR ✓' : '', b.etkinlik ? '📌 ' + b.etkinlik.baslik : ''].filter(Boolean).join(' · ')}</Text>
                    </View>
                    {!rehber ? <KucukDugme yazi="Sil" tehlike onPress={() => biletSil(b.id, `${x.m.ad} – ${b.baslik || 'bilet'}`)} /> : null}
                  </View>
                ))}
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  <IletisimSirasi tel={x.m.telefon} />
                  <KucukDugme yazi="✏️ Düzenle" onPress={() => router.push(`/yonetici/kisi?kafile=${kafileId}&kat=${x.kat.id}`)} />
                  {!rehber ? <KucukDugme yazi="Çıkar" tehlike onPress={() => cikar(x)} /> : null}
                </View>
              </View>
            ) : null}
          </Kart>
        );
      })}
    </>
  );
}
