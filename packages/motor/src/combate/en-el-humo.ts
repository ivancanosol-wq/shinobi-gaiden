/**
 * Meterse en el humo o en la niebla densa de un sitio (normas 13.6; Ivan, 26-12-2026: «Al meterte en el humo
 * tiras Sigilo sin gastar acción. Si no te descubren, solo pueden apuntar a donde te vieron por última vez»;
 * «Humo y niebla densa»). Vale para el PJ, sus clones y los NPC, también si la nube les cae encima.
 *
 * Decisiones de Claude: tira una vez quien entra y, contra ese resultado, cada rival que no vea a través;
 * al rival se le resta la Reducción de Visión de la nube aunque mire desde fuera. La niebla que llena todo
 * el campo no cuenta, porque nadie entra en ella. Al salir de la nube, o si se disipa, se le ve. No hace
 * sigiloso lo que lance desde dentro. La nube tapa desde el segundo siguiente al que se lanza; quien entra
 * andando, también: lo de ese segundo le alcanza antes de cubrirse, como tras un obstáculo (Ivan, 26-12-2026). No tira ante quien lo tiene sujeto.
 * Moverse dentro en otro turno pide otra tirada, también gratis.
 */
import { apuntar } from "./trayectoria.js";
import { ventajaAlDescubrir } from "./aturdido.js";
import { estaInconsciente, radioDeArea } from "./ataque.js";
import type { Combate, Nube, Participante, Pendiente } from "./base.js";
import { tapadoPorCeniza } from "./ceniza.js";
import { motivoNoLoVe } from "./clima.js";
import { busquedaExtra, tiradaSigilo } from "./comparativas.js";
import { sigiloDelHumo } from "./herramientas.js";
import { imitaA } from "./imitar.js";
import { quienPaga } from "./invocaciones.js";
import { delatadoPorAstros } from "./medidores.js";
import { descubrir, ocultoPara } from "./oculto.js";
import { distanciaEntre } from "./posiciones.js";
import { delBandoPJ, reduccionDeteccion, buscarParticipante } from "./preparar.js";
import { quienLoRastrea, verPorElRastro } from "./rastro.js";
import type { Punto } from "./ruta.js";
import { sitioPrevisto } from "./segundos.js";
import { DOJUTSU_VEN, enNube, reduccionVision, visionDeEscena } from "./tecnicas.js";
import { tirarDado } from "../dados.js";
import { esOfensiva } from "../turnos.js";

const VISION_DE_LA_NUBE = 10;

/** Las nubes densas con sitio que ya tapan en ese segundo; sin decirlo, todas. */
const nubesQueTapan = (c: Combate, segundo?: number): Nube[] =>
  (c.nubes ?? []).filter((n) => (n.centro || n.contorno) && n.tipo !== "niebla_clara" && (segundo === undefined || !n.puesta || n.puesta.turno < c.turno || n.puesta.segundo < segundo));

/** `r` ve a través de esa nube, o tiene sujeto a `q` y sabe dónde está. */
function loVeIgual(c: Combate, r: Participante, q: Participante, nubes: Nube[]): boolean {
  if (quienLoRastrea(c, r, q)) return true;
  if (imitaA(q) === r.nombre || q.entablado === r.nombre || q.agarradoPor === r.nombre) return true;
  const ve = new Set<string>([...(r.veEn ?? []), ...r.mantenidas.flatMap((m) => DOJUTSU_VEN[m.id.replace(/:.*$/, "")] ?? [])]);
  return nubes.every((n) => {
    const de = buscarParticipante(c, n.de);
    return ve.has(n.tipo) || (!!n.libraBando && !!de && delBandoPJ(c, de) === delBandoPJ(c, r));
  });
}

/** Hasta dónde se le ha visto: donde ha cruzado el borde o, si la nube le ha caído encima, donde estaba. */
function ultimoSitio(nubes: Nube[], q: Participante, antes: Punto): Punto {
  const pasos = Math.max(1, Math.ceil(distanciaEntre(antes, q.pos!) / 0.1));
  for (let i = 0; i <= pasos; i++) {
    const k = i / pasos;
    const pos = { x: Math.round((antes.x + (q.pos!.x - antes.x) * k) * 10) / 10, y: Math.round((antes.y + (q.pos!.y - antes.y) * k) * 10) / 10, ...(antes.z || q.pos!.z ? { z: (antes.z ?? 0) + ((q.pos!.z ?? 0) - (antes.z ?? 0)) * k } : {}) };
    if (nubes.some((n) => enNube(n, { ...q, pos }))) return pos;
  }
  return { ...q.pos! };
}

