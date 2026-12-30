/**
 * Combate: Aturdido y lo que antes se llamaba Presencia (Ivan, 24-12-2026).
 *
 * Aturdido: «1 acción y 1 movimiento». Se aplica en los turnos siguientes al golpe, enteros, y en el del golpe corta los
 * segundos que quedan: la acción que le deja es la del segundo en que le dan (Ivan, 29-12-2026). Lo dejan:
 * - Funshashiki Kasoku Kōgeki (TENB102E): 3 segundos, un turno, con un crítico (sueltas-npc.ts).
 * - Ketsueki Onsen (KIRKAT) desde nivel 3: tres turnos; lo pone su efecto «Aturdido 3 turnos» (sueltas.ts).
 * - Otakebi (SUZU201E): a quien golpea el muro con su cuerpo o un arma empuñada, un turno.
 * - Horobi No Uta (INAV303E): a los rivales que lo oigan, mientras se mantenga.
 *
 * Presencia: no era una estadística. Quien la pierde sufre Reducción de Visión; quien la gana suma a
 * su tirada para descubrir (13.6): Gakki (SHIJ101B) y Kumoryū Uragiri (HYOU302E).
 *
 * Decisiones de Claude: donde el texto no da número, [MCCKx1] (y el doble a menos de 2 m de la flecha Ao);
 * otro aturdimiento no se suma, vale el que más dure.
 */
import { olorConocido } from "./rastro.js";
import { aplicarEfecto, centroDelArea, estaInconsciente, quitarEfecto, type ResultadoAtaque } from "./ataque.js";
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { distanciaEntre, esCuerpoACuerpo } from "./posiciones.js";
import { atributosEnCombate, delBandoPJ, modDe, valorDe } from "./preparar.js";
import { SORDO } from "./alterados.js";
import { romperConcentracion } from "./concentrado.js";
import { desactivarMantenida } from "./tecnicas.js";

export const ATURDIDO = "Aturdido";
const OTAKEBI = "SUZU201E";
const HOROBI = "INAV303E";
const BAKUHA = "YOIC001R";
const AO = "YOIC101E";
const URAGIRI = "HYOU302E";
const SEIS_OJOS = "INAR102E";
const GAKKI = "SHIJ101B";
const VIUDA = "SPAR003R";
const CUERVOS = "SPAV303E";
const DESCUBRIR = "Ventaja al descubrir";
const VISION = "Reducción de Visión";
const TURNOS_CUERVOS = 3;

const mcck = (p: Participante) => modDe(atributosEnCombate(p), "CCK");
/** Quien no oye no sufre el canto ni aprovecha el Gakki. */
const noOye = (p: Participante) => p.efectos.some((e) => e.nombre === SORDO);
const enTurnos = (n: number) => (n === 1 ? "1 turno" : `${n} turnos`);

/** Queda aturdido esos turnos, desde el siguiente. */
export function dejarAturdido(o: Participante, turnos: number, t: Pick<TecnicaLanzada, "id" | "nombre">): string {
  aplicarEfecto(o, { nombre: ATURDIDO, valor: 1, nivel: null, turnos: turnos + 1, origen: t.id, tecnica: t.nombre });
  const pierde = romperConcentracion(o, t.nombre);
  return `${o.nombre} queda aturdido ${enTurnos(turnos)}: 1 acción y 1 de movimiento por turno, desde el siguiente.${pierde ? ` ${pierde}` : ""}`;
}

/** Se resuelve contra alguien aunque su línea de Efecto no lleve daño. */
export const cegadora = (t: Pick<TecnicaLanzada, "id">): boolean => t.id === AO;

