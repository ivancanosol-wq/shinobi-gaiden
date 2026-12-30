/**
 * Combate: el avance del Tsūga y el Gatsūga (INUZ003R; Ivan, 26-12-2026), y el del Nikudan Sensha, que rueda igual
 * (lo suyo, en nikudan.ts).
 *
 * - Avanza en línea recta «todo lo que corres en el turno»: la mitad de su Velocidad por cada segundo que le quede, y
 *   gasta el movimiento de todos ellos. Ese turno ya no se mueve ni esquiva.
 * - Golpea a todo el que pille en su línea, una vez a cada uno: no se para en el primero, como un proyectil.
 * - Un arma, un jutsu o un muro de jutsu en su línea: se compara su Daño con el del otro o con la Resistencia. Si gana, sigue
 *   con lo que le sobra; si pierde o empata, se para ahí (`frenar`, `chocarDeFrente`; en terreno.ts, `embestirMuros`).
 * - Cada turno que lo mantiene puede volver a embestir hacia donde elija: 1 acción, y de Chakra solo lo que ya cuesta mantenerlo.
 * - Mientras dura, solo jutsus del clan.
 * - Si su Ninken no rastrea al objetivo, el nivel baja [6-MDES] (mínimo 1), solo para que lo esquiven; con Sōretsu Gatsūga
 *   (INUZ303E), no.
 * - Sōretsu Gatsūga: se elige la trayectoria de cada uno, y pueden cruzarse, con todos los Ninken que haya libres. Cada línea hace
 *   el daño de un Gatsūga de dos, y cada objetivo recibe como mucho un impacto menos que participantes. Por una sola línea van dos o,
 *   con Garōga, tres.
 * - Garōga Kaidō (INUZ302E): golpea un área a los lados de su línea, 2 m más 2 por cada participante de más (fundidos, 3 por
 *   integrante), y admite a un tercero («Gatsūga de tres»), que paga lo suyo.
 * - Enshō Tsūga (INUZ301E): lo inicia un Ninken, con sus atributos; otro Ninken puede unirse y hacen Gatsūga, y el dueño queda
 *   libre. Nunca dos Tsūga a la vez entre los suyos.
 *
 * Decisiones de Claude: los golpes llegan en el segundo en que lo lanza y al pasar ese segundo está al final de la línea; se
 * para delante del primer obstáculo del escenario; ni él ni sus Ninken se golpean entre sí; en el Gatsūga, el Ninken acaba a su lado; las embestidas
 * siguientes llevan las mejoras y la forma (Tsūga o Gatsūga) con que se lanzó; la línea del Ninken sale de donde está él y mide lo
 * que corre él; quien esquiva una línea aún puede recibir la otra; un Ninken unido, fundido o que no puede moverse va con su dueño;
 * lo que le lanzan de frente en su mismo segundo choca solo, sin Choque ni Kōgeki Sakidori; un Bloqueo cuenta como un muro.
 */
import { estaInconsciente } from "./ataque.js";
import type { Combate, Participante, Pendiente, TecnicaLanzada } from "./base.js";
import { esIlusion } from "./ilusiones.js";
import { dañoDe } from "./medidores.js";
import { NIKUDAN, rodando } from "../nikudan.js";
import type { Punto } from "./ruta.js";
import { embestirMuros } from "./terreno.js";
import { conAccion, esNinken, llevarAlLado, motivoUnido, ninkenDe, maximoJuntos, radioDeGaroga, SORETSU, TSUGA } from "./ninken.js";
import { movimientosLibres } from "./plan.js";
import { distanciaEntre, metrosPorSegundo, motivoNoSeMueve, mover } from "./posiciones.js";
import { buscarParticipante, delBandoPJ, modDe, motivoInmovilizado, normal } from "./preparar.js";
import { quienLoRastrea } from "./rastro.js";
import { porSegundos, SEGUNDOS, segundoDe } from "./segundos.js";
import { desactivarMantenida } from "./tecnicas.js";
import { apuntar, enTrayectoria, finDeTiro, lineasQueLlegan, MARGEN_PROYECTIL, respectoALinea, topeDe } from "./trayectoria.js";
import { bulto } from "./gordura.js";
import { esRodar, motivoExpandirse, retomarNikudan, seExpandeAntes, sinBaika, volverAlBaika } from "./nikudan.js";

