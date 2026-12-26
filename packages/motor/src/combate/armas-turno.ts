/**
 * Combate: lo que se puede hacer cada turno con las armas (Bukijutsu, tecnicas-academia.md; Ivan, 25-12-2026).
 *
 * - Desarme: dura hasta que se gasta 1 acción en volver a empuñar (Ivan). Se cobra sola con el
 *   siguiente ataque con un arma empuñada, que entonces cuesta 2.
 * - Ataque Empuñado: «cada arma ataca una sola vez por turno» y «con el límite de sus manos libres».
 *   Chocar como reacción no cuenta (decisión de Claude).
 * - Un NPC lleva de cada arma y herramienta un paquete del catálogo, y más si le caben en los 5 puntos
 *   por categoría de las normas 15.1 (decisión de Claude).
 * - Choque en el aire (Ataque Arrojadizo): cuenta el Valor de Tamaño, no el daño.
 * - Kage Shuriken: el segundo lanzamiento, oculto en la sombra del primero.
 * - Kōshoku No Sōjutsu: un arma grande que da deja clavado al objetivo.
 */
import { ID_ATAQUE_ARROJADIZO, KAGE_SHURIKEN, type ModoArma, type ObjetoEnUso } from "../armas.js";
import { CAPACIDAD_POR_CATEGORIA } from "../ryos.js";
import { modificador } from "../atributos.js";
import { accionesLibres, gastarAccion } from "./acciones.js";
import { apresar } from "./agarres.js";
import { aplicarEfecto, estaInconsciente, type ResultadoAtaque } from "./ataque.js";
import type { Combate, Participante, Pendiente, TecnicaLanzada } from "./base.js";
import { noLoVeVenir } from "./comparativas.js";
import { brazosPerdidos } from "./cuerpo-ajeno.js";
import { atributosEnCombate, normal } from "./preparar.js";
import { ordenar } from "./segundos.js";
import { enLinea, enSuCamino, parteDelCono } from "./trayectoria.js";

export const DESARMADO = "Desarmado";
const EMPUNADO = "BUKI001R";
const TOMEI = "BUKI101E";
const RYUHA = "BUKI102E";
export const KOSHOKU = "BUKI203E";

// ---------------------------------------------------------------------------
// Desarme
// ---------------------------------------------------------------------------

/** Armas que no se pueden arrebatar: los Kōketsu de los Akizu y los lazos de los Funato. */
export const noSeDesarma = (p: Participante): boolean => !!p.especialidades?.some((x) => x === "AKIZ202E" || x === "FUNA203E");

/** Desarmado: le hace falta 1 acción para volver a empuñar, además de la del ataque. `gasta`: de quién son las acciones. */
export function motivoDesarmado(p: Participante, arma: ModoArma | undefined, gasta: Participante = p): string | null {
  if (arma !== "empuñada" || !p.efectos.some((e) => e.nombre === DESARMADO)) return null;
  const libres = accionesLibres(gasta);
  return libres >= 2 ? null : `${p.nombre} está desarmado: volver a empuñar su arma cuesta 1 acción, además de la del ataque, y le quedan ${libres}.`;
}

type ArmaQueSuelta = { cuerpo?: boolean; /** Valor de Tamaño. */ peso?: number };
/** Si con esas armas le hace falta volver a empuñar: ni las de su cuerpo ni la pequeña que lleva oculta con Tōmei Sōbi (Ivan, 25-12-2026). */
export const seSueltan = (armas: ArmaQueSuelta[], especialidades: readonly string[] = []): boolean => {
  const suyas = armas.filter((o) => !o.cuerpo);
  return suyas.length > 0 && !(especialidades.includes(TOMEI) && suyas.length === 1 && suyas[0]!.peso === 1);
};

/** En las ventanas del turno: la acción de más que gasta por estar desarmado. Lo que es parte de su cuerpo no lo ha soltado. */
export const accionDeEmpunar = (desarmado: boolean | undefined, tecnica: string, armas: ArmaQueSuelta[], especialidades: readonly string[] = []): number => (desarmado && ([EMPUNADO, TOMEI, RYUHA].includes(tecnica) || !tecnica.startsWith("BUKI")) && seSueltan(armas, especialidades) ? 1 : 0);

