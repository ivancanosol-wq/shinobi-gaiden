import { memo, type ReactNode } from 'react';
import { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Mask, Path, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';

import type { AspectoMapa, EstadoVisible, MapaPanel } from '@/api/tipos';
import { DIBUJO, FUEGO, HIELO, HONDURA, LAVA, MURO, NOCHE, SUELOS, VENENO, estiloTerreno, sueloDe, type Bloque, type TipoSuelo } from '@/components/mapa-skin';

/**
 * Los dibujos del mapa de combate, estilo ilustrado (Ivan, 23-12-2026): hierba, tierra, árboles, rocas,
 * edificios y agua vistos desde arriba. Cada cosa ocupa justo lo que mide en el motor: el dibujo no
 * engaña con las distancias. Los colores están en `mapa-skin.ts`; aquí, solo las formas.
 * Todo sale siempre igual para el mismo sitio (azar con semilla) y junta los detalles en pocos trazos,
 * para que el móvil no sufra.
 */
/** `clara`: la niebla clara. `contorno`: la que tiene la forma de lo que se toca. */
type Elemento = MapaPanel['elementos'][number] & { clara?: true; contorno?: { x: number; y: number }[] };
/** Lo que se ve del plano, en coordenadas del SVG (la «y» hacia abajo). */
export interface Vista {
  x: number;
  y: number;
  lado: number;
  alto: number;
}

const n = (v: number) => Math.round(v * 100) / 100;
const sinTildes = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Azar con semilla: el mismo sitio da siempre el mismo dibujo. */
function azar(...semilla: number[]): () => number {
  let s = 1779033703;
  for (const v of semilla) s = Math.imul(s ^ Math.round(v * 10 + 7919), 3432918353) ^ (s >>> 13);
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- Trazos ----

const punto = (x: number, y: number, r: number) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0`;
const raya = (x1: number, y1: number, x2: number, y2: number) => `M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}`;
const caja = (x: number, y: number, w: number, h: number) => `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z`;
const onda = (x: number, y: number, s: number) => `M${n(x - s)} ${n(y)}q${n(s / 2)} ${n(-s / 2)} ${n(s)} 0t${n(s)} 0`;
const mata = (x: number, y: number, s: number) => `M${n(x - s * 0.5)} ${n(y - s * 0.7)}L${n(x)} ${n(y)}L${n(x)} ${n(y - s)}M${n(x)} ${n(y)}L${n(x + s * 0.5)} ${n(y - s * 0.7)}`;
const llama = (x: number, y: number, s: number) => `M${n(x)} ${n(y - s)}q${n(s * 0.75)} ${n(s * 0.8)} ${n(s * 0.35)} ${n(s * 1.4)}q${n(-s * 0.35)} ${n(s * 0.35)} ${n(-s * 0.7)} 0q${n(-s * 0.4)} ${n(-s * 0.6)} ${n(s * 0.35)} ${n(-s * 1.4)}z`;
const rombo = (x: number, y: number, s: number) => `M${n(x)} ${n(y - s)}L${n(x + s * 0.5)} ${n(y)}L${n(x)} ${n(y + s)}L${n(x - s * 0.5)} ${n(y)}z`;

/** Contorno redondo con lóbulos: copas, rocas y charcos. `picos`: de recta en recta. */
function mancha(x: number, y: number, r: number, lados: number, irregular: number, semilla: () => number, picos = false): string {
  const p = Array.from({ length: lados }, (_, i) => {
    const a = (2 * Math.PI * i) / lados + semilla() * 0.2;
    const d = r * (1 - semilla() * irregular);
    return [x + d * Math.cos(a), y + d * Math.sin(a)] as const;
  });
  if (picos) return `M${p.map(([a, b]) => `${n(a)} ${n(b)}`).join('L')}z`;
  const medio = (i: number) => [(p[i]![0] + p[(i + 1) % lados]![0]) / 2, (p[i]![1] + p[(i + 1) % lados]![1]) / 2] as const;
  const [ix, iy] = medio(lados - 1);
  return `M${n(ix)} ${n(iy)}${p.map(([a, b], i) => `Q${n(a)} ${n(b)} ${n(medio(i)[0])} ${n(medio(i)[1])}`).join('')}z`;
}

/** Copa de árbol: arcos hacia fuera. */
function copa(x: number, y: number, r: number, lobulos: number, giro: number): string {
  const d = r * 0.9;
  const p = Array.from({ length: lobulos }, (_, i) => [x + d * Math.cos(giro + (2 * Math.PI * i) / lobulos), y + d * Math.sin(giro + (2 * Math.PI * i) / lobulos)] as const);
  const arco = d * Math.sin(Math.PI / lobulos) * 1.08;
  return `M${n(p[0]![0])} ${n(p[0]![1])}${p.map((_, i) => `A${n(arco)} ${n(arco)} 0 0 1 ${n(p[(i + 1) % lobulos]![0])} ${n(p[(i + 1) % lobulos]![1])}`).join('')}z`;
}

/** Estrella: pinos, palmeras y destellos. */
function estrella(x: number, y: number, r: number, puntas: number, dentro: number, giro: number): string {
  const p = Array.from({ length: puntas * 2 }, (_, i) => {
    const a = giro + (Math.PI * i) / puntas;
    const d = i % 2 ? r * dentro : r;
    return `${n(x + d * Math.cos(a))} ${n(y + d * Math.sin(a))}`;
  });
  return `M${p.join('L')}z`;
}

// ---- El suelo ----

/** Hierba, arena, calle, roca o cueva, según el lugar, con sus detalles pegados al plano. */
export const Suelo = memo(function Suelo({ lugar, suelo, ...vista }: { lugar?: string; suelo?: MapaPanel['suelo'] } & Vista) {
  const tipo: TipoSuelo = sueloDe(lugar, suelo);
  const s = SUELOS[tipo];
  // Celdas de tamaño fijo por escalones: al mover la vista, cada mata sigue en su sitio.
  const c = 2.5 * 2 ** Math.max(0, Math.ceil(Math.log2(vista.lado / 40)));
  const manchas: string[] = [];
  const claras: string[] = [];
  const trazos: string[] = [];
  const puntos: string[] = [];
  for (let i = Math.floor(vista.x / c); i * c < vista.x + vista.lado; i++) {
    for (let j = Math.floor(vista.y / c); j * c < vista.y + vista.alto; j++) {
      const r = azar(i, j, c);
      const x = (i + r()) * c;
      const y = (j + r()) * c;
      const que = r();
      if (tipo === 'calle') {
        // Losas a matajuntas.
        const fila = ((j % 2) + 2) % 2;
        trazos.push(raya((i + fila / 2) * c, j * c, (i + fila / 2) * c, (j + 1) * c), raya(i * c, j * c, (i + 1) * c, j * c));
        if (que < 0.16) manchas.push(caja((i + fila / 2) * c, j * c, c, c));
        else if (que > 0.88) claras.push(caja((i + fila / 2) * c, j * c, c, c));
        continue;
      }
      if (que < 0.1) manchas.push(mancha(x, y, c * (0.7 + r()), 7, 0.4, r));
      else if (que < 0.2) claras.push(mancha(x, y, c * (0.6 + r()), 7, 0.4, r));
      else if (que < 0.55) {
        const t = c * (0.12 + r() * 0.1);
        trazos.push(tipo === 'hierba' ? mata(x, y, t * 1.3) : tipo === 'arena' ? onda(x, y, t * 2.2) : raya(x, y, x + t * 2, y + t * (r() * 2 - 1)) + raya(x + t, y, x + t * 1.4, y + t));
      } else if (que > 0.86) puntos.push(punto(x, y, c * (0.03 + r() * 0.04)));
    }
  }
  const grosor = vista.lado * 0.0028;
  return (
    <G>
      <Rect x={vista.x} y={vista.y} width={vista.lado} height={vista.alto} fill={s.base} />
      <Path d={manchas.join('')} fill={s.oscuro} fillOpacity={0.45} />
      <Path d={claras.join('')} fill={s.claro} fillOpacity={0.5} />
      <Path d={trazos.join('')} stroke={s.trazo} strokeWidth={grosor} strokeOpacity={tipo === 'calle' ? 0.45 : 0.7} strokeLinecap="round" fill="none" />
      <Path d={puntos.join('')} fill={s.punto} />
    </G>
  );
});

// ---- El terreno de siempre ----

type Que = 'arbol' | 'cerezo' | 'pino' | 'palmera' | 'duna' | 'roca' | 'casa' | 'muralla' | 'valla' | 'madera' | 'barco' | 'cajas' | 'toldo' | 'pozo' | 'diana' | 'poste' | 'piedra';

/** Qué dibujar, por el nombre que le pone el lugar o el narrador. */
export function queEs(nombre: string, rect: boolean): Que {
  const t = sinTildes(nombre);
  const hay = (r: RegExp) => r.test(t);
  if (hay(/cerezo|sakura/)) return 'cerezo';
  if (hay(/\bpino|abeto|cipres/)) return 'pino';
  if (hay(/palmera/)) return 'palmera';
  if (hay(/arbol|roble|sauce|tronco|bambu|arbusto|seto/)) return 'arbol';
  if (hay(/duna/)) return 'duna';
  if (hay(/diana/)) return 'diana';
  if (hay(/pozo|fuente/)) return 'pozo';
  if (hay(/toldo|puesto|carpa/)) return 'toldo';
  if (hay(/caja|barril|carro|vagoneta/)) return 'cajas';
  if (hay(/barco|barca/)) return 'barco';
  if (hay(/muelle|puente|tablon|plataforma/)) return 'madera';
  if (hay(/valla|cerca|empalizada|biombo/)) return 'valla';
  if (hay(/poste|farol|campana/)) return 'poste';
  if (hay(/estatua|memorial|pilar|columna|lapida/)) return 'piedra';
  if (hay(/roca|penasco|pared|ladera|piedra|monte|acantilado/)) return 'roca';
  if (hay(/muralla|muro/)) return 'muralla';
  return rect ? 'casa' : 'roca';
}

interface Trozo {
  e: Elemento;
  /** Grosor de línea, en metros. */
  g: number;
}
/** Esquina y medidas de un elemento, en coordenadas del SVG. */
const medidas = (e: Elemento) => {
  const w = e.ancho ?? (e.radio ?? 0.5) * 2;
  const h = e.largo ?? (e.radio ?? 0.5) * 2;
  return { w, h, x: e.x - w / 2, y: -e.y - h / 2, cx: e.x, cy: -e.y, r: Math.min(w, h) / 2 };
};
const trazoDe = (contorno: { x: number; y: number }[]) => `M${contorno.map((p) => `${n(p.x)} ${n(-p.y)}`).join('L')}z`;
const esRect = (e: Elemento) => e.ancho !== undefined || e.largo !== undefined;

function Arbol({ e, g, que }: Trozo & { que: 'arbol' | 'cerezo' | 'pino' | 'palmera' }) {
  const { cx, cy, r } = medidas(e);
  const a = azar(cx, cy);
  const color = DIBUJO[/gigante/.test(sinTildes(e.nombre)) ? 'gigante' : que];
  const giro = a() * 6;
  const forma = (radio: number, vuelta: number) => (que === 'pino' ? estrella(cx, cy, radio, 10, 0.72, vuelta) : que === 'palmera' ? estrella(cx, cy, radio * 1.15, 7, 0.3, vuelta) : copa(cx, cy, radio, 9, vuelta));
  const flores = que === 'cerezo' || que === 'arbol' ? Array.from({ length: 9 }, () => punto(cx + (a() - 0.5) * r * 1.3, cy + (a() - 0.5) * r * 1.3, r * (que === 'cerezo' ? 0.08 : 0.06))).join('') : '';
  return (
    <G>
      <Path d={forma(r, giro)} fill={DIBUJO.sombra} fillOpacity={0.28} x={r * 0.14} y={r * 0.18} />
      <Path d={forma(r, giro)} fill={color.base} stroke={color.borde} strokeWidth={g} strokeLinejoin="round" />
      <G x={-r * 0.12} y={-r * 0.12}>
        <Path d={forma(r * 0.68, giro + 0.4)} fill={color.claro} fillOpacity={0.75} />
        <Path d={forma(r * 0.34, giro + 0.9)} fill={color.brillo} fillOpacity={0.8} />
      </G>
      {flores ? <Path d={flores} fill={color.punto} fillOpacity={0.85} /> : null}
      {que === 'palmera' ? <Circle cx={cx} cy={cy} r={r * 0.2} fill={DIBUJO.madera.base} /> : null}
    </G>
  );
}

/** Roca suelta (redonda) o pared de roca (rectángulo): aristas y caras a la luz. */
function Roca({ e, g, color = DIBUJO.roca }: Trozo & { color?: { base: string; claro: string; oscuro: string; borde: string } }) {
  const { x, y, w, h, cx, cy, r } = medidas(e);
  const a = azar(cx, cy, w);
  if (!esRect(e)) {
    const fuera = mancha(cx, cy, r, 9, 0.1, azar(cx, cy), true);
    return (
      <G>
        <Path d={fuera} fill={DIBUJO.sombra} fillOpacity={0.28} x={r * 0.12} y={r * 0.16} />
        <Path d={fuera} fill={color.base} stroke={color.borde} strokeWidth={g} strokeLinejoin="round" />
        <Path d={mancha(cx - r * 0.16, cy - r * 0.18, r * 0.62, 7, 0.2, a, true)} fill={color.claro} fillOpacity={0.8} />
        <Path d={raya(cx + r * 0.1, cy + r * 0.2, cx + r * 0.55, cy + r * 0.5) + raya(cx - r * 0.1, cy + r * 0.4, cx - r * 0.35, cy + r * 0.75)} stroke={color.oscuro} strokeWidth={g} strokeLinecap="round" />
      </G>
    );
  }
  // Una pared: bloques irregulares a lo largo del lado más largo.
  const largo = Math.max(w, h);
  const corto = Math.min(w, h);
  const trozos = Math.max(2, Math.min(24, Math.round(largo / Math.max(corto * 0.6, 1.2))));
  const claras: string[] = [];
  const grietas: string[] = [];
  for (let i = 0; i < trozos; i++) {
    const d = ((i + 0.5) / trozos) * largo;
    const [px, py] = w >= h ? [x + d, y + h * (0.3 + a() * 0.25)] : [x + w * (0.3 + a() * 0.25), y + d];
    claras.push(mancha(px, py, Math.min(corto * 0.36, (largo / trozos) * 0.55), 6, 0.35, a, true));
    const q = d + (a() - 0.5) * (largo / trozos) * 0.6;
    const m = corto * (0.35 + a() * 0.4);
    grietas.push(w >= h ? raya(x + q, y + h, x + q + corto * 0.1, y + h - m) : raya(x + w, y + q, x + w - m, y + q + corto * 0.1));
  }
  return (
    <G>
      <Rect x={x + g * 2} y={y + g * 2.5} width={w} height={h} fill={DIBUJO.sombra} fillOpacity={0.28} />
      <Rect x={x} y={y} width={w} height={h} rx={Math.min(corto * 0.2, 0.8)} fill={color.base} stroke={color.borde} strokeWidth={g} />
      <Path d={claras.join('')} fill={color.claro} fillOpacity={0.75} />
      <Path d={grietas.join('')} stroke={color.oscuro} strokeWidth={g} strokeLinecap="round" />
    </G>
  );
}

/** Tejado a dos aguas, con el caballete por el lado largo, y sus hileras de tejas. */
function Casa({ e, g }: Trozo) {
  const { x, y, w, h, cx, cy } = medidas(e);
  const t = sinTildes(e.nombre);
  const plano = /adobe/.test(t);
  const c = plano ? DIBUJO.adobe : /hospital/.test(t) ? DIBUJO.tejadoBlanco : /templo|academia/.test(t) ? DIBUJO.tejadoRojo : /almacen|caseta/.test(t) ? DIBUJO.tejadoPardo : [DIBUJO.tejadoAzul, DIBUJO.tejadoRojo, DIBUJO.tejadoPardo][Math.floor(azar(cx, cy)() * 3)]!;
  const acostada = w >= h;
  const corto = Math.min(w, h);
  const paso = Math.max(corto / 7, g * 3);
  const tejas: string[] = [];
  if (plano) {
    // Casas pegadas con azotea: muretes entre una y otra.
    for (let d = corto; d < Math.max(w, h) - corto / 2; d += corto) tejas.push(acostada ? raya(x + d, y, x + d, y + h) : raya(x, y + d, x + w, y + d));
  } else for (let d = paso; d < Math.max(w, h); d += paso) tejas.push(acostada ? raya(x + d, y, x + d, y + h) : raya(x, y + d, x + w, y + d));
  const vuelo = Math.min(corto * 0.08, 0.4);
  return (
    <G>
      <Rect x={x + corto * 0.06 + g} y={y + corto * 0.08 + g} width={w} height={h} fill={DIBUJO.sombra} fillOpacity={0.3} />
      <Rect x={x} y={y} width={w} height={h} fill={c.oscuro} />
      {plano ? <Rect x={x + vuelo} y={y + vuelo} width={w - vuelo * 2} height={h - vuelo * 2} fill={c.claro} /> : acostada ? <Rect x={x} y={y} width={w} height={h / 2} fill={c.claro} /> : <Rect x={x} y={y} width={w / 2} height={h} fill={c.claro} />}
      <Path d={tejas.join('')} stroke={c.borde} strokeOpacity={plano ? 0.9 : 0.35} strokeWidth={g * (plano ? 1.4 : 0.8)} />
      {plano ? null : <Path d={acostada ? raya(x, cy, x + w, cy) : raya(cx, y, cx, y + h)} stroke={c.borde} strokeWidth={g * 2.4} />}
      <Rect x={x} y={y} width={w} height={h} fill="none" stroke={c.borde} strokeWidth={g * 1.4} />
    </G>
  );
}

function Muralla({ e, g }: Trozo) {
  const { x, y, w, h, cx, cy, r } = medidas(e);
  const c = DIBUJO.muralla;
  // Un tramo redondo (el estadio): piedra lisa, sin borde, para que se vean seguidos.
  if (!esRect(e)) return <Circle cx={cx} cy={cy} r={r} fill={c.base} stroke={c.borde} strokeWidth={g * 0.6} strokeOpacity={0.5} />;
  const acostada = w >= h;
  const corto = Math.min(w, h);
  const paso = Math.max(1.2, Math.max(w, h) / 40);
  const almenas: string[] = [];
  for (let d = paso * 0.25; d + paso * 0.5 <= Math.max(w, h); d += paso) {
    const b = corto * 0.18;
    almenas.push(...(acostada ? [caja(x + d, y, paso * 0.5, b), caja(x + d, y + h - b, paso * 0.5, b)] : [caja(x, y + d, b, paso * 0.5), caja(x + w - b, y + d, b, paso * 0.5)]));
  }
  return (
    <G>
      <Rect x={x + g * 2} y={y + g * 3} width={w} height={h} fill={DIBUJO.sombra} fillOpacity={0.3} />
      <Rect x={x} y={y} width={w} height={h} fill={c.base} stroke={c.borde} strokeWidth={g} />
      <Path d={almenas.join('')} fill={c.claro} stroke={c.borde} strokeWidth={g * 0.5} />
    </G>
  );
}

/** Muelles, puentes, vallas y barcos: tablones. */
function Madera({ e, g, barco }: Trozo & { barco?: boolean }) {
  const { x, y, w, h, cx, cy } = medidas(e);
  const c = DIBUJO.madera;
  const acostada = w >= h;
  const paso = Math.max(0.8, g * 4);
  const tablas: string[] = [];
  for (let d = paso; d < Math.max(w, h); d += paso) tablas.push(acostada ? raya(x + d, y, x + d, y + h) : raya(x, y + d, x + w, y + d));
  if (!barco)
    return (
      <G>
        <Rect x={x} y={y} width={w} height={h} fill={c.claro} stroke={c.borde} strokeWidth={g} />
        <Path d={tablas.join('')} stroke={c.oscuro} strokeWidth={g * 0.8} />
      </G>
    );
  const casco = acostada
    ? `M${n(x)} ${n(cy)}Q${n(x + w * 0.15)} ${n(y)} ${n(x + w * 0.4)} ${n(y)}H${n(x + w)}V${n(y + h)}H${n(x + w * 0.4)}Q${n(x + w * 0.15)} ${n(y + h)} ${n(x)} ${n(cy)}z`
    : `M${n(cx)} ${n(y)}Q${n(x + w)} ${n(y + h * 0.15)} ${n(x + w)} ${n(y + h * 0.4)}V${n(y + h)}H${n(x)}V${n(y + h * 0.4)}Q${n(x)} ${n(y + h * 0.15)} ${n(cx)} ${n(y)}z`;
  return (
    <G>
      <Path d={casco} fill={c.claro} stroke={c.borde} strokeWidth={g * 2} strokeLinejoin="round" />
      <Path d={acostada ? raya(x + w * 0.2, cy, x + w, cy) : raya(cx, y + h * 0.2, cx, y + h)} stroke={c.oscuro} strokeWidth={g} />
      <Circle cx={cx} cy={cy} r={Math.min(w, h) * 0.1} fill={c.borde} />
    </G>
  );
}

/** Lo pequeño de los lugares: cajas, puestos, pozos, dianas, postes, estatuas. */
function Trasto({ e, g, que }: Trozo & { que: 'cajas' | 'toldo' | 'pozo' | 'diana' | 'poste' | 'piedra' }) {
  const { x, y, w, h, cx, cy, r } = medidas(e);
  const madera = DIBUJO.madera;
  const piedra = DIBUJO.muralla;
  switch (que) {
    case 'cajas':
      return (
        <G>
          <Rect x={x} y={y} width={w} height={h} rx={r * 0.12} fill={madera.claro} stroke={madera.borde} strokeWidth={g} />
          <Path d={raya(x, y, x + w, y + h) + raya(x + w, y, x, y + h)} stroke={madera.oscuro} strokeWidth={g} />
        </G>
      );
    case 'toldo': {
      const gajo = (i: number) => {
        const p = (a: number) => `${n(cx + r * Math.cos(a))} ${n(cy + r * Math.sin(a))}`;
        return `M${n(cx)} ${n(cy)}L${p((Math.PI * i) / 4)}A${n(r)} ${n(r)} 0 0 1 ${p((Math.PI * (i + 1)) / 4)}z`;
      };
      return (
        <G>
          <Circle cx={cx + r * 0.12} cy={cy + r * 0.16} r={r} fill={DIBUJO.sombra} fillOpacity={0.28} />
          <Circle cx={cx} cy={cy} r={r} fill={DIBUJO.toldo.claro} stroke={DIBUJO.toldo.borde} strokeWidth={g} />
          <Path d={[0, 2, 4, 6].map(gajo).join('')} fill={DIBUJO.toldo.base} />
        </G>
      );
    }
    case 'pozo':
      return (
        <G>
          <Circle cx={cx} cy={cy} r={r} fill={piedra.base} stroke={piedra.borde} strokeWidth={g} />
          <Circle cx={cx} cy={cy} r={r * 0.62} fill={DIBUJO.agua.oscuro} stroke={piedra.borde} strokeWidth={g} />
        </G>
      );
    case 'diana':
      return (
        <G>
          <Circle cx={cx} cy={cy} r={r} fill={DIBUJO.toldo.claro} stroke={DIBUJO.toldo.borde} strokeWidth={g} />
          <Circle cx={cx} cy={cy} r={r * 0.62} fill={DIBUJO.toldo.base} />
          <Circle cx={cx} cy={cy} r={r * 0.26} fill={DIBUJO.toldo.claro} />
        </G>
      );
    case 'poste':
      return (
        <G>
          <Circle cx={cx + r * 0.2} cy={cy + r * 0.25} r={r} fill={DIBUJO.sombra} fillOpacity={0.3} />
          <Circle cx={cx} cy={cy} r={r} fill={madera.base} stroke={madera.borde} strokeWidth={g} />
          <Circle cx={cx} cy={cy} r={r * 0.5} fill={madera.claro} />
        </G>
      );
    default:
      return (
        <G>
          <Circle cx={cx + r * 0.12} cy={cy + r * 0.16} r={r} fill={DIBUJO.sombra} fillOpacity={0.3} />
          <Circle cx={cx} cy={cy} r={r} fill={piedra.base} stroke={piedra.borde} strokeWidth={g} />
          <Rect x={cx - r * 0.5} y={cy - r * 0.5} width={r} height={r} fill={piedra.claro} stroke={piedra.borde} strokeWidth={g * 0.7} />
        </G>
      );
  }
}

/** Ríos, lagos y mar: orilla clara, fondo y olas. */
function Agua({ e, g }: Trozo) {
  const { x, y, w, h, cx, cy, r } = medidas(e);
  const c = DIBUJO.agua;
  const orilla = Math.min(r * 0.16, Math.max(0.5, g * 4));
  return (
    <G>
      {esRect(e) ? (
        <>
          <Rect x={x} y={y} width={w} height={h} rx={orilla} fill={c.orilla} />
          <Rect x={x + orilla * 0.6} y={y + orilla * 0.6} width={w - orilla * 1.2} height={h - orilla * 1.2} rx={orilla} fill={c.claro} />
          <Rect x={x + orilla * 1.6} y={y + orilla * 1.6} width={Math.max(0.1, w - orilla * 3.2)} height={Math.max(0.1, h - orilla * 3.2)} rx={orilla} fill={c.base} />
        </>
      ) : (
        <>
          <Circle cx={cx} cy={cy} r={r} fill={c.orilla} />
          <Circle cx={cx} cy={cy} r={r - orilla * 0.6} fill={c.claro} />
          <Path d={mancha(cx, cy, r - orilla * 1.2, 12, 0.08, azar(cx, cy))} fill={c.base} />
        </>
      )}
    </G>
  );
}

/** Suelo de hielo (Ivan, 24-12-2026): una placa lisa con manchas más hondas, grietas en estrella y brillos. No se confunde con el agua: no tiene olas ni orilla de arena. */
function SueloDeHielo({ e, g }: Trozo) {
  const { x, y, w, h, cx, cy, r } = medidas(e);
  const a = azar(cx, cy, w, h);
  const id = `hielo-${n(cx)}-${n(cy)}-${n(w)}-${n(h)}`.replace(/[^\w-]/g, '_');
  const forma = e.contorno ? trazoDe(e.contorno) : esRect(e) ? caja(x, y, w, h) : punto(cx, cy, r);
  const borde = Math.min(r * 0.12, Math.max(0.35, g * 3));
  const sitios = (cuantos: number): [number, number][] => Array.from({ length: cuantos }, () => [x + w * (0.05 + a() * 0.9), y + h * (0.05 + a() * 0.9)]);
  const cuantos = Math.min(24, Math.max(2, Math.round((w * h) / 45)));
  const hondas = sitios(cuantos).map(([px, py]) => mancha(px, py, 1.4 + a() * 1.8, 9, 0.25, a)).join('');
  // Cada grieta: tres o cuatro brazos quebrados que salen de un punto.
  const grietas = sitios(cuantos).map(([px, py]) => {
    const brazos = 3 + Math.floor(a() * 2);
    const giro = a() * 6.3;
    return Array.from({ length: brazos }, (_, i) => {
      const t = giro + (i * 6.283) / brazos + a() * 0.5;
      const [l, q] = [0.8 + a() * 1.3, t + (a() - 0.5) * 1.2];
      const [mx, my] = [px + Math.cos(t) * l, py + Math.sin(t) * l];
      return `M${n(px)} ${n(py)}L${n(mx)} ${n(my)}L${n(mx + Math.cos(q) * l * 0.8)} ${n(my + Math.sin(q) * l * 0.8)}`;
    }).join('');
  }).join('');
  const brillos = sitios(cuantos).map(([px, py]) => raya(px, py, px + 1.3, py - 1.3) + raya(px + 0.5, py + 0.1, px + 1.2, py - 0.6)).join('');
  return (
    <G>
      <Defs>
        <ClipPath id={id}><Path d={forma} /></ClipPath>
      </Defs>
      <Path d={forma} fill={HIELO.base} />
      <G clipPath={`url(#${id})`}>
        <Path d={hondas} fill={HIELO.hondo} fillOpacity={0.55} />
        <Path d={grietas} fill="none" stroke={HIELO.filo} strokeWidth={g * 2.2} strokeOpacity={0.5} strokeLinejoin="round" />
        <Path d={grietas} fill="none" stroke={HIELO.grieta} strokeWidth={g * 1.1} strokeLinejoin="round" />
        <Path d={brillos} stroke={HIELO.brillo} strokeWidth={g * 1.8} strokeOpacity={0.75} strokeLinecap="round" />
        <Path d={forma} fill="none" stroke={HIELO.orilla} strokeWidth={borde * 2} />
      </G>
      <Path d={forma} fill="none" stroke={HIELO.filo} strokeWidth={g * 1.2} />
    </G>
  );
}

