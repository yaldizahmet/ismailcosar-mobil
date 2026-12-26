import { router } from 'expo-router';
import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Bos, Dugme, Ekran, Kart, s } from '../../bilesen/ortak';
import { Anahtar, Hata, KucukDugme, Yukleniyor } from '../../bilesen/yonetim';
import { R } from '../../lib/tema';
import { al, bildir, hataYazi, onayla, sb, SiteDuyuru, useVeri } from '../../lib/yonetim';

const alan = { borderWidth: 1.5, borderColor: R.cizgi, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, backgroundColor: R.beyaz, color: R.yazi, minHeight: 70, textAlignVertical: 'top' as const };

export default function SiteDuyurulari() {
  const [yeni, setYeni] = useState('');
  const [duzen, setDuzen] = useState<{ id: number; metin: string } | null>(null);
  const [bekle, setBekle] = useState(false);
  const { veri, setVeri, hata, yukleniyor, yenile } = useVeri<SiteDuyuru[]>(() => al<SiteDuyuru[]>(sb.from('duyurular').select('*').order('sira')));
  async function ekle() {
    if (!yeni.trim()) return;
    setBekle(true);
    const sira = Math.max(0, ...(veri || []).map((d) => d.sira || 0)) + 1;
    const { error } = await sb.from('duyurular').insert({ metin: yeni.trim(), aktif: true, sira });
    setBekle(false);
    if (error) bildir('Eklenemedi: ' + hataYazi(error)); else { setYeni(''); yenile(); }
  }
  async function guncelle(d: SiteDuyuru, a: Partial<SiteDuyuru>) {
    const eski = veri;
    setVeri((veri || []).map((x) => (x.id === d.id ? { ...x, ...a } : x)));
    const { error } = await sb.from('duyurular').update(a).eq('id', d.id);
    if (error) { setVeri(eski); bildir('Güncellenemedi: ' + hataYazi(error)); return false; }
    return true;
  }
  async function sil(d: SiteDuyuru) {
    if (!(await onayla('Duyuru silinsin mi?', 'Sitedeki banttan kaldırılır.'))) return;
    const { error } = await sb.from('duyurular').delete().eq('id', d.id);
    if (error) bildir('Silinemedi: ' + hataYazi(error)); else setVeri((veri || []).filter((x) => x.id !== d.id));
  }
  return (
    <Ekran baslik="Site duyuruları" alt="Sitenin üstündeki kayan duyuru bandı" geri={() => router.back()} yenile={yenile} yenileniyor={yukleniyor}>
      <Kart etiket="Yeni duyuru">
        <TextInput style={alan} value={yeni} onChangeText={setYeni} multiline placeholder="Ör. 2027 Ramazan umresi kayıtları başladı" placeholderTextColor={R.soluk} />
        <Dugme yazi="Ekle ve yayınla" onPress={ekle} yukleniyor={bekle} devre={!yeni.trim()} />
      </Kart>
      {hata ? <Hata yazi={hata} tekrar={yenile} /> : null}
      {!veri ? (hata ? null : <Yukleniyor />) : !veri.length ? <Bos yazi="Duyuru yok." /> : veri.map((d) => (
        <Kart key={d.id} style={{ opacity: d.aktif ? 1 : 0.65 }}>
          {duzen?.id === d.id ? (
            <>
              <TextInput style={alan} value={duzen.metin} onChangeText={(m) => setDuzen({ id: d.id, metin: m })} multiline autoFocus />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <KucukDugme yazi="Kaydet" renk={R.gold} onPress={async () => { if (duzen.metin.trim() && (await guncelle(d, { metin: duzen.metin.trim() }))) setDuzen(null); }} />
                <KucukDugme yazi="Vazgeç" onPress={() => setDuzen(null)} />
              </View>
            </>
          ) : <Text style={s.govde}>{d.metin}</Text>}
          <View style={[s.satir, { alignItems: 'center' }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Anahtar deger={d.aktif} degis={(v) => guncelle(d, { aktif: v })} etiket="Yayında" /><Text style={s.ikinci}>{d.aktif ? 'Yayında' : 'Gizli'}</Text></View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {duzen?.id !== d.id ? <KucukDugme yazi="Düzenle" onPress={() => setDuzen({ id: d.id, metin: d.metin })} /> : null}
              <KucukDugme yazi="Sil" tehlike onPress={() => sil(d)} />
            </View>
          </View>
        </Kart>
      ))}
    </Ekran>
  );
}
