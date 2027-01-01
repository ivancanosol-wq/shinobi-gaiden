/**
 * Combate: herramientas de Bukijutsu (Uso De Herramientas, BUKI003R; objetos.md; Ivan, 22-12-2026).
 *
 * - Atar una herramienta (hilo metálico, sello explosivo, bomba de humo) a un arma cuesta 1 acción,
 *   al lanzarla o antes; unir sello e hilo a la misma, el turno completo. Con Kōgu No Ketsugō
 *   (BUKI303E) atar una herramienta no cuesta nada, y al empezar el combate se dice qué
 *   combinaciones se llevaban ya hechas (Ivan, 22-12-2026).
 * - Hilo metálico: +1 nivel para esquivar el arma. Si queda clavada, con 1 acción se tira del hilo y
 *   vuelve en línea recta: es un ataque contra quien pille por el camino. Mide [MDESx5].
 * - Sello explosivo: al lanzarlo se dice si estalla al llegar (sale recto y explota en el primero que
 *   encuentra, en lo que lo pare o en el punto al que va) o si el arma queda clavada con él. Clavada, su
 *   dueño la detona con 1 acción desde el turno siguiente. La explosión alcanza a todos los que
 *   estén en su Radio, sean del bando que sean, y también a quien la provoca.
 * - Kunai Granada: con hilo o sello, clavada, se detona. Sin sello suelta las hojas en su Radio y se
 *   queda ahí, ya sin hojas; con sello suma sus efectos y su Radio a la explosión y se rompe del todo hasta que acabe el combate.
 * - Un sello explosivo solo se lanza unido a un arma. Suelto se coloca (Uso De Herramientas, 1 acción) a
 *   2 m o menos, y desde ahí es como un arma clavada con sello: se detona o se recoge (Ivan, 25-12-2026).
 *   También se le pega a una persona y va con ella; al detonar uno estallan los que tenga al alcance (cadena.ts; Ivan, 26-12-2026).
 * - Bomba de humo: 2 turnos de humo en [MDESx2]. Dentro es humo denso como el de la escena (Ivan,
 *   22-12-2026: «sería como la niebla»): Reducción de Visión 10 a quien no vea a través. Quien está dentro suma su [MINTx1] a su Sigilo al
 *   ocultarse; quien tenga menos Destreza que el que la lanza pierde 2 segundos.
 *   Su dueño puede soltar el hilo, que queda clavado donde está, y volver a cogerlo a 2 m o menos,
 *   sin gastar nada (Ivan, 23-12-2026). Suelto no se tira de él ni es una trampa, pero su sombra sigue.
 * - Un arma clavada la recoge cualquiera con 1 acción a 2 metros o menos. Al ganar, el PJ recupera
 *   las suyas (`armasAlGanar`; Ivan, 23-12-2026).
 */
import { recuperarMunicion } from "./armas-turno.js";
import { accionesLibres, gastarAccion } from "./acciones.js";
import { UNOS_SEGUNDOS, declararSinAccion } from "./aldea.js";
import { aplicarEfecto, efectosAlCuerpo, estaInconsciente, puntoPedido, recibir } from "./ataque.js";
import { quedanEnOla } from "./ola.js";
import type { ArmaClavada, Combate, Participante, Pendiente, TecnicaLanzada } from "./base.js";
import { tiradaSigilo } from "./comparativas.js";
import type { Aleatorio } from "../dados.js";
import { explosionEnCeniza } from "./ceniza.js";
import { fueraPorSello } from "./cuerpo-ajeno.js";
import { atributosEnCombate, buscarParticipante, delBandoPJ, motivoNoActua, normal } from "./preparar.js";
import { distanciaEntre, type Punto } from "./posiciones.js";
import { enNube, formulaDe, ponerNube, reduccionVision } from "./tecnicas.js";
import { SEGUNDOS, ordenar, porSegundos, segundoDe } from "./segundos.js";
import { cubre } from "./trayectoria.js";
import type { EfectoCalculado } from "../pasivas.js";
import { encadenar } from "./cadena.js";
import { dañoPorTamano, efectosDeGranada, efectosDeUnSello, rompeLaGranada } from "../armas.js";
import { accionesCon, hastaElTurno } from "../tablas/momento.js";
import { esCadena, corchete, cubreObjeto, filasDeObjeto, tamanoDeObjeto } from "../tablas/objetos.js";
import { efectosDe } from "../pasivas.js";

export const ID_KOGU = "BUKI303E";
/** Shunkan Riyō: en 1 segundo, lo que pide un turno completo, gastando dos cargas. */
export const ID_SHUNKAN = "BUKI301E";
const ID_HERRAMIENTAS = "BUKI003R";
/** Metros para recoger un arma a mano. */
export const ALCANCE_RECOGER = 2;
const SELLO = "Sello explosivo";
const GRANADA = "Kunai Granada";
const HILO = "Hilo metálico";
const HUMO = "Bomba de humo";
/** El hilo se oculta con más Sigilo que quien lo lleva (objetos.md). */
export const sigiloDelHilo = (p: Participante): number => formulaDe(p, corchete(HILO, "de Sigilo", ["Ocultar"]));
const BOMBA_DE_HUMO = "OBJETO:bomba-de-humo";

export const esHilo = (n: string) => /^hilo metalico$/.test(normal(n).trim());
export const esSello = (n: string) => /^sellos? explosivos?$/.test(normal(n).trim());
export const esBombaDeHumo = (n: string) => /^bombas? de humo$/.test(normal(n).trim());
export const esGranada = (n: string) => /^(kunai granada|granada kunai)$/.test(normal(n).trim());
/** Se atan a un arma. Las cadenas de unas espadas, también («Combinar objetos»). */
export const seAta = (n: string) => esHilo(n) || esSello(n) || esBombaDeHumo(n) || esCadena(n);

