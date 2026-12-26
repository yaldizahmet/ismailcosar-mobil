// Görünmez "belge işçisi": web panelinin kullandığı aynı kütüphanelerle (pdf.js, jsQR, Tesseract) telefonda çalışır.
// PDF'i sayfa sayfa resme çevirir, QR'ları ve belgedeki yazıyı okur, rezervasyon PDF'inin satırlarını çıkarır.
// Dosyalar hiçbir sunucuya gönderilmez; kütüphaneler siteden / jsDelivr'den bir kez indirilir.
import React, { useCallback, useRef } from 'react';
import { Platform, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { SITE } from '../lib/yonetim';

const SAYFA = `<!doctype html><html><head><meta charset="utf-8"></head><body><script>
var yuklu = {};
function betik(src){ if (yuklu[src]) return yuklu[src]; return yuklu[src] = new Promise(function(ok, hata){ var s=document.createElement('script'); s.src=src; s.onload=ok; s.onerror=function(){ delete yuklu[src]; hata(new Error(src+' yüklenemedi')); }; document.head.appendChild(s); }); }
function gonder(o){ window.ReactNativeWebView.postMessage(JSON.stringify(o)); }
function pdfHazir(){ return betik('pdf.min.js').then(function(){ pdfjsLib.GlobalWorkerOptions.workerSrc='pdf.worker.min.js'; }); }
var OCR=null;
function ocrHazir(){ if(OCR) return OCR; OCR = betik('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js').then(function(){ return Tesseract.createWorker('tur', 1, { langPath: 'https://cdn.jsdelivr.net/npm/@tesseract.js-data/tur@1.0.0/4.0.0_best_int' }); }).catch(function(e){ OCR=null; throw e; }); return OCR; }
function bayt(b64){ var s=atob(b64), u=new Uint8Array(s.length); for(var i=0;i<s.length;i++) u[i]=s.charCodeAt(i); return u; }
function resim(src){ return new Promise(function(ok,hata){ var r=new Image(); r.onload=function(){ok(r)}; r.onerror=function(){hata(new Error('Resim açılamadı'))}; r.src=src; }); }
// web panelindeki qrlarOku ile aynı: bulunan QR beyazla kapatılıp tekrar aranır, farklı ölçeklerde denenir
function qrlar(im){
  if(!window.jsQR) return []; var l=[];
  [1,0.8,0.6,0.35].some(function(olcek){
    var en=Math.max(1,Math.round(Math.min(im.naturalWidth,2600)*olcek)), boy=Math.max(1,Math.round(en*im.naturalHeight/im.naturalWidth));
    var c=document.createElement('canvas'); c.width=en; c.height=boy; var x=c.getContext('2d',{willReadFrequently:true}); x.drawImage(im,0,0,en,boy);
    for(var k=0;k<5;k++){ var r=jsQR(x.getImageData(0,0,en,boy).data,en,boy,{inversionAttempts:'attemptBoth'}); if(!r||!r.location) break; if(r.data&&l.indexOf(r.data)<0) l.push(r.data);
      var L=r.location, xs=[L.topLeftCorner.x,L.topRightCorner.x,L.bottomLeftCorner.x,L.bottomRightCorner.x], ys=[L.topLeftCorner.y,L.topRightCorner.y,L.bottomLeftCorner.y,L.bottomRightCorner.y];
      var pay=(Math.max.apply(0,xs)-Math.min.apply(0,xs))*0.15+4; x.fillStyle='#fff'; x.fillRect(Math.min.apply(0,xs)-pay,Math.min.apply(0,ys)-pay,Math.max.apply(0,xs)-Math.min.apply(0,xs)+2*pay,Math.max.apply(0,ys)-Math.min.apply(0,ys)+2*pay); }
    return l.length>=2; });
  return l;
}
function kucult(im,enFazla){ var en=Math.min(enFazla,im.naturalWidth), boy=Math.round(en*im.naturalHeight/im.naturalWidth); var c=document.createElement('canvas'); c.width=en; c.height=boy; var x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,en,boy); x.drawImage(im,0,0,en,boy); return c.toDataURL('image/jpeg',0.82); }
async function ocrMetin(kaynak){ try { var w=await ocrHazir(); var r=await w.recognize(kaynak); return (r&&r.data&&r.data.text)||''; } catch(e){ return null; } }
var ISLER = {
  // PDF → her sayfa: küçültülmüş JPEG + QR'lar + belgedeki yazı (OCR)
  pdfSayfalari: async function(v, ilerle){
    await pdfHazir(); try { await betik('jsqr.min.js'); } catch(e){}
    var pdf=await pdfjsLib.getDocument({data:bayt(v.b64),isEvalSupported:false}).promise, out=[], n=Math.min(pdf.numPages,80);
    for(var i=1;i<=n;i++){
      ilerle('Sayfa '+i+' / '+n+' okunuyor…');
      var s=await pdf.getPage(i), v0=s.getViewport({scale:1}), vp=s.getViewport({scale:Math.min(6,2600/v0.width)});
      var c=document.createElement('canvas'); c.width=Math.round(vp.width); c.height=Math.round(vp.height); var x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height);
      await s.render({canvasContext:x,viewport:vp}).promise;
      var im=await resim(c.toDataURL('image/png'));
      out.push({ resim: kucult(im,1100), qrlar: qrlar(im), metin: v.ocr ? await ocrMetin(c) : null });
    }
    return { sayfalar: out, toplam: pdf.numPages };
  },
  // Resim → QR'lar (telefon okuyucusu bulamazsa) + yazı
  resimOku: async function(v){ try { await betik('jsqr.min.js'); } catch(e){} var im=await resim(v.dataUrl); return { qrlar: v.qr ? qrlar(im) : [], metin: v.ocr ? await ocrMetin(im) : null }; },
  // Rezervasyon PDF'i → satırlar (web: pdfSatirlari)
  pdfSatirlari: async function(v){
    await pdfHazir(); var pdf=await pdfjsLib.getDocument({data:bayt(v.b64),isEvalSupported:false}).promise, satirlar=[];
    for(var i=1;i<=Math.min(pdf.numPages,30);i++){ var tc=await (await pdf.getPage(i)).getTextContent(), g=[];
      tc.items.filter(function(t){return String(t.str||'').trim()}).forEach(function(t){ var y=t.transform[5], xx=t.transform[4], gg=g.find(function(q){return Math.abs(q.y-y)<3}); if(!gg) g.push(gg={y:y,l:[]}); gg.l.push({x:xx,s:t.str}); });
      g.sort(function(a,b){return b.y-a.y}).forEach(function(q){ satirlar.push(q.l.sort(function(a,b){return a.x-b.x}).map(function(t){return t.s}).join(' ').replace(/\\s+/g,' ').trim()); }); }
    return satirlar;
  }
};
window.__is = function(id, ad, veri){ ISLER[ad](veri, function(m){ gonder({id:id, ilerleme:m}); }).then(function(s){ gonder({id:id, ok:true, sonuc:s}); }, function(e){ gonder({id:id, ok:false, hata:String(e&&e.message||e)}); }); };
gonder({hazir:true});
</script></body></html>`;

type Bekleyen = { ok: (v: unknown) => void; hata: (e: Error) => void; ilerle?: (m: string) => void };

export function useBelgeIsci() {
  const ref = useRef<React.ComponentRef<typeof WebView>>(null);
  const bekleyen = useRef<Record<number, Bekleyen>>({});
  const hazir = useRef<Promise<void> | null>(null);
  const hazirOk = useRef<() => void>(() => {});
  if (!hazir.current) hazir.current = new Promise((ok) => { hazirOk.current = ok; });
  const sayac = useRef(1);

  const calistir = useCallback(async <T,>(ad: string, veri: Record<string, unknown>, ilerle?: (m: string) => void): Promise<T> => {
    if (Platform.OS === 'web') throw new Error('Bu işlem telefonda çalışır.');
    await hazir.current;
    const id = sayac.current++;
    return new Promise<T>((ok, hata) => {
      bekleyen.current[id] = { ok: ok as (v: unknown) => void, hata, ilerle };
      ref.current?.injectJavaScript(`window.__is(${id}, ${JSON.stringify(ad)}, ${JSON.stringify(veri)}); true;`);
    });
  }, []);

  const eleman = Platform.OS === 'web' ? null : (
    <View style={{ width: 1, height: 1, position: 'absolute', opacity: 0 }} pointerEvents="none">
      <WebView ref={ref} source={{ html: SAYFA, baseUrl: SITE }} originWhitelist={['*']} javaScriptEnabled
        onMessage={(e) => {
          let m: { id?: number; hazir?: boolean; ok?: boolean; sonuc?: unknown; hata?: string; ilerleme?: string };
          try { m = JSON.parse(e.nativeEvent.data); } catch { return; }
          if (m.hazir) { hazirOk.current(); return; }
          const b = m.id != null ? bekleyen.current[m.id] : null; if (!b) return;
          if (m.ilerleme) { b.ilerle?.(m.ilerleme); return; }
          delete bekleyen.current[m.id as number];
          if (m.ok) b.ok(m.sonuc); else b.hata(new Error(m.hata || 'Belge okunamadı'));
        }} />
    </View>
  );
  return { eleman, calistir };
}
