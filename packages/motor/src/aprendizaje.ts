/**
 * Misión de aprendizaje: qué puede aprender el PJ, con qué requisitos y de qué
 * rango es la misión, y cómo queda la ficha al aprobar.
 * Referencia: normas-juego-shinobi.md, secciones 10, 10.2, 10.3, 11, 12 y 16.1;
 * app.md 5. El jugador elige antes de empezar (normas 11); las mejoras y la
 * especialidad de un nivel de rama también se eligen antes, como en el reparto.
 */
import { mejorasAlSubirRama, NIVEL_RAMA_NUEVA, nivelMaxTecnica } from "./arboles.js";
import { tirarDado, type Aleatorio } from "./dados.js";
import { ELEMENTOS_BASICOS, type ElementoBasico } from "./elementos.js";
import { rangoAprendizajeArbol, rangoAprendizajeTecnica, type RangoMision } from "./misiones.js";
import { especialidadesAlSubirRama, especialidadesLibres, especialidadesQueFaltan, motivoNoSubirRama, type ArbolEstado } from "./reparto.js";

/** Normas 11 (punto 5) y 16.1: el maestro obligatorio enseña con Vínculo +10 o más. */
export const VINCULO_PARA_ENSEÑAR = 10;
/** Normas 11: las tres primeras misiones del árbol del clan, con su maestro de clan. */
export const MISIONES_CON_MAESTRO_CLAN = 3;

export type TipoArbolAprendizaje = "ACADEMIA" | "CLAN" | "ELEMENTO" | "YIN_YANG" | "INVOCACION" | "SENJUTSU" | "OTRO";

/** Normas 10.1: el Senjutsu exige nivel 15 o más. */
export const NIVEL_SENJUTSU = 15;
/** Normas 10.1: todas las misiones de aprendizaje del Senjutsu son de rango A. */
export const RANGO_SENJUTSU: RangoMision = "A";

export interface ArbolDelPJ {
  nombre: string;
  documento: string;
  tipo: TipoArbolAprendizaje;
  estado: ArbolEstado;
  /** Misiones de aprendizaje ya hechas en este árbol (normas 11, tabla de rangos). */
  compras: number;
}

/** Lo que dicen los documentos de un árbol. */
export interface ArbolDoc {
  nombre: string;
  documento: string;
  tipo: TipoArbolAprendizaje;
  /** `camino`: elemento que exige la rama en su clan (Hyouji), si lo tiene. */
  ramas: { rama: number; nombre: string; mejoras: string[]; especialidades: string[]; camino?: string | null }[];
}

export interface TecnicaSuelta {
  nombre: string;
  /** Elemento que exige (técnicas elementales de aldea, normas 10.2), o null. */
  elemento: string | null;
  /** Variantes y nivel desde el que se eligen (normas 10.2: una al aprender ese nivel). */
  variantes?: { nombre: string; desde: number }[];
}

export interface NpcParaAprender {
  nombre: string;
  papel: string;
  vinculo: number;
  vivo: boolean;
  /** Titular de un pacto (normas 11): la familia cuyo pacto enseña («Gama», «Serpientes»…). */
  pacto?: string | null;
}

export interface SituacionAprendizaje {
  nivelPJ: number;
  clan: string;
  /** En el orden en que los aprendió. */
  elementos: string[];
  /** Los que abren las técnicas elementales de aldea (normas 10.2; `elementosPrincipales`). */
  principales?: string[];
  /** Elementos de la afinidad del clan (resumen-clanes.md), o todos si no tiene. */
  afinidad: string[];
  /** Elementos que su clan no puede obtener (Iburi: Fuuton). */
  vetados?: string[];
  /** Elementos elegidos al crear la ficha: en un clan con caminos, las ramas que puede aprender. */
  eleccion?: string[];
  /** Familia del pacto de invocación que ya tiene (normas 11: solo uno y permanente), o null. */
  pacto?: string | null;
  /** Elemento ya tirado y aún no aprendido (normas 12: tirada al empezar). */
  elementoPendiente: string | null;
  /** Normas 12: los que puede aprender ya sin tirada (`elementosSinTirada`). */
  eligeElemento: string[];
  arboles: ArbolDelPJ[];
  /**
   * Normas 7: Incompatibilidad Elemental (sin elementos), Incompatibilidad Yin e
   * Incompatibilidad Yang (sin esos árboles; las de clan sí). Nombres de sus defectos.
   */
  defectos?: string[];
  tecnicasAldea: { nombre: string; nivel: number }[];
  tecnicasGenerales: { nombre: string; nivel: number }[];
  npcs: NpcParaAprender[];
}