/** «Kunai con Hilo metálico» → el arma y lo que lleva atado. */
export function partesDeArma(nombre: string): { arma: string; lleva: string[] } {
  const [arma = nombre, ...lleva] = nombre.split(" con ");
  return { arma, lleva };
}
export const conLoAtado = (arma: string, lleva: string[]) => [arma, ...lleva].join(" con ");
/** El arma como la ve quien no ha descubierto su hilo. */
export function sinHilo(nombre: string): string {
  const { arma, lleva } = partesDeArma(nombre);
  return conLoAtado(arma, lleva.filter((h) => !esHilo(h)));
}

/**
 * Un rival arroja un arma con hilo: el PJ lo ve si le gana en Sigilo, con el [MINTx1] del hilo
 * (objetos.md), como el de una trampa (Ivan, 23-12-2026: «sale si se detecta el sigilo»). Una
 * tirada por lanzamiento. Las reglas del arma son las mismas lo vea o no.
 */
export function descubrirHilo(c: Combate | undefined, p: Participante, t: TecnicaLanzada, rng?: Aleatorio): string[] {
  const pj = c?.participantes.find((x) => x.esPJ);
  if (!c || !pj || delBandoPJ(c, p) || !t.arrojadas?.some((n) => partesDeArma(n).lleva.some(esHilo))) return [];
  const r = tiradaSigilo(p.cuerpoActual.sigilo + sigiloDelHilo(p), 0, rng, Math.max(0, pj.cuerpoActual.sigilo - reduccionVision(pj)));
  t.hiloVisto = r.detectada && !estaInconsciente(pj);
  return [`${pj.nombre} ${t.hiloVisto ? "ve" : "no ve"} el hilo atado (Sigilo ${r.busca} contra ${r.oculto})${t.hiloVisto ? "" : ": no lo cuentes"}.`];
}

// ---------------------------------------------------------------------------
// Atar
// ---------------------------------------------------------------------------

type QuienAta = Pick<Participante, "especialidades" | "atadas"> & { esPJ?: boolean };

/** Sello explosivo e hilo metálico en la misma arma: herramienta compleja, un turno completo (BUKI003R). */
export const ACCIONES_COMPLEJA = 3;
const esCompleja = (lleva: string[]) => lleva.some(esSello) && lleva.some(esHilo);

/** Unidades de una herramienta que lleva encima; sin decirlo (un NPC), las que hagan falta. */
export type CuantasLleva = (nombre: string) => number;

/**
 * Acciones de unir herramientas a un arma que ya lleva `tiene`. Con Kōgu No Ketsugō, las sueltas no
 * cuestan; la combinación de sello e hilo solo sale gratis si se llevaba ya preparada (prepararAntes).
 * Un NPC con ella las lleva todas preparadas. Con Shunkan Riyō (BUKI301E), sello e hilo se unen en 1
 * acción y gasta dos de cada uno que pone (`dobles`: los de más); si no le llegan (`sobran`), el
 * turno completo (Ivan, 22-12-2026).
 */
function accionesDeUnir(p: QuienAta, tiene: string[], nuevas: string[], sobran: CuantasLleva = () => Infinity): { acciones: number; dobles: string[] } {
  const kogu = !!p.especialidades?.includes(ID_KOGU);
  const una = accionesCon(ID_KOGU, "Combinar objetos", p.especialidades, { golpe: { id: "Ataque" }, hay: ["Con una mano libre"] }) ?? 1;
  if (!nuevas.length || (kogu && p.esPJ === false)) return { acciones: 0, dobles: [] };
  const compleja = esCompleja([...tiene, ...nuevas]) && !esCompleja(tiene);
  const suyas = nuevas.filter((h) => esSello(h) || esHilo(h));
  const rapida = compleja && !!p.especialidades?.includes(ID_SHUNKAN) && suyas.every((h) => sobran(h) >= 1);
  const sueltas = compleja ? nuevas.length - suyas.length : nuevas.length;
  const conShunkan = accionesCon(ID_SHUNKAN, "Herramienta", p.especialidades) ?? ACCIONES_COMPLEJA;
  return { acciones: (rapida ? conShunkan : compleja ? ACCIONES_COMPLEJA : 0) + sueltas * una, dobles: rapida ? suyas : [] };
}

/** Cuántas de esa herramienta hay en unas armas ya preparadas. */
const enArmas = (armas: string[], h: string) => armas.flatMap((a) => partesDeArma(a).lleva).filter((x) => x === h).length;

/** Una herramienta por arma, por turnos, en el orden en que se dicen. */
export function repartirAtado(armas: string[], herramientas: string[]): string[] {
  // Las cadenas van unidas a la primera espada, salvo si solo lleva eso.
  const cadenas = armas.every(esCadena) ? [] : armas.filter(esCadena);
  const suyas = armas.filter((a) => !cadenas.includes(a));
  return suyas.map((a, i) => conLoAtado(a === "Arco y Flechas" ? "Flecha" : a, [...(i ? [] : cadenas), ...herramientas.filter((_, j) => j % suyas.length === i)]));
}

/** Acciones que cuesta atar lo que llevan esas armas, lo que quedaría preparado después y lo que gasta de más Shunkan Riyō. `lleva`: lo que tiene encima antes de lanzarlas. */
export function costeDeAtar(p: QuienAta, armas: string[], lleva?: CuantasLleva): { acciones: number; quedan: string[]; dobles: string[] } {
  const quedan = [...(p.atadas ?? [])];
  // Primero, qué armas salen de las ya preparadas.
  const unir: { tiene: string[]; nuevas: string[] }[] = [];
  for (const nombre of armas) {
    const { arma, lleva: atado } = partesDeArma(nombre);
    const pide = atado.filter(seAta);
    if (!pide.length) continue;
    // De las preparadas de esa arma, la que más lleva de lo que pide y nada de más.
    let cual = -1;
    let tiene: string[] = [];
    for (const [i, q] of quedan.entries()) {
      const x = partesDeArma(q);
      if (x.arma !== arma || x.lleva.length <= tiene.length || !x.lleva.every((h) => pide.includes(h))) continue;
      cual = i;
      tiene = x.lleva;
    }
    if (cual >= 0) quedan.splice(cual, 1);
    unir.push({ tiene, nuevas: pide.filter((h) => !tiene.includes(h)) });
  }
  // Para gastar el doble solo vale lo que no va en estas armas ni en otras preparadas.
  const dobles: string[] = [];
  const sobran: CuantasLleva = (h) => (lleva ? lleva(h) - enArmas([...quedan, ...armas], h) - dobles.filter((x) => x === h).length : Infinity);
  let acciones = 0;
  for (const { tiene, nuevas } of unir) {
    const une = accionesDeUnir(p, tiene, nuevas, sobran);
    acciones += une.acciones;
    dobles.push(...une.dobles);
  }
  return { acciones, quedan, dobles };
}

