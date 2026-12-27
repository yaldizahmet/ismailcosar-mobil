import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';
import { R } from '../lib/tema';
import { KABE } from '../lib/zaman';
import { Dugme, Kart, s } from './ortak';

// Kıble pusulası (web misafir uygulamasındaki hesabın aynısı): konumdan Kâbe yönü + telefonun pusulası
function kibleAcisi(enlem: number, boylam: number) {
  const D = Math.PI / 180, f1 = enlem * D, f2 = KABE.enlem * D, dl = (KABE.boylam - boylam) * D;
  const aci = (Math.atan2(Math.sin(dl), Math.cos(f1) * Math.tan(f2) - Math.sin(f1) * Math.cos(dl)) / D + 360) % 360;
  const mesafe = 6371 * Math.acos(Math.min(1, Math.sin(f1) * Math.sin(f2) + Math.cos(f1) * Math.cos(f2) * Math.cos(dl)));
  return { aci, mesafe };
}

export default function Kible() {
  const [durum, setDurum] = useState<'bos' | 'aliniyor' | 'hata' | 'hazir'>('bos');
  const [hata, setHata] = useState('');
  const [k, setK] = useState<{ aci: number; mesafe: number } | null>(null);
  const [yon, setYon] = useState<number | null>(null);
  const [ayar, setAyar] = useState(3);
  const abone = useRef<Location.LocationSubscription | null>(null);

  useEffect(() => () => { abone.current?.remove(); }, []);

  async function baslat() {
    setDurum('aliniyor'); setHata('');
    try {
      const izin = await Location.requestForegroundPermissionsAsync();
      if (!izin.granted) { setHata('Kıble yönü için konum izni gerekiyor. Telefon ayarlarından izin verebilirsiniz.'); setDurum('hata'); return; }
      const p = (await Location.getLastKnownPositionAsync()) || (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
      if (!p) { setHata('Konum alınamadı. Açık alanda tekrar deneyin.'); setDurum('hata'); return; }
      setK(kibleAcisi(p.coords.latitude, p.coords.longitude));
      setDurum('hazir');
      abone.current?.remove();
      abone.current = await Location.watchHeadingAsync((h) => {
        const d = h.trueHeading >= 0 ? h.trueHeading : h.magHeading;
        setYon(d); setAyar(h.accuracy);
      });
    } catch { setHata('Pusula başlatılamadı.'); setDurum('hata'); }
  }

  const don = k ? (yon == null ? k.aci : k.aci - yon) : 0;
  const hizali = k && yon != null && Math.abs(((don % 360) + 540) % 360 - 180) < 5;

  return (
    <Kart etiket="🧭 Kıble yönü" vurgu>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <Svg width={120} height={120} viewBox="0 0 96 96">
          <Circle cx={48} cy={48} r={44} fill="#132d52" stroke={hizali ? R.gold : '#3a5480'} strokeWidth={hizali ? 3 : 2} />
          <G rotation={-(yon ?? 0)} origin="48, 48">
            <SvgText x={48} y={15} fill="#9fb3d1" fontSize={9} fontWeight="700" textAnchor="middle">K</SvgText>
          </G>
          {k ? (
            <G rotation={don} origin="48, 48">
              <Path d="M48 10 L57 40 L48 34 L39 40 Z" fill={R.gold} />
              <Path d="M48 34 L48 78" stroke={R.gold} strokeWidth={3} strokeLinecap="round" />
              <SvgText x={48} y={8} fill={R.gold} fontSize={8} textAnchor="middle">🕋</SvgText>
            </G>
          ) : null}
          <Circle cx={48} cy={48} r={4} fill={R.beyaz} />
        </Svg>
        <View style={{ flex: 1, gap: 6 }}>
          {durum === 'hazir' && k ? (
            <>
              <Text style={{ color: R.beyaz, fontSize: 15, lineHeight: 21 }}>{yon == null ? `Kıble, kuzeyden saat yönünde ${Math.round(k.aci)}°.` : hizali ? 'Kıbleye dönüksünüz ✓' : 'Telefonu düz tutun; sarı ok kıbleyi gösterir.'}</Text>
              <Text style={{ color: R.goldl, fontSize: 13 }}>Kâbe'ye {k.mesafe >= 10 ? Math.round(k.mesafe) : k.mesafe.toFixed(1)} km</Text>
              {ayar <= 1 && yon != null ? <Text style={{ color: R.goldl, fontSize: 13 }}>Pusula ayarsız olabilir: telefonu havada 8 çizer gibi birkaç kez sallayın.</Text> : null}
            </>
          ) : (
            <Text style={{ color: R.beyaz, fontSize: 15, lineHeight: 21 }}>{durum === 'aliniyor' ? 'Konumunuz alınıyor…' : durum === 'hata' ? hata : 'Bulunduğunuz yerden Kâbe yönünü gösterir. Otel odasında kullanışlıdır.'}</Text>
          )}
        </View>
      </View>
      {durum !== 'hazir' ? <Dugme yazi={durum === 'hata' ? 'Tekrar dene' : 'Kıbleyi göster'} onPress={baslat} yukleniyor={durum === 'aliniyor'} /> : null}
    </Kart>
  );
}