export interface CatalogoAprendizaje {
  /** Árboles con documento propio que se pueden obtener o en los que se avanza. */
  arboles: ArbolDoc[];
  tecnicasAldea: TecnicaSuelta[];
  tecnicasGenerales: TecnicaSuelta[];
}

/** Lo que se aprende: se guarda en la misión y se aplica al aprobar. */
export type ObjetivoAprendizaje =
  | { tipo: "arbol"; documento: string; nombre: string; arbolTipo: TipoArbolAprendizaje; rama: number }
  | { tipo: "rama"; documento: string; arbol: string; rama: number }
  | { tipo: "nivel"; documento: string; arbol: string; rama: number; mejoras: number[]; especialidad?: string | null }
  | { tipo: "especialidad"; documento: string; arbol: string; especialidad: string }
  | { tipo: "tecnica"; clase: "aldea" | "general"; nombre: string; nivel: number; variante?: string | null };

export interface OpcionAprendizaje {
  /** Qué se pide al empezar (sin las mejoras ni la especialidad, que se eligen en el formulario). */
  objetivo: ObjetivoAprendizaje;
  grupo: "Árbol nuevo" | "Rama nueva" | "Nivel de rama" | "Especialidad" | "Técnica de aldea" | "Técnica general";
  titulo: string;
  rango: RangoMision;
  /** Maestro obligatorio (normas 11) y si puede enseñar. */
  maestro: { papel: "maestro_clan" | "titular_pacto"; nombre: string | null } | null;
  /** Por qué no se puede ahora; null si se puede. */
  bloqueo: string | null;
  /** Nivel de rama: mejoras libres que se pueden elegir (posición y nombre). */
  mejorasLibres?: { indice: number; nombre: string }[];
  /** Nivel de rama: cuántas mejoras se eligen. */
  mejorasQueElige?: number;
  /** Nivel de rama: especialidades de la rama entre las que se elige 1 (vacío si no toca ninguna). */
  especialidadesLibres?: string[];
  /** Técnica de aldea o general: variantes que se pueden elegir al aprender este nivel (o ninguna). */
  variantes?: string[];
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ū/g, "uu")
    .replace(/futon/, "fuuton")
    .trim();

function maestroClan(s: SituacionAprendizaje): { nombre: string | null; bloqueo: string | null } {
  const m = s.npcs.filter((n) => n.papel === "maestro_clan" && n.vivo).sort((a, b) => b.vinculo - a.vinculo)[0];
  if (!m) return { nombre: null, bloqueo: "Necesitas a tu maestro de clan (normas 11) y aún no ha salido en la historia." };
  if (m.vinculo < VINCULO_PARA_ENSEÑAR) {
    return { nombre: m.nombre, bloqueo: `${m.nombre} solo te enseña con Vínculo +${VINCULO_PARA_ENSEÑAR} o más; ahora tienes ${m.vinculo} (normas 16.1).` };
  }
  return { nombre: m.nombre, bloqueo: null };
}

/** Normas 11 y 16.1: el titular del pacto enseña el pacto con Vínculo +10 o más. */
function titularPacto(s: SituacionAprendizaje, familia: string): { nombre: string | null; bloqueo: string | null } {
  const t = s.npcs.filter((n) => n.papel === "titular_pacto" && n.vivo && n.pacto && norm(n.pacto) === norm(familia)).sort((a, b) => b.vinculo - a.vinculo)[0];
  if (!t) return { nombre: null, bloqueo: `El pacto de ${familia} solo lo enseña su titular (normas 11), y aún no ha salido en la historia.` };
  if (t.vinculo < VINCULO_PARA_ENSEÑAR) {
    return { nombre: t.nombre, bloqueo: `${t.nombre} solo te enseña con Vínculo +${VINCULO_PARA_ENSEÑAR} o más; ahora tienes ${t.vinculo} (normas 16.1).` };
  }
  return { nombre: t.nombre, bloqueo: null };
}

