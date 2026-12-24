/**
 * Los seis paisajes de la app, en estampa: cielo, astro y planos que se acercan. Cada uno se dibuja una
 * sola vez, a todo color; paisajes.tsx decide el encuadre y si lleva un velo de papel encima.
 * El primer plano queda abajo (de y = 640 a 800) y el pueblo, hacia y = 560: es lo que enseña la estampa del menú.
 */
import type { ReactElement } from 'react';
import { Circle, G, Path, Rect } from 'react-native-svg';

import type { ColoresEscena, IdTema } from '@/theme';
import {
  aguja,
  azarDe,
  bosque,
  bruma,
  lomas,
  NUBE,
  olas,
  pagoda,
  pajaros,
  penon,
  pino,
  sierra,
  tejado,
  torii,
  X0,
  X1,
} from './trazos';

type Escena = (props: { c: ColoresEscena }) => ReactElement;

/** Sol o luna con su resplandor. */
function Astro({ x, y, r, c }: { x: number; y: number; r: number; c: ColoresEscena }) {
  return (
    <>
      <Circle cx={x} cy={y} r={r * 2.1} fill={c.astro} opacity={0.13} />
      <Circle cx={x} cy={y} r={r * 1.5} fill={c.astro} opacity={0.2} />
      <Circle cx={x} cy={y} r={r} fill={c.astro} />
    </>
  );
}

function Nube({ x, y, e, c, o = 1 }: { x: number; y: number; e: number; c: ColoresEscena; o?: number }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${e} ${Math.abs(e)})`} opacity={o}>
      <Path d={NUBE.cuerpo} fill={c.nube} stroke={c.plano1} strokeWidth={1.6} />
      <Path d={NUBE.panza} fill={c.plano1} opacity={0.35} />
      <Path d={NUBE.volutas} stroke={c.plano1} strokeWidth={2.6} strokeLinecap="round" fill="none" />
    </G>
  );
}

function Pino({ x, y, e, tronco, copa }: { x: number; y: number; e: number; tronco: string; copa: string }) {
  const p = pino(x, y, e);
  return (
    <>
      <Path d={p.tronco} stroke={tronco} strokeWidth={3.4 * Math.abs(e)} strokeLinecap="round" fill="none" />
      <Path d={p.copas} fill={copa} />
    </>
  );
}

function Pagoda({ x, y, ancho, pisos, c, muro }: { x: number; y: number; ancho: number; pisos: number; c: ColoresEscena; muro: string }) {
  const p = pagoda(x, y, ancho, pisos);
  return (
    <>
      <Path d={p.muros} fill={muro} />
      <Path d={p.tejados} fill={c.detalle} />
    </>
  );
}

/* ------------------------------------------------------------------ Común */

const COMUN = {
  lejos: sierra(11, 590, 70, 120),
  medio: lomas(5, 640, 50, 170),
  cerca: bosque(9, 700, 26),
  frente: lomas(21, 770, 44, 210),
};

/** Amanecer azul y naranja: el monte nevado, una pagoda y un torii. */
const Comun: Escena = ({ c }) => (
  <>
    <Astro x={262} y={420} r={74} c={c} />
    <Path d={bruma(-20, 150, 190)} fill={c.nube} opacity={0.55} />
    <Path d={bruma(250, 236, 200, 12)} fill={c.nube} opacity={0.6} />
    <Path d={bruma(-330, 260, 260)} fill={c.nube} opacity={0.5} />
    <Path d={bruma(520, 170, 260)} fill={c.nube} opacity={0.5} />
    <Path d={pajaros([[62, 236, 1], [88, 222, 0.8], [104, 244, 0.7]])} stroke={c.plano3} strokeWidth={2} fill="none" strokeLinecap="round" />
    <Path d={COMUN.lejos} fill={c.plano1} />
    <Path d="M-130 640 C-30 600 60 480 118 404 L132 410 L146 400 L160 411 L174 402 C236 484 330 600 440 640 Z" fill={c.plano2} />
    <Path d="M118 404 L132 410 L146 400 L160 411 L174 402 C190 424 206 446 224 468 L206 458 L196 478 L178 454 L164 484 L146 456 L130 480 L116 456 L98 474 L84 462 L66 470 C86 446 104 422 118 404 Z" fill={c.luz} />
    <Path d={bruma(-60, 566, 300, 13)} fill={c.nube} opacity={0.75} />
    <Path d={bruma(230, 590, 280, 13)} fill={c.nube} opacity={0.7} />
    <Pagoda x={62} y={640} ancho={74} pisos={4} c={c} muro={c.luz} />
    <Path d={COMUN.medio} fill={c.plano3} />
    <Path d={COMUN.cerca} fill={c.plano4} />
    <Path d={COMUN.frente} fill={c.frente} />
    <Path d={torii(306, 750, 1.35)} fill={c.detalle} />
    <Pino x={-150} y={752} e={2} tronco={c.frente} copa={c.plano4} />
    <Pino x={600} y={752} e={-2.2} tronco={c.frente} copa={c.plano4} />
  </>
);

/* ----------------------------------------------------------------- Konoha */

const HOJA = 'M0 -10 C7 -6 7 6 0 11 C-7 6 -7 -6 0 -10 Z';

function Hoja({ x, y, r, e, color, nervio }: { x: number; y: number; r: number; e: number; color: string; nervio: string }) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${r}) scale(${e})`}>
      <Path d={HOJA} fill={color} />
      <Path d="M0 -7 L0 13" stroke={nervio} strokeWidth={1} opacity={0.6} />
    </G>
  );
}

