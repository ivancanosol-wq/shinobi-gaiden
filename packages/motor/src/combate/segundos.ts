/**
 * Combate segundo a segundo (Ivan, 25-12-2026; normas 13.1).
 *
 * - Un turno son 3 segundos: cada uno tiene 1 acción y 1 de movimiento, que van a la vez.
 * - Al empezar, todos tiran iniciativa y declaran de menos a más: quien más saca declara el último
 *   y ve lo que ya han declarado los demás. Cuando han declarado todos se resuelve el segundo 1,
 *   luego el 2 y luego el 3.
 * - Bloquear gasta la acción y el movimiento de ese segundo; la que se deja pasar esperando vale para
 *   bloquear (Ivan, 26-12-2026; `saltados`, acciones.ts).
 * - Lo que llega en el mismo segundo se para con una sola defensa. Lo que deja a alguien sin poder
 *   actuar o moverse corta lo suyo de los segundos siguientes, según las normas de cada estado; lo
 *   del mismo segundo sale igual.
 * - Solo reacciona quien declara después del ataque. Quien declaró antes se defiende con la
 *   Postura Defensiva (postura.ts).
 *
 * Decisiones de Claude: en cada segundo primero se mueven y luego llegan los ataques, pero andar no
 * libra de lo que llega en ese mismo segundo (hace falta esquivar); empate de iniciativa, declara
 * después el de más Velocidad; quien entra más tarde cuenta con 10 + Velocidad; lo cortado se pierde
 * con su acción y su Chakra; lo que ya estaba en marcha (serpientes, olas, llamaradas…) llega en el
 * segundo 1 y cualquiera puede defenderse de ello. Sin iniciativa tirada (combates de antes), todo
 * va en el orden en que se declara.
 */
import { informar } from "./explorador.js";
import { dejarElTsuga, girosCortados, llegarConTsuga } from "./tsuga.js";
import { cortar } from "./cortar.js";
import { dondeLoCree, ocultoPara } from "./oculto.js";
import type { Aleatorio } from "../dados.js";
import { motivoSinVoz } from "./alterados.js";
import { centroDelArea, estaInconsciente, radioDeArea } from "./ataque.js";
import { ATURDIDO, aturdirDesdeYa } from "./aturdido.js";
import type { Combate, MovimientoDeclarado, Participante, Pendiente } from "./base.js";
import { mirarElHumo } from "./en-el-humo.js";
import { motivoSellos } from "./clones.js";
import { ajustarEscena } from "./medidores.js";
import { motivoNoAtaca } from "./cuerpo-ajeno.js";
import { apuntarCopias, avisoDeCopia, imitaA, pasaACopia, tieneImitadores } from "./imitar.js";
import { quienGasta, quienPaga } from "./invocaciones.js";
import { accionesLibres, accionesMaximas, gastarAccion } from "./acciones.js";
import { regenerarChakra, type ResultadoRegenerar } from "./comparativas.js";
import { enGuardia } from "./postura.js";
import { esquivaEnElSitio, ID_KAWAMAWARI, movimientosLibres, type DefensaActiva } from "./plan.js";
import { distanciaEntre, metrosPorSegundo, motivoNoSeMueve, mover, obstaculoLlamado, rutaDe } from "./posiciones.js";
import { buscarParticipante, delBandoPJ, motivoNoActua } from "./preparar.js";
import { finalDeRuta, recortarRuta, type Punto } from "./ruta.js";
import { bulto } from "./gordura.js";
import { apuntar, cubre, enTrayectoria, faltanEnCamino, tapado } from "./trayectoria.js";
import { encadenarElSegundo } from "./cadena.js";
import { soltarPorRango } from "./sombras.js";
import { levantarLosDelSegundo } from "./terreno.js";
import { soltarEnjambres } from "./kikaichu.js";

export const SEGUNDOS = 3;
export const porSegundos = (c: Combate): boolean => !!c.iniciativas;

// ---------------------------------------------------------------------------
// El orden al declarar
// ---------------------------------------------------------------------------