/** Rango y maestro de una compra en un árbol que ya tiene (normas 11). */
function compraEnArbol(s: SituacionAprendizaje, a: ArbolDelPJ) {
  // Normas 10.1: todas las misiones del Senjutsu son de rango A.
  if (a.tipo === "SENJUTSU") return { rango: RANGO_SENJUTSU, maestro: null, bloqueo: null };
  // Normas 11 (Ivan, 9-12-2026): en un árbol que se tiene desde la creación, la
  // primera compra también es de entrenamiento (E); después, la tabla.
  const rango = rangoAprendizajeArbol(a.compras);
  if (a.tipo !== "CLAN" || a.compras >= MISIONES_CON_MAESTRO_CLAN) return { rango, maestro: null, bloqueo: null };
  const m = maestroClan(s);
  return { rango, maestro: { papel: "maestro_clan" as const, nombre: m.nombre }, bloqueo: m.bloqueo };
}

/**
 * Todo lo que el PJ podría aprender ahora, con su rango y, si no puede, el
 * motivo (app.md 5: «solo lo que el PJ puede aprender por su nivel»).
 */
/** Normas 7: qué le cierran sus defectos de incompatibilidad. */
export function incompatibilidades(s: Pick<SituacionAprendizaje, "defectos">): { elementos: boolean; yin: boolean; yang: boolean } {
  const d = new Set((s.defectos ?? []).map(norm));
  return {
    elementos: d.has(norm("Incompatibilidad Elemental")),
    yin: d.has(norm("Incompatibilidad Yin")),
    yang: d.has(norm("Incompatibilidad Yang")),
  };
}

