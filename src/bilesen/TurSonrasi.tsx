import AsyncStorage from '@react-native-async-storage/async-storage';
import { Link, router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Linking, Platform, Pressable, Share, Text, View } from 'react-native';
import IlacHatirlatici from './IlacHatirlatici';
import { Dugme, Kart, s } from './ortak';
import { useMisafir } from '../lib/misafir';
import { TurSonrasi, yaklasanTurlar, YaklasanTur } from '../lib/sunucu';
import { R } from '../lib/tema';
import { simdi, tarihYaz } from '../lib/zaman';

// Tur sonrası modu: grup kapandıktan sonra misafir uygulamada kalır.
// Grubun otel, program, bilet ve duyuruları gösterilmez; hatıra, namaz vakitleri, dualar, tesbih ve yaklaşan turlar kalır.
const SITE = 'https://ismailcosarturizm.com.tr/';
const WHATSAPP = '905331980781';
const TESBIH_ANAHTAR = 'tesbih';

function Tesbih() {
  const [n, setN] = useState(0);
  const [hedef, setHedef] = useState(33);
  useEffect(() => { AsyncStorage.getItem(TESBIH_ANAHTAR).then((x) => { if (x) { try { const o = JSON.parse(x); setN(o.n || 0); setHedef(o.hedef || 33); } catch { /* bozuk kayıt */ } } }).catch(() => {}); }, []);
  const kaydet = (yn: number, yh: number) => { setN(yn); setHedef(yh); AsyncStorage.setItem(TESBIH_ANAHTAR, JSON.stringify({ n: yn, hedef: yh })).catch(() => {}); };
  const tur = hedef ? Math.floor(n / hedef) : 0;
  return (
    <Kart etiket="📿 Tesbih">
      <Pressable onPress={() => kaydet(n + 1, hedef)} accessibilityRole="button" accessibilityLabel={`Tesbih: ${n}. Saymak için dokunun`}
        style={{ alignSelf: 'center', width: 150, height: 150, borderRadius: 75, backgroundColor: R.navy, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: R.gold }}>
        <Text style={{ color: R.beyaz, fontSize: 44, fontWeight: '800' }}>{hedef ? n % hedef : n}</Text>
        <Text style={{ color: R.goldl, fontSize: 13 }}>{hedef ? `/ ${hedef}` : 'sınırsız'}{tur ? ` · ${tur} tur` : ''}</Text>
      </Pressable>
      <View style={{ flexDirection: 'row', gap: 6, justifyContent: 'center', flexWrap: 'wrap' }}>
        {[33, 99, 0].map((h) => (
          <Pressable key={h} onPress={() => kaydet(n, h)} accessibilityRole="button" accessibilityState={{ selected: hedef === h }}
            style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, borderWidth: 1.5, borderColor: hedef === h ? R.gold : R.cizgi, backgroundColor: hedef === h ? R.goldp : R.beyaz }}>
            <Text style={{ color: R.navy, fontWeight: '600' }}>{h ? h : 'Sınırsız'}</Text>
          </Pressable>
        ))}
        <Pressable onPress={() => kaydet(0, hedef)} accessibilityRole="button" style={{ paddingHorizontal: 12, paddingVertical: 7 }}>
          <Text style={{ color: R.kirmizi, fontWeight: '600' }}>Sıfırla ({n})</Text>
        </Pressable>
      </View>
    </Kart>
  );
}

