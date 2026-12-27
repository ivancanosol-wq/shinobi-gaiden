/**
 * Combate: armas que salen de una técnica (Ivan, 25-12-2026: «mírame si hay técnicas que te hagan
 * empuñar armas»). Mientras la técnica siga activa, el arma se usa con el Ataque Empuñado y las demás
 * técnicas de armas como la que diga su texto, sin llevarla en el inventario ni gastar una acción en
 * sacarla. Las que son parte del cuerpo no se pierden aunque lo desarmen.
 *
 * Se piden por su nombre y el del arma: «Suiki Sōsei: Katana». Las que siempre son la misma (las
 * katanas de Akehabai) valen también con el nombre del arma.
 *
 * Decisiones de Claude: el arma pega como la del catálogo, sin el daño que hace la técnica al
 * lanzarla sola; las que no se mantienen valen ese turno y el siguiente, menos los huesos del Kaguya,
 * que duran todo el combate.
 */
import type { ObjetoEnUso } from "../armas.js";
import type { EfectoCalculado } from "../pasivas.js";
import { ENJAMBRE_ARMA, KIKAICHU, PIDE_ENJAMBRE } from "../kikaichu.js";
import { enjambresListos } from "./kikaichu.js";
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { gastarRecurso } from "./medidores.js";
import { normal, tieneVentajaElemental } from "./preparar.js";
import { elementoLanzada, modoArmaDe } from "./resistencias.js";
import { formulaDe } from "./tecnicas.js";

const SUIKI = "HOZU202E";
const TSUBAKI = "KAGU003R";
const KIRI_BUKI = "HEIZ302E";
const YOCHU = "KAMI102E";
const KAKEN = "TENR101E";
const HENKA = "YANG301E";
const ENBUBUKI = "SUIT303E";
const INAZUMA = "RAIT003R";
const GOUROSOKU = "TENB001R";

interface Creada {
  nombre: string;
  /** Qué arma es: una fija (con cuántas saca), una de las que lleva o una cualquiera del catálogo. */
  arma: { nombre: string; cuantas: number } | "inventario" | "catalogo";
  /** Parte del cuerpo: ni se suelta ni se la quitan. */
  cuerpo?: true;
  /** El arma, si no está en objetos.md. */
  propia?: ObjetoEnUso;
  /** Lo que gana el arma. */
  suma?: string[];
  /** Otra técnica es la que tiene que estar activa, con esta especialidad. */
  con?: string;
  /** Solo con esta variante o desde este nivel. */
  forma?: RegExp;
  nivel?: number;
  /** No se mantiene: vale hasta el final del turno siguiente o todo el combate. */
  suelta?: "dos turnos" | "combate";
  /** De qué está hecha: para los ninjutsus de su tipo y los de aquel al que gana (Ivan, 25-12-2026). Sin tipo, ninguno. */
  tipo?: "suiton" | "katon" | "fuuton" | "yang";
  /** Se arroja, no se empuña. */
  arroja?: true;
  /** Tamaños que puede tomar. */
  tamanos?: number[];
}

const propia = (nombre: string, tamano: 1 | 2 | 3, efectos: string[] = []): ObjetoEnUso => ({ nombre, categoria: "empunadas", tamano, efectos, uso: "Empuñar" });

