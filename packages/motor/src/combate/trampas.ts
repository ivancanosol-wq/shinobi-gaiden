/**
 * Combate: trampas y emboscadas (decisiones de Ivan, 19-12-2026).
 *
 * - Una trampa es un punto del escenario (posiciones.ts) con dueño, zona (radio en metros), lo
 *   que lleva (un ataque Bukijutsu del Kit de Trampas, un sello explosivo, una técnica que la
 *   permita como el Raiden No Jutsu) o Tetsubishi esparcidos, y cómo salta: al pisarla o a
 *   distancia (hilo, sello, sello de manos).
 * - Ponerla en combate: un turno completo, las 3 acciones (Uso De Herramientas, BUKI003R), o 2
 *   con Senryaku No Ura (BUKI302E). Las preparadas antes del combate (una emboscada) entran al
 *   empezar, sin gastar acciones. Cuántas: el Kit de Trampas gasta 1 de munición por trampa
 *   (objetos.md); lo que lleve se gasta al saltar, con la herramienta de la técnica.
 * - Su Sigilo es el de quien la puso, más [MINTx1] con el Kit (objetos.md). Si un rival ve cómo
 *   la coloca (Sigilo), se pierde.
 * - Al pisarla, la víctima tira Sigilo contra la trampa (13.6): si la ve, no entra y la trampa
 *   queda a la vista; si no, salta. Lo que lleva lo lanza el dueño sin gastar acción
 *   (`trampaDisparada`) y el golpe es inadvertido: resta la diferencia a su Esquiva (13.6).
 * - Tetsubishi: cada turno dentro de la zona se clava uno más; cada uno hace [MINTx1] (del dueño)
 *   de Lesión por turno hasta quitarlo (1 segundo, una acción, cada uno).
 * - Emboscada (Ivan): no se tira iniciativa. Quien llega tira Sigilo contra el que espera
 *   oculto: si lo descubre, empieza él; si falla, empieza el emboscado y su primer golpe es
 *   inadvertido.
 */
import type { Aleatorio } from "../dados.js";
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { ACCIONES, accionesMaximas } from "./acciones.js";
import { recibir } from "./ataque.js";
import { saltanGatos } from "./cascabeles.js";
import { tiradaSigilo } from "./comparativas.js";
import { buscarParticipante, delBandoPJ } from "./preparar.js";
import { asentar, encimaDe } from "./ruta.js";
import { distanciaEntre, distanciaPlana, type Punto } from "./posiciones.js";
import { formulaDe } from "./tecnicas.js";

export type CargaTrampa = "kit" | "tetsubishi" | "tecnica" | "gatos";
export interface Trampa {
  id: number;
  dueño: string;
  nombre: string;
  x: number;
  y: number;
  /** Puesta encima de algo (un tejado): a esa altura. */
  z?: number;
  radio: number;
  carga: CargaTrampa;
  /** Lo que lleva: el objeto o la técnica que lanza al saltar. */
  lleva?: string;
  /** Ninpō: Shuryō: el ataque de los gatos, ya calculado (cascabeles.ts). */
  tecnica?: TecnicaLanzada;
  activacion: "pisar" | "distancia";
  sigilo: number;
  /** La ha visto alguien del otro bando: ya no sorprende. */
  vista?: boolean;
  /** Turno desde el que se puede activar a distancia (el siguiente al de colocarla). */
  desde: number;
  /** Tetsubishi: quiénes la pisan (para clavarles uno más cada turno). */
  dentro?: string[];
}

export const ID_SENRYAKU = "BUKI302E";

const dentroDe = (t: Trampa, p: Punto) => distanciaEntre(t, p) <= t.radio;

/** Sigilo de la trampa: el de su dueño, más [MINTx1] con el Kit de Trampas (objetos.md). */
export function sigiloDeTrampa(dueño: Participante, carga: CargaTrampa): number {
  return dueño.cuerpoActual.sigilo + (carga === "kit" ? formulaDe(dueño, "[MINTx1]") : 0);
}

/** Acciones que cuesta ponerla en combate: un turno completo, o 2 segundos con Senryaku No Ura. */
export const accionesParaTrampa = (p: Participante) => ((p.especialidades ?? []).includes(ID_SENRYAKU) ? 2 : ACCIONES);

