/**
 * Combate: materiales de Dōka (DOKA101B; Ivan, 22-12-2026: «perfecto»). El NPC elige el material como
 * variante; los que mejoran con el árbol llevan detrás el nivel desde el que valen («Kami 3»).
 * Mientras lo mantiene, el motor aplica sus estadísticas y multiplica el daño que recibe.
 *
 * Decisiones de Claude: la Resistencia del material resta a cada golpe que recibe (la negativa de
 * Kami, suma), y donde el texto dice «más daño» sin número son [MCCKx1], y [MCCKx2] en Tetsu 5. Lo que
 * no tiene número (rebotar, sumergirse) lo narra Claude.
 * Ivan (22-12-2026, «lo que se pueda se pone»): Dōka Ninpō resta 15 al daño del clima; Dai Kaiten con
 * Moku suma Velocidad sobre el agua y con Kongou vale ×1,5 al chocar contra armas; Kouseitani Soeki con
 * Kongou desarma (como el Desarme, 1 turno: se saca otra arma); Koujin con Kami da +15 de Velocidad
 * hasta el final del turno; Kaimetsu con Moku se lleva el agua que alcanza.
 */
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { secarCampo } from "./clima.js";
import { extremidadDe } from "./manos.js";
import { distanciaPlana, enAgua } from "./posiciones.js";
import { moverAumento, normal, valorDe } from "./preparar.js";
import { formulaDe } from "./tecnicas.js";
import { elementoLanzada, modoArmaDe } from "./resistencias.js";

export const DOKA = "DOKA101B";

const recibe = (n: number, que: string) => `${n} de Porcentaje de Daño ${que} recibido`;
const forma = (nombre: string, coste: number, ...efectos: string[]) => ({ nombre, coste, efecto: `${efectos.join(" - ")} (${nombre})` });
const kami = (velocidad: number) => [`${velocidad} de Velocidad`, "10 de Daño recibido más", recibe(150, "Katon")];
const sekkai = (n: number) => [`${n} de Fuerza`, `${n} de Daño recibido menos`, "10 de Velocidad de menos", recibe(75, "Katon"), recibe(150, "Raiton")];
const tetsu = (n: number, mas: string) => [`${n} de Fuerza`, `${n} de Daño recibido menos`, "10 de Velocidad de menos", `[${mas}] de Daño a golpes blancos y taijutsus`, "[MCCKx1] de Sangrado en ataques cuerpo a cuerpo"];
const FORMAS = [
  forma("Kami", 15, ...kami(5)),
  forma("Kami 3", 25, ...kami(10)),
  forma("Kami 4", 55, ...kami(15)),
  forma("Moku", 15, recibe(75, "Suiton"), recibe(75, "Doton")),
  forma("Moku 3", 25, "10 de Daño recibido menos", recibe(75, "Suiton"), recibe(75, "Doton")),
  forma("Moku 4", 55, "10 de Daño recibido menos", recibe(50, "Suiton"), recibe(50, "Doton")),
  forma("Sekkai", 15, ...sekkai(10)),
  forma("Sekkai 3", 25, ...sekkai(15)),
  forma("Sekkai 4", 55, ...sekkai(15)),
  forma("Gomu", 15, "5 de Metros de alcance cuerpo a cuerpo", recibe(75, "Taijutsu"), recibe(75, "Armas")),
  forma("Gomu 5", 65, "10 de Metros de alcance cuerpo a cuerpo", recibe(50, "Taijutsu"), recibe(50, "Armas")),
  forma("Tetsu", 25, ...tetsu(15, "MCCKx1")),
  forma("Tetsu 5", 65, ...tetsu(20, "MCCKx2")),
  forma("Kongou", 65, "30 de Daño recibido menos", "10 de Velocidad de menos", recibe(75, "Básicos"), recibe(50, "Armas")),
];
export const EFECTO_DOKA = FORMAS.map((f) => f.efecto).join(" - ");
export const COSTE_DOKA = FORMAS.map((f) => `${f.coste} de Chakra por turno (${f.nombre})`).join(" · ");

/** El material que mantiene: su nombre y el nivel de esa forma. */
export function materialDe(p: Participante): { nombre: string; nivel: number } | null {
  const m = p.mantenidas.find((x) => x.id === DOKA);
  const v = /^(\w+?)(?: (\d))?$/.exec(m?.forma ?? "");
  return v ? { nombre: v[1]![0]!.toUpperCase() + v[1]!.slice(1).toLowerCase(), nivel: Number(v[2] ?? 0) } : null;
}

