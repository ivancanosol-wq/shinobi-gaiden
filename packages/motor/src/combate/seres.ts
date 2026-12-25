/**
 * Combate: seres que crea una técnica de clan de NPC (Ivan, 22-12-2026: «está bien todo»): los Doki de
 * Shiin, el león, el dragón y los gigantes de tinta de Emaki, la bestia y el dragón Kujaku y las
 * serpientes Aokuchinawa. Luchan en el bando de quien los crea, en el mapa: la Resistencia de su texto
 * es su Vida, gastan la acción y el Chakra del usuario y llevan su Velocidad si el texto no da otra.
 * Atacan con la herramienta invocacion («atacar» y `ataque`: takku, kui, ken…); los Doki, con sus
 * técnicas (SHII301E y SHII303E, lanzadas por el Doki).
 * - Kujaku Myōhō, Youkai (KUJA303E): si el usuario cae, un ente igual a él con el Chakra que selló, que
 *   también es su Vida, y solo técnicas Kujaku.
 *
 * - Kusari Hebi (KUSA203E), Senshi No Neko (INGT001R), Chiouken (INMU001R) y Ōkami No Mure (INLO102E); Ivan, 24-12-2026.
 *
 * Decisiones de Claude: el guerrero de Senshi No Neko pega con su propio Control de Chakra (−10); los murciélagos de
 * Chiouken llevan la mitad de la Vida de su tamaño (20 % cada mediano; el grande, su 70 % entero) y su Velocidad y
 * Sigilo de la tabla; ninguno de los dos cuesta mantenerlo, porque la técnica no lo dice; los lobos se ven como lobos
 * en el mapa, aunque tomen la apariencia de quien los llama; aplastar de Kusari Hebi inmoviliza 1 turno. La bestia Kemono aguanta un golpe y el dragón Kujaku tres (cae con el cuarto);
 * la bestia Gou tiene además [CCKx1] de Vida; los seres pegan a 2 m; lo que crean las mejoras de Daño y
 * de Resistencia de su rama va a sus ataques y a su Vida; solo cabe un ser de cada técnica a la vez,
 * salvo dos leones («máximo 2») y dos serpientes («hasta 2»).
 */
import { METROS_CUERPO } from "../alcances.js";
import { efectosDe, type EfectoCalculado } from "../pasivas.js";
import { gastarAccion } from "./acciones.js";
import { SOLIDOS } from "./clones.js";
import { MOVIMIENTOS } from "./plan.js";
import { estaInconsciente } from "./ataque.js";
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { ID_ESQUIVA } from "./base.js";
import { ID_INVOCACION, quienPaga, quitarInvocacion } from "./invocaciones.js";
import { distanciaPlana, type Punto } from "./posiciones.js";
import { atributosEnCombate, buscarParticipante, delBandoPJ, motivoInmovilizado, normal, nuevoParticipante, sumarBonos, valorDe } from "./preparar.js";
import { encimaDe } from "./ruta.js";
import { pagarChakra } from "./senjutsu.js";
import { desactivarMantenida, registrarTecnica } from "./tecnicas.js";

const DOKI = "SHII003R";
const ORDENES_DOKI = "SHII301E";
const GENBUSOU = "SHII302E";
const MAKYOU = "SHII303E";
const KUJAKU_BESTIA = "KUJA003R";
const KUJAKU_DRAGON = "KUJA302E";
const YOUKAI = "KUJA303E";
const LEON = "EMAK002R";
const DRAGON_TINTA = "EMAK003R";
const GIGANTES = "EMAK301E";
const HALCON = "EMAK103E";
const RESISTENCIA_GENBUSOU = "Resistencia de Genbusou Kyoku";
/** Metros por segundo de lo que «vuela hasta 30 m» en un turno. */
const VUELO = 10;