export function colocarTrampa(
  c: Combate,
  nombre: string,
  datos: { x: number; y: number; radio?: number; carga: CargaTrampa; lleva?: string; activacion: "pisar" | "distancia"; preparada?: boolean; nombreTrampa?: string },
): { motivo: string } | { trampa: Trampa; resumen: string } {
  const p = buscarParticipante(c, nombre);
  if (!p) return { motivo: `«${nombre}» no está en el combate.` };
  if (datos.carga !== "tetsubishi" && !datos.lleva) return { motivo: "Di qué lleva la trampa (el objeto o la técnica que lanza al saltar)." };
  if (!datos.preparada) {
    const cuesta = accionesParaTrampa(p);
    const quedan = accionesMaximas(p) - (p.acciones ?? 0);
    if (quedan < cuesta) return { motivo: `Poner una trampa cuesta ${cuesta === ACCIONES ? `un turno completo (${ACCIONES} acciones)` : "2 acciones (Senryaku No Ura)"} y a ${p.nombre} le quedan ${quedan}.` };
    p.acciones = (p.acciones ?? 0) + cuesta;
  } else if (c.turno > 1 || c.participantes.some((x) => (x.acciones ?? 0) > 0)) {
    return { motivo: "Las trampas preparadas antes del combate se ponen al empezar, antes de que nadie actúe." };
  }
  const radio = datos.radio ?? (datos.carga === "tetsubishi" ? Math.max(1, formulaDe(p, "[MDESx1]")) : 1);
  const id = (c.trampas ?? []).reduce((m, t) => Math.max(m, t.id), 0) + 1;
  const trampa: Trampa = {
    id,
    dueño: p.nombre,
    nombre: datos.nombreTrampa ?? (datos.carga === "tetsubishi" ? "Tetsubishi" : `Trampa de ${datos.lleva}`),
    ...encimaDe(c.mapa?.elementos ?? [], { x: datos.x, y: datos.y }),
    radio,
    carga: datos.carga,
    ...(datos.lleva ? { lleva: datos.lleva } : {}),
    activacion: datos.activacion,
    sigilo: sigiloDeTrampa(p, datos.carga),
    desde: datos.preparada ? c.turno : c.turno + 1,
  };
  c.trampas = [...(c.trampas ?? []), trampa];
  return { trampa, resumen: `${p.nombre} coloca ${trampa.nombre} (n.º ${id}) en (${trampa.x}, ${trampa.y}), ${radio} m de radio, que salta ${trampa.activacion === "pisar" ? "al pisarla" : "cuando la active"}; Sigilo ${trampa.sigilo}.` };
}

/** Si alguien del otro bando la ve colocar, se pierde (objetos.md, Kit de Trampas). */
export function trampaDescubierta(c: Combate, id: number): string | null {
  const t = (c.trampas ?? []).find((x) => x.id === id);
  if (!t) return null;
  c.trampas = (c.trampas ?? []).filter((x) => x !== t);
  return `${t.dueño} es descubierto mientras coloca ${t.nombre}: se pierde.`;
}

export interface Salto {
  trampa: Trampa;
  victima: string;
  /** La víctima la vio: no entra (al pisar) o puede reaccionar (a distancia). */
  vista: boolean;
  tirada: ReturnType<typeof tiradaSigilo>;
  resumen: string;
}

