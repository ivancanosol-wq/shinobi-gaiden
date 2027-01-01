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
import { ID_ATAQUE_ARROJADIZO, KAGE_SHURIKEN, tamanoDe, type ModoArma, type ObjetoEnUso } from "../armas.js";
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
import { conMatiz, toca, tocan } from "../tablas/momento.js";
import { cuantasTrae, esArco, esCadena, manosDeObjeto, parDe, piezasDe } from "../tablas/objetos.js";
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
  const gratis = () => toca("BUKI101P", "Ahorrar acciones de Volver a empuñar", { momento: "Siempre", entablado: false, hay: ["Con Desarmada", ...(suyas[0]!.peso === 1 ? (["Con un arma pequeña"] as const) : [])] });
  return suyas.length > 0 && !(especialidades.includes(TOMEI) && suyas.length === 1 && gratis());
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
/** Las manos que pide su tabla; lo que es de su cuerpo, ninguna, y las cadenas unidas a otra arma, tampoco. */
const manosDe = (o: ArmaEnMano, con: ArmaEnMano[] = []) => (o.cuerpo || (esCadena(o.nombre) && con.some((x) => !esCadena(x.nombre))) ? 0 : (manosDeObjeto(o.nombre) ?? 1));
/** Un par y sus espadas sueltas son las mismas armas: cada uso gasta una espada, o las dos. */
function unidades(nombre: string): { clave: string; gasta: number; porPar: number } {
  const par = parDe(nombre);
  if (par && esCadena(nombre)) return { clave: clave(nombre), gasta: 1, porPar: 1 };
  const espadas = piezasDe(par ?? nombre).filter((x) => !esCadena(x.nombre));
  const porPar = espadas.length ? cuantasTrae(espadas[0]!.nombre) : 1;
  return { clave: clave(par ?? nombre), gasta: par ? 1 : porPar, porPar };
}
/** Cuántos pares hacen falta para usar esas piezas a la vez: dos espadas y unas cadenas salen de uno. */
export function paresQuePide(nombres: string[]): number {
  const espadas = nombres.filter((x) => !esCadena(x)).reduce((n, x) => n + unidades(x).gasta, 0);
  const porPar = Math.max(1, ...nombres.map((x) => unidades(x).porPar));
  return Math.max(Math.ceil(espadas / porPar), nombres.filter(esCadena).length);
}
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