/** Las invocaciones y los clones van con su dueño. */
const quienDeclara = (c: Combate, p: Participante): Participante => (p.invocador ? quienPaga(c, p) : p);
function puesto(c: Combate, p: Participante, turno: number): [number, number, number, number] {
  const total = c.iniciativas?.[p.nombre] ?? 10 + p.cuerpo.velocidad;
  // Una emboscada: en el primer turno declara antes quien la abre (trampas.ts).
  return [turno === 1 && c.abren?.includes(p.nombre) ? -1000 : total, p.cuerpo.velocidad, p.esPJ ? 1 : 0, -c.participantes.indexOf(p)];
}
/** `a` declara después de `b`: ve lo que ha declarado. */
export function declaraDespues(c: Combate, a: Participante, b: Participante, turno = c.turno): boolean {
  const [x, y] = [quienDeclara(c, a), quienDeclara(c, b)];
  if (!porSegundos(c) || x === y) return false;
  const [m, n] = [puesto(c, x, turno), puesto(c, y, turno)];
  const i = m.findIndex((v, k) => v !== n[k]);
  return i >= 0 && m[i]! > n[i]!;
}
/** De quien declara primero a quien declara el último. */
export const ordenAlDeclarar = (c: Combate, turno = c.turno): Participante[] =>
  c.participantes.filter((p) => !p.invocador && !p.escapado && !estaInconsciente(p)).sort((a, b) => (declaraDespues(c, a, b, turno) ? 1 : -1));

/** Ya había declarado cuando se lanzó ese ataque: no puede reaccionar a él, salvo con la Postura Defensiva. */
export function yaHabiaDeclarado(c: Combate, x: Pendiente, o: Participante): boolean {
  const a = buscarParticipante(c, x.atacante);
  return !!a && !x.sola && x.imita === undefined && !x.forcejeo && !x.forcejeado && declaraDespues(c, a, o);
}

// ---------------------------------------------------------------------------
// En qué segundo va cada cosa
// ---------------------------------------------------------------------------

/** Coloca en ese segundo los ataques recién declarados. */
export function ponerEnSuSegundo(c: Combate, segundo: number): void {
  if (!porSegundos(c) || !c.pendientes?.length) return;
  const s = Math.max(c.segundo ?? 1, Math.min(SEGUNDOS, Math.max(1, segundo)));
  for (const x of c.pendientes) x.segundo ??= x.sola ? 1 : s;
  ordenar(c);
  apuntarCopias(c);
}
/** Kawamawari: en ese segundo puede esquivar sin moverse algo de un rival. */
function contraataca(c: Combate, x: Pendiente): boolean {
  const p = buscarParticipante(c, x.atacante);
  if (!p?.especialidades?.includes(ID_KAWAMAWARI) || x.sola || !(p.esquiva || enGuardia(c, p, x))) return false;
  return juntosCon(c, x).some((y) => {
    const a = buscarParticipante(c, y.atacante);
    return !!a && delBandoPJ(c, a) !== delBandoPJ(c, p) && esquivaEnElSitio(p, y.tecnica);
  });
}
/** Por segundos y, en cada uno, en el orden en que se declaró. Lo de un Nara con alguien en su sombra, lo último: si esquiva, el otro lo copia (imitar.ts). También el arma avisada para desviar otra: primero, la que tenga que desviar. Y lo de quien puede evadir en el sitio algo de ese segundo: si lo evade, lo suyo es sigiloso (golpes.ts). */
export function ordenar(c: Combate): void {
  const lugar = (x: Pendiente) => (x.desvia || tieneImitadores(c, x.atacante) || contraataca(c, x) ? 1 : 0);
  c.pendientes = (c.pendientes ?? []).map((x, i) => ({ x, i })).sort((a, b) => (a.x.segundo ?? 1) - (b.x.segundo ?? 1) || lugar(a.x) - lugar(b.x) || a.i - b.i).map(({ x }) => x);
}
/** El segundo de lo último que ha hecho: el de la última acción que ha gastado. */
export const segundoDe = (c: Combate, p: Participante): number => p.enElSegundo ?? quienGasta(c, p).acciones ?? 1;