/** Cinco peinados para los rostros de la montaña. */
const PEINADOS = [
  'M-19 6 C-24 -26 24 -26 19 6 L15 -6 L-15 -6 Z M-19 4 L-19 26 L-14 20 Z M19 4 L19 26 L14 20 Z',
  'M-18 4 L-24 -8 L-16 -10 L-20 -22 L-8 -17 L-2 -27 L5 -17 L18 -22 L15 -10 L24 -7 L18 4 L12 -5 L0 -9 L-12 -5 Z',
  'M-18 2 L-19 -10 L-9 -19 L0 -22 L9 -19 L19 -10 L18 2 L12 -7 L-12 -7 Z',
  'M-18 6 L-26 2 L-19 -6 L-26 -14 L-14 -14 L-14 -25 L-3 -18 L6 -27 L10 -16 L23 -19 L18 -8 L27 0 L18 6 L10 -8 L2 -2 L-6 -9 Z',
  'M-18 4 C-22 -22 -4 -24 0 -17 C4 -24 22 -22 18 4 L4 -12 L-4 -12 Z M-19 2 L-22 30 L-15 22 Z M19 2 L22 30 L15 22 Z',
];

const KONOHA = {
  lejos: lomas(3, 520, 80, 150),
  medio: bosque(17, 610, 30),
  cerca: bosque(29, 690, 40),
  frente: bosque(43, 762, 52),
  casas: (() => {
    const azar = azarDe(8);
    const casas: { x: number; y: number; w: number }[] = [];
    for (let x = X0 + 10; x < X1; x += 34 + azar() * 16) casas.push({ x, y: 604 - azar() * 26, w: 36 + azar() * 16 });
    return casas.filter((k) => Math.abs(k.x - 200) > 58);
  })(),
};

