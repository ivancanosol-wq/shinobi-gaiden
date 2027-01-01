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
 *   (`trampaDisparada`) y el golpe es inadvertido: no puede defenderse de él (13.6).
 * - Hilo tendido (Ivan, 22-12-2026): una línea entre dos puntos unida a la trampa. El rival que la
 *   cruza al moverse tira Sigilo: si ve el hilo, lo atraviesa sin que salte y ya lo conoce; si no, la
 *   trampa salta donde está puesta y a él lo pilla en el hilo. El bando de quien la puso lo cruza sin tirar.
 * - Lo que explota o echa humo (sello explosivo, bomba de humo) lo hace saltar el motor solo.
 * - Tetsubishi: cada turno dentro de la zona se clava uno más; cada uno hace [MINTx1] (del dueño)
 *   de Lesión por turno hasta quitarlo (1 segundo, una acción, cada uno).
 * - Emboscada (Ivan): no se tira iniciativa. Quien llega tira Sigilo contra el que espera
 *   oculto: si lo descubre, empieza él; si falla, empieza el emboscado y su primer golpe es
 *   inadvertido.
 */
import { olorConocido } from "./rastro.js";
import { noLoSorprende, seisOjos, ventajaAlDescubrir } from "./aturdido.js";
import type { Aleatorio } from "../dados.js";
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { ACCIONES, accionesMaximas } from "./acciones.js";
import { recibir } from "./ataque.js";
import { saltanGatos } from "./cascabeles.js";
import { tiradaSigilo } from "./comparativas.js";
import { buscarParticipante, delBandoPJ } from "./preparar.js";
import { ordenAlDeclarar } from "./segundos.js";
import { asentar, encimaDe } from "./ruta.js";
import { efectosDeSellos, esBombaDeHumo, esGranada, esSello, explotar, largoDelHilo, sigiloDelHilo, soltarHumo } from "./herramientas.js";
import { ALTURA_CUERPO, distanciaEntre, distanciaPlana, type Punto } from "./posiciones.js";
import { formulaDe } from "./tecnicas.js";
import { bajoTierra, enVuelo } from "./vuelo.js";
import { encadenar } from "./cadena.js";
import { contarPegados, motivoEnTrampa, saltanEnjambres } from "./kikaichu.js";
import { accionesCon, conMatiz, toca } from "../tablas/momento.js";
import { formulaDeTabla } from "../tablas/lector.js";
import { corchete, cubreObjeto } from "../tablas/objetos.js";
import { avisoDeTrampa, dispararConInsectos, radioQueVigilan, saltanInsectos, soloInsectos, type InsectosDeTrampa } from "./insectos-trampa.js";

export type CargaTrampa = "kit" | "tetsubishi" | "tecnica" | "gatos";
export type ActivacionTrampa = "pisar" | "distancia" | "hilo";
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
  activacion: ActivacionTrampa;
  /** Entre qué dos puntos va el hilo, si salta al cruzarlo. */
  hilo?: { desde: Punto; hasta: Punto };
  sigilo: number;
  /** Trampa secreta de Senryaku No Ura: no hay tirada que la descubra (Ivan, 1-1-2027). */
  secreta?: true;
  /** La ha visto alguien del otro bando: ya no sorprende. */
  vista?: boolean;
  /** Turno desde el que se puede activar a distancia (el siguiente al de colocarla). */
  desde: number;
  /** Insectos de un Aburame metidos en ella, y el turno en que los ha hecho cambiar de sitio (insectos-trampa.ts). */
  insectos?: InsectosDeTrampa[];
  movida?: number;
  /** Kikai Hyouji: enjambres del Aburame que esperan dentro (kikaichu.ts). */
  enjambres?: number;
  /** Tetsubishi: quiénes la pisan (para clavarles uno más cada turno). */
  dentro?: string[];
}

export const ID_SENRYAKU = "BUKI302E";