/** Espera a ese segundo para lo que va a declarar: las acciones que deja pasar se pierden. Devuelve cómo deshacerlo. */
export function esperarHasta(c: Combate, p: Participante, segundo: number): { motivo: string } | { deshacer: () => void } {
  const nada = { deshacer: () => {} };
  if (!porSegundos(c) || !(segundo >= 1)) return nada;
  if (segundo > SEGUNDOS) return { motivo: `Un turno son ${SEGUNDOS} segundos: di del 1 al ${SEGUNDOS}.` };
  const quien = quienGasta(c, p);
  const antes = quien.acciones ?? 0;
  // Un grupo ataca a la vez, y quien tiene una sola acción la usa cuando quiere: en el segundo que diga.
  if ((p.miembros ?? 1) > 1 || accionesMaximas(quien) < SEGUNDOS) {
    if (accionesMaximas(quien) <= antes) return nada;
    p.enElSegundo = segundo;
    return { deshacer: () => delete p.enElSegundo };
  }
  if (antes >= segundo - 1) return nada;
  // En los que deja pasar aún puede defenderse (13.1; Ivan, 26-12-2026).
  const saltados = quien.saltados;
  quien.saltados = [...(saltados ?? []), ...Array.from({ length: segundo - 1 - antes }, (_, i) => antes + 1 + i)];
  quien.acciones = segundo - 1;
  return {
    deshacer: () => {
      quien.acciones = antes;
      quien.saltados = saltados;
    },
  };
}

/**
 * Regenerar Chakra en su turno (14; Ivan, 26-12-2026): gasta 1 acción y en ese segundo no esquiva ni bloquea. Va en el
 * que diga (`segundo`) o en el siguiente que le quede; no en uno en el que ya se ha defendido. Lanza RangeError si no puede.
 */
export function regenerarEnSuSegundo(c: Combate, p: Participante, opciones: Parameters<typeof regenerarChakra>[1] = {}, segundo = 0): ResultadoRegenerar & { segundo?: number } {
  const quien = quienGasta(c, p);
  const no = motivoNoActua(p) ?? (accionesLibres(quien) < 1 ? `A ${quien.nombre} no le quedan acciones: regenerar Chakra gasta 1 (normas 14).` : null);
  if (no) throw new RangeError(no);
  let s = Math.min(SEGUNDOS, Math.max(segundo, c.segundo ?? 1, (quien.acciones ?? 0) + 1));
  if (porSegundos(c)) while ((c.pendientes ?? []).some((x) => x.segundo === s && x.defensas?.[p.nombre])) s += 1;
  if (s > SEGUNDOS) throw new RangeError(`${p.nombre} ya se ha defendido en los segundos que le quedaban: en el que regenera Chakra no puede (normas 14).`);
  const espera = esperarHasta(c, p, s);
  if ("motivo" in espera) throw new RangeError(espera.motivo);
  let r: ResultadoRegenerar;
  try {
    r = regenerarChakra(p, opciones);
  } catch (e) {
    espera.deshacer();
    throw e;
  }
  gastarAccion(quien);
  if (!porSegundos(c)) return r;
  p.regeneraEn = s;
  return { ...r, segundo: s };
}

/** Los otros ataques que llegan en el mismo segundo. */
export const juntosCon = (c: Combate, x: Pendiente): Pendiente[] => (x.segundo === undefined ? [] : (c.pendientes ?? []).filter((y) => y !== x && y.segundo === x.segundo && !y.pasado));

/** Sigue donde ese ataque le da: en su línea o dentro de su área. */
export function sigueAlcanzado(c: Combate, x: Pendiente, p: Participante): boolean {
  if (x.tecnica.tiro) return enTrayectoria(c, x, p);
  const a = buscarParticipante(c, x.atacante);
  const radio = radioDeArea(x.tecnica);
  const centro = a && p.pos && radio > 0 ? centroDelArea(c, a, x.tecnica, []) : null;
  return !!centro && (x.tecnica.centros ?? [centro]).some((q) => distanciaEntre(q, p.pos!) - bulto(p) <= radio + 0.05);
}

/** Ya se ha defendido así de otro que llegaba en ese segundo: esta no gasta nada. */
export const yaDefendido = (c: Combate, x: Pendiente | undefined, p: Participante, defensa: DefensaActiva): boolean =>
  !!x && juntosCon(c, x).some((y) => y.defensas?.[p.nombre] === defensa) && !(defensa === "esquiva" && sigueAlcanzado(c, x, p));