/** Sale de la nube: vuelven a verlo quienes lo habían perdido en ella. */
function salir(c: Combate, q: Participante): string | null {
  const otra = q.enHumo === "otra";
  delete q.enHumo;
  if (otra) return descubrir(q) ? `${q.nombre} sale del humo o la niebla: ya se le ve.` : null;
  const quedan = Object.entries(q.ocultoDe ?? {}).filter(([, e]) => !e.humo);
  if (quedan.length === Object.keys(q.ocultoDe ?? {}).length) return null;
  if (quedan.length) q.ocultoDe = Object.fromEntries(quedan);
  else {
    delete q.ocultoDe;
    delete q.seRevela;
  }
  const pj = c.participantes.find((x) => x.esPJ);
  if (q.inadvertido?.posicion && pj && !ocultoPara(pj, q)) {
    delete q.inadvertido.posicion;
    if (!q.inadvertido.tecnicas?.length) delete q.inadvertido;
  }
  return `${q.nombre} ya no está en el humo o la niebla: se le ve.`;
}

/** Lo que `r` le había lanzado y aún no ha llegado va a donde lo vio por última vez. */
function perderElBlanco(c: Combate, r: Participante, q: Participante, x: Pendiente, sitios: Punto[], visto: Punto): void {
  const t = x.tecnica;
  if (x.estaban) delete x.estaban[q.nombre];
  // Lo que cruzó al entrar era la línea hacia donde está de verdad.
  if (t.tiro?.aPersona && x.cruzan) x.cruzan = x.cruzan.filter((n) => n !== q.nombre);
  const iba = (p: Punto) => t.blanco?.nombre === q.nombre || sitios.some((s) => distanciaEntre(s, p) < 0.3);
  if (t.tiro?.aPersona && !t.tiro.clavada && !t.corta && iba(t.tiro.hacia)) apuntar(r, t, visto, true);
  // El jugador apunta a un punto, no a una persona.
  else if (!t.tiro && t.centro && !t.centros && !t.centroUsuario && !r.esPJ && (radioDeArea(t) > 0 || t.forma) && iba(t.centro)) t.centro = { ...visto };
}

