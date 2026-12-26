import React, { useState } from 'react';
import { Text } from 'react-native';
import { Bos, Ekran, Kart, s } from '../../bilesen/ortak';
import { useMisafir } from '../../lib/misafir';
import { R } from '../../lib/tema';

function zaman(iso: string) {
  try { return new Date(iso).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }); } catch { return ''; }
}

export default function Duyurular() {
  const m = useMisafir();
  const [y, setY] = useState(false);
  const l = m.veri?.duyurular || [];
  return (
    <Ekran baslik="Duyurular" alt={l.length ? `${l.length} duyuru` : undefined} yenile={async () => { setY(true); await m.yenile(); setY(false); }} yenileniyor={y}>
      {!l.length ? <Bos yazi="Henüz duyuru yok. Rehberiniz bir duyuru paylaştığında burada görünür." /> : null}
      {l.map((d) => (
        <Kart key={d.id} etiket={`${d.onemli ? '📌 Önemli · ' : ''}${zaman(d.olusturma)}`} style={d.onemli ? { borderColor: R.gold, borderWidth: 2 } : undefined}>
          {d.baslik ? <Text style={{ fontSize: 18, fontWeight: '700', color: R.navy }}>{d.baslik}</Text> : null}
          <Text style={s.govde}>{d.metin}</Text>
          {d.yazan ? <Text style={s.ikinci}>— {d.yazan}</Text> : null}
        </Kart>
      ))}
    </Ekran>
  );
}