/** Tras un golpe: el muro que retumba y las flechas que estallan. `conQue`: con lo que se ha defendido. */
export function trasElGolpe(c: Combate, atq: Participante, obj: Participante, t: TecnicaLanzada, r: ResultadoAtaque, choca: TecnicaLanzada | null): string | null {
  if (atq === obj) return null;
  if (choca?.id === OTAKEBI && esCuerpoACuerpo(t)) return `El muro de sonido retumba. ${dejarAturdido(atq, 1, choca)}`;
  if ((t.id !== BAKUHA && t.id !== AO) || r.receptor !== obj.nombre) return null;
  const centro = centroDelArea(c, atq, t, [obj.nombre]);
  const cerca = !centro || !obj.pos || distanciaEntre(centro, obj.pos) < 2;
  const doble = t.id === AO && cerca;
  const valor = mcck(atq) * (doble ? 2 : 1);
  aplicarEfecto(obj, { nombre: VISION, valor, nivel: null, turnos: doble ? 3 : 2, origen: t.id, tecnica: t.nombre });
  // Y sordera (alterados.ts): Ao, a menos de 2 m, lo mismo que la vista; Bakuha, a menos de 5 m, 1 turno.
  const sordo = t.id === AO ? (doble ? 2 : 0) : !centro || !obj.pos || distanciaEntre(centro, obj.pos) < 5 ? 1 : 0;
  if (sordo) aplicarEfecto(obj, { nombre: SORDO, valor: sordo, nivel: null, turnos: sordo + 1, origen: t.id, tecnica: t.nombre });
  return `La explosión deja a ${obj.nombre} con ${valor} de ${VISION}, este turno y ${doble ? "los 2 siguientes" : "el siguiente"}${sordo ? `, y sordo ${enTurnos(sordo)}` : ""}.`;
}

/**
 * A quien aturden a mitad de turno se le acaba ahí: lo que tenía preparado para los segundos siguientes, moverse incluido, no
 * lo hace (Ivan, 29-12-2026). Devuelve a quiénes.
 */
export function aturdirDesdeYa(c: Combate): Participante[] {
  const van = c.participantes.filter((p) => !p.aturdido && p.efectos.some((e) => e.nombre === ATURDIDO));
  for (const p of van) {
    Object.assign(p, { aturdido: true, acciones: Math.max(1, p.acciones ?? 0), segundosMovidos: Math.max(1, p.segundosMovidos ?? 0) });
    delete p.saltados;
    c.movimientos = c.movimientos?.filter((m) => m.quien !== p.nombre);
    c.porLevantar = c.porLevantar?.filter((x) => x.elemento.jutsu?.de !== p.nombre);
  }
  if (!c.movimientos?.length) delete c.movimientos;
  if (!c.porLevantar?.length) delete c.porLevantar;
  return van;
}

/** Al empezar el turno: quién lo pasa aturdido. */
export function aturdidosDelTurno(c: Combate): string[] {
  const avisos: string[] = [];
  for (const p of c.participantes) {
    const canto = p.mantenidas.find((m) => m.id === HOROBI);
    if (!canto || estaInconsciente(p)) continue;
    const llega = valorDe(canto.efectos ?? [], /^de radio$/) || mcck(p) * 7;
    for (const o of c.participantes) {
      if (delBandoPJ(c, o) === delBandoPJ(c, p) || o.escapado || noOye(o)) continue;
      if (p.pos && o.pos && distanciaEntre(p.pos, o.pos) > llega) continue;
      aplicarEfecto(o, { nombre: ATURDIDO, valor: 1, nivel: null, turnos: 1, origen: HOROBI, tecnica: canto.nombre });
    }
  }
  for (const p of c.participantes) {
    const e = p.efectos.find((x) => x.nombre === ATURDIDO);
    if (!e || estaInconsciente(p)) {
      delete p.aturdido;
      continue;
    }
    p.aturdido = true;
    const pierde = romperConcentracion(p, e.tecnica ?? ATURDIDO);
    if (pierde) avisos.push(pierde);
    avisos.push(`${p.nombre} está aturdido por ${e.tecnica}: este turno tiene 1 acción y 1 de movimiento.`);
  }
  return avisos;
}

// ---- Descubrir ----

/** Lo que suma a su tirada para descubrir. `ataque`: lo oculto es una técnica, no alguien que se mueve. `quien`: a quién busca. */
export function ventajaAlDescubrir(p: Participante, ataque: boolean, quien?: { c: Combate; o: Participante }): { valor: number; notas: string[] } {
  const notas: string[] = [];
  let valor = 0;
  const suma = (n: number, por: string) => {
    if (!n) return;
    valor += n;
    notas.push(`+${n} por ${por}`);
  };
  if (p.gakki && ataque && !noOye(p)) suma(mcck(p), "Gakki");
  for (const e of p.efectos) if (e.nombre === DESCUBRIR) suma(e.valor, e.tecnica ?? DESCUBRIR);
  // Shūhenshiryoku: +[MDESx1] de Sigilo para detectar.
  if (seisOjos(p)) suma(modDe(atributosEnCombate(p), "DES"), "Shūhenshiryoku");
  if (quien) suma(olorConocido(quien.c, p, quien.o), "Shuryō Mark");
  return { valor, notas };
}