/** Puntos repartidos dentro de un elemento, con un tercer número al azar. */
function esparcir(e: Elemento, cuantos: number, tanda = 0): [number, number, number][] {
  const { x, y, w, h, cx, cy, r } = medidas(e);
  const a = azar(cx, cy, w, h, ...(tanda ? [tanda * 13] : []));
  return Array.from({ length: Math.round(cuantos) }, (_, i) => {
    if (esRect(e)) return [x + w * (0.06 + a() * 0.88), y + h * (0.15 + a() * 0.7), a()];
    // En espiral, para que no se amontonen.
    const d = r * 0.8 * Math.sqrt((i + 0.5) / cuantos);
    const t = i * 2.4 + tanda * 1.1 + a() * 0.5;
    return [cx + d * Math.cos(t), cy + d * Math.sin(t), a()];
  });
}

// ---- Rayos ----

/** Un rayo quebrado de un punto a otro, con ramas: se parte por la mitad una y otra vez, cada vez menos torcido. */
function descarga(x1: number, y1: number, x2: number, y2: number, a: () => number, dentro: (x: number, y: number) => [number, number], ramas = 2): string {
  let p: [number, number][] = [[x1, y1], [x2, y2]];
  for (let desvio = Math.hypot(x2 - x1, y2 - y1) * 0.17, v = 0; v < 4; v++, desvio *= 0.56) {
    p = p.flatMap((q, i) => {
      const s = p[i + 1];
      if (!s) return [q];
      const l = Math.hypot(s[0] - q[0], s[1] - q[1]) || 1;
      const m = (a() - 0.5) * 2 * desvio;
      const t = 0.4 + a() * 0.2;
      return [q, dentro(q[0] + (s[0] - q[0]) * t - ((s[1] - q[1]) / l) * m, q[1] + (s[1] - q[1]) * t + ((s[0] - q[0]) / l) * m)];
    });
  }
  const giro = Math.atan2(y2 - y1, x2 - x1);
  const largo = Math.hypot(x2 - x1, y2 - y1);
  const salen = Array.from({ length: ramas }, (_, i) => {
    const [px, py] = p[Math.floor(p.length * (0.2 + 0.55 * a()))]!;
    const t = giro + (i % 2 ? 1 : -1) * (0.45 + a() * 0.6);
    const l = largo * (0.2 + a() * 0.2);
    return descarga(px, py, ...dentro(px + l * Math.cos(t), py + l * Math.sin(t)), a, dentro, 0);
  });
  return `M${p.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}${salen.join('')}`;
}