const CREADAS: Record<string, Creada> = {
  // Presión no empuja: potencia el Sangrado o la Lesión del arma (reforzar, abajo).
  [SUIKI]: { nombre: "Suiki Sōsei", arma: "inventario", cuerpo: true, tipo: "suiton" },
  [TSUBAKI]: { nombre: "Tsubaki No Mai", tipo: "yang", arma: "inventario", cuerpo: true, suelta: "combate" },
  // Una hoja de niebla: no corta ni hiere; el Bloqueo lo pone reforzarArmas, como a las armas que recubre.
  [KIRI_BUKI]: { nombre: "Kiri Buki", tipo: "yang", arma: { nombre: "Arma de niebla", cuantas: 1 }, propia: propia("Arma de niebla", 2) },
  CHIN102E: { nombre: "Akehabai", arma: { nombre: "Katana", cuantas: 2 } },
  [YOCHU]: { nombre: "Yochu No Jutsu", arma: { nombre: "Katana", cuantas: 2 }, cuerpo: true, suelta: "dos turnos" },
  // «Cortan como un ninjato», que no está en objetos.md: mediana, con los efectos de la Katana.
  IBUR101E: { nombre: "Kerumi Nakami", arma: { nombre: "Katana", cuantas: 2 }, cuerpo: true, suelta: "dos turnos", forma: /kerumi/i },
  // «El daño de una Odachi»: no está en objetos.md; grande, con los cortes de una espada.
  TATS301E: { nombre: "Tamashī No Kyōmei", tipo: "fuuton", arma: { nombre: "Guadaña espectral", cuantas: 1 }, propia: propia("Guadaña espectral", 3, ["[MFUEx1] de Sangrado", "[MDESx2] de Sangrado", "[MDESx2] de Lesión"]) },
  // La Katana de fuego: +15 de Daño y la Quemadura.
  [KAKEN]: { nombre: "Tenrou Kaken", tipo: "katon", arma: { nombre: "Katana", cuantas: 1 }, forma: /kaken/i, suma: ["15 de Daño", "[MCCKx1] de Lesión por Quemadura"] },
  [ENBUBUKI]: { nombre: "Enbubuki", tipo: "suiton", arma: { nombre: "Arma de agua", cuantas: 1 }, propia: propia("Arma de agua", 1, ["[CCK/2] de Daño", "[MCCKx1] de Sangrado"]), con: "SUIT003R", cuerpo: true },
  [HENKA]: { nombre: "Henka Busōshiki", tipo: "yang", arma: "catalogo", con: "YANG003R", cuerpo: true, tamanos: [2, 3] },
  // Enjambres de los Aburame (kikaichu.ts): un arma pequeña que se arroja; su Bloqueo lo pone prepararEnjambres.
  [KIKAICHU]: { nombre: "Kikaichū", arma: { nombre: "Enjambre", cuantas: Infinity }, propia: propia("Enjambre", 1), cuerpo: true, arroja: true },
  INMO001R: { nombre: "Henge: Kongōnyoi", tipo: "yang", arma: { nombre: "Bō", cuantas: 1 } },
  [GOUROSOKU]: { nombre: "Gourosoku", arma: "catalogo", nivel: 4, cuerpo: true },
};

/** Al lanzarla: las que no se mantienen quedan apuntadas. */
export function apuntarCreada(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  const k = CREADAS[t.id];
  if (!c || !k || k.arroja || (k.forma && !k.forma.test(t.variante ?? ""))) return [];
  // Las larvas de la versión femenina no son un arma.
  if (t.id === YOCHU && t.efectos.some((e) => /chakra drenado/.test(normal(e.tipo)))) return [];
  if (k.suelta) p.armasCreadas = { ...p.armasCreadas, [t.id]: k.suelta === "combate" ? null : c.turno + 1 };
  if (k.nivel && t.nivel < k.nivel) return [];
  const que = typeof k.arma === "string" ? `un arma de las ${k.arma === "inventario" ? "que lleva" : "del catálogo"} («${k.nombre}: Katana»)` : `«${k.nombre}: ${k.arma.nombre}»${k.arma.cuantas > 1 ? `, hasta ${k.arma.cuantas}` : ""}`;
  return [`Mientras siga activa puede atacar con el Ataque Empuñado (BUKI001R) usando en «objetos» ${que}, sin gastar acción en sacarla`];
}

/** Tiene activa la técnica que crea esa arma. */
function activa(p: Participante, id: string, turno: number): boolean {
  const k = CREADAS[id]!;
  if (k.arroja) return (enjambresListos(p) ?? 0) > 0;
  if (k.con) return !!p.especialidades?.includes(id) && p.mantenidas.some((m) => m.id === k.con);
  const hasta = p.armasCreadas?.[id];
  if (k.suelta) return hasta === null || (hasta !== undefined && hasta >= turno);
  const m = p.mantenidas.find((x) => x.id === id);
  return !!m && (!k.forma || k.forma.test(m.forma ?? "")) && (!k.nivel || (m.nivel ?? 0) >= k.nivel);
}

export interface ArmaCreada {
  objeto: ObjetoEnUso;
  /** La técnica de la que sale. */
  de: string;
  cuerpo: boolean;
}
/** Con qué busca un arma en objetos.md, y si la lleva encima. */
export interface DondeBusca {
  buscar: (nombre: string) => ObjetoEnUso | undefined;
  /** Sin saberlo (un NPC), se supone que la lleva. */
  lleva?: (nombre: string) => boolean;
}