/** Vuelve a empuñar: gasta la acción y se acaba el Desarme. */
export function volverAEmpunar(p: Participante, arma: ModoArma | undefined, gasta: Participante = p): string | null {
  if (arma !== "empuñada" || !p.efectos.some((e) => e.nombre === DESARMADO)) return null;
  if (gastarAccion(gasta)) return null;
  p.efectos = p.efectos.filter((e) => e.nombre !== DESARMADO);
  return `${p.nombre} estaba desarmado: gasta 1 acción más en volver a empuñar su arma`;
}

// ---------------------------------------------------------------------------
// Una vez por arma y turno, manos y munición de los NPC
// ---------------------------------------------------------------------------

/** Un arma o herramienta tal como la usa: la del catálogo, con su munición por paquete. */
export type ArmaEnMano = ObjetoEnUso & { municion?: number; /** Sale de una técnica (armas-creadas.ts). */ creada?: boolean; cuerpo?: boolean };

const cuenta = (l: { nombre: string }[]): Map<string, number> => {
  const m = new Map<string, number>();
  for (const o of l) m.set(o.nombre, (m.get(o.nombre) ?? 0) + 1);
  return m;
};
const clave = (c: string) => normal(c).trim();
/** Dos manos: el Bō y el par de Espadas Kunai (objetos.md). */
const manosDe = (o: ArmaEnMano) => (o.cuerpo ? 0 : /^(chakura to: )?(bo|espadas kunai)$/.test(clave(o.nombre)) ? 2 : 1);
/** Las suyas: cada miembro de un grupo lleva las propias. */
const veces = (p: Participante) => Math.max(1, p.miembros ?? 1);

/** Las que tiene un NPC de esa arma, contando los paquetes que aún le caben. */
function leQuedan(p: Participante, o: ArmaEnMano): number {
  const m = p.municion?.[clave(o.nombre)];
  const paquete = Math.max(1, o.municion ?? 1);
  const gastados = Object.values(p.municion ?? {}).filter((x) => x.categoria === o.categoria).reduce((s, x) => s + x.puntos, 0);
  const caben = Math.max(0, Math.floor((CAPACIDAD_POR_CATEGORIA * veces(p) - gastados) / o.tamano));
  return (m?.quedan ?? 0) + caben * paquete;
}

export interface UsoEnTurno {
  tecnica: string;
  modo?: ModoArma;
  objetos: ArmaEnMano[];
  /** Es un choque (13.7). */
  reaccion: boolean;
  /** Cuántas lleva el PJ de cada una; un NPC, las de su paquete. */
  lleva?: (nombre: string) => number;
}

/** Por qué no puede usar esas armas ahora, o null. */
export function motivoArmas(p: Participante, u: UsoEnTurno): string | null {
  const armas = u.objetos.filter((o) => o.categoria !== "herramientas");
  const ataca = u.tecnica === EMPUNADO || u.tecnica === TOMEI || u.tecnica === RYUHA;
  if (u.modo === "empuñada" && ataca) {
    const manos = 2 * veces(p) - brazosPerdidos(p);
    const pide = armas.reduce((s, o) => s + manosDe(o), 0);
    if (u.tecnica !== TOMEI && pide > manos) return `${p.nombre} tiene ${manos} ${manos === 1 ? "mano libre" : "manos libres"} y empuñar eso pide ${pide} (${EMPUNADO}).`;
    if (!u.reaccion)
      for (const [nombre, n] of cuenta(armas)) {
        const o = armas.find((x) => x.nombre === nombre)!;
        const tiene = o.creada ? n : u.lleva ? u.lleva(nombre) : Math.max(n, o.categoria === "arrojadizas" ? leQuedan(p, o) : veces(p));
        const ya = p.armasUsadas?.[clave(nombre)] ?? 0;
        if (ya + n > tiene) return `Cada arma ataca una sola vez por turno (${EMPUNADO}): ${p.nombre} ya ha atacado con ${tiene === 1 ? nombre : `sus ${tiene} de ${nombre}`}.`;
      }
  }
  if (u.lleva || p.esPJ) return null;
  for (const [nombre, n] of cuenta(loQueGasta(u))) {
    const o = u.objetos.find((x) => x.nombre === nombre)!;
    const tiene = leQuedan(p, o);
    if (n > tiene) return tiene ? `A ${p.nombre} solo le quedan ${tiene} de ${nombre} (normas 15.1).` : `A ${p.nombre} no le queda ${nombre} ni le cabe más equipo de esa clase (${CAPACIDAD_POR_CATEGORIA} puntos por categoría, normas 15.1).`;
  }
  return null;
}
const loQueGasta = (u: UsoEnTurno) => u.objetos.filter((o) => !o.creada && (o.categoria === "herramientas" || u.modo === "arrojadiza"));

