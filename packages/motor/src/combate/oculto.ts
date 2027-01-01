/**
 * Quien se oculta (normas 13.6; Ivan, 26-12-2026: «primero se tira sigilo, si no lo descubren no saben
 * dónde apuntar»). Mientras un rival no lo descubre:
 * - lo que le lance va al último sitio donde lo vio, y le da si sigue en esa línea o en ese Radio;
 * - un golpe cuerpo a cuerpo a ciegas le da si lo tiene al alcance, y él puede defenderse;
 * - las sombras y los genjutsus, que necesitan verlo, no pueden ir contra él.
 * Sigue oculto hasta que lo descubren o ataca; moverse pide otra tirada ese turno.
 */
import { esCuerpoACuerpo, distanciaEntre, noLlega, posicionEntre, type Punto } from "./posiciones.js";
import { enCono, apuntar, MARGEN_PROYECTIL, variosProyectiles } from "./trayectoria.js";
import { radioDeArea, vaEnRecta } from "./ataque.js";
import { siguenALaReina } from "./reina.js";
import type { Combate, Participante, Pendiente, TecnicaLanzada } from "./base.js";
import { esIlusion } from "./ilusiones.js";
import { delBandoPJ } from "./preparar.js";
import { salirDeLaManta } from "./manta.js";

export interface Oculto {
  /** El turno de su última tirada ganada: moverse en otro turno sin tirar lo delata. */
  turno: number;
  /** El último sitio donde lo vio ese rival. */
  visto?: Punto;
  /** El último ataque declarado antes de ocultarse: hasta ese, lo tenía a la vista. */
  desde: number;
  /** Lo ha perdido de vista al meterse en el humo: al salir, lo ve (en-el-humo.ts). */
  humo?: true;
  /** Lo que ese rival había lanzado antes de ocultarse él, pero le llega después: también va a ciegas. */
  ciegos?: number[];
  /** El turno en que ese rival lo ha buscado. */
  buscado?: number;
}

/** Rivales de `o` a los que vale la tirada contra `b`: en combate tira el de más Sigilo (13.6). */
const quienesNoLoVen = (c: Combate, o: Participante, b: Participante): Participante[] =>
  c.participantes.filter((x) => x === b || (delBandoPJ(c, x) !== delBandoPJ(c, o) && x.cuerpoActual.sigilo <= b.cuerpoActual.sigilo));

/** Ha ganado la tirada: no saben dónde está. Si ya no lo sabían, siguen con el sitio de antes. */
export function ocultarse(c: Combate, o: Participante, b: Participante): void {
  delete o.seRevela;
  for (const x of quienesNoLoVen(c, o, b)) {
    // Una tirada ganada al moverse vale también fuera del humo.
    const { humo: _h, ...antes } = o.ocultoDe?.[x.nombre] ?? ({} as Partial<Oculto>);
    const yaLoEra = !!o.ocultoDe?.[x.nombre];
    const visto = yaLoEra ? antes.visto : o.pos && { ...o.pos };
    o.ocultoDe = { ...o.ocultoDe, [x.nombre]: { ...antes, turno: c.turno, desde: antes.desde ?? c.ultimoAtaque ?? 0, ...(visto ? { visto } : {}) } };
  }
}

/** Lo que sabe `a` de dónde está `o`, si no lo ha descubierto. `x`: lo lanzado antes de que se ocultara iba contra alguien a la vista. */
export function ocultoPara(a: Participante, o: Participante, x?: Pendiente): Oculto | null {
  const e = o.ocultoDe?.[a.nombre];
  return e && !(x && (x.id ?? 0) <= e.desde && !e.ciegos?.includes(x.id ?? 0)) ? e : null;
}

/** Donde cree que está. */
export const dondeLoCree = (a: Participante, o: Participante): Punto | undefined => ocultoPara(a, o)?.visto ?? o.pos;

/** Ya saben dónde está. Devuelve si alguien no lo sabía. */
export function descubrir(o: Participante): boolean {
  const estaba = !!o.ocultoDe;
  if (o.enHumo) o.enHumo = true;
  delete o.manta;
  delete o.ocultoDe;
  delete o.seRevela;
  if (estaba && o.inadvertido?.posicion) {
    delete o.inadvertido.posicion;
    if (!o.inadvertido.tecnicas?.length) delete o.inadvertido;
  }
  return estaba;
}