/** La montaña de los rostros, la torre del Hokage y el bosque. */
const Konoha: Escena = ({ c }) => (
  <>
    <Astro x={86} y={330} r={52} c={c} />
    <Path d={bruma(190, 210, 210)} fill={c.nube} opacity={0.6} />
    <Path d={bruma(-40, 300, 160, 12)} fill={c.nube} opacity={0.5} />
    <Path d={bruma(-360, 230, 260)} fill={c.nube} opacity={0.5} />
    <Path d={bruma(540, 280, 250)} fill={c.nube} opacity={0.5} />
    <Path d={KONOHA.lejos} fill={c.plano1} />
    <Path d="M-70 640 L-56 520 L-34 486 L-28 440 L10 424 L52 430 L96 412 L170 418 L236 406 L300 414 L352 408 L400 430 L424 470 L446 500 L470 640 Z" fill={c.plano2} />
    <Path d="M10 424 L52 430 L96 412 L170 418 L236 406 L300 414 L352 408 L400 430 L392 438 L340 422 L296 428 L236 420 L170 432 L98 426 L54 444 L-28 452 L-28 440 Z" fill={c.plano3} opacity={0.75} />
    {PEINADOS.map((d, i) => (
      <G key={i} transform={`translate(${44 + i * 77} ${466 + (i % 2) * 5}) scale(1.4)`}>
        <Path d="M-17 -10 L17 -10 L17 10 C16 22 8 29 0 30 C-8 29 -16 22 -17 10 Z" fill={c.luz} opacity={0.5} />
        <Path d="M-12 2 L-4 2.6 M4 2.6 L12 2 M0 4 L-3 14 L2 15 M-6 21 L6 21" stroke={c.frente} strokeWidth={1.7} strokeLinecap="round" fill="none" opacity={0.5} />
        <Path d={d} fill={c.frente} opacity={0.3} />
      </G>
    ))}
    <Path d={bruma(-30, 540, 190, 12)} fill={c.nube} opacity={0.55} />
    <Path d={bruma(270, 548, 190, 12)} fill={c.nube} opacity={0.55} />
    <Path d={KONOHA.medio} fill={c.plano3} />
    {KONOHA.casas.map((k, i) => (
      <G key={i}>
        <Rect x={k.x - k.w * 0.38} y={k.y - 2} width={k.w * 0.76} height={50} fill={c.luz} />
        <Path d={tejado(k.x, k.y, k.w, 15)} fill={i % 3 === 1 ? c.plano4 : c.detalle} opacity={i % 3 === 2 ? 0.8 : 1} />
        <Rect x={k.x - 4} y={k.y + 7} width={8} height={9} fill={c.plano4} opacity={0.75} />
      </G>
    ))}
    {/* La torre del Hokage: tres tambores rojos. */}
    <G transform="translate(0 26)">
      <Rect x={160} y={566} width={80} height={90} rx={6} fill={c.detalle} />
      <Rect x={170} y={542} width={60} height={30} rx={5} fill={c.luz} />
      <Path d={tejado(200, 570, 98, 15)} fill={c.plano4} />
      <Rect x={180} y={522} width={40} height={22} rx={4} fill={c.detalle} />
      <Path d={tejado(200, 545, 74, 13)} fill={c.plano4} />
      <Path d={tejado(200, 525, 52, 15)} fill={c.plano4} />
      <Circle cx={200} cy={594} r={11} fill={c.luz} />
      <Path d="M200 585 L206 603 L194 603 Z" fill={c.detalle} />
    </G>
    <Path d={KONOHA.cerca} fill={c.plano4} />
    <Path d={KONOHA.frente} fill={c.frente} />
    {/* Rama en la esquina, con las hojas al viento. */}
    <Path d="M410 -6 C372 34 330 52 268 60 M352 42 C346 66 330 88 312 100 M330 50 C314 36 300 28 282 24" stroke={c.frente} strokeWidth={5} fill="none" strokeLinecap="round" />
    {(
      [
        [268, 62, -80, 1.5], [290, 48, -20, 1.4], [282, 24, -70, 1.4], [306, 30, 20, 1.3], [312, 102, 200, 1.6], [334, 82, 130, 1.4],
        [350, 62, 100, 1.3], [316, 66, 190, 1.5], [372, 40, 150, 1.6], [340, 30, 10, 1.4], [388, 14, 170, 1.5], [366, 14, 0, 1.4],
      ] as const
    ).map(([x, y, r, e]) => (
      <Hoja key={`${x}-${y}`} x={x} y={y} r={r} e={e} color={c.plano3} nervio={c.frente} />
    ))}
    <Hoja x={214} y={128} r={50} e={1.2} color={c.detalle} nervio={c.frente} />
    <Hoja x={150} y={186} r={-30} e={1} color={c.plano3} nervio={c.frente} />
    <Hoja x={60} y={236} r={80} e={0.9} color={c.detalle} nervio={c.frente} />
  </>
);

