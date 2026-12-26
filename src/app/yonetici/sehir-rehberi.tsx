import { router } from 'expo-router';
import React, { useState } from 'react';
import { Linking, ScrollView, Text, View } from 'react-native';
import { FAlan, FSecim } from '../../bilesen/form';
import { Bos, Dugme, Ekran, Kart, s } from '../../bilesen/ortak';
import { Anahtar, Hata, KucukDugme, Rozet, Yukleniyor } from '../../bilesen/yonetim';
import { R } from '../../lib/tema';
import { al, bildir, hataYazi, koordinatOku, onayla, otelKoordinat, sb, useVeri } from '../../lib/yonetim';

type M = { id?: number; sehir: string; diger_adlar: string[]; tur: string; ad: string; aciklama: string | null; harita: string | null; yayinda: boolean; sira: number; lat?: number | null; lng?: number | null; konum_kaynak?: string | null };
const TUR: Record<string, string> = { gezi: '📍 Gezilecek yerler', yemek: '🍽️ Yeme-içme' };
const srHarita = (ad: string, sehir: string) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(ad + ' ' + sehir);
const konumYazi = (x: M) => (x.lat != null ? '📍 Uygulama haritasında' + (x.konum_kaynak === 'elle' ? ' (elle)' : '') : x.konum_kaynak === 'bulunamadi' ? '⚠️ Konum bulunamadı – haritada çıkmaz' : '⏳ Konum henüz yok');