/** Se ha movido: si no ha tirado Sigilo este turno, lo ven. */
export function moverseOculto(c: Combate, p: Participante): string | null {
  const manta = salirDeLaManta(c, p, "Movimiento");
  if (manta) return manta;
  if (!p.ocultoDe || Object.values(p.ocultoDe).some((e) => e.turno === c.turno)) return null;
  if (p.enHumo) {
    // Dentro del humo tira otra vez, sin gastar nada (en-el-humo.ts).
    p.enHumo = "otra";
    return null;
  }
  return descubrir(p) ? `${p.nombre} se mueve sin tirar Sigilo: ya se le ve.` : null;
}

/** Al cerrar el turno: quien ha atacado deja de estar oculto; el rival que el PJ no ha descubierto sigue sin salir en el mapa. */
export function ocultoAlFinal(c: Combate, p: Participante): void {
  delete p.inadvertido;
  if (p.seRevela) descubrir(p);
  const pj = c.participantes.find((x) => x.esPJ);
  if (pj && !delBandoPJ(c, p) && ocultoPara(pj, p)) p.inadvertido = { posicion: true };
}

/** Busca a quien no ha descubierto: una vez por turno, sin gastar nada (13.6). */
export function motivoBuscar(c: Combate, b: Participante, o: Participante): string | null {
  const e = ocultoPara(b, o);
  if (!e) return `${b.nombre} ya sabe dónde está ${o.nombre}: no hace falta buscarlo.`;
  if (e.buscado === c.turno) return `${b.nombre} ya ha buscado a ${o.nombre} este turno.`;
  e.buscado = c.turno;
  return null;
}

/** Las sombras de los Nara y los genjutsus necesitan ver a quien van; los que llenan un sitio, no. */
const pideVerlo = (t: TecnicaLanzada) => esIlusion(t) || t.id.startsWith("NARA");

/** Lanza algo contra quien no ha descubierto: por qué no le da, o null si se resuelve como siempre. */
export function aCiegas(c: Combate, a: Participante, o: Participante, t: TecnicaLanzada | null | undefined, x?: Pendiente): string | null {
  const e = a !== o && t ? ocultoPara(a, o, x) : null;
  if (!e || !t || !o.pos || siguenALaReina(c, a, o, t)) return null;
  if (esCuerpoACuerpo(t)) {
    return noLlega(c, a, o, t, posicionEntre(c, a, o)) ? `${a.nombre} no sabe dónde está ${o.nombre} y golpea a ciegas con ${t.nombre}: no lo tiene al alcance y falla.` : null;
  }
  // Ya va a un sitio: le da a quien esté ahí.
  if (t.tiro || t.centro || t.centros || t.centroUsuario || t.ola || t.dragon || t.suelta || x?.alcanza || x?.cruzan?.includes(o.nombre)) return null;
  const area = radioDeArea(t) > 0 || !!t.forma;
  if (!area && pideVerlo(t)) return `${a.nombre} no sabe dónde está ${o.nombre}: ${t.nombre} necesita verlo y no puede ir contra él.`;
  if (!e.visto) return null;
  if (area) {
    t.centro = { ...e.visto };
    return null;
  }
  if (vaEnRecta(t) && (enCono(t) || !variosProyectiles(t))) {
    apuntar(a, t, e.visto, true);
    if (t.tiro) return null;
  }
  return distanciaEntre(o.pos, e.visto) < MARGEN_PROYECTIL ? null : `${t.nombre} va a (${e.visto.x}, ${e.visto.y}), donde ${a.nombre} vio a ${o.nombre} por última vez: ya no está ahí y no le da.`;
}

/** Para el narrador: quién no sabe dónde está. */
export function textoOculto(p: Participante): string | null {
  const de = Object.entries(p.ocultoDe ?? {});
  return de.length ? `oculto: ${de.map(([n, e]) => `${n} no sabe dónde está${e.visto ? ` (lo vio en ${e.visto.x}, ${e.visto.y})` : ""}`).join("; ")}` : null;
}
