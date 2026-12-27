import React from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { golge, R } from '../lib/tema';

export function Ekran({ baslik, alt, children, yenile, yenileniyor, geri, sag }: { baslik: string; alt?: string; children: React.ReactNode; yenile?: () => void; yenileniyor?: boolean; geri?: () => void; sag?: React.ReactNode }) {
  const i = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: R.krem }}>
      <View style={[s.bas, { paddingTop: i.top + 14 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {geri ? (
            <Pressable onPress={geri} accessibilityRole="button" accessibilityLabel="Geri" hitSlop={10} style={{ paddingRight: 4 }}>
              <Text style={{ color: R.goldl, fontSize: 26, fontWeight: '700' }}>‹</Text>
            </Pressable>
          ) : null}
          <Text style={[s.basYazi, { flex: 1 }]} accessibilityRole="header" numberOfLines={2}>{baslik}</Text>
          {sag}
        </View>
        {alt ? <Text style={s.basAlt}>{alt}</Text> : null}
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 + i.bottom, gap: 12 }}>
        {yenile ? (
          <Pressable onPress={yenile} style={s.yenile} accessibilityRole="button" accessibilityLabel="Bilgileri yenile">
            {yenileniyor ? <ActivityIndicator color={R.navy} /> : <Text style={{ color: R.soluk, fontSize: 13 }}>↻ Yenile</Text>}
          </Pressable>
        ) : null}
        {children}
      </ScrollView>
    </View>
  );
}

export function Kart({ etiket, children, style, vurgu }: { etiket?: string; children: React.ReactNode; style?: ViewStyle; vurgu?: boolean }) {
  return (
    <View style={[s.kart, vurgu && { backgroundColor: R.navy }, style]}>
      {etiket ? <Text style={[s.etiket, vurgu && { color: R.goldl }]}>{etiket}</Text> : null}
      {children}
    </View>
  );
}

export function Dugme({ yazi, onPress, ikincil, yukleniyor, devre }: { yazi: string; onPress: () => void; ikincil?: boolean; yukleniyor?: boolean; devre?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={devre || yukleniyor} accessibilityRole="button"
      style={({ pressed }) => [s.dugme, ikincil ? s.dugme2 : null, (pressed || devre) && { opacity: 0.7 }]}>
      {yukleniyor ? <ActivityIndicator color={ikincil ? R.navy : R.navy} /> : <Text style={[s.dugmeYazi, ikincil && { color: R.navy }]}>{yazi}</Text>}
    </Pressable>
  );
}

export function Alan(p: TextInputProps & { etiket: string }) {
  const { etiket, style, ...r } = p;
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 14, fontWeight: '600', color: R.yazi }}>{etiket}</Text>
      <TextInput placeholderTextColor={R.soluk} autoCapitalize="none" autoCorrect={false} {...r} style={[s.alan, style]} />
    </View>
  );
}

export function Bos({ yazi }: { yazi: string }) {
  return <Text style={{ color: R.soluk, fontSize: 15, lineHeight: 22, textAlign: 'center', paddingVertical: 12 }}>{yazi}</Text>;
}

export const s = StyleSheet.create({
  bas: { backgroundColor: R.navy, paddingHorizontal: 18, paddingBottom: 18 },
  basYazi: { color: R.beyaz, fontSize: 24, fontWeight: '700' },
  basAlt: { color: R.goldp, fontSize: 14, marginTop: 4 },
  kart: { backgroundColor: R.beyaz, borderRadius: 16, padding: 16, gap: 8, borderWidth: 1, borderColor: R.cizgi, ...golge },
  etiket: { fontSize: 12, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase', color: R.altinYazi },
  dugme: { minHeight: 50, borderRadius: 12, backgroundColor: R.gold, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  dugme2: { backgroundColor: R.beyaz, borderWidth: 1.5, borderColor: R.gold },
  dugmeYazi: { color: R.navy, fontWeight: '700', fontSize: 16 },
  alan: { minHeight: 50, borderWidth: 1.5, borderColor: R.cizgi, borderRadius: 12, paddingHorizontal: 14, fontSize: 17, color: R.yazi, backgroundColor: R.beyaz },
  yenile: { alignSelf: 'flex-end', paddingHorizontal: 8, paddingVertical: 2 },
  satir: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 },
  govde: { fontSize: 16, lineHeight: 23, color: R.yazi },
  ikinci: { fontSize: 14, color: R.yazi2, lineHeight: 20 },
});
