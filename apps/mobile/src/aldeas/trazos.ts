/**
 * Trazos con los que se montan los paisajes (escenas.tsx): sierras, dunas, bosques, nubes, tejados…
 * Son textos `d` de SVG. Los paisajes miden 400×800 en el móvil y siguen por los lados, de X0 a X1,
 * para llenar también una pantalla ancha. Lo «al azar» sale siempre igual (generador con semilla).
 */
export const X0 = -420;
export const X1 = 820;
const SUELO = 820;

/** Generador con semilla: el mismo dibujo en cada arranque. */
export function azarDe(semilla: number) {
  let s = semilla;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
}

const n = (v: number) => v.toFixed(1);

/** Sierra de picos: `alto` es cuánto suben sobre `y`; `paso`, lo que separa los picos. */
export function sierra(semilla: number, y: number, alto: number, paso: number) {
  const azar = azarDe(semilla);
  let d = `M${X0} ${SUELO} L${X0} ${y}`;
  for (let x = X0; x < X1; x += paso) {
    const pico = x + paso * (0.35 + azar() * 0.3);
    const arriba = y - alto * (0.45 + azar() * 0.55);
    const hombro = arriba + (y - arriba) * (0.35 + azar() * 0.2);
    d += ` L${n(pico - paso * 0.16)} ${n(hombro)} L${n(pico)} ${n(arriba)} L${n(pico + paso * 0.2)} ${n(hombro + 6)} L${n(x + paso)} ${n(y - azar() * alto * 0.2)}`;
  }
  return `${d} L${X1} ${SUELO} Z`;
}

/** Lomas suaves. */
export function lomas(semilla: number, y: number, alto: number, paso: number) {
  const azar = azarDe(semilla);
  let d = `M${X0} ${SUELO} L${X0} ${y}`;
  for (let x = X0; x < X1; x += paso) {
    const a = y - alto * (0.4 + azar() * 0.6);
    d += ` C${n(x + paso * 0.3)} ${n(a)} ${n(x + paso * 0.65)} ${n(a)} ${n(x + paso)} ${n(y - azar() * alto * 0.25)}`;
  }
  return `${d} L${X1} ${SUELO} Z`;
}

/** Copas de árboles: una hilera de bultos redondos. */
export function bosque(semilla: number, y: number, radio: number) {
  const azar = azarDe(semilla);
  let d = `M${X0} ${SUELO} L${X0} ${y}`;
  for (let x = X0; x < X1; ) {
    const r = radio * (0.6 + azar() * 0.6);
    const fin = x + r * 1.5;
    const dy = (azar() - 0.5) * radio * 0.5;
    d += ` A${n(r)} ${n(r)} 0 0 1 ${n(fin)} ${n(y + dy)}`;
    x = fin;
  }
  return `${d} L${X1} ${SUELO} Z`;
}

/** Peñón alto y estrecho de cumbre redonda, como los que salen del mar en la niebla. */
export function penon(x: number, y: number, ancho: number, base = SUELO) {
  const m = ancho / 2;
  const h = base - y;
  return (
    `M${n(x - m * 1.25)} ${base} C${n(x - m)} ${n(y + h * 0.6)} ${n(x - m * 1.15)} ${n(y + h * 0.35)} ${n(x - m * 0.85)} ${n(y + h * 0.16)}` +
    ` C${n(x - m * 0.7)} ${n(y - 4)} ${n(x - m * 0.1)} ${n(y - 10)} ${n(x + m * 0.25)} ${n(y + 2)}` +
    ` C${n(x + m * 0.8)} ${n(y + h * 0.06)} ${n(x + m * 0.75)} ${n(y + h * 0.25)} ${n(x + m)} ${n(y + h * 0.4)}` +
    ` C${n(x + m * 0.95)} ${n(y + h * 0.65)} ${n(x + m * 1.2)} ${n(y + h * 0.8)} ${n(x + m * 1.35)} ${base} Z`
  );
}

