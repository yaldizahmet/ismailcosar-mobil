import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { oku } from '../lib/depo';
import { useMisafir } from '../lib/misafir';
import { Mekan, SITE } from '../lib/sunucu';
import { R } from '../lib/tema';
import { Yer, yerleriTopla } from '../lib/yerler';

// Misafir: gidilecek yerler haritası (oteller, program durakları, şehir rehberi). Leaflet + OpenStreetMap, anahtar gerekmez.
const HTML = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css">
<script src="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js"></script>
<style>html,body,#h{margin:0;height:100%;font-family:system-ui,sans-serif}
.n{width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:16px;border:2px solid #fff;box-shadow:0 1px 4px #0006;transform:translate(-50%,-50%);position:absolute}
.ben{width:16px;height:16px;border-radius:50%;background:#1a73e8;border:3px solid #fff;box-shadow:0 0 0 6px #1a73e833;transform:translate(-50%,-50%);position:absolute}
.leaflet-popup-content{margin:10px 12px;font-size:14px;line-height:1.35}.leaflet-popup-content b{color:#0B1F3A}
.leaflet-popup-content a.yt,.yt{color:#fff!important;display:inline-block;margin-top:8px;padding:7px 12px;border-radius:8px;background:#0B1F3A;color:#fff;font-weight:700;text-decoration:none}</style></head>
<body><div id="h"></div><script>
var R={otel:['#C9A227','🏨'],program:['#0B1F3A','📌'],gezi:['#2E7D32','📍'],yemek:['#C0392B','🍽️']};
var h=L.map('h').setView([21.4225,39.8262],13), kat=L.layerGroup().addTo(h), ben=null, son=[];
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(h);
function e(s){return String(s||'').replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function gonder(o){window.ReactNativeWebView.postMessage(JSON.stringify(o));}
window.ciz=function(l,tur){son=l;kat.clearLayers();var b=[];l.forEach(function(n,i){if(tur&&tur!=='hepsi'&&n.tur!==tur)return;var r=R[n.tur]||R.gezi;
 var m=L.marker([n.lat,n.lng],{icon:L.divIcon({className:'',iconSize:null,iconAnchor:[0,0],html:'<div class="n" style="background:'+r[0]+'">'+r[1]+'</div>'})}).addTo(kat);
 var d=document.createElement('div');d.innerHTML='<b>'+e(n.ad)+'</b>'+(n.alt?'<br><span style="color:#666">'+e(n.alt)+'</span>':'')+'<br><a class="yt" href="#">Yol tarifi</a>';
 d.querySelector('.yt').onclick=function(ev){ev.preventDefault();gonder({yol:i});};m.bindPopup(d);b.push([n.lat,n.lng]);});
 if(b.length)h.fitBounds(b,{padding:[40,40],maxZoom:15});};
window.benim=function(la,ln){if(ben)ben.remove();ben=L.marker([la,ln],{icon:L.divIcon({className:'',iconSize:null,iconAnchor:[0,0],html:'<div class="ben"></div>'})}).addTo(h);};
window.bana=function(){if(ben)h.setView(ben.getLatLng(),15);};
gonder({hazir:1});
</script></body></html>`;

const SECENEK: [string, string][] = [['hepsi', 'Tümü'], ['otel', '🏨 Oteller'], ['program', '📌 Program'], ['gezi', '📍 Gezi'], ['yemek', '🍽️ Yemek']];

export default function Yerler() {
  const m = useMisafir();
  const i = useSafeAreaInsets();
  const w = useRef<React.ComponentRef<typeof WebView>>(null);
  const [mekanlar, setMekanlar] = useState<Mekan[]>([]);
  const [hazir, setHazir] = useState(false);
  const [tur, setTur] = useState('hepsi');
  const [konum, setKonum] = useState<{ lat: number; lng: number } | null>(null);
  useEffect(() => { oku<Mekan[]>('mekanlar', []).then(setMekanlar); }, []);
  const yerler = useMemo<Yer[]>(() => yerleriTopla(m.veri, mekanlar), [m.veri, mekanlar]);
  const varOlan = SECENEK.filter(([k]) => k === 'hepsi' || yerler.some((y) => y.tur === k));

  useEffect(() => { if (hazir) w.current?.injectJavaScript(`window.ciz(${JSON.stringify(yerler)}, ${JSON.stringify(tur)});true;`); }, [hazir, yerler, tur]);
  useEffect(() => {
    if (!hazir) return;
    Location.getForegroundPermissionsAsync().then(async (p) => {
      if (!p.granted) return;
      const k = await Location.getLastKnownPositionAsync();
      if (k) { setKonum({ lat: k.coords.latitude, lng: k.coords.longitude }); w.current?.injectJavaScript(`window.benim(${k.coords.latitude},${k.coords.longitude});true;`); }
    }).catch(() => {});
  }, [hazir]);

  const kapat = () => (router.canGoBack() ? router.back() : router.replace('/rehber'));
  return (
    <View style={{ flex: 1, backgroundColor: R.krem }}>
      <View style={{ backgroundColor: R.navy, paddingTop: i.top + 6, paddingBottom: 8, paddingHorizontal: 10, gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Pressable onPress={kapat} accessibilityRole="button" accessibilityLabel="Geri" style={{ padding: 8 }}><Text style={{ color: R.beyaz, fontSize: 22 }}>‹</Text></Pressable>
          <Text style={{ color: R.beyaz, fontSize: 17, fontWeight: '700', flex: 1 }}>Gidilecek yerler</Text>
          {konum ? <Pressable onPress={() => w.current?.injectJavaScript('window.bana();true;')} accessibilityRole="button" style={{ padding: 8 }}><Text style={{ color: R.goldl, fontWeight: '700' }}>📍 Ben</Text></Pressable> : null}
        </View>
        {varOlan.length > 2 ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {varOlan.map(([k, ad]) => (
              <Pressable key={k} onPress={() => setTur(k)} style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14, backgroundColor: tur === k ? R.gold : 'transparent', borderWidth: 1, borderColor: R.gold }}>
                <Text style={{ color: tur === k ? R.navy : R.beyaz, fontWeight: '600', fontSize: 13 }}>{ad}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>
      {yerler.length ? (
        <WebView ref={w} source={{ html: HTML, baseUrl: SITE }} originWhitelist={['*']} style={{ flex: 1, marginBottom: i.bottom }}
          onMessage={(e) => {
            try {
              const d = JSON.parse(e.nativeEvent.data);
              if (d.hazir) { setHazir(true); return; }
              const y = yerler[d.yol]; if (!y) return;
              Linking.openURL(y.link || `https://www.google.com/maps/dir/?api=1&destination=${y.lat},${y.lng}`);
            } catch { /* yok say */ }
          }} />
      ) : (
        <View style={{ padding: 24 }}><Text style={{ color: R.yazi, fontSize: 16, lineHeight: 23 }}>Bu grup için haritada gösterilecek yer henüz girilmemiş. Otel ve program bilgileri eklendikçe burada görünecek.</Text></View>
      )}
    </View>
  );
}