/** Lo mismo con lo que elige en las ventanas del turno: sus armas y sus herramientas, sueltas. */
export const accionesDeAtar = (p: QuienAta, armas: string[], herramientas: string[], lleva?: CuantasLleva) => costeDeAtar(p, repartirAtado(armas, herramientas), lleva);

/** Al lanzarlas: por qué no le da tiempo a atarlas (además de la acción de la técnica), o null. */
export function motivoAtar(p: Participante, armas: string[], lleva?: CuantasLleva, deLaTecnica = 1): string | null {
  const { acciones } = costeDeAtar(p, armas, lleva);
  const libres = accionesLibres(p);
  return acciones && acciones + deLaTecnica > libres
    ? `Atar una herramienta a un arma cuesta 1 acción, y unirle sello e hilo, ${ACCIONES_COMPLEJA} (BUKI003R; 1 con Shunkan Riyō y dos de cada uno): esto gasta ${acciones + deLaTecnica} acciones y a ${p.nombre} le quedan ${libres}. Puede atarla antes, en otro turno.`
    : null;
}
export function pagarAtado(p: Participante, armas: string[], lleva?: CuantasLleva): string | null {
  const { acciones, quedan, dobles } = costeDeAtar(p, armas, lleva);
  p.acciones = (p.acciones ?? 0) + acciones;
  // Las cadenas no se sueltan al golpear: siguen unidas para el ataque siguiente.
  quedan.push(...armas.flatMap((x) => { const { arma, lleva: l } = partesDeArma(x); return l.some(esCadena) ? [conLoAtado(arma, l.filter(esCadena))] : []; }));
  if (quedan.length) p.atadas = quedan;
  else delete p.atadas;
  return acciones ? `Atar ${acciones > 1 ? "las herramientas" : "la herramienta"} le cuesta ${acciones} ${acciones > 1 ? "acciones" : "acción"} más.${fraseDobles(dobles)}` : null;
}

const fraseDobles = (dobles: string[]) => (dobles.length ? ` Con Shunkan Riyō gasta de más: ${dobles.join(" y ")}.` : "");

/** Dejarla atada para lanzarla después: 1 acción, o el turno completo si une sello e hilo (1 y el doble de gasto con Shunkan Riyō: `dobles`, lo que gasta ya). */
export function atar(p: Participante, arma: string, herramientas: string[], lleva?: CuantasLleva): { motivo: string } | { resumen: string; dobles: string[] } {
  const no = herramientas.find((h) => !seAta(h));
  if (no) return { motivo: `${no} no se ata a un arma: hilo metálico, sello explosivo o bomba de humo.` };
  const inm = motivoNoActua(p);
  if (inm) return { motivo: inm };
  // Lo que ya va atado a otras armas y lo que pone ahora no sobra.
  const sobran: CuantasLleva = (h) => (lleva ? lleva(h) - enArmas(p.atadas ?? [], h) - 1 : Infinity);
  const { acciones: cuesta, dobles } = accionesDeUnir(p, [], herramientas, sobran);
  const libres = accionesLibres(p);
  if (cuesta > libres) return { motivo: `Atarle ${herramientas.join(" y ")} cuesta ${cuesta} ${cuesta > 1 ? "acciones" : "acción"} (BUKI003R) y a ${p.nombre} le quedan ${libres}.` };
  if (cuesta) p.acciones = (p.acciones ?? 0) + cuesta;
  const nombre = conLoAtado(arma, herramientas);
  p.atadas = [...(p.atadas ?? []), nombre];
  return { resumen: `${p.nombre} deja preparado ${nombre}.${fraseDobles(dobles)}`, dobles };
}

/** Si toca preguntarle al jugador qué lleva preparado: con Kōgu No Ketsugō, en el turno 1, antes de actuar y una sola vez. */
export function puedePreparar(c: Combate): boolean {
  const pj = c.participantes.find((p) => p.esPJ);
  return !!pj?.especialidades?.includes(ID_KOGU) && c.turno === 1 && !c.preparadoPJ && !(pj.acciones ?? 0);
}

/**
 * Kōgu No Ketsugō (BUKI303E): las combinaciones que el PJ ya llevaba hechas antes del combate, sin
 * límite y sin gastar acciones (Ivan, 22-12-2026). Vacío: no lleva ninguna. Que las lleve en el
 * inventario lo mira el servidor.
 */
export function prepararAntes(c: Combate, armas: { arma: string; lleva: string[] }[]): { motivo: string } | { resumen: string } {
  if (!puedePreparar(c)) return { motivo: "Lo que llevas preparado de antes solo se dice al empezar el combate, con Kōgu No Ketsugō y antes de actuar." };
  const pj = c.participantes.find((p) => p.esPJ)!;
  for (const { arma, lleva } of armas) {
    const no = lleva.find((h) => !seAta(h));
    if (no) return { motivo: `${no} no se ata a un arma: hilo metálico, sello explosivo o bomba de humo.` };
    if (!lleva.length || new Set(lleva).size !== lleva.length) return { motivo: `Elige qué lleva atado ${arma}, una vez cada herramienta.` };
  }
  c.preparadoPJ = true;
  const nombres = armas.map((x) => conLoAtado(x.arma, x.lleva));
  if (nombres.length) pj.atadas = nombres;
  return { resumen: nombres.length ? `Llevas preparado: ${nombres.join(", ")}.` : "No llevas nada preparado." };
}

// ---------------------------------------------------------------------------
// Explosiones
// ---------------------------------------------------------------------------

