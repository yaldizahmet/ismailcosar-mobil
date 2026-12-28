import { router } from 'expo-router';
import React, { useState } from 'react';
import { Text } from 'react-native';
import { Dugme, Ekran, Kart, s } from '../../../bilesen/ortak';
import { MenuSatiri } from '../../../bilesen/yonetim';
import { useOturum } from '../../../lib/oturum';
import { R } from '../../../lib/tema';
import { yedekAl } from '../../../lib/yedek';
import { bildir, hataYazi, onayla } from '../../../lib/yonetim';

export default function Diger() {
  const o = useOturum();
  const admin = o.rol === 'admin';
  const [yedekDurum, setYedekDurum] = useState('');
  async function yedek() {
    setYedekDurum('Hazırlanıyor…');
    try {
      const r = await yedekAl((t) => setYedekDurum('Okunuyor: ' + t));
      bildir(r.sorun.length ? `Yedek hazır ama okunamayan tablolar var: ${r.sorun.join(', ')}` : `Yedek hazır: ${r.say} kayıt (${r.ad})`);
    } catch (e) { bildir('Yedek alınamadı: ' + hataYazi(e)); }
    setYedekDurum('');
  }
  async function cik() {
    if (await onayla('Çıkış yapılsın mı?', 'Yeniden girmek için şifreniz gerekir.', 'Çıkış yap')) { await o.cikis(); router.replace('/yonetici'); }
  }
  return (
    <Ekran baslik={admin ? 'Diğer' : 'Hesap'} alt={`👤 ${o.ad} · ${admin ? 'Yönetici' : 'Rehber'}`}>
      {admin ? (
        <>
          <Kart etiket="Grup yönetimi">
            <MenuSatiri ikon="🧑‍🤝‍🧑" baslik="Müşteriler" alt="Arama, düzenleme, doğum günleri" onPress={() => router.push('/yonetici/musteriler')} />
            <MenuSatiri ikon="🧭" baslik="Rehber hesapları" alt="Rehber girişleri ve grupları" onPress={() => router.push('/yonetici/rehberler')} />
            <MenuSatiri ikon="🗺️" baslik="Şehir rehberi" alt="Kültür turları: gezilecek yerler, yeme-içme" onPress={() => router.push('/yonetici/sehir-rehberi')} />
            <MenuSatiri ikon="🧠" baslik="Bilgi yarışması" alt="Sorular ve grup sıralaması" onPress={() => router.push('/yonetici/sorular')} />
            <MenuSatiri ikon="🤲" baslik="Dualar" alt="Misafir uygulamasındaki dualar (taslak/yayın)" onPress={() => router.push('/yonetici/dualar')} />
          </Kart>
          {o.finans ? (
            <Kart etiket="Finans">
              <MenuSatiri ikon="💰" baslik="Finans ve Maliyet" alt="Maliyet, teklif, tahsilat, raporlar" onPress={() => router.push('/yonetici/finans')} />
            </Kart>
          ) : null}
          <Kart etiket="Site yönetimi">
            <MenuSatiri ikon="📋" baslik="Turlar" alt="Yeni tur, düzenle, kopyala, duyur" onPress={() => router.push('/yonetici/turlar')} />
            <MenuSatiri ikon="📢" baslik="Site duyuruları" alt="Sitedeki duyuru bandı" onPress={() => router.push('/yonetici/site-duyurular')} />
            <MenuSatiri ikon="💬" baslik="Yorumlar" alt="Misafir yorumları ekle, düzenle, yayınla" onPress={() => router.push('/yonetici/yorumlar')} />
            <MenuSatiri ikon="📊" baslik="Ziyaretçiler" alt="Hangi sayfaya kaç kişi, nereden" onPress={() => router.push('/yonetici/ziyaretciler')} />
          </Kart>
          <Kart etiket="💾 Yedek">
            <Text style={s.ikinci}>Tüm kayıtlar (müşteriler, gruplar, turlar, başvurular…) tek dosya olarak hazırlanır; telefonunuza ya da Drive'a kaydedin. Kişisel bilgi içerir; kimseyle paylaşmayın.</Text>
            <Dugme yazi={yedekDurum || '💾 Yedek al'} onPress={yedek} yukleniyor={!!yedekDurum} />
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
