/**
 * Combate: la arena metálica de los Jiki (Ivan, 23-12-2026: «vale»). Los números salen de su texto.
 *
 * - Unidades de Satetsu: dos por defecto y una más por cada turno de Sabakuha mientras siga en el
 *   mismo escenario. Cada técnica ocupa las suyas mientras dura; las de un golpe, solo su turno. Si no
 *   quedan libres, se sueltan las técnicas más antiguas; si ni así llegan, no se puede usar.
 * - Sabaku No Yoroi, una forma por lanzamiento: Armadura (para el daño antes que la Vida), Escudo
 *   (muro) y Cúpula; Reparar, 1 de Chakra por punto. Mantenerlo cuesta por cada forma en pie.
 * - Sabaku Kyū encierra (agarres.ts) y Sabaku Sōsō comprime a quien está dentro; Ryūsa Bakuryū
 *   sepulta y Sabaku Taisō comprime a los que sepultó o apresó una técnica de 3 Unidades o más.
 * - Sabaku Bunshin y Sabaku Fuyū: el clon y la plataforma tienen Resistencia; objetivos «clon de X»
 *   y «plataforma de X». Sabaku Tansaku: objetivo marcado, ventaja de Velocidad para esquivar.
 *
 * Decisiones de Claude: cada Unidad de más en la prisión suma 10 a lo que hay que superar; una prisión
 * a la vez; comprimir reutiliza la arena que ya tiene atrapado al rival y no se puede esquivar; dentro
 * de Raijinga se ataca con las Unidades del propio gigante; con más proyectiles de los que da su arena,
 * salen los que pueda; de la ola se sale como de la prisión (Fuerza contra Control de Chakra; Ivan).
 */
import { clonesDe } from "./clones.js";
import { quitarInvocacion } from "./invocaciones.js";
import { presaDe } from "./agarres.js";
import { efectosAlCuerpo, estaInconsciente, liberar, recibir, type ResultadoAtaque } from "./ataque.js";
import { conPendiente, type Combate, type Participante, type TecnicaLanzada } from "./base.js";
import { dañoDe, resistenciaDe } from "./medidores.js";
import { distanciaEntre, noLlega, posicionEntre, rangoDe } from "./posiciones.js";
import { buscarParticipante, normal, valorDe } from "./preparar.js";
import { quitarDelMapa } from "./terreno.js";
import { desactivarMantenida, formulaDe } from "./tecnicas.js";

/** Las que trae todo Jiki. */
export const UNIDADES = 2;
const DETECTA = "JIKI001R";
const TANSAKU = "JIKI101E";
const SABAKUHA = "JIKI102E";
export const YOROI = "JIKI002R";
export const CLON_DE_ARENA = "JIKI201E";
const PLATAFORMA = "JIKI202E";
const RAIJINGA = "JIKI203E";
const KESSHU = "JIKI003R";
export const PRISION = "JIKI301E";
export const OLA = "JIKI302E";
const ESTACAS = "JIKI303E";
const FUERZA_POR_UNIDAD = 10;
const PROYECTILES_POR_UNIDAD = 3;
const TURNOS_MARCADO = 3;
const MARCADO = "Marcado por la arena";

const forma = (v: string | undefined) => normal(v ?? "");
export const esSoso = (id: string, variante?: string) => id === PRISION && /soso/.test(forma(variante));
export const esTaiso = (id: string, variante?: string) => id === OLA && /taiso/.test(forma(variante));
export const esReparar = (id: string, variante?: string) => id === YOROI && /reparar/.test(forma(variante));
/** El Yoroi ocupa Unidades por cada forma. */
const claveDe = (t: { id: string; variante?: string }) => (t.id === YOROI ? `${YOROI}:${forma(t.variante) || "armadura"}` : t.id);

const muroDeYoroi = (c: Combate, p: Participante, clave: string) =>
  (c.mapa?.elementos ?? []).find((e) => e.jutsu?.de === p.nombre && e.jutsu.id === YOROI && e.tipo === (clave.endsWith("cupula") ? "cupula" : "obstaculo"));