/** Por qué no puede usar ahora un arma clavada suya, o null. */
const noActua = (p: Participante) => (estaInconsciente(p) ? `${p.nombre} está inconsciente.` : motivoNoActua(p));

/** A quiénes de los que pilló la explosión les falta reaccionar. Quien ya ha salido de su Radio no la recibe. */
export function quedanEnExplosion(c: Combate, x: Pendiente): string[] {
  if (x.tecnica.ola) return quedanEnOla(c, x.atacante, x.tecnica, x.resueltoContra);
  const { centro, efectos } = x.tecnica;
  const radio = efectos.find((e) => e.tipo === "de Radio")?.valor ?? 0;
  return (x.alcanza ?? []).filter((n) => {
    const p = buscarParticipante(c, n);
    return !!p?.pos && !!centro && !p.escapado && !estaInconsciente(p) && !x.resueltoContra.includes(n) && distanciaEntre(p.pos, centro) <= radio + 0.05;
  });
}

/** Quien provoca una explosión la recibe sin reaccionar. */
export function leEstalla(dueño: Participante, tecnica: TecnicaLanzada): string {
  const daño = tecnica.efectos.filter((e) => e.tipo === "de Daño").reduce((s, e) => s + (e.valor ?? 0), 0);
  recibir(dueño, daño, efectosAlCuerpo(tecnica.efectos, tecnica.id), tecnica);
  return `Le pilla a ${dueño.nombre}, que la ha provocado: ${daño} de Daño (${dueño.vida} / ${dueño.vidaMax} PV).`;
}

/** Ha estallado al llegar (`explosion`, ya sin el arma): la recibe quien la lanzó y queda pendiente contra los demás de su Radio. */
export function alcanzarAlResto(c: Combate, dueño: Participante, x: Pendiente, explosion: TecnicaLanzada): string {
  const radio = explosion.efectos.find((e) => e.tipo === "de Radio")?.valor ?? 0;
  const pilla = c.participantes.filter((p) => p.pos && !p.escapado && !estaInconsciente(p) && !x.resueltoContra.includes(p.nombre) && distanciaEntre(p.pos, x.tecnica.centro!) <= radio + 0.05);
  const frases: string[] = [];
  if (pilla.includes(dueño)) {
    frases.push(leEstalla(dueño, explosion));
    x.resueltoContra.push(dueño.nombre);
  }
  x.alcanza = pilla.filter((p) => p !== dueño).map((p) => p.nombre);
  if (x.alcanza.length) frases.push(`La explosión pilla también a ${x.alcanza.join(" y a ")}: resuélvela contra cada uno, con su reacción (resolver_ataque, tecnica ${explosion.id}).`);
  return frases.map((f) => ` ${f}`).join("");
}

/** El sello pegado a otro acaba de estallar: si quien lo detona está dentro del Radio, le pilla. */
export function alcanzaAlDueño(c: Combate, dueño: Participante, x: Pendiente): string {
  const { pegadoA, centro, efectos } = x.tecnica;
  const radio = efectos.find((e) => e.tipo === "de Radio")?.valor ?? 0;
  return pegadoA && centro && x.resueltoContra.length === 1 && dueño.pos && distanciaEntre(dueño.pos, centro) <= radio + 0.05 ? leEstalla(dueño, x.tecnica) : "";
}

/** Algo estalla en un punto: daña a quien lo provoca si está dentro y queda pendiente contra los demás. */
export function estallar(c: Combate, dueño: Participante, punto: Punto, t: Pick<TecnicaLanzada, "nombre" | "nivel" | "efectos" | "explosivo"> & Partial<Pick<TecnicaLanzada, "id" | "naturaleza" | "pegadoA">>, respuesta?: string): string {
  const radio = t.efectos.find((e) => e.tipo === "de Radio")!.valor!;
  const tecnica: TecnicaLanzada = { id: ID_HERRAMIENTAS, naturaleza: "Bukijutsu", suelta: true, centro: { ...punto }, ...t };
  const pilla = c.participantes.filter((p) => p.pos && !p.escapado && !estaInconsciente(p) && distanciaEntre(p.pos, punto) <= radio + 0.05);
  const frases = [`${t.nombre} en (${punto.x}, ${punto.y}), ${radio} m de Radio.`];
  const otros = pilla.filter((p) => p !== dueño).map((p) => p.nombre);
  // Pegado a alguien, no se sabe dónde estalla hasta su segundo (alcanzaAlDueño).
  if (pilla.includes(dueño) && !(t.pegadoA && otros.length)) frases.push(leEstalla(dueño, tecnica));
  if (otros.length) {
    declararSinAccion(c, dueño, tecnica, respuesta).alcanza = otros;
    frases.push(`Pilla a ${otros.join(" y a ")}: resuélvela contra cada uno, con su reacción (resolver_ataque, atacante ${dueño.nombre}, tecnica ${tecnica.id}).`);
  } else if (!pilla.length) frases.push("No pilla a nadie.");
  // Un sello que alcanza la ceniza de los Sarutobi la enciende (ceniza.ts).
  return frases.join(" ") + (t.explosivo || t.id ? explosionEnCeniza(c, punto, radio, respuesta) : "");
}

/** Lo que hacen `sellos` sellos de esa persona al estallar juntos, con la Kunai Granada si la llevan. */
export function efectosDeSellos(p: Participante, sellos = 1, granada = false): EfectoCalculado[] {
  const atr = atributosEnCombate(p);
  const suma = efectosDeUnSello(atr).map((e) => ({ ...e, valor: e.tipo === "de Radio" ? e.valor : (e.valor ?? 0) * sellos }));
  for (const e of granada ? efectosDeGranada(atr, 0, true) : []) {
    const ya = suma.find((y) => y.tipo === e.tipo);
    if (ya) ya.valor = (ya.valor ?? 0) + (e.valor ?? 0);
    else suma.push({ ...e });
  }
  return suma;
}