// ---------------------------------------------------------------------------
// Moverse: un segundo cada vez
// ---------------------------------------------------------------------------

/** Declara que se mueve: lo hará en los segundos que toque, a la vez que sus acciones. */
export function declararMovimiento(c: Combate, nombre: string, datos: Omit<MovimientoDeclarado, "quien" | "segundo"> & { segundos: number; desde?: number }): { motivo: string } | { resumen: string } {
  const p = buscarParticipante(c, nombre);
  if (!p) return { motivo: `«${nombre}» no está en el combate.` };
  if (!p.pos) return { motivo: `${p.nombre} no está colocado: primero escenario.` };
  const quieto = motivoNoSeMueve(p);
  if (quieto) return { motivo: quieto };
  const { segundos, desde, metros, sumergirse, ...a } = datos;
  if (!a.hacia && !a.alejarse_de && !a.punto) return { motivo: "Di hacia quién (hacia), de quién se aleja (alejarse_de) o a qué punto." };
  const otro = a.punto ? undefined : (a.hacia ?? a.alejarse_de);
  if (otro && !buscarParticipante(c, otro)?.pos && !(a.hacia && obstaculoLlamado(c, a.hacia, p.pos))) return { motivo: `«${otro}» no es nadie colocado en el combate ni nada del mapa. A un punto se va con x e y.` };
  const suyos = (c.movimientos ?? []).filter((m) => m.quien === p.nombre);
  const seg = Math.floor(segundos);
  const libres = movimientosLibres(p) - suyos.length;
  if (!(seg >= 1) || seg > libres) return { motivo: `A ${p.nombre} le quedan ${Math.max(0, libres)} de las ${SEGUNDOS} acciones de movimiento del turno: una por segundo.` };
  const primero = Math.max(desde ?? 1, Math.max(c.segundo ?? 0, p.segundosMovidos ?? 0, ...suyos.map((m) => m.segundo)) + 1);
  if (primero + seg - 1 > SEGUNDOS) return { motivo: `${p.nombre} empezaría a moverse en el segundo ${primero} y el turno acaba en el ${SEGUNDOS}: no le da para ${seg} s.` };
  const paso = metrosPorSegundo(p, c);
  let corto = "";
  if (a.punto) {
    const q = casillaTras(c, p, suyos);
    const max = seg * paso;
    const m = rutaDe(c, { ...p, pos: q }, a.punto).metros;
    // A los que lleva el narrador no se les rechaza: van hacia ahí hasta donde les da (partida del 27-12-2026).
    if (m > max + 0.05 && !p.esPJ) corto = ` No le da para llegar: se queda en ${Math.round(max * 10) / 10} de los ${Math.round(m * 10) / 10} m.`;
    else if (m > max + 0.05) return { motivo: `${p.nombre} llega a ${Math.round(max * 10) / 10} m en ${seg} s y ese punto está a ${Math.round(m * 10) / 10}.` };
  }
  c.movimientos = [...(c.movimientos ?? []), ...Array.from({ length: seg }, (_, i): MovimientoDeclarado => ({ ...a, quien: p.nombre, segundo: primero + i, ...(metros !== undefined ? { metros: Math.max(0, Math.min(paso, metros - i * paso)) } : {}), ...(sumergirse !== undefined && i === seg - 1 ? { sumergirse } : {}) }))];
  const donde = a.punto ? `a (${a.punto.x}, ${a.punto.y})` : a.hacia ? `hacia ${a.hacia}` : `lejos de ${a.alejarse_de}`;
  return { resumen: `${p.nombre} se moverá ${donde} en ${seg > 1 ? `los segundos ${primero} a ${primero + seg - 1}` : `el segundo ${primero}`}.${corto} Lo mueve el motor al llegar a ese segundo: no lo repitas.` };
}