/** Los que tiene atrapados con esa técnica. */
const atrapados = (c: Combate, p: Participante, id: string) => c.participantes.filter((q) => !q.escapado && presaDe(q)?.origen === id && presaDe(q)!.lanzador === p.nombre);

const mantiene = (p: Participante, id: string) => p.mantenidas.some((m) => m.id === id);

function sigue(c: Combate, p: Participante, u: { clave: string; turno: number }): boolean {
  if (u.clave.startsWith(YOROI)) {
    if (!mantiene(p, YOROI)) return u.turno === c.turno;
    return u.clave.endsWith("armadura") ? !!p.coraza : c.mapa ? !!muroDeYoroi(c, p, u.clave) : true;
  }
  if (u.clave === CLON_DE_ARENA) return clonesDe(c, p, CLON_DE_ARENA).length > 0;
  if (u.clave === OLA) return u.turno === c.turno || atrapados(c, p, OLA).length > 0;
  if ([DETECTA, SABAKUHA, PLATAFORMA, RAIJINGA, PRISION].includes(u.clave)) return mantiene(p, u.clave);
  return u.turno === c.turno;
}

/** Lo que ocupa cada técnica en este momento. */
const usosDe = (c: Combate, p: Participante) => (p.satetsu?.usos ?? []).filter((u) => sigue(c, p, u));
const totalDe = (p: Participante) => UNIDADES + (p.satetsu?.extra ?? 0);
const suma = (usos: { n: number }[]) => usos.reduce((s, u) => s + u.n, 0);

/** Usa arena metálica: por su árbol o porque ya ha usado una técnica suya. */
const esJiki = (p: Participante) => !!p.satetsu || !!p.deEscena?.some((x) => x.id === "JIKI101B");

/** «Satetsu: 1 de 2 Unidades libres», o null si no es de los suyos. */
export function unidadesLibres(c: Combate, p: Participante): { libres: number; total: number } | null {
  return esJiki(p) ? { libres: Math.max(0, totalDe(p) - suma(usosDe(c, p))), total: totalDe(p) } : null;
}

/** Las Unidades que necesita. `cantidad`: las dedicadas a la prisión, o los proyectiles. */
function necesita(t: { id: string; variante?: string }, cantidad = 1): number {
  if (esReparar(t.id, t.variante)) return 0;
  if (esSoso(t.id, t.variante)) return 2;
  switch (t.id) {
    case PRISION:
      return Math.max(1, cantidad);
    case KESSHU:
      return /proyectil/.test(forma(t.variante)) ? Math.max(1, Math.ceil(cantidad / PROYECTILES_POR_UNIDAD)) : 2;
    case OLA:
      return 3;
    case RAIJINGA:
    case ESTACAS:
      return 5;
    case DETECTA:
    case SABAKUHA:
    case YOROI:
    case CLON_DE_ARENA:
    case PLATAFORMA:
      return 1;
    default:
      return 0;
  }
}

/** Lo que cuenta como libre: lo suyo se sustituye y el gigante presta su arena. */
const ocupadas = (c: Combate, p: Participante, clave: string) =>
  usosDe(c, p).filter((u) => u.clave !== clave && !(u.clave === RAIJINGA && clave !== RAIJINGA));

/** A quiénes comprime: Sōsō, a los de la prisión; Taisō, a los de una técnica de 3 Unidades o más. */
function comprimibles(c: Combate, p: Participante, id: string): Participante[] {
  if (id === PRISION) return atrapados(c, p, PRISION);
  const enPrision = (usosDe(c, p).find((u) => u.clave === PRISION)?.n ?? 0) >= 3 ? atrapados(c, p, PRISION) : [];
  return [...atrapados(c, p, OLA), ...enPrision];
}
/** Tiene a quién comprimir con el Taisō aunque la ola siga en cooldown: son dos técnicas. */
export const puedeTaiso = (c: Combate, p: Participante): boolean => comprimibles(c, p, OLA).length > 0;