/** Estallan `sellos` sellos en un punto, con la Kunai Granada si la llevan. */
export function explotar(c: Combate, dueño: Participante, punto: Punto, sellos = 1, granada = false, respuesta?: string, pegadoA?: string): string {
  return estallar(
    c,
    dueño,
    punto,
    {
      nombre: granada ? "Kunai Granada con sello explosivo" : "Sello explosivo",
      nivel: 0,
      explosivo: true,
      ...(pegadoA ? { pegadoA } : {}),
      efectos: efectosDeSellos(dueño, sellos, granada),
    },
    respuesta,
  );
}

/** Las hojas de la Kunai Granada: su daño de arma grande y su Sangrado. */
const soltarHojas = (c: Combate, dueño: Participante, punto: Punto, respuesta?: string): string =>
  estallar(
    c,
    dueño,
    punto,
    {
      nombre: "Hojas de la Kunai Granada",
      nivel: 0,
      efectos: [...efectosDe(dañoPorTamano(tamanoDeObjeto(GRANADA)!), atributosEnCombate(dueño), 0), ...efectosDeGranada(atributosEnCombate(dueño))],
    },
    respuesta,
  );

// ---------------------------------------------------------------------------
// Armas clavadas
// ---------------------------------------------------------------------------

const clavadaNumero = (c: Combate, numero: number) => (c.clavadas ?? []).find((k) => k.id === numero);
const quitarClavada = (c: Combate, k: ArmaClavada) => {
  c.clavadas = (c.clavadas ?? []).filter((x) => x !== k);
};

export const largoDelHilo = (p: Participante) => formulaDe(p, corchete(HILO, "Aumento de alcance", ["Agarre"]));

/** Qué puede hacer ese participante ahora con un arma clavada. */
export function usosDeClavada(c: Combate, p: Participante, k: ArmaClavada): ("detonar" | "tirar_hilo" | "recoger")[] {
  if (!p.pos) return [];
  llevarPegados(c);
  const { arma, lleva } = partesDeArma(k.nombre);
  const suya = k.de === p.nombre;
  const cerca = distanciaEntre(p.pos, k);
  const conHilo = lleva.some(esHilo) && !k.suelto && cerca <= largoDelHilo(p) + 0.05;
  return [
    ...(suya && c.turno >= k.desde && ([arma, ...lleva].some(esSello) || (esGranada(arma) && !k.sinHojas && conHilo)) ? (["detonar"] as const) : []),
    ...(suya && conHilo ? (["tirar_hilo"] as const) : []),
    ...(cerca <= ALCANCE_RECOGER + 0.05 ? (["recoger"] as const) : []),
  ];
}

/** Sale en el segundo de la acción que acaba de gastar, no en el 1 (segundos.ts). */
function enSuAccion(c: Combate, p: Participante, x: Pendiente): void {
  if (!porSegundos(c)) return;
  x.segundo = Math.max(c.segundo ?? 1, Math.min(SEGUNDOS, segundoDe(c, p)));
  ordenar(c);
}

/** La granada que estalla con un sello se queda ahí, rota hasta que acabe el combate (Romper [Todo]). */
function dejarRota(k: ArmaClavada, arma: string): void {
  k.nombre = arma;
  k.sinHojas = true;
  k.rota = rompeLaGranada(true);
}
/** La misma, si ha estallado al llegar. */
export function granadaRotaEn(c: Combate, dueño: Participante, punto: Punto): void {
  c.ultimaClavada = (c.ultimaClavada ?? 0) + 1;
  c.clavadas = [...(c.clavadas ?? []), { id: c.ultimaClavada, desde: c.turno + 1, nombre: GRANADA, de: dueño.nombre, x: redondeo(punto.x), y: redondeo(punto.y), sinHojas: true, rota: rompeLaGranada(true) }];
}

/** Detona un arma clavada con sello, o suelta las hojas de una Kunai Granada con hilo: 1 acción. */
export function detonarClavada(c: Combate, p: Participante, numero: number, respuesta?: string): { motivo: string } | { resumen: string } {
  llevarPegados(c);
  const k = clavadaNumero(c, numero);
  if (!k || k.de !== p.nombre) return { motivo: `${p.nombre} no tiene clavada el arma n.º ${numero}.` };
  const { arma, lleva } = partesDeArma(k.nombre);
  const sellos = [arma, ...lleva].filter(esSello).length;
  const conHojas = esGranada(arma) && !k.sinHojas;
  const llevaba = k.nombre;
  if (!sellos && !esGranada(arma)) return { motivo: `${k.nombre} no lleva sello explosivo.` };
  if (c.turno < k.desde) return { motivo: `${k.nombre} se acaba de ${k.colocado ? "colocar" : "clavar"}: se detona desde el turno siguiente.` };
  if (!usosDeClavada(c, p, k).includes("detonar")) return { motivo: k.sinHojas ? `${arma} ya ha soltado las hojas.` : `Para soltar las hojas de ${arma} hace falta un hilo atado, en la mano y que llegue (${largoDelHilo(p)} m).` };
  const no = noActua(p) ?? gastarAccion(p);
  if (no) return { motivo: no };
  const antes = c.ultimoAtaque;
  /** Estalla en el segundo de esa acción. */
  const suya = () => (c.ultimoAtaque === antes ? undefined : c.pendientes?.find((x) => x.id === c.ultimoAtaque && x.alcanza));
  if (sellos) {
    if (esGranada(arma)) dejarRota(k, arma);
    else quitarClavada(c, k);
    const estalla = explotar(c, p, k, sellos, conHojas, respuesta, k.pegado);
    const x = suya();
    if (x) {
      x.detona = k;
      enSuAccion(c, p, x);
    }
    // Los que tenga al alcance: en su segundo o, si no espera a nadie, ya (cadena.ts).
    const sitio = x?.tecnica.centro ?? { x: k.x, y: k.y };
    const espera = !!x && porSegundos(c) && (x.segundo ?? 1) > (c.segundo ?? 0);
    const previos = c.pendientes ?? [];
    const cadena = espera ? "" : encadenar(c, p, { sitio, radio: radioDeSellos(p, conHojas), ...(k.pegado ? { pegado: k.pegado } : {}) }, x, respuesta);
    if (cadena) for (const y of (c.pendientes ?? []).filter((z) => !previos.includes(z))) enSuAccion(c, p, y);
    return { resumen: `${p.nombre} detona ${llevaba}${k.pegado ? `, pegado a ${k.pegado}` : ""}. ${estalla}${cadena && ` ${cadena}`}` };
  }
  k.sinHojas = true;
  k.rota = rompeLaGranada(false);
  return { resumen: `${p.nombre} tira del hilo y ${arma} suelta las hojas. ${soltarHojas(c, p, k, respuesta)}` };
}

