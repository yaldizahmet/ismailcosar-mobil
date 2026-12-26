import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Bos, Ekran, Kart, s } from '../../../bilesen/ortak';
import { Arama, Cip, CipSirasi, Hata, IletisimSirasi, KucukDugme, Rozet, Yukleniyor } from '../../../bilesen/yonetim';
import { R } from '../../../lib/tema';
import { al, Basvuru, bildir, DURUMLAR, epostaGecerli, FORM_AD, hataYazi, onayla, onceYazi, sb, trZaman, useVeri } from '../../../lib/yonetim';

const GIZLI = ['form-name', 'program', 'paket', 'tur', 'adsoyad', 'ad-soyad', 'ad', 'soyad', 'telefon', 'eposta', 'hizmet', 'kisi-sayisi', 'kisi', 'mesaj'];
const ETIKET: Record<string, string> = { 'tercih-tarih': 'Tercih edilen tarih', kvkk_onay: 'KVKK onayı', spam_nedeni: 'Spam nedeni' };

export default function Basvurular() {
  const [filtre, setFiltre] = useState('hepsi');
  const [ara, setAra] = useState('');
  const [acik, setAcik] = useState<number | null>(null);
  const { veri, setVeri, hata, yukleniyor, yenile } = useVeri<Basvuru[]>(() => {
    let q = sb.from('basvurular').select('*').order('created_at', { ascending: false }).limit(200);
    q = filtre === 'hepsi' ? q.neq('durum', 'spam') : q.eq('durum', filtre); // spam yalnız kendi sekmesinde
    return al<Basvuru[]>(q);
  }, [filtre]);

  async function durum(b: Basvuru, d: string) {
    const eski = veri;
    setVeri((veri || []).map((x) => (x.id === b.id ? { ...x, durum: d } : x)));
    const { error } = await sb.from('basvurular').update({ durum: d }).eq('id', b.id);
    if (error) { setVeri(eski); bildir('Güncellenemedi: ' + hataYazi(error)); }
  }
  async function sil(b: Basvuru) {
    if (!(await onayla('Başvuru silinsin mi?', `${b.ad_soyad || 'Bu başvuru'} kalıcı olarak silinecek. Geri alınamaz.`))) return;
    const { error } = await sb.from('basvurular').delete().eq('id', b.id);
    if (error) bildir('Silinemedi: ' + hataYazi(error)); else setVeri((veri || []).filter((x) => x.id !== b.id));
  }

  const n = ara.trim().toLocaleLowerCase('tr');
  const liste = (veri || []).filter((b) => !n || [b.ad_soyad, b.telefon, b.program, b.mesaj, b.eposta].some((x) => (x || '').toLocaleLowerCase('tr').includes(n)));

  return (
    <Ekran baslik="Başvurular" alt="Siteden gelen formlar" yenile={yenile} yenileniyor={yukleniyor}>
      <CipSirasi>
        <Cip yazi="Tümü" secili={filtre === 'hepsi'} onPress={() => setFiltre('hepsi')} />
        {DURUMLAR.map(([k, ad, renk]) => <Cip key={k} yazi={ad} secili={filtre === k} renk={renk} onPress={() => setFiltre(k)} />)}
      </CipSirasi>
      <Arama deger={ara} degis={setAra} ipucu="İsim, telefon, program ara…" />
      {filtre === 'spam' ? <Text style={s.ikinci}>Telefonu geçersiz ya da mesajında bağlantı olan başvurular otomatik buraya düşer. Gerçek bir misafirse durumunu değiştirin.</Text> : null}
      {hata ? <Hata yazi={hata} tekrar={yenile} /> : null}
      {!veri ? (hata ? null : <Yukleniyor />) : !liste.length ? <Bos yazi="Bu listede başvuru yok." /> : liste.map((b) => {
        const d = DURUMLAR.find((x) => x[0] === b.durum) || DURUMLAR[0];
        const ekstra = Object.entries(b.veri || {}).filter(([k, v]) => !GIZLI.includes(k) && v);
        const ac = acik === b.id;
        return (
          <Kart key={b.id} style={{ borderLeftWidth: 5, borderLeftColor: d[2] }}>
            <View style={s.satir}>
              <Text style={{ fontSize: 12, color: R.soluk, flex: 1 }}>{trZaman(b.created_at)} · {onceYazi(b.created_at)}</Text>
              <Rozet yazi={d[1]} renk={d[2]} />
            </View>
            <Text style={{ fontSize: 18, fontWeight: '800', color: R.navy }} onPress={() => setAcik(ac ? null : b.id)}>{b.ad_soyad || '(isim yok)'}</Text>
            <Text style={{ color: R.altinYazi, fontWeight: '600' }}>{b.program || FORM_AD[b.form || ''] || b.form || 'Form'}</Text>
            <Text style={s.ikinci}>
              {[b.telefon && '📞 ' + b.telefon, b.hizmet && '🏷 ' + b.hizmet, b.kisi_sayisi && '👥 ' + b.kisi_sayisi + (/^\d+$/.test(b.kisi_sayisi) ? ' kişi' : '')].filter(Boolean).join('   ')}
            </Text>
            {b.mesaj ? <Text style={{ backgroundColor: '#f6f4ee', borderRadius: 10, padding: 10, fontSize: 14.5, color: R.yazi }} numberOfLines={ac ? undefined : 3} onPress={() => setAcik(ac ? null : b.id)}>{b.mesaj}</Text> : null}
            {ac && b.eposta ? <Text style={s.ikinci}>✉️ {b.eposta}</Text> : null}
            {ac ? ekstra.map(([k, v]) => <Text key={k} style={s.ikinci}>• {ETIKET[k] || k}: {String(v)}</Text>) : null}
            {b.durum !== 'spam' ? <IletisimSirasi tel={b.telefon} eposta={epostaGecerli(b.eposta) ? b.eposta : null} /> : null}
            <Text style={[s.etiket, { marginTop: 4 }]}>Durum</Text>
            <CipSirasi>{DURUMLAR.map(([k, ad, renk]) => <Cip key={k} yazi={ad} secili={b.durum === k} renk={renk} onPress={() => durum(b, k)} />)}</CipSirasi>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
              <KucukDugme yazi={ac ? 'Daha az' : 'Ayrıntılar'} onPress={() => setAcik(ac ? null : b.id)} />
              <KucukDugme yazi="Sil" tehlike onPress={() => sil(b)} />
            </View>
          </Kart>
        );
      })}
    </Ekran>
  );
}