const lesionDeTetsubishi = (p: Participante) => formulaDe(p, corchete("Tetsubishi", "Lesión", []));
const dentroDe = (t: Trampa, p: Punto) => distanciaEntre(t, p) <= t.radio;

/** Sigilo de la trampa: el de su dueño, más [MINTx1] con el Kit de Trampas y otro [MINTx1] si salta con un Hilo metálico (objetos.md). La sombra del hilo no lo quita (Ivan, 22-12-2026). */
export function sigiloDeTrampa(dueño: Participante, carga: CargaTrampa, conHilo = false): number {
  return dueño.cuerpoActual.sigilo + (carga === "kit" && !dueño.kitSinSigilo ? formulaDe(dueño, corchete("Kit de Trampas", "de Sigilo", ["Ocultar"])) : 0) + (conHilo ? sigiloDelHilo(dueño) : 0);
}

/** Acciones que cuesta ponerla en combate: un turno completo, o 2 segundos con Senryaku No Ura. */
export const accionesParaTrampa = (p: Participante) => (accionesCon(ID_SENRYAKU, "Colocar una trampa", p.especialidades) ?? ACCIONES);

export function colocarTrampa(
  c: Combate,
  nombre: string,
  datos: { x: number; y: number; radio?: number; carga: CargaTrampa; lleva?: string; activacion: ActivacionTrampa; hilo?: { desde: Punto; hasta: Punto }; preparada?: boolean; /** Trampa secreta (Senryaku No Ura). */ secreta?: boolean; nombreTrampa?: string; enjambres?: number },
): { motivo: string } | { trampa: Trampa; resumen: string } {
  const p = buscarParticipante(c, nombre);
  if (!p) return { motivo: `«${nombre}» no está en el combate.` };
  const sinEnjambres = motivoEnTrampa(p, datos.enjambres ?? 0);
  if (sinEnjambres) return { motivo: sinEnjambres };
  if (datos.carga !== "tetsubishi" && !datos.lleva) return { motivo: "Di qué lleva la trampa (el objeto o la técnica que lanza al saltar)." };
  const noEsSecreta = datos.secreta ? motivoSecreta(p, datos.lleva) : null;
  if (noEsSecreta) return { motivo: noEsSecreta };
  if (datos.activacion === "hilo") {
    if (datos.carga === "tetsubishi") return { motivo: "Los Tetsubishi se pisan: no llevan hilo." };
    if (!datos.hilo) return { motivo: "Di entre qué dos puntos va el hilo." };
    const largo = distanciaPlana(datos.hilo.desde, datos.hilo.hasta);
    if (largo < 0.5 || largo > largoDelHilo(p) + 0.05) return { motivo: `El hilo de ${p.nombre} mide como mucho ${largoDelHilo(p)} m ([MDESx5]) y ahí hacen falta ${Math.round(largo * 10) / 10}.` };
  }
  if (!datos.preparada) {
    const cuesta = accionesParaTrampa(p);
    const quedan = accionesMaximas(p) - (p.acciones ?? 0);
    if (quedan < cuesta) return { motivo: `Poner una trampa cuesta ${cuesta === ACCIONES ? `un turno completo (${ACCIONES} acciones)` : `${cuesta} acciones (Senryaku No Ura)`} y a ${p.nombre} le quedan ${quedan}.` };
    p.acciones = (p.acciones ?? 0) + cuesta;
  } else if (c.turno > 1 || c.participantes.some((x) => (x.acciones ?? 0) > 0)) {
    return { motivo: "Las trampas preparadas antes del combate se ponen al empezar, antes de que nadie actúe." };
  }
  const radio = datos.radio ?? (datos.carga === "tetsubishi" ? Math.max(1, formulaDe(p, `[${cubreObjeto("Tetsubishi")}]`)) : 1);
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
    ...(datos.activacion === "hilo" ? { hilo: datos.hilo! } : {}),
    sigilo: sigiloDeTrampa(p, datos.carga, datos.activacion === "hilo"),
    ...(datos.secreta ? { secreta: true as const } : {}),
    desde: datos.preparada ? c.turno : c.turno + 1,
    ...(datos.enjambres ? { enjambres: datos.enjambres } : {}),
  };
  c.trampas = [...(c.trampas ?? []), trampa];
  if (datos.enjambres) contarPegados(c);
  return { trampa, resumen: `${p.nombre} coloca ${trampa.nombre} (n.º ${id}) en (${trampa.x}, ${trampa.y}), ${radio} m de radio, que salta ${cuandoSalta(trampa)}; ${trampa.secreta ? "secreta: nadie la descubre" : `Sigilo ${trampa.sigilo}`}.${trampa.enjambres ? ` Dentro esperan ${trampa.enjambres} de sus enjambres.` : ""}` };
}

