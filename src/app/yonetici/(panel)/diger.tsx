import { router } from 'expo-router';
import React from 'react';
import { Linking, Text } from 'react-native';
import { Dugme, Ekran, Kart, s } from '../../../bilesen/ortak';
import { MenuSatiri } from '../../../bilesen/yonetim';
import { useOturum } from '../../../lib/oturum';
import { R } from '../../../lib/tema';
import { onayla, SITE } from '../../../lib/yonetim';

export default function Diger() {
  const o = useOturum();
  const admin = o.rol === 'admin';
  async function cik() {
    if (await onayla('Çıkış yapılsın mı?', 'Yeniden girmek için şifreniz gerekir.', 'Çıkış yap')) { await o.cikis(); router.replace('/yonetici'); }
  }
  return (
    <Ekran baslik={admin ? 'Diğer' : 'Hesap'} alt={`👤 ${o.ad} · ${admin ? 'Yönetici' : 'Rehber'}`}>
      {admin ? (
        <>
          <Kart etiket="Grup yönetimi">
            <MenuSatiri ikon="🧑‍🤝‍🧑" baslik="Müşteriler" alt="Arama, iletişim, doğum günleri" onPress={() => router.push('/yonetici/musteriler')} />
          </Kart>
          <Kart etiket="Site yönetimi">
            <MenuSatiri ikon="📋" baslik="Turlar" alt="Yayında / öne çıkan" onPress={() => router.push('/yonetici/turlar')} />
            <MenuSatiri ikon="📢" baslik="Site duyuruları" alt="Sitedeki duyuru bandı" onPress={() => router.push('/yonetici/site-duyurular')} />
            <MenuSatiri ikon="💬" baslik="Yorumlar" alt="Misafir yorumları, yayına alma" onPress={() => router.push('/yonetici/yorumlar')} />
          </Kart>
          {o.finans ? (
            <Kart etiket="Finans">
              <MenuSatiri ikon="💰" baslik="Finans ve Maliyet" alt="Web panelinde açılır" onPress={() => Linking.openURL(SITE + 'admin-finans.html')} />
            </Kart>
          ) : null}
          <Kart etiket="Web paneli">
            <Text style={s.ikinci}>Yeni grup ve tur açma, program/otel düzenleme, katılımcı aktarma, şehir rehberi, soru bankası, rehber hesapları ve yedek şimdilik bilgisayardaki panelde.</Text>
            <MenuSatiri ikon="🖥️" baslik="Web panelini aç" onPress={() => Linking.openURL(SITE + 'admin.html')} />
          </Kart>
        </>
      ) : (
        <Kart><Text style={s.govde}>Rehber hesabıyla size atanan grupların katılımcı ve oda listelerini görebilirsiniz.</Text></Kart>
      )}
      <Dugme yazi="Çıkış yap" ikincil onPress={cik} />
      <Text style={{ fontSize: 12, color: R.soluk, textAlign: 'center' }}>{o.eposta}{'\n'}30 dakika kullanılmazsa oturum kendiliğinden kapanır.</Text>
    </Ekran>
  );
}
