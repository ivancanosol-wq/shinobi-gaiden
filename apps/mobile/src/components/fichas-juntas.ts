type Sitio = { x: number; y: number };

/** Hueco entre dos fichas pegadas, en partes de su ancho. */
const HUECO = 1.12;
/** Lo que ensancha a la ficha el aro de su rango. */
const ARO = 1.1;

/**
 * Las fichas que se taparían, una al lado de otra (Ivan, 29-12-2026: «a corta distancia se apelotonan los personajes»).
 * Solo cambia el dibujo: `real` es donde está de verdad, si se ha apartado. La tuya no se mueve, que de ahí salen tu
 * alcance y tu ruta. `persona`: lo que ocupa una ficha, en metros; con más zoom ocupa menos y vuelve cada una a su sitio.
 */
export function separarFichas<T extends Sitio & { bando: string; crece?: number; rango?: string }>(posiciones: T[], persona: number): (T & { real?: Sitio })[] {
  const f = posiciones.map((p) => ({ x: p.x, y: p.y, quieta: p.bando === 'pj', ancho: (persona + (p.crece ?? 0)) * (p.rango ? ARO : 1) }));
  for (let vuelta = 0, toca = true; toca && vuelta < 60; vuelta++) {
    toca = false;
    for (let i = 0; i < f.length; i++) {
      for (let j = i + 1; j < f.length; j++) {
        const [a, b] = [f[i]!, f[j]!];
        let [dx, dy] = [b.x - a.x, b.y - a.y];
        const minimo = ((a.ancho + b.ancho) / 2) * HUECO;
        const d = Math.hypot(dx, dy);
        if (d >= minimo - persona * 0.01) continue;
        toca = true;
        // En el mismo punto, cada una hacia un lado, siempre el mismo.
        if (d < persona * 0.01) [dx, dy] = [Math.cos(j * 2.4), Math.sin(j * 2.4)];
        const largo = Math.hypot(dx, dy);
        const falta = (minimo - d) / largo;
        const parte = a.quieta ? 0 : b.quieta ? 1 : 0.5;
        a.x -= dx * falta * parte;
        a.y -= dy * falta * parte;
        b.x += dx * falta * (1 - parte);
        b.y += dy * falta * (1 - parte);
      }
    }
  }
  return posiciones.map((p, i) => (Math.hypot(f[i]!.x - p.x, f[i]!.y - p.y) < persona * 0.03 ? p : { ...p, x: f[i]!.x, y: f[i]!.y, real: { x: p.x, y: p.y } }));
}
