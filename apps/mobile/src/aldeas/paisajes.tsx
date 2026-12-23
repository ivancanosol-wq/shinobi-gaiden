import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import type { Aldea } from '@/api/tipos';
import type { Paleta, IdTema } from '@/theme';
import { SimboloAldea } from './simbolos';

/**
 * Paisajes de fondo a tinta, uno por tema (viewBox 400×800, anclado abajo).
 * Van muy suaves para que el texto se lea encima.
 */

/** Fibras del papel de arroz: siempre las mismas (generador con semilla). */
const FIBRAS = (() => {
  let s = 7;
  const azar = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const lista: string[] = [];
  for (let i = 0; i < 46; i++) {
    const x = azar() * 400;
    const y = azar() * 800;
    const l = 8 + azar() * 22;
    const a = azar() * Math.PI;
    const dx = Math.cos(a) * l;
    const dy = Math.sin(a) * l;
    lista.push(
      `M${x.toFixed(1)} ${y.toFixed(1)} q${(dx / 2 + 3).toFixed(1)} ${(dy / 2 - 3).toFixed(1)} ${dx.toFixed(1)} ${dy.toFixed(1)}`,
    );
  }
  return lista.join(' ');
})();

const HOJA = 'M0 -10 C7 -6 7 6 0 11 C-7 6 -7 -6 0 -10 Z';

function Hoja({ x, y, r, e, color, o }: { x: number; y: number; r: number; e: number; color: string; o: number }) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${r}) scale(${e})`} opacity={o}>
      <Path d={HOJA} fill={color} />
      <Path d="M0 -8 L0 14" stroke={color} strokeWidth={1.2} />
    </G>
  );
}

/** Amanecer: cielo azul que se vuelve naranja tras las montañas. */
function Comun({ p }: { p: Paleta }) {
  return (
    <>
      <Defs>
        <LinearGradient id="cielo-comun" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={p.decor} stopOpacity={0.3} />
          <Stop offset="0.4" stopColor={p.decor} stopOpacity={0.04} />
          <Stop offset="0.78" stopColor={p.decorSuave} stopOpacity={0.38} />
          <Stop offset="1" stopColor={p.decorSuave} stopOpacity={0.1} />
        </LinearGradient>
      </Defs>
      <Rect width={400} height={800} fill="url(#cielo-comun)" />
      <G transform="translate(0 55)">
        <Circle cx={292} cy={545} r={92} fill={p.decorSuave} opacity={0.22} />
        <Circle cx={292} cy={545} r={62} fill={p.decorSuave} opacity={0.5} />
        <Path
          d="M0 640 L60 560 L95 590 L160 500 L215 575 L260 540 L320 610 L360 570 L400 600 L400 800 L0 800 Z"
          fill={p.decor}
          opacity={0.17}
        />
        <Path
          d="M0 700 C40 660 70 690 110 650 C150 610 190 680 240 660 C290 640 330 690 400 660 L400 800 L0 800 Z"
          fill={p.decor}
          opacity={0.2}
        />
        <Path d="M318 130 l10 -6 l10 6 M350 148 l8 -5 l8 5" stroke={p.decor} strokeWidth={2} fill="none" opacity={0.45} />
      </G>
    </>
  );
}

function Konoha({ p }: { p: Paleta }) {
  return (
    <>
      <Path
        d="M400 0 C360 40 330 70 300 120 M350 50 C340 30 320 25 300 30 M330 85 C350 90 370 85 385 70"
        stroke={p.decor}
        strokeWidth={4}
        fill="none"
        opacity={0.2}
        strokeLinecap="round"
      />
      <Hoja x={300} y={30} r={-60} e={1.4} color={p.decor} o={0.25} />
      <Hoja x={385} y={70} r={40} e={1.3} color={p.decor} o={0.25} />
      <Hoja x={300} y={120} r={200} e={1.6} color={p.decor} o={0.22} />
      <Hoja x={60} y={210} r={30} e={1.1} color={p.decorSuave} o={0.3} />
      <Hoja x={340} y={330} r={-20} e={0.9} color={p.decor} o={0.18} />
      <Hoja x={40} y={430} r={70} e={1.2} color={p.decor} o={0.16} />
      <Hoja x={360} y={500} r={120} e={1} color={p.decorSuave} o={0.25} />
      <Path
        d="M0 690 C20 650 60 650 75 680 C90 640 140 640 150 680 C170 645 215 650 225 685 C245 650 290 650 300 690 C320 655 370 655 400 685 L400 800 L0 800 Z"
        fill={p.decor}
        opacity={0.1}
      />
      <Path
        d="M0 740 C30 705 70 705 90 735 C110 700 160 700 180 735 C200 705 250 705 270 740 C290 705 340 705 360 740 C375 720 390 720 400 730 L400 800 L0 800 Z"
        fill={p.decor}
        opacity={0.16}
      />
    </>
  );
}

function Kiri({ p }: { p: Paleta }) {
  const bruma = (y: number, o: number) => (
    <Path
      key={y}
      d={`M-20 ${y} C60 ${y - 18} 120 ${y + 14} 200 ${y - 4} C280 ${y - 20} 340 ${y + 10} 420 ${y - 6} L420 ${y + 22} C340 ${y + 34} 280 ${y + 6} 200 ${y + 20} C120 ${y + 36} 60 ${y + 6} -20 ${y + 24} Z`}
      fill={p.decorSuave}
      opacity={o}
    />
  );
  // Olas: arcos concéntricos al estilo seigaiha.
  const olas: string[] = [];
  for (let fila = 0; fila < 3; fila++) {
    for (let i = -1; i < 9; i++) {
      const cx = i * 50 + (fila % 2) * 25;
      const cy = 720 + fila * 28;
      for (const r of [24, 16, 8]) olas.push(`M${cx - r} ${cy} A${r} ${r} 0 0 1 ${cx + r} ${cy}`);
    }
  }
  return (
    <>
      {bruma(90, 0.35)}
      {bruma(250, 0.25)}
      {bruma(430, 0.2)}
      {bruma(600, 0.3)}
      <Path d={olas.join(' ')} stroke={p.decor} strokeWidth={2} fill="none" opacity={0.18} />
    </>
  );
}

function Suna({ p }: { p: Paleta }) {
  return (
    <>
      <Circle cx={90} cy={150} r={80} fill={p.decorSuave} opacity={0.3} />
      <Path
        d="M180 260 C240 250 300 262 380 250 M150 290 C220 282 260 292 330 284 M220 320 C270 314 320 322 400 314"
        stroke={p.decor}
        strokeWidth={2}
        fill="none"
        opacity={0.25}
        strokeLinecap="round"
      />
      <Path
        d="M0 600 C80 560 160 560 230 600 C300 640 350 590 400 580 L400 800 L0 800 Z"
        fill={p.decorSuave}
        opacity={0.3}
      />
      <Path
        d="M0 670 C60 640 120 650 180 680 C250 715 320 650 400 660 L400 800 L0 800 Z"
        fill={p.decor}
        opacity={0.18}
      />
      <Path d="M0 740 C90 710 200 760 280 735 C330 720 370 728 400 735 L400 800 L0 800 Z" fill={p.decor} opacity={0.2} />
    </>
  );
}

function Iwa({ p }: { p: Paleta }) {
  return (
    <>
      <Path
        d="M0 560 L50 480 L80 520 L140 410 L190 500 L230 450 L290 540 L330 470 L400 560 L400 800 L0 800 Z"
        fill={p.decorSuave}
        opacity={0.22}
      />
      <Path
        d="M0 650 L40 600 L90 640 L150 560 L210 650 L260 610 L320 670 L370 620 L400 650 L400 800 L0 800 Z"
        fill={p.decor}
        opacity={0.16}
      />
      <Path
        d="M140 410 L130 470 L150 500 M330 470 L320 520 M150 560 L160 610 L140 640 M0 720 L400 700 M0 760 L400 745"
        stroke={p.decor}
        strokeWidth={2}
        fill="none"
        opacity={0.25}
      />
      <Path d="M300 80 L330 60 L360 85 L345 115 L310 112 Z" fill={p.decor} opacity={0.08} />
      <Path d="M40 260 L62 248 L80 266 L66 284 L44 280 Z" fill={p.decor} opacity={0.08} />
    </>
  );
}

function Kumo({ p }: { p: Paleta }) {
  const nube = (x: number, y: number, e: number, o: number) => (
    <G key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${e})`} opacity={o}>
      <Path
        d="M-60 20 C-80 20 -80 -6 -58 -6 C-58 -32 -24 -38 -12 -18 C-4 -42 40 -42 44 -12 C68 -16 76 20 50 20 Z"
        fill={p.decor}
      />
      <Path d="M-20 4 c0 -12 18 -12 18 0 c0 7 -10 8 -10 2" stroke={p.fondo} strokeWidth={4} fill="none" />
    </G>
  );
  return (
    <>
      {nube(320, 70, 1.3, 0.12)}
      {nube(70, 150, 0.9, 0.09)}
      {nube(340, 640, 1.6, 0.12)}
      {nube(60, 700, 1.4, 0.14)}
      <Path
        d="M250 160 L215 260 L245 255 L200 380"
        stroke={p.decorSuave}
        strokeWidth={6}
        fill="none"
        opacity={0.4}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <Path d="M0 780 C100 760 300 790 400 770 L400 800 L0 800 Z" fill={p.decor} opacity={0.12} />
    </>
  );
}