/* ------------------------------------------------------------------- Kiri */

const MAR = olas(716, 9);

/** Peñones que salen de la niebla, luna pálida y un torii en el mar. */
const Kiri: Escena = ({ c }) => (
  <>
    <Astro x={300} y={250} r={46} c={c} />
    <Path d={[penon(-330, 420, 90), penon(-180, 380, 70), penon(40, 340, 74), penon(120, 420, 60), penon(360, 400, 84), penon(560, 360, 80), penon(720, 430, 100)].join(' ')} fill={c.plano1} />
    <Path d={bruma(-60, 500, 330, 20)} fill={c.nube} opacity={0.6} />
    <Path d={bruma(300, 470, 360, 20)} fill={c.nube} opacity={0.5} />
    <Path d={bruma(-420, 480, 300, 20)} fill={c.nube} opacity={0.55} />
    <Path d={[penon(-250, 470, 100), penon(-60, 500, 96), penon(210, 440, 84), penon(296, 520, 74), penon(480, 470, 110), penon(660, 510, 90)].join(' ')} fill={c.plano2} />
    <Pagoda x={214} y={446} ancho={44} pisos={3} c={c} muro={c.luz} />
    <Pino x={-62} y={504} e={0.8} tronco={c.plano4} copa={c.plano3} />
    <Pino x={296} y={524} e={-0.75} tronco={c.plano4} copa={c.plano3} />
    <Pino x={480} y={476} e={0.9} tronco={c.plano4} copa={c.plano3} />
    <Path d={bruma(120, 580, 340, 20)} fill={c.nube} opacity={0.75} />
    <Path d={bruma(-300, 590, 320, 20)} fill={c.nube} opacity={0.7} />
    <Path d={bruma(520, 580, 320, 20)} fill={c.nube} opacity={0.7} />
    <Path d={[penon(44, 540, 104), penon(-350, 560, 130), penon(620, 560, 120)].join(' ')} fill={c.plano3} />
    <Pino x={30} y={546} e={1.15} tronco={c.frente} copa={c.plano4} />
    <Rect x={X0} y={672} width={X1 - X0} height={140} fill={c.plano3} opacity={0.55} />
    <Path d={bruma(-40, 652, 260, 14)} fill={c.nube} opacity={0.7} />
    <Path d={torii(286, 704, 1.45)} fill={c.detalle} />
    {/* Barca con farol. */}
    <G transform="translate(140 682) scale(1.15)">
      <Path d="M-34 -4 Q0 12 38 -8 Q32 12 14 13 L-16 13 Q-30 10 -34 -4 Z" fill={c.frente} />
      <Path d="M22 -2 L26 -30 L34 -30" stroke={c.frente} strokeWidth={2} fill="none" />
      <Circle cx={34} cy={-23} r={14} fill={c.luz} opacity={0.3} />
      <Circle cx={34} cy={-23} r={5} fill={c.luz} />
      <Path d="M-8 2 C-12 -14 -6 -20 0 -20 C6 -20 10 -12 8 2 Z M-10 -18 L0 -28 L11 -18 Z" fill={c.frente} />
    </G>
    <Path d={MAR.relleno} fill={c.plano4} />
    <Path d={MAR.lineas} stroke={c.nube} strokeWidth={1.8} fill="none" opacity={0.5} />
  </>
);

/* ------------------------------------------------------------------- Suna */

const mesa = (x: number, y: number, w: number) =>
  `M${x - w * 0.62} 700 L${x - w * 0.5} ${y + 40} L${x - w * 0.42} ${y + 6} L${x - w * 0.36} ${y} L${x + w * 0.34} ${y - 4} L${x + w * 0.42} ${y + 10} L${x + w * 0.48} ${y + 52} L${x + w * 0.64} 700 Z`;

