// Yönetici formları için ortak alanlar (tarih/saat metinle girilir: telefonda en hızlı ve ek paket gerektirmez)
import React, { useEffect, useState } from 'react';
import { Text, TextInput, TextInputProps, View } from 'react-native';
import { R } from '../lib/tema';
import { Cip, CipSirasi } from './yonetim';

const kutu = { minHeight: 48, borderWidth: 1.5, borderColor: R.cizgi, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, backgroundColor: R.beyaz, color: R.yazi } as const;

export function FAlan({ etiket, ipucu, hata, cok, style, ...r }: TextInputProps & { etiket: string; ipucu?: string; hata?: string; cok?: boolean }) {
  return (
    <View style={{ gap: 5 }}>
      <Text style={{ fontSize: 14, fontWeight: '600', color: R.yazi }}>{etiket}</Text>
      <TextInput placeholderTextColor={R.soluk} autoCorrect={false} multiline={cok} {...r}
        style={[kutu, cok && { minHeight: 96, textAlignVertical: 'top' }, hata ? { borderColor: R.kirmizi } : null, style]} />
      {hata ? <Text style={{ fontSize: 12.5, color: R.kirmizi }}>{hata}</Text> : ipucu ? <Text style={{ fontSize: 12, color: R.soluk, lineHeight: 17 }}>{ipucu}</Text> : null}
    </View>
  );
}

export function FSecim<T extends string>({ etiket, deger, degis, secenekler, ipucu }: { etiket: string; deger: T; degis: (v: T) => void; secenekler: [T, string][]; ipucu?: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 14, fontWeight: '600', color: R.yazi }}>{etiket}</Text>
      <CipSirasi>{secenekler.map(([k, a]) => <Cip key={k} yazi={a} secili={deger === k} onPress={() => degis(k)} />)}</CipSirasi>
      {ipucu ? <Text style={{ fontSize: 12, color: R.soluk, lineHeight: 17 }}>{ipucu}</Text> : null}
    </View>
  );
}

// "05.01.2027", "5/1/27", "2027-01-05" → "2027-01-05"; boş → ''; okunamazsa null
export function tarihOku(s: string, gelecekOlabilir = true): string | null {
  s = String(s || '').trim(); if (!s) return '';
  let g: number, a: number, y: number, m: RegExpMatchArray | null;
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) { y = +m[1]; a = +m[2]; g = +m[3]; }
  else if ((m = s.match(/^(\d{1,2})[./\- ](\d{1,2})[./\- ](\d{2}|\d{4})$/))) {
    g = +m[1]; a = +m[2]; y = +m[3];
    if (m[3].length === 2) y += gelecekOlabilir ? 2000 : (y > new Date().getFullYear() % 100 ? 1900 : 2000);
  } else return null;
  const t = new Date(Date.UTC(y, a - 1, g));
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== a - 1 || t.getUTCDate() !== g || y < 1900 || y > 2100) return null;
  if (!gelecekOlabilir && t > new Date()) return null;
  return `${y}-${String(a).padStart(2, '0')}-${String(g).padStart(2, '0')}`;
}
export const tarihGoster = (t?: string | null) => (t ? t.split('-').reverse().join('.') : '');
export function saatOku(s: string): string | null {
  s = String(s || '').trim(); if (!s) return '';
  const m = s.match(/^(\d{1,2})[:.]?(\d{2})$/); if (!m || +m[1] > 23 || +m[2] > 59) return null;
  return m[1].padStart(2, '0') + ':' + m[2];
}

// ISO değer tutar, ekranda GG.AA.YYYY gösterir; geçersizse kırmızı uyarır
export function FTarih({ etiket, deger, degis, ipucu, gecmis }: { etiket: string; deger: string | null | undefined; degis: (v: string) => void; ipucu?: string; gecmis?: boolean }) {
  const [yazi, setYazi] = useState(tarihGoster(deger));
  useEffect(() => { if (tarihOku(yazi, !gecmis) !== (deger || '')) setYazi(tarihGoster(deger)); /* dışarıdan değişirse */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deger]);
  const t = tarihOku(yazi, !gecmis);
  return (
    <FAlan etiket={etiket} value={yazi} placeholder="GG.AA.YYYY" keyboardType="numbers-and-punctuation" maxLength={10}
      onChangeText={(x) => { setYazi(x); const v = tarihOku(x, !gecmis); if (v !== null) degis(v); }}
      hata={t === null ? 'Tarih okunamadı (ör. 05.01.2027)' : undefined} ipucu={ipucu} />
  );
}

export function FSaat({ etiket, deger, degis }: { etiket: string; deger: string | null | undefined; degis: (v: string) => void }) {
  const [yazi, setYazi] = useState(deger || '');
  useEffect(() => { if (saatOku(yazi) !== (deger || '')) setYazi(deger || ''); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deger]);
  const t = saatOku(yazi);
  return (
    <FAlan etiket={etiket} value={yazi} placeholder="SS:DD" keyboardType="numbers-and-punctuation" maxLength={5}
      onChangeText={(x) => { setYazi(x); const v = saatOku(x); if (v !== null) degis(v); }} hata={t === null ? 'Ör. 08:30' : undefined} />
  );
}

export function Ikili({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: 'row', gap: 10 }}>{React.Children.map(children, (c) => <View style={{ flex: 1 }}>{c}</View>)}</View>;
}