const BASICOS = ["katon", "suiton", "doton", "fuuton", "raiton"];
const PORCENTAJE = /^de porcentaje de dano (\w+) recibido$/;
/** El daño que le llega, según el material, antes de restar nada. */
export function dañoSegunMaterial(p: Participante, t: TecnicaLanzada | undefined, daño: number): number {
  if (!t || daño <= 0) return daño;
  const elemento = elementoLanzada(t);
  const toca: Record<string, boolean> = { taijutsu: /taijutsu/.test(normal(t.naturaleza)) && !modoArmaDe(t), armas: !!modoArmaDe(t), basicos: BASICOS.includes(elemento) };
  let por = 100;
  for (const e of p.mantenidas.flatMap((m) => m.efectos ?? [])) {
    const de = e.valor === null ? null : PORCENTAJE.exec(normal(e.tipo).trim())?.[1];
    if (de && (toca[de] || de === elemento)) por = (por * e.valor!) / 100;
  }
  const mas = p.mantenidas.reduce((s, m) => s + valorDe(m.efectos ?? [], /^de dano recibido mas$/), 0);
  return Math.floor((daño * por) / 100) + mas;
}

/** Metros a los que llegan sus golpes (Gomu), o 0. */
export const alcanceDeGoma = (p: Participante) => Math.max(0, ...p.mantenidas.filter((m) => m.id !== "AKIM001R").map((m) => valorDe(m.efectos ?? [], /^de metros de alcance cuerpo a cuerpo$/)));

/** Una Lesión «grave» es la de Intensidad crítica: 23 o más (normas 14). */
const LESION_GRAVE = 23;
/** Lo que cada material suma a las técnicas del clan («las técnicas ofensivas siguen el material activo»). */
const POR_MATERIAL: Record<string, Record<string, [string | number, string][]>> = {
  DOKA001R: { Kami: [[5, "de Velocidad"]], Sekkai: [["MCCKx1", "de Daño a defensas"]], Gomu: [[10, "de Rango"]], Kongou: [["MCCKx1", "de Daño"]] },
  DOKA101E: { Kami: [[5, "de Velocidad"]], Sekkai: [["MCCKx1", "de Daño"]], Tetsu: [["MCCKx1", "de Daño a defensas"]] },
  DOKA102E: { Kami: [["MCCKx1", "de Sangrado"]], Kongou: [[0, "Desarme"]] },
  // Gomu «deja brazos incapaces»: los dos, 2 turnos, como Hebikimo (Ivan, 25-12-2026).
  DOKA201E: { Kami: [[15, "de Velocidad"]], Moku: [[10, "de Inmovilización"]], Sekkai: [["MCCKx1", "de Daño"]], Gomu: [[2, "de Brazo incapacitado"]], Tetsu: [["MCCKx1", "de Sangrado"]] },
  DOKA003R: { Kami: [[10, "de Velocidad"]], Sekkai: [["MCCKx1", "de Daño"]], Gomu: [[15, "de Radio"]], Tetsu: [["MCCKx1", "de Daño a defensas"]], Kongou: [[0, "Inmovilización de 3 segundos"]] },
};
/**
 * Kakusei Seikaku (DOKA301E): «Despertar» convierte 50 m de terreno y se mantiene; después, cada orden
 * (Atacar, Muro o Atrapar) cuesta 15 de Chakra y 1 acción, sin cooldown, y sigue el material activo.
 * Decisiones de Claude: el «+20» de Kami es Velocidad, como en las demás técnicas del clan, y con Gomu
 * se atrapa igual, porque el texto no dice cuánta Parálisis causa.
 */
export const TERRENO = "DOKA301E";
export const EFECTO_TERRENO = "50 de Metros de terreno (Despertar) - [CCKx2] de Daño (Atacar) - [CCKx1,5] de Resistencia (Muro) - [CCKx1,5] de Resistencia (Cúpula) - 20 de Inmovilización (Atrapar)";
export const COSTE_TERRENO = "110 de Chakra (Despertar) · 60 de Chakra por turno (Despertar) · 15 de Chakra (Atacar) · 15 de Chakra (Muro) · 15 de Chakra (Cúpula) · 15 de Chakra (Atrapar)";
const ORDENES: Record<string, Record<string, [string | number, string][]>> = {
  atacar: { Kami: [[20, "de Velocidad"]], Sekkai: [["MCCKx1", "de Daño"]], Tetsu: [[LESION_GRAVE, "de Lesión"]] },
  muro: { Sekkai: [["MCCKx1", "de Resistencia"]], Tetsu: [["CCKx1,5", "de Daño (Contraataque)"]], Kongou: [["MCCKx3", "de Resistencia"]] },
  cupula: { Sekkai: [["MCCKx1", "de Resistencia"]], Tetsu: [["CCKx1,5", "de Daño (Contraataque)"]], Kongou: [["MCCKx3", "de Resistencia"]] },
  atrapar: { Kami: [[20, "de Velocidad"]], Kongou: [["MCCKx2", "de Daño por Turno"]] },
};
export const esOrdenDelTerreno = (t: Pick<TecnicaLanzada, "id" | "variante">) => t.id === TERRENO && normal(t.variante ?? "") in ORDENES;
export function motivoTerreno(p: Participante, id: string, variante?: string): string | null {
  if (id !== TERRENO) return null;
  const activo = p.mantenidas.some((m) => m.id === TERRENO);
  if (esOrdenDelTerreno({ id, variante })) return activo ? null : `${p.nombre} no tiene el terreno convertido: antes, Kakusei Seikaku con la variante «Despertar».`;
  if (activo) return `${p.nombre} ya tiene el terreno convertido: usa «Atacar», «Muro», «Cúpula» o «Atrapar».`;
  return materialDe(p) ? null : `${p.nombre} necesita un material activo (Dōka Ninpō, ${DOKA}).`;
}
/** Moku: mantener el terreno cuesta 20 de Chakra menos por turno. */
export const turnoDelTerreno = (p: Participante, t: TecnicaLanzada, porTurno: number) => (t.id === TERRENO && materialDe(p)?.nombre === "Moku" ? Math.max(0, porTurno - 20) : porTurno);