const redondeo = (n: number) => Math.round(n * 10) / 10;
/** Deja `cuantos` sellos sueltos en un sitio o, con `pegado`, en el cuerpo de alguien. Devuelve sus números. */
function ponerSellos(c: Combate, p: Participante, cuantos: number, sitio: Punto, pegado?: string): string {
  const puestos: ArmaClavada[] = Array.from({ length: cuantos }, () => {
    c.ultimaClavada = (c.ultimaClavada ?? 0) + 1;
    return { id: c.ultimaClavada, desde: c.turno + 1, nombre: SELLO, de: p.nombre, colocado: true, ...(pegado ? { pegado } : {}), ...sitio };
  });
  c.clavadas = [...(c.clavadas ?? []), ...puestos];
  return `${cuantos > 1 ? `${cuantos} sellos explosivos` : "un sello explosivo"} (${puestos.map((k) => `n.º ${k.id}`).join(", ")})`;
}
const radioDeSellos = (p: Participante, granada = false) => efectosDeSellos(p, 1, granada).find((e) => e.tipo === "de Radio")!.valor!;
const DETONAR = "desde el turno siguiente, con 1 acción (herramienta, «detonar»)";
/** Hacia ese punto, sin pasar de ALCANCE_RECOGER. */
function alAlcance(p: Participante, punto: Punto): { sitio: Punto; corto: boolean } {
  const { x, y, z } = p.pos!;
  const metros = Math.hypot(punto.x - x, punto.y - y);
  const parte = metros > ALCANCE_RECOGER ? ALCANCE_RECOGER / metros : 1;
  return { sitio: { x: redondeo(x + (punto.x - x) * parte), y: redondeo(y + (punto.y - y) * parte), ...(z ? { z } : {}) }, corto: parte < 1 };
}

/**
 * Coloca los sellos sueltos de lo último que ha usado, en el suelo o pegados a lo que haya: donde diga
 * («x, y» o un personaje) si está a ALCANCE_RECOGER o menos; si no, lo más cerca que llega; sin decirlo, a
 * sus pies (Ivan, 25-12-2026: sueltos, «solo colocar»). No estallan hasta que los detone, desde el turno siguiente.
 *
 * A una persona se le pegan y van con ella (Ivan, 26-12-2026). Hay que tocarla a 2 m o menos: contra un rival queda
 * como un ataque sin daño, que puede esquivar (`pegarSellos`, al resolverse); a uno de los suyos o a quien está
 * inconsciente, sin más. Un punto a medio metro o menos de alguien es esa persona: las ventanas solo dan puntos.
 */
export function colocarSellos(c: Combate, p: Participante, donde = "", respuesta?: string): string | null {
  const t = p.ultima;
  const cuantos = t?.sellos ?? 0;
  if (!t || !cuantos || !p.pos) return null;
  t.sellos = 0;
  const pedido = donde ? puntoPedido(c, donde) : {};
  const o = pedido.persona ?? (pedido.punto && c.participantes.find((q) => q !== p && q.pos && !q.escapado && distanciaEntre(q.pos, pedido.punto!) <= 0.5));
  if (o === p && o.pos) return `${p.nombre} se pega ${ponerSellos(c, p, cuantos, o.pos, o.nombre)}. No estalla hasta que lo detone, ${DETONAR}.`;
  if (o?.pos) {
    if ((delBandoPJ(c, o) === delBandoPJ(c, p) || estaInconsciente(o)) && distanciaEntre(p.pos, o.pos) <= ALCANCE_RECOGER + 0.05) return `${p.nombre} le pega a ${o.nombre} ${ponerSellos(c, p, cuantos, o.pos, o.nombre)}. No estalla hasta que lo detone, ${DETONAR}.`;
    if (delBandoPJ(c, o) !== delBandoPJ(c, p) && !estaInconsciente(o)) {
      const toque: TecnicaLanzada = { id: ID_HERRAMIENTAS, nombre: cuantos > 1 ? "Pegar sellos explosivos" : "Pegar un sello explosivo", naturaleza: "Bukijutsu", nivel: 0, arma: "empuñada", efectos: [], sellos: 0, pega: cuantos };
      enSuAccion(c, p, declararSinAccion(c, p, toque, respuesta));
      return `${p.nombre} va a pegarle a ${o.nombre} ${cuantos > 1 ? `${cuantos} sellos explosivos` : "un sello explosivo"}: tiene que estar a ${ALCANCE_RECOGER} m o menos y ${o.nombre} puede esquivarlo. Resuélvelo (resolver_ataque, tecnica ${ID_HERRAMIENTAS}): si le toca, el motor se lo pega.`;
    }
  }
  const { sitio, corto } = alAlcance(p, pedido.punto ?? p.pos);
  return `${p.nombre} coloca ${ponerSellos(c, p, cuantos, sitio)} en (${sitio.x}, ${sitio.y})${corto ? `, a ${ALCANCE_RECOGER} m, lo más lejos que llega` : ""}. No estalla hasta que lo detone, ${DETONAR}.`;
}

/** Ya se sabe si le toca: se le pegan, o caen al suelo entre los dos. Bloquear no lo evita: se pegan a lo que pone delante. */
export function pegarSellos(c: Combate, p: Participante, o: Participante, t: TecnicaLanzada, leToca: boolean): string {
  const cuantos = t.pega ?? 0;
  delete t.pega;
  if (!cuantos || !p.pos || !o.pos) return "";
  if (leToca) return `${o.nombre} lleva pegado ${ponerSellos(c, p, cuantos, o.pos, o.nombre)}: va con ${o.nombre}. ${p.nombre} lo detona ${DETONAR}; ${o.nombre} se lo quita con 1 acción cada uno («recoger»).`;
  const { sitio } = alAlcance(p, o.pos);
  return `No se le pega: ${ponerSellos(c, p, cuantos, sitio)} queda en el suelo, en (${sitio.x}, ${sitio.y}).`;
}