/** Las usa: apunta con cuáles ha atacado y gasta la munición de un NPC. */
export function usarArmas(p: Participante, u: UsoEnTurno): void {
  const armas = u.objetos.filter((o) => o.categoria !== "herramientas");
  if (u.modo === "empuñada" && !u.reaccion && (u.tecnica === EMPUNADO || u.tecnica === TOMEI || u.tecnica === RYUHA)) {
    p.armasUsadas = { ...p.armasUsadas };
    for (const [nombre, n] of cuenta(armas)) p.armasUsadas[clave(nombre)] = (p.armasUsadas[clave(nombre)] ?? 0) + n;
  }
  if (u.lleva || p.esPJ) return;
  const suyas = { ...p.municion };
  const sacar = (o: ArmaEnMano, n: number) => {
    const antes = suyas[clave(o.nombre)] ?? { quedan: 0, paquetes: 0, puntos: 0, categoria: o.categoria };
    const paquete = Math.max(1, o.municion ?? 1);
    const nuevos = Math.max(0, Math.ceil((n - antes.quedan) / paquete), antes.paquetes ? 0 : 1);
    suyas[clave(o.nombre)] = { ...antes, paquetes: antes.paquetes + nuevos, puntos: antes.puntos + nuevos * o.tamano, quedan: antes.quedan + nuevos * paquete - n };
  };
  for (const [nombre, n] of cuenta(loQueGasta(u))) sacar(u.objetos.find((x) => x.nombre === nombre)!, n);
  p.municion = suyas;
}

/** Un NPC recupera un arma clavada o que vuelve por el hilo. */
export function recuperarMunicion(p: Participante, nombres: string[]): void {
  if (p.esPJ || !p.municion) return;
  for (const n of nombres) {
    const m = p.municion[clave(n === "Flecha" ? "Arco y Flechas" : n)];
    if (m) m.quedan += 1;
  }
}

// ---------------------------------------------------------------------------
// Choque en el aire (BUKI002R)
// ---------------------------------------------------------------------------

const suma = (l: number[]) => l.reduce((s, x) => s + x, 0);

/**
 * Dos lanzamientos de armas que chocan: las del mismo Valor de Tamaño se desvían de una en una; a una
 * mayor solo la desvían varias más pequeñas que sumen más que ella. Devuelve las que siguen de cada lado.
 */
export function chocarEnElAire(unas: number[], otras: number[]): { a: number[]; b: number[] } {
  let a = [...unas].sort((x, y) => y - x);
  let b = [...otras].sort((x, y) => y - x);
  // Iguales con iguales.
  for (const x of [...a]) {
    const i = b.indexOf(x);
    if (i < 0) continue;
    b.splice(i, 1);
    a.splice(a.indexOf(x), 1);
  }
  // Las mayores que quedan, contra las pequeñas del otro lado: las justas para superarlas.
  const desviar = (grandes: number[], chicas: number[]): [number[], number[]] => {
    const siguen: number[] = [];
    let quedan = [...chicas];
    for (const g of grandes) {
      const menores = quedan.filter((x) => x < g).sort((x, y) => y - x);
      const usa: number[] = [];
      for (const m of menores) {
        if (suma(usa) > g) break;
        usa.push(m);
      }
      if (suma(usa) > g) for (const m of usa) quedan.splice(quedan.indexOf(m), 1);
      else {
        // No bastan: caen y la grande sigue.
        siguen.push(g);
        quedan = quedan.filter((x) => x >= g);
      }
    }
    return [siguen, quedan];
  };
  const [as, bs] = desviar(a, b);
  a = as;
  b = bs;
  // Y al revés: las mayores del otro lado contra las que quedan de este.
  if (a.length && b.length) [b, a] = desviar(b, a);
  return { a, b };
}