/** Hace saltar una trampa sobre alguien: tira el Sigilo y prepara lo que pasa. */
function saltar(c: Combate, t: Trampa, v: Participante, rng?: Aleatorio, alPisar = false): Salto {
  const dueño = buscarParticipante(c, t.dueño);
  const tirada = tiradaSigilo(t.sigilo, 0, rng, v.cuerpoActual.sigilo);
  const vista = t.vista || tirada.detectada;
  const partes = [`${v.nombre} ${vista ? "ve" : "no ve"} ${t.nombre} de ${t.dueño} (Sigilo ${tirada.busca} contra ${tirada.oculto}).`];
  if (t.carga === "tetsubishi") {
    if (!vista) {
      clavar(c, t, v);
      partes.push(`Se le clava un Tetsubishi: ${formulaDe(dueño ?? v, "[MINTx1]")} de Lesión por turno hasta quitarlo (1 segundo cada uno).`);
    }
  } else if (alPisar && vista) {
    // La ve antes de pisarla: no salta y queda a la vista (pisarTrampas lo para fuera).
  } else {
    const gatos = t.carga === "gatos" && !!dueño;
    if (gatos) saltanGatos(c, t, dueño);
    else if (dueño) dueño.trampaDisparada = t.id;
    // Golpe inadvertido (13.6): resta la diferencia de las tiradas a su Esquiva.
    if (!vista && dueño) v.sorpresa = { de: dueño.nombre, valor: Math.max(1, tirada.oculto - tirada.busca) };
    if (gatos) partes.push(`Saltan los gatos sobre ${v.nombre}: resuélvelo con resolver_ataque (atacante ${t.dueño}, tecnica «${t.tecnica!.id}»); no lo vio venir: −${v.sorpresa?.valor ?? 0} a su Esquiva.`);
    else partes.push(`Salta: lanza ${t.lleva} de ${t.dueño} contra ${v.nombre} (usar_tecnica o tecnica_npc; no gasta acción) y resuélvelo con resolver_ataque${vista ? "" : `; no lo vio venir: −${v.sorpresa?.valor ?? 0} a su Esquiva`}.`);
    c.trampas = (c.trampas ?? []).filter((x) => x !== t);
  }
  if (vista) t.vista = true;
  return { trampa: t, victima: v.nombre, vista, tirada, resumen: partes.join(" ") };
}

function clavar(c: Combate, t: Trampa, v: Participante): void {
  const dueño = buscarParticipante(c, t.dueño);
  const valor = formulaDe(dueño ?? v, "[MINTx1]");
  const previo = v.efectos.find((e) => e.nombre === "Tetsubishi");
  if (previo) previo.valor += valor;
  else v.efectos.push({ nombre: "Tetsubishi", valor, nivel: null, turnos: null, origen: "Tetsubishi", tecnica: t.nombre });
  t.dentro = [...new Set([...(t.dentro ?? []), v.nombre])];
}

/**
 * Tras moverse: las trampas de rivales que pisa (al pisarlas). Si la ve, se para fuera; si
 * no, salta. Devuelve los saltos (la posición ya la ha cambiado `mover`).
 */
export function pisarTrampas(c: Combate, v: Participante, desde: Punto, rng?: Aleatorio): Salto[] {
  if (!v.pos) return [];
  const saltos: Salto[] = [];
  for (const t of [...(c.trampas ?? [])]) {
    const dueño = buscarParticipante(c, t.dueño);
    if (t.activacion !== "pisar" || !dueño || delBandoPJ(c, dueño) === delBandoPJ(c, v)) continue;
    if (dentroDe(t, desde) || !dentroDe(t, v.pos)) continue;
    if (t.vista) {
      // Ya a la vista: se rodea (narrado), salvo que entre a propósito entre los Tetsubishi.
      if (t.carga === "tetsubishi") clavar(c, t, v);
      continue;
    }
    const s = saltar(c, t, v, rng, true);
    if (s.vista) {
      // La ve antes de pisarla: se para justo fuera de la zona.
      const d = distanciaPlana(desde, t);
      const k = d ? Math.max(0, (d - t.radio - 0.5) / d) : 0;
      v.pos = asentar(c.mapa?.elementos ?? [], { x: desde.x + (t.x - desde.x) * k, y: desde.y + (t.y - desde.y) * k });
      s.resumen += ` Se detiene antes de pisarla.`;
    }
    saltos.push(s);
  }
  return saltos;
}

/** El dueño la activa a distancia, a partir del turno siguiente al de colocarla. */
export function activarTrampa(c: Combate, dueño: string, id: number, victima: string, rng?: Aleatorio): { motivo: string } | Salto {
  const t = (c.trampas ?? []).find((x) => x.id === id);
  if (!t || t.dueño.toLowerCase() !== dueño.toLowerCase()) return { motivo: `${dueño} no tiene la trampa n.º ${id}.` };
  if (c.turno < t.desde) return { motivo: `${t.nombre} se puso este turno: se puede activar desde el siguiente (objetos.md, Kit de Trampas).` };
  const v = buscarParticipante(c, victima);
  if (!v?.pos) return { motivo: `«${victima}» no está en el escenario.` };
  if (!dentroDe(t, v.pos)) return { motivo: `${v.nombre} no está en la zona de ${t.nombre} (${t.radio} m alrededor de (${t.x}, ${t.y})).` };
  return saltar(c, t, v, rng);
}

