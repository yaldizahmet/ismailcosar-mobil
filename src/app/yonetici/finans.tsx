import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Linking, Platform, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { Dugme, Ekran } from '../../bilesen/ortak';
import { Yukleniyor } from '../../bilesen/yonetim';
import { useOturum } from '../../lib/oturum';
import { R } from '../../lib/tema';
import { sb, SITE } from '../../lib/yonetim';

const ANAHTAR = 'sb-wpkjxwbvewwgdclbsdya-auth-token'; // web panelinin oturum anahtarı (supabase-js varsayılanı)

// Finans modülü web sürümüyle uygulama içinde açılır. Uygulamadaki oturum sayfaya aktarılır (yeniden giriş gerekmez);
// sayfa oturumu yenilerse yeni anahtar uygulamaya geri alınır, böylece iki taraf da açık kalır.
export default function Finans() {
  const o = useOturum();
  const [enjekte, setEnjekte] = useState<string | null>(null);
  useEffect(() => {
    sb.auth.getSession().then(({ data }) => {
      const ss = data.session;
      const deger = ss ? JSON.stringify({ access_token: ss.access_token, refresh_token: ss.refresh_token, expires_at: ss.expires_at, expires_in: ss.expires_in, token_type: ss.token_type, user: ss.user }) : '';
      setEnjekte(`(function(){try{${ss ? `localStorage.setItem(${JSON.stringify(ANAHTAR)}, ${JSON.stringify(deger)});` : ''}localStorage.setItem('admin-son-hareket', String(Date.now()));}catch(e){}})();true;`);
    });
  }, []);
  const geri = () => (router.canGoBack() ? router.back() : router.replace('/yonetici/diger'));
  if (!o.finans) return <Ekran baslik="Finans" geri={geri}><Text style={{ color: R.yazi2 }}>Bu hesaba finans yetkisi tanımlanmamış.</Text></Ekran>;
  if (Platform.OS === 'web') {
    return <Ekran baslik="Finans" geri={geri}><Dugme yazi="Finans sayfasını aç" onPress={() => Linking.openURL(SITE + 'admin-finans.html')} /></Ekran>;
  }
  // Sayfa oturumu yenilerse (yeni anahtar) uygulamaya bildirir
  const izle = `(function(){var son='';setInterval(function(){try{var v=localStorage.getItem(${JSON.stringify(ANAHTAR)})||'';if(v&&v!==son){son=v;window.ReactNativeWebView.postMessage(v);}}catch(e){}},5000);})();true;`;
  return (
    <View style={{ flex: 1, backgroundColor: R.krem }}>
      <Ekran baslik="Finans ve Maliyet" geri={geri}><View /></Ekran>
      {enjekte == null ? <Yukleniyor /> : (
        <View style={{ position: 'absolute', top: 100, left: 0, right: 0, bottom: 0 }}>
          <WebView source={{ uri: SITE + 'admin-finans.html' }} injectedJavaScriptBeforeContentLoaded={enjekte} injectedJavaScript={izle}
            onMessage={async (e) => {
              try {
                const s = JSON.parse(e.nativeEvent.data);
                const { data } = await sb.auth.getSession();
                if (s?.refresh_token && s.refresh_token !== data.session?.refresh_token) await sb.auth.setSession({ access_token: s.access_token, refresh_token: s.refresh_token });
              } catch {}
            }}
            onShouldStartLoadWithRequest={(r) => {
              if (r.url.startsWith(SITE)) return true;
              Linking.openURL(r.url); return false; // dış bağlantılar tarayıcıda açılsın
            }}
            startInLoadingState renderLoading={() => <Yukleniyor />} setSupportMultipleWindows={false} />
        </View>
      )}
    </View>
  );
}