/** Los tamaños de las que no siguen. */
export function lasQueCaen(todas: number[], siguen: number[]): number[] {
  const caen = [...todas];
  for (const x of siguen) caen.splice(caen.indexOf(x), 1);
  return caen;
}

/** Las dos son armas arrojadas: se miran por tamaño. */
export const chocanEnElAire = (t: TecnicaLanzada, suya: TecnicaLanzada): boolean => t.arma === "arrojadiza" && suya.arma === "arrojadiza" && !!t.tamanos?.length && !!suya.tamanos?.length;

/**
 * Al arrojar un arma puede avisar de que con ella desvía la que le lancen en ese mismo segundo, sin
 * gastar nada más: vale aunque declare antes que quien se la lance (Ivan, 26-12-2026). Si nadie le
 * lanza un arma, la suya sigue como un ataque normal.
 */
export function avisarDesvio(c: Combate, p: Participante): { motivo: string } | { resumen: string } {
  const x = (c.pendientes ?? []).find((y) => y.atacante === p.nombre && y.tecnica === p.ultima && !y.resueltoContra.length);
  if (!x || x.tecnica.arma !== "arrojadiza" || !x.tecnica.tamanos?.length) return { motivo: "Solo se avisa el desvío al arrojar un arma." };
  x.desvia = true;
  ordenar(c);
  return { resumen: `Si a ${p.nombre} le lanzan un arma${x.segundo ? ` en el segundo ${x.segundo}` : ""}, la desvía con esta: resuelve antes ese ataque, y el motor las hace chocar. Si no, la suya sigue hacia donde iba.` };
}

/** El arma con la que avisó que desviaría ese ataque, si le llega un arma en su segundo y la ve venir. */
export function armaAvisada(c: Combate, x: Pendiente, o: Participante): Pendiente | undefined {
  if (o.reaccion || estaInconsciente(o) || noLoVeVenir(o, x) || x.resueltoContra.includes(o.nombre)) return undefined;
  const { tiro, vuelo, centro } = x.tecnica;
  // Con un sello que estalla al llegar, la explosión sale de donde le da.
  if (tiro ? !enSuCamino(c, x).includes(o) : vuelo && centro && o.pos && !enLinea(vuelo, centro, o.pos)) return undefined;
  return (c.pendientes ?? []).find((y) => y.desvia && y !== x && y.atacante === o.nombre && y.segundo === x.segundo && !y.pasado && !y.resueltoContra.length && chocanEnElAire(x.tecnica, y.tecnica));
}

/** La parte de un lanzamiento que sigue tras chocar. */
export function loQueSigue(t: TecnicaLanzada, siguen: number[]): TecnicaLanzada {
  const n = t.tamanos!.length;
  if (siguen.length === n) return t;
  // Cada una pesa en el daño lo que su tamaño.
  return { ...parteDelCono({ ...t, proyectiles: n, golpes: undefined }, (n * suma(siguen)) / suma(t.tamanos!)), tamanos: siguen };
}

// ---------------------------------------------------------------------------
// Kage Shuriken y Kōshoku No Sōjutsu
// ---------------------------------------------------------------------------

/** Apunta el Ataque Arrojadizo, por si lo repite en su sombra. */
export function apuntarLanzamiento(c: Combate, p: Participante, t: TecnicaLanzada, objetos: ObjetoEnUso[], coste: number): void {
  if (t.id !== ID_ATAQUE_ARROJADIZO || t.arma !== "arrojadiza") return;
  p.haLanzado = { turno: c.turno, objetos: objetos.map((o) => o.nombre).sort(), peso: suma(objetos.filter((o) => o.categoria !== "herramientas").map((o) => (/flechas/i.test(o.uso ?? "") ? 1 : o.tamano))), coste, tecnica: structuredClone(t) };
}