/** Dónde deja a quien se mueve un segundo de ese camino. */
function pasoDe(c: Combate, p: Participante, punto: Punto): Punto {
  const ruta = rutaDe(c, p, punto);
  const max = metrosPorSegundo(p, c);
  return ruta.metros <= max + 0.05 ? punto : finalDeRuta(c.mapa?.elementos ?? [], recortarRuta(ruta, max));
}
function casillaTras(c: Combate, p: Participante, lista: MovimientoDeclarado[]): Punto {
  const q = { ...p };
  for (const m of [...lista].sort((a, b) => a.segundo - b.segundo)) {
    const quien = buscarParticipante(c, m.hacia ?? m.alejarse_de ?? "");
    const otro = m.punto ?? (quien && dondeLoCree(p, quien));
    if (!otro || !q.pos) continue;
    const l = distanciaEntre(q.pos, otro);
    const max = metrosPorSegundo(q, c);
    if (m.punto) q.pos = pasoDe(c, q, otro);
    else if (l > 0.1) {
      const k = m.hacia ? Math.min(max, Math.max(0, l - 1)) : -max;
      q.pos = { x: Math.round((q.pos.x + ((otro.x - q.pos.x) * k) / l) * 10) / 10, y: Math.round((q.pos.y + ((otro.y - q.pos.y) * k) / l) * 10) / 10 };
    }
  }
  return q.pos!;
}
/** Dónde estará al acabar ese segundo, si nada lo impide. */
export const sitioPrevisto = (c: Combate, p: Participante, segundo: number): Punto | undefined =>
  p.pos && casillaTras(c, p, (c.movimientos ?? []).filter((m) => m.quien === p.nombre && m.segundo <= segundo));
/**
 * Moverse es lo último de cada segundo (Ivan, 27-12-2026): lo que lanza en él sale de donde lo dejó el segundo anterior.
 * El golpe cuerpo a cuerpo se mira al resolverlo, ya con el paso dado: acercarse y golpear cabe en el mismo segundo.
 */
export const sitioAlLanzar = (c: Combate, p: Participante, segundo: number): Punto | undefined => sitioPrevisto(c, p, segundo - 1);
/**
 * Dónde apunta quien va contra alguien sin elegir un punto: donde está o, si ha declarado después que él
 * y le ha visto declarar su carrera, donde estará en el segundo en que le llega.
 */
export function dondeLoEspera(c: Combate, p: Participante, o: Participante, segundo = segundoDe(c, p)): Punto | undefined {
  // A quien no ha descubierto, donde lo vio por última vez (oculto.ts).
  if (ocultoPara(p, o)) return dondeLoCree(p, o);
  return !o.inadvertido?.posicion && declaraDespues(c, p, o) ? sitioPrevisto(c, o, segundo) : o.pos;
}
/** Lo pone ahí mientras declara, para lo que mira distancias. Devuelve cómo dejarlo otra vez donde está. */
export function ponerEnSuSitio(c: Combate, p: Participante, segundo: number): () => void {
  const antes = p.pos;
  const luego = porSegundos(c) ? sitioAlLanzar(c, p, segundo) : antes;
  if (!antes || !luego || distanciaEntre(antes, luego) < 0.05) return () => {};
  p.pos = luego;
  // Una técnica que lo lleva a otro sitio (un salto) manda.
  return () => {
    if (p.pos === luego) p.pos = antes;
  };
}

/** Todavía hay que enfrentarlo con alguien. */
const porResolver = (c: Combate, x: Pendiente): boolean => {
  if (x.opcional || x.forcejeo || x.pasado) return false;
  const a = buscarParticipante(c, x.atacante);
  if (!a || a.escapado || (estaInconsciente(a) && !x.sale)) return false;
  return x.resueltoContra.length ? faltanEnCamino(c, x).length > 0 : !cubre(c, x);
};

/**
 * Lleva el turno hasta el segundo del primer ataque sin resolver (con `fin`, hasta el último segundo
 * si no queda ninguno; con `cierre`, aunque quede). En cada uno, primero se mueven los que lo habían
 * declarado. Lo que pasa se apunta para contarlo (loHecho).
 */