/** Las descargas que corren por una superficie electrificada: `tanda` cambia el dibujo. */
function descargasDe(e: Elemento, g: number, tanda: number): string {
  const { x, y, w, h, cx, cy, r } = medidas(e);
  const a = azar(cx, cy, w, tanda * 31 + 5);
  const dentro = (px: number, py: number): [number, number] => {
    if (esRect(e)) return [Math.max(x + g * 2, Math.min(x + w - g * 2, px)), Math.max(y + g * 2, Math.min(y + h - g * 2, py))];
    const d = Math.hypot(px - cx, py - cy);
    const k = d > r * 0.95 ? (r * 0.95) / d : 1;
    return [cx + (px - cx) * k, cy + (py - cy) * k];
  };
  const largo = Math.min(g * 130, Math.max(w, h) * 0.75);
  const cuantas = Math.round(Math.min(7, Math.max(2, (w * h) / (largo * largo) + 1)));
  return Array.from({ length: cuantas }, (_, i) => {
    // Repartidas a lo largo, para que no salgan todas juntas.
    const t = (i + 0.2 + a() * 0.6) / cuantas;
    const [px, py] = esRect(e) ? (w >= h ? [x + w * t, y + h * (0.2 + a() * 0.6)] : [x + w * (0.2 + a() * 0.6), y + h * t]) : [cx + r * 0.45 * Math.cos(2 * Math.PI * (t + tanda * 0.13)), cy + r * 0.45 * Math.sin(2 * Math.PI * (t + tanda * 0.13))];
    const giro = (esRect(e) && h > w * 1.5 ? Math.PI / 2 : 0) + (a() - 0.5) * (esRect(e) && Math.max(w, h) > Math.min(w, h) * 1.5 ? 1 : 2 * Math.PI);
    const l = (largo * (0.7 + a() * 0.5)) / 2;
    return descarga(...dentro(px - l * Math.cos(giro), py - l * Math.sin(giro)), ...dentro(px + l * Math.cos(giro), py + l * Math.sin(giro)), a, dentro, 2 + Math.round(a()));
  }).join('');
}

/** Un rayo se ve con su resplandor: tres trazos, del más ancho y tenue al más fino y blanco. */
function Resplandor({ d, g, color, nucleo }: { d: string; g: number; color: string; nucleo: string }) {
  const trazo = { d, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <>
      <Path {...trazo} stroke={color} strokeWidth={g * 7} strokeOpacity={0.2} />
      <Path {...trazo} stroke={color} strokeWidth={g * 3.2} strokeOpacity={0.6} />
      <Path {...trazo} stroke={nucleo} strokeWidth={g * 1.2} />
    </>
  );
}

// ---- Lo que ponen los jutsus ----

/** El detalle que llevan encima, según de qué está hecho. */
function detalleDeJutsu(e: Elemento, g: number): { d: string; relleno?: boolean } {
  const { x, y, w, h, cx, cy, r } = medidas(e);
  const cuantos = Math.min(40, Math.max(5, ((esRect(e) ? w * h : Math.PI * r * r) / 6) * 1.2));
  const s = Math.max(g * 5, Math.min(1.2, r * 0.32));
  const con = (que: number, f: (px: number, py: number, t: number) => string) => esparcir(e, que).map(([px, py, t]) => f(px, py, t)).join('');
  switch (e.aspecto) {
    case 'fuego':
      return { d: con(cuantos, (px, py, t) => llama(px, py, s * (0.6 + t * 0.6))), relleno: true };
    case 'rayo':
      return { d: descargasDe(e, g, 0) };
    case 'flores':
      return { d: con(cuantos, (px, py, t) => estrella(px, py, s * (0.35 + t * 0.25), 5, 0.5, t * 6)), relleno: true };
    case 'hielo':
      return { d: con(Math.min(16, cuantos), (px, py, t) => rombo(px, py, s * (0.5 + t * 0.5))), relleno: true };
    case 'agua':
    case 'arena':
    case 'viento':
    case 'serpientes':
      return { d: con(cuantos, (px, py, t) => onda(px, py, s * (0.6 + t * 0.4))) };
    case 'lodo':
    case 'aceite':
    case 'baba':
    case 'cera':
    case 'carne':
      return { d: con(Math.min(18, cuantos), (px, py, t) => punto(px, py, s * (0.15 + t * 0.25))) };
    case 'humo':
    case 'niebla':
      return { d: con(14, (px, py, t) => punto(cx + (px - cx) * 0.8, cy + (py - cy) * 0.8, r * (0.16 + t * 0.12))), relleno: true };
    case 'telaraña':
    case 'hilos': {
      const rayos = 10;
      const lados = Array.from({ length: rayos }, (_, i) => (2 * Math.PI * i) / rayos);
      const aro = (k: number) => `M${lados.map((t) => `${n(cx + (w / 2) * k * Math.cos(t))} ${n(cy + (h / 2) * k * Math.sin(t))}`).join('L')}z`;
      return { d: lados.map((t) => raya(cx, cy, cx + (w / 2) * Math.cos(t), cy + (h / 2) * Math.sin(t))).join('') + [0.3, 0.55, 0.8].map(aro).join('') };
    }
    case 'acero':
    case 'papel':
    case 'goma': {
      // Planchas u hojas: juntas a lo largo.
      const largo = Math.max(w, h);
      const paso = Math.max(0.8, largo / 12);
      const juntas: string[] = [];
      for (let d = paso; d < largo - 0.1; d += paso) juntas.push(w >= h ? raya(x + d, y, x + d, y + h) : raya(x, y + d, x + w, y + d));
      return { d: juntas.join('') };
    }
    default:
      return { d: '' };
  }
}

/** Una cúpula por fuera: maciza en el borde y clara en el centro, para distinguir a quien está dentro. Encima gira su espiral (`EspiralDeCupula`). */
function Cupula({ e, g }: Trozo) {
  const { cx, cy, r } = medidas(e);
  const s = estiloTerreno(e);
  const color = MURO[e.aspecto ?? 'roca']?.base ?? s.relleno;
  const id = `cupula-${e.aspecto}-${n(cx)}-${n(cy)}-${n(r)}`.replace(/[^\w-]/g, '_');
  return (
    <G>
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" r="50%">
          <Stop offset="0.3" stopColor={color} stopOpacity={0.08} />
          <Stop offset="0.7" stopColor={color} stopOpacity={0.38} />
          <Stop offset="1" stopColor={color} stopOpacity={0.85} />
        </RadialGradient>
      </Defs>
      <Circle cx={cx + r * 0.1} cy={cy + r * 0.14} r={r} fill={DIBUJO.sombra} fillOpacity={0.22} />
      <Circle cx={cx} cy={cy} r={r} fill={`url(#${id})`} stroke={s.borde} strokeWidth={g * 2.4} />
      <Path d={`M${n(cx - r * 0.72)} ${n(cy - r * 0.3)}A${n(r * 0.78)} ${n(r * 0.78)} 0 0 1 ${n(cx - r * 0.1)} ${n(cy - r * 0.77)}`} stroke={DIBUJO.brillo} strokeWidth={g * 2.4} strokeOpacity={0.6} strokeLinecap="round" fill="none" />
    </G>
  );
}

/** Cuántos brazos tiene la espiral y cuánto se enrosca (en vueltas). */
const BRAZOS: Partial<Record<AspectoMapa, [number, number]>> = { roca: [4, 0.5], acero: [5, 0.35], hielo: [6, 0.35], rayo: [5, 0.4], fuego: [6, 0.5], viento: [7, 0.6] };
/** La espiral se para antes del centro, donde está la gente. */
const HUECO = 0.34;

/**
 * Lo que gira en una cúpula (Ivan, 23-12-2026): su elemento, en espiral desde el borde hacia el centro.
 * Dibujada alrededor de (0, 0); la mueve `Remolino`, en mapa-efectos.tsx.
 */