/** «Suiki Sōsei: Katana» o «Katana» con Akehabai activo → el arma que crea; null si no sale de ninguna técnica. */
export function armaCreada(p: Participante | undefined, pedido: string, turno: number, d: DondeBusca): ArmaCreada | { motivo: string } | null {
  const [antes = "", ...resto] = (PIDE_ENJAMBRE.test(normal(pedido).trim()) && enjambresListos(p) !== null ? ENJAMBRE_ARMA : pedido).split(":");
  const cual = Object.entries(CREADAS).find(([id, k]) => [normal(k.nombre), id.toLowerCase()].includes(normal(antes).trim()));
  const arma = resto.join(":").trim();
  if (cual) {
    const [id, k] = cual;
    if (!p || !activa(p, id, turno)) return { motivo: `${p?.nombre ?? "El personaje"} no tiene activa ${k.nombre}${k.con ? ` (la especialidad y ${k.con} mantenida)` : k.nivel ? ` a nivel ${k.nivel}` : ""}: no puede usar esa arma.` };
    if (typeof k.arma !== "string") return { objeto: conExtras(k, k.propia ?? d.buscar(k.arma.nombre)!, k.arma.nombre), de: id, cuerpo: !!k.cuerpo };
    const o = arma ? d.buscar(arma) : undefined;
    if (!o || o.categoria === "herramientas") return { motivo: `Di qué arma: «${k.nombre}: Katana», con el nombre de objetos.md.` };
    if (k.arma === "inventario" && d.lleva && !d.lleva(o.nombre)) return { motivo: `${k.nombre} solo recrea armas que tenga en su inventario: no lleva ${o.nombre}.` };
    if (k.tamanos && !k.tamanos.includes(o.tamano)) return { motivo: `${k.nombre}: solo armas medianas o grandes, y ${o.nombre} es pequeña.` };
    return { objeto: conExtras(k, o, o.nombre), de: id, cuerpo: !!k.cuerpo };
  }
  if (!p) return null;
  const fija = Object.entries(CREADAS).find(([id, k]) => typeof k.arma !== "string" && normal(k.arma.nombre) === normal(pedido).trim() && activa(p, id, turno));
  // Con huesos o agua, la que nombre puede ser la suya: si la lleva, es la de siempre.
  return fija ? armaCreada(p, fija[0], turno, d) : null;
}
/** Sale con el nombre de su técnica: no se confunde con una igual del inventario. */
const conExtras = (k: Creada, o: ObjetoEnUso, nombre: string): ObjetoEnUso => ({ ...o, nombre: `${k.nombre}: ${nombre}`, ...(k.arroja ? { categoria: "arrojadizas", uso: "Arrojar" } : { categoria: "empunadas", uso: "Empuñar" }), efectos: [...o.efectos, ...(k.suma ?? [])] });

/** Golpea con un arma creada que para ese ninjutsu: de su tipo o de aquel al que gana (Ivan, 25-12-2026). */
export function creadaPara(suya: TecnicaLanzada, t: TecnicaLanzada): boolean {
  const contra = elementoLanzada(t) || normal(t.naturaleza).trim();
  return !!suya.armasDe?.some((id) => {
    const tipo = CREADAS[id]?.tipo;
    return !!tipo && (tipo === contra || tieneVentajaElemental(tipo, contra));
  });
}

/** Cuántas puede usar a la vez de las que saca una técnica, o null si no hay más tope que sus manos. */
export function motivoCantidadCreada(armas: { de: string }[]): string | null {
  for (const id of new Set(armas.map((a) => a.de))) {
    const k = CREADAS[id]!;
    const n = armas.filter((a) => a.de === id).length;
    if (typeof k.arma !== "string" && n > k.arma.cuantas) return `${k.nombre} solo crea ${k.arma.cuantas}.`;
  }
  return null;
}

/** Suiki Sōsei: moldear cada arma cuesta Hidratación según su tamaño, sin pasar de [MCCKx1]. Una vez hecha, sigue mientras la mantenga. */
export function moldear(p: Participante, armas: ArmaCreada[], prueba = false): string | null {
  const m = p.mantenidas.find((x) => x.id === SUIKI);
  const nuevas = armas.filter((a) => a.de === SUIKI);
  if (!m || !nuevas.length) return null;
  const hechas = [...(m.moldeadas ?? [])];
  const faltan = nuevas.filter((a) => {
    const i = hechas.findIndex((h) => h.nombre === a.objeto.nombre);
    if (i >= 0) hechas.splice(i, 1);
    return i < 0;
  });
  const cuesta = faltan.reduce((s, a) => s + a.objeto.tamano, 0);
  const van = (m.moldeadas ?? []).reduce((s, h) => s + h.tamano, 0);
  const tope = formulaDe(p, "[MCCKx1]");
  if (van + cuesta > tope) return `Suiki Sōsei admite ${tope} de Hidratación y esas armas piden ${van + cuesta} (1 las pequeñas, 2 las medianas, 3 las grandes).`;
  const h = p.recursos?.Hidratación;
  if (h && h.valor < cuesta) return `A ${p.nombre} le quedan ${h.valor} de Hidratación y moldearlas cuesta ${cuesta}.`;
  if (prueba || !cuesta) return null;
  if (h) gastarRecurso(p, "Hidratación", cuesta);
  m.moldeadas = [...(m.moldeadas ?? []), ...faltan.map((a) => ({ nombre: a.objeto.nombre, tamano: a.objeto.tamano }))];
  return null;
}