const VENTAJA: Record<string, Record<string, string[]>> = {
  DOKA001R: { Moku: ["suiton", "doton"] },
  DOKA102E: { Moku: ["suiton"], Sekkai: ["katon"] },
};

export function aplicarMaterial(p: Participante, t: TecnicaLanzada, c?: Combate): string[] {
  if (!t.id.startsWith("DOKA") || t.id === DOKA) return [];
  const m = materialDe(p);
  if (!m) return [];
  const notas: string[] = [];
  const extra = [...(POR_MATERIAL[t.id]?.[m.nombre] ?? []), ...(t.id === TERRENO ? ORDENES[normal(t.variante ?? "")]?.[m.nombre] ?? [] : [])];
  if (t.id === "DOKA101E" && m.nombre === "Moku" && c && enAgua(c, p.pos)) extra.push([10, "de Velocidad"]);
  // Tetsu «entumece una extremidad»: la que elija, 2 turnos (Ivan, 25-12-2026).
  if (t.id === "DOKA102E" && m.nombre === "Tetsu") extra.push([1, `de ${extremidadDe(t.variante)}`]);
  for (const [x, tipo] of extra) {
    const valor = typeof x === "number" ? x : formulaDe(p, x);
    if (x === 0) t.efectos.push({ valor: null, tipo });
    else if (valor > 0) t.efectos.push({ valor, tipo });
    else continue;
    notas.push(`${m.nombre}: ${x === 0 ? tipo : `+${valor} ${tipo}`}`);
  }
  if (t.id === "DOKA101E" && m.nombre === "Kongou") {
    t.choqueArmas = 1.5;
    notas.push("Kongou: ×1,5 al chocar contra jutsus con armas");
  }
  if (t.id === "DOKA003R" && m.nombre === "Moku" && c) {
    const radio = valorDe(t.efectos, /^de radio$/);
    const seca = secarCampo(c, (e) => !!p.pos && distanciaPlana(p.pos, e) <= radio);
    if (seca) notas.push(`Moku: ${seca}`);
  }
  const ventaja = [...(VENTAJA[t.id]?.[m.nombre] ?? []), ...(m.nombre === "Sekkai" && m.nivel >= 4 ? ["katon"] : [])];
  if (ventaja.length) {
    t.ventajaContra = [...new Set(ventaja)];
    notas.push(`${m.nombre}: ventaja elemental en un choque contra ${t.ventajaContra.join(" y ")}`);
  }
  return notas;
}

/** Dai Kaiten con Kongou: lo que multiplica su daño al chocar contra un jutsu con armas. */
export const contraArmas = (t: TecnicaLanzada, rival: TecnicaLanzada) => (t.choqueArmas && modoArmaDe(rival) ? t.choqueArmas : 1);

/** Dōka Ninpō: «−15 a todo el daño ambiental» (el del clima). */
export const dañoAmbiental = (p: Participante, daño: number) =>
  p.deEscena?.some((x) => x.id === DOKA) || p.mantenidas.some((m) => m.id === DOKA) ? Math.max(0, daño - 15) : daño;

/** Koujin con Kami: +15 de Velocidad para evadirse, hasta el final del turno. */
export function evadirComoPapel(p: Participante, t: TecnicaLanzada): string[] {
  if (t.id !== "DOKA103E" || normal(t.variante ?? "") !== "kami" || p.efectos.some((e) => e.origen === t.id && e.aumento)) return [];
  const aumento = { velocidad: 15 };
  moverAumento(p, aumento, 1);
  p.efectos.push({ nombre: "Mejora", valor: 15, nivel: null, turnos: 1, origen: t.id, tecnica: t.nombre, aumento });
  return [`${t.nombre}: +15 de Velocidad hasta el final del turno`];
}