/** Aguja de roca de cumbre plana e inclinada, y su cara iluminada. */
export function aguja(x: number, y: number, ancho: number, base = SUELO) {
  const m = ancho / 2;
  const h = base - y;
  return {
    entera: `M${n(x - m * 1.3)} ${base} L${n(x - m)} ${n(y + h * 0.45)} L${n(x - m * 0.8)} ${n(y + h * 0.12)} L${n(x - m * 0.35)} ${n(y)} L${n(x + m * 0.5)} ${n(y + 8)} L${n(x + m * 0.85)} ${n(y + h * 0.2)} L${n(x + m)} ${n(y + h * 0.5)} L${n(x + m * 1.35)} ${base} Z`,
    luz: `M${n(x - m * 1.3)} ${base} L${n(x - m)} ${n(y + h * 0.45)} L${n(x - m * 0.8)} ${n(y + h * 0.12)} L${n(x - m * 0.35)} ${n(y)} L${n(x - m * 0.05)} ${n(y + h * 0.18)} L${n(x - m * 0.3)} ${n(y + h * 0.48)} L${n(x - m * 0.1)} ${base} Z`,
  };
}

/** Banco de bruma de los grabados: tiras redondeadas, unas sobre otras. */
export function bruma(x: number, y: number, ancho: number, grueso = 14) {
  const tira = (a: number, b: number, l: number) => {
    const r = grueso / 2;
    return `M${n(a + r)} ${n(b)} L${n(a + l - r)} ${n(b)} A${r} ${r} 0 0 1 ${n(a + l - r)} ${n(b + grueso)} L${n(a + r)} ${n(b + grueso)} A${r} ${r} 0 0 1 ${n(a + r)} ${n(b)} Z`;
  };
  return [
    tira(x + ancho * 0.22, y, ancho * 0.5),
    tira(x, y + grueso * 0.95, ancho * 0.86),
    tira(x + ancho * 0.34, y + grueso * 1.9, ancho * 0.66),
  ].join(' ');
}

/** Nube de volutas: el cuerpo, y las espirales que se le dibujan encima. */
export const NUBE = {
  cuerpo: 'M-74 22 C-96 22 -98 -4 -76 -6 C-78 -28 -48 -34 -38 -18 C-32 -46 10 -48 16 -20 C28 -36 58 -28 54 -6 C78 -8 84 22 60 22 Z',
  panza: 'M-76 22 C-88 21 -92 12 -88 6 C-80 16 -56 12 -44 14 C-20 20 10 12 28 15 C46 18 66 14 73 5 C74 16 68 22 60 22 Z',
  volutas:
    'M-60 14 C-76 14 -78 0 -66 -1 C-57 -1 -56 9 -63 9 M-18 12 C-38 12 -40 -12 -20 -14 C-4 -14 -3 4 -15 4 C-22 4 -22 -4 -17 -5 M34 14 C18 14 16 -6 32 -8 C45 -8 46 7 36 7 C31 7 31 1 34 0',
};

/** Escamas de ola (seigaiha): el relleno y las líneas de `filas` hileras desde `y`. */
export function olas(y: number, filas: number, r = 26) {
  const lineas: string[] = [];
  for (let f = 0; f < filas; f++) {
    for (let x = X0 + (f % 2) * r; x < X1; x += r * 2) {
      const b = y + f * r * 0.62;
      for (const k of [1, 0.68, 0.36]) lineas.push(`M${n(x - r * k)} ${n(b)} A${n(r * k)} ${n(r * k)} 0 0 1 ${n(x + r * k)} ${n(b)}`);
    }
  }
  let relleno = `M${X0 - r} ${SUELO} L${X0 - r} ${y}`;
  for (let x = X0; x < X1; x += r * 2) relleno += ` A${r} ${r} 0 0 1 ${n(x + r)} ${y}`;
  return { lineas: lineas.join(' '), relleno: `${relleno} L${X1 + r} ${SUELO} Z` };
}

