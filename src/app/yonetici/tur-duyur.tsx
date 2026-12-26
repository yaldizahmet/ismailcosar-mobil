import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Linking, ScrollView, Text, View } from 'react-native';
import { FAlan } from '../../bilesen/form';
import { Bos, Ekran, Kart, s } from '../../bilesen/ortak';
import { Arama, Hata, KucukDugme, Yukleniyor } from '../../bilesen/yonetim';
import { oku, yaz } from '../../lib/depo';
import { R } from '../../lib/tema';
import { adNorm } from '../../lib/katilimci';
import { al, bildir, Musteri, sb, Tur, turPaylasimLinki, turTarihYaz, useVeri, waNumara } from '../../lib/yonetim';

type V = { tur: Tur & { donus_tarihi?: string | null }; liste: { m: Musteri; gruplar: string[] }[]; kafAd: Record<string, string>; toplam: number; izinsiz: number; telsiz: number; giden: string[] };

// Turu eski müşterilere duyur: ileti izni olanlara tek tek WhatsApp (hazır mesajla). Otomatik gönderim yoktur. (web: turDuyur)
export default function TurDuyur() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [mesaj, setMesaj] = useState<string | null>(null);
  const [ara, setAra] = useState('');
  const [filtre, setFiltre] = useState('');
  const { veri: v, setVeri, hata } = useVeri<V>(async () => {
    const [{ data: tur }, mus, kat, kaf] = await Promise.all([
      sb.from('turlar').select('*').eq('id', id).single(), al<Musteri[]>(sb.from('musteriler').select('*')),
      al<{ musteri_id: string; kafile_id: string }[]>(sb.from('kafile_katilimcilar').select('musteri_id,kafile_id')), al<{ id: string; ad: string }[]>(sb.from('kafileler').select('id,ad'))]);
    if (!tur) throw new Error('Tur okunamadı');
    const kafAd: Record<string, string> = {}; kaf.forEach((k) => { kafAd[k.id] = k.ad; });
    const gr: Record<string, string[]> = {}; kat.forEach((k) => (gr[k.musteri_id] = gr[k.musteri_id] || []).push(k.kafile_id));
    return { tur: tur as V['tur'], kafAd, toplam: mus.length, izinsiz: mus.filter((m) => !m.ileti_izni).length, telsiz: mus.filter((m) => m.ileti_izni && !waNumara(m.telefon)).length,
      liste: mus.filter((m) => m.ileti_izni && waNumara(m.telefon)).map((m) => ({ m, gruplar: gr[m.id] || [] })).sort((a, b) => a.m.ad.localeCompare(b.m.ad, 'tr')),
      giden: await oku<string[]>('tur-duyuru:' + id, []) };
  }, [id]);
  const geri = () => router.back();
  if (!v) return <Ekran baslik="Turu duyur" geri={geri}>{hata ? <Hata yazi={hata} /> : <Yukleniyor />}</Ekran>;
  const t = v.tur;
  const msj = mesaj ?? 'Sayın {ad}, yeni turumuzu duyurmak isteriz:\n\n*' + t.baslik + '*\n📅 ' + turTarihYaz(t.tarih) + (t.donus_tarihi ? ' – ' + turTarihYaz(t.donus_tarihi) : '') +
    '\n\nAyrıntılar: ' + turPaylasimLinki(t.id) + '\n\nİsmail Coşar Turizm\n(Bu tür duyuruları almak istemezseniz yazmanız yeterlidir.)';
  const n = adNorm(ara);
  const gor = v.liste.filter((x) => (!filtre || x.gruplar.includes(filtre)) && (!n || adNorm(x.m.ad).includes(n)));
  const kalan = gor.filter((x) => !v.giden.includes(x.m.id)), giden = gor.filter((x) => v.giden.includes(x.m.id));
  const kullanilan = Array.from(new Set(v.liste.flatMap((x) => x.gruplar))).filter((k) => v.kafAd[k]);

  async function gonder(mid: string) {
    if (!v) return;
    const x = v.liste.find((y) => y.m.id === mid); if (!x) return;
    if (!msj.trim()) { bildir('Mesaj boş.'); return; }
    Linking.openURL('https://wa.me/' + waNumara(x.m.telefon) + '?text=' + encodeURIComponent(msj.replace(/\{ad\}/g, x.m.ad)));
    const g = v.giden.includes(mid) ? v.giden : [...v.giden, mid];
    await yaz('tur-duyuru:' + id, g); setVeri({ ...v, giden: g });
  }
  const satir = (x: V['liste'][0], gitti: boolean) => (
    <View key={x.m.id} style={[s.satir, { alignItems: 'center', paddingVertical: 9, borderTopWidth: 1, borderTopColor: R.cizgi, opacity: gitti ? 0.6 : 1 }]}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '700', color: R.navy }}>{x.m.ad}</Text>
        {x.gruplar.length ? <Text style={{ fontSize: 12, color: R.soluk }} numberOfLines={1}>{x.gruplar.map((k) => v.kafAd[k]).filter(Boolean).join(', ')}</Text> : null}
      </View>
      <KucukDugme yazi={gitti ? '✓ Tekrar' : '💬 Gönder'} renk={gitti ? undefined : '#25D366'} onPress={() => gonder(x.m.id)} />
    </View>
  );
  return (
    <Ekran baslik="Turu duyur" alt={`${t.icon || ''} ${t.baslik}`} geri={geri}>
      <Kart etiket="🔗 Paylaşım bağlantısı">
        <Text style={s.ikinci}>WhatsApp ve Instagram'da turun fotoğrafı ve adıyla görünür.</Text>
        <Text style={{ fontSize: 13, color: R.navy }} selectable>{turPaylasimLinki(t.id)}</Text>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <KucukDugme yazi="📋 Kopyala" onPress={async () => { await Clipboard.setStringAsync(turPaylasimLinki(t.id)); bildir('Kopyalandı.'); }} />
          <KucukDugme yazi="📋 Instagram için" onPress={async () => { await Clipboard.setStringAsync(turPaylasimLinki(t.id, 'instagram')); bildir('Kopyalandı.'); }} />
        </View>
      </Kart>
      <Kart>
        <FAlan etiket="Mesaj ({ad} yazan yere kişinin adı gelir)" cok value={msj} onChangeText={setMesaj} style={{ minHeight: 190 }} />
        <Text style={{ fontSize: 12.5, color: R.soluk, lineHeight: 18 }}>Mesajlar otomatik gitmez: her kişi için butona basınca WhatsApp hazır mesajla açılır, siz “Gönder”e basarsınız. Yalnız ileti izni olan ve telefonu kayıtlı müşteriler listelenir{v.izinsiz || v.telsiz ? ` (${v.toplam} müşteriden ${v.izinsiz} kişi izinsiz, ${v.telsiz} kişi telefonsuz)` : ''}.</Text>
      </Kart>
      <Kart etiket={`${v.liste.length} kişi · ${v.liste.filter((x) => v.giden.includes(x.m.id)).length} gönderildi`}>
        <Arama deger={ara} degis={setAra} ipucu="İsim ara" />
        {kullanilan.length ? (
          <ScrollView horizontal contentContainerStyle={{ gap: 6 }}>
            <KucukDugme yazi="Tüm müşteriler" renk={!filtre ? R.navy : undefined} onPress={() => setFiltre('')} />
            {kullanilan.map((k) => <KucukDugme key={k} yazi={v.kafAd[k]} renk={filtre === k ? R.navy : undefined} onPress={() => setFiltre(k)} />)}
          </ScrollView>
        ) : null}
        {kalan.map((x) => satir(x, false))}{giden.map((x) => satir(x, true))}
        {!gor.length ? <Bos yazi="Bu seçime uyan müşteri yok." /> : null}
      </Kart>
    </Ekran>
  );
}