export function opcionesAprendizaje(s: SituacionAprendizaje, cat: CatalogoAprendizaje): OpcionAprendizaje[] {
  const res: OpcionAprendizaje[] = [];
  const inc = incompatibilidades(s);
  const tiene = (doc: string) => s.arboles.find((a) => a.documento === doc && a.tipo !== "ACADEMIA");
  const elementos = new Set(s.elementos.map(norm));

  // Árboles nuevos: Yin y Yang (no cuentan entre los 5 elementos) y el elemento tirado o elegido (normas 12).
  for (const doc of cat.arboles) {
    if (doc.tipo !== "YIN_YANG" && doc.tipo !== "ELEMENTO") continue;
    if (tiene(doc.documento)) continue;
    if (doc.tipo === "ELEMENTO" && inc.elementos) continue;
    if (doc.tipo === "YIN_YANG" && (norm(doc.documento).includes("yin") ? inc.yin : inc.yang)) continue;
    if (doc.tipo === "ELEMENTO") {
      const n = norm(doc.nombre);
      const tirado = s.elementoPendiente && norm(s.elementoPendiente) === n;
      const elegible = s.eligeElemento.some((e) => norm(e) === n) && !elementos.has(n);
      if (!tirado && !elegible) continue;
    }
    for (const r of doc.ramas) {
      res.push({
        objetivo: { tipo: "arbol", documento: doc.documento, nombre: doc.nombre, arbolTipo: doc.tipo, rama: r.rama },
        grupo: "Árbol nuevo",
        titulo: `${doc.nombre}, empezando por la rama ${r.rama} (${r.nombre})`,
        // Normas 11: la primera misión de un árbol es de puro entrenamiento.
        rango: rangoAprendizajeArbol(0),
        maestro: null,
        bloqueo: null,
      });
    }
  }

  // Pacto de invocación (normas 11): uno solo y permanente; lo enseña su titular con Vínculo +10.
  if (!s.pacto && !s.arboles.some((a) => a.tipo === "INVOCACION")) {
    for (const doc of cat.arboles.filter((d) => d.tipo === "INVOCACION")) {
      const t = titularPacto(s, doc.nombre);
      for (const r of doc.ramas) {
        res.push({
          objetivo: { tipo: "arbol", documento: doc.documento, nombre: doc.nombre, arbolTipo: "INVOCACION", rama: r.rama },
          grupo: "Árbol nuevo",
          titulo: `Pacto de ${doc.nombre}, empezando por la rama ${r.rama} (${r.nombre})`,
          rango: rangoAprendizajeArbol(0),
          maestro: { papel: "titular_pacto", nombre: t.nombre },
          bloqueo: t.bloqueo,
        });
      }
    }
  }

  // Senjutsu (normas 10.1): exige el pacto, nivel 15 o más, y sus misiones son de rango A desde la primera.
  if (!s.arboles.some((a) => a.tipo === "SENJUTSU")) {
    for (const doc of cat.arboles.filter((d) => d.tipo === "SENJUTSU")) {
      for (const r of doc.ramas) {
        res.push({
          objetivo: { tipo: "arbol", documento: doc.documento, nombre: doc.nombre, arbolTipo: "SENJUTSU", rama: r.rama },
          grupo: "Árbol nuevo",
          titulo: `${doc.nombre}, empezando por la rama ${r.rama} (${r.nombre})`,
          rango: RANGO_SENJUTSU,
          maestro: null,
          bloqueo: !s.pacto
            ? "El Senjutsu exige tener un pacto de invocación (normas 10.1)."
            : s.nivelPJ < NIVEL_SENJUTSU
              ? `El Senjutsu exige nivel ${NIVEL_SENJUTSU} o más; tienes nivel ${s.nivelPJ} (normas 10.1).`
              : null,
        });
      }
    }
  }

  // Ramas, niveles y especialidades de los árboles que ya tiene.
  for (const a of s.arboles) {
    // Academia e invocaciones comparten documento entre varios árboles: se busca también por nombre.
    const doc = cat.arboles.find((d) => d.documento === a.documento && ((a.tipo !== "ACADEMIA" && a.tipo !== "INVOCACION") || norm(d.nombre) === norm(a.nombre)));
    if (!doc) continue;
    const compra = compraEnArbol(s, a);
    for (const r of doc.ramas) {
      const activa = a.estado.ramas.find((x) => x.rama === r.rama);
      if (!activa) {
        // Hyouji (HYOU101B): solo los 2 caminos que eligió al crear la ficha.
        const cerrado = r.camino && s.eleccion?.length && !s.eleccion.some((e) => norm(e) === norm(r.camino!));
        res.push({
          objetivo: { tipo: "rama", documento: a.documento, arbol: a.nombre, rama: r.rama },
          grupo: "Rama nueva",
          titulo: `${a.nombre}: rama ${r.rama} (${r.nombre})`,
          ...compra,
          ...(cerrado ? { bloqueo: `Es el camino ${r.camino}, y tú elegiste ${s.eleccion!.join(" y ")} al crear tu ficha.` } : {}),
        });
        continue;
      }
      const tope = motivoNoSubirRama(activa);
      const libres = r.mejoras.map((nombre, indice) => ({ indice, nombre })).filter((m) => !activa.mejoras.includes(m.indice));
      res.push({
        objetivo: { tipo: "nivel", documento: a.documento, arbol: a.nombre, rama: r.rama, mejoras: [] },
        grupo: "Nivel de rama",
        titulo: `${a.nombre}: rama ${r.rama} (${r.nombre})${tope ? "" : ` a nivel ${activa.nivel + 1}`}`,
        ...compra,
        bloqueo:
          tope ? `${tope}.` : compra.bloqueo,
        mejorasLibres: libres,
        mejorasQueElige: mejorasAlSubirRama(activa.mejoras.length, r.mejoras.length),
        especialidadesLibres: especialidadesAlSubirRama(a.estado, r.especialidades, activa.nivel + 1) ? especialidadesLibres(a.estado, r.especialidades) : [],
      });
    }
    // Normas 10 (Ivan, 23-12-2026): subir la rama ya trae su especialidad. Solo se aprende aparte la que
    // le falta a una rama para su nivel: las de academia que empezaron a nivel 2 sin ella.
    for (const r of doc.ramas) {
      const activa = a.estado.ramas.find((x) => x.rama === r.rama);
      if (!activa || !especialidadesQueFaltan(a.estado, r.especialidades, activa.nivel)) continue;
      for (const e of especialidadesLibres(a.estado, r.especialidades)) {
        res.push({
          objetivo: { tipo: "especialidad", documento: a.documento, arbol: a.nombre, especialidad: e },
          grupo: "Especialidad",
          titulo: `${a.nombre}: ${e} (rama ${r.rama})`,
          ...compra,
        });
      }
    }
  }

  // Técnicas de aldea y generales (normas 10.2 y 10.3): nivel 1 al aprenderla y +1 cada vez.
  const tope = Math.min(5, nivelMaxTecnica(s.nivelPJ));
  const sueltas: [TecnicaSuelta[], { nombre: string; nivel: number; variantes?: string[] }[], "aldea" | "general"][] = [
    [cat.tecnicasAldea, s.tecnicasAldea, "aldea"],
    [cat.tecnicasGenerales, s.tecnicasGenerales, "general"],
  ];
  for (const [lista, tenidas, clase] of sueltas) {
    for (const t of lista) {
      const tenida = tenidas.find((x) => norm(x.nombre) === norm(t.nombre));
      const actual = tenida?.nivel ?? 0;
      if (actual >= 5) continue;
      const nivel = actual + 1;
      const sinElemento = t.elemento && !elementos.has(norm(t.elemento));
      // Normas 10.2 (Ivan, 22-12-2026): las elementales de aldea, solo las de los elementos principales. Las ya aprendidas siguen subiendo.
      const noPrincipal = t.elemento && !actual && !!s.principales && !s.principales.some((e) => norm(e) === norm(t.elemento!));
      res.push({
        objetivo: { tipo: "tecnica", clase, nombre: t.nombre, nivel },
        grupo: clase === "aldea" ? "Técnica de aldea" : "Técnica general",
        titulo: `${t.nombre} ${actual ? `a nivel ${nivel}` : "(nivel 1)"}`,
        rango: rangoAprendizajeTecnica(nivel),
        maestro: null,
        // Normas 10.2 y 10.3: una variante al aprender un nivel, entre las que van «desde» ese nivel o uno menor y aún no tiene.
        ...variantesPosibles(t, nivel, tenida?.variantes ?? []),
        bloqueo: noPrincipal
          ? s.principales!.length
            ? `De las elementales de tu aldea solo aprendes las de ${s.principales!.join(" y ")} (normas 10.2).`
            : "Tu clan no tiene afinidad elemental: no aprendes las técnicas elementales de tu aldea (normas 10.2)."
          : sinElemento
          ? inc.elementos
            ? `Exige ${t.elemento}, y la Incompatibilidad Elemental no deja tener elementos (normas 7).`
            : `Exige tener ${t.elemento} (normas 10.2).`
          : nivel > tope
            ? `Con nivel ${s.nivelPJ} una técnica llega como mucho a nivel ${tope} (normas 10).`
            : null,
      });
    }
  }
  return res;
}