/** Trampa secreta: la tirada sale siempre a su favor («Ocultar Trampa, sin comparativa»). */
function tirarContra(t: Trampa, rng: Aleatorio | undefined, busca: number): Salto["tirada"] {
  const r = tiradaSigilo(t.sigilo, 0, rng, busca);
  return t.secreta ? { ...r, detectada: false } : r;
}
/** Por qué no puede ser secreta, o null: la da Senryaku No Ura y lleva un solo objeto. Cuántas por misión lo cuenta el servidor. */
function motivoSecreta(p: Participante, lleva: string | undefined): string | null {
  if (!p.especialidades?.includes(ID_SENRYAKU)) return `Una trampa secreta la da Senryaku No Ura (${ID_SENRYAKU}), y ${p.nombre} no la tiene.`;
  const f = toca("Trampa secreta", "Ocultar Trampa", { momento: "Al lanzarla", entablado: false });
  if (!f || !conMatiz(f, "Sin comparativa")) throw new Error("La tabla de la Trampa secreta no dice que se oculte sin comparativa.");
  const caben = Number(formulaDeTabla("Trampa secreta", "Usar objetos"));
  return lleva && lleva.split(/,| y | con /).filter((x) => x.trim()).length > caben ? `Una trampa secreta lleva ${caben} objeto, sin mejoras.` : null;
}

export const cuandoSalta = (t: Trampa): string =>
  t.hilo ? `al cruzar su hilo, de (${t.hilo.desde.x}, ${t.hilo.desde.y}) a (${t.hilo.hasta.x}, ${t.hilo.hasta.y})` : t.activacion === "pisar" ? "al pisarla" : "cuando la active su dueño";