/** Shūhenshiryoku (INAR102E) activo. */
export const seisOjos = (p: Participante): boolean => p.mantenidas.some((m) => m.id === SEIS_OJOS);
/**
 * «No puede ser sorprendido por técnicas de nivel 3 o inferior» (Ivan, 24-12-2026): aunque pierda la
 * tirada de Sigilo contra un ataque o una trampa, no sufre lo que añade la sorpresa (no poder defenderse y Daño extra).
 */
export const noLoSorprende = (p: Participante, t: Pick<TecnicaLanzada, "nivel">): boolean => seisOjos(p) && t.nivel <= 3;

export const tieneGakki = (bases: { id: string }[]): boolean => bases.some((x) => x.id === GAKKI);

/** Al lanzarlas: Kumoryū Uragiri, durante sus tres segundos, y la bandada de Sanzengarasu. */
export function alLanzarPresencia(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  if (t.id === URAGIRI) {
    const valor = modDe(atributosEnCombate(p), "DES");
    p.efectos = [...p.efectos.filter((e) => !(e.nombre === DESCUBRIR && e.origen === URAGIRI)), { nombre: DESCUBRIR, valor, nivel: null, turnos: 1, origen: URAGIRI, tecnica: t.nombre }];
    return [`+${valor} a su tirada para descubrir hasta que acabe el turno`];
  }
  if (t.id !== CUERVOS || !c) return [];
  p.cuervos = { hasta: c.turno + TURNOS_CUERVOS - 1, radio: valorDe(t.efectos, /^de radio$/) || mcck(p) * 10, valor: modDe(atributosEnCombate(p), "DES") };
  return revolverCuervos(c, p);
}

/** Mibōjin No Himitsu: «cuando el rival necesite descubrirlo, hace daño extra»: el golpe que no ha visto venir. */
export const dañoDeLaViuda = (atq: Participante, obj: Participante): number =>
  obj.sorpresa?.de === atq.nombre && atq.mantenidas.some((m) => m.id === VIUDA) ? mcck(atq) : 0;

/** Sanzengarasu: a los rivales dentro de la bandada les cuesta más reaccionar: menos Velocidad y menos Visión. */
function revolverCuervos(c: Combate, p: Participante): string[] {
  const k = p.cuervos;
  const suyos = (o: Participante) => o.efectos.filter((e) => e.origen === CUERVOS && e.lanzador === p.nombre);
  const dentro: string[] = [];
  for (const o of c.participantes) {
    for (const e of suyos(o)) quitarEfecto(o, e);
    o.efectos = o.efectos.filter((e) => !(e.origen === CUERVOS && e.lanzador === p.nombre));
    if (!k || delBandoPJ(c, o) === delBandoPJ(c, p) || o.escapado || (p.pos && o.pos && distanciaEntre(p.pos, o.pos) > k.radio)) continue;
    for (const nombre of ["Reducción de Velocidad", VISION]) aplicarEfecto(o, { nombre, valor: k.valor, nivel: null, turnos: null, origen: CUERVOS, tecnica: "Sanzengarasu No Jutsu", lanzador: p.nombre });
    dentro.push(o.nombre);
  }
  return dentro.length ? [`la bandada confunde a ${dentro.join(", ")}: −${k!.valor} de Velocidad y ${k!.valor} de ${VISION} mientras sigan dentro`] : [];
}

/** Al cerrar el turno: quién sigue dentro; dura tres turnos o hasta que deje de mantenerla. */
export function cuervosAlFinal(c: Combate): string[] {
  const avisos: string[] = [];
  for (const p of c.participantes) {
    if (!p.cuervos) continue;
    const sigue = p.mantenidas.some((m) => m.id === CUERVOS);
    if (!sigue || c.turno > p.cuervos.hasta || estaInconsciente(p)) {
      if (sigue) desactivarMantenida(p, CUERVOS);
      delete p.cuervos;
      avisos.push(`La bandada de ${p.nombre} se dispersa.`);
    }
    revolverCuervos(c, p);
  }
  return avisos;
}
/** «O hasta que el usuario se mueva para actuar ofensivamente». */
export function soltarCuervos(c: Combate, p: Participante): void {
  if (!p.cuervos) return;
  desactivarMantenida(p, CUERVOS);
  delete p.cuervos;
  revolverCuervos(c, p);
}