/** Casa redonda de adobe: cuerpo, cúpula y ventanas. */
function Adobe({ x, y, w, h, c, claro }: { x: number; y: number; w: number; h: number; c: ColoresEscena; claro?: boolean }) {
  const r = w / 2;
  return (
    <>
      <Path d={`M${x - r} ${y} L${x - r} ${y - h} A${r} ${r * 0.85} 0 0 1 ${x + r} ${y - h} L${x + r} ${y} Z`} fill={claro ? c.luz : c.detalle} />
      <Path d={`M${x + r * 0.35} ${y} L${x + r * 0.35} ${y - h - r * 0.76} A${r} ${r * 0.85} 0 0 1 ${x + r} ${y - h} L${x + r} ${y} Z`} fill={c.plano4} opacity={0.28} />
      <Circle cx={x - r * 0.3} cy={y - h - r * 0.1} r={w * 0.08} fill={c.frente} opacity={0.75} />
      <Path d={`M${x - r * 0.6} ${y - 12} v-9 a5 5 0 0 1 10 0 v9 Z`} fill={c.frente} opacity={0.7} />
      <Path d={`M${x - r} ${y - h * 0.45} L${x + r} ${y - h * 0.45}`} stroke={c.plano4} strokeWidth={1.4} opacity={0.5} />
    </>
  );
}

const CASAS_SUNA: [number, number, number, number, boolean][] = [
  [-330, 654, 50, 34, true], [-280, 650, 38, 52, false], [-232, 656, 54, 26, true], [-150, 652, 44, 44, false], [-100, 656, 58, 30, true], [-46, 652, 40, 56, false],
  [16, 650, 46, 40, true], [62, 652, 40, 62, false], [106, 656, 52, 34, true], [292, 656, 54, 36, false], [338, 652, 42, 60, true], [384, 656, 50, 30, false],
  [440, 652, 40, 54, true], [496, 656, 56, 30, false], [560, 652, 44, 48, true], [640, 656, 54, 30, false], [700, 652, 40, 50, true], [760, 656, 52, 30, false],
];

