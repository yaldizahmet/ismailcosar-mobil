import { router } from 'expo-router';
import { Text } from 'react-native';
import { Dugme, Ekran, Kart, s } from '../../bilesen/ortak';

// Yönetici bölümü: admin panelindeki ekranlar buraya taşınacak (Supabase oturumu + admin rolü).
export default function Yonetici() {
  return (
    <Ekran baslik="Yönetici" alt="İsmail Coşar Turizm yönetim paneli">
      <Kart etiket="Hazırlanıyor">
        <Text style={s.govde}>Yönetici bölümü (başvurular, gruplar, katılımcılar, duyurular, finans) bir sonraki sürümde bu ekrana gelecek. Şimdilik bilgisayardaki admin panelini kullanın.</Text>
      </Kart>
      <Dugme yazi="Geri dön" ikincil onPress={() => router.back()} />
    </Ekran>
  );
}
