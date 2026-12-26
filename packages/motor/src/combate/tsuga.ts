/**
 * Combate: el avance del Tsūga y el Gatsūga (INUZ003R; Ivan, 26-12-2026).
 *
 * - Avanza en línea recta «todo lo que corres en el turno»: la mitad de su Velocidad por cada segundo que le quede, y
 *   gasta el movimiento de todos ellos. Ese turno ya no se mueve ni esquiva.
 * - Golpea a todo el que pille en su línea, una vez a cada uno: no se para en el primero, como un proyectil.
 * - Cada turno que lo mantiene puede volver a embestir hacia donde elija: 1 acción, y de Chakra solo lo que ya cuesta mantenerlo.
 * - Mientras dura, solo jutsus del clan.
 * - Si su Ninken no rastrea al objetivo, el nivel baja [6-MDES] (mínimo 1), solo para que lo esquiven; con Sōretsu Gatsūga
 *   (INUZ303E), no.
 * - Sōretsu Gatsūga: en el Gatsūga se elige la trayectoria del Inuzuka y la de su Ninken, y pueden cruzarse. Cada línea hace el
 *   daño del Gatsūga entero, pero entre las dos cada objetivo recibe un solo impacto por turno.
 *
 * Decisiones de Claude: los golpes llegan en el segundo en que lo lanza y al pasar ese segundo está al final de la línea; se
 * para delante del primer obstáculo del escenario; ni él ni sus Ninken se golpean entre sí; en el Gatsūga, el Ninken acaba a su lado; las embestidas
 * siguientes llevan las mejoras y la forma (Tsūga o Gatsūga) con que se lanzó; la línea del Ninken sale de donde está él y mide lo
 * que corre él; quien esquiva una línea aún puede recibir la otra; un Ninken unido, fundido o que no puede moverse va con su dueño.
 */
import { estaInconsciente } from "./ataque.js";
import type { Combate, Participante, Pendiente, TecnicaLanzada } from "./base.js";
import { conAccion, esNinken, llevarAlLado, TSUGA } from "./ninken.js";
import { movimientosLibres } from "./plan.js";
import { distanciaEntre, metrosPorSegundo, motivoNoSeMueve, mover } from "./posiciones.js";
import { buscarParticipante, modDe, normal } from "./preparar.js";
import { quienLoRastrea } from "./rastro.js";
import { porSegundos, SEGUNDOS, segundoDe } from "./segundos.js";
import { apuntar, finDeTiro } from "./trayectoria.js";

const SORETSU = "INUZ303E";
const redondo = (n: number) => Math.round(n * 10) / 10 + 0;

const girando = (p: Participante) => p.mantenidas.find((m) => m.id === TSUGA);
/** Ya lo mantiene: volver a lanzarlo es la embestida de este turno, sin más Chakra que el de mantenerlo. */
export const sigueGirando = (p: Participante | undefined, id: string): boolean => id === TSUGA && !!p && !!girando(p);
/** La forma con la que gira, o undefined. */
export const formaDeGiro = (p: Participante | undefined): string | undefined => p && girando(p)?.forma;

/** Lo primero al lanzarlo: apunta cómo sale o, si ya gira, embiste igual que salió. Devuelve lo que guarda la mantenida. */
export function retomarTsuga(p: Participante, t: TecnicaLanzada): Participante["mantenidas"][number]["lanzada"] {
  if (t.id !== TSUGA) return undefined;
  const antes = girando(p)?.lanzada;
  const copia = (x: NonNullable<typeof antes>) => ({ nivel: x.nivel, efectos: x.efectos.map((e) => ({ ...e })), ...(x.mejoraDaño ? { mejoraDaño: x.mejoraDaño } : {}) });
  if (!antes) return copia(t);
  delete t.mejoraDaño;
  Object.assign(t, copia(antes));
  return antes;
}

/** Los segundos que le quedan para avanzar si lo lanza en `s`: los de antes ya los ha andado o los tiene declarados. */
function segundosDeAvance(c: Combate, p: Participante, s: number): number {
  const antes = (c.movimientos ?? []).filter((m) => m.quien === p.nombre && m.segundo < s).length;
  return Math.max(0, Math.min(porSegundos(c) ? SEGUNDOS + 1 - s : SEGUNDOS, movimientosLibres(p) - antes));
}
/** Metros que avanzaría lanzándolo ahora. `mas`: la Velocidad que da la propia técnica. */
export const avanceDeTsuga = (c: Combate, p: Participante, mas = 0, s = (p.acciones ?? 0) + 1): number =>
  redondo(segundosDeAvance(c, p, s) * metrosPorSegundo({ ...p, cuerpoActual: { ...p.cuerpoActual, velocidad: p.cuerpoActual.velocidad + mas } }, c));