/** Normas 12: puede conseguir otro elemento básico (máximo 5) y aún no lo ha tirado. */
export function puedeTirarElemento(s: SituacionAprendizaje): boolean {
  if (incompatibilidades(s).elementos) return false;
  return !s.elementoPendiente && s.eligeElemento.length === 0 && ELEMENTOS_BASICOS.some((e) => ![...s.elementos, ...(s.vetados ?? [])].map(norm).includes(norm(e)));
}

/**
 * Normas 12: el elemento nuevo sale de una tirada aleatoria, primero entre los
 * de la afinidad del clan que aún no tiene y, cuando los tiene todos, entre los
 * demás, salvo los que su clan no puede obtener. Devuelve null si no queda ninguno.
 */
export function tirarElemento(elementos: string[], afinidad: string[], rng?: Aleatorio, vetados: string[] = []): ElementoBasico | null {
  const tiene = new Set([...elementos, ...vetados].map(norm));
  const faltan = ELEMENTOS_BASICOS.filter((e) => !tiene.has(norm(e)));
  if (!faltan.length) return null;
  const deAfinidad = faltan.filter((e) => afinidad.some((a) => norm(a) === norm(e) || norm(a) === "todos"));
  const bolsa = deAfinidad.length ? deAfinidad : faltan;
  return bolsa[tirarDado(Math.max(2, bolsa.length), rng) - 1] ?? bolsa[0]!;
}