/** Sol enorme, la muralla de roca con su garganta, casas de adobe y dunas. */
const Suna: Escena = ({ c }) => (
  <>
    <Astro x={206} y={400} r={92} c={c} />
    <Path d={bruma(-60, 210, 220, 12)} fill={c.nube} opacity={0.6} />
    <Path d={bruma(270, 280, 190, 12)} fill={c.nube} opacity={0.6} />
    <Path d={bruma(-380, 300, 250)} fill={c.nube} opacity={0.5} />
    <Path d={bruma(560, 220, 240)} fill={c.nube} opacity={0.5} />
    <Path d={[mesa(-300, 500, 170), mesa(-90, 470, 130), mesa(60, 520, 90), mesa(330, 486, 120), mesa(500, 520, 150), mesa(690, 470, 160)].join(' ')} fill={c.plano1} />
    {/* La muralla, abierta por la garganta. */}
    <Path d="M-420 700 L-420 560 L-340 548 L-260 566 L-180 540 L-90 552 L-20 530 L60 544 L120 528 L158 538 L170 580 L166 700 Z M244 700 L238 584 L250 536 L300 526 L360 546 L430 532 L520 552 L600 538 L700 560 L820 544 L820 700 Z" fill={c.plano2} />
    <Path d="M-420 590 L-180 576 L60 582 L166 570 M242 572 L360 584 L600 574 L820 584 M-420 618 L-90 606 L166 612 M242 614 L520 606 L820 618" stroke={c.plano3} strokeWidth={2} fill="none" opacity={0.6} />
    {CASAS_SUNA.map(([x, y, w, h, claro]) => (
      <Adobe key={x} x={x} y={y + 14} w={w} h={h} c={c} claro={claro} />
    ))}
    {/* La esfera del Kazekage. */}
    <Path d="M160 672 L166 616 L244 616 L250 672 Z" fill={c.plano3} />
    <Circle cx={205} cy={592} r={40} fill={c.luz} />
    <Path d="M205 552 A40 40 0 0 1 205 632 A54 54 0 0 0 205 552 Z" fill={c.plano4} opacity={0.3} />
    <Path d="M166 596 L244 596 M168 606 L242 606" stroke={c.plano3} strokeWidth={2} />
    <Path d="M176 588 v-7 a3 3 0 0 1 6 0 v7 Z M188 588 v-9 a3 3 0 0 1 6 0 v9 Z M200 588 v-10 a3 3 0 0 1 6 0 v10 Z M212 588 v-9 a3 3 0 0 1 6 0 v9 Z M224 588 v-7 a3 3 0 0 1 6 0 v7 Z" fill={c.frente} opacity={0.7} />
    <Path d="M194 672 L194 640 A11 11 0 0 1 216 640 L216 672 Z" fill={c.frente} opacity={0.65} />
    {/* Dunas: cada cresta separa la cara al sol de la sombra. */}
    <Path d="M-420 684 C-300 650 -220 656 -130 676 C-40 694 40 656 130 662 C230 668 300 700 400 676 C520 650 620 660 820 690 L820 820 L-420 820 Z" fill={c.plano3} />
    <Path d="M130 662 C170 684 120 712 170 742 L420 742 C380 712 420 690 400 676 C300 700 230 668 130 662 Z M-300 660 C-260 690 -300 716 -250 742 L-60 742 C-110 716 -90 690 -130 676 C-200 658 -250 654 -300 660 Z M560 656 C600 690 560 716 620 742 L820 742 L820 690 C720 672 640 658 560 656 Z" fill={c.plano4} opacity={0.4} />
    <Path d="M-420 752 C-320 716 -200 724 -110 748 C-10 774 70 712 180 714 C290 716 330 756 420 744 C560 724 680 730 820 756 L820 820 L-420 820 Z" fill={c.plano4} />
    <Path d="M180 714 C230 744 170 776 240 820 L820 820 L820 756 C680 730 560 724 420 744 C330 756 290 716 180 714 Z M-240 726 C-190 752 -240 786 -190 820 L-20 820 C-60 790 -70 762 -110 748 C-150 736 -190 728 -240 726 Z" fill={c.frente} opacity={0.5} />
    {/* Remolinos de viento. */}
    <Path d="M20 330 C80 318 120 338 168 326 C196 318 190 298 174 302 C164 306 168 316 178 314 M236 350 C290 338 330 356 378 344 C402 336 396 318 382 322 M40 350 C70 344 96 352 122 348" stroke={c.nube} strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.85} />
  </>
);

/* -------------------------------------------------------------------- Iwa */

const IWA = {
  lejos: [-380, -290, -200, -110, -40, 48, 128, 250, 340, 420, 510, 610, 700, 780].map((x, i) => aguja(x, 420 + ((i * 67) % 90), 62 + ((i * 31) % 34))),
  medio: ([[-330, 480, 100], [-160, 500, 90], [6, 440, 96], [116, 530, 70], [306, 470, 104], [396, 540, 76], [560, 480, 100], [720, 510, 96]] as const).map(([x, y, w]) => aguja(x, y, w)),
  frente: 'M-420 820 L-420 700 L-350 688 L-300 716 L-210 700 L-150 728 L-70 706 L-10 722 L50 700 L96 730 L170 742 L250 726 L300 738 L352 704 L410 712 L470 690 L560 724 L640 700 L740 722 L820 696 L820 820 Z',
};