/** Por qué no puede usarla ahora, o null. */
export function motivoSatetsu(c: Combate, p: Participante, id: string, variante?: string, cantidad?: number): string | null {
  if (!id.startsWith("JIKI")) return null;
  const t = { id, ...(variante ? { variante } : {}) };
  const total = totalDe(p);
  if (esSoso(id, variante) && !comprimibles(c, p, PRISION).length) return `Sabaku Sōsō comprime a quien ya está en la prisión de ${p.nombre}, y no tiene a nadie: antes, Sabaku Kyū.`;
  if (esTaiso(id, variante) && !puedeTaiso(c, p)) return `Sabaku Taisō comprime a quien ha sepultado la ola de ${p.nombre} o atrapado una técnica suya de 3 Unidades o más, y no hay nadie.`;
  if (esReparar(id, variante) && !dañadas(c, p).length) return `${p.nombre} no tiene ninguna defensa del Sabaku No Yoroi que reparar.`;
  const n = necesita(t, id === KESSHU ? 1 : cantidad);
  if (n > total) return `Necesita ${n} Unidades de Satetsu y ${p.nombre} tiene ${total}${total === UNIDADES ? " (Sabakuha le da una más por cada turno)" : ""}.`;
  if (esSoso(id, variante) || esTaiso(id, variante)) return p.satetsu?.comprimio === c.turno ? `${p.nombre} ya ha comprimido la arena este turno.` : null;
  // Lo que ha lanzado este mismo turno no se deshace: el resto se sustituye.
  const deAhora = suma(ocupadas(c, p, claveDe(t)).filter((u) => u.turno === c.turno));
  return n > total - deAhora ? `${p.nombre} ya usa este turno ${deAhora} de sus ${total} Unidades de Satetsu: le faltan para esta, que necesita ${n}.` : null;
}

/** Deshace lo que ocupaba esas Unidades. */
function soltar(c: Combate, p: Participante, clave: string): void {
  if (clave.startsWith(YOROI)) {
    if (clave.endsWith("armadura")) delete p.coraza;
    else quitarDelMapa(c, (c.mapa?.elementos ?? []).filter((e) => e === muroDeYoroi(c, p, clave)));
  } else if (clave === CLON_DE_ARENA) for (const x of clonesDe(c, p, CLON_DE_ARENA)) quitarInvocacion(c, x);
  else if (clave === OLA) for (const q of atrapados(c, p, OLA)) liberar(q);
  else {
    desactivarMantenida(p, clave);
    for (const q of clave === PRISION ? atrapados(c, p, PRISION) : []) liberar(q);
  }
}

const NOMBRES: Record<string, string> = {
  [DETECTA]: "Sensa Kaibyō", [SABAKUHA]: "Sabakuha", [CLON_DE_ARENA]: "el Sabaku Bunshin", [PLATAFORMA]: "la plataforma", [RAIJINGA]: "Raijinga",
  [PRISION]: "la prisión de arena", [OLA]: "la arena que sepultaba", [`${YOROI}:armadura`]: "la armadura de arena", [`${YOROI}:escudo`]: "el escudo de arena", [`${YOROI}:cupula`]: "la cúpula de arena",
};