interface Orden {
  /** Lo que hace, con las fórmulas de siempre. */
  efecto: string;
  /** Para un ataque directo contra su dueño, como un choque. */
  escudo?: true;
  /** Solo moverse: vuela hasta 30 m este turno. */
  vuela?: true;
}
interface Ser {
  nombres: string[];
  /** Vida: la Resistencia de su texto; uno por nombre, o el mismo para todos. */
  vida: string[];
  /** Vida: tanto por ciento de la máxima de su dueño. */
  vidaPct?: number;
  /** Lo que resta a los atributos de su dueño. */
  menosAtributos?: number;
  /** Lo que resta a su Velocidad y su Sigilo, o a su Velocidad y su Destreza. */
  cambia?: { velocidad?: string; sigilo?: string; DES?: string };
  /** Turnos que dura, contando el que aparece. */
  turnos?: number;
  /** Su Vida cuenta golpes, no puntos. */
  porGolpes?: true;
  /** Control de Chakra de más. */
  cck?: number;
  vuela?: true;
  /** Lo más lejos que va de su dueño. */
  hasta?: number;
  /** Seres de esta técnica a la vez. */
  maximo?: number;
  /** Órdenes por turno; `extra`, el Chakra de una más. */
  porTurno?: { ordenes: number; extra?: number };
  /** Inmune a armas arrojadizas sin chakra. */
  sinArrojadizas?: true;
  /** Técnicas que lanza él, con su nombre como variante si la tiene. */
  tecnicas?: string[];
  /** Acciones suyas por turno, y su propio Chakra; sin ellas gasta lo de su dueño. */
  acciones?: number;
  /** Atributos, cuerpo, Vida y Chakra: la mitad de los de su dueño. */
  mitad?: true;
  /** De cada uno, por nombre de ser («*» para todos). */
  ordenes?: Record<string, Record<string, Orden>>;
}

const KEMONO = (extra = ""): Record<string, Orden> => ({
  takku: { efecto: `[CCKx1] de Daño - 20 de Empuje${extra}` },
  hitto: { efecto: `[CCKx1] de Daño - [MCCKx2] de Sangrado 2 turnos${extra}` },
  kamu: { efecto: `[MCCKx2] de Daño por Turno 2 turnos - 0 de Inmovilización 2 turnos${extra}` },
});
const SERES: Record<string, Ser> = {
  [DOKI]: { nombres: ["Mizaru", "Kikazaru", "Iwazaru"], vida: ["CCKx1"], tecnicas: [ORDENES_DOKI, MAKYOU] },
  [LEON]: { nombres: ["León de tinta"], vida: ["CCKx1"], turnos: 5, hasta: 25, maximo: 2, ordenes: { "*": { golpe: { efecto: "[CCKx1] de Daño" } } } },
  [DRAGON_TINTA]: {
    nombres: ["Dragón de tinta"],
    vida: ["140"],
    turnos: 6,
    vuela: true,
    ordenes: { "*": { kui: { efecto: "[CCKx1] de Daño - [MCCKx1] de Sangrado 5 turnos" }, enge: { efecto: "[CCKx1] de Daño - 20 de Empuje" } } },
  },
  [GIGANTES]: {
    nombres: ["Angyo", "Ungyo"],
    vida: ["CCKx1,5", "CCKx1"],
    turnos: 3,
    ordenes: { "*": { ken: { efecto: "[CCKx1] de Daño" } }, Angyo: { fuusa: { efecto: "[CCKx1] de Resistencia", escudo: true } } },
  },
  [`${KUJAKU_BESTIA}:kemono`]: { nombres: ["Bestia Kujaku"], vida: ["1"], porGolpes: true, porTurno: { ordenes: 1 }, sinArrojadizas: true, ordenes: { "*": KEMONO() } },
  [`${KUJAKU_BESTIA}:gou`]: { nombres: ["Bestia Kujaku Gou"], vida: ["CCKx1"], cck: 10, porTurno: { ordenes: 1 }, sinArrojadizas: true, ordenes: { "*": KEMONO(" - [MCCKx1] de Daño") } },
  [KUJAKU_DRAGON]: {
    nombres: ["Dragón Kujaku"],
    vida: ["4"],
    porGolpes: true,
    porTurno: { ordenes: 1, extra: 65 },
    ordenes: { "*": { gekiryuu: { efecto: "[CCKx2] de Daño - 10 de Radio - 10 de Rango" }, zan: { efecto: "[CCKx1] de Daño - [CCK/2] de Daño" }, tsubasa: { efecto: "", vuela: true } } },
  },
  // Shishi Dojo (Doton: Tenkkenro a nivel 5; Ivan, 23-12-2026): «una acción propia y 3 de movimiento», «las técnicas de
  // academia de taijutsu y defensivas» y «todo entre 2» de lo del usuario. Los 3 turnos se le propusieron y no los cambió.
  "SUNDOT:shishi dojo": { nombres: [1, 2, 3, 4, 5].map((n) => `Guerrero ${n}`), vida: [], mitad: true, turnos: 3, acciones: 1, tecnicas: ["TAIJ001R", "TAIJ002R", "TAIJ003R", "DEFE001R", "DEFE002R", "DEFE003R"] },
  KUSA203E: {
    nombres: ["Serpiente de cadenas"],
    vida: ["CCKx2"],
    cambia: { velocidad: "-MDESx1" },
    ordenes: { "*": { cola: { efecto: "[CCKx1] de Daño" }, mordisco: { efecto: "[CCKx1] de Daño" }, aplastar: { efecto: "[CCKx1] de Daño - Inmovilización de 3 segundos" } } },
  },
  INGT001R: { nombres: ["Gato guerrero"], vida: ["MCCKx2"], menosAtributos: 10, ordenes: { "*": { katana: { efecto: "[CCKx1] de Daño" } } } },
  "INMU001R:dos medianos": { nombres: ["Quiróptero", "Quiróptero 2"], vida: [], vidaPct: 20, vuela: true, cambia: { sigilo: "1" }, ordenes: { "*": { garra: { efecto: "[MFUEx2] de Daño" }, mordisco: { efecto: "[MFUEx2] de Daño" } } } },
  "INMU001R:quiroptero mayor": { nombres: ["Quiróptero mayor"], vida: [], vidaPct: 70, vuela: true, cambia: { velocidad: "-2", sigilo: "-3" }, ordenes: { "*": { picado: { efecto: "[MFUEx3] de Daño" }, garra: { efecto: "[MFUEx3] de Daño" } } } },
  INLO102E: {
    nombres: [1, 2, 3, 4, 5, 6].map((n) => `Lobo ${n}`),
    vida: ["1"],
    porGolpes: true,
    turnos: 4,
    cambia: { velocidad: "-MDESx2", DES: "-MDESx2" },
    ordenes: { "*": { golpe: { efecto: "[CCK/4] de Daño" }, mordisco: { efecto: "[CCK/4] de Daño" } } },
  },
  NAGA202E: { nombres: ["Aokuchinawa"], vida: ["CCKx1"], maximo: 2, ordenes: { "*": { mordisco: { efecto: "[CCKx1,5] de Daño - [MCCKx1] de Reducción de Velocidad, Destreza y Sigilo" } } } },
};