// Şehir rehberi — kültür turlarında misafirin Rehber ekranındaki mekanlar (web: renderSehirRehberi / sehirMekanKaydet)
export default function SehirRehberi() {
  const [sehir, setSehir] = useState('');
  const [d, setD] = useState<(M & { konumYazi: string; digerYazi: string }) | null>(null);
  const [bekle, setBekle] = useState(false);
  const { veri: liste, setVeri, hata, yenile, yukleniyor } = useVeri<M[]>(() => al<M[]>(sb.from('sehir_rehberi').select('*').order('sira', { ascending: false })));
  const geri = () => router.back();
  if (!liste) return <Ekran baslik="Şehir rehberi" geri={geri}>{hata ? <Hata yazi={hata} tekrar={yenile} /> : <Yukleniyor />}</Ekran>;
  const sehirler = Array.from(new Set(liste.map((x) => x.sehir))).sort((a, b) => a.localeCompare(b, 'tr'));
  const sec = sehirler.includes(sehir) ? sehir : sehirler[0] || '';
  const l = liste.filter((x) => x.sehir === sec).sort((a, b) => b.sira - a.sira);
  const taslak = l.filter((x) => !x.yayinda).length;

  function ac(x: M | null) {
    const ornek = liste?.find((y) => y.sehir === sec);
    const m: M = x || { sehir: sec, diger_adlar: ornek?.diger_adlar || [], tur: 'gezi', ad: '', aciklama: '', harita: '', yayinda: false, sira: 0 };
    setD({ ...m, konumYazi: m.lat != null ? m.lat + ', ' + m.lng : '', digerYazi: (m.diger_adlar || []).join(', ') });
  }
  async function kaydet() {
    if (!d || !liste) return;
    const k: Record<string, unknown> = { sehir: d.sehir.trim(), diger_adlar: d.digerYazi.split(',').map((x) => x.trim()).filter(Boolean), tur: d.tur, ad: d.ad.trim(), aciklama: (d.aciklama || '').trim() || null, harita: (d.harita || '').trim() || null, yayinda: d.yayinda };
    if (String(k.sehir).length < 2 || String(k.ad).length < 2) { bildir('Şehir ve mekan adı gerekli.'); return; }
    if (k.harita && !/^https:\/\//.test(String(k.harita))) { bildir('Harita bağlantısı https:// ile başlamalı.'); return; }
    const kb = d.konumYazi.trim(), eski = d.lat != null ? d.lat + ', ' + d.lng : '';
    let uyari = '';
    setBekle(true);
    if (kb) {
      const c = koordinatOku(kb);
      if (!c) { setBekle(false); bildir('Konum “enlem, boylam” biçiminde olmalı (ör. 43.8597, 18.4313).'); return; }
      if (kb !== eski) Object.assign(k, { lat: c.lat, lng: c.lng, konum_kaynak: 'elle' });
    } else if (eski) Object.assign(k, { lat: null, lng: null, konum_kaynak: 'bulunamadi' });
    else if (k.harita && k.harita !== d.harita && !/\/maps\/search\//.test(String(k.harita))) {
      try {
        const { data: c, error: e } = await sb.functions.invoke('konum-bul', { body: { islem: 'link', url: k.harita } });
        const kk = !e && c ? otelKoordinat(c) : null;
        if (kk) Object.assign(k, { lat: kk.lat, lng: kk.lng, konum_kaynak: 'otomatik' }); else uyari = 'Bağlantıdan konum bulunamadı, haritada çıkmaz.';
      } catch { uyari = 'Bağlantıdan konum bulunamadı, haritada çıkmaz.'; }
    }
    if (!k.harita) k.harita = srHarita(String(k.ad), String(k.sehir));
    if (!d.id) k.sira = Math.min(0, ...liste.filter((x) => x.sehir === k.sehir).map((x) => x.sira)) - 1;
    const { error } = d.id ? await sb.from('sehir_rehberi').update(k).eq('id', d.id) : await sb.from('sehir_rehberi').insert(k);
    if (error) { setBekle(false); bildir(hataYazi(error)); return; }
    // Aynı şehrin diğer adları tüm mekanlarda aynı olsun
    if (liste.some((x) => x.sehir === k.sehir && x.id !== d.id && JSON.stringify(x.diger_adlar || []) !== JSON.stringify(k.diger_adlar))) await sb.from('sehir_rehberi').update({ diger_adlar: k.diger_adlar }).eq('sehir', k.sehir);
    setBekle(false); if (uyari) bildir('Kaydedildi. ' + uyari);
    setSehir(String(k.sehir)); setD(null); yenile();
  }
  async function yayin(x: M, y: boolean) {
    const { error } = await sb.from('sehir_rehberi').update({ yayinda: y }).eq('id', x.id);
    if (error) bildir(hataYazi(error)); else setVeri((liste || []).map((z) => (z.id === x.id ? { ...z, yayinda: y } : z)));
  }
  async function topluYayin(y: boolean) {
    if (!(await onayla('Emin misiniz?', `${sec} şehrindeki tüm mekanlar ${y ? 'yayınlansın' : 'taslağa alınsın'}.`, y ? 'Yayınla' : 'Taslağa al'))) return;
    const { error } = await sb.from('sehir_rehberi').update({ yayinda: y }).eq('sehir', sec);
    if (error) bildir(hataYazi(error)); else setVeri((liste || []).map((z) => (z.sehir === sec ? { ...z, yayinda: y } : z)));
  }
  async function sil(x: M) {
    if (!(await onayla('Mekan silinsin mi?', x.ad))) return;
    const { error } = await sb.from('sehir_rehberi').delete().eq('id', x.id);
    if (error) bildir(hataYazi(error)); else setVeri((liste || []).filter((z) => z.id !== x.id));
  }

  if (d) {
    return (
      <Ekran baslik={d.id ? 'Mekanı düzenle' : 'Yeni mekan'} geri={() => setD(null)}>
        <Kart>
          <FAlan etiket="Şehir" value={d.sehir} onChangeText={(x) => setD({ ...d, sehir: x })} placeholder="Ör. Saraybosna" autoCapitalize="words" />
          {sehirler.length ? <ScrollView horizontal contentContainerStyle={{ gap: 6 }}>{sehirler.map((x) => <KucukDugme key={x} yazi={x} renk={d.sehir === x ? R.navy : undefined} onPress={() => setD({ ...d, sehir: x })} />)}</ScrollView> : null}
          <FAlan etiket="Şehrin diğer adları (virgülle)" value={d.digerYazi} onChangeText={(x) => setD({ ...d, digerYazi: x })} placeholder="Sarajevo, Bosna" ipucu="Grupta otel şehri bu adlardan biriyle yazılmışsa da eşleşir." />
          <FSecim etiket="Tür" deger={d.tur} degis={(x) => setD({ ...d, tur: x })} secenekler={Object.entries(TUR) as [string, string][]} />
          <FAlan etiket="Mekan adı" value={d.ad} onChangeText={(x) => setD({ ...d, ad: x })} />
          <FAlan etiket="Kısa açıklama" value={d.aciklama || ''} onChangeText={(x) => setD({ ...d, aciklama: x })} placeholder="Ne ile bilinir, ipucu" />
          <FAlan etiket="Harita bağlantısı" value={d.harita || ''} onChangeText={(x) => setD({ ...d, harita: x })} placeholder="https://maps.app.goo.gl/..." autoCapitalize="none" keyboardType="url" ipucu="Boş bırakılırsa ad + şehirle Google Haritalar araması." />
          <FAlan etiket="Uygulama haritasındaki yeri (enlem, boylam)" value={d.konumYazi} onChangeText={(x) => setD({ ...d, konumYazi: x })} placeholder="43.8597, 18.4313" keyboardType="numbers-and-punctuation" ipucu="Boşsa harita bağlantısından bulunmaya çalışılır. Google Haritalar'da yere uzun basınca çıkar." />
          <View style={[s.satir, { alignItems: 'center' }]}><Text style={s.govde}>Yayında (uygulamada görünsün)</Text><Anahtar deger={d.yayinda} degis={(x) => setD({ ...d, yayinda: x })} etiket="Yayında" /></View>
        </Kart>
        <Dugme yazi="💾 Kaydet" onPress={kaydet} yukleniyor={bekle} />
        <Dugme yazi="Vazgeç" ikincil onPress={() => setD(null)} />
      </Ekran>
    );
  }
  const ornek = l[0];
  return (
    <Ekran baslik="Şehir rehberi" alt="Kültür turlarında misafirin Rehber ekranı" geri={geri} yenile={yenile} yenileniyor={yukleniyor}
      sag={<KucukDugme yazi="➕ Mekan" renk={R.gold} onPress={() => ac(null)} />}>
      <Text style={s.ikinci}>Grubun otel şehirlerine göre gezilecek yerler ve yeme-içme mekanları çıkar. Taslaklar uygulamada görünmez; kontrol ettiklerinizi “Yayınla” ile açın.</Text>
      {sehirler.length ? (
        <ScrollView horizontal contentContainerStyle={{ gap: 6 }}>
          {sehirler.map((x) => { const k = liste.filter((y) => y.sehir === x), t = k.filter((y) => !y.yayinda).length; return <KucukDugme key={x} yazi={`${x} (${k.length}${t ? ', ' + t + ' taslak' : ''})`} renk={x === sec ? R.gold : undefined} onPress={() => setSehir(x)} />; })}
        </ScrollView>
      ) : null}
      {ornek?.diger_adlar?.length ? <Text style={{ fontSize: 12, color: R.soluk }}>Eşleşen adlar: {[sec, ...ornek.diger_adlar].join(', ')}</Text> : null}
      {l.length ? (
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {taslak ? <KucukDugme yazi="✅ Bu şehrin tümünü yayınla" renk={R.yesil} onPress={() => topluYayin(true)} /> : null}
          <KucukDugme yazi="Tümünü taslağa al" onPress={() => topluYayin(false)} />
        </View>
      ) : null}
      {!sehirler.length ? <Bos yazi="Henüz mekan yok. “Mekan” ile başlayın." /> : (['gezi', 'yemek'] as const).map((t) => {
        const k = l.filter((x) => x.tur === t);
        return (
          <Kart key={t} etiket={`${TUR[t]} (${k.length})`}>
            {!k.length ? <Text style={s.ikinci}>Yok</Text> : k.map((x, i) => (
              <View key={x.id} style={{ gap: 4, paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderTopColor: R.cizgi }}>
                <View style={[s.satir, { alignItems: 'center' }]}><Text style={{ fontWeight: '700', fontSize: 15, color: R.navy, flex: 1 }}>{x.ad}</Text><Rozet yazi={x.yayinda ? 'Yayında' : 'Taslak'} renk={x.yayinda ? R.yesil : R.kirmizi} /></View>
                {x.aciklama ? <Text style={s.ikinci}>{x.aciklama}</Text> : null}
                <Text style={{ fontSize: 12, color: x.lat != null ? R.yesil : x.konum_kaynak === 'bulunamadi' ? R.kirmizi : R.soluk }}>{konumYazi(x)}</Text>
                <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                  <KucukDugme yazi={x.yayinda ? 'Taslağa al' : 'Yayınla'} renk={x.yayinda ? undefined : R.gold} onPress={() => yayin(x, !x.yayinda)} />
                  <KucukDugme yazi="Düzenle" onPress={() => ac(x)} />
                  <KucukDugme yazi="🗺️" onPress={() => Linking.openURL(x.harita || srHarita(x.ad, x.sehir))} />
                  <KucukDugme yazi="Sil" tehlike onPress={() => sil(x)} />
                </View>
              </View>
            ))}
          </Kart>
        );
      })}
    </Ekran>
  );
}