/** Los sellos pegados van donde va quien los lleva, y la explosión que aún no ha llegado sale de donde esté. */
export function llevarPegados(c: Combate): void {
  for (const k of c.clavadas ?? []) {
    const o = k.pegado ? buscarParticipante(c, k.pegado) : undefined;
    if (o?.pos && !o.escapado) Object.assign(k, { x: redondeo(o.pos.x), y: redondeo(o.pos.y) });
    // Un clon que se deshace lo deja caer.
    else if (k.pegado && !o) delete k.pegado;
  }
  for (const x of c.pendientes ?? []) {
    const o = x.tecnica.pegadoA && !x.pasado && !x.resueltoContra.length ? buscarParticipante(c, x.tecnica.pegadoA) : undefined;
    if (!o?.pos || !x.tecnica.centro || distanciaEntre(o.pos, x.tecnica.centro) < 0.05) continue;
    x.tecnica.centro = { ...o.pos };
    const radio = x.tecnica.efectos.find((e) => e.tipo === "de Radio")?.valor ?? 0;
    x.alcanza = c.participantes.filter((q) => q.nombre !== x.atacante && q.pos && !q.escapado && !estaInconsciente(q) && distanciaEntre(q.pos, o.pos!) <= radio + 0.05).map((q) => q.nombre);
  }
}

/** Lo que vuelve a la mano de alguien, por sus nombres; `resumen` para el narrador. */
export type Recuperada = { resumen: string; objetos: string[] };
/** Sigue atado: para volver a lanzarla no hay que atarla otra vez. */
function enLaMano(c: Combate, p: Participante, k: ArmaClavada): string[] {
  quitarClavada(c, k);
  const { arma, lleva } = partesDeArma(k.nombre);
  const atado = lleva.filter(seAta).map((h) => conLoAtado(arma, [h]));
  if (atado.length) p.atadas = [...(p.atadas ?? []), ...atado];
  if (k.rota) p.rotas = [...(p.rotas ?? []), { nombre: arma, que: k.rota }];
  recuperarMunicion(p, [arma, ...lleva]);
  return [arma, ...lleva];
}

/** Tira del hilo: el arma vuelve en línea recta y corta a quien pille por el camino. 1 acción. */
export function tirarDelHilo(c: Combate, p: Participante, numero: number, respuesta?: string): { motivo: string } | Recuperada {
  const k = clavadaNumero(c, numero);
  if (!k || k.de !== p.nombre) return { motivo: `${p.nombre} no tiene clavada el arma n.º ${numero}.` };
  if (!partesDeArma(k.nombre).lleva.some(esHilo)) return { motivo: `${k.nombre} no lleva hilo.` };
  if (k.suelto) return { motivo: `${p.nombre} soltó el hilo de ${k.nombre} en (${k.suelto.x}, ${k.suelto.y}): primero tiene que cogerlo, a ${ALCANCE_RECOGER} m o menos.` };
  if (!p.pos || !usosDeClavada(c, p, k).includes("tirar_hilo")) return { motivo: `El hilo de ${p.nombre} mide ${largoDelHilo(p)} m y ${k.nombre} está más lejos.` };
  const no = noActua(p) ?? gastarAccion(p);
  if (no) return { motivo: no };
  const objetos = enLaMano(c, p, k);
  const metros = distanciaEntre(k, p.pos);
  let pilla: string[] = [];
  if (k.golpe && metros >= 1) {
    // Sale de donde está clavada, un paso fuera de lo que la sujeta.
    const m = 0.2 / metros;
    const desde = { x: k.x + (p.pos.x - k.x) * m, y: k.y + (p.pos.y - k.y) * m };
    const vuelta: TecnicaLanzada = {
      ...k.golpe,
      nombre: `${objetos[0]} de vuelta`,
      efectos: [...k.golpe.efectos.filter((e) => !/^de (rango|radio)$/i.test(e.tipo)).map((e) => ({ ...e })), { valor: Math.ceil(metros), tipo: "de Rango" }],
      tiro: { desde, hacia: { ...p.pos }, clavada: true },
    };
    const x = declararSinAccion(c, p, vuelta, respuesta);
    enSuAccion(c, p, x);
    if (cubre(c, x)) c.pendientes = c.pendientes!.filter((y) => y !== x);
    else pilla = c.participantes.filter((q) => q !== p && q.pos && !cubre(c, { ...x, resueltoContra: c.participantes.filter((y) => y !== q).map((y) => y.nombre) })).map((q) => q.nombre);
  }
  return {
    objetos,
    resumen: `${p.nombre} tira del hilo y ${objetos[0]} vuelve a su mano desde (${k.x}, ${k.y}).${pilla.length ? ` Por el camino pasa por donde está ${pilla.join(" y ")}: es un ataque y tiene que reaccionar (resolver_ataque, tecnica ${k.golpe!.id}).` : ""}`,
  };
}

/** Lo que puede decidir ahora con el hilo de un arma suya: soltarlo donde está o volver a cogerlo (Ivan, 23-12-2026). */
export function opcionDelHilo(p: Participante, k: ArmaClavada): "soltar" | "coger" | null {
  if (!p.pos || k.de !== p.nombre || noActua(p) || !partesDeArma(k.nombre).lleva.some(esHilo)) return null;
  if (k.suelto) return distanciaEntre(p.pos, k.suelto) <= ALCANCE_RECOGER + 0.05 ? "coger" : null;
  return distanciaEntre(p.pos, k) <= largoDelHilo(p) + 0.05 ? "soltar" : null;
}