/** Al cerrar el turno: un Tetsubishi más a quien siga en la zona, y su Lesión. */
export function trampasAlFinal(c: Combate): string[] {
  const avisos: string[] = [];
  for (const t of c.trampas ?? []) {
    if (t.carga !== "tetsubishi") continue;
    for (const p of c.participantes) {
      if (p.pos && (t.dentro ?? []).includes(p.nombre) && dentroDe(t, p.pos) && p.vida > 0) {
        clavar(c, t, p);
        avisos.push(`${p.nombre} sigue entre los Tetsubishi: se le clava otro.`);
      }
    }
  }
  for (const p of c.participantes) {
    const e = p.efectos.find((x) => x.nombre === "Tetsubishi");
    if (!e || p.vida <= 0) continue;
    recibir(p, e.valor, []);
    avisos.push(`${p.nombre}: ${e.valor} de Lesión por los Tetsubishi clavados (${p.vida} / ${p.vidaMax} PV).`);
  }
  return avisos;
}

/** Quitarse Tetsubishi: 1 segundo (una acción) cada uno. */
export function quitarTetsubishi(c: Combate, nombre: string, cuantos: number): { motivo: string } | { resumen: string } {
  const p = buscarParticipante(c, nombre);
  if (!p) return { motivo: `«${nombre}» no está en el combate.` };
  const e = p.efectos.find((x) => x.nombre === "Tetsubishi");
  if (!e) return { motivo: `${p.nombre} no tiene Tetsubishi clavados.` };
  const t = (c.trampas ?? []).find((x) => x.carga === "tetsubishi" && x.nombre === e.tecnica);
  const dueño = t ? buscarParticipante(c, t.dueño) : undefined;
  const cada = Math.max(1, dueño ? formulaDe(dueño, "[MINTx1]") : e.valor);
  const clavados = Math.max(1, Math.round(e.valor / cada));
  const n = Math.min(Math.max(1, Math.floor(cuantos)), clavados, accionesMaximas(p) - (p.acciones ?? 0));
  if (n < 1) return { motivo: `${p.nombre} no tiene acciones este turno para quitárselos.` };
  p.acciones = (p.acciones ?? 0) + n;
  e.valor -= n * cada;
  if (e.valor <= 0) p.efectos = p.efectos.filter((x) => x !== e);
  return { resumen: `${p.nombre} se quita ${n} Tetsubishi (${n} s).${e.valor > 0 ? ` Le quedan ${clavados - n}.` : " Ya no le queda ninguno."}` };
}

/**
 * Emboscada (Ivan, 19-12-2026): sin iniciativa. El mejor buscador de los que llegan tira
 * Sigilo contra el mejor Sigilo de los ocultos: si lo descubre, empieza su bando; si falla,
 * empiezan los ocultos y su primer golpe contra él es inadvertido.
 */
export function tirarEmboscada(c: Combate, ocultos: "pj" | "rivales", rng?: Aleatorio): { empiezaPJ: boolean; resumen: string } {
  const pjB = c.participantes.filter((p) => delBandoPJ(c, p));
  const rivB = c.participantes.filter((p) => !delBandoPJ(c, p));
  const [esconden, llegan] = ocultos === "pj" ? [pjB, rivB] : [rivB, pjB];
  const mejor = (l: Participante[]) => l.reduce((a, b) => (b.cuerpoActual.sigilo > a.cuerpoActual.sigilo ? b : a), l[0]!);
  const o = mejor(esconden);
  const b = mejor(llegan);
  const t = tiradaSigilo(o.cuerpoActual.sigilo, 0, rng, b.cuerpoActual.sigilo);
  const empiezanOcultos = !t.detectada;
  // Los emboscadores que el PJ no ve no salen en el mapa.
  if (empiezanOcultos && ocultos === "rivales") for (const x of esconden) x.inadvertido = { posicion: true };
  if (empiezanOcultos) for (const x of llegan) x.sorpresa = { de: o.nombre, valor: Math.max(1, t.oculto - t.busca) };
  const empiezaPJ = ocultos === "pj" ? empiezanOcultos : !empiezanOcultos;
  return {
    empiezaPJ,
    resumen: `Emboscada: ${b.nombre} busca (${t.busca}) a ${o.nombre} oculto (${t.oculto}): ${t.detectada ? `lo descubre y empieza su bando` : `no lo ve; empiezan los emboscados y su primer golpe es inadvertido (−${t.oculto - t.busca} a la Esquiva)`}.`,
  };
}