/** Si alguien del otro bando la ve colocar, se pierde (objetos.md, Kit de Trampas). */
export function trampaDescubierta(c: Combate, id: number): string | null {
  const t = (c.trampas ?? []).find((x) => x.id === id);
  if (!t) return null;
  if (t.secreta) return `${t.nombre} es una trampa secreta (Senryaku No Ura): nadie ve cómo la coloca y sigue puesta.`;
  c.trampas = (c.trampas ?? []).filter((x) => x !== t);
  if (t.enjambres) contarPegados(c);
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
function saltar(c: Combate, t: Trampa, v: Participante, rng?: Aleatorio, alPisar = false, respuesta?: string, hecha?: Salto["tirada"]): Salto {
  const dueño = buscarParticipante(c, t.dueño);
  const tirada = hecha ?? tirarContra(t, rng, v.cuerpoActual.sigilo + ventajaAlDescubrir(v, true).valor);
  const vista = t.vista || tirada.detectada;
  const partes = [`${v.nombre} ${vista ? "ve" : "no ve"} ${t.nombre} de ${t.dueño} ${t.secreta ? "(trampa secreta: sin tirada)" : `(Sigilo ${tirada.busca} contra ${tirada.oculto})`}.`];
  if (t.carga === "tetsubishi") {
    if (!vista) {
      clavar(c, t, v);
      partes.push(`Se le clava un Tetsubishi: ${lesionDeTetsubishi(dueño ?? v)} de Lesión por turno hasta quitarlo (1 acción cada uno).`);
    }
  } else if (alPisar && vista) {
    // La ve antes de pisarla: no salta y queda a la vista (pisarTrampas lo para fuera).
  } else {
    const antes = c.ultimoAtaque;
    const vacia = soloInsectos(t.lleva);
    const sola = dueño && t.lleva && !vacia ? saltaSola(c, t, dueño, respuesta) : null;
    const gatos = t.carga === "gatos" && !!dueño;
    if (gatos) saltanGatos(c, t, dueño);
    else if (dueño && !sola && !vacia) dueño.trampaDisparada = t.id;
    // Golpe inadvertido (13.6): no puede defenderse de él.
    // Con Shūhenshiryoku, según el nivel de lo que lanza; si aún no se sabe, se mira al resolverlo.
    const lanza = sola ? (c.pendientes ?? []).find((x) => x.id === c.ultimoAtaque)?.tecnica : gatos ? t.tecnica : undefined;
    if (!vista && !vacia && dueño && !(lanza && noLoSorprende(v, lanza)) && (!sola || (c.pendientes ?? []).find((x) => x.id === c.ultimoAtaque)?.alcanza?.includes(v.nombre))) v.sorpresa = { de: dueño.nombre, valor: Math.max(1, tirada.oculto - tirada.busca) };
    if (vacia) partes.push("Salta.");
    else if (sola) partes.push(`Salta. ${sola}${v.sorpresa ? ` ${v.nombre} no lo vio venir y no puede defenderse.` : ""}`);
    else if (gatos) partes.push(`Saltan los gatos sobre ${v.nombre}: resuélvelo con resolver_ataque (atacante ${t.dueño}, tecnica «${t.tecnica!.id}»)${v.sorpresa ? `; no lo vio venir y no puede defenderse` : ""}.`);
    else partes.push(`Salta: lanza ${t.lleva} de ${t.dueño} contra ${v.nombre} (usar_tecnica o tecnica_npc; no gasta acción) y resuélvelo con resolver_ataque${vista ? "" : `; no lo vio venir y no puede defenderse${seisOjos(v) ? " (sí puede si es de nivel 3 o menos: Shūhenshiryoku)" : ""}`}.`);
    const avisan = avisoDeTrampa(c, t, v.nombre);
    c.trampas = (c.trampas ?? []).filter((x) => x !== t);
    partes.push(...saltanInsectos(c, t, vista ? undefined : v.nombre, respuesta), ...saltanEnjambres(c, dueño, t.enjambres, v.nombre, vista, respuesta), ...avisan);
    // Sus sellos encienden los que tengan al alcance (cadena.ts).
    const sellos = sola && dueño ? cosasDeTrampa(t) : [];
    if (dueño && sellos.some(esSello)) {
      const x = c.ultimoAtaque === antes ? undefined : (c.pendientes ?? []).find((y) => y.id === c.ultimoAtaque);
      const radio = efectosDeSellos(dueño, 1, sellos.some(esGranada)).find((e) => e.tipo === "de Radio")!.valor!;
      const cadena = encadenar(c, dueño, { sitio: { x: t.x, y: t.y, ...(t.z ? { z: t.z } : {}) }, radio }, x, respuesta);
      if (cadena) partes.push(cadena);
    }
  }
  if (vista) t.vista = true;
  return { trampa: t, victima: v.nombre, vista, tirada, resumen: partes.join(" ") };
}

const cosasDeTrampa = (t: Trampa) => t.lleva!.split(/,| y | con /).map((x) => x.trim());
/** Lo que no hace falta lanzar: la explosión y el humo salen de donde está la trampa. */
function saltaSola(c: Combate, t: Trampa, dueño: Participante, respuesta?: string): string | null {
  const cosas = cosasDeTrampa(t);
  const sellos = cosas.filter(esSello).length;
  const humo = cosas.some(esBombaDeHumo);
  // Con un arma además, la lanza el narrador como siempre.
  if (!(sellos || humo) || cosas.some((x) => !esSello(x) && !esBombaDeHumo(x) && !esGranada(x))) return null;
  return [humo ? soltarHumo(c, dueño, t) : "", sellos ? explotar(c, dueño, t, sellos, cosas.some(esGranada), respuesta) : ""].filter(Boolean).join(" ");
}

/** Dónde se cruzan el tramo de `a` a `b` y el de `p` a `q`, vistos desde arriba: la parte recorrida de `a` a `b`, o null. */
function cruce(a: Punto, b: Punto, p: Punto, q: Punto): number | null {
  const r = { x: b.x - a.x, y: b.y - a.y };
  const s = { x: q.x - p.x, y: q.y - p.y };
  const d = r.x * s.y - r.y * s.x;
  if (Math.abs(d) < 1e-9) return null;
  const k = ((p.x - a.x) * s.y - (p.y - a.y) * s.x) / d;
  const u = ((p.x - a.x) * r.y - (p.y - a.y) * r.x) / d;
  // Quien sale de encima del hilo ya lo había tocado.
  return k > 1e-6 && k <= 1 && u >= 0 && u <= 1 ? k : null;
}

/** Al moverse por esa ruta: los hilos de trampas rivales que cruza. Si salta alguna, se queda en el hilo. */
export function cruzarHilos(c: Combate, v: Participante, ruta: Punto[], rng?: Aleatorio): Salto[] {
  const toca: { t: Trampa; tramo: number; k: number; en: Punto }[] = [];
  for (const t of c.trampas ?? []) {
    const dueño = buscarParticipante(c, t.dueño);
    if (!t.hilo || t.vista || !dueño || delBandoPJ(c, dueño) === delBandoPJ(c, v)) continue;
    const alto = Math.max(t.hilo.desde.z ?? 0, t.hilo.hasta.z ?? 0);
    for (let i = 1; i < ruta.length; i++) {
      const [a, b] = [ruta[i - 1]!, ruta[i]!];
      const k = cruce(a, b, t.hilo.desde, t.hilo.hasta);
      const z = k === null ? 0 : (a.z ?? 0) + ((b.z ?? 0) - (a.z ?? 0)) * k;
      // Por encima o por debajo no lo toca.
      if (k === null || Math.abs(z - alto) > ALTURA_CUERPO) continue;
      const en = (n: number) => Math.round(n * 10) / 10 + 0;
      toca.push({ t, tramo: i, k, en: { x: en(a.x + (b.x - a.x) * k), y: en(a.y + (b.y - a.y) * k), ...(z > 0.05 ? { z: en(z) } : {}) } });
      break;
    }
  }
  const saltos: Salto[] = [];
  for (const { t, en } of toca.sort((x, y) => x.tramo - y.tramo || x.k - y.k)) {
    const tirada = tirarContra(t, rng, v.cuerpoActual.sigilo);
    if (tirada.detectada) {
      t.vista = true;
      saltos.push({ trampa: t, victima: v.nombre, vista: true, tirada, resumen: `${v.nombre} ve el hilo de ${t.nombre} de ${t.dueño} (Sigilo ${tirada.busca} contra ${tirada.oculto}) y lo atraviesa sin que salte.` });
      continue;
    }
    v.pos = en;
    const s = saltar(c, t, v, undefined, false, undefined, tirada);
    s.resumen = `${v.nombre} cruza el hilo de la trampa en (${en.x}, ${en.y}) y ahí se queda. ${s.resumen}`;
    saltos.push(s);
    break;
  }
  return saltos;
}

function clavar(c: Combate, t: Trampa, v: Participante): void {
  const dueño = buscarParticipante(c, t.dueño);
  const valor = lesionDeTetsubishi(dueño ?? v);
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
    // Los activadores de un Aburame la disparan desde más lejos, aunque lleve hilo o sea a distancia.
    const vigila = radioQueVigilan(t) ?? (t.enjambres && t.activacion !== "pisar" ? t.radio : null);
    const zona = { ...t, radio: Math.max(t.radio, vigila ?? 0) };
    if ((t.activacion !== "pisar" && vigila === null) || !dueño || delBandoPJ(c, dueño) === delBandoPJ(c, v)) continue;
    if (dentroDe(zona, desde) || !dentroDe(zona, v.pos)) continue;
    if (t.vista) {
      // Ya a la vista: se rodea (narrado), salvo que entre a propósito entre los Tetsubishi.
      if (t.carga === "tetsubishi") clavar(c, t, v);
      continue;
    }
    const avisan = vigila === null ? null : dispararConInsectos(c, t);
    if (vigila !== null && !avisan && (t.activacion !== "pisar" || !dentroDe(t, v.pos))) continue;
    if (avisan) {
      // Disparada: si la ve, no se para fuera, pero puede defenderse.
      const s = saltar(c, t, v, rng, false);
      s.resumen = `${avisan} ${s.resumen}`;
      saltos.push(s);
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
export function activarTrampa(c: Combate, dueño: string, id: number, victima: string, rng?: Aleatorio, respuesta?: string): { motivo: string } | Salto {
  const t = (c.trampas ?? []).find((x) => x.id === id);
  if (!t || t.dueño.toLowerCase() !== dueño.toLowerCase()) return { motivo: `${dueño} no tiene la trampa n.º ${id}.` };
  if (c.turno < t.desde) return { motivo: `${t.nombre} se puso este turno: se puede activar desde el siguiente (objetos.md, Kit de Trampas).` };
  const v = buscarParticipante(c, victima);
  if (!v?.pos) return { motivo: `«${victima}» no está en el escenario.` };
  // Un sello alcanza a quien esté en su explosión, no solo a quien pise la trampa.
  const explota = (t.lleva ?? "").split(/,| y | con /).some((x) => esSello(x.trim())) && t.carga === "kit";
  const alcance = explota ? Math.max(t.radio, formulaDe(buscarParticipante(c, dueño)!, `[${cubreObjeto("Sello explosivo")}]`)) : t.radio;
  if (distanciaEntre(t, v.pos) > alcance + (explota ? 0.05 : 0)) return { motivo: `${v.nombre} no está en la zona de ${t.nombre} (${alcance} m alrededor de (${t.x}, ${t.y})).` };
  return saltar(c, t, v, rng, false, respuesta);
}

/** Al cerrar el turno: un Tetsubishi más a quien siga en la zona, y su Lesión. */
export function trampasAlFinal(c: Combate): string[] {
  const avisos: string[] = [];
  for (const t of c.trampas ?? []) {
    if (t.carga !== "tetsubishi") continue;
    for (const p of c.participantes) {
      if (p.pos && (t.dentro ?? []).includes(p.nombre) && dentroDe(t, p.pos) && p.vida > 0 && !enVuelo(p) && !bajoTierra(p)) {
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
  const cada = Math.max(1, dueño ? lesionDeTetsubishi(dueño) : e.valor);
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
  const t = tiradaSigilo(o.cuerpoActual.sigilo, 0, rng, b.cuerpoActual.sigilo + olorConocido(c, b, o));
  const empiezanOcultos = !t.detectada;
  // Los emboscadores que el PJ no ve no salen en el mapa.
  if (empiezanOcultos && ocultos === "rivales") for (const x of esconden) x.inadvertido = { posicion: true };
  if (empiezanOcultos) for (const x of llegan) x.sorpresa = { de: o.nombre, valor: Math.max(1, t.oculto - t.busca) };
  // Sin tirada de iniciativa: en el primer turno declara antes el bando que abre; después, por su Velocidad (segundos.ts).
  c.iniciativas = {};
  c.abren = (empiezanOcultos ? esconden : llegan).map((p) => p.nombre);
  const empiezaPJ = !!ordenAlDeclarar(c)[0]?.esPJ;
  return {
    empiezaPJ,
    resumen: `Emboscada: ${b.nombre} busca (${t.busca}) a ${o.nombre} oculto (${t.oculto}): ${t.detectada ? `lo descubre y empieza su bando` : `no lo ve; empiezan los emboscados y de su primer golpe no se puede defender`}.`,
  };
}