export function avanzar(c: Combate, opciones: { fin?: boolean; cierre?: boolean } = {}, rng?: Aleatorio): void {
  if (!porSegundos(c)) return;
  while ((c.segundo ?? 0) < SEGUNDOS) {
    const s = c.segundo ?? 0;
    // El turno se para en cada segundo hasta que el jugador concreta el siguiente (parada.ts).
    if (!opciones.cierre && c.enCurso && !c.enCurso.acabado && s >= c.enCurso.segundo) return;
    // Moverse puede meter a alguien en el camino de otro ataque: se vuelve a mirar en cada segundo.
    // A quién alcanza lo que aún no ha salido no se sabe hasta su segundo: antes se mueven.
    const quedan = (c.pendientes ?? []).filter((x) => (!x.pasado && !x.opcional && !x.resueltoContra.length && (x.segundo ?? 1) > s) || porResolver(c, x)).map((x) => x.segundo ?? 1);
    if (!opciones.cierre && (quedan.length ? Math.min(...quedan) <= s : !opciones.fin)) return;
    pasarAlSegundo(c, s + 1, rng);
  }
}
/** Lo que ha pasado al avanzar, para contarlo una vez. */
export function loHecho(c: Combate): string[] {
  const hecho = c.hecho ?? [];
  delete c.hecho;
  return hecho;
}