/** Por qué no puede avanzar, o null. */
export function motivoTsuga(c: Combate, p: Participante, id: string, variante?: string | null): string | null {
  if (id !== TSUGA) return null;
  const forma = formaDeGiro(p);
  if (forma && variante && normal(variante) !== normal(forma)) return `${p.nombre} ya gira en ${forma}: sigue con esa forma o déjalo antes.`;
  if (!p.pos) return null;
  return motivoNoSeMueve(p) ?? (segundosDeAvance(c, p, (p.acciones ?? 0) + 1) < 1 ? `A ${p.nombre} no le queda movimiento este turno, y el Tsūga avanza corriendo.` : null);
}

/** Al declararlo: cuánto avanza, y gasta ese movimiento. */
export function arrancarTsuga(c: Combate, p: Participante, t: TecnicaLanzada, s = segundoDe(c, p)): void {
  if (t.id !== TSUGA || !p.pos) return;
  const segundos = segundosDeAvance(c, p, s);
  const largo = redondo(segundos * metrosPorSegundo(p, c));
  t.taladro = { segundos, largo };
  t.efectos.push({ valor: largo, tipo: "de Rango" });
  p.segundosMovidos = (p.segundosMovidos ?? 0) + segundos;
  c.movimientos = (c.movimientos ?? []).filter((m) => m.quien !== p.nombre || m.segundo < s);
  if (!c.movimientos.length) delete c.movimientos;
}

/** El Ninken que puede llevar su propia trayectoria en el Gatsūga, o undefined. */
export function conSuTrayectoria(c: Combate, p: Participante, s = (p.acciones ?? 0) + 1, x = conAccion(c, p)): Participante | undefined {
  const n = x?.invocacion?.ninken;
  return x?.pos && n && !n.unido && !n.fundido && p.especialidades?.includes(SORETSU) && !motivoNoSeMueve(x) && segundosDeAvance(c, x, s) > 0 ? x : undefined;
}
/** Recién declarado el Gatsūga (`x`) con Sōretsu: la línea del Ninken, al mismo sitio mientras no se diga otro. */
export function separarGatsuga(c: Combate, p: Participante, x: Pendiente, s: number): void {
  const t = x.tecnica;
  const suyo = t.id === TSUGA && t.conNinken ? conSuTrayectoria(c, p, s, buscarParticipante(c, t.conNinken)) : undefined;
  if (!suyo) return;
  const { tiro, taladro: _, ...resto } = t;
  const tecnica: TecnicaLanzada = { ...resto, efectos: t.efectos.filter((e) => e.tipo !== "de Rango").map((e) => ({ ...e })) };
  arrancarTsuga(c, suyo, tecnica, s);
  if (tiro) apuntar(suyo, tecnica, tiro.hacia, tiro.aPersona);
  suyo.ultima = tecnica;
  sinSepararse(c, suyo, t, tecnica);
  x.aLaVez = x.id!;
  c.ultimoAtaque = (c.ultimoAtaque ?? 0) + 1;
  c.pendientes!.push({ id: c.ultimoAtaque, atacante: suyo.nombre, tecnica, ...(x.respuesta ? { respuesta: x.respuesta } : {}), aLaVez: x.id!, resueltoContra: [] });
}
/**
 * «Sin superar la distancia máxima entre usuario y Ninken»: corren a la vez, cada uno a su ritmo, y las dos líneas acaban
 * donde se separarían más. Devuelve la frase si se acortan.
 */