/** Al lanzarla: ocupa sus Unidades y hace lo suyo. Va antes de levantar muros y cúpulas. */
export function usarSatetsu(c: Combate | undefined, p: Participante, t: TecnicaLanzada, sostiene: boolean): string[] {
  if (!c || !t.id.startsWith("JIKI") || (!necesita(t) && !esReparar(t.id, t.variante))) return [];
  if (esReparar(t.id, t.variante)) return reparar(c, p, t);
  if (esSoso(t.id, t.variante) || esTaiso(t.id, t.variante)) return comprimir(c, p, t);
  const clave = claveDe(t);
  const notas: string[] = [];
  // Más proyectiles de los que da su arena: salen los que pueda.
  let cantidad = t.unidades ?? 1;
  if (t.id === KESSHU && /proyectil/.test(forma(t.variante))) {
    const hay = Math.max(1, totalDe(p) - suma(ocupadas(c, p, clave).filter((u) => u.turno === c.turno)));
    const pide = Math.max(1, t.proyectiles ?? 0, valorDe(t.efectos, /^de proyectiles$/));
    cantidad = Math.min(pide, hay * PROYECTILES_POR_UNIDAD);
    if (cantidad < pide) {
      t.efectos = t.efectos.map((e) => (/^de proyectiles$/.test(normal(e.tipo).trim()) ? { ...e, valor: cantidad } : e));
      if (t.proyectiles) t.proyectiles = cantidad;
      notas.push(`con su arena salen ${cantidad} proyectiles`);
    }
  }
  const n = necesita(t, cantidad);
  if (t.id === PRISION) soltar(c, p, PRISION);
  for (const u of [...ocupadas(c, p, clave)].sort((a, b) => a.turno - b.turno)) {
    if (suma(ocupadas(c, p, clave)) + n <= totalDe(p) || u.turno === c.turno) break;
    soltar(c, p, u.clave);
    notas.push(`se deshace ${NOMBRES[u.clave] ?? "lo anterior"}, que usaba esa arena`);
  }
  p.satetsu = { ...p.satetsu, extra: p.satetsu?.extra ?? 0, usos: [...usosDe(c, p).filter((u) => u.clave !== clave), { clave, n, turno: c.turno }] };
  if (t.id === PRISION && n > 1) t.efectos = t.efectos.map((e) => (/^de inmovilizacion$/.test(normal(e.tipo).trim()) ? { ...e, valor: (e.valor ?? 0) + FUERZA_POR_UNIDAD * (n - 1) } : e));
  if (clave === `${YOROI}:armadura`) {
    const valor = resistenciaDe(t);
    p.coraza = { valor, entera: valor };
    t.enMapa = true;
    notas.push(`armadura de arena con ${valor} de Resistencia: para el daño antes que la Vida, y mientras aguante no entran los efectos`);
  }
  if (t.id === PLATAFORMA && sostiene) p.plataforma = valorDe(t.efectos, /^de resistencia de la plataforma$/);
  return [`Satetsu: usa ${n} de sus ${totalDe(p)} Unidades${notas.length ? `; ${notas.join("; ")}` : ""}`];
}

// ---- Sabaku No Yoroi ----

/** Sus formas en pie. */
const formasEnPie = (c: Combate, p: Participante) => usosDe(c, p).filter((u) => u.clave.startsWith(YOROI)).length;

/** Mantener el Yoroi cuesta por cada forma; sin ninguna, se deja de mantener. */
export function cuidarYoroi(c: Combate | undefined, p: Participante, uno?: number): void {
  const m = p.mantenidas.find((x) => x.id === YOROI);
  if (!m) {
    delete p.coraza;
    return;
  }
  if (!c) return;
  if (uno !== undefined) m.porForma = uno;
  const n = formasEnPie(c, p);
  if (n) m.porTurno = (m.porForma ?? m.porTurno) * n;
  else desactivarMantenida(p, YOROI);
}

/** Lo que le falta a cada defensa, la más dañada primero. */
function dañadas(c: Combate, p: Participante): { falta: number; nombre: string; suma: (n: number) => void }[] {
  if (!mantiene(p, YOROI)) return [];
  const k = p.coraza;
  const muros = (c.mapa?.elementos ?? []).filter((e) => e.jutsu?.de === p.nombre && e.jutsu.id === YOROI);
  return [
    ...(k ? [{ falta: k.entera - k.valor, nombre: "la armadura", suma: (n: number) => void (k.valor += n) }] : []),
    ...muros.map((e) => ({ falta: e.jutsu!.entera! - e.jutsu!.resistencia!, nombre: e.nombre, suma: (n: number) => void (e.jutsu!.resistencia! += n) })),
  ]
    .filter((x) => x.falta > 0)
    .sort((a, b) => b.falta - a.falta);
}

/** Chakra de reparar: 1 por punto, sin pasar de lo que falta ni del Chakra que tiene. */
export const costeDeReparar = (c: Combate, p: Participante, cantidad?: number): number =>
  Math.min(dañadas(c, p).reduce((s, x) => s + x.falta, 0), Math.max(0, p.chakra - 1), cantidad ?? Infinity);

function reparar(c: Combate, p: Participante, t: TecnicaLanzada): string[] {
  let queda = t.unidades ?? 0;
  const hechas = dañadas(c, p).flatMap((x) => {
    const n = Math.min(queda, x.falta);
    queda -= n;
    if (n) x.suma(n);
    return n ? [`${x.nombre} recupera ${n} de Resistencia`] : [];
  });
  t.efectos = [];
  return hechas;
}