const serDe = (t: Pick<TecnicaLanzada, "id" | "variante">): Ser | undefined => SERES[t.id] ?? SERES[`${t.id}:${normal(t.variante ?? "").trim()}`];
export const creaSeres = (id: string): boolean => Object.keys(SERES).some((k) => k.split(":")[0] === id);
/** Los que tiene en el campo, de una técnica o de todas. */
const suyos = (c: Combate | undefined, p: Participante, id?: string) => (c?.participantes ?? []).filter((x) => x.invocador === p.nombre && x.vida > 0 && x.invocacion?.ser && (!id || x.invocacion.ser.id === id));
const dokiDe = (c: Combate | undefined, p: Participante) => suyos(c, p, DOKI);

/** Lo que piden estas técnicas antes de lanzarlas (`p` es quien la lanza: el usuario o su Doki), o null. */
export function motivoSer(c: Combate, p: Participante, id: string, variante?: string): string | null {
  const v = normal(variante ?? "").trim();
  if (id === ORDENES_DOKI || id === MAKYOU) {
    if (p.invocacion?.ser?.id !== DOKI) return `La lanza el Doki, no ${p.nombre}: pasa su nombre (${dokiDe(c, p).map((x) => x.nombre).join(", ") || "antes hay que invocarlos con SHII003R"}) en «npc». Gasta la acción y el Chakra de quien los invocó.`;
    return id === ORDENES_DOKI && v !== normal(p.invocacion.ser.clase) ? `${p.nombre} solo hace lo suyo: variante «${p.invocacion.ser.clase}».` : null;
  }
  if (id === GENBUSOU && !dokiDe(c, p).length) return `Genbusou Kyoku refuerza a los Doki y ${p.nombre} no tiene ninguno en el campo.`;
  const gigantes = motivoGigantes(c, p);
  if (gigantes && (creaSeres(id) || SOLIDOS[id] || /^EMAK/.test(id))) return gigantes;
  if (id === GIGANTES) {
    const otro = c.participantes.find((x) => x.invocador === p.nombre && x.vida > 0);
    const halcon = p.mantenidas.find((m) => m.id === HALCON);
    if (otro || p.clones || halcon) return `Con Chousin Giga ${p.nombre} no puede tener otra invocación, clon ni ser de tinta: tiene ${otro?.nombre ?? halcon?.nombre ?? `los clones de ${p.clones!.tecnica}`}.`;
  }
  if (id === DRAGON_TINTA && (p.mantenidas.some((m) => m.id === HALCON) || suyos(c, p, LEON).length)) return `El dragón de tinta no se puede crear con el halcón gigante o el león en el campo.`;
  if (id === KUJAKU_BESTIA && v === "gou" && !suyos(c, p, KUJAKU_BESTIA).some((x) => x.invocacion!.ser!.clase === "Bestia Kujaku")) return `Gou exige tener antes la bestia Kemono activa.`;
  const s = serDe({ id, variante });
  if (!s || v === "gou") return null;
  const hay = suyos(c, p, id).length;
  return hay >= (s.maximo ?? 1) ? `${p.nombre} ya tiene ${hay > 1 ? `${hay} seres` : "un ser"} de esa técnica en el campo.` : null;
}

