/**
 * Mejoras de cuerpo por rango shinobi.
 * Referencia: normas-juego-shinobi.md, sección 8.3.
 */
import type { Cuerpo } from "./atributos.js";
import type { RangoShinobi } from "./bingo.js";

export type EstadisticaCuerpo = keyof Cuerpo;

const CERO: Cuerpo = { salud: 0, velocidad: 0, tenketsu: 0, sigilo: 0 };

function todas(n: number): Cuerpo {
  return { salud: n, velocidad: n, tenketsu: n, sigilo: n };
}

/**
 * Mejora de cuerpo que da un rango (normas 8.3).
 * Tokubetsu Jōnin: +1 en dos mejoras de cuerpo a elección; hay que indicarlas.
 * (Su especialidad extra no es de cuerpo y se lleva aparte.)
 */
export function mejoraDeRango(
  rango: RangoShinobi,
  eleccionTokubetsu?: [EstadisticaCuerpo, EstadisticaCuerpo],
): Cuerpo {
  switch (rango) {
    case "Academia":
    case "Genin":
      return { ...CERO };
    case "Chunin":
      return { ...CERO, salud: 1, tenketsu: 1 };
    case "Tokubetsu Jonin": {
      if (!eleccionTokubetsu) {
        throw new Error("Tokubetsu Jōnin necesita elegir dos mejoras de cuerpo (normas 8.3)");
      }
      const [a, b] = eleccionTokubetsu;
      if (a === b) {
        throw new Error("Las dos mejoras de Tokubetsu Jōnin deben ser distintas (normas 8.3)");
      }
      const m = { ...CERO };
      m[a] += 1;
      m[b] += 1;
      return m;
    }
    case "Jonin":
      return { ...CERO, velocidad: 1, sigilo: 1 };
    case "ANBU":
      return todas(1);
    case "Sannin":
      return todas(2);
    case "Kage":
      return todas(3);
  }
}

/**
 * Normas 8.3: las mejoras de cuerpo se acumulan; cada personaje suma las de
 * todos los rangos por los que ha pasado.
 */
export function mejorasAcumuladas(
  rangosRecorridos: readonly RangoShinobi[],
  eleccionTokubetsu?: [EstadisticaCuerpo, EstadisticaCuerpo],
): Cuerpo {
  const total = { ...CERO };
  for (const r of new Set(rangosRecorridos)) {
    const m = mejoraDeRango(r, r === "Tokubetsu Jonin" ? eleccionTokubetsu : undefined);
    total.salud += m.salud;
    total.velocidad += m.velocidad;
    total.tenketsu += m.tenketsu;
    total.sigilo += m.sigilo;
  }
  return total;
}