function Turlar() {
  const [l, setL] = useState<YaklasanTur[] | null>(null);
  useEffect(() => {
    AsyncStorage.getItem('yaklasan-turlar').then((x) => { if (x) { try { setL((o) => o || JSON.parse(x)); } catch { /* bozuk */ } } }).catch(() => {});
    yaklasanTurlar(simdi(false).tarih).then((x) => { setL(x); AsyncStorage.setItem('yaklasan-turlar', JSON.stringify(x)).catch(() => {}); }).catch(() => setL((o) => o || []));
  }, []);
  if (l && !l.length) return null;
  return (
    <Kart etiket="✈️ Yaklaşan turlarımız">
      {!l ? <Text style={s.ikinci}>Yükleniyor…</Text> : l.map((t) => (
        <Pressable key={t.id} onPress={() => router.push({ pathname: '/sayfa', params: { yol: `tur/${encodeURIComponent(t.id)}.html`, baslik: 'Tur' } })} accessibilityRole="link"
          style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: R.cizgi, gap: 2 }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: R.navy }}>{t.baslik}</Text>
          <Text style={s.ikinci}>{[t.tarih ? tarihYaz(t.tarih) + (t.donus_tarihi ? ' – ' + tarihYaz(t.donus_tarihi) : '') : '', t.sure || ''].filter(Boolean).join(' · ')}  ›</Text>
        </Pressable>
      ))}
      <Dugme yazi="💬 WhatsApp'tan bilgi al" ikincil onPress={() => Linking.openURL(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent('Merhaba, turlarınız hakkında bilgi almak istiyorum.')}`)} />
    </Kart>
  );
}

export function TurSonrasiEkrani({ s: t }: { s: TurSonrasi }) {
  const m = useMisafir();
  const tip = t.tur_turu === 'hac' ? 'hac' : t.tur_turu === 'kultur' ? 'kultur' : 'umre';
  const dilek = tip === 'hac' ? 'Haccınız mebrur olsun' : tip === 'umre' ? 'Umreniz kabul olsun' : 'Bizimle yolculuk ettiğiniz için teşekkür ederiz';
  const ad = (t.kisiler || []).map((x) => String(x || '').trim().split(/\s+/)[0]).filter(Boolean);
  return (
    <>
      <Kart vurgu>
        <Text style={{ color: R.goldl, fontSize: 13, fontWeight: '700' }}>{ad.length ? ad.join(', ') + ' · ' : ''}Yolculuk tamamlandı</Text>
        <Text style={{ color: R.beyaz, fontSize: 22, fontWeight: '800' }}>{dilek} 🤲</Text>
        <Text style={{ color: R.beyaz, fontSize: 14 }}>{t.ad}{t.baslangic ? ` · ${tarihYaz(t.baslangic)}${t.bitis ? ' – ' + tarihYaz(t.bitis) : ''}` : ''}</Text>
        {t.rehber_ad ? <Text style={{ color: R.goldl, fontSize: 13 }}>Rehberiniz: {t.rehber_ad}</Text> : null}
      </Kart>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Link href="/vakitler" asChild>
          <Pressable accessibilityRole="link" style={{ flex: 1, padding: 14, borderRadius: 12, backgroundColor: R.beyaz, borderWidth: 1, borderColor: R.cizgi, gap: 2 }}>
            <Text style={{ fontSize: 22 }}>🕌</Text><Text style={{ fontWeight: '700', color: R.navy }}>Namaz vakitleri</Text><Text style={s.ikinci}>Bulunduğunuz yere göre, kıble pusulası</Text>
          </Pressable>
        </Link>
        {tip !== 'kultur' ? (
          <Link href="/dualar" asChild>
            <Pressable accessibilityRole="link" style={{ flex: 1, padding: 14, borderRadius: 12, backgroundColor: R.beyaz, borderWidth: 1, borderColor: R.cizgi, gap: 2 }}>
              <Text style={{ fontSize: 22 }}>🤲</Text><Text style={{ fontWeight: '700', color: R.navy }}>Dualar</Text><Text style={s.ikinci}>Yolculukta okunan dualar</Text>
            </Pressable>
          </Link>
        ) : null}
      </View>

      <Tesbih />
      <Turlar />
      {Platform.OS !== 'web' ? <IlacHatirlatici /> : null}

      {t.yorum_link ? (
        <Kart etiket="⭐ Yolculuğunuzu değerlendirin">
          <Text style={s.govde}>Görüşleriniz bizim için değerli. Birkaç cümlelik yorumunuz, sonraki misafirlerimize yol gösterir.</Text>
          <Dugme yazi="Yorum yaz" onPress={() => Linking.openURL(t.yorum_link!)} />
        </Kart>
      ) : null}

      <Kart etiket="💌 Tanıdıklarınıza önerin">
        <Text style={s.govde}>Yolculuğumuzu beğendiyseniz sitemizi yakınlarınızla paylaşabilirsiniz.</Text>
        <Dugme yazi="Paylaş" ikincil onPress={() => Share.share({ message: `İsmail Coşar Turizm ile yolculuk ettim. Turları için: ${SITE}` }).catch(() => {})} />
      </Kart>

      <Dugme yazi="Yeni bir grupla giriş yap" ikincil onPress={() => m.cikis()} />
    </>
  );
}
