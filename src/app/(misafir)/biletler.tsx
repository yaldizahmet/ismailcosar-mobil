import React, { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { Alan, Bos, Dugme, Ekran, Kart, s } from '../../bilesen/ortak';
import { Qr } from '../../bilesen/Qr';
import { PaketKarti } from '../../bilesen/PaketKarti';
import { kutsalMi, useMisafir } from '../../lib/misafir';
import { Bilet, girisHataMetni, girisKodsuz, Kisi, misafirEkle } from '../../lib/sunucu';
import { R } from '../../lib/tema';
import { gunEtiketi, simdi } from '../../lib/zaman';

function odalar(k: Kisi) {
  return Object.entries(k.odalar || {}).map(([sehir, o]) => typeof o === 'object' && o ? { sehir, no: o.no || '', tip: o.tip || '' } : { sehir, no: String(o || ''), tip: '' }).filter((o) => o.no);
}

export default function Biletler() {
  const m = useMisafir();
  const [ac, setAc] = useState<number | null>(null);
  const [ekle, setEkle] = useState(false);
  const [yenileniyor, setY] = useState(false);
  const bugun = simdi(kutsalMi(m.veri)).tarih;
  const yenile = async () => { setY(true); await m.yenile(); setY(false); };

  if (!m.erisim.length) {
    return (
      <Ekran baslik="Odam ve biletlerim" alt="Kişisel bilgilerinizi görmek için giriş yapın">
        <GirisFormu />
      </Ekran>
    );
  }
  const l = m.kisiler || [];
  const ekleyebilir = l.some((k) => k.ekleyebilir);
  return (
    <Ekran baslik="Odam ve biletlerim" alt={l.map((k) => k.ad).join(', ')} yenile={yenile} yenileniyor={yenileniyor}>
      {!m.kisiler ? <Bos yazi="Biletler yükleniyor… İnternet yoksa bağlantı gelince görünür." /> : null}
      {l.map((k) => (
        <View key={k.erisim + k.ad} style={{ gap: 10, marginBottom: 10 }}>
          <View style={s.satir}>
            <Text style={{ fontSize: 20, fontWeight: '700', color: R.navy }}>{k.ad}</Text>
            {k.cocuk ? <Text style={s.ikinci}>👥 Sizinle birlikte</Text> : m.erisim.length > 1 ? (
              <Pressable onPress={() => m.kisiKaldir(k.erisim)} accessibilityRole="button"><Text style={{ color: R.soluk, fontSize: 13 }}>Bu telefondan kaldır</Text></Pressable>
            ) : null}
          </View>
          <PaketKarti kp={(m.paketler || []).find((x) => x.erisim.toLowerCase() === k.erisim.toLowerCase())} />
          {odalar(k).length ? (
            <Kart etiket="🏨 Odanız">
              {odalar(k).map((o) => (
                <View key={o.sehir} style={s.satir}>
                  <Text style={s.ikinci}>{o.sehir}</Text>
                  <Text><Text style={{ fontSize: 22, fontWeight: '800', color: R.navy }}>{o.no}</Text>{o.tip ? <Text style={s.ikinci}>  {o.tip}</Text> : null}</Text>
                </View>
              ))}
            </Kart>
          ) : null}
          {k.biletler.length ? k.biletler.map((b) => <BiletKart key={b.id} b={b} bugun={bugun} acik={ac === b.id} onPress={() => setAc(ac === b.id ? null : b.id)} />) : <Text style={s.ikinci}>Bu kişiye henüz bilet eklenmedi.</Text>}
        </View>
      ))}
      {ekleyebilir ? (ekle ? <GirisFormu ek bitti={() => setEkle(false)} /> : <Dugme ikincil yazi="+ Oda arkadaşımı ekle (eşiniz vb.)" onPress={() => setEkle(true)} />) : null}
    </Ekran>
  );
}

function BiletKart({ b, bugun, acik, onPress }: { b: Bilet; bugun: string; acik: boolean; onPress: () => void }) {
  const ikon = b.tur === 'ucak' ? '✈️' : b.tur === 'tren' ? '🚄' : b.tur === 'otobus' ? '🚌' : '🎫';
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${b.baslik} biletini ${acik ? 'kapat' : 'aç'}`}>
      <Kart etiket={`${ikon} ${b.tarih ? gunEtiketi(b.tarih, bugun) : 'Bilet'}${b.saat ? ' · ' + b.saat : ''}`}>
        <Text style={{ fontSize: 17, fontWeight: '700', color: R.navy }}>{b.baslik}</Text>
        {b.etkinlik ? <Text style={s.ikinci}>{b.etkinlik}</Text> : null}
        {acik ? (
          <View style={{ alignItems: 'center', gap: 10, paddingTop: 6 }}>
            {b.qr ? <Qr veri={b.qr} /> : null}
            {b.resim && /^https:\/\//.test(b.resim) ? <Image source={{ uri: b.resim }} style={{ width: '100%', height: 420 }} resizeMode="contain" accessibilityLabel="Bilet görseli" /> : null}
            {!b.qr && !b.resim ? <Text style={s.ikinci}>Bu bilet için görsel yok.</Text> : null}
          </View>
        ) : <Text style={{ color: R.navy3, fontSize: 14 }}>{b.qr || b.resim ? 'Göstermek için dokunun' : ''}</Text>}
      </Kart>
    </Pressable>
  );
}

function GirisFormu({ ek, bitti }: { ek?: boolean; bitti?: () => void }) {
  const m = useMisafir();
  const [ku, setKu] = useState('');
  const [si, setSi] = useState('');
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  async function gonder() {
    const k = ku.trim().toLowerCase(), p = si.trim();
    if (!k || !p) { setHata('Kullanıcı adı ve şifreyi yazın.'); return; }
    setBekle(true); setHata('');
    try {
      if (ek && m.kod) {
        const r = await misafirEkle(m.kod, k, p, m.erisim);
        if (r && r.erisim) { await m.kisiEkle(r.erisim); bitti && bitti(); } else setHata(girisHataMetni(r && r.hata));
      } else {
        const r = await girisKodsuz(k, p);
        if (r && r.kod && r.erisim) {
          if (m.kod && r.kod !== m.kod) await m.girisYap(r.kod, r.erisim); else await m.kisiEkle(r.erisim);
        } else setHata(girisHataMetni(r && r.hata));
      }
    } catch { setHata('Bağlantı kurulamadı. İnternetinizi kontrol edip tekrar deneyin.'); }
    setBekle(false);
  }
  return (
    <Kart etiket={ek ? 'Başka bir kişi ekle (eşiniz vb.)' : 'Giriş yapın'}>
      <Text style={s.ikinci}>Kullanıcı adınız ve şifreniz rehberinizin size gönderdiği mesajda yazar.</Text>
      <Alan etiket="Kullanıcı adı" value={ku} onChangeText={setKu} />
      <Alan etiket="Şifre" value={si} onChangeText={setSi} secureTextEntry onSubmitEditing={gonder} />
      {hata ? <Text style={{ color: R.kirmizi, fontSize: 14 }} accessibilityRole="alert">{hata}</Text> : null}
      <Dugme yazi={ek ? 'Ekle' : 'Giriş yap'} onPress={gonder} yukleniyor={bekle} />
      {ek ? <Dugme ikincil yazi="Vazgeç" onPress={() => bitti && bitti()} /> : null}
    </Kart>
  );
}
