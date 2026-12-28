import * as Location from 'expo-location';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { FAlan, FSaat } from '../../bilesen/form';
import { Dugme, Ekran, Kart, s } from '../../bilesen/ortak';
import { Cip, CipSirasi, Hata, Yukleniyor } from '../../bilesen/yonetim';
import { R } from '../../lib/tema';
import { bildir, hataYazi, onayla, sb } from '../../lib/yonetim';

type Otel = { ad?: string; lat?: unknown; lng?: unknown };
type Cagri = { id: number; saat: string; yer: string; iptal: boolean; olusturma: string };
const saatTR = (iso: string) => new Date(new Date(iso).getTime() + 3 * 3600e3).toISOString().slice(11, 16);

// Rehber/yönetici: gruba toplanma çağrısı. Misafirlerin telefonuna bildirim gider (duyuru olarak da görünür),
// mobil uygulamanın Bugün ekranında geri sayımla ve haritayla çıkar.
export default function ToplanmaCagrisi() {
  const { id, ad } = useLocalSearchParams<{ id: string; ad?: string }>();
  const [oteller, setOteller] = useState<Otel[] | null>(null);
  const [son, setSon] = useState<Cagri[]>([]);
  const [hata, setHata] = useState('');
  const [gun, setGun] = useState<0 | 1>(0);
  const [saat, setSaat] = useState('');
  const [yer, setYer] = useState('');
  const [aciklama, setAciklama] = useState('');
  const [konum, setKonum] = useState<{ lat: number; lng: number; ad: string } | null>(null);
  const [gonderiliyor, setG] = useState(false);
  const geri = () => (router.canGoBack() ? router.back() : router.replace('/yonetici/gruplar'));

  async function yukle() {
    const [k, c] = await Promise.all([
      sb.from('kafileler').select('oteller').eq('id', id).single(),
      sb.from('toplanma_cagrilari').select('id, saat, yer, iptal, olusturma').eq('kafile_id', id).order('olusturma', { ascending: false }).limit(5),
    ]);
    if (k.error) { setHata(hataYazi(k.error)); return; }
    setOteller((k.data?.oteller || []) as Otel[]); setSon((c.data || []) as Cagri[]);
  }
  useEffect(() => { yukle(); }, [id]);

  async function benimKonumum() {
    const izin = await Location.requestForegroundPermissionsAsync();
    if (!izin.granted) { bildir('Konum izni verilmedi.'); return; }
    const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }).catch(() => null);
    if (!p) { bildir('Konum alınamadı.'); return; }
    setKonum({ lat: p.coords.latitude, lng: p.coords.longitude, ad: 'Şu anki konumum' });
  }

  async function gonder() {
    const t = /^(\d{2}):(\d{2})$/.exec(saat);
    if (!t) { bildir('Saati 15:30 gibi yazın.'); return; }
    if (!yer.trim()) { bildir('Toplanma yerini yazın.'); return; }
    const bugun = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
    const d = new Date(bugun + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + gun);
    const iso = `${d.toISOString().slice(0, 10)}T${saat}:00+03:00`;
    if (Date.parse(iso) < Date.now() - 5 * 60000) { bildir('Bu saat geçmiş görünüyor. "Yarın"ı seçin ya da saati düzeltin.'); return; }
    if (!(await onayla('Gönderilsin mi?', `${gun ? 'Yarın' : 'Bugün'} ${saat} · ${yer.trim()}\nGrubun tüm telefonlarına bildirim gidecek.`))) return;
    setG(true);
    const { error } = await sb.rpc('toplanma_cagir', { p_kafile: id, p_saat: iso, p_yer: yer.trim(), p_lat: konum?.lat ?? null, p_lng: konum?.lng ?? null, p_aciklama: aciklama.trim() || null });
    setG(false);
    if (error) { bildir('Gönderilemedi: ' + hataYazi(error)); return; }
    bildir('✓ Toplanma çağrısı gönderildi');
    setSaat(''); setYer(''); setAciklama(''); setKonum(null); yukle();
  }

  async function iptal(c: Cagri) {
    if (!(await onayla('İptal edilsin mi?', `${saatTR(c.saat)} · ${c.yer} çağrısı misafirlerin ekranından kalkar. (Gönderilmiş bildirim geri alınamaz; gerekirse yeni bir duyuru yazın.)`))) return;
    const { error } = await sb.rpc('toplanma_iptal', { p_id: c.id });
    if (error) bildir(hataYazi(error)); else yukle();
  }

  const otelKonumlu = (oteller || []).filter((o) => o.ad && o.lat != null && o.lat !== '' && isFinite(Number(o.lat)) && isFinite(Number(o.lng)));
  return (
    <Ekran baslik="Toplanma çağrısı" alt={ad || undefined} geri={geri}>
      {hata ? <Hata yazi={hata} tekrar={yukle} /> : null}
      {!oteller && !hata ? <Yukleniyor /> : (
        <>
          <Kart etiket="Ne zaman?">
            <CipSirasi>
              <Cip yazi="Bugün" secili={gun === 0} onPress={() => setGun(0)} />
              <Cip yazi="Yarın" secili={gun === 1} onPress={() => setGun(1)} />
            </CipSirasi>
            <FSaat etiket="Saat (Türkiye/Suudi saati)" deger={saat} degis={setSaat} />
          </Kart>
          <Kart etiket="Nerede?">
            <FAlan etiket="Toplanma yeri" value={yer} onChangeText={setYer} placeholder="Ör. Otel lobisi, Babüsselam kapısı önü" maxLength={120} />
            {(oteller || []).filter((o) => o.ad).length ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {(oteller || []).filter((o) => o.ad).map((o) => (
                  <Pressable key={o.ad} onPress={() => { setYer(`${o.ad} lobisi`); if (o.lat != null && o.lat !== '' && isFinite(Number(o.lat))) setKonum({ lat: Number(o.lat), lng: Number(o.lng), ad: o.ad! }); }}
                    style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14, borderWidth: 1, borderColor: R.cizgi, backgroundColor: R.beyaz }}>
                    <Text style={{ color: R.navy, fontSize: 13 }}>🏨 {o.ad} lobisi</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
            <Text style={s.etiket}>Haritada konum (isteğe bağlı)</Text>
            {konum ? (
              <View style={[s.satir, { alignItems: 'center' }]}>
                <Text style={[s.govde, { flex: 1 }]}>📍 {konum.ad}</Text>
                <Pressable onPress={() => setKonum(null)}><Text style={{ color: R.kirmizi, fontWeight: '700' }}>Kaldır</Text></Pressable>
              </View>
            ) : <Text style={s.ikinci}>Konum eklerseniz misafir "Haritada göster" ile yol tarifi alır.{otelKonumlu.length ? ' Otel seçince otelin konumu eklenir.' : ''}</Text>}
            <Dugme ikincil yazi="📍 Şu anki konumumu ekle" onPress={benimKonumum} />
          </Kart>
          <Kart etiket="Not (isteğe bağlı)">
            <FAlan etiket="Misafirlere not" value={aciklama} onChangeText={setAciklama} cok placeholder="Ör. İhramlarınızı giymiş olun." maxLength={500} />
          </Kart>
          <Dugme yazi="📣 Toplanma çağrısını gönder" onPress={gonder} yukleniyor={gonderiliyor} />
          <Text style={s.ikinci}>Grubun mobil uygulamayı kullanan misafirlerine anlık bildirim gider, Bugün ekranında geri sayımla görünür. Duyurular'a da eklenir; web uygulamasını kullananlar oradan görür.</Text>
          {son.length ? (
            <Kart etiket="Son çağrılar">
              {son.map((c) => (
                <View key={c.id} style={[s.satir, { paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: R.cizgi, alignItems: 'center', opacity: c.iptal || Date.parse(c.saat) < Date.now() - 1800e3 ? 0.5 : 1 }]}>
                  <Text style={[s.govde, { flex: 1 }]}>{new Date(new Date(c.saat).getTime() + 3 * 3600e3).toISOString().slice(8, 10)}.{new Date(new Date(c.saat).getTime() + 3 * 3600e3).toISOString().slice(5, 7)} {saatTR(c.saat)} · {c.yer}{c.iptal ? ' · iptal' : ''}</Text>
                  {!c.iptal && Date.parse(c.saat) > Date.now() - 1800e3 ? <Pressable onPress={() => iptal(c)}><Text style={{ color: R.kirmizi, fontWeight: '700' }}>İptal</Text></Pressable> : null}
                </View>
              ))}
            </Kart>
          ) : null}
        </>
      )}
    </Ekran>
  );
}