/** La armadura para el daño antes que la Vida; si lo para todo, no entran los efectos. */
export function pararConArena(p: Participante, daño: number, rompe = 0): { daño: number; frase: string } | null {
  const k = p.coraza;
  if (!k || daño <= 0 || !mantiene(p, YOROI)) return null;
  const para = Math.min(k.valor, daño);
  k.valor -= para + rompe;
  if (k.valor <= 0) delete p.coraza;
  return { daño: daño - para, frase: `La armadura de arena para ${para} de daño${p.coraza ? ` (le quedan ${k.valor} de Resistencia)` : " y se quiebra"}${daño > para ? `; pasan ${daño - para}` : ""}` };
}

// ---- Sabaku Sōsō y Sabaku Taisō ----

/** Comprime a los que tiene atrapados: Lesión, sin comparativa ni defensa. */
function comprimir(c: Combate, p: Participante, t: TecnicaLanzada): string[] {
  const efectos = t.efectos;
  // Ya está hecho: no queda como ataque pendiente.
  t.efectos = [];
  p.satetsu = { extra: 0, usos: [], ...p.satetsu, comprimio: c.turno };
  return comprimibles(c, p, t.id).map((q) => {
    // De uno en uno, cada cual con sus resistencias.
    const r = recibir(q, dañoDe({ ...t, efectos }), efectosAlCuerpo(efectos, t.id), { ...t, efectos });
    const e = r.efectos.map((x) => `${x.nombre}${x.nivel ? ` ${x.nivel}` : ""} [${x.valor}]`).join(", ");
    return `${t.nombre}${t.variante ? ` (${t.variante})` : ""} comprime a ${q.nombre}: ${e || "no le hace nada"} (${r.vidaReceptor} PV)${r.inconsciente ? "; queda inconsciente" : ""}${r.muerte ? "; ya estaba a 0 PV: muere (normas 13.2)" : ""}`;
  });
}

// ---- Prisión, plataforma y marca ----

/** La prisión se abre si quien la sostiene cae o deja de mantenerla. */
export function soltarPrisiones(c: Combate): string[] {
  return c.participantes.flatMap((q) => {
    const e = presaDe(q);
    const a = e && [PRISION, OLA].includes(e.origen!) ? buscarParticipante(c, e.lanzador ?? "") : undefined;
    if (!e || !a || (!a.escapado && !estaInconsciente(a) && (e.origen === OLA || mantiene(a, PRISION)))) return [];
    liberar(q);
    return [`La arena de ${a.nombre} se suelta: ${q.nombre} queda libre.`];
  });
}

/** «plataforma de X». */
export function objetivoPlataforma(c: Combate, nombre: string): Participante | null {
  const de = /^(?:la\s+)?plataforma\s+de\s+(.+)$/i.exec(nombre.trim())?.[1];
  const p = de ? buscarParticipante(c, de.trim()) : undefined;
  return p?.plataforma && mantiene(p, PLATAFORMA) ? p : null;
}

export function atacarPlataforma(c: Combate, nombreAtacante: string, p: Participante, opciones: { tecnica?: string; respuesta?: string }): ResultadoAtaque | { motivo: string } {
  const a = buscarParticipante(c, nombreAtacante);
  if (!a) return { motivo: `«${nombreAtacante}» no está en el combate.` };
  return conPendiente<ResultadoAtaque>(c, a, p, opciones, () => {
    const t = a.ultima;
    if (!t) return { motivo: `${a.nombre} no ha lanzado ninguna técnica: primero usar_tecnica o tecnica_npc.` };
    const nada = { daño: 0, receptor: null, efectos: [] };
    const lejos = noLlega(c, a, p, t, posicionEntre(c, a, p));
    if (lejos) return { resumen: lejos, ...nada };
    const daño = dañoDe(t);
    p.plataforma = Math.max(0, p.plataforma! - daño);
    if (p.plataforma > 0) return { resumen: `${t.nombre} golpea la plataforma de ${p.nombre} con ${daño} de daño: le quedan ${p.plataforma} de Resistencia.`, ...nada };
    desactivarMantenida(p, PLATAFORMA);
    delete p.plataforma;
    return { resumen: `${t.nombre} golpea la plataforma de ${p.nombre} con ${daño} de daño: se deshace y ${p.nombre} vuelve al suelo.`, ...nada };
  });
}

