import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { SITE } from '../lib/sunucu';
import { R } from '../lib/tema';

// Sitemizdeki rehber sayfaları uygulamanın içinde açılır. Sitenin üst menüsü, alt bilgisi ve
// WhatsApp balonu gizlenir; site dışı bağlantılar telefonun tarayıcısında açılır.
const GIZLE = `(function(){try{var s=document.createElement('style');s.textContent='.navbar,footer,.floating-wa,#duyuruBant{display:none!important}body{padding-top:0!important}';document.documentElement.appendChild(s);}catch(e){}})();true;`;

export default function Sayfa() {
  const { yol, baslik } = useLocalSearchParams<{ yol: string; baslik?: string }>();
  const i = useSafeAreaInsets();
  const w = useRef<React.ComponentRef<typeof WebView>>(null);
  const [geriVar, setGeriVar] = useState(false);
  const [yuk, setYuk] = useState(true);
  const adres = SITE + String(yol || '').replace(/^\/+/, '');
  const kapat = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (Platform.OS === 'web') { Linking.openURL(adres); kapat(); return null; }

  return (
    <View style={{ flex: 1, backgroundColor: R.krem }}>
      <View style={{ backgroundColor: R.navy, paddingTop: i.top + 6, paddingBottom: 10, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Pressable onPress={() => (geriVar ? w.current?.goBack() : kapat())} accessibilityRole="button" accessibilityLabel="Geri" style={{ padding: 8 }}>
          <Text style={{ color: R.beyaz, fontSize: 22 }}>‹</Text>
        </Pressable>
        <Text style={{ color: R.beyaz, fontSize: 17, fontWeight: '700', flex: 1 }} numberOfLines={1}>{baslik || 'İsmail Coşar Turizm'}</Text>
        <Pressable onPress={kapat} accessibilityRole="button" accessibilityLabel="Kapat" style={{ padding: 8 }}>
          <Text style={{ color: R.beyaz, fontSize: 18 }}>✕</Text>
        </Pressable>
      </View>
      <WebView
        ref={w}
        source={{ uri: adres }}
        injectedJavaScriptBeforeContentLoaded={GIZLE}
        injectedJavaScript={GIZLE}
        onNavigationStateChange={(n) => setGeriVar(n.canGoBack)}
        onLoadEnd={() => setYuk(false)}
        onShouldStartLoadWithRequest={(r) => {
          if (r.url.startsWith(SITE) || r.url === 'about:blank') return true;
          Linking.openURL(r.url).catch(() => {});
          return false;
        }}
        style={{ flex: 1, paddingBottom: i.bottom }}
      />
      {yuk ? <View style={{ position: 'absolute', top: i.top + 70, left: 0, right: 0, alignItems: 'center' }}><ActivityIndicator color={R.navy} /></View> : null}
      <View style={{ height: i.bottom, backgroundColor: R.krem }} />
    </View>
  );
}