export function pasarAlSegundo(c: Combate, s: number, rng?: Aleatorio): void {
  // Resuelto el segundo de antes, la sombra que ya no llega suelta a quien tenía (sombras.ts).
  const sueltos = [...soltarPorRango(c), ...soltarEnjambres(c)];
  if (sueltos.length) c.hecho = [...(c.hecho ?? []), ...sueltos];
  // Los hilos cortados y los sellos anulados en los segundos de antes.
  const cortados = cortar(c, s);
  if (cortados.length) c.hecho = [...(c.hecho ?? []), ...cortados];
  // Antes de marcar a los aturdidos: quien aturden deja de girar.
  const paran = girosCortados(c);
  if (paran.length) c.hecho = [...(c.hecho ?? []), ...paran];
  if (s > 1) cortarAturdidos(c);
  const lista = c.pendientes ?? [];
  // El Tsūga que ya ha golpeado está al final de su línea (tsuga.ts).
  const llegan = lista.filter((x) => (x.segundo ?? 1) < s).flatMap((x) => llegarConTsuga(c, x));
  if (llegan.length) c.hecho = [...(c.hecho ?? []), ...llegan];
  const dejan = dejarElTsuga(c, s);
  if (dejan.length) c.hecho = [...(c.hecho ?? []), ...dejan];
  // Lo de antes ya ha pasado: nadie más se lo cruza.
  for (const x of lista) if ((x.segundo ?? 1) < s && !x.forcejeo) x.pasado = true;
  c.segundo = s;
  ordenar(c);
  const ahora = lista.filter((x) => x.segundo === s);
  const van = (c.movimientos ?? []).filter((m) => m.segundo === s);
  c.movimientos = (c.movimientos ?? []).filter((m) => m.segundo > s);
  if (!c.movimientos.length) delete c.movimientos;
  const frases: string[] = levantarLosDelSegundo(c, s);
  /** Dónde estaba al empezar el segundo quien se ha movido. */
  const venian = new Map<string, Punto>();
  const mueve = (m: MovimientoDeclarado) => {
    const p = buscarParticipante(c, m.quien);
    if (!p?.pos || estaInconsciente(p) || p.escapado) return;
    // También quien está en su sombra y le copia los pasos (imitar.ts).
    const seMueven = [p, ...c.participantes.filter((q) => q.pos && imitaA(q) === p.nombre)].map((q) => ({
      q,
      antes: { ...q.pos! },
      leLlegan: ahora.filter((x) => x.atacante !== q.nombre && !x.resueltoContra.includes(q.nombre) && (x.tecnica.tiro || radioDeArea(x.tecnica) > 0 ? sigueAlcanzado(c, x, q) : true)),
    }));
    const r = movimientosLibres(p) < 1 && !motivoNoSeMueve(p) ? { motivo: "ya no le queda movimiento." } : mover(c, p.nombre, { segundos: 1, ...(m.hacia ? { hacia: m.hacia } : {}), ...(m.alejarse_de ? { alejarse_de: m.alejarse_de } : {}), ...(m.punto ? { punto: pasoDe(c, p, m.punto) } : {}), ...(m.metros !== undefined ? { metros: Math.min(m.metros, metrosPorSegundo(p, c)) } : {}), ...(m.sumergirse !== undefined ? { sumergirse: m.sumergirse } : {}) }, rng);
    if ("motivo" in r) {
      frases.push(`${p.nombre} no llega a moverse: ${r.motivo}`);
      if (p.esPJ) c.movidoPJ = [...(c.movidoPJ ?? []), frases.at(-1)!];
      c.movimientos = c.movimientos?.filter((y) => y.quien !== m.quien);
      return;
    }
    frases.push(r.resumen);
    ajustarEscena(c, p);
    if (p.esPJ) c.movidoPJ = [...(c.movidoPJ ?? []), r.resumen];
    // Lo que llega en este segundo le pilla igual: para librarse hay que esquivar.
    for (const { q, antes } of seMueven) venian.set(q.nombre, antes);
    for (const { q, antes, leLlegan } of seMueven) if (distanciaEntre(antes, q.pos!) > 0.05) for (const x of leLlegan) x.estaban = { ...x.estaban, [q.nombre]: antes };
  };
  const ataca = (m: MovimientoDeclarado) => ahora.some((x) => x.atacante === m.quien);
  for (const m of van.filter(ataca)) mueve(m);
  // Lo que se lanza sale de donde está de verdad quien lo lanza, hacia el mismo punto: al declararlo solo se preveía.
  for (const { atacante, tecnica: t, sola } of ahora) {
    const p = buscarParticipante(c, atacante);
    if (!p?.pos || sola) continue;
    if (t.tiro && !t.tiro.clavada && distanciaEntre(t.tiro.desde, p.pos) > 0.05) apuntar(p, t, t.tiro.hacia, t.tiro.aPersona);
    if (t.vuelo) t.vuelo = { ...p.pos };
  }
  apuntarCopias(c);
  for (const m of van.filter((y) => !ataca(y))) mueve(m);
  // El Insecto Explorador que volvió este turno (explorador.ts).
  if (s === SEGUNDOS) frases.push(...informar(c));
  // Quien ya estaba en el humo se tapa; a quien entra ahora, lo de este segundo le alcanza (Ivan, 26-12-2026).
  frases.push(...mirarElHumo(c, s, venian));
  // A quien se cubre en ese segundo le alcanza antes (Ivan, 26-12-2026): el tiro va a donde estaba.
  for (const { atacante, tecnica: t } of ahora) {
    const p = buscarParticipante(c, atacante);
    const { tiro } = t;
    if (!p?.pos || !tiro?.aPersona) continue;
    const antes = [...venian].find(([n]) => distanciaEntre(buscarParticipante(c, n)!.pos!, tiro.hacia) < 0.1)?.[1];
    if (antes && tapado(c, t, tiro.desde, tiro.hacia) && !tapado(c, t, tiro.desde, antes)) apuntar(p, t, antes, true);
  }
  // A quien se le viene encima en el mismo segundo sí le alcanza: solo se le espera en su sitio a quien se aleja.
  for (const x of ahora) {
    const a = buscarParticipante(c, x.atacante)?.pos;
    if (!a || !x.estaban || x.tecnica.tiro || x.tecnica.forma || radioDeArea(x.tecnica) > 0) continue;
    for (const [nombre, antes] of Object.entries(x.estaban)) {
      const luego = buscarParticipante(c, nombre)?.pos;
      if (luego && distanciaEntre(a, luego) < distanciaEntre(a, antes)) delete x.estaban[nombre];
    }
  }
  // Lo que estalla enciende los sellos que tenga al alcance (Ivan, 26-12-2026).
  frases.push(...encadenarElSegundo(c, ahora));
  if (frases.length) c.hecho = [...(c.hecho ?? []), `Segundo ${s}: ${frases.join(" ")}`];
}

/**
 * Mientras se resuelve ese ataque, su objetivo está donde le pilló: en ese segundo se estaba yendo de
 * ahí. Devuelve cómo ponerlo otra vez a donde iba, salvo que el golpe lo haya llevado a otro sitio.
 * Del sello que lleva pegado no se libra andando: va con él (herramientas.ts; Ivan, 26-12-2026).
 */
export function ponerDondeLePilla(x: Pendiente | undefined, o: Participante | null | undefined): (golpeado?: boolean) => void {
  const antes = o && x?.tecnica.pegadoA !== o.nombre && x?.estaban?.[o.nombre];
  if (!antes || !o.pos) return () => {};
  const luego = o.pos;
  const ahi = { ...antes };
  o.pos = ahi;
  return (golpeado = false) => {
    if (!golpeado || o.pos === ahi || !o.pos) o.pos = luego;
    else delete x!.estaban![o.nombre];
  };
}