/** Kage Shuriken en las ventanas del turno: cuánto peso admite y si lanza por Fuerza. */
export interface Sombra {
  maximo: number;
  porFuerza?: true;
}
export const sombraDe = (p: Participante): Sombra => ({ maximo: modificador(atributosEnCombate(p).DES), ...(p.especialidades?.includes(KOSHOKU) ? { porFuerza: true as const } : {}) });
/** Por qué no puede repetir en su sombra un lanzamiento con esas armas, o null. */
export function motivoSombra(s: Sombra, objetos: string[], lleva: { nombre: string; cantidad: number; arma?: true; peso?: number }[]): string | null {
  const de = (x: string) => lleva.find((h) => h.nombre === x);
  if (!objetos.length) return "Elige antes qué arrojas.";
  // Decisión de Claude (25-12-2026): lo atado habría que volver a atarlo; en las ventanas, sin nada atado.
  if (objetos.some((x) => !de(x)?.arma)) return "Con algo atado al arma no puedes repetirlo aquí.";
  const falta = objetos.find((x) => (de(x)?.cantidad ?? 0) < 2 * objetos.filter((y) => y === x).length);
  if (falta) return `Necesitas el doble de ${falta} para los dos lanzamientos.`;
  const peso = 2 * suma(objetos.map((x) => ({ tamano: de(x)?.peso ?? 1 })).map((x) => x.tamano));
  return peso > s.maximo && !(s.porFuerza && objetos.length === 1) ? `Los dos lanzamientos suman ${peso} de Valor de Tamaño y puedes con ${s.maximo}.` : null;
}

/** Por qué no puede hacer ahora el segundo lanzamiento, o null. */
export function motivoKageShuriken(c: Combate | null | undefined, p: Participante | undefined, tecnica: string, objetos: string[]): string | null {
  if (tecnica !== KAGE_SHURIKEN) return null;
  const antes = p?.haLanzado;
  if (!c || !p || !antes || antes.turno !== c.turno) return "Kage Shuriken repite un Ataque Arrojadizo (BUKI002R) de este mismo turno: primero hay que hacer ese.";
  if (antes.repetido) return `${p.nombre} ya ha repetido ese lanzamiento.`;
  if ([...objetos].sort().join("|") !== antes.objetos.join("|")) return `Kage Shuriken repite el mismo lanzamiento: ${antes.objetos.join(", ")}.`;
  const max = modificador(atributosEnCombate(p).DES);
  // Con Kōshoku lanza por Fuerza, un arma cada vez.
  const porFuerza = p.especialidades?.includes(KOSHOKU) && antes.objetos.length === 1;
  if (antes.peso * 2 > max && !porFuerza) return `Las armas de los dos lanzamientos suman ${antes.peso * 2} de Valor de Tamaño y su Modificador de Destreza es ${max} (${KAGE_SHURIKEN}).`;
  return null;
}

/** El segundo: el mismo nivel, los mismos efectos y hacia el mismo punto. */
export function segundoLanzamiento(c: Combate, p: Participante): { nivel: number; coste: number; efectos: TecnicaLanzada["efectos"]; hacia?: { x: number; y: number; z?: number } } | null {
  const antes = p.haLanzado;
  if (!antes) return null;
  antes.repetido = true;
  // Adónde fue el primero se fija al declararlo, después de apuntarlo.
  const primero = c.pendientes?.find((x) => x.atacante === p.nombre && x.tecnica.id === ID_ATAQUE_ARROJADIZO)?.tecnica.tiro;
  if (primero) antes.tecnica.tiro = primero;
  return { nivel: antes.tecnica.nivel, coste: antes.coste, efectos: antes.tecnica.efectos.map((e) => ({ ...e })), ...(antes.tecnica.tiro ? { hacia: antes.tecnica.tiro.hacia } : {}) };
}

/** Kōshoku No Sōjutsu: un arma grande lanzada que da lo deja clavado; se suelta con su Fuerza contra la de quien la lanzó. */
export function clavarConArmaGrande(atq: Participante, obj: Participante, t: TecnicaLanzada, r: ResultadoAtaque): string | null {
  if (!atq.especialidades?.includes(KOSHOKU) || t.arma !== "arrojadiza" || !t.tamanos?.includes(3) || r.receptor !== obj.nombre || r.daño <= 0) return null;
  const e = { nombre: "Inmovilización", valor: 0, nivel: null, turnos: null, origen: KOSHOKU, tecnica: t.nombre, lanzador: atq.nombre };
  aplicarEfecto(obj, e);
  return apresar(atq, obj, { ...t, id: KOSHOKU }, { ...r, efectos: [...r.efectos, e] });
}