function sinSepararse(c: Combate, suyo: Participante, mia: TecnicaLanzada, deEl: TecnicaLanzada): string {
  const max = suyo.invocacion?.hasta;
  const lineas = [mia, deEl];
  const poner = (k: number) => {
    for (const t of lineas) for (const e of t.efectos) if (e.tipo === "de Rango") e.valor = redondo(t.taladro!.largo * k);
  };
  poner(1);
  if (max === undefined || !mia.tiro || !deEl.tiro) return "";
  const fines = lineas.map((t) => finDeTiro(c, t));
  const en = (i: number, k: number) => {
    const { desde } = lineas[i]!.tiro!;
    const l = distanciaEntre(desde, fines[i]!) || 1;
    const m = Math.min(l, lineas[i]!.taladro!.largo * k);
    return { x: desde.x + ((fines[i]!.x - desde.x) * m) / l, y: desde.y + ((fines[i]!.y - desde.y) * m) / l };
  };
  const PASOS = 50;
  let k = 1;
  while (k <= PASOS && distanciaEntre(en(0, k / PASOS), en(1, k / PASOS)) <= max) k++;
  if (k > PASOS) return "";
  // Aunque ya empiecen en el límite, algo avanzan: el Ninken se queda donde le deje la distancia (mover).
  poner(Math.max(1, k - 1) / PASOS);
  return ` Se paran antes, para no separarse más de ${max} m.`;
}
/** Las demás líneas del mismo Gatsūga. */
export const otrasLineas = (c: Combate, x: Pendiente | undefined): Pendiente[] => (x?.aLaVez === undefined ? [] : (c.pendientes ?? []).filter((y) => y !== x && y.aLaVez === x.aLaVez));
/** «Cada objetivo solo puede ser impactado una vez por turno por cada par»: las otras líneas ya no van contra él. */
export function yaImpactado(c: Combate, x: Pendiente, o: Participante): void {
  for (const y of otrasLineas(c, x)) if (!y.resueltoContra.includes(o.nombre)) y.resueltoContra.push(o.nombre);
}
/** «centro» con dos puntos, «el suyo; el del Ninken»; con uno solo, los dos van ahí. Null: no es un Gatsūga con dos líneas. */
export function apuntarLineas(c: Combate, p: Participante, centro: string, fijar: (de: Participante, punto: string) => { resumen: string } | { motivo: string }): { resumen: string } | { motivo: string } | null {
  const t = p.ultima;
  if (t?.id !== TSUGA) return null;
  const puntos = centro.split(";").map((x) => x.trim()).filter(Boolean);
  const x = (c.pendientes ?? []).find((y) => y.tecnica === t);
  const [otra] = otrasLineas(c, x).filter((y) => y.atacante !== p.nombre);
  const suyo = otra && !esNinken(p) ? buscarParticipante(c, otra.atacante) : undefined;
  if (!suyo) {
    if (puntos.length < 2) return null;
    const una = fijar(p, puntos[0]!);
    return "motivo" in una ? una : { resumen: `${una.resumen} Las dos trayectorias no se separan: hace falta el Gatsūga con Sōretsu Gatsūga (INUZ303E) y un Ninken suelto que pueda moverse.` };
  }
  suyo.ultima = otra!.tecnica;
  const mia = fijar(p, puntos[0]!);
  if ("motivo" in mia) return mia;
  const deEl = fijar(suyo, puntos[1] ?? puntos[0]!);
  if ("motivo" in deEl) return deEl;
  const corto = sinSepararse(c, suyo, t, otra!.tecnica);
  return { resumen: `${p.nombre}: ${mia.resumen} ${suyo.nombre}: ${deEl.resumen}${corto}${corto ? " Mira en los ataques pendientes a quién pilla cada una." : ""}` };
}

/** Ya ha golpeado: queda donde acaba su línea, con lo que se cruce por el camino (hilos, trampas, lava…). */
export function llegarConTsuga(c: Combate, x: Pendiente): string[] {
  const { taladro, tiro, nombre, conNinken } = x.tecnica;
  if (!taladro || taladro.llegado) return [];
  taladro.llegado = true;
  const p = buscarParticipante(c, x.atacante);
  if (!p?.pos || !tiro || p.escapado || estaInconsciente(p)) return [];
  const { desde } = tiro;
  const fin = finDeTiro(c, x.tecnica);
  const largo = distanciaEntre(desde, fin);
  // El movimiento ya está gastado: mover lo vuelve a contar.
  p.segundosMovidos = Math.max(0, (p.segundosMovidos ?? 0) - taladro.segundos);
  const antes = p.segundosMovidos;
  let frase = "";
  // Un poco antes de lo que lo para, y un Ninken, sin pasarse de lo que puede separarse de su dueño.
  for (let m = largo - 0.3; m > 0.5 && !frase; m -= 1) {
    const punto = { x: redondo(desde.x + ((fin.x - desde.x) * m) / largo), y: redondo(desde.y + ((fin.y - desde.y) * m) / largo) };
    const r = mover(c, p.nombre, { punto, segundos: taladro.segundos });
    if ("resumen" in r) frase = `${nombre}: ${r.resumen}`;
    else if (motivoNoSeMueve(p)) frase = `${nombre} se corta: ${r.motivo}`;
  }
  p.segundosMovidos = antes + taladro.segundos;
  if (conNinken && x.aLaVez === undefined) llevarAlLado(c, p);
  return frase ? [frase] : [];
}

/** Lo gasta mientras lo mantiene: «no puede usar jutsus que no sean del clan». */
export const motivoGirando = (p: Participante, id: string): string | null =>
  p.mantenidas.some((m) => m.id === TSUGA) && !id.startsWith("INUZ") ? `${p.nombre} gira en pleno Tsūga: mientras lo mantenga solo puede usar jutsus del clan Inuzuka. Para otro, antes tiene que dejarlo.` : null;

/** «Si no, el nivel del jutsu se reduce según la Destreza (mínimo nivel 1), solo a efectos de que el oponente la esquive.» */
export function menosNivelDeTsuga(c: Combate, a: Participante, o: Participante, t: TecnicaLanzada): number {
  if (t.id !== TSUGA || a.especialidades?.includes(SORETSU) || quienLoRastrea(c, a, o)) return 0;
  const dueño = (esNinken(a) && buscarParticipante(c, a.invocador!)) || a;
  return Math.max(0, Math.min(t.nivel - 1, 6 - modDe(dueño.atributos, "DES")));
}