// ---------------------------------------------------------------------------
// Lo que corta
// ---------------------------------------------------------------------------

/** Lo que ya estaba en marcha no se corta. */
const enMarcha = (c: Combate, x: Pendiente, a: Participante): boolean => {
  const t = x.tecnica;
  const m = a.mantenidas.find((y) => y.id === t.id);
  return !!x.sola || !!x.sale || !!x.alcanza || !!x.forcejeo || !!t.ola || !!t.dragon || t.suelta !== undefined || (!!m && (m.desde ?? c.turno) < c.turno);
};

/** Por qué no llega a salir lo que había declarado, o null. */
function motivoNoSale(x: Pendiente, a: Participante): string | null {
  if (estaInconsciente(a)) return `${a.nombre} cae antes.`;
  const { id, naturaleza } = x.tecnica;
  return motivoNoActua(a, naturaleza) ?? motivoNoAtaca(a, true) ?? motivoSinVoz(a, id) ?? motivoSellos(a, { id, naturaleza: naturaleza ?? "" });
}

/** A quien han aturdido en el segundo que acaba se le cae lo de los siguientes. Devuelve a quiénes. */
export function cortarAturdidos(c: Combate): Participante[] {
  const van = aturdirDesdeYa(c);
  for (const p of van) {
    c.pendientes = (c.pendientes ?? []).filter((x) => x.atacante !== p.nombre || (x.segundo ?? 1) <= (c.segundo ?? 0) || x.resueltoContra.length > 0 || enMarcha(c, x, p));
    c.hecho = [...(c.hecho ?? []), `${p.nombre} está aturdido: no hace nada más este turno.`];
  }
  return van;
}

/** Lo que podría cortar un ataque, antes de resolverlo. */
export interface FotoDeFila {
  causa: Pendiente;
  detras: Pendiente[];
  aturdidos: string[];
}
const aturdido = (p: Participante): boolean => !!p.aturdido || p.efectos.some((e) => e.nombre === ATURDIDO);

export function fotoDeFila(c: Combate, causa: Pendiente | undefined): FotoDeFila | null {
  if (!causa) return null;
  const lista = c.pendientes ?? [];
  const detras = lista.slice(lista.indexOf(causa) + 1).filter((x) => {
    const a = buscarParticipante(c, x.atacante);
    return !!a && !x.resueltoContra.length && !enMarcha(c, x, a) && !motivoNoSale(x, a);
  });
  return { causa, detras, aturdidos: c.participantes.filter(aturdido).map((p) => p.nombre) };
}

/** Después de resolverlo: quita lo que ya no llega a salir y lo cuenta. */
export function cortarFila(c: Combate, foto: FotoDeFila | null): string[] {
  if (!foto) return [];
  const avisos: string[] = [];
  const s = foto.causa.segundo;
  for (const x of foto.detras) {
    const a = buscarParticipante(c, x.atacante);
    if (!a || !c.pendientes?.includes(x) || x.resueltoContra.length) continue;
    const mismo = s !== undefined && x.segundo === s;
    let no = motivoNoSale(x, a);
    // La acción que le deja el aturdimiento es la de este segundo (Ivan, 29-12-2026).
    if (!no && !mismo && aturdido(a) && !foto.aturdidos.includes(a.nombre)) no = `${a.nombre} queda aturdido y no hace nada más este turno.`;
    if (!no) continue;
    if (mismo) {
      x.sale = true;
      continue;
    }
    // Atrapado en el Kagemane: si el Nara hace lo mismo en ese segundo, lo suyo sale como copia.
    if (pasaACopia(c, a, x)) continue;
    c.pendientes = c.pendientes.filter((y) => y !== x);
    avisos.push(`${x.tecnica.nombre} de ${a.nombre} no llega a salir: ${no}`);
  }
  if (avisos.length || foto.detras.length) ordenar(c);
  const nara = buscarParticipante(c, foto.causa.atacante);
  const copia = nara ? avisoDeCopia(c, nara) : "";
  return copia ? [...avisos, copia] : avisos;
}