/** «No puede tener otra invocación, clon ni ser de tinta» mientras duren los gigantes. */
export const motivoGigantes = (c: Combate, p: Participante): string | null =>
  suyos(c, p, GIGANTES).length ? `Mientras duren Angyo y Ungyo, ${p.nombre} no puede tener otra invocación, clon ni ser de tinta.` : null;

const unValor = (formula: string, p: Participante) => efectosDe(`[${formula}] de Vida`, atributosEnCombate(p), 1)[0]?.valor ?? Number(formula);

/** Un hueco libre alrededor de su dueño, a 1 m. */
export function sitioJunto(c: Combate, p: Participante, i: number): Punto | undefined {
  if (!p.pos) return undefined;
  const g = (i * Math.PI) / 2;
  return encimaDe(c.mapa?.elementos ?? [], { x: p.pos.x + Math.round(Math.cos(g)), y: p.pos.y + Math.round(Math.sin(g)) });
}

const mitad = (n: number) => Math.max(1, Math.floor(n / 2));
/** Shishi Dojo: la mitad de lo que tiene quien los levanta, hacia abajo. */
function partirPorDos(x: Participante, p: Participante): void {
  const atr = p.atributos;
  x.atributos = { ...atr, FUE: mitad(atr.FUE), DES: mitad(atr.DES), CCK: mitad(atr.CCK), INT: mitad(atr.INT) };
  for (const k of Object.keys(x.cuerpo) as (keyof typeof x.cuerpo)[]) x.cuerpo[k] = x.cuerpoActual[k] = mitad(p.cuerpo[k]);
  x.vida = x.vidaMax = mitad(p.vidaMax);
  x.chakra = x.chakraMax = mitad(p.chakraMax);
}

const menosTodo = <T extends object>(o: T, n: number): T => (n ? (Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === "number" ? Math.max(1, v - n) : v])) as T) : o);
/** Su Velocidad, su Sigilo y su Destreza, si su texto o su tabla los cambia. */
function cambiarSer(x: Participante, p: Participante, s: Ser): void {
  const n = (f: string | undefined) => (f ? (f.startsWith("-") ? -unValor(f.slice(1), p) : unValor(f, p)) : 0);
  for (const k of ["velocidad", "sigilo"] as const) x.cuerpo[k] = x.cuerpoActual[k] = Math.max(1, x.cuerpo[k] + n(s.cambia?.[k]));
  x.atributos.DES = Math.max(1, x.atributos.DES + n(s.cambia?.DES));
}

