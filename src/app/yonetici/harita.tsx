import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Platform, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { Ekran } from '../../bilesen/ortak';
import { R } from '../../lib/tema';
import { sb, SITE } from '../../lib/yonetim';

// Grup haritası: konumunu paylaşan misafirler (son konum), açık "Kayboldum" istekleri ve oteller.
// Harita: Leaflet + OpenStreetMap (anahtar/ücret gerektirmez). Veri dakikada bir tazelenir.
type Nokta = { tur: 'kisi' | 'yardim' | 'otel'; ad: string; lat: number; lng: number; zaman?: string; dogruluk?: number | null };

const HTML = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css">
<script src="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js"></script>
<style>html,body,#h{margin:0;height:100%;font-family:system-ui,sans-serif}
.et{position:absolute;transform:translate(-50%,-50%);background:#fff;border:2px solid #0B1F3A;border-radius:12px;padding:2px 7px;font-size:12px;font-weight:700;color:#0B1F3A;white-space:nowrap;box-shadow:0 1px 3px #0004}
.et.eski{opacity:.55}.et.yardim{background:#C0392B;border-color:#C0392B;color:#fff}.et.otel{background:#C9A227;border-color:#C9A227;color:#0B1F3A}</style></head>
<body><div id="h"></div><script>
var h=L.map('h',{zoomControl:true}).setView([21.4225,39.8262],14), kat=L.layerGroup().addTo(h), ilk=true;
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(h);
function once(t){if(!t)return'';var d=Math.round((Date.now()-Date.parse(t))/60000);return d<1?'şimdi':d<60?d+' dk':Math.round(d/60)+' sa';}
window.ciz=function(l){kat.clearLayers();var b=[];l.forEach(function(n){
 var eski=n.zaman&&(Date.now()-Date.parse(n.zaman))>30*60000;
 var y=n.tur==='otel'?'🏨 '+n.ad:n.tur==='yardim'?'🆘 '+n.ad+' · '+once(n.zaman):n.ad+' · '+once(n.zaman);
 var m=L.marker([n.lat,n.lng],{icon:L.divIcon({className:'',html:'<div class="et '+(n.tur!=='kisi'?n.tur:'')+(eski?' eski':'')+'">'+y.replace(/</g,'&lt;')+'</div>',iconSize:null,iconAnchor:[0,0]})}).addTo(kat);
 m.on('click',function(){window.ReactNativeWebView.postMessage(JSON.stringify({lat:n.lat,lng:n.lng}));});
 if(n.tur==='kisi'&&n.dogruluk>40)L.circle([n.lat,n.lng],{radius:n.dogruluk,weight:1,opacity:.4,fillOpacity:.08}).addTo(kat);
 if(n.tur!=='otel')b.push([n.lat,n.lng]);});
 if(ilk&&(b.length||l.length)){ilk=false;var hepsi=b.length?b:l.map(function(n){return[n.lat,n.lng]});h.fitBounds(hepsi,{padding:[40,40],maxZoom:16});}};
window.ReactNativeWebView&&window.ReactNativeWebView.postMessage('hazir');
</script></body></html>`;

export default function GrupHaritasi() {
  const { id, ad } = useLocalSearchParams<{ id: string; ad?: string }>();
  const w = useRef<React.ComponentRef<typeof WebView>>(null);
  const [ozet, setOzet] = useState('Yükleniyor…');
  const [hazir, setHazir] = useState(false);
  const i = useSafeAreaInsets();
  const geri = () => (router.canGoBack() ? router.back() : router.replace('/yonetici/gruplar'));

  const yukle = useCallback(async () => {
    const [k, y, g] = await Promise.all([
      sb.from('konum_paylasim').select('ad, lat, lng, dogruluk, zaman').eq('kafile_id', id),
      sb.from('yardim_istekleri').select('ad, lat, lng, zaman').eq('kafile_id', id).eq('cozuldu', false).gte('zaman', new Date(Date.now() - 864e5).toISOString()),
      sb.from('kafileler').select('oteller').eq('id', id).single(),
    ]);
    const l: Nokta[] = [];
    (g.data?.oteller || []).forEach((o: { ad?: string; lat?: unknown; lng?: unknown }) => {
      const la = Number(o.lat), ln = Number(o.lng);
      if (o.ad && isFinite(la) && isFinite(ln) && (la || ln) && o.lat !== '' && o.lat != null) l.push({ tur: 'otel', ad: o.ad, lat: la, lng: ln });
    });
    (k.data || []).forEach((x) => l.push({ tur: 'kisi', ad: x.ad || 'Misafir', lat: x.lat, lng: x.lng, zaman: x.zaman, dogruluk: x.dogruluk }));
    (y.data || []).forEach((x) => l.push({ tur: 'yardim', ad: x.ad || 'Misafir', lat: x.lat, lng: x.lng, zaman: x.zaman }));
    const kisi = (k.data || []).length, yard = (y.data || []).length;
    setOzet(`${kisi} kişi konum paylaşıyor${yard ? ` · ${yard} açık yardım isteği` : ''}${k.error ? ' · veri alınamadı' : ''}`);
    w.current?.injectJavaScript(`window.ciz(${JSON.stringify(l)});true;`);
  }, [id]);

  useEffect(() => {
    if (!hazir) return;
    yukle();
    const t = setInterval(yukle, 60000);
    return () => clearInterval(t);
  }, [hazir, yukle]);

  if (Platform.OS === 'web') return <Ekran baslik="Grup haritası" geri={geri}><Text>Harita mobil uygulamada açılır.</Text></Ekran>;
  return (
    <View style={{ flex: 1, backgroundColor: R.krem }}>
      <View style={{ backgroundColor: R.navy, paddingTop: i.top + 6, paddingBottom: 10, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Pressable onPress={geri} accessibilityRole="button" accessibilityLabel="Geri" style={{ padding: 8 }}><Text style={{ color: R.beyaz, fontSize: 22 }}>‹</Text></Pressable>
        <View style={{ flex: 1 }}>
          <Text style={{ color: R.beyaz, fontSize: 17, fontWeight: '700' }} numberOfLines={1}>{ad ? `Harita · ${ad}` : 'Grup haritası'}</Text>
          <Text style={{ color: R.goldl, fontSize: 13 }} numberOfLines={1}>{ozet}</Text>
        </View>
        <Pressable onPress={yukle} accessibilityRole="button" accessibilityLabel="Yenile" style={{ padding: 8 }}><Text style={{ color: R.beyaz, fontSize: 18 }}>↻</Text></Pressable>
      </View>
      <WebView ref={w} source={{ html: HTML, baseUrl: SITE }} style={{ flex: 1, marginBottom: i.bottom }} originWhitelist={['*']}
        onMessage={(e) => {
          if (e.nativeEvent.data === 'hazir') { setHazir(true); return; }
          try { const p = JSON.parse(e.nativeEvent.data); Linking.openURL(`https://maps.google.com/?q=${p.lat},${p.lng}`); } catch { /* yok say */ }
        }} />
    </View>
  );
}