/** Tejado de aleros curvos, centrado en x, con el alero en `y`. */
export function tejado(x: number, y: number, ancho: number, alto: number) {
  const m = ancho / 2;
  return `M${n(x - m)} ${n(y)} C${n(x - m * 0.7)} ${n(y - alto * 0.12)} ${n(x - m * 0.45)} ${n(y - alto * 0.5)} ${n(x - m * 0.34)} ${n(y - alto)} L${n(x + m * 0.34)} ${n(y - alto)} C${n(x + m * 0.45)} ${n(y - alto * 0.5)} ${n(x + m * 0.7)} ${n(y - alto * 0.12)} ${n(x + m)} ${n(y)} Z`;
}

/** Pagoda de `pisos` tejados con la base en (x, y): tejados, y muros entre ellos. */
export function pagoda(x: number, y: number, ancho: number, pisos: number) {
  const alto = ancho * 0.36;
  const tejados: string[] = [];
  const muros: string[] = [];
  let b = y;
  for (let i = 0; i < pisos; i++) {
    const w = ancho * (1 - i * 0.15);
    muros.push(`M${n(x - w * 0.31)} ${n(b)} V${n(b - alto)} H${n(x + w * 0.31)} V${n(b)} Z`);
    tejados.push(tejado(x, b - alto * 0.62, w, alto * 0.55));
    b -= alto;
  }
  tejados.push(`M${n(x - 1.2)} ${n(b)} L${n(x)} ${n(b - ancho * 0.42)} L${n(x + 1.2)} ${n(b)} Z`);
  return { tejados: tejados.join(' '), muros: muros.join(' ') };
}

/** Torii con los pies en `y`. */
export function torii(x: number, y: number, e = 1) {
  const p = (a: number, b: number) => `${n(x + a * e)} ${n(y + b * e)}`;
  return `M${p(-30, -62)} Q${p(0, -54)} ${p(30, -62)} L${p(28, -53)} Q${p(0, -47)} ${p(-28, -53)} Z M${p(-22, -41)} L${p(22, -41)} L${p(22, -36)} L${p(-22, -36)} Z M${p(-17, -51)} L${p(-12, -51)} L${p(-13, 0)} L${p(-20, 0)} Z M${p(12, -51)} L${p(17, -51)} L${p(20, 0)} L${p(13, 0)} Z M${p(-2, -50)} L${p(2, -50)} L${p(2, -40)} L${p(-2, -40)} Z`;
}

/** Pino de copas planas, con el pie en (x, y). `e` negativo lo voltea. */
export function pino(x: number, y: number, e = 1) {
  const s = Math.abs(e);
  const copa = (cx: number, cy: number, l: number) =>
    `M${n(x + (cx - l) * e)} ${n(y + cy * s)} Q${n(x + (cx - l * 0.6) * e)} ${n(y + (cy - 13) * s)} ${n(x + cx * e)} ${n(y + (cy - 11) * s)} Q${n(x + (cx + l * 0.7) * e)} ${n(y + (cy - 13) * s)} ${n(x + (cx + l) * e)} ${n(y + cy * s)} Q${n(x + cx * e)} ${n(y + (cy + 4) * s)} ${n(x + (cx - l) * e)} ${n(y + cy * s)} Z`;
  return {
    tronco: `M${n(x)} ${n(y)} Q${n(x + 9 * e)} ${n(y - 18 * s)} ${n(x + 3 * e)} ${n(y - 32 * s)} Q${n(x - 2 * e)} ${n(y - 44 * s)} ${n(x + 8 * e)} ${n(y - 58 * s)} M${n(x + 4 * e)} ${n(y - 30 * s)} L${n(x + 22 * e)} ${n(y - 38 * s)}`,
    copas: [copa(8, -56, 17), copa(-7, -42, 17), copa(24, -36, 15)].join(' '),
  };
}

/** Pájaros lejanos: pares de alas. */
export function pajaros(lista: [number, number, number][]) {
  return lista
    .map(([x, y, e]) => `M${n(x - 9 * e)} ${n(y - 3 * e)} Q${n(x - 4 * e)} ${n(y - 6 * e)} ${n(x)} ${n(y)} Q${n(x + 4 * e)} ${n(y - 6 * e)} ${n(x + 9 * e)} ${n(y - 3 * e)}`)
    .join(' ');
}