/** Al lanzar la técnica: entran en el combate. */
export function crearSeres(c: Combate | undefined, p: Participante, t: TecnicaLanzada, mantenida: boolean, aliados?: Participante[]): string[] {
  if (t.id === YOUKAI) {
    p.sello = { valor: t.coste ?? 0, tecnica: t.nombre };
    return [`${p.nombre} deja sellados ${p.sello.valor} de Chakra en el suelo: si cae inconsciente, sale un ente igual a él con ese Chakra como Vida`];
  }
  const s = serDe(t);
  if (!c || !s) return [...dejarDeTocar(c, p, t), ...reforzarDoki(c, p, t, mantenida), ...protegerConDoki(c, p, t, aliados)];
  const notas = dejarDeTocar(c, p, t);
  if (t.id === KUJAKU_BESTIA) for (const x of suyos(c, p, t.id)) quitarInvocacion(c, x);
  // Mejoras de su rama: la Resistencia, a su Vida; el Daño y los demás efectos, a sus golpes.
  // Lo que las mejoras de una invocación llaman «del guerrero» o «de la invocación» es del ser.
  for (const e of t.efectos) e.tipo = e.tipo.replace(/ (del guerrero|de la invocaci[oó]n)$/i, "");
  const masVida = valorDe(t.efectos, /^de resistencia$/);
  const extra = t.efectos.filter((e): e is EfectoCalculado => e.valor !== null && !/ del ser$|^%|vida a la invocacion|^de (rango|alcance|radio|velocidad|resistencia)$/.test(normal(e.tipo).trim()));
  const cuantos = Math.min(t.golpes ?? 1, (s.maximo ?? 1) - suyos(c, p, t.id).length);
  const nombres = s.nombres.length > 1 ? s.nombres : Array.from({ length: Math.max(1, cuantos) }, () => s.nombres[0]!);
  const atr = atributosEnCombate(p);
  const nuevos: Participante[] = [];
  nombres.forEach((clase, i) => {
    let nombre = clase;
    for (let n = 2; buscarParticipante(c, nombre); n++) nombre = `${clase} ${n}`;
    const base = { ...p.atributos, ...atr, CCK: atr.CCK + (s.cck ?? 0) };
    const x = nuevoParticipante({ nombre, atributos: menosTodo(base, s.menosAtributos ?? 0), cuerpo: { ...p.cuerpo } });
    cambiarSer(x, p, s);
    x.vida = x.vidaMax = (s.mitad ? 0 : s.vidaPct ? Math.max(1, Math.floor((p.vidaMax * s.vidaPct) / 100)) : unValor(s.vida[i] ?? s.vida[0]!, p)) + (s.porGolpes ? 0 : masVida);
    x.chakra = x.chakraMax = 0;
    if (s.mitad) partirPorDos(x, p);
    x.invocador = p.nombre;
    x.invocacion = {
      familia: t.nombre,
      tamano: null,
      arboles: [],
      ser: { id: t.id, clase, mantenida, ...(t.variante ? { variante: t.variante } : {}), ...(extra.length ? { extra } : {}) },
      ...(s.turnos ? { turnos: s.turnos } : {}),
      ...(s.porGolpes ? { porGolpes: true } : {}),
      ...(s.vuela ? { vuela: true, ...(s.vidaPct ? {} : { metros: VUELO }) } : {}),
      ...(s.hasta ? { hasta: s.hasta } : {}),
      ...(s.sinArrojadizas ? { sinArrojadizas: true } : {}),
      ...(s.tecnicas ? { tecnicas: s.tecnicas } : {}),
      ...(s.acciones ? { acciones: s.acciones } : {}),
      ...(s.ordenes ? { ordenes: Object.keys(ordenesDe(s, clase)) } : {}),
    };
    const pos = sitioJunto(c, p, suyos(c, p).length);
    if (pos) x.pos = pos;
    p.mantenidas.push({ id: ID_INVOCACION(nombre), nombre: `Ser: ${nombre}`, porTurno: 0 });
    c.participantes.push(x);
    nuevos.push(x);
  });
  t.efectos = [];
  delete t.golpes;
  delete t.mejoraDaño;
  const x = nuevos[0]!;
  const vida = nuevos.map((n) => `${n.nombre} (${s.porGolpes ? (n.vida === 1 ? "aguanta un golpe" : `aguanta ${n.vida - 1} golpes`) : `${n.vida} PV`})`).join(", ");
  const como = x.invocacion!.ordenes ? `atacan con invocacion «atacar» y ataque: ${[...new Set(nuevos.flatMap((n) => n.invocacion!.ordenes!))].join(", ")}` : `actúan con tecnica_npc y su nombre: ${s.tecnicas!.join(", ")}`;
  return [...notas, `${t.nombre}: ${vida} en el bando de ${p.nombre}${s.turnos ? `, ${s.turnos} turnos` : ""}; ${como}. ${s.acciones ? `Cada uno tiene ${s.acciones} acción y ${MOVIMIENTOS} de movimiento, y la mitad de los atributos, el cuerpo, la Vida y el Chakra` : "Gastan la acción y el Chakra"} de ${p.nombre}`];
}