export const EspiralDeCupula = memo(function EspiralDeCupula({ e, g }: Trozo) {
  const { cx, cy, r } = medidas(e);
  const de = e.aspecto ?? 'roca';
  const color = MURO[de] ?? { base: estiloTerreno(e).relleno, claro: DIBUJO.brillo, oscuro: estiloTerreno(e).relleno, borde: estiloTerreno(e).relleno };
  const a = azar(cx, cy, r);
  const [brazos, vueltas] = BRAZOS[de] ?? [5, 0.5];
  /** Punto del brazo a `t` de su recorrido (0, el borde), desplazado `lado` hacia fuera. */
  const en = (brazo: number, t: number, lado = 0): [number, number] => {
    const giro = 2 * Math.PI * (brazo / brazos + vueltas * t);
    const d = r * (0.97 - (0.97 - HUECO) * t) + lado;
    return [d * Math.cos(giro), d * Math.sin(giro)];
  };
  /** Cinta que se afila hacia el centro. `parte`: qué trozo del ancho ocupa, desde el lado de fuera. */
  const cinta = (brazo: number, ancho: number, desde = 0, hasta = 1, parte = 1) => {
    const pasos = 14;
    const ts = Array.from({ length: pasos + 1 }, (_, i) => desde + ((hasta - desde) * i) / pasos);
    const grueso = (t: number) => r * ancho * (1 - t) ** 0.7;
    const fuera = ts.map((t) => en(brazo, t));
    const dentro = ts.map((t) => en(brazo, t, -grueso(t) * parte)).reverse();
    return `M${[...fuera, ...dentro].map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}z`;
  };
  const todos = (f: (brazo: number) => string) => Array.from({ length: brazos }, (_, i) => f(i)).join('');
  const alo = (cuantos: number, f: (x: number, y: number, t: number) => string) =>
    todos((b) => Array.from({ length: cuantos }, (_, i) => { const t = (i + 0.3 + a() * 0.4) / cuantos; return f(...en(b, t, -r * 0.09 * (1 - t)), t); }).join(''));
  const linea = { fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const fino = { stroke: color.borde, strokeWidth: g * 0.9, strokeLinejoin: 'round' as const };

  switch (de) {
    case 'roca':
    case 'montaña': {
      // Peñascos de más a menos, arrastrados por la tierra que gira.
      const penascos = Array.from({ length: brazos }, (_, b) =>
        [0.02, 0.17, 0.33, 0.5, 0.68, 0.87].map((t) => ({ sitio: en(b, t + a() * 0.04, -r * 0.1 * (1 - t)), tam: r * (0.17 - 0.12 * t) * (0.85 + a() * 0.3) })),
      ).flat();
      const cara = penascos.map(({ sitio: [x, y], tam }) => ({ fuera: mancha(x, y, tam, 7, 0.28, a, true), luz: mancha(x - tam * 0.18, y - tam * 0.2, tam * 0.55, 6, 0.3, a, true) }));
      return (
        <G>
          <Path d={todos((b) => cinta(b, 0.42))} fill={color.oscuro} fillOpacity={0.6} />
          <Path d={todos((b) => cinta(b, 0.42, 0, 1, 0.5))} fill={color.base} fillOpacity={0.75} />
          <Path d={cara.map((c) => c.fuera).join('')} fill={color.base} {...fino} />
          <Path d={cara.map((c) => c.luz).join('')} fill={color.claro} />
          <Path d={alo(7, (x, y) => punto(x + (a() - 0.5) * r * 0.2, y + (a() - 0.5) * r * 0.2, g * (0.8 + a())))} fill={color.oscuro} />
        </G>
      );
    }
    case 'acero': {
      const planchas = 5;
      return (
        <G>
          <Path d={todos((b) => Array.from({ length: planchas }, (_, i) => cinta(b, 0.26, i / planchas, (i + 0.86) / planchas)).join(''))} fill={color.base} fillOpacity={0.9} {...fino} />
          <Path d={todos((b) => cinta(b, 0.26, 0, 1, 0.3))} fill={color.claro} fillOpacity={0.85} />
        </G>
      );
    }
    case 'hielo':
      return (
        <G>
          <Path d={todos((b) => cinta(b, 0.24))} fill={color.base} fillOpacity={0.6} />
          <Path d={alo(5, (x, y, t) => rombo(x, y, r * (0.15 - 0.09 * t)))} fill={color.claro} {...fino} />
        </G>
      );
    case 'fuego':
      return (
        <G>
          <Path d={todos((b) => cinta(b, 0.34))} fill={FUEGO.fuera} fillOpacity={0.8} />
          <Path d={todos((b) => cinta(b, 0.34, 0, 0.92, 0.62))} fill={FUEGO.medio} fillOpacity={0.9} />
          <Path d={todos((b) => cinta(b, 0.34, 0, 0.8, 0.3))} fill={FUEGO.dentro} />
          <Path d={alo(4, (x, y, t) => llama(x, y, r * (0.11 - 0.06 * t)))} fill={FUEGO.blanco} fillOpacity={0.8} />
        </G>
      );
    case 'rayo': {
      const d = todos((b) => `M${Array.from({ length: 12 }, (_, i) => en(b, i / 11, i && i < 11 ? (a() - 0.5) * r * 0.16 : 0)).map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}`);
      return <Resplandor d={d} g={g} color={color.borde} nucleo={DIBUJO.brillo} />;
    }
    default:
      // Agua, viento, chakra y lo demás: corrientes con su cresta clara.
      return (
        <G>
          <Path d={todos((b) => cinta(b, 0.26))} fill={color.base} fillOpacity={0.7} />
          <Path d={todos((b) => cinta(b, 0.26, 0, 1, 0.35))} fill={color.claro} fillOpacity={0.9} />
          <Path d={todos((b) => `M${Array.from({ length: 12 }, (_, i) => en(b + 0.5, i / 12)).map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}`)} {...linea} stroke={color.oscuro} strokeOpacity={0.55} strokeWidth={g * 1.3} />
          {de === 'agua' ? <Path d={alo(6, (x, y) => punto(x, y, g * (0.9 + a() * 1.2)))} fill={DIBUJO.brillo} /> : null}
        </G>
      );
  }
});

/** Lo que se traga una cúpula según su elemento: ascuas, gotas, copos, chispas… En un cuadro de 20 × 20. */
export function motaDeCupula(aspecto: AspectoMapa): { d: string; color: string; borde: string; halo: string } {
  const c = MURO[aspecto] ?? MURO.chakra!;
  switch (aspecto) {
    case 'fuego':
      return { d: llama(10, 11, 8), color: FUEGO.dentro, borde: FUEGO.fuera, halo: FUEGO.medio };
    case 'agua':
      // Una gota: la punta va por delante.
      return { d: 'M3 10Q9 3 13 5A5.4 5.4 0 1 1 13 15Q9 17 3 10z', color: DIBUJO.agua.ola, borde: c.oscuro, halo: c.claro };
    case 'hielo':
      return { d: estrella(10, 10, 8, 6, 0.35, 0), color: c.claro, borde: c.borde, halo: c.claro };
    case 'rayo':
      return { d: 'M12 1L4 11H9L7 19L16 8H11z', color: DIBUJO.brillo, borde: c.borde, halo: c.borde };
    case 'viento':
      return { d: 'M2 12Q10 2 18 8Q10 7 2 12z', color: c.claro, borde: c.borde, halo: c.claro };
    case 'acero':
      return { d: rombo(10, 10, 8), color: c.claro, borde: c.borde, halo: c.claro };
    default:
      return { d: punto(10, 10, 6), color: c.claro, borde: c.borde, halo: c.base };
  }
}

/** Un muro de jutsu, y no un charco ni una montaña. */
const esMuro = (e: Elemento) => e.tipo === 'obstaculo' && esRect(e) && !!e.aspecto && e.aspecto !== 'montaña' && !!MURO[e.aspecto];

/** El muro en alto: su cara de arriba y cuánto bajan, hacia el sureste, las dos caras que se ven. */
function relieve(e: Elemento, g: number) {
  const { x, y, w, h } = medidas(e);
  const dy = Math.max(g * 7, Math.min(1.8, (e.altura ?? 2) * 0.4));
  const dx = dy * 0.5;
  return { x: x - dx / 2, y: y - dy / 2, w, h, dx, dy };
}

/** Rayas que bajan por las dos caras, una cada `cada` metros. `tramo`: dónde cae dentro de su hueco y de dónde a dónde baja, de 0 (arriba) a 1 (abajo). */
function bajadas({ x, y, w, h, dx, dy }: ReturnType<typeof relieve>, cada: number, tramo: () => [number, number, number]): string {
  const porCara = (largo: number, sitio: (d: number) => [number, number]) => {
    const cuantas = Math.max(1, Math.min(60, Math.round(largo / cada)));
    return Array.from({ length: cuantas }, (_, i) => {
      const [corre, de, a] = tramo();
      const [px, py] = sitio(((i + corre) / cuantas) * largo);
      return raya(px + dx * de, py + dy * de, px + dx * a, py + dy * a);
    }).join('');
  };
  return porCara(w, (d) => [x + d, y + h]) + porCara(h, (d) => [x + w, y + d]);
}

/** Un muro de jutsu, con volumen y sombra para no confundirlo con un río o un charco (Ivan, 23-12-2026). El de agua cae como una cascada, con espuma al pie. */
function Muro({ e, g, color }: Trozo & { color: { base: string; claro: string; oscuro: string; borde: string; opacidad?: number } }) {
  const m = relieve(e, g);
  const { x, y, w, h, dx, dy } = m;
  const agua = e.aspecto === 'agua';
  const a = azar(e.x, e.y, w);
  const sur = `M${n(x)} ${n(y + h)}h${n(w)}l${n(dx)} ${n(dy)}h${n(-w)}z`;
  const este = `M${n(x + w)} ${n(y)}l${n(dx)} ${n(dy)}v${n(h)}l${n(-dx)} ${n(-dy)}z`;
  const sombra = `M${n(x + dx)} ${n(y + h + dy)}h${n(w)}v${n(-h)}l${n(dy * 0.7)} ${n(dy * 0.45)}v${n(h)}h${n(-w)}z`;
  const copos = agua ? Math.min(60, Math.round((w + h) / (g * 5))) : 0;
  const espuma = Array.from({ length: copos }, (_, i) => {
    const d = ((i + 0.5) / copos) * (w + h);
    const r = g * (1.4 + a() * 1.4);
    return d < w ? punto(x + dx + d, y + h + dy, r) : punto(x + w + dx, y + h + dy - (d - w), r);
  }).join('');
  const rayas = agua ? bajadas(m, g * 5, () => [0.2 + a() * 0.6, a() * 0.15, 0.7 + a() * 0.3]) : bajadas(m, Math.max(0.7, g * 8), () => [0.3 + a() * 0.4, 0, 1]);
  const borde = { stroke: color.borde, strokeWidth: g * 1.3, strokeLinejoin: 'round' as const };
  return (
    <G opacity={color.opacidad ?? 1}>
      <Path d={sombra} fill={DIBUJO.sombra} fillOpacity={0.32} />
      <Path d={este} fill={color.oscuro} {...borde} />
      <Path d={sur} fill={color.base} {...borde} />
      <Path d={rayas} stroke={agua ? color.claro : color.borde} strokeOpacity={agua ? 0.9 : 0.55} strokeWidth={g * (agua ? 1.2 : 0.9)} strokeLinecap="round" />
      <Rect x={x} y={y} width={w} height={h} fill={color.claro} {...borde} />
      {espuma ? <Path d={espuma} fill={DIBUJO.brillo} fillOpacity={0.95} /> : null}
    </G>
  );
}

type OlaGrande = NonNullable<MapaPanel['olas']>[number];
/** Metros de fondo del muro de agua, y lo que sobresale su cresta. */
const FONDO_OLA = 2.6;
const CRESTA = 0.7;

/** Pasa de «a lo largo de la cresta, hacia delante» a su sitio en el plano: recta o en anillo. */
function enLaOla(o: OlaGrande) {
  if (o.hacia) {
    const [ux, uy] = [o.hacia.x, -o.hacia.y];
    const largo = o.ancho ?? 1;
    return { largo, cerrada: false, en: (s: number, d: number) => `${n(o.x + ux * d - uy * (s - largo / 2))} ${n(-o.y + uy * d + ux * (s - largo / 2))}` };
  }
  // Recién lanzada sale de quien la lanza: un anillo a su alrededor.
  const r = Math.max(FONDO_OLA + 0.6, o.radio ?? 0);
  const largo = 2 * Math.PI * r;
  return { largo, cerrada: true, en: (s: number, d: number) => `${n(o.x + Math.cos(s / r) * (r + d))} ${n(-o.y + Math.sin(s / r) * (r + d))}` };
}

/** La gran ola del Kaihō Suishō (Ivan, 23-12-2026): un muro de agua con la cresta rompiendo hacia donde avanza. */
export function OlaGrandeEnMapa({ o, g }: { o: OlaGrande; g: number }) {
  const { largo, cerrada, en } = enLaOla(o);
  const { base, claro, oscuro, borde } = MURO.agua!;
  const cuantas = Math.max(4, Math.round(largo / 1.7));
  const paso = largo / cuantas;
  const a = azar(o.x, o.y, largo);
  const orden = Array.from({ length: cuantas }, (_, i) => i);
  /** Una línea a lo largo de la ola, con lomos que miran hacia delante. */
  const lomos = (d: number, alto: number) => orden.map((i) => `Q${en((i + 0.5) * paso, d + alto * 2)} ${en((i + 1) * paso, d)}`).join('');
  const recta = (d: number) => [...orden, cuantas].reverse().map((i) => `L${en(i * paso, d)}`).join('');
  const banda = (d1: number, alto: number, d2: number) => `M${en(0, d1)}${lomos(d1, alto)}${cerrada ? 'Z' : ''}${cerrada ? `M${en(largo, d2)}` : ''}${recta(d2)}Z`;
  const vetas = orden.flatMap((i) => [0.25, 0.7].map((k) => {
    const s = (i + k) * paso;
    const d = -FONDO_OLA + 0.3 + a() * 0.7;
    return `M${en(s, d)}L${en(s, d + 0.6 + a() * 0.7)}`;
  })).join('');
  const copos = Math.min(160, cuantas * 3);
  const espuma = Array.from({ length: copos }, (_, i) => {
    const [x, y] = en(((i + a() * 0.6) / copos) * largo, CRESTA * (0.5 + a())).split(' ').map(Number);
    return punto(x!, y!, 0.1 + a() * 0.16);
  }).join('');
  return (
    <G>
      <Path d={banda(CRESTA + 0.5, 0.3, -FONDO_OLA)} fill={DIBUJO.sombra} fillOpacity={0.28} fillRule="evenodd" />
      <Path d={banda(0, CRESTA, -FONDO_OLA)} fill={base} fillOpacity={0.94} fillRule="evenodd" stroke={o.rival ? estiloTerreno({ aspecto: 'agua', rival: true }).borde : borde} strokeWidth={g * 1.4} strokeLinejoin="round" />
      <Path d={banda(-FONDO_OLA + 0.9, 0.2, -FONDO_OLA)} fill={oscuro} fillOpacity={0.75} fillRule="evenodd" />
      <Path d={vetas} stroke={claro} strokeOpacity={0.8} strokeWidth={g * 1.1} strokeLinecap="round" fill="none" />
      <Path d={banda(0, CRESTA, -0.5)} fill={claro} fillRule="evenodd" />
      <Path d={espuma} fill={DIBUJO.brillo} fillOpacity={0.95} />
    </G>
  );
}

/** Lo que se mueve de la ola: rayas de agua que suben hacia la cresta. */
export function CorrienteDeOla({ o, g, tanda }: { o: OlaGrande; g: number; tanda: number }) {
  const { largo, en } = enLaOla(o);
  const a = azar(o.x, o.y, largo, tanda);
  const d = Array.from({ length: Math.min(60, Math.round(largo / 1.4)) }, () => {
    const s = a() * largo;
    const atras = -FONDO_OLA + 0.5 + a();
    return `M${en(s, atras)}L${en(s, atras + 0.9)}`;
  }).join('');
  return <Path d={d} stroke={DIBUJO.brillo} strokeOpacity={0.85} strokeWidth={g * 1.3} strokeLinecap="round" fill="none" />;
}

/** Un dragón menor de Suiryū No Haha, visto desde arriba: cuerpo de agua que serpentea y cabeza con cuernos y bigotes. `largo`, en metros. */
export function DragonEnMapa({ d, largo, g }: { d: NonNullable<MapaPanel['dragones']>[number]; largo: number; g: number }) {
  const { base, claro, oscuro, borde } = MURO.agua!;
  const s = largo / 10;
  const contorno = d.rival ? estiloTerreno({ aspecto: 'agua', rival: true }).borde : borde;
  const cuerpo = 'M-5 2Q-3.6 -2.4 -1.8 0.2T1.6 0L3 -1';
  return (
    <G transform={`translate(${n(d.x)} ${n(-d.y)}) scale(${n(s * 100) / 100})`}>
      <Path d={cuerpo} fill="none" stroke={contorno} strokeWidth={2.1} strokeLinecap="round" />
      <Path d={cuerpo} fill="none" stroke={base} strokeWidth={1.6} strokeLinecap="round" />
      <Path d={cuerpo} fill="none" stroke={claro} strokeWidth={0.5} strokeLinecap="round" strokeDasharray="0.9 0.7" />
      <Path d="M3.1 -2.1L1.9 -3.5M4 -2.3L3.5 -3.9M5 -0.6Q6.2 0.4 5.6 1.4M3.6 0Q4.2 1.4 3.2 2" fill="none" stroke={oscuro} strokeWidth={0.4} strokeLinecap="round" />
      <Path d="M2 -1.2Q2.4 -2.6 4 -2.4L5.8 -1.6Q6.2 -0.9 5.5 -0.5L3.8 0.2Q2.2 0.2 2 -1.2Z" fill={base} stroke={contorno} strokeWidth={Math.min(0.5, (g * 1.2) / s)} strokeLinejoin="round" />
      <Path d={punto(4, -1.5, 0.34)} fill={DIBUJO.brillo} />
      <Path d={punto(4.1, -1.5, 0.15)} fill={DIBUJO.sombra} />
    </G>
  );
}

const CHARCOS: AspectoMapa[] = ['lodo', 'aceite', 'baba', 'cera', 'arena', 'agua'];

const esLava = (e: Elemento) => e.tipo === 'lava' || e.aspecto === 'lava';
const orillaDeLava = (e: Elemento, g: number) => Math.min(medidas(e).r * 0.18, Math.max(0.35, g * 3));

/** Las orillas de roca quemada van antes que toda la lava, para que un reguero se vea seguido. */
function OrillaDeLava({ e, g }: Trozo) {
  const { x, y, w, h, cx, cy, r } = medidas(e);
  const de = { fill: LAVA.orilla, ...(e.rival ? { stroke: estiloTerreno(e).borde, strokeWidth: g * 1.6 } : {}) };
  return esRect(e) ? <Rect x={x} y={y} width={w} height={h} rx={Math.min(1, r * 0.4)} {...de} /> : <Circle cx={cx} cy={cy} r={r} {...de} />;
}

/** Un río: por dentro, con las dos orillas largas desiguales. */
function cauce(e: Elemento, orilla: number): string {
  const { x, y, w, h, cx, cy } = medidas(e);
  const a = azar(cx, cy, w);
  const largo = Math.max(w, h);
  const corto = Math.min(w, h);
  const tramos = Math.max(3, Math.round(largo / Math.max(1.5, corto * 0.6)));
  const en = (d: number, t: number) => (w >= h ? `${n(x + d)} ${n(y + t)}` : `${n(x + t)} ${n(y + d)}`);
  const entra = () => orilla * (0.5 + a()) + corto * 0.12 * a();
  const lado = (t: () => number, vuelta: boolean) =>
    Array.from({ length: tramos + 1 }, (_, i) => orilla + ((largo - orilla * 2) * (vuelta ? tramos - i : i)) / tramos).map((d) => [d, t()] as const);
  const p = [...lado(entra, false), ...lado(() => corto - entra(), true)];
  const medio = (i: number) => {
    const [q, s] = [p[i % p.length]!, p[(i + 1) % p.length]!];
    return en((q[0] + s[0]) / 2, (q[1] + s[1]) / 2);
  };
  return `M${medio(p.length - 1)}${p.map(([d, t], i) => `Q${en(d, t)} ${medio(i)}`).join('')}z`;
}

/** Lava (Ivan, 24-12-2026): más viva hacia el centro. Con su orilla, ocupa justo lo que mide. */
function Lava({ e, g }: Trozo) {
  const { w, h, cx, cy, r } = medidas(e);
  const orilla = orillaDeLava(e, g);
  const id = `lava-${n(cx)}-${n(cy)}-${n(w)}`.replace(/[^\w-]/g, '_');
  const calor = (puntos: [number, string][]) => puntos.map(([o, color]) => <Stop key={o} offset={o} stopColor={color} />);
  return (
    <G>
      <Defs>
        {esRect(e) ? (
          <LinearGradient id={id} x1="0" y1="0" x2={w >= h ? '0' : '1'} y2={w >= h ? '1' : '0'}>
            {calor([[0, LAVA.frio], [0.22, LAVA.medio], [0.5, LAVA.vivo], [0.78, LAVA.medio], [1, LAVA.frio]])}
          </LinearGradient>
        ) : (
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">{calor([[0, LAVA.vivo], [0.55, LAVA.medio], [1, LAVA.frio]])}</RadialGradient>
        )}
      </Defs>
      <Path d={esRect(e) ? cauce(e, orilla) : mancha(cx, cy, r - orilla * 0.7, 14, 0.09, azar(cx, cy))} fill={`url(#${id})`} />
    </G>
  );
}

/** Lo que se mueve de la lava: placas de costra a la deriva, con el borde al rojo, y vetas y burbujas más calientes. */
function Corteza({ e, g, tanda }: Trozo & { tanda: number }) {
  const { w, h, cx, cy, r } = medidas(e);
  const a = azar(e.x, e.y, tanda * 23 + 11);
  const s = Math.max(g * 3, Math.min(1.1, r * 0.3));
  const sitios = esparcir(e, Math.min(26, Math.max(3, (w * h) / 7)), tanda + 1)
    // Sin salirse de la orilla.
    .map(([px, py, t]): [number, number, number] => (esRect(e) ? [w >= h ? px : cx + (px - cx) * 0.7, w >= h ? cy + (py - cy) * 0.7 : py, t] : [cx + (px - cx) * 0.8, cy + (py - cy) * 0.8, t]));
  const placas = sitios.filter((_, i) => i % 3 !== 0).map(([px, py, t]) => mancha(px, py, s * (0.45 + t * 0.6), 6, 0.4, a, true)).join('');
  const vetas = sitios.filter((_, i) => i % 3 === 0).map(([px, py, t]) => onda(px, py, s * (0.5 + t * 0.5))).join('');
  const burbujas = sitios.filter((_, i) => i % 4 === 0).map(([px, py, t]) => punto(px + s * 0.7, py - s * 0.5, s * (0.1 + t * 0.14))).join('');
  return (
    <G>
      <Path d={vetas} fill="none" stroke={LAVA.nucleo} strokeWidth={g * 2.2} strokeOpacity={0.9} strokeLinecap="round" />
      <Path d={placas} fill={LAVA.costra} fillOpacity={0.9} stroke={LAVA.medio} strokeWidth={g * 1.2} strokeLinejoin="round" />
      <Path d={burbujas} fill={LAVA.nucleo} />
    </G>
  );
}

/** Lo que el agua ha apagado no se dibuja (Ivan, 24-12-2026). `capa`: para que cada máscara tenga su nombre. */
function SinLoApagado({ e, capa, children }: { e: Elemento; capa: string; children: ReactNode }) {
  if (!e.huecos?.length) return <>{children}</>;
  const { x, y, w, h, cx, cy } = medidas(e);
  const id = `apagado-${capa}-${n(cx)}-${n(cy)}-${n(w)}-${e.huecos.length}`.replace(/[^\w-]/g, '_');
  // Las lenguas y las pavesas se salen un poco de su zona.
  const m = 4;
  return (
    <G>
      <Defs>
        <Mask id={id} maskUnits="userSpaceOnUse" x={x - m} y={y - m} width={w + m * 2} height={h + m * 2}>
          <Rect x={x - m} y={y - m} width={w + m * 2} height={h + m * 2} fill="#FFFFFF" />
          {e.huecos.map((q, i) =>
            q.puntos ? <Path key={i} d={`M${q.puntos.map((p) => `${n(p.x)} ${n(-p.y)}`).join('L')}z`} fill="#000000" />
            : q.ancho !== undefined || q.largo !== undefined ? <Rect key={i} x={q.x - (q.ancho ?? 1) / 2} y={-q.y - (q.largo ?? 1) / 2} width={q.ancho ?? 1} height={q.largo ?? 1} fill="#000000" />
            : <Circle key={i} cx={q.x} cy={-q.y} r={q.radio ?? 0.5} fill="#000000" />,
          )}
        </Mask>
      </Defs>
      <G mask={`url(#${id})`}>{children}</G>
    </G>
  );
}

// ---- Lo que baja del suelo (Ivan, 24-12-2026) ----

/** Un cráter: «casi una cúpula inversa». En cuesta: el lado del sol en sombra, el otro iluminado, y anillos cada vez más hondos. */
function Crater({ e, g }: Trozo) {
  const { cx, cy, r } = medidas(e);
  const a = azar(cx, cy, r);
  const id = `crater-${n(cx)}-${n(cy)}-${n(r)}`.replace(/[^\w-]/g, '_');
  const surcos = Array.from({ length: 13 }, (_, i) => {
    const t = (2 * Math.PI * i) / 13 + a() * 0.3;
    const d = r * (0.45 + a() * 0.25);
    return raya(cx + d * Math.cos(t), cy + d * Math.sin(t), cx + r * 0.9 * Math.cos(t), cy + r * 0.9 * Math.sin(t));
  }).join('');
  return (
    <G>
      <Defs>
        <RadialGradient id={id} cx="54%" cy="56%" r="56%">
          <Stop offset="0" stopColor={HONDURA.sombra} />
          <Stop offset="0.45" stopColor={HONDURA.pared} />
          <Stop offset="0.85" stopColor={HONDURA.labio} />
          <Stop offset="1" stopColor={HONDURA.pared} />
        </RadialGradient>
      </Defs>
      <Path d={mancha(cx, cy, r * 1.03, 16, 0.07, azar(cx, cy))} fill={`url(#${id})`} stroke={e.rival ? estiloTerreno(e).borde : HONDURA.labio} strokeWidth={g * 2.4} />
      <Path d={`M${n(cx - r * 0.86)} ${n(cy + r * 0.2)}A${n(r * 0.88)} ${n(r * 0.88)} 0 0 1 ${n(cx + r * 0.3)} ${n(cy - r * 0.83)}`} fill="none" stroke={HONDURA.sombra} strokeWidth={r * 0.12} strokeOpacity={0.4} strokeLinecap="round" />
      <Path d={surcos} stroke={HONDURA.sombra} strokeWidth={g * 1.2} strokeOpacity={0.55} strokeLinecap="round" />
      <Path d={mancha(cx + r * 0.03, cy + r * 0.05, r * 0.32, 9, 0.2, a)} fill={HONDURA.fondo} fillOpacity={0.35} />
    </G>
  );
}

/** Una grieta que sigue en otra por alguna de sus puntas (oeste o norte, y este o sur): ahí no lleva pared. */
type Seguida = Elemento & { sigue?: [boolean, boolean] };
function grietasSeguidas(elementos: Elemento[]): Seguida[] {
  const grietas = elementos.filter((e) => e.aspecto === 'grieta' && esRect(e));
  return elementos.map((e): Seguida => {
    if (!grietas.includes(e)) return e;
    const { x, y, w, h } = medidas(e);
    const toca = (px: number, py: number) => grietas.some((o) => {
      const b = medidas(o);
      return o !== e && px >= b.x - 0.05 && px <= b.x + b.w + 0.05 && py >= b.y - 0.05 && py <= b.y + b.h + 0.05;
    });
    return { ...e, sigue: w >= h ? [toca(x, y + h / 2), toca(x + w, y + h / 2)] : [toca(x + w / 2, y), toca(x + w / 2, y + h)] };
  });
}

/** El contorno de una grieta: a picos por sus lados largos. `mete`: cuánto hacia dentro. */
function raja(e: Seguida, mete: number): string {
  const { x, y, w, h, cx, cy } = medidas(e);
  const a = azar(cx, cy, w, h);
  const [largo, corto] = [Math.max(w, h), Math.min(w, h)];
  const tramos = Math.max(4, Math.round(largo / Math.max(1.2, corto * 0.7)));
  const en = (d: number, t: number) => (w >= h ? `${n(x + d)} ${n(y + t)}` : `${n(x + t)} ${n(y + d)}`);
  const picos = Array.from({ length: (tramos + 1) * 2 }, () => a() * corto * 0.14);
  const lado = (i: number, vuelta: boolean) => {
    const k = vuelta ? tramos - i : i;
    const t = Math.min(corto / 2, picos[i + (vuelta ? tramos + 1 : 0)]! + mete);
    const [de, a2] = [e.sigue?.[0] ? -0.1 : mete, e.sigue?.[1] ? largo + 0.1 : largo - mete];
    return en(k === 0 ? de : k === tramos ? a2 : Math.min(a2, Math.max(de, (largo * k) / tramos)), vuelta ? corto - t : t);
  };
  const vuelta = [false, true].flatMap((v) => Array.from({ length: tramos + 1 }, (_, i) => lado(i, v)));
  return `M${vuelta.join('L')}z`;
}

/** Agujero o grieta: el labio, la pared que se ve y el fondo negro; más hondo, menos pared. */
function Hueco({ e, g, labio }: { e: Seguida; g: number; /** Solo el borde: va antes que todos los huecos, para que dos seguidos se vean como uno. */ labio?: boolean }) {
  const { cx, cy, r } = medidas(e);
  const borde = e.rival ? estiloTerreno(e).borde : HONDURA.labio;
  const hondo = Math.min(1, (e.hondo ?? 2) / 20);
  // Un hueco poco hondo enseña más pared y un fondo menos negro.
  const pared = r * (0.34 - hondo * 0.14);
  const redondo = (radio: number, semilla: number) => mancha(cx, cy, radio, 14, 0.08, azar(cx, cy, semilla));
  const contorno = esRect(e) ? raja(e, 0) : redondo(r * 1.02, 1);
  const dentro = esRect(e) ? raja(e, pared) : redondo(r - pared, 1);
  const medio = esRect(e) ? raja(e, pared * 0.5) : redondo(r - pared * 0.5, 1);
  const liquido = e.lleno === 'agua' ? DIBUJO.agua.base : e.lleno === 'lava' ? LAVA.medio : e.lleno === 'aceite' ? estiloTerreno({ aspecto: 'aceite' }).relleno : null;
  // La luz viene del noroeste: esa pared queda en sombra y la de enfrente, clara.
  const cae = pared * 0.35;
  if (labio) return <Path d={contorno} fill={HONDURA.pared} stroke={borde} strokeWidth={g * 2.6} strokeLinejoin="round" />;
  return (
    <G>
      <Path d={contorno} fill={HONDURA.pared} />
      <Path d={medio} fill={HONDURA.sombra} />
      <G transform={`translate(${n(-cae * 0.4)} ${n(-cae)})`}>
        <Path d={dentro} fill={liquido ?? HONDURA.fondo} fillOpacity={liquido ? 0.9 : 0.62 + hondo * 0.38} />
      </G>
    </G>
  );
}

/** Por dónde cae un líquido en un hueco: la franja de dentro, pegada a él, y hacia dónde baja. */
interface Salto { x: number; y: number; w: number; h: number; dx: number; dy: number; lava: boolean }
function saltosDe(elementos: Elemento[]): Salto[] {
  const huecos = elementos.filter((e) => e.aspecto === 'agujero' || e.aspecto === 'grieta');
  const liquidos = huecos.length ? elementos.filter((e) => e.tipo === 'agua' || esLava(e)) : [];
  return huecos.flatMap((h) =>
    liquidos.flatMap((l) => {
      const [a, b] = [medidas(h), medidas(l)];
      const x0 = Math.max(a.x, b.x);
      const x1 = Math.min(a.x + a.w, b.x + b.w);
      const y0 = Math.max(a.y, b.y);
      const y1 = Math.min(a.y + a.h, b.y + b.h);
      if (x1 - x0 < -0.2 || y1 - y0 < -0.2) return [];
      // Lo redondo solo toca con parte de su lado.
      const toca = esRect(l) ? 1 : 0.6;
      const cuelga = Math.min(3, Math.min(a.w, a.h) * 0.6);
      const deLado = x1 - x0 < y1 - y0;
      const lava = esLava(l);
      if (deLado) {
        const alto = (y1 - y0) * toca * 0.86;
        const este = b.cx > a.cx;
        return alto < 0.4 ? [] : [{ x: este ? a.x + a.w - cuelga : a.x, y: (y0 + y1 - alto) / 2, w: cuelga, h: alto, dx: este ? -1 : 1, dy: 0, lava }];
      }
      const ancho = (x1 - x0) * toca * 0.86;
      const sur = b.cy > a.cy;
      return ancho < 0.4 ? [] : [{ x: (x0 + x1 - ancho) / 2, y: sur ? a.y + a.h - cuelga : a.y, w: ancho, h: cuelga, dx: 0, dy: sur ? -1 : 1, lava }];
    }),
  );
}

/** La lámina de agua o de lava que cae dentro, cada vez más oscura. */
export const Cascadas = memo(function Cascadas({ elementos, g }: { elementos: Elemento[]; g: number }) {
  return (
    <G>
      {saltosDe(elementos).map((s, i) => {
        const id = `salto-${n(s.x)}-${n(s.y)}-${n(s.w)}`.replace(/[^\w-]/g, '_');
        const [claro, base] = s.lava ? [LAVA.vivo, LAVA.frio] : [DIBUJO.agua.claro, DIBUJO.agua.oscuro];
        const espuma = s.dx ? raya(s.dx > 0 ? s.x : s.x + s.w, s.y, s.dx > 0 ? s.x : s.x + s.w, s.y + s.h) : raya(s.x, s.dy > 0 ? s.y : s.y + s.h, s.x + s.w, s.dy > 0 ? s.y : s.y + s.h);
        return (
          <G key={i}>
            <Defs>
              <LinearGradient id={id} x1={s.dx < 0 ? '1' : '0'} y1={s.dy < 0 ? '1' : '0'} x2={s.dx > 0 ? '1' : '0'} y2={s.dy > 0 ? '1' : '0'}>
                <Stop offset="0" stopColor={claro} stopOpacity={1} />
                <Stop offset="0.6" stopColor={base} stopOpacity={0.85} />
                <Stop offset="1" stopColor={base} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect x={s.x} y={s.y} width={s.w} height={s.h} fill={`url(#${id})`} />
            <Path d={espuma} stroke={s.lava ? LAVA.nucleo : DIBUJO.brillo} strokeWidth={g * 3} strokeOpacity={0.85} strokeLinecap="round" />
          </G>
        );
      })}
    </G>
  );
});

function Jutsu({ e, g }: Trozo) {
  if (e.huecos?.length) return <SinLoApagado e={e} capa="suelo"><Jutsu e={{ ...e, huecos: undefined }} g={g} /></SinLoApagado>;
  if (e.tipo === 'cupula') return <Cupula e={e} g={g} />;
  if (e.aspecto === 'lava') return <Lava e={e} g={g} />;
  const { x, y, w, h, cx, cy, r } = medidas(e);
  const s = estiloTerreno(e);
  const bloque: Bloque | undefined = e.tipo === 'obstaculo' || e.aspecto === 'roca' || e.aspecto === 'montaña' ? e.aspecto && (e.aspecto === 'montaña' && /nevad|helad/.test(sinTildes(e.nombre)) ? DIBUJO.nevada : MURO[e.aspecto]) : undefined;
  if (bloque && esMuro(e)) return <Muro e={e} g={g} color={{ ...bloque, borde: e.rival ? (s.borde ?? bloque.borde) : bloque.borde }} />;
  if (bloque) return <G opacity={bloque.opacidad ?? 1}><Roca e={e} g={g * 1.4} color={{ ...bloque, borde: e.rival ? (s.borde ?? bloque.borde) : bloque.borde }} /></G>;
  if (e.aspecto === 'crater') return <Crater e={e} g={g} />;
  if (e.aspecto === 'agujero' || e.aspecto === 'grieta') return <Hueco e={e} g={g} />;
  const { d, relleno } = detalleDeJutsu(e, g);
  const detalle = s.detalle ?? s.borde;
  const borde = { stroke: s.borde, strokeWidth: g * 1.6, ...(s.rayas ? { strokeDasharray: s.rayas.map((v) => v * g * 8).join(' ') } : {}) };
  return (
    <G>
      {e.contorno ? (
        <Path d={trazoDe(e.contorno)} fill={s.relleno} fillOpacity={s.opacidad} {...borde} />
      ) : esRect(e) ? (
        <>
          <Rect x={x + g * 2} y={y + g * 2.5} width={w} height={h} fill={DIBUJO.sombra} fillOpacity={e.tipo === 'obstaculo' ? 0.28 : 0} />
          <Rect x={x} y={y} width={w} height={h} rx={Math.min(0.3, r * 0.3)} fill={s.relleno} fillOpacity={s.opacidad} {...borde} />
        </>
      ) : e.aspecto && CHARCOS.includes(e.aspecto) ? (
        <Path d={mancha(cx, cy, r * 1.02, 14, 0.09, azar(cx, cy))} fill={s.relleno} fillOpacity={s.opacidad} {...borde} />
      ) : (
        <Circle cx={cx} cy={cy} r={r} fill={s.relleno} fillOpacity={s.opacidad} {...borde} />
      )}
      {d && !seMueve(e) ? <Path d={d} fill={relleno ? detalle : 'none'} fillOpacity={0.8} stroke={relleno ? 'none' : detalle} strokeOpacity={0.75} strokeWidth={g} strokeLinecap="round" strokeLinejoin="round" /> : null}
    </G>
  );
}

// ---- Lo que se mueve ----

/** Agua y viento, fuego, lava, veneno, humo y niebla, y rayos (Ivan, 23-12-2026). */
export type Movimiento = 'olas' | 'cascada' | 'llamas' | 'lava' | 'veneno' | 'humo' | 'rayos';
const MOVIMIENTOS: Partial<Record<AspectoMapa, Movimiento>> = { agua: 'olas', viento: 'olas', fuego: 'llamas', lava: 'lava', baba: 'veneno', rayo: 'rayos', humo: 'humo', niebla: 'humo', tormenta: 'humo' };
/** Los muros van por encima de esta capa (`conVida`); las cúpulas llevan su espiral. */
export const movimientoDe = (e: Pick<ConVida, 'tipo' | 'aspecto' | 'cae'>): Movimiento | null =>
  e.tipo === 'obstaculo' || e.tipo === 'cupula' ? null : e.cae ? 'cascada' : e.aspecto ? (MOVIMIENTOS[e.aspecto] ?? null) : e.tipo === 'agua' ? 'olas' : e.tipo === 'lava' ? 'lava' : null;
/** `cae`: un muro de agua, que en vez de olas lleva agua cayendo por sus caras. */
type ConVida = Elemento & { cae?: true; salto?: Salto };
const seMueve = (e: Elemento) => !!e.aspecto && !!MOVIMIENTOS[e.aspecto];
/** Muros de fuego, viento, agua o rayo: también se mueven, en una capa por encima de ellos. */
export const conVida = (elementos: Elemento[]): ConVida[] => [...saltosDe(elementos).map((s): ConVida => ({ nombre: '', tipo: 'suelo', x: s.x, y: s.y, aspecto: s.lava ? 'lava' : 'agua', cae: true, salto: s })), ...elementos.filter((e) => e.tipo === 'obstaculo' && seMueve(e)).map((e) => ({ ...e, tipo: 'suelo' as const, ...(esMuro(e) && e.aspecto === 'agua' ? { cae: true as const } : {}) }))];

/** El humo y la niebla: bocanadas de bordes suaves que cubren toda su zona. */
function Bocanadas({ e: entera, tanda, color, opacidad }: { e: Elemento; tanda: number; color: string; opacidad: number }) {
  // Con contorno, se reparten por la caja que ocupa y se recortan a su forma.
  const forma = entera.contorno;
  const [xs, ys] = [forma?.map((p) => p.x) ?? [], forma?.map((p) => p.y) ?? []];
  const e: Elemento = forma ? { ...entera, radio: undefined, ancho: Math.max(...xs) - Math.min(...xs), largo: Math.max(...ys) - Math.min(...ys), x: (Math.max(...xs) + Math.min(...xs)) / 2, y: (Math.max(...ys) + Math.min(...ys)) / 2 } : entera;
  const { x, y, w, h, cx, cy, r } = medidas(e);
  const a = azar(cx, cy, w, tanda * 17 + 3);
  const id = `bocanada-${e.aspecto}-${n(cx)}-${n(cy)}-${n(w)}-${tanda}`.replace(/[^\w-]/g, '_');
  const lados = 4;
  const sitios: [number, number, number][] = esRect(e)
    ? Array.from({ length: lados * lados }, (_, i) => [x + (w * ((i % lados) + 0.2 + a() * 0.6)) / lados, y + (h * (Math.floor(i / lados) + 0.2 + a() * 0.6)) / lados, Math.max(w, h) * (0.17 + a() * 0.1)])
    : Array.from({ length: 10 }, (_, i) => {
        // Dentro de su Radio: el dibujo no engaña con hasta dónde llega.
        const radio = r * (0.4 + a() * 0.14);
        const d = (r - radio * 0.72) * Math.sqrt((i + 0.4) / 10);
        const t = i * 2.4 + tanda * 0.8 + a() * 0.5;
        return [cx + d * Math.cos(t), cy + d * Math.sin(t), radio];
      });
  return (
    <G>
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={color} stopOpacity={opacidad} />
          <Stop offset="0.55" stopColor={color} stopOpacity={opacidad * 0.6} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
        {forma ? <ClipPath id={`${id}-forma`}><Path d={trazoDe(forma)} /></ClipPath> : null}
      </Defs>
      <G clipPath={forma ? `url(#${id}-forma)` : undefined}>
        {sitios.map(([px, py, radio], i) => <Circle key={i} cx={px} cy={py} r={radio} fill={`url(#${id})`} />)}
      </G>
    </G>
  );
}

/** El agua que cae por las caras de un muro de agua. */
function Cascada({ e, g, tanda }: { e: ConVida; g: number; tanda: number }) {
  const a = azar(e.x, e.y, tanda * 31 + 7);
  const s = e.salto;
  if (s) {
    // Hilos que bajan por la pared de la grieta.
    const [ancho, baja] = s.dx ? [s.h, s.w] : [s.w, s.h];
    const hilos = Array.from({ length: Math.min(24, Math.max(3, Math.round(ancho * 2.2))) }, () => {
      const m = a() * ancho;
      const de = a() * 0.5 * baja;
      const en = (d: number) => (s.dx ? [s.dx > 0 ? s.x + d : s.x + s.w - d, s.y + m] : [s.x + m, s.dy > 0 ? s.y + d : s.y + s.h - d]) as [number, number];
      return raya(...en(de), ...en(de + baja * 0.35));
    }).join('');
    return <Path d={hilos} stroke={s.lava ? LAVA.nucleo : DIBUJO.brillo} strokeOpacity={0.9} strokeWidth={g * 1.6} strokeLinecap="round" />;
  }
  const d = bajadas(relieve(e, g), g * 9, () => {
    const de = a() * 0.55;
    return [a(), de, de + 0.35];
  });
  return <Path d={d} stroke={DIBUJO.brillo} strokeOpacity={0.95} strokeWidth={g * 1.6} strokeLinecap="round" />;
}

/** Agua que se mueve: crestas con su sombra y brillos. El viento, solo sus ráfagas. */
function Olas({ e, g, tanda }: Trozo & { tanda: number }) {
  const { w, h, r } = medidas(e);
  const sitios = esparcir(e, Math.min(26, Math.max(3, (w * h) / 20)), tanda + 1);
  const tamano = (s: number) => Math.max(g * 5, Math.min(1.3, r * 0.22)) * (0.7 + s * 0.7);
  const olas = (baja: number) => sitios.map(([a, b, s]) => onda(a, b + baja, tamano(s))).join('');
  const trazo = { fill: 'none', strokeLinecap: 'round' as const };
  if (e.aspecto === 'viento') return <Path {...trazo} d={olas(0)} stroke={estiloTerreno(e).borde} strokeWidth={g * 1.3} strokeOpacity={0.85} />;
  const brillos = sitios.filter((_, i) => i % 4 === 0).map(([a, b, s]) => estrella(a, b - tamano(s) * 0.7, g * (3.5 + s * 3), 4, 0.22, 0)).join('');
  return (
    <G>
      <Path {...trazo} d={olas(g * 2.2)} stroke={DIBUJO.agua.oscuro} strokeWidth={g * 2.4} strokeOpacity={0.45} />
      <Path {...trazo} d={olas(0)} stroke={DIBUJO.agua.ola} strokeWidth={g * 1.7} strokeOpacity={0.95} />
      <Path d={brillos} fill={DIBUJO.brillo} />
    </G>
  );
}

/** Un frente de fuego de `x1` a `x2`: lenguas desiguales que nacen unas de otras y se tuercen, más altas en medio. */
function frente(x1: number, x2: number, base: number, alto: number, a: () => number): string {
  const ancho = x2 - x1;
  const lenguas = Math.max(1, Math.round(ancho / (alto * 0.62)));
  const paso = ancho / lenguas;
  let d = `M${n(x1)} ${n(base)}`;
  let [vx, vy] = [x1, base];
  for (let i = 0; i < lenguas; i++) {
    const medio = 1 - Math.abs(((i + 0.5) / lenguas) * 2 - 1);
    const h = alto * (0.45 + 0.35 * medio + a() * 0.55);
    const px = x1 + paso * (i + 0.5 + (a() - 0.5) * 0.7);
    const py = base - h;
    const [sx, sy] = i === lenguas - 1 ? [x2, base] : [x1 + paso * (i + 1), base - h * (0.12 + a() * 0.25)];
    const tuerce = (a() - 0.5) * paso * 0.9;
    d += `C${n(vx - paso * 0.12)} ${n(vy - h * 0.45)} ${n(px + tuerce)} ${n(py + h * 0.5)} ${n(px)} ${n(py)}C${n(px + tuerce * 0.4 + paso * 0.1)} ${n(py + h * 0.45)} ${n(sx + paso * 0.14)} ${n(sy - h * 0.4)} ${n(sx)} ${n(sy)}`;
    [vx, vy] = [sx, sy];
  }
  return `${d}Q${n((x1 + x2) / 2)} ${n(base + alto * 0.4)} ${n(x1)} ${n(base)}z`;
}

/** Fuego: un lecho al rojo, más claro en medio, y encima hogueras sueltas de lenguas que se tapan unas a otras, con pavesas. */
function Llamas({ e, g, tanda }: Trozo & { tanda: number }) {
  const { x, y, w, h, cx, cy, r } = medidas(e);
  const a = azar(cx, cy, w, tanda * 19 + 5);
  const recto = esRect(e);
  const alto = Math.max(g * 13, Math.min(3.4, Math.min(w, h) * 0.42));
  const id = `fuego-${n(cx)}-${n(cy)}-${n(w)}-${tanda}`.replace(/[^\w-]/g, '_');
  const hogueras = esparcir(e, Math.min(22, Math.max(4, (w * h) / (alto * (recto ? Math.min(alto, h * 2) : alto) * 0.8))), tanda + 1)
    .sort((p, q) => p[1] - q[1])
    .map(([px, py, t]) => {
      // Las de arriba, más bajas: que el fuego no parezca llegar más allá de su zona.
      const cabe = recto ? 1 : 0.6 + 0.4 * Math.min(1, (py - (cy - r)) / alto);
      const suyo = alto * (0.6 + t * 0.7) * cabe;
      const base = Math.min(py + suyo * 0.35, recto ? y + h : cy + r * 0.93);
      // Ni por los lados.
      const hueco = recto ? Math.min(px - x, x + w - px) : Math.sqrt(Math.max(0, r * r - (base - cy) ** 2)) - Math.abs(px - cx);
      const medio = Math.max(suyo * 0.25, Math.min(suyo * (0.55 + a() * 0.35), hueco));
      return { fuera: frente(px - medio, px + medio, base, suyo, a), dentro: frente(px - medio * 0.55, px + medio * 0.55, base, suyo * 0.55, a) };
    });
  const pavesas = esparcir(e, Math.min(16, Math.max(4, (w * h) / 10)), tanda + 1);
  const paradas = (puntos: [number, string, number][]) => puntos.map(([o, color, opacidad]) => <Stop key={o} offset={o} stopColor={color} stopOpacity={opacidad} />);
  return (
    <G>
      <Defs>
        <RadialGradient id={`${id}-l`} cx="50%" cy="54%" r="52%">{paradas([[0, FUEGO.dentro, 0.95], [0.4, FUEGO.medio, 0.9], [0.75, FUEGO.fuera, 0.8], [1, FUEGO.punta, 0.15]])}</RadialGradient>
        <LinearGradient id={`${id}-f`} x1="0" y1="0" x2="0" y2="1">{paradas([[0, FUEGO.punta, 0.75], [0.35, FUEGO.fuera, 0.9], [0.7, FUEGO.medio, 0.7], [1, FUEGO.medio, 0]])}</LinearGradient>
        <LinearGradient id={`${id}-d`} x1="0" y1="0" x2="0" y2="1">{paradas([[0, FUEGO.medio, 0.7], [0.45, FUEGO.dentro, 0.95], [0.75, FUEGO.blanco, 0.7], [1, FUEGO.dentro, 0]])}</LinearGradient>
      </Defs>
      {recto ? <Rect x={x} y={y} width={w} height={h} fill={`url(#${id}-l)`} /> : <Path d={mancha(cx, cy, r, 16, 0.14, a)} fill={`url(#${id}-l)`} />}
      {hogueras.map((f, i) => (
        <G key={i}>
          <Path d={f.fuera} fill={`url(#${id}-f)`} />
          <Path d={f.dentro} fill={`url(#${id}-d)`} />
        </G>
      ))}
      <Path d={pavesas.map(([px, py, t]) => punto(px, py - alto * (0.4 + t * 0.6), g * (0.5 + t * 0.7))).join('')} fill={FUEGO.dentro} />
    </G>
  );
}

/** Veneno: burbujas que salen, brillan y revientan, con su vapor. */
function Burbujas({ e, g, tanda }: Trozo & { tanda: number }) {
  const { w, h, r } = medidas(e);
  const s = Math.max(g * 3, Math.min(0.75, r * 0.17));
  const sitios = esparcir(e, Math.min(18, Math.max(4, (w * h) / 9)), tanda + 1);
  const estilo = estiloTerreno({ aspecto: e.aspecto });
  return (
    <G>
      <Bocanadas e={e} tanda={tanda} color={VENENO.vapor} opacidad={0.45} />
      <Path d={sitios.map(([a, b, t]) => punto(a, b, s * (0.45 + t))).join('')} fill={VENENO.burbuja} fillOpacity={0.6} stroke={estilo.borde} strokeWidth={g * 1.2} />
      <Path d={sitios.map(([a, b, t]) => punto(a - s * (0.45 + t) * 0.35, b - s * (0.45 + t) * 0.35, s * (0.45 + t) * 0.24)).join('')} fill={DIBUJO.brillo} />
    </G>
  );
}

/** Una tanda de lo que se mueve de esa manera: `mapa-efectos.tsx` las enciende por turnos. */
export const TandaDe = memo(function TandaDe({ elementos, clase, g, tanda }: { elementos: Elemento[]; clase: Movimiento; g: number; tanda: number }) {
  return (
    <G>
      {elementos.filter((e) => movimientoDe(e) === clase).map((e, i) => {
        const s = estiloTerreno({ tipo: e.tipo, aspecto: e.aspecto });
        switch (clase) {
          case 'olas':
            return <Olas key={i} e={e} g={g} tanda={tanda} />;
          case 'cascada':
            return <Cascada key={i} e={e} g={g} tanda={tanda} />;
          case 'llamas':
            return <SinLoApagado key={i} e={e} capa={`llamas${tanda}`}><Llamas e={e} g={g} tanda={tanda} /></SinLoApagado>;
          case 'lava':
            return <Corteza key={i} e={e} g={g} tanda={tanda} />;
          case 'veneno':
            return <Burbujas key={i} e={e} g={g} tanda={tanda} />;
          case 'humo':
            return <Bocanadas key={i} e={e} tanda={tanda} color={s.detalle ?? s.relleno} opacidad={e.aspecto === 'humo' ? 0.75 : e.clara ? 0.3 : 0.7} />;
          case 'rayos':
            return <Resplandor key={i} d={descargasDe(e, g, tanda)} g={g} color={s.borde ?? DIBUJO.brillo} nucleo={s.detalle ?? DIBUJO.brillo} />;
        }
      })}
    </G>
  );
});

/** La luz que late sobre lo electrificado y lo que arde. */
export const LuzDe = memo(function LuzDe({ elementos, clase }: { elementos: Elemento[]; clase: Movimiento }) {
  return (
    <G>
      {elementos.filter((e) => movimientoDe(e) === clase).map((e, i) => {
        // La orilla de la lava no brilla.
        if (clase === 'lava') return <Path key={i} d={esRect(e) ? cauce(e, orillaDeLava(e, 0)) : punto(e.x, -e.y, medidas(e).r * 0.8)} fill={LAVA.vivo} fillOpacity={0.28} />;
        const { x, y, w, h, cx, cy, r } = medidas(e);
        const luz = { fill: clase === 'llamas' ? FUEGO.dentro : estiloTerreno({ aspecto: e.aspecto }).borde, fillOpacity: 0.28 };
        return <SinLoApagado key={i} e={e} capa="luz">{e.contorno ? <Path d={trazoDe(e.contorno)} {...luz} /> : esRect(e) ? <Rect x={x} y={y} width={w} height={h} rx={Math.min(0.3, r * 0.3)} {...luz} /> : <Circle cx={cx} cy={cy} r={r} {...luz} />}</SinLoApagado>;
      })}
    </G>
  );
});

/** La noche sobre el mapa, con un claro cálido alrededor de cada fuego hasta donde llega su luz (Ivan, 23-12-2026). */
export const Noche = memo(function Noche({ luces, alcance, x, y, lado, alto }: NonNullable<MapaPanel['noche']> & Vista) {
  const claros = luces.map((l) => {
    const [rx, ry] = [(l.ancho !== undefined ? l.ancho / 2 : (l.radio ?? 0.5)) + (l.alcance ?? alcance), (l.largo !== undefined ? l.largo / 2 : (l.radio ?? 0.5)) + (l.alcance ?? alcance)];
    return { cx: l.x, cy: -l.y, rx, ry };
  });
  const id = `noche-${luces.length}-${n(x)}-${n(y)}-${n(lado)}`.replace(/[^\w-]/g, '_');
  const degradado = (nombre: string, color: string, puntos: [number, number][]) => (
    <RadialGradient id={`${id}-${nombre}`} cx="50%" cy="50%" r="50%">{puntos.map(([o, opacidad]) => <Stop key={o} offset={o} stopColor={color} stopOpacity={opacidad} />)}</RadialGradient>
  );
  return (
    <G>
      <Defs>
        {degradado('claro', '#000000', [[0, 1], [0.6, 0.9], [0.92, 0.55], [1, 0]])}
        {degradado('calor', NOCHE.luz, [[0, 0.3], [0.6, 0.16], [1, 0]])}
        <Mask id={`${id}-m`} maskUnits="userSpaceOnUse" x={x} y={y} width={lado} height={alto}>
          <Rect x={x} y={y} width={lado} height={alto} fill="#FFFFFF" />
          {claros.map((c, i) => <Ellipse key={i} {...c} fill={`url(#${id}-claro)`} />)}
        </Mask>
      </Defs>
      <Rect x={x} y={y} width={lado} height={alto} fill={NOCHE.cielo} fillOpacity={NOCHE.opacidad} mask={`url(#${id}-m)`} />
      {claros.map((c, i) => <Ellipse key={i} {...c} fill={`url(#${id}-calor)`} />)}
    </G>
  );
});

// ---- Los estados de cada uno ----

/** Una llama con su lengua a un lado y el corazón, en un cuadro de 20 × 20: pequeña, la de `llama` parece una gota (Ivan, 24-12-2026). */
export const LLAMA = {
  fuera: 'M10.8 1C11.2 5 16 7 16 12.2C16 16.2 13.4 19 10 19C6.6 19 4 16.4 4 12.8C4 10 5.6 8.4 6.2 6C7.4 7 8.2 8.2 8.3 9.4C9.9 7.4 11 4.6 10.8 1z',
  dentro: 'M10.4 9.8C10.8 12 13 12.8 13 15.2C13 17 11.7 18.2 10.1 18.2C8.4 18.2 7.1 17 7.1 15.2C7.1 13.6 8 13 8.4 11.8C9 12.2 9.4 12.6 9.5 13.2C10 12.2 10.5 11.2 10.4 9.8z',
};

/** El dibujo de una chapa de estado, en un cuadro de 20 × 20. `dentro`: lo que va encima, en otro color. */
export function dibujoDeEstado(estado: EstadoVisible): { d: string; linea?: boolean; dentro?: { d: string; color: string } } {
  const gota = (x: number, y: number, s: number) => `M${n(x)} ${n(y - s)}C${n(x + s * 0.3)} ${n(y - s * 0.3)} ${n(x + s * 0.75)} ${n(y)} ${n(x + s * 0.75)} ${n(y + s * 0.4)}A${n(s * 0.75)} ${n(s * 0.75)} 0 0 1 ${n(x - s * 0.75)} ${n(y + s * 0.4)}C${n(x - s * 0.75)} ${n(y)} ${n(x - s * 0.3)} ${n(y - s * 0.3)} ${n(x)} ${n(y - s)}z`;
  switch (estado) {
    case 'veneno':
      return { d: punto(8, 12, 3.6) + punto(13.6, 8, 2.4) + punto(8.6, 5.4, 1.6) };
    case 'sangrado':
      return { d: gota(10, 10, 6) };
    case 'quemadura':
      return { d: LLAMA.fuera, dentro: { d: LLAMA.dentro, color: FUEGO.fuera } };
    case 'lesion':
      return { d: caja(8.2, 4.4, 3.6, 11.2) + caja(4.4, 8.2, 11.2, 3.6) };
    case 'paralisis':
      return { d: 'M11.6 3.6L5.8 11.2H9.6L8.4 16.4L14.2 8.8H10.4z' };
    case 'inmovil':
      return { d: `${punto(6.8, 10, 2.8)}${punto(13.2, 10, 2.8)}`, linea: true };
    case 'confusion':
      return { d: 'M10 10.4a1.2 1.2 0 1 1 1.4-1.2a2.8 2.8 0 1 1-3-2.8a4.6 4.6 0 1 1-3 4.6', linea: true };
    case 'asfixia':
      return { d: `${onda(10, 7.4, 5)}${onda(10, 12.6, 5)}`, linea: true };
    case 'cayendo':
      return { d: 'M10 3.6V16M5.2 11.2L10 16L14.8 11.2', linea: true };
    case 'piedra': // un bloque agrietado
      return { d: 'M5 5.6L9 3.6L15 5L16.4 11L13.6 16L6.4 15.6L3.6 10.6z', dentro: { d: 'M9.6 4L11 8.4L8.4 10.6L10.6 15.6L9.4 15.6L7 10.4L9.6 8z', color: '#6E675C' } };
    case 'paro': // un corazón partido
      return { d: 'M10 16.6C5.4 13.2 3.2 10.6 3.2 7.8C3.2 5.6 4.8 4 6.8 4C8.2 4 9.4 4.8 10 6C10.6 4.8 11.8 4 13.2 4C15.2 4 16.8 5.6 16.8 7.8C16.8 10.6 14.6 13.2 10 16.6z', dentro: { d: 'M9.6 5.2L11.4 8.2L8.6 10.4L10.6 16.4L9.2 15.6L6.8 10L9.4 8.2L8.6 5z', color: '#6B0F2E' } };
    case 'miedo': // una calavera
      return { d: 'M10 3.4C6.2 3.4 3.8 6 3.8 9.2C3.8 11.4 5 12.8 6.4 13.6V16.4H13.6V13.6C15 12.8 16.2 11.4 16.2 9.2C16.2 6 13.8 3.4 10 3.4z', dentro: { d: punto(7.4, 9.4, 1.7) + punto(12.6, 9.4, 1.7), color: '#3B2A57' } };
    case 'controlado': // una marioneta colgada de su cruceta
      return { d: `M4.6 3.6H15.4M6 3.6L8 9M14 3.6L12 9M10 11.4V14M10 14L7.4 17M10 14L12.6 17M6.4 12.6H13.6${punto(10, 9.2, 1.6)}`, linea: true };
    case 'ilusion': // un ojo abierto
      return { d: 'M2.8 10C5.4 5.6 14.6 5.6 17.2 10C14.6 14.4 5.4 14.4 2.8 10z', dentro: { d: punto(10, 10, 2.6), color: '#5A3FA0' } };
    case 'infeccion': // un virus
      return { d: `${punto(10, 10, 3)}M10 3.4V7M10 13V16.6M3.4 10H7M13 10H16.6M5.4 5.4L7.8 7.8M12.2 12.2L14.6 14.6M14.6 5.4L12.2 7.8M7.8 12.2L5.4 14.6`, linea: true };
    case 'mareo': // estrellas dando vueltas
      return { d: 'M7 3.4L8.2 6.4L11.4 6.6L9 8.6L9.8 11.8L7 10L4.2 11.8L5 8.6L2.6 6.6L5.8 6.4zM14 9.6L14.8 11.8L17.2 12L15.4 13.4L16 15.8L14 14.4L12 15.8L12.6 13.4L10.8 12L13.2 11.8z' };
    case 'congelado': // un copo de nieve
      return { d: 'M10 2.8V17.2M3.8 6.4L16.2 13.6M16.2 6.4L3.8 13.6M7.8 4L10 6.2L12.2 4M7.8 16L10 13.8L12.2 16', linea: true };
    case 'dormido': // zZ
      return { d: 'M3.6 9.6H10L3.6 16.6H10.4M11.4 3.4H16.4L11.4 8.8H16.6', linea: true };
    case 'sordo': // una oreja tachada
      return { d: 'M6.6 8.4C6.6 5.4 8.4 3.6 10.8 3.6C13.2 3.6 14.8 5.4 14.8 7.8C14.8 10.8 11.8 11.2 11.6 13.8C11.4 15.8 10.2 16.6 9 16.4M9.4 8.4C9.4 7 10 6.4 10.8 6.4M3.8 4L16.4 16.4', linea: true };
    case 'silencio': // un bocadillo tachado
      return { d: 'M4 5H16V12.4H10.6L7.4 15.8V12.4H4zM4.2 16.8L16 3', linea: true };
    case 'aturdido': // un golpe
      return { d: 'M10 2.4L11.8 6.6L16 4.6L14.4 8.8L18 10.6L14 12L15.4 16.2L11.4 14L9.4 17.8L8 13.8L3.6 15.4L5.6 11.4L2 9.4L6 8L4.8 4L8.6 6.4z' };
    case 'concentrado': // sentado en loto
      return { d: `${punto(10, 5, 2.4)}M10 8.2C7.6 8.2 6.8 9.8 6.4 12.2L3.4 14.4C2.6 15.8 3.6 16.8 5 16.8H15C16.4 16.8 17.4 15.8 16.6 14.4L13.6 12.2C13.2 9.8 12.4 8.2 10 8.2z` };
    case 'postura': // un escudo
      return { d: 'M10 2.6L16.4 4.8V9.6C16.4 13.4 13.8 16.2 10 17.6C6.2 16.2 3.6 13.4 3.6 9.6V4.8zM10 5.2V15C12.4 13.8 14 12 14 9.4V6.5z' };
    case 'vision': // un ojo tachado
      return { d: 'M3 10C5.6 6 14.4 6 17 10C14.4 14 5.6 14 3 10M4.6 15.6L15.4 4.4', linea: true };
    case 'restriccion': // un tope por arriba
      return { d: 'M4 4.6H16M10 16.4V8M6 11.6L10 7.8L14 11.6', linea: true };
    case 'bloqueo': // un candado
      return { d: `${caja(4.6, 9, 10.8, 7.4)}M6.4 9V7.2a3.6 3.6 0 0 1 7.2 0V9H11.8V7.2a1.8 1.8 0 0 0 -3.6 0V9z` };
    case 'desarmado': // un kunai tachado
      return { d: 'M14.8 5.2L9 7.4L12.6 11zM10.4 9.6L6 14M3.8 5L15 16.2', linea: true };
    case 'aceite': // una gota con brillo
      return { d: gota(10, 10, 6.4), dentro: { d: punto(8.4, 12.2, 1.5), color: '#5A4310' } };
    case 'derribado': // una figura tumbada en el suelo
      return { d: 'M3.6 14.6H16.4M8.4 11.2H15.8M5.6 9.4A1.5 1.5 0 1 0 5.61 9.4', linea: true };
    case 'lento': // dos flechas hacia atrás
      return { d: 'M9.4 5L4.6 10L9.4 15M15.6 5L10.8 10L15.6 15', linea: true };
    case 'girando': // una espiral
      return { d: 'M10 10C10.6 8.6 12.8 9.2 12.6 11.2C12.3 13.8 8.6 14.4 7 12C5 9 7.4 5 11 5C15 5 17.4 8.6 16.4 12.4', linea: true };
    case 'vulnerable': // un escudo partido
      return { d: 'M10 4L15.4 6V10C15.4 13 13 15.2 10 16.4C7 15.2 4.6 13 4.6 10V6zM10 4L8.4 8.6L11.6 10.8L10 16.4', linea: true };
    case 'debil': // dos flechas hacia abajo
      return { d: 'M5 4.8L10 9.4L15 4.8M5 10.8L10 15.4L15 10.8', linea: true };
  }
}

// ---- Todo junto ----

function Dibujo({ e, g }: Trozo) {
  if (e.aspecto) return <Jutsu e={e} g={g} />;
  // Una zona de arena del lugar: como la que dejan los jutsus.
  if (e.tipo === 'arena') return <Jutsu e={{ ...e, aspecto: 'arena' }} g={g} />;
  if (e.tipo === 'lava') return <Lava e={e} g={g} />;
  if (e.tipo === 'hielo') return <SueloDeHielo e={e} g={g} />;
  if (e.tipo === 'agua') return <Agua e={e} g={g} />;
  if (e.tipo === 'cueva' || e.tipo === 'sombra' || e.tipo === 'suelo') {
    const { x, y, w, h, cx, cy, r } = medidas(e);
    const s = estiloTerreno(e);
    return esRect(e) ? (
      <Rect x={x} y={y} width={w} height={h} rx={r * 0.1} fill={s.relleno} fillOpacity={s.opacidad} />
    ) : (
      <Path d={mancha(cx, cy, r, 16, 0.04, azar(cx, cy))} fill={s.relleno} fillOpacity={s.opacidad} {...(e.tipo === 'cueva' ? { stroke: s.borde, strokeWidth: g * 6 } : {})} />
    );
  }
  const que = queEs(e.nombre, esRect(e));
  switch (que) {
    case 'arbol':
    case 'cerezo':
    case 'pino':
    case 'palmera':
      return <Arbol e={e} g={g} que={que} />;
    case 'casa':
      return <Casa e={e} g={g} />;
    case 'muralla':
      return <Muralla e={e} g={g} />;
    case 'madera':
    case 'valla':
      return <Madera e={e} g={g} />;
    case 'barco':
      return <Madera e={e} g={g} barco />;
    case 'duna':
      return <Roca e={e} g={g} color={DIBUJO.duna} />;
    case 'roca':
      return <Roca e={e} g={g} color={/volcanic|roja|basalto/.test(sinTildes(e.nombre)) ? DIBUJO.volcanica : DIBUJO.roca} />;
    default:
      return <Trasto e={e} g={g} que={que} />;
  }
}

/** Los elementos de esos tipos, en ese orden. `g`: grosor de línea, en metros. */
export const Terreno = memo(function Terreno({ elementos, tipos, g }: { elementos: Elemento[]; tipos: readonly Elemento['tipo'][]; g: number }) {
  return (
    <G>
      {tipos.flatMap((tipo) => {
        const suyos = grietasSeguidas(elementos.filter((e) => e.tipo === tipo));
        return [
          ...suyos.filter(esLava).map((e, i) => <OrillaDeLava key={`orilla${tipo}${i}`} e={e} g={g} />),
          ...suyos.filter((e) => e.aspecto === 'grieta').map((e, i) => <Hueco key={`labio${tipo}${i}`} e={e} g={g} labio />),
          ...suyos.map((e, i) => <Dibujo key={`${tipo}${i}`} e={e} g={g} />),
        ];
      })}
    </G>
  );
});

/** Letra con reborde claro, para que se lea encima de cualquier dibujo. */
export function Letrero({ x, y, tamano, color, centrado, children }: { x: number; y: number; tamano: number; color: string; centrado?: boolean; children: string }) {
  const comun = { x, y, fontSize: tamano, fontWeight: 'bold' as const, textAnchor: centrado ? ('middle' as const) : ('start' as const) };
  return (
    <G>
      <SvgText {...comun} fill={DIBUJO.brillo} stroke={DIBUJO.brillo} strokeWidth={tamano * 0.28} strokeLinejoin="round">
        {children}
      </SvgText>
      <SvgText {...comun} fill={color}>
        {children}
      </SvgText>
    </G>
  );
}