function entrar(c: Combate, q: Participante, nubes: Nube[], antes: Punto, segundo?: number): string | null {
  const otra = q.enHumo === "otra";
  q.enHumo = true;
  if (delatadoPorAstros(c, q)) return null;
  const rivales = c.participantes.filter((r) => delBandoPJ(c, r) !== delBandoPJ(c, q) && !r.escapado);
  // Los clones y las invocaciones saben lo que sabe su dueño.
  const buscan = rivales.filter((r) => !r.invocador && !estaInconsciente(r) && (otra ? !!ocultoPara(r, q) && !quienLoRastrea(c, r, q) : !loVeIgual(c, r, q, nubes) && !ocultoPara(r, q)));
  if (!buscan.length) return null;
  const dado = tirarDado(20);
  const visto = ultimoSitio(nubes, q, antes);
  const cuentas: string[] = [];
  const pierden: Participante[] = [];
  let suyo = "";
  for (const r of buscan) {
    let primera = true;
    const rng = () => {
      if (!primera) return Math.random();
      primera = false;
      return (dado - 0.5) / 20;
    };
    const ceniza = tapadoPorCeniza(c, r, q);
    const vision = reduccionVision(r) - visionDeEscena(r) + Math.max(VISION_DE_LA_NUBE, visionDeEscena(r));
    const t = tiradaSigilo(q.cuerpoActual.sigilo + sigiloDelHumo(c, q) + (ceniza?.sigilo ?? 0), reduccionDeteccion(r, c.turno, q), rng, Math.max(0, r.cuerpoActual.sigilo - vision) + ventajaAlDescubrir(r, false, { c, o: q }).valor);
    const detecta = !ceniza && !motivoNoLoVe(c, r, q) && (t.detectada || busquedaExtra(r, c.turno, t.oculto, t.sigiloBusca).detectada);
    suyo = `${t.oculto}`;
    cuentas.push(`${r.nombre} ${t.busca}${detecta && !t.detectada ? " y sus puntos de visión" : ""}: ${detecta ? "lo ve" : "no sabe dónde está"}`);
    if (!detecta) pierden.push(r);
  }
  if (otra) {
    // Quien lo había perdido de vista y ahora lo descubre; los demás siguen con el último sitio donde lo vieron.
    const loVen = buscan.filter((r) => !pierden.includes(r));
    const quedan = Object.entries(q.ocultoDe ?? {}).filter(([n]) => {
      const r = buscarParticipante(c, n);
      return r && !loVen.includes(r.invocador ? quienPaga(c, r) : r);
    });
    for (const [, e] of quedan) e.turno = c.turno;
    if (!quedan.length) descubrir(q);
    else q.ocultoDe = Object.fromEntries(quedan);
    const pj = c.participantes.find((x) => x.esPJ);
    if (pj && q.inadvertido?.posicion && !ocultoPara(pj, q)) delete q.inadvertido.posicion;
    return `${q.nombre} se mueve ${nubes[0]!.tipo === "humo" ? "dentro del humo" : "dentro de la niebla"} y vuelve a tirar Sigilo sin gastar nada: ${suyo} contra ${cuentas.join("; ")}.`;
  }
  const sitios = [antes, q.pos!];
  for (const r of rivales.filter((x) => pierden.includes(x.invocador ? quienPaga(c, x) : x))) {
    const vienen = (c.pendientes ?? []).filter((x) => x.atacante === r.nombre && x.id !== undefined && !x.pasado && !x.sola && !x.resueltoContra.length && (segundo === undefined || (x.segundo ?? 1) >= segundo));
    q.ocultoDe = { ...q.ocultoDe, [r.nombre]: { turno: c.turno, desde: c.ultimoAtaque ?? 0, visto, humo: true, ...(vienen.length ? { ciegos: vienen.map((x) => x.id!) } : {}) } };
    for (const x of vienen) perderElBlanco(c, r, q, x, [...sitios, sitioPrevisto(c, q, x.segundo ?? 1) ?? q.pos!], visto);
  }
  // Lo que ya había declarado y sale desde dentro lo delatará al acabar el turno.
  if (pierden.length && (c.pendientes ?? []).some((x) => x.atacante === q.nombre && !x.pasado && !x.resueltoContra.length && esOfensiva(x.tecnica))) q.seRevela = true;
  const callar = !delBandoPJ(c, q) && pierden.some((r) => r.esPJ);
  if (callar) q.inadvertido = { ...q.inadvertido, posicion: true };
  return `${q.nombre} se mete en ${nubes[0]!.tipo === "humo" ? "el humo" : "la niebla"} y tira Sigilo sin gastar nada: ${suyo} contra ${cuentas.join("; ")}.${pierden.length ? ` ${pierden.length > 1 ? "Solo pueden" : "Solo puede"} apuntarle a (${visto.x}, ${visto.y}), donde se le vio por última vez${Object.values(q.ocultoDe ?? {}).some((e) => e.ciegos) ? ", también con lo que ya le habían lanzado" : ""}.` : ""}${callar ? ` No le digas al jugador dónde está ${q.nombre}.` : ""}`;
}

/**
 * Mira quién ha entrado o salido de una nube. Se llama en cada segundo, después de moverse y antes de que
 * llegue lo suyo, y al acabar el turno. `venian`: dónde estaba al empezar el segundo quien se ha movido.
 */
export function mirarElHumo(c: Combate, segundo?: number, venian: Map<string, Punto> = new Map()): string[] {
  if (!c.iniciativas) return [];
  const tapan = nubesQueTapan(c, segundo);
  const frases: string[] = verPorElRastro(c);
  for (const q of c.participantes) {
    if (!q.pos || q.escapado) continue;
    const nubes = tapan.filter((n) => enNube(n, q));
    const venia = venian.get(q.nombre);
    if (!nubes.length) {
      delete q.entraEnHumo;
      const sale = q.enHumo ? salir(c, q) : null;
      if (sale) frases.push(sale);
    } else if (segundo !== undefined && !q.enHumo && !q.entraEnHumo && venia && !tapan.some((n) => enNube(n, { ...q, pos: venia }))) {
      q.entraEnHumo = ultimoSitio(nubes, q, venia);
    } else if (q.enHumo !== true && !estaInconsciente(q)) {
      const entra = entrar(c, q, nubes, q.entraEnHumo ?? venia ?? q.pos, segundo);
      delete q.entraEnHumo;
      if (entra) frases.push(entra);
    }
  }
  return frases;
}