const redondo = (n: number) => Math.round(n * 10) / 10 + 0;

const girando = (p: Participante) => p.mantenidas.find((m) => m.id === TSUGA);
/** Ya lo mantiene: volver a lanzarlo es la embestida de este turno, sin más Chakra que el de mantenerlo. */
export const sigueGirando = (p: Participante | undefined, id: string): boolean => !!p && ((id === TSUGA && !!girando(p)) || (id === NIKUDAN && rodando(p)));
/** La forma con la que gira, o undefined. */
export const formaDeGiro = (p: Participante | undefined): string | undefined => p && girando(p)?.forma;

/** Lo primero al lanzarlo: apunta cómo sale o, si ya gira, embiste igual que salió. Devuelve lo que guarda la mantenida. */
export function retomarTsuga(p: Participante, t: TecnicaLanzada): Participante["mantenidas"][number]["lanzada"] {
  if (t.id !== TSUGA) return retomarNikudan(p, t);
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
  return Math.max(0, Math.min(porSegundos(c) ? Math.max(s, p.dejaDeGirar ?? SEGUNDOS) + 1 - s : SEGUNDOS, movimientosLibres(p) - antes));
}
/** Metros que avanzaría lanzándolo ahora. `mas`: la Velocidad que da la propia técnica. */
export const avanceDeTsuga = (c: Combate, p: Participante, mas = 0, s = (p.acciones ?? 0) + 1): number =>
  redondo(segundosDeAvance(c, p, s) * metrosPorSegundo({ ...p, cuerpoActual: { ...p.cuerpoActual, velocidad: p.cuerpoActual.velocidad + mas } }, c));

/** Por qué no puede avanzar, o null. */
export function motivoTsuga(c: Combate, p: Participante, id: string, variante?: string | null): string | null {
  if (esRodar(p, { id, variante })) {
    const expande = motivoExpandirse(p, { id, variante });
    if (expande || !p.pos) return expande;
    const van = (p.acciones ?? 0) + (seExpandeAntes(p, { id, variante }) ? 2 : 1);
    return motivoNoSeMueve(sinBaika(p)) ?? (segundosDeAvance(c, p, van) < 1 ? `A ${p.nombre} no le queda movimiento este turno, y el Nikudan Sensha avanza rodando.` : null);
  }
  if (id !== TSUGA) return null;
  const forma = formaDeGiro(p);
  if (forma && variante && normal(variante) !== normal(forma)) return `${p.nombre} ya gira en ${forma}: sigue con esa forma o déjalo antes.`;
  // «No permite mantener varios Tsūga a la vez» (INUZ301E): ni el dueño ni otro de los suyos.
  const dueño = esNinken(p) ? buscarParticipante(c, p.invocador!) : p;
  const otro = dueño && [dueño, ...ninkenDe(c, dueño)].find((x) => x !== p && girando(x));
  if (otro) return `${otro.nombre} ya está en pleno Tsūga: no se mantienen varios a la vez (Enshō Tsūga). Antes tiene que dejarlo.`;
  if (!p.pos) return null;
  return motivoUnido(p) ?? motivoNoSeMueve(p) ?? (segundosDeAvance(c, p, (p.acciones ?? 0) + 1) < 1 ? `A ${p.nombre} no le queda movimiento este turno, y el Tsūga avanza corriendo.` : null);
}

/** Metros que golpea a cada lado de su línea con esa Gordura; sin ella, como un cuerpo normal. */
export const anchoAlRodar = (gordura: number): number => (gordura ? redondo(MARGEN_PROYECTIL + gordura / 2) : 0);