const ordenesDe = (s: Ser, clase: string): Record<string, Orden> => ({ ...s.ordenes?.["*"], ...s.ordenes?.[clase] });

// ---- Los Doki y su flauta ----

/** «El usuario no puede dejar de tocarla»: cualquier otra cosa que haga, salvo esquivar, la corta. */
function dejarDeTocar(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  if (!c || t.id === GENBUSOU || t.id === ID_ESQUIVA || !p.mantenidas.some((m) => m.id === GENBUSOU)) return [];
  desactivarMantenida(p, GENBUSOU);
  for (const x of dokiDe(c, p)) {
    for (const e of x.efectos.filter((e) => e.origen === GENBUSOU)) quitarGenbusou(x, e.nombre, e.valor);
    x.efectos = x.efectos.filter((e) => e.origen !== GENBUSOU);
  }
  return [`${p.nombre} deja de tocar para usar ${t.nombre}: se acaba Genbusou Kyoku`];
}

/** Genbusou Kyoku: además del Daño (bono de siempre), más Resistencia, que es Vida. */
function reforzarDoki(c: Combate | undefined, p: Participante, t: TecnicaLanzada, mantenida: boolean): string[] {
  if (t.id !== GENBUSOU || !mantenida) return [];
  const mas = valorDe(t.efectos, /^de resistencia de los doki$/);
  const a = dokiDe(c, p).filter((x) => !x.efectos.some((e) => e.nombre === RESISTENCIA_GENBUSOU));
  for (const x of a) {
    x.vidaMax += mas;
    x.vida += mas;
    x.efectos.push({ nombre: RESISTENCIA_GENBUSOU, valor: mas, nivel: null, turnos: null, origen: t.id, tecnica: t.nombre, de: p.nombre });
  }
  return a.length ? [`Los Doki ganan ${mas} de Vida mientras suene la melodía`] : [];
}
/** Al dejar de sonar, pierden esa Resistencia sin caer por ello. */
export function quitarGenbusou(p: Participante, nombre: string, valor: number): void {
  if (nombre !== RESISTENCIA_GENBUSOU) return;
  p.vidaMax -= valor;
  p.vida = Math.min(p.vida, p.vidaMax);
}
/** Para el bono de Daño de Genbusou Kyoku: solo los Doki de quien toca. */
export const aliadosDeGenbusou = (c: Combate | undefined, p: Participante, t: TecnicaLanzada): Participante[] | undefined => (t.id === GENBUSOU ? dokiDe(c, p) : undefined);

/** Mizaru: la barrera protege a quien lo invocó o a quien se diga en `aliados`, como un choque. */
function protegerConDoki(c: Combate | undefined, p: Participante, t: TecnicaLanzada, aliados?: Participante[]): string[] {
  if (!c || t.id !== ORDENES_DOKI || normal(t.variante ?? "") !== "mizaru") return [];
  const a = aliados?.[0] ?? quienPaga(c, p);
  a.reaccion = t;
  return [`${p.nombre} protege a ${a.nombre}: su ataque directo se resuelve con defensa «choque»`];
}

// ---- Órdenes ----