/** Lo que puede elegir en las ventanas del turno: las armas que ahora puede sacar de sus técnicas. */
export function armasCreadasAhora(p: Participante, turno: number, lleva: { nombre: string; tamano: number }[], catalogo: { nombre: string; tamano: number }[]): { nombre: string; cantidad: number; cuerpo?: true; arroja?: true; peso?: number }[] {
  return Object.entries(CREADAS).flatMap(([id, k]) => {
    if (!activa(p, id, turno)) return [];
    if (k.arroja) return [{ nombre: ENJAMBRE_ARMA, cantidad: enjambresListos(p)!, cuerpo: true as const, arroja: true as const, peso: 1 }];
    if (typeof k.arma !== "string") return [{ nombre: `${k.nombre}: ${k.arma.nombre}`, cantidad: k.arma.cuantas, ...(k.cuerpo ? { cuerpo: true as const } : {}) }];
    const van = (k.arma === "inventario" ? lleva : catalogo).filter((o) => !k.tamanos || k.tamanos.includes(o.tamano));
    return van.map((o) => ({ nombre: `${k.nombre}: ${o.nombre}`, cantidad: 2, ...(k.cuerpo ? { cuerpo: true as const } : {}) }));
  });
}

/** De madera, sin nada de metal. */
const SIN_METAL = /^(bo|boomerang de madera|arco y flechas|arma de (niebla|agua))$/;

/**
 * Lo que una técnica activa pasa al arma con la que golpea:
 * - Kiri Buki recubre también las armas de verdad, empuñadas o arrojadas: [MDESx1] de Bloqueo, «siempre el
 *   mismo» por turno: va en el primer ataque con armas de cada turno.
 * - Suiki Sōsei: la Presión potencia el Sangrado o la Lesión del arma.
 * - Kinzoku Raijutsu No Gokui: con el Inazuma Te activo, todos sus efectos pasan al arma de metal que
 *   empuña, y el Electro.
 */
export function reforzarArmas(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  if (!t.arma) return [];
  const notas: string[] = [];
  const pon = (de: string, efectos: EfectoCalculado[]) => {
    const van = efectos.filter((e) => e.valor === null || e.valor > 0);
    if (!van.length) return;
    t.efectos = [...t.efectos, ...van];
    notas.push(`${de}: ${van.map((e) => (e.valor === null ? e.tipo : `+${e.valor} ${e.tipo}`)).join(", ")}`);
  };
  const niebla = p.mantenidas.find((m) => m.id === KIRI_BUKI);
  if (niebla && t.id !== KIRI_BUKI && (!c || p.kiriBuki !== c.turno)) {
    pon(niebla.nombre, [{ valor: formulaDe(p, "[MDESx1]"), tipo: "de Bloqueo" }]);
    if (c) p.kiriBuki = c.turno;
  }
  if (t.armasDe?.includes(SUIKI)) {
    const de = (re: RegExp) => t.efectos.filter((e) => re.test(normal(e.tipo))).reduce((s, e) => s + (e.valor ?? 0), 0);
    pon("Presión", [{ valor: formulaDe(p, "[MCCKx1]"), tipo: de(/^de lesion$/) > de(/^de sangrado$/) ? "de Lesión" : "de Sangrado" }]);
  }
  // El veneno del aguijón: el de la propia técnica (EFECTO_POR_SEXO).
  if (t.armasDe?.includes(YOCHU)) pon("Veneno de Ninhachi", [{ valor: formulaDe(p, "[MCCKx1]"), tipo: "de Daño por Turno (veneno) 2 turnos" }]);
  const rayo = p.mantenidas.find((m) => m.id === INAZUMA);
  if (rayo && t.id !== INAZUMA && modoArmaDe(t) === "empuñada" && p.especialidades?.includes("RAIT301E") && t.armas?.some((a) => !SIN_METAL.test(normal(a).split(":").at(-1)!.trim()))) {
    const suyos = (rayo.efectos ?? []).filter((e) => e.valor !== null && !/velocidad|electro/.test(normal(e.tipo)));
    pon("Kinzoku Raijutsu No Gokui", [...suyos.map((e) => ({ ...e })), ...(t.efectos.some((e) => /electro/.test(normal(e.tipo))) ? [] : [{ valor: formulaDe(p, "[MCCKx1]"), tipo: "de Parálisis por Electro" }])]);
  }
  return notas;
}