const sinUnidas = (armas: ArmaEnMano[]) => armas.filter((o) => !esCadena(o.nombre) || armas.every((x) => esCadena(x.nombre)));
const esUnica = (armas: ArmaEnMano[]): boolean => {
  const varias = sinUnidas(armas).length > 1;
  const f = toca(EMPUNADO, "Manejar armas", { momento: "Al lanzarla", entablado: false, hay: [varias ? "Con varias armas" : "Con una sola arma"] });
  return !!f && conMatiz(f, "Única en el turno");
};
/** Por qué no puede usar esas armas ahora, o null. */
export function motivoArmas(p: Participante, u: UsoEnTurno): string | null {
  const armas = u.objetos.filter((o) => o.categoria !== "herramientas");
  const ataca = u.tecnica === EMPUNADO || u.tecnica === TOMEI || u.tecnica === RYUHA;
  if (u.modo === "empuñada" && ataca) {
    const manos = 2 * veces(p) - brazosPerdidos(p);
    const pide = armas.reduce((s, o) => s + manosDe(o, armas), 0);
    if (u.tecnica !== TOMEI && pide > manos) return `${p.nombre} tiene ${manos} ${manos === 1 ? "mano libre" : "manos libres"} y empuñar eso pide ${pide} (${EMPUNADO}).`;
    if (!u.reaccion) {
      // «Con varias armas · Única en el turno» (BUKI001R): o una acometida con varias, o un ataque con cada una.
      if (u.tecnica === EMPUNADO && (p.empunado === "varias" || (p.empunado && esUnica(armas)))) return `${p.nombre} ya ha hecho un Ataque Empuñado este turno: con varias armas a la vez solo cabe uno, y entonces no hay más (${EMPUNADO}).`;
      const pide = new Map<string, { n: number; tiene: number; nombre: string }>();
      for (const [nombre, n] of cuenta(armas)) {
        const o = armas.find((x) => x.nombre === nombre)!;
        const de = unidades(nombre);
        const tiene = (o.creada ? n : u.lleva ? u.lleva(nombre) : Math.max(n, o.categoria === "arrojadizas" ? leQuedan(p, o) : veces(p))) * de.porPar;
        const ya = pide.get(de.clave);
        pide.set(de.clave, { n: (ya?.n ?? 0) + n * de.gasta, tiene: Math.max(tiene, ya?.tiene ?? 0), nombre });
      }
      for (const [k, { n, tiene, nombre }] of pide) if ((p.armasUsadas?.[k] ?? 0) + n > tiene) return `Cada arma ataca una sola vez por turno (${EMPUNADO}): ${p.nombre} ya ha atacado con ${tiene === 1 ? nombre : `sus ${tiene} de ${nombre}`}.`;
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
    for (const [nombre, n] of cuenta(armas)) {
      const de = unidades(nombre);
      p.armasUsadas[de.clave] = (p.armasUsadas[de.clave] ?? 0) + n * de.gasta;
    }
    if (u.tecnica === EMPUNADO) p.empunado = esUnica(armas) ? "varias" : "una";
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

/** Se le rompen (Romper): hasta que acabe el combate, lo que diga de cada una ya no lo hace. */
export function romper(p: Participante, rompe: readonly { nombre: string; que: string }[] | undefined): string | null {
  if (!rompe?.length) return null;
  p.rotas = [...(p.rotas ?? []), ...rompe.map((x) => ({ nombre: x.nombre, que: [x.que] }))];
  return `${rompe.map((x) => (esArco(x.nombre) ? "El arco" : x.nombre)).join(" y ")} se rompe: no vuelve a servir en este combate.`;
}
/** Lo que tiene roto cada una de las que va a usar, por orden: antes, las enteras. `lleva`: cuántas tiene. */
export function rotasAlUsar(p: Participante | null | undefined, nombres: string[], lleva: (nombre: string) => number = (x) => p?.municion?.[clave(x)]?.quedan ?? 1): (string[] | undefined)[] {
  const van = new Map<string, number>();
  return nombres.map((nombre) => {
    const suyas = (p?.rotas ?? []).filter((x) => clave(x.nombre) === clave(nombre)).sort((a, b) => a.que.length - b.que.length || (a.que.includes("Todo") ? 1 : -1));
    if (!suyas.length) return undefined;
    const i = van.get(nombre) ?? 0;
    van.set(nombre, i + 1);
    const enteras = Math.max(0, (esArco(nombre) ? 1 : lleva(nombre)) - suyas.length);
    return i < enteras ? undefined : suyas[Math.min(i - enteras, esArco(nombre) ? 0 : suyas.length - 1)]!.que;
  });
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
 * Dos lanzamientos de armas que chocan (tabla «Desviar un arma»): las del mismo Valor de Tamaño se desvían de una en
 * una; entre distintas, cae la menor y la mayor sigue. A una mayor la desvían varias pequeñas solo si entre todas la
 * superan (BUKI002R). Devuelve las que siguen de cada lado.
 */
export function chocarEnElAire(unas: number[], otras: number[]): { a: number[]; b: number[] } {
  const a = [...unas].sort((x, y) => y - x);
  const b = [...otras].sort((x, y) => y - x);
  const quitar = (l: number[], x: number) => l.splice(l.indexOf(x), 1);
  const cae = (de: "Usuario" | "Enemigos", hay: "Con el mismo Tamaño" | "Con más Tamaño") => tocan("Desviar un arma", "Desviar Arma arrojada", { momento: "En respuesta", entablado: false, hay: [hay] }).some((f) => f["¿A quién?"] === de);
  for (const x of [...a]) {
    if (!b.includes(x)) continue;
    if (cae("Enemigos", "Con el mismo Tamaño")) quitar(b, x);
    if (cae("Usuario", "Con el mismo Tamaño")) quitar(a, x);
  }
  while (a.length && b.length) {
    const [mayor, menor] = a[0]! > b[0]! ? [a, b] : [b, a];
    const grande = mayor[0]!;
    const usadas: number[] = [];
    for (const x of menor) if (suma(usadas) <= grande) usadas.push(x);
    for (const x of usadas) quitar(menor, x);
    if (suma(usadas) > grande || cae("Usuario", "Con más Tamaño")) quitar(mayor, grande);
  }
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
  p.haLanzado = { turno: c.turno, objetos: objetos.map((o) => o.nombre).sort(), peso: suma(objetos.filter((o) => o.categoria !== "herramientas").map((o) => tamanoDe(o, true))), coste, tecnica: structuredClone(t) };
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
  // «Rama»: solo con el Ataque Arrojadizo.
  if (!atq.especialidades?.includes(KOSHOKU) || t.arma !== "arrojadiza" || !t.tamanos?.some((x) => x >= 3) || !toca("BUKI203P", "Inmovilización", { momento: "Al dar", entablado: false, golpe: { id: t.id } }) || r.receptor !== obj.nombre || r.daño <= 0) return null;
  const e = { nombre: "Inmovilización", valor: 0, nivel: null, turnos: null, origen: KOSHOKU, tecnica: t.nombre, lanzador: atq.nombre };
  aplicarEfecto(obj, e);
  return apresar(atq, obj, { ...t, id: KOSHOKU }, { ...r, efectos: [...r.efectos, e] });
}
