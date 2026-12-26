import React, { useMemo } from 'react';
import Svg, { Path, Rect } from 'react-native-svg';
import qrcode from 'qrcode-generator';

// Bilet QR kodu: cihazda çizilir, internet gerekmez
export function Qr({ veri, boyut = 220 }: { veri: string; boyut?: number }) {
  const { yol, n } = useMemo(() => {
    const q = qrcode(0, 'M');
    q.addData(veri);
    q.make();
    const c = q.getModuleCount();
    let d = '';
    for (let y = 0; y < c; y++) for (let x = 0; x < c; x++) if (q.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`;
    return { yol: d, n: c + 8 };
  }, [veri]);
  return (
    <Svg width={boyut} height={boyut} viewBox={`0 0 ${n} ${n}`} accessibilityLabel="Bilet QR kodu">
      <Rect width={n} height={n} fill="#fff" />
      <Path d={yol} fill="#000" />
    </Svg>
  );
}