/**
 * Comprueba lo pedido contra las opciones: que exista, que no esté bloqueado y,
 * en un nivel de rama, que elija sus mejoras y su especialidad. Devuelve la opción o el motivo.
 */
export function comprobarPedido(opciones: OpcionAprendizaje[], pedido: ObjetivoAprendizaje): OpcionAprendizaje | { motivo: string } {
  const igual = (o: ObjetivoAprendizaje) => {
    if (o.tipo !== pedido.tipo) return false;
    switch (o.tipo) {
      case "arbol":
        return pedido.tipo === "arbol" && o.documento === pedido.documento && o.rama === pedido.rama && (!pedido.nombre || norm(o.nombre) === norm(pedido.nombre));
      case "rama":
        return pedido.tipo === "rama" && o.documento === pedido.documento && norm(o.arbol) === norm(pedido.arbol) && o.rama === pedido.rama;
      case "nivel":
        return pedido.tipo === "nivel" && o.documento === pedido.documento && norm(o.arbol) === norm(pedido.arbol) && o.rama === pedido.rama;
      case "especialidad":
        return pedido.tipo === "especialidad" && norm(o.arbol) === norm(pedido.arbol) && norm(o.especialidad) === norm(pedido.especialidad);
      case "tecnica":
        return pedido.tipo === "tecnica" && o.clase === pedido.clase && norm(o.nombre) === norm(pedido.nombre);
    }
  };
  const op = opciones.find((o) => igual(o.objetivo));
  if (!op) return { motivo: "Eso no está entre lo que tu PJ puede aprender ahora." };
  if (op.bloqueo) return { motivo: op.bloqueo };
  if (pedido.tipo === "nivel") {
    const libres = new Set((op.mejorasLibres ?? []).map((m) => m.indice));
    const elegidas = [...new Set(pedido.mejoras)];
    const toca = op.mejorasQueElige ?? 0;
    if (elegidas.length !== toca || !elegidas.every((i) => libres.has(i))) {
      return { motivo: `Elige ${toca} mejoras libres de esa rama (normas 10).` };
    }
    const opcionesEsp = op.especialidadesLibres ?? [];
    const especialidad = pedido.especialidad ? opcionesEsp.find((e) => norm(e) === norm(pedido.especialidad!)) : undefined;
    if ((opcionesEsp.length || pedido.especialidad) && !especialidad) {
      return { motivo: opcionesEsp.length ? "Elige 1 especialidad de esa rama (normas 10)." : "Ese nivel de rama no da especialidad (normas 10)." };
    }
    return { ...op, objetivo: { ...op.objetivo, mejoras: elegidas, ...(especialidad ? { especialidad } : {}) } as ObjetivoAprendizaje };
  }
  if (pedido.tipo === "tecnica" && pedido.variante) {
    const v = (op.variantes ?? []).find((x) => norm(x) === norm(pedido.variante!));
    if (!v) return { motivo: `Al aprender este nivel no se puede elegir la variante «${pedido.variante}».` };
    return { ...op, objetivo: { ...op.objetivo, variante: v } as ObjetivoAprendizaje };
  }
  return op;
}

/** Árbol guardado en la ficha (datos.arboles), tal como lo usa el resto del código. */
export interface ArbolGuardado {
  arbol: string;
  documento: string;
  ramas: { rama: number; nivel: number; mejoras: { indice: number; nombre: string }[] }[];
  especialidades: string[];
  compras?: number;
  [otro: string]: unknown;
}

export interface FichaAprendizaje {
  arboles: ArbolGuardado[];
  elementos: string[];
  tecnicasAldea: { nombre: string; nivel: number; variantes?: string[] }[];
  tecnicasGenerales: { nombre: string; nivel: number; variantes?: string[] }[];
  elementoPendiente?: string | null;
}

/**
 * Aplica a la ficha lo aprendido al aprobar (normas 11: «la técnica aprendida»)
 * y suma una compra al árbol (salvo las especialidades). `nombresMejoras` da el nombre de cada mejora.
 */