/** Casa-torre de tejado cónico, encaramada a la roca. */
function CasaRoca({ x, y, e, c }: { x: number; y: number; e: number; c: ColoresEscena }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${e})`}>
      <Path d="M-13 2 L-11 -22 L11 -22 L13 2 Z" fill={c.luz} />
      <Path d="M3 2 L3 -22 L11 -22 L13 2 Z" fill={c.plano4} opacity={0.3} />
      <Path d="M-19 -20 C-10 -25 -4 -36 0 -48 C4 -36 10 -25 19 -20 Z" fill={c.detalle} />
      <Rect x={-7} y={-16} width={6} height={8} rx={3} fill={c.frente} opacity={0.8} />
    </G>
  );
}

/** Agujas de piedra unidas por puentes, con las casas en lo alto. */
const Iwa: Escena = ({ c }) => (
  <>
    <Astro x={118} y={300} r={56} c={c} />
    <Path d={bruma(220, 200, 210)} fill={c.nube} opacity={0.6} />
    <Path d={bruma(-70, 246, 170, 12)} fill={c.nube} opacity={0.55} />
    <Path d={bruma(-380, 200, 250)} fill={c.nube} opacity={0.5} />
    <Path d={bruma(550, 260, 240)} fill={c.nube} opacity={0.5} />
    <Path d={pajaros([[250, 330, 1.1], [280, 316, 0.9], [300, 340, 0.8]])} stroke={c.plano4} strokeWidth={2.2} fill="none" strokeLinecap="round" />
    <Path d={IWA.lejos.map((a) => a.entera).join(' ')} fill={c.plano1} />
    <Path d={IWA.lejos.map((a) => a.luz).join(' ')} fill={c.luz} opacity={0.22} />
    <Path d={bruma(-40, 590, 300, 16)} fill={c.nube} opacity={0.6} />
    <Path d={bruma(280, 610, 300, 16)} fill={c.nube} opacity={0.55} />
    {/* Puentes colgantes, por detrás de las agujas. */}
    <Path d="M36 520 Q80 556 104 560 M340 540 Q372 566 384 566 M36 548 Q160 610 276 556 M-150 540 Q-80 580 -30 548 M600 540 Q660 580 700 552" stroke={c.frente} strokeWidth={3} fill="none" />
    <Path d={IWA.medio.map((a) => a.entera).join(' ')} fill={c.plano2} />
    <Path d={IWA.medio.map((a) => a.luz).join(' ')} fill={c.luz} opacity={0.3} />
    <Path d="M-32 540 L36 552 M-36 590 L48 600 M274 570 L344 580 M268 624 L352 632 M96 610 L142 618 M372 620 L426 626 M-360 580 L-290 590 M530 590 L604 598" stroke={c.plano4} strokeWidth={2} opacity={0.35} />
    <CasaRoca x={0} y={444} e={0.95} c={c} />
    <CasaRoca x={300} y={476} e={1.05} c={c} />
    <CasaRoca x={114} y={536} e={0.72} c={c} />
    <CasaRoca x={394} y={546} e={0.75} c={c} />
    <CasaRoca x={-332} y={486} e={0.95} c={c} />
    <CasaRoca x={556} y={486} e={0.95} c={c} />
    <CasaRoca x={718} y={516} e={0.85} c={c} />
    {/* El arco de la entrada, al frente. */}
    <Path d="M150 820 L156 690 L148 640 L176 596 L232 588 L268 616 L282 664 L276 720 L290 820 L246 820 L240 700 C236 660 196 660 192 702 L188 820 Z" fill={c.plano3} />
    <Path d="M150 820 L156 690 L148 640 L176 596 L196 594 L172 646 L178 700 L168 820 Z" fill={c.luz} opacity={0.3} />
    <CasaRoca x={214} y={594} e={1.1} c={c} />
    <Path d={IWA.frente} fill={c.plano4} />
    <Path d="M-420 820 L-420 776 L-300 760 L-180 782 L-60 764 L60 784 L190 770 L300 786 L420 762 L560 784 L700 766 L820 780 L820 820 Z" fill={c.frente} />
  </>
);

/* ------------------------------------------------------------------- Kumo */

const KUMO = {
  lejos: ([[-360, 470, 90], [-220, 430, 80], [-60, 480, 80], [70, 400, 84], [170, 470, 64], [330, 420, 88], [470, 470, 80], [600, 410, 90], [740, 470, 90]] as const).map(([x, y, w]) => penon(x, y, w)).join(' '),
  nubesAtras: [[-330, 604, 1.2], [-150, 590, 1.4], [20, 610, 1.1], [150, 596, 1.3], [300, 606, 1.2], [440, 592, 1.3], [600, 606, 1.3], [760, 594, 1.2]],
  nubesDelante: [[-360, 700, 1.7], [-190, 690, -1.6], [-40, 704, 1.5], [100, 694, 1.6], [250, 706, -1.5], [390, 692, 1.7], [550, 702, -1.6], [710, 694, 1.7]],
  nubesFrente: [[-280, 776, 2.1], [-90, 782, -2], [60, 778, 2.1], [240, 784, -2.1], [420, 776, 2], [620, 782, -2.1], [790, 776, 2]],
} as const;

/** Cumbres sobre un mar de nubes de volutas, con la torre redonda y el rayo. */
const Kumo: Escena = ({ c }) => (
  <>
    <Astro x={296} y={280} r={50} c={c} />
    <Nube x={60} y={120} e={1.05} c={c} o={0.7} />
    <Nube x={350} y={176} e={-0.8} c={c} o={0.6} />
    <Nube x={-260} y={200} e={1.2} c={c} o={0.6} />
    <Nube x={620} y={150} e={1.2} c={c} o={0.6} />
    <Path d="M96 160 L62 252 L88 246 L58 330 L122 226 L94 232 L118 164 Z" fill={c.luz} />
    <Path d="M640 200 L608 288 L632 282 L604 360 L664 262 L638 268 L660 204 Z" fill={c.luz} />
    <Path d={KUMO.lejos} fill={c.plano1} />
    {KUMO.nubesAtras.map(([x, y, e]) => (
      <Nube key={x} x={x} y={y - 60} e={e} c={c} o={0.6} />
    ))}
    <Path d={[penon(200, 486, 130), penon(20, 560, 90), penon(384, 550, 90), penon(-260, 520, 120), penon(620, 510, 130)].join(' ')} fill={c.plano2} />
    {/* La torre del Raikage: tambores azules con aro dorado. */}
    <G transform="translate(202 494)">
      <Path d="M-38 6 L-34 -30 L34 -30 L38 6 Z" fill={c.plano4} />
      <Rect x={-40} y={-34} width={80} height={6} rx={3} fill={c.luz} />
      <Path d="M-25 -34 L-23 -58 L23 -58 L25 -34 Z" fill={c.plano3} />
      <Rect x={-28} y={-62} width={56} height={5} rx={2.5} fill={c.luz} />
      <Path d="M-21 -62 A21 21 0 0 1 21 -62 Z" fill={c.detalle} />
      <Path d="M-1.4 -82 L0 -104 L1.4 -82 Z" fill={c.luz} stroke={c.luz} />
      <Path d="M-24 -20 v14 M-12 -20 v14 M0 -20 v14 M12 -20 v14 M24 -20 v14 M-12 -52 v10 M0 -52 v10 M12 -52 v10" stroke={c.luz} strokeWidth={3.4} strokeLinecap="round" />
    </G>
    <Pagoda x={20} y={566} ancho={52} pisos={2} c={c} muro={c.luz} />
    <Pagoda x={384} y={556} ancho={52} pisos={3} c={c} muro={c.luz} />
    <Pagoda x={-260} y={526} ancho={66} pisos={3} c={c} muro={c.luz} />
    <Pagoda x={620} y={516} ancho={66} pisos={4} c={c} muro={c.luz} />
    {KUMO.nubesAtras.map(([x, y, e]) => (
      <Nube key={x} x={x + 40} y={y + 34} e={-e * 1.1} c={c} o={0.92} />
    ))}
    <Path d={[penon(120, 640, 110), penon(-120, 650, 120), penon(480, 640, 120)].join(' ')} fill={c.plano3} />
    <Pino x={112} y={646} e={1.1} tronco={c.frente} copa={c.plano4} />
    <Pino x={480} y={646} e={-1.2} tronco={c.frente} copa={c.plano4} />
    {KUMO.nubesDelante.map(([x, y, e]) => (
      <Nube key={x} x={x} y={y + 14} e={e} c={c} />
    ))}
    {KUMO.nubesFrente.map(([x, y, e]) => (
      <Nube key={x} x={x} y={y} e={e} c={c} />
    ))}
  </>
);

export const ESCENAS: Record<IdTema, Escena> = { COMUN: Comun, KONOHA: Konoha, KIRI: Kiri, SUNA: Suna, IWA: Iwa, KUMO: Kumo };