const ESCENAS: Record<IdTema, (props: { p: Paleta }) => React.ReactElement> = {
  COMUN: Comun,
  KONOHA: Konoha,
  KIRI: Kiri,
  SUNA: Suna,
  IWA: Iwa,
  KUMO: Kumo,
};

/** Fondo completo: papel, fibras, paisaje y (en las aldeas) el símbolo muy tenue. */
export const Paisaje = memo(function Paisaje({
  tema,
  paleta,
  renegado = false,
  simbolo,
}: {
  tema: IdTema;
  paleta: Paleta;
  renegado?: boolean;
  /** Símbolo de la marca de agua: la aldea del PJ (por defecto, la del tema). */
  simbolo?: Aldea | null;
}) {
  const marca = simbolo ?? (tema === 'COMUN' ? null : tema);
  const Escena = ESCENAS[tema];
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: paleta.fondo }]} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 400 800" preserveAspectRatio="xMidYMax slice">
        <Path d={FIBRAS} stroke={paleta.decorSuave} strokeWidth={0.8} fill="none" opacity={0.25} />
        <G opacity={renegado ? 0.65 : 1}>
          <Escena p={paleta} />
        </G>
        {renegado ? (
          // Tres zarpazos de tinta roja cruzando el papel.
          <Path
            d="M250 110 L370 300 M232 130 L345 330 M214 156 L318 352"
            stroke={paleta.sello}
            strokeWidth={5}
            strokeLinecap="round"
            opacity={0.14}
          />
        ) : null}
      </Svg>
      {tema !== 'COMUN' && marca ? (
        <View style={styles.marcaAgua}>
          <SimboloAldea
            aldea={marca}
            tamano={220}
            color={paleta.decor}
            opacidad={renegado ? 0.08 : 0.05}
            grosor={5}
            tachado={renegado}
            colorTachado={paleta.sello}
          />
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  marcaAgua: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
});