export function aplicarAprendizaje(f: FichaAprendizaje, o: ObjetivoAprendizaje, nombresMejoras: string[] = []): FichaAprendizaje {
  const r: FichaAprendizaje = structuredClone(f);
  const buscar = (doc: string, nombre: string) =>
    r.arboles.find((a) => a.documento === doc && (doc !== "tecnicas-academia" || norm(a.arbol) === norm(nombre)));
  switch (o.tipo) {
    case "arbol": {
      // Normas 10: obtener el árbol da su jutsu base y una rama a nivel 1.
      r.arboles.push({ arbol: o.nombre, documento: o.documento, ramas: [{ rama: o.rama, nivel: NIVEL_RAMA_NUEVA, mejoras: [] }], especialidades: [], compras: 1 });
      if (o.arbolTipo === "ELEMENTO" && !r.elementos.some((e) => norm(e) === norm(o.nombre))) r.elementos.push(o.nombre);
      if (o.arbolTipo === "ELEMENTO") r.elementoPendiente = null;
      break;
    }
    case "rama": {
      const a = buscar(o.documento, o.arbol);
      if (!a) throw new RangeError("El PJ no tiene ese árbol");
      a.ramas.push({ rama: o.rama, nivel: NIVEL_RAMA_NUEVA, mejoras: [] });
      a.compras = (a.compras ?? 0) + 1;
      break;
    }
    case "nivel": {
      const a = buscar(o.documento, o.arbol);
      const rama = a?.ramas.find((x) => x.rama === o.rama);
      if (!a || !rama) throw new RangeError("El PJ no tiene esa rama");
      rama.nivel += 1;
      rama.mejoras.push(...o.mejoras.map((indice) => ({ indice, nombre: nombresMejoras[indice] ?? "" })));
      if (o.especialidad) a.especialidades.push(o.especialidad);
      a.compras = (a.compras ?? 0) + 1;
      break;
    }
    case "especialidad": {
      const a = buscar(o.documento, o.arbol);
      if (!a) throw new RangeError("El PJ no tiene ese árbol");
      // Normas 11 (Ivan, 8-12-2026): aprender una especialidad no cuenta como compra para el rango.
      a.especialidades.push(o.especialidad);
      break;
    }
    case "tecnica": {
      const lista = o.clase === "aldea" ? r.tecnicasAldea : r.tecnicasGenerales;
      const t = lista.find((x) => norm(x.nombre) === norm(o.nombre));
      const variantes = [...(t?.variantes ?? []), ...(o.variante ? [o.variante] : [])];
      if (t) {
        t.nivel = o.nivel;
        if (variantes.length) t.variantes = variantes;
      } else lista.push({ nombre: o.nombre, nivel: o.nivel, ...(variantes.length ? { variantes } : {}) });
      break;
    }
  }
  return r;
}

/** Una línea para el narrador y el jugador: qué se aprende. */
export function textoObjetivo(o: ObjetivoAprendizaje): string {
  switch (o.tipo) {
    case "arbol":
      return `obtener el árbol ${o.nombre} (con su jutsu base y la rama ${o.rama})`;
    case "rama":
      return `la rama ${o.rama} del árbol ${o.arbol}`;
    case "nivel":
      return `un nivel más en la rama ${o.rama} del árbol ${o.arbol}${o.especialidad ? ` (con la especialidad ${o.especialidad})` : ""}`;
    case "especialidad":
      return `la especialidad ${o.especialidad} del árbol ${o.arbol}`;
    case "tecnica":
      return `${o.nombre} a nivel ${o.nivel}${o.variante ? ` (variante ${o.variante})` : ''}`;
  }
}

/** Variantes que se pueden elegir al aprender `nivel` (normas 10.2: «desde nivel N»), sin repetir las aprendidas. */
function variantesPosibles(t: TecnicaSuelta, nivel: number, tenidas: string[]): { variantes?: string[] } {
  const v = (t.variantes ?? []).filter((x) => x.desde <= nivel && !tenidas.some((y) => norm(y) === norm(x.nombre))).map((x) => x.nombre);
  return v.length ? { variantes: v } : {};
}