/** Suelta el hilo, que queda clavado donde está su dueño, o vuelve a cogerlo. No gasta nada (Ivan, 23-12-2026). */
export function soltarHilo(c: Combate, p: Participante, numero: number, suelta: boolean): { motivo: string } | { resumen: string } {
  const k = clavadaNumero(c, numero);
  if (!k || k.de !== p.nombre) return { motivo: `${p.nombre} no tiene clavada el arma n.º ${numero}.` };
  if (!partesDeArma(k.nombre).lleva.some(esHilo)) return { motivo: `${k.nombre} no lleva hilo.` };
  if (suelta === !!k.suelto) return { motivo: suelta ? `${p.nombre} ya ha soltado el hilo de ${k.nombre}.` : `${p.nombre} ya lleva el hilo de ${k.nombre}.` };
  if (!opcionDelHilo(p, k)) return { motivo: noActua(p) ?? (suelta ? `El hilo de ${p.nombre} mide ${largoDelHilo(p)} m y ${k.nombre} está más lejos.` : `La punta del hilo está en (${k.suelto!.x}, ${k.suelto!.y}), a más de ${ALCANCE_RECOGER} m de ${p.nombre}.`) };
  if (suelta) {
    k.suelto = { ...p.pos! };
    return { resumen: `${p.nombre} suelta el hilo de ${k.nombre} y lo deja clavado en (${k.suelto.x}, ${k.suelto.y}).` };
  }
  delete k.suelto;
  return { resumen: `${p.nombre} vuelve a coger el hilo de ${k.nombre}.` };
}

/** Las armas clavadas del PJ si su bando ha ganado y él sigue en pie: las recupera (Ivan, 23-12-2026). */
export function armasAlGanar(c: Combate): ArmaClavada[] {
  const pj = c.participantes.find((p) => p.esPJ);
  const rivales = c.participantes.filter((p) => !p.invocador && !delBandoPJ(c, p));
  const enPie = (p: Participante) => !p.escapado && !estaInconsciente(p) && !fueraPorSello(p);
  if (!pj || !enPie(pj) || !rivales.length || rivales.some(enPie)) return [];
  return (c.clavadas ?? []).filter((k) => k.de === pj.nombre);
}

/** Recoger un arma clavada a mano, también la de un rival: 1 acción a 2 m o menos. */
export function recogerClavada(c: Combate, p: Participante, numero: number): { motivo: string } | Recuperada {
  const k = clavadaNumero(c, numero);
  if (!k) return { motivo: `No hay ningún arma clavada con el n.º ${numero}.` };
  if (!usosDeClavada(c, p, k).includes("recoger")) return { motivo: `${k.nombre} está en (${k.x}, ${k.y}), a más de ${ALCANCE_RECOGER} m de ${p.nombre}: primero hay que acercarse.` };
  const no = noActua(p) ?? gastarAccion(p);
  if (no) return { motivo: no };
  return { objetos: enLaMano(c, p, k), resumen: `${p.nombre} recoge ${k.nombre}${k.de === p.nombre ? "" : `, de ${k.de}`}.` };
}

// ---------------------------------------------------------------------------
// Humo
// ---------------------------------------------------------------------------

/** Estalla una bomba de humo en ese punto: una nube de humo con sitio (tecnicas.ts, ponerNube). */
export function soltarHumo(c: Combate, p: Participante, punto: Punto): string {
  const radio = formulaDe(p, `[${cubreObjeto(HUMO)}]`);
  const humo = filasDeObjeto(HUMO, [], { momento: "Al dar" }, { que: "Humo o Niebla" })[0]!;
  const turnos = (hastaElTurno(humo, c.turno) ?? c.turno) - c.turno + 1;
  const avisos = ponerNube(c, p, { tipo: "humo", tecnica: "Bomba de humo", origen: BOMBA_DE_HUMO, turnos, centro: { x: punto.x, y: punto.y, ...(punto.z ? { z: punto.z } : {}) }, radio });
  const dentro = c.participantes.filter((q) => q.pos && !q.escapado && distanciaEntre(q.pos, punto) <= radio + 0.05);
  const contra = corchete(HUMO, "Comparativa", []);
  const lentos = dentro.filter((q) => q !== p && formulaDe(q, contra) < formulaDe(p, contra));
  const quietos = Number(/^(\d+) segundos$/.exec(filasDeObjeto(HUMO, [], { momento: "Al ganar" }, { que: "Inmovilización" })[0]?.["¿Hasta cuándo?"] ?? "")?.[1]);
  if (!quietos) throw new Error("La tabla de la Bomba de humo no dice cuántos segundos inmoviliza.");
  for (const q of lentos) aplicarEfecto(q, { nombre: UNOS_SEGUNDOS, valor: quietos, nivel: null, turnos: null, origen: "Bomba de humo" });
  const nombres = (l: Participante[]) => l.map((q) => q.nombre).join(" y ");
  return [
    ...avisos,
    ...(dentro.length ? [`Dentro: ${nombres(dentro)}; al ocultarse suman su ${corchete(HUMO, "de Sigilo", ["Sigilo"])} al Sigilo.`] : []),
    ...(lentos.length ? [`${nombres(lentos)}, con menos Destreza que ${p.nombre}, no ${lentos.length > 1 ? "pueden" : "puede"} moverse durante ${quietos} segundos.`] : []),
  ].join(" ");
}

/** Si lo último que ha lanzado lleva una bomba de humo: estalla donde cae. Se llama ya sabiendo hacia dónde va. */
export function humoAlLanzar(c: Combate, p: Participante): string | null {
  const t = p.ultima;
  if (!t?.humo) return null;
  delete t.humo;
  const punto = t.centro ?? t.tiro?.hacia ?? p.pos;
  return punto ? soltarHumo(c, p, punto) : null;
}

/** Lo que el humo de una bomba suma al Sigilo de quien se oculta dentro. */
export const sigiloDelHumo = (c: Combate, p: Participante): number => ((c.nubes ?? []).some((n) => n.origen === BOMBA_DE_HUMO && enNube(n, p)) ? formulaDe(p, corchete(HUMO, "de Sigilo", ["Sigilo"])) : 0);