/** Al declararlo: cuánto avanza, y gasta ese movimiento. */
export function arrancarTsuga(c: Combate, p: Participante, t: TecnicaLanzada, s = segundoDe(c, p)): void {
  const rueda = esRodar(p, t);
  if ((t.id !== TSUGA && !rueda) || !p.pos) return;
  const segundos = segundosDeAvance(c, p, s);
  const largo = redondo(segundos * metrosPorSegundo(p, c));
  const radio = rueda ? anchoAlRodar(2 * bulto(p)) : radioDeGaroga(c, p, t.conNinken?.length ?? 0);
  t.taladro = { segundos, largo, ...(radio ? { radio } : {}) };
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
/** El Gatsūga (`x`) con Sōretsu se reparte: una línea para cada Ninken que pueda correr por su cuenta. Devuelve esas líneas. */
function separar(c: Combate, p: Participante, x: Pendiente): Pendiente[] {
  const t = x.tecnica;
  const s = x.segundo ?? segundoDe(c, p);
  const suyos = (t.conNinken ?? []).flatMap((n) => conSuTrayectoria(c, p, s, buscarParticipante(c, n)) ?? []);
  if (!suyos.length) return [];
  // «Cada impacto se calcula como un Gatsūga»: el de dos.
  const quitar = (tipo: string, n = 0) => {
    const e = t.efectos.find((y) => y.tipo === tipo);
    if (e?.valor) e.valor -= n;
  };
  quitar("de Daño", t.delTercero?.daño);
  quitar("de Sangrado", t.delTercero?.sangrado);
  if (t.dañoBase) t.dañoBase -= t.delTercero?.daño ?? 0;
  delete t.delTercero;
  // Con Garōga, cada línea lleva el área de uno solo: 2 m (Ivan, 26-12-2026).
  const radio = radioDeGaroga(c, p, 0);
  if (radio && t.taladro) t.taladro.radio = radio;
  if (t.taladro) t.taladro.lleva = t.conNinken!.filter((n) => !suyos.some((y) => y.nombre === n));
  x.aLaVez = x.id!;
  return suyos.map((suyo) => {
    const { tiro: _, taladro: __, ...resto } = t;
    const tecnica: TecnicaLanzada = { ...resto, efectos: t.efectos.filter((e) => e.tipo !== "de Rango").map((e) => ({ ...e })) };
    arrancarTsuga(c, suyo, tecnica, s);
    if (radio) tecnica.taladro!.radio = radio;
    suyo.ultima = tecnica;
    c.ultimoAtaque = (c.ultimoAtaque ?? 0) + 1;
    const y: Pendiente = { id: c.ultimoAtaque, atacante: suyo.nombre, tecnica, ...(x.respuesta ? { respuesta: x.respuesta } : {}), ...(x.segundo ? { segundo: x.segundo } : {}), aLaVez: x.id!, resueltoContra: [] };
    c.pendientes!.push(y);
    return y;
  });
}
/**
 * «Sin superar la distancia máxima entre usuario y Ninken»: corren a la vez, cada uno a su ritmo, y todas las líneas acaban
 * donde alguno se separaría más. Devuelve la frase si se acortan.
 */
function sinSepararse(c: Combate, suyos: Participante[], mia: TecnicaLanzada, deEllos: TecnicaLanzada[]): string {
  const lineas = [mia, ...deEllos];
  const poner = (k: number) => {
    for (const t of lineas) for (const e of t.efectos) if (e.tipo === "de Rango") e.valor = redondo(t.taladro!.largo * k);
  };
  poner(1);
  if (lineas.some((t) => !t.tiro)) return "";
  const fines = lineas.map((t) => finDeTiro(c, t));
  const en = (i: number, k: number) => {
    const { desde } = lineas[i]!.tiro!;
    const l = distanciaEntre(desde, fines[i]!) || 1;
    const m = Math.min(l, lineas[i]!.taladro!.largo * k);
    return { x: desde.x + ((fines[i]!.x - desde.x) * m) / l, y: desde.y + ((fines[i]!.y - desde.y) * m) / l };
  };
  const PASOS = 50;
  const caben = (k: number) => suyos.every((x, i) => distanciaEntre(en(0, k / PASOS), en(i + 1, k / PASOS)) <= (x.invocacion?.hasta ?? Infinity));
  let k = 1;
  while (k <= PASOS && caben(k)) k++;
  if (k > PASOS) return "";
  // Aunque ya empiecen en el límite, algo avanzan: el Ninken se queda donde le deje la distancia (mover).
  poner(Math.max(1, k - 1) / PASOS);
  return ` Se paran antes, para no separarse más de ${suyos[0]!.invocacion!.hasta} m.`;
}
/** Un Tsūga que lleva un Ninken sin su dueño (Enshō Tsūga): su línea acaba donde se alejaría de él más de lo que puede. */
export function atarASuDueno(c: Combate, x: Participante, t: TecnicaLanzada): string {
  const max = x.invocacion?.hasta;
  const dueño = esNinken(x) ? buscarParticipante(c, x.invocador!) : undefined;
  if (t.id !== TSUGA || max === undefined || !dueño?.pos || estaInconsciente(dueño) || !t.taladro || !t.tiro) return "";
  const rango = t.efectos.find((e) => e.tipo === "de Rango");
  if (!rango) return "";
  rango.valor = t.taladro.largo;
  const { desde } = t.tiro;
  const fin = finDeTiro(c, t);
  const l = distanciaEntre(desde, fin);
  const a = (m: number) => ({ x: desde.x + ((fin.x - desde.x) * m) / l, y: desde.y + ((fin.y - desde.y) * m) / l });
  if (l < 0.1 || distanciaEntre(a(l), dueño.pos) <= max) return "";
  let m = redondo(l);
  while (m > 1 && distanciaEntre(a(m), dueño.pos) > max) m = redondo(m - 0.1);
  rango.valor = m;
  return ` Se para antes, a ${m} m, para no alejarse más de ${max} m de ${dueño.nombre}.`;
}
/** Todas las líneas: del dueño y sus Ninken, sin separarse; de solo Ninken, cada uno atado a su dueño. */
const acortar = (c: Combate, p: Participante, suyos: Participante[], mia: TecnicaLanzada, deEllos: TecnicaLanzada[]): string =>
  esNinken(p) ? [p, ...suyos].map((x, i) => atarASuDueno(c, x, [mia, ...deEllos][i]!)).join("") : sinSepararse(c, suyos, mia, deEllos);
/** Las demás líneas del mismo Gatsūga. */
export const otrasLineas = (c: Combate, x: Pendiente | undefined): Pendiente[] => (x?.aLaVez === undefined ? [] : (c.pendientes ?? []).filter((y) => y !== x && y.aLaVez === x.aLaVez));
/** «Cada objetivo, una vez por turno por cada par de participantes: con tres, hasta dos impactos». Gastados, las demás líneas ya no van contra él. */
export function yaImpactado(c: Combate, x: Pendiente, o: Participante): void {
  const otras = otrasLineas(c, x);
  (x.impactos ??= []).push(o.nombre);
  const lleva = [x, ...otras].filter((y) => y.impactos?.includes(o.nombre)).length;
  if (lleva < (x.tecnica.conNinken?.length ?? 1)) return;
  for (const y of otras) if (!y.resueltoContra.includes(o.nombre)) y.resueltoContra.push(o.nombre);
}
/**
 * «centro» con varios puntos, «el suyo; el de un Ninken; el del otro»: con Sōretsu, cada uno por su línea. Con uno solo van
 * juntos por la misma (Ivan, 26-12-2026: juntos, tres como mucho). Null: sale como cualquier otra técnica.
 */
export function apuntarLineas(c: Combate, p: Participante, centro: string, fijar: (de: Participante, punto: string) => { resumen: string } | { motivo: string }): { resumen: string } | { motivo: string } | null {
  const t = p.ultima;
  if (t?.id !== TSUGA) return null;
  const puntos = centro.split(";").map((x) => x.trim()).filter(Boolean);
  const x = (c.pendientes ?? []).find((y) => y.tecnica === t);
  const sonMuchos = (t.conNinken?.length ?? 0) + 1 > maximoJuntos(p);
  let otras = otrasLineas(c, x).filter((y) => y.atacante !== p.nombre);
  if (!otras.length && puntos.length < 2) return sonMuchos ? { motivo: `Juntos por una sola línea van ${maximoJuntos(p)} como mucho: da un punto a cada uno, «el de ${p.nombre}; ${t.conNinken!.map((n) => `el de ${n}`).join("; ")}».` } : null;
  if (!otras.length && x) otras = separar(c, p, x);
  const mia = fijar(p, puntos[0]!);
  if ("motivo" in mia) return mia;
  if (!otras.length) return { resumen: `${mia.resumen} Las trayectorias no se separan: hace falta el Gatsūga con Sōretsu Gatsūga (INUZ303E) y un Ninken suelto que pueda moverse.` };
  const suyos = otras.map((y) => buscarParticipante(c, y.atacante)!);
  const textos = [`${p.nombre}: ${mia.resumen}`];
  for (const [i, suyo] of suyos.entries()) {
    suyo.ultima = otras[i]!.tecnica;
    const r = fijar(suyo, puntos[1 + t.conNinken!.indexOf(suyo.nombre)] ?? puntos.at(-1)!);
    if ("motivo" in r) return r;
    textos.push(`${suyo.nombre}: ${r.resumen}`);
  }
  const corto = acortar(c, p, suyos, t, otras.map((y) => y.tecnica));
  return { resumen: `${textos.join(" ")}${corto}${corto ? " Mira en los ataques pendientes a quién pilla cada una." : ""}` };
}

/** Lo que se deja en algo que se le cruza: con menos o el mismo Daño, se para ahí; si no, pierde lo que valía. */
export function frenar(t: TecnicaLanzada, fuerza: number, contra: string, donde?: Punto, daño = dañoDe(t)): void {
  if (!t.taladro) return;
  if (daño > fuerza) t.calmada = (t.calmada ?? 0) + fuerza;
  else {
    t.parado = contra;
    if (donde) t.taladro.fin = { x: redondo(donde.x), y: redondo(donde.y) };
  }
}
/** El punto a `m` metros de `b`, yendo desde `a`. */
const antesDe = (a: Punto, b: Punto, m: number): Punto => {
  const l = distanciaEntre(a, b);
  const k = l > m ? (l - m) / l : 0;
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
};
/** Contra quien lo para con un jutsu, un arma o un Bloqueo: se queda a un metro. */
export const anteEl = (t: TecnicaLanzada, o: Participante): Punto | undefined => (t.tiro && o.pos ? antesDe(t.tiro.desde, o.pos, 1) : undefined);

/** Antes de que nada de ese segundo llegue: cada Tsūga choca con las armas y los jutsus que le vienen de frente. */
export function chocarDeFrente(c: Combate): string[] {
  if (!porSegundos(c)) return [];
  const frases: string[] = [];
  const ahora = (c.pendientes ?? []).filter((x) => x.segundo === (c.segundo ?? 1) && !x.pasado && !x.resueltoContra.length && x.tecnica.tiro && !x.tecnica.parado);
  for (const x of ahora) {
    const t = x.tecnica;
    const p = buscarParticipante(c, x.atacante);
    if (!t.taladro || t.taladro.cruzado || !p?.pos) continue;
    t.taladro.cruzado = true;
    for (const y of ahora) {
      const a = buscarParticipante(c, y.atacante);
      const suya = y.tecnica;
      if (t.parado) break;
      if (y === x || !a || suya.parado || y.forcejeo || delBandoPJ(c, a) === delBandoPJ(c, p) || dañoDe(suya) <= 0 || esIlusion(suya) || !enTrayectoria(c, y, p)) continue;
      const { desde, cono } = suya.tiro!;
      if (respectoALinea(t.tiro!.desde, t.tiro!.hacia, desde).delante <= 0) continue;
      // Varios en cono: uno a uno, los que van hacia él.
      const lineas = cono ? lineasQueLlegan(c, y, p) : [null];
      const fuerza = cono && (suya.golpes ?? 1) <= 1 ? Math.ceil(dañoDe(suya) / cono.length) : dañoDe(suya);
      const cruce = antesDe(t.tiro!.desde, desde, distanciaEntre(t.tiro!.desde, desde) / 2);
      for (const l of lineas) {
        const mio = dañoDe(t);
        frenar(t, fuerza, suya.nombre, cruce, mio);
        // Lo que gana sigue con lo que le sobra; lo que pierde se queda ahí.
        if (mio < fuerza) suya.calmada = (suya.calmada ?? 0) + mio;
        else if (l) l.parado = p.nombre;
        else if (suya.taladro) frenar(suya, mio, t.nombre, cruce);
        else {
          suya.parado = p.nombre;
          y.chocado = p.nombre;
          y.resueltoContra.push(p.nombre);
          y.tocaAgua = [];
        }
        frases.push(mio > fuerza ? `${t.nombre} de ${p.nombre} (${mio}) rompe ${suya.nombre} de ${a.nombre} (${fuerza}) y sigue con ${mio - fuerza} de Daño.` : mio === fuerza ? `${t.nombre} de ${p.nombre} y ${suya.nombre} de ${a.nombre} chocan con la misma fuerza (${mio}) y se paran los dos.` : `${suya.nombre} de ${a.nombre} (${fuerza}) para ${t.nombre} de ${p.nombre} (${mio}) y sigue con lo que le sobra.`);
        if (t.parado) break;
      }
    }
  }
  return frases;
}

/** Ya ha golpeado: queda donde acaba su línea, con lo que se cruce por el camino (hilos, trampas, lava…). */
export function llegarConTsuga(c: Combate, x: Pendiente): string[] {
  const { taladro, tiro, nombre, conNinken } = x.tecnica;
  if (!taladro || taladro.llegado) return [];
  taladro.llegado = true;
  const p = buscarParticipante(c, x.atacante);
  if (!p?.pos || !tiro || p.escapado || estaInconsciente(p)) return [];
  const { desde } = tiro;
  const topa = () => topeDe(c, x.tecnica, desde, tiro.hacia, taladro.largo)?.en;
  const muros = taladro.fin ? [] : embestirMuros(c, p, x.tecnica, topa);
  const fin = taladro.fin ?? finDeTiro(c, x.tecnica);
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
  // Los que no llevan su propia línea acaban a su lado.
  llevarAlLado(c, p, taladro.lleva ?? (x.aLaVez === undefined ? (conNinken ?? []) : []));
  const frenado = x.tecnica.id === NIKUDAN && (x.tecnica.parado || taladro.fin || topa()) ? volverAlBaika(p) : null;
  return [...muros, ...(frase ? [frase] : []), ...(frenado ? [frenado] : [])];
}

/** Lo gasta mientras lo mantiene: «no puede usar jutsus que no sean del clan». */
export const motivoGirando = (p: Participante, id: string): string | null =>
  p.mantenidas.some((m) => m.id === TSUGA) && !id.startsWith("INUZ") ? `${p.nombre} gira en pleno Tsūga: mientras lo mantenga solo puede usar jutsus del clan Inuzuka. Para otro, antes tiene que dejarlo.` : null;
/** Gira desde un turno anterior y en este aún no ha embestido: usar otro jutsu es dejarlo, sin pedirlo aparte (Ivan, 27-12-2026). */
export const puedeDejarDeGirar = (c: Combate, p: Participante): boolean => {
  const m = girando(p);
  // Si el turno se para en cada segundo, lo deshace el jugador cuando quiera (parada.ts; Ivan, 29-12-2026).
  if (c.enCurso && !c.enCurso.acabado && (p.esPJ || buscarParticipante(c, p.invocador ?? "")?.esPJ)) return false;
  return !!m && (m.desde ?? 0) < c.turno && !(c.pendientes ?? []).some((x) => x.tecnica.id === TSUGA && (x.atacante === p.nombre || x.tecnica.conNinken?.includes(p.nombre)));
};

/**
 * Deshacerlo en un segundo concreto (Ivan, 29-12-2026: «si yo la deshago en el segundo 1, en el segundo 2 ya no tengo la
 * técnica activada y puedo elegir otras»). No gasta acción, corta ahí su avance y queda en cooldown como toda mantenida.
 */
export function dejarElTsuga(c: Combate, s: number): string[] {
  return c.participantes.flatMap((p) => {
    if (p.dejaDeGirar === undefined || p.dejaDeGirar >= s) return [];
    delete p.dejaDeGirar;
    return desactivarMantenida(p, TSUGA) ? [`${p.nombre} deshace el Tsūga: ya no gira.`] : [];
  });
}

/**
 * Interrumpirlo lo para (Ivan, 29-12-2026): una técnica que interrumpe y le da, o quedar aturdido, inmovilizado o sin poder
 * actuar. Pierde lo que aún no ha golpeado y las embestidas de los segundos siguientes, y queda en cooldown. Con `ya`, también
 * la de este segundo; sin él, esa sale igual, como todo lo del mismo segundo. El Nikudan Sensha vuelve al Baika.
 */
export function cortarGiro(c: Combate, p: Participante, ya = false): string | null {
  const m = girando(p);
  if (!m && !rodando(p)) return null;
  const id = m ? TSUGA : NIKUDAN;
  const lista = c.pendientes ?? [];
  const pierde = (x: Pendiente) => !!x.tecnica.taladro && x.tecnica.id === id && !x.pasado && !x.resueltoContra.length && (ya || (x.segundo ?? 1) > (c.segundo ?? 0));
  const suyas = lista.filter((x) => x.atacante === p.nombre && pierde(x));
  const lineas = new Set([...suyas, ...suyas.flatMap((x) => otrasLineas(c, x).filter(pierde))]);
  c.pendientes = lista.filter((x) => !lineas.has(x));
  const e = c.enCurso;
  if (e) e.acciones = e.acciones.filter((a) => a.cae <= e.segundo || a.lanza.id !== id || (p.esPJ ? !!a.lanza.clon : a.lanza.clon !== p.nombre));
  if (!m) return volverAlBaika(p);
  delete p.dejaDeGirar;
  desactivarMantenida(p, TSUGA);
  return `Interrumpen el ${m.forma ?? "Tsūga"} de ${p.nombre}: deja de girar.`;
}
/** A quién le han dejado sin poder seguir girando. */
export const girosCortados = (c: Combate): string[] =>
  c.participantes.flatMap((p) => ((girando(p) || rodando(p)) && (estaInconsciente(p) || motivoInmovilizado(p) || (!p.aturdido && p.efectos.some((e) => e.nombre === "Aturdido"))) ? (cortarGiro(c, p) ?? []) : []));

/** «Si no, el nivel del jutsu se reduce según la Destreza (mínimo nivel 1), solo a efectos de que el oponente la esquive.» */
export function menosNivelDeTsuga(c: Combate, a: Participante, o: Participante, t: TecnicaLanzada): number {
  if (t.id !== TSUGA || a.especialidades?.includes(SORETSU) || quienLoRastrea(c, a, o)) return 0;
  const dueño = (esNinken(a) && buscarParticipante(c, a.invocador!)) || a;
  return Math.max(0, Math.min(t.nivel - 1, 6 - modDe(dueño.atributos, "DES")));
}