/** ¿Es una orden que protege, y no un ataque? (no cierra el turno). */
export function esOrdenDeEscudo(p: Participante, orden: string | undefined): boolean {
  const s = p.invocacion?.ser;
  return !!s && !!ordenesDe(serDe(s) ?? SERES[DOKI]!, s.clase)[normal(orden ?? "").trim()]?.escudo;
}

/** El ser ataca (o protege, o vuela) por orden de su dueño, con su acción. */
export function ordenarASer(c: Combate, nombre: string, orden?: string): { resumen: string } | { motivo: string } {
  const p = buscarParticipante(c, nombre);
  const ser = p?.invocacion?.ser;
  const s = ser ? serDe(ser) : undefined;
  if (!p || !ser || !s) return { motivo: `«${nombre}» no es un ser creado por una técnica.` };
  const lista = ordenesDe(s, ser.clase);
  const nombres = Object.keys(lista);
  if (!nombres.length) return { motivo: `${p.nombre} actúa con sus técnicas: tecnica_npc con npc «${p.nombre}» y ${s.tecnicas!.join(" o ")}.` };
  const cual = orden?.trim() ? normal(orden).trim() : nombres.length === 1 ? nombres[0]! : "";
  const o = lista[cual];
  if (!o) return { motivo: `Di en «ataque» qué hace ${p.nombre}: ${nombres.join(", ")}.` };
  if (estaInconsciente(p)) return { motivo: `${p.nombre} ya está deshecho.` };
  const inm = motivoInmovilizado(p);
  if (inm) return { motivo: inm };
  const dueño = quienPaga(c, p);
  const lejos = motivoLejosDelDueño(c, p, p.pos);
  if (lejos) return { motivo: lejos };
  const veces = p.invocacion!.mandado ?? 0;
  const mas = s.porTurno && veces >= s.porTurno.ordenes ? s.porTurno.extra : 0;
  if (mas === undefined || (mas && veces > s.porTurno!.ordenes)) return { motivo: `${p.nombre} ya ha cumplido ${veces > 1 ? `${veces} órdenes` : "su orden"} este turno.` };
  const m = gastarAccion(dueño);
  if (m) return { motivo: m };
  if (mas) pagarChakra(dueño, mas);
  p.invocacion!.mandado = veces + 1;
  const paga = mas ? ` ${dueño.nombre} paga ${mas} de Chakra por la segunda orden del turno (${dueño.chakra} / ${dueño.chakraMax}).` : "";
  const titulo = `${cual[0]!.toUpperCase()}${cual.slice(1)}`;
  if (o.vuela) {
    Object.assign(p.invocacion!, { vuela: true, metros: VUELO, soloEsteTurno: true });
    p.ultima = null;
    return { resumen: `${titulo}: ${p.nombre} vuela este turno hasta 30 m (mover).${paga}` };
  }
  const t: TecnicaLanzada = { id: `SER:${ser.id}:${cual.toUpperCase()}`, nombre: `${titulo} de ${p.nombre}`, naturaleza: "Ninjutsu", nivel: 1, efectos: efectosDe(o.efecto, atributosEnCombate(p), 1) };
  if (o.escudo) {
    p.ultima = t;
    dueño.reaccion = t;
    return { resumen: `${titulo}: ${p.nombre} protege a ${dueño.nombre} con ${valorDe(t.efectos, /^de resistencia$/)} de Resistencia: el ataque directo se resuelve con defensa «choque».${paga}` };
  }
  t.efectos.push(...(ser.extra ?? []).map((e) => ({ ...e })));
  if (!t.efectos.some((e) => /^de rango$/i.test(e.tipo.trim()))) t.efectos.push({ valor: METROS_CUERPO, tipo: "de Rango" });
  // Es un jutsu de su dueño: le suman sus bonos («del Clan», «próximas ofensivas»…).
  const notas = [...sumarBonos(dueño, Object.assign(t, { id: ser.id }), c), ...registrarTecnica(p, Object.assign(t, { id: `SER:${ser.id}:${cual.toUpperCase()}` }), { combate: c })];
  delete p.cooldowns[t.id];
  const txt = t.efectos.filter((e) => !/^de rango$/i.test(e.tipo.trim())).map((e) => `${e.valor} ${e.tipo}`).join(", ");
  return { resumen: `${p.nombre}, ${titulo}: ${txt}. Resuélvelo con resolver_ataque.${notas.length ? ` ${notas.join("; ")}.` : ""}${paga}` };
}