/** Sabaku Tansaku: la técnica con Satetsu que le ha dado lo deja marcado. */
export function marcarConArena(atq: Participante, obj: Participante, t: TecnicaLanzada, r: ResultadoAtaque): string | null {
  if (!t.id.startsWith("JIKI") || r.receptor !== obj.nombre || !atq.especialidades?.includes(TANSAKU)) return null;
  obj.efectos = obj.efectos.filter((e) => !(e.nombre === MARCADO && e.lanzador === atq.nombre));
  obj.efectos.push({ nombre: MARCADO, valor: 1, nivel: null, turnos: TURNOS_MARCADO, origen: TANSAKU, tecnica: "Sabaku Tansaku", lanzador: atq.nombre });
  return `${obj.nombre} queda marcado por la arena de ${atq.nombre} ${TURNOS_MARCADO} turnos: sabe dónde está y sus técnicas con Satetsu le llegan más rápido.`;
}
export const marcadoPor = (atq: Participante, obj: Participante, t: TecnicaLanzada): boolean =>
  t.id.startsWith("JIKI") && obj.efectos.some((e) => e.nombre === MARCADO && e.lanzador === atq.nombre);

/** Sensa Kaibyō solo nota lo que hay dentro de su campo. */
export function fueraDelCampo(busca: Participante, oculto: Participante | undefined, id: string): boolean {
  const m = id === DETECTA ? busca.mantenidas.find((x) => x.id === DETECTA) : undefined;
  if (!m || !oculto?.pos || !busca.pos) return false;
  const campo = rangoDe({ id: DETECTA, nombre: m.nombre, naturaleza: "", nivel: m.nivel ?? 1, efectos: m.efectos ?? [] }) || formulaDe(busca, "MCCKx5");
  return distanciaEntre(busca.pos, oculto.pos) > campo + 0.05;
}

// ---- Cierre del turno ----

/** Antes de cobrar lo mantenido: lo que ya no sostiene nada y lo que cuesta el Yoroi. */
export function arenaAntesDeCobrar(c: Combate): string[] {
  const avisos = soltarPrisiones(c);
  for (const p of c.participantes) {
    if (mantiene(p, PRISION) && !atrapados(c, p, PRISION).length) {
      desactivarMantenida(p, PRISION);
      avisos.push(`La prisión de arena de ${p.nombre} no tiene a nadie dentro: se deshace.`);
    }
    cuidarYoroi(c, p);
    if (p.plataforma !== undefined && !mantiene(p, PLATAFORMA)) delete p.plataforma;
  }
  return avisos;
}

/** Tras cobrarlo: Sabakuha saca una Unidad más del suelo. */
export function satetsuAlFinal(c: Combate): string[] {
  return [...soltarPrisiones(c), ...c.participantes.flatMap((p) => {
    if (!p.satetsu) return [];
    const mas = mantiene(p, SABAKUHA) ? 1 : 0;
    p.satetsu = { extra: p.satetsu.extra + mas, usos: usosDe(c, p) };
    return mas ? [`Sabakuha: ${p.nombre} tiene ya ${totalDe(p)} Unidades de Satetsu.`] : [];
  })];
}

/** Al cambiar de escenario se queda allí la que sacó del suelo. */
export function dejarSatetsu(c: Combate): void {
  for (const p of c.participantes) if (p.satetsu) p.satetsu = { ...p.satetsu, extra: 0 };
}

/** Lo que el mapa dibuja: la prisión, como una burbuja de arena. */
export const prisionesDe = (c: Combate): { nombre: string; x: number; y: number; radio: number; de: string }[] =>
  c.participantes.flatMap((q) => {
    const e = q.escapado ? undefined : presaDe(q);
    return e?.origen === PRISION && q.pos ? [{ nombre: `${e.tecnica} de ${e.lanzador}`, x: q.pos.x, y: q.pos.y, radio: 1, de: e.lanzador! }] : [];
  });
