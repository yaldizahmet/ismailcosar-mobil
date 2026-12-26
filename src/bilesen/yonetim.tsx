import React from 'react';
import { ActivityIndicator, Linking, Pressable, Text, TextInput, View, ViewStyle } from 'react-native';
import { golge, R } from '../lib/tema';
import { telTemiz, waNumara } from '../lib/yonetim';

export function Cip({ yazi, secili, onPress, renk }: { yazi: string; secili?: boolean; onPress: () => void; renk?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!secili }}
      style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18, borderWidth: 1.5, borderColor: secili ? renk || R.navy : R.cizgi, backgroundColor: secili ? renk || R.navy : R.beyaz }}>
      <Text style={{ fontSize: 13.5, fontWeight: '600', color: secili ? R.beyaz : R.navy }}>{yazi}</Text>
    </Pressable>
  );
}

export function CipSirasi({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;
}

export function Gosterge({ sayi, etiket, renk, onPress, ikon }: { sayi: string | number; etiket: string; renk?: string; onPress?: () => void; ikon?: string }) {
  const ic = (
    <View style={{ flex: 1, backgroundColor: R.beyaz, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: R.cizgi, gap: 2, ...golge }}>
      <Text style={{ fontSize: 13, color: R.soluk }}>{ikon ? ikon + '  ' : ''}{etiket}</Text>
      <Text style={{ fontSize: 28, fontWeight: '800', color: renk || R.navy }}>{sayi}</Text>
    </View>
  );
  return onPress ? <Pressable style={{ flex: 1 }} onPress={onPress} accessibilityRole="button">{ic}</Pressable> : ic;
}

export function IletisimSirasi({ tel, eposta, mesaj }: { tel?: string | null; eposta?: string | null; mesaj?: string }) {
  const t = telTemiz(tel), wa = waNumara(tel);
  if (!t && !eposta) return null;
  return (
    <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
      {t ? <KucukDugme yazi="📞 Ara" onPress={() => Linking.openURL('tel:' + t)} /> : null}
      {wa ? <KucukDugme yazi="💬 WhatsApp" renk="#25D366" onPress={() => Linking.openURL(`https://wa.me/${wa}${mesaj ? '?text=' + encodeURIComponent(mesaj) : ''}`)} /> : null}
      {eposta ? <KucukDugme yazi="✉️ E-posta" onPress={() => Linking.openURL('mailto:' + encodeURIComponent(eposta.trim()))} /> : null}
    </View>
  );
}

export function KucukDugme({ yazi, onPress, renk, tehlike, yukleniyor }: { yazi: string; onPress: () => void; renk?: string; tehlike?: boolean; yukleniyor?: boolean }) {
  const dolu = !!renk;
  return (
    <Pressable onPress={onPress} disabled={yukleniyor} accessibilityRole="button"
      style={({ pressed }) => ({ minHeight: 40, paddingHorizontal: 14, borderRadius: 10, justifyContent: 'center', alignItems: 'center', opacity: pressed ? 0.75 : 1,
        backgroundColor: dolu ? renk : R.beyaz, borderWidth: 1.5, borderColor: dolu ? renk : tehlike ? '#f1c7c2' : R.cizgi })}>
      {yukleniyor ? <ActivityIndicator color={R.navy} /> : <Text style={{ fontWeight: '700', fontSize: 14, color: dolu ? R.beyaz : tehlike ? R.kirmizi : R.navy }}>{yazi}</Text>}
    </Pressable>
  );
}

export function Rozet({ yazi, renk }: { yazi: string; renk: string }) {
  return (
    <View style={{ alignSelf: 'flex-start', backgroundColor: renk + '22', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 }}>
      <Text style={{ color: renk, fontSize: 12, fontWeight: '700' }}>{yazi}</Text>
    </View>
  );
}

export function MenuSatiri({ ikon, baslik, alt, onPress, sag }: { ikon: string; baslik: string; alt?: string; onPress: () => void; sag?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, opacity: pressed ? 0.7 : 1, borderBottomWidth: 1, borderBottomColor: R.cizgi })}>
      <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: R.goldp, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 20 }}>{ikon}</Text></View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 16, fontWeight: '700', color: R.navy }}>{baslik}</Text>
        {alt ? <Text style={{ fontSize: 13, color: R.soluk }}>{alt}</Text> : null}
      </View>
      {sag ? <Text style={{ color: R.kirmizi, fontWeight: '800' }}>{sag}</Text> : null}
      <Text style={{ color: R.soluk, fontSize: 22 }}>›</Text>
    </Pressable>
  );
}

export function Arama({ deger, degis, ipucu }: { deger: string; degis: (s: string) => void; ipucu: string }) {
  return (
    <TextInput value={deger} onChangeText={degis} placeholder={ipucu} placeholderTextColor={R.soluk} autoCorrect={false}
      style={{ minHeight: 46, borderWidth: 1.5, borderColor: R.cizgi, borderRadius: 12, paddingHorizontal: 14, fontSize: 16, backgroundColor: R.beyaz, color: R.yazi }} />
  );
}

export function Yukleniyor({ style }: { style?: ViewStyle }) {
  return <View style={[{ padding: 24, alignItems: 'center' }, style]}><ActivityIndicator color={R.navy} size="large" /></View>;
}

export function Hata({ yazi, tekrar }: { yazi: string; tekrar?: () => void }) {
  return (
    <View style={{ backgroundColor: '#fdecea', borderRadius: 12, padding: 14, gap: 8 }}>
      <Text style={{ color: R.kirmizi }}>{yazi}</Text>
      {tekrar ? <Pressable onPress={tekrar}><Text style={{ color: R.navy, fontWeight: '700' }}>Tekrar dene</Text></Pressable> : null}
    </View>
  );
}

export function Anahtar({ deger, degis, etiket }: { deger: boolean; degis: (v: boolean) => void; etiket: string }) {
  return (
    <Pressable onPress={() => degis(!deger)} accessibilityRole="switch" accessibilityState={{ checked: deger }} accessibilityLabel={etiket}
      style={{ width: 50, height: 30, borderRadius: 15, backgroundColor: deger ? R.yesil : '#cfd5de', padding: 3, justifyContent: 'center' }}>
      <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: R.beyaz, alignSelf: deger ? 'flex-end' : 'flex-start' }} />
    </Pressable>
  );
}