/** El león de tinta «se separa hasta 25 m del usuario». */
export function motivoLejosDelDueño(c: Combate, p: Participante, pos: Punto | undefined): string | null {
  const max = p.invocacion?.hasta;
  const dueño = max ? buscarParticipante(c, p.invocador ?? "") : undefined;
  if (!max || !pos || !dueño?.pos || (p.invocacion?.ninken && estaInconsciente(dueño)) || distanciaPlana(pos, dueño.pos) <= max + 0.05) return null;
  return `${p.nombre} no se separa más de ${max} m de ${dueño.nombre}, y ahí estaría a ${Math.round(distanciaPlana(pos, dueño.pos) * 10) / 10}.`;
}

// ---- Turnos y Youkai ----

/** Al cerrar el turno, antes de retirar las invocaciones: los que se acaban y los que ya no se pagan. */
export function seresAlFinal(c: Combate): string[] {
  const avisos: string[] = [];
  for (const p of c.participantes.filter((x) => x.invocacion?.ser)) {
    const d = p.invocacion!;
    delete d.mandado;
    if (d.soloEsteTurno) {
      delete d.soloEsteTurno;
      delete d.vuela;
      delete d.metros;
    }
    const dueño = buscarParticipante(c, p.invocador ?? "");
    if (d.turnos !== undefined) d.turnos -= 1;
    if (d.turnos !== undefined && d.turnos <= 0) avisos.push(`${p.nombre} se deshace: ha durado lo que dura ${d.familia}.`);
    else if (d.ser!.mantenida && p.vida > 0 && !dueño?.mantenidas.some((m) => m.id === d.ser!.id)) avisos.push(`${p.nombre} se deshace: ${p.invocador} ya no mantiene ${d.familia}.`);
    else continue;
    quitarInvocacion(c, p);
  }
  return avisos;
}

/** Al quitar uno: suelta a quien tuviera agarrado y, si era el último, su técnica deja de pagarse. */
export function alQuitarSer(c: Combate, p: Participante, dueño: Participante | undefined): void {
  const ser = p.invocacion?.ser;
  if (ser?.mantenida && dueño && !c.participantes.some((x) => x !== p && x.invocador === dueño.nombre && x.invocacion?.ser?.id === ser.id && x.vida > 0)) desactivarMantenida(dueño, ser.id);
}

/** Youkai: al caer inconsciente quien selló su Chakra, sale el ente. Tras cada ataque y al cerrar el turno. */
export function salirDelSello(c: Combate): string[] {
  const avisos: string[] = [];
  for (const p of [...c.participantes]) {
    if (!p.sello || p.escapado || !estaInconsciente(p)) continue;
    const { valor, tecnica } = p.sello;
    delete p.sello;
    if (valor <= 0) continue;
    const x = nuevoParticipante({ nombre: `Ente de ${p.nombre}`, atributos: p.atributos, cuerpo: p.cuerpo, ...(delBandoPJ(c, p) ? { aliado: true } : {}) });
    x.vida = x.vidaMax = x.chakra = x.chakraMax = valor;
    x.chakraEsVida = true;
    x.soloArbol = "KUJA";
    if (p.pos) x.pos = { ...p.pos };
    c.participantes.push(x);
    avisos.push(`${tecnica}: al caer ${p.nombre}, sale del sello ${x.nombre}, igual que él: ${valor} de Chakra, que también es su Vida, y solo técnicas Kujaku. Actúa con tecnica_npc y su nombre.`);
  }
  return avisos;
}
export const motivoSoloArbol = (p: Participante, id: string): string | null => (p.soloArbol && !id.toUpperCase().startsWith(p.soloArbol) ? `${p.nombre} solo tiene las técnicas Kujaku del original.` : null);

/** «Inmune a armas arrojadizas sin chakra» (la bestia Kujaku). */
export const inmuneAArrojadizas = (p: Participante, t: TecnicaLanzada): boolean => !!p.invocacion?.sinArrojadizas && t.arma === "arrojadiza" && !t.explosivo && normal(t.naturaleza).trim() === "bukijutsu";
