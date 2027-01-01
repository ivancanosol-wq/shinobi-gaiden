/**
 * Combate: por dónde pasa lo que se lanza en línea recta (Ivan, 22-12-2026).
 *
 * - Siempre se apunta a un punto, nunca a una persona, «porque aún se puede mover»: al declararse
 *   queda fijado desde dónde sale y hacia dónde va, y sigue recto hasta su Rango.
 * - Un proyectil es un ataque contra cualquiera que esté en su línea o que la cruce al moverse,
 *   del bando que sea: cada uno reacciona, del más cercano al más lejano. Alcanza a quien esté a
 *   menos de 1 metro de la línea (DEFE001R: se esquiva moviéndose al menos 1 metro fuera de ella).
 *   Se para en el primero al que da, que lo bloquea o que lo choca; si lo esquivan, sigue
 *   (decisión de Claude).
 * - Varios proyectiles a la vez salen en cono (Ivan): se elige hacia dónde va el cono y se
 *   reparten en líneas rectas a la misma distancia unas de otras. Cada uno se queda en el primero
 *   que alcanza; si lo esquiva, sigue. El cono es más cerrado que el de un área (Ivan): 20°. Si se
 *   apunta a una persona y son pares, el cono se gira media separación para que uno vaya a ella
 *   (decisión de Claude).
 * - Quien atraviesa un área en línea recta que aún no se ha resuelto recibe su daño, aunque
 *   acabe fuera de ella.
 */
import { vuelveSiNoDa } from "../tablas/objetos.js";
import { recuperarMunicion } from "./armas-turno.js";
import { siguenALaReina } from "./reina.js";
import { estaInconsciente, metrosDelante, objetivoDe, RADIO_DE_AREA, vaEnRecta } from "./ataque.js";
import type { ArmaClavada, Combate, LineaDeCono, Participante, Pendiente, TecnicaLanzada } from "./base.js";
import { dentroDe, distanciaEntre, rangoDe, salioAntes, type ElementoMapa } from "./posiciones.js";
import { bulto } from "./gordura.js";
import { describirOlaPendiente } from "./ola.js";
import { esGranada, esHilo, esSello, granadaRotaEn, partesDeArma, quedanEnExplosion, sinHilo } from "./herramientas.js";
import { buscarParticipante, normal, valorDe } from "./preparar.js";
import { alturaDe, bordeEntre, enCupula, type Punto } from "./ruta.js";
import { blancoAlDeclarar, textoBlanco } from "./despiste.js";
import { describirAgua, porElAgua } from "./electricidad.js";
import { rompible } from "./terreno.js";
import { obstaculoPara, vuelaSola } from "./vuelo.js";
import { dondeLoEspera, porSegundos } from "./segundos.js";

/** Menos de 1 metro, con margen para los redondeos del mapa. */
export const MARGEN_PROYECTIL = 0.95;

/** Metros hacia delante y hacia un lado de un punto respecto a una línea que pasa por otros dos. */
export function respectoALinea(desde: Punto, hacia: Punto, p: Punto): { delante: number; aparte: number } {
  const v = [hacia.x - desde.x, hacia.y - desde.y, (hacia.z ?? 0) - (desde.z ?? 0)] as const;
  const w = [p.x - desde.x, p.y - desde.y, (p.z ?? 0) - (desde.z ?? 0)] as const;
  const l = Math.hypot(...v);
  if (l < 0.1) return { delante: 0, aparte: Math.hypot(...w) };
  const delante = (v[0] * w[0] + v[1] * w[1] + v[2] * w[2]) / l;
  return { delante, aparte: Math.sqrt(Math.max(0, w[0] ** 2 + w[1] ** 2 + w[2] ** 2 - delante ** 2)) };
}
/** Un proyectil hacia ese punto pasa a menos de 1 metro de `p`. La usa también la app. */
export function enLinea(desde: Punto, hacia: Punto, p: Punto, largo = Infinity, radio = MARGEN_PROYECTIL): boolean {
  const { delante, aparte } = respectoALinea(desde, hacia, p);
  return delante > 0.1 && delante <= largo + 0.05 && aparte < radio;
}
/** Metros a cada lado de su línea a los que da: uno, o los del área de Garōga Kaidō (tsuga.ts). */
export const ladoDe = (t: TecnicaLanzada): number => (t.taladro?.radio ? t.taladro.radio + 0.05 : MARGEN_PROYECTIL);

/** Cuántos manda a la vez. */
export const variosProyectiles = (t: TecnicaLanzada): boolean => cuantosProyectiles(t) > 1;
export const cuantosProyectiles = (t: TecnicaLanzada): number => Math.max(t.golpes ?? 0, t.proyectiles ?? 0, valorDe(t.efectos, /^de proyectiles$/));

/** Grados del cono de varios proyectiles. */
export const CONO_DE_PROYECTILES = 20;
/**
 * Mandan varias cosas, pero no salen en cono: van solas a por su rival (abejas, insectos, anguilas,
 * haces que persiguen), las mueve el usuario, caen o se colocan donde quiere, o salen de una en una.
 */
const SIN_CONO = /^(KAMI|ABUR|KIRRAI$|AMAG201E$|MIRO10[12]E$|KAZA101E$|SHOK101E$|SUZU203E$|YOIC|ARAS302E$|SPAR302E$|INGA201E$|INSE303E$)/;
export const sinCono = (id: string): boolean => SIN_CONO.test(id);
/** Varios proyectiles que salen en cono. */
export const enCono = (t: TecnicaLanzada): boolean => variosProyectiles(t) && !sinCono(t.id) && vaEnRecta(t);

/** Hacia dónde va cada uno: repartidos por igual en el cono, de un borde al otro. La usa también la app. */
export function lineasDeCono(desde: Punto, hacia: Punto, n: number, aPersona = false): Punto[] {
  if (n < 2) return [hacia];
  const paso = CONO_DE_PROYECTILES / (n - 1);
  const giro = aPersona && n % 2 === 0 ? paso / 2 : 0;
  const v = { x: hacia.x - desde.x, y: hacia.y - desde.y };
  const r = (k: number) => Math.round(k * 100) / 100 + 0;
  return Array.from({ length: n }, (_, i) => {
    const g = ((paso * i - CONO_DE_PROYECTILES / 2 + giro) * Math.PI) / 180;
    return { x: r(desde.x + v.x * Math.cos(g) - v.y * Math.sin(g)), y: r(desde.y + v.x * Math.sin(g) + v.y * Math.cos(g)), ...(hacia.z ? { z: hacia.z } : {}) };
  });
}

/** Dónde estalla lo que explota al llegar: en el primero que haya en su línea, en lo que la tape o en su centro. */
export function puntoDeExplosion(c: Combate, a: Participante, t: TecnicaLanzada): Punto | null {
  const { vuelo, centro } = t;
  if (!vuelo || !centro) return centro ?? null;
  const largo = distanciaEntre(vuelo, centro);
  if (largo < 0.1) return centro;
  const primero = c.participantes
    .filter((p) => p !== a && p.pos && !p.escapado && enLinea(vuelo, centro, p.pos, largo))
    .sort((x, y) => respectoALinea(vuelo, centro, x.pos!).delante - respectoALinea(vuelo, centro, y.pos!).delante)[0];
  const tope = topeDe(c, t, vuelo, centro, primero ? respectoALinea(vuelo, centro, primero.pos!).delante : largo);
  if (!tope) return primero ? { ...primero.pos! } : centro;
  const en = (k: number) => Math.round(k * 10) / 10 + 0;
  return { x: en(vuelo.x + ((centro.x - vuelo.x) * tope.d) / largo), y: en(vuelo.y + ((centro.y - vuelo.y) * tope.d) / largo) };
}

/** Lo que llevan `k` de sus proyectiles cuando el efecto se reparte entre todos (y cada arma, el suyo). */
export function parteDelCono(t: TecnicaLanzada, k: number): TecnicaLanzada {
  const n = cuantosProyectiles(t);
  const parte = (v: number) => Math.floor((v * k) / n);
  const reparte = t.arma === "arrojadiza" ? /^de (dano|chakra drenado|sangrado|lesion|dano por turno)\b/ : /^de (dano|chakra drenado)( repartido.*| por senbon)?$/;
  const efectos = t.efectos.map((e) => {
    if (e.valor === null) return e;
    // Hōenka: «la Quemadura se aplica y se acumula por cada proyectil que impacte».
    if (t.id === "KATO001R" && /quemadura/.test(normal(e.tipo))) return { ...e, valor: e.valor * k };
    // Enjambres: la visión, por los que le llegan.
    if (t.enjambres && /^de reduccion de vision/.test(normal(e.tipo))) return { ...e, valor: parte(e.valor) };
    return reparte.test(normal(e.tipo).trim()) ? { ...e, valor: parte(e.valor) } : e;
  });
  return { ...t, efectos, ...(t.limpio ? { limpio: t.limpio.map((e) => (e.valor === null ? e : { ...e, valor: parte(e.valor) })) } : {}), ...(t.enjambres && Number.isInteger(k) ? { enjambres: Math.min(k, t.enjambres) } : {}), ...(t.tamanos && Number.isInteger(k) ? { tamanos: [...t.tamanos].sort((x, y) => y - x).slice(0, k) } : {}), ...(t.dañoBase ? { dañoBase: parte(t.dañoBase) } : {}) };
}

/** Fija hacia dónde va lo que acaba de lanzar en recta: un punto, no una persona. */
export function apuntar(p: Participante, t: TecnicaLanzada, hacia: Punto, aPersona = false): void {
  if (!p.pos || distanciaEntre(p.pos, hacia) < 0.1) return;
  const cono = enCono(t) ? lineasDeCono(p.pos, hacia, cuantosProyectiles(t), aPersona).map((q): LineaDeCono => ({ hacia: q, hechos: [] })) : null;
  t.tiro = { desde: { ...p.pos }, hacia: { ...hacia }, ...(aPersona ? { aPersona: true as const } : {}), ...(cono ? { cono } : {}) };
}
/** Al declararse sin decir a qué punto: donde está su único rival posible, o donde ve que va a estar (dondeLoEspera). */
export function apuntarAlDeclarar(c: Combate, p: Participante, t: TecnicaLanzada): void {
  // Un rival con clones (despiste.ts): a cuál de ellos.
  const blanco = blancoAlDeclarar(c, p, t);
  if (blanco?.ilusorio) return;
  const rival = () => (blanco && buscarParticipante(c, blanco.nombre)) || objetivoDe(c, p, []);
  const o = p.pos && ((vaEnRecta(t) && (enCono(t) || !variosProyectiles(t)) && !t.tiro) || (t.forma && !t.centro)) ? rival() : null;
  if (p.pos && t.explosion && !t.vuelo) {
    // Con un sello que estalla al llegar: sale recta y explota en lo primero que encuentra.
    t.vuelo = { ...p.pos };
    const r = rival();
    if (r?.pos && !t.centro) t.centro = { ...dondeLoEspera(c, p, r)! };
  }
  // Los enjambres que van detrás de su Reina no van en línea recta (reina.ts).
  if (!o?.pos || siguenALaReina(c, p, o, t)) return;
  const sitio = dondeLoEspera(c, p, o)!;
  if (t.forma) t.centro = { ...sitio };
  else apuntar(p, t, sitio, true);
}

/** Algo que no se puede romper lo tapa: contra un muro de jutsu el proyectil sí choca (terreno.ts). */
export const tapado = (c: Combate, t: TecnicaLanzada, a: Punto, b: Punto) => !!obstaculoPara(c, t, a, b, rompible);
/** La que va contra un hilo o un sello acaba ahí, y no da a quien está junto a él (cortar.ts). */
const largoDe = (t: TecnicaLanzada) => Math.min(rangoDe(t) || Infinity, t.corta && t.tiro ? distanciaEntre(t.tiro.desde, t.tiro.hacia) - 1 : Infinity);

type EnElAire = Pick<Pendiente, "tecnica" | "cruzan" | "estaban" | "pasado">;
/** Si en ese segundo se estaba yendo de ahí, le pilla donde estaba (segundos.ts). */
const dondeLePilla = (x: EnElAire, o: Participante): Punto | undefined => x.estaban?.[o.nombre] ?? o.pos;

/** Los proyectiles del cono que le llegan y aún no se han resuelto contra él. */
export function lineasQueLlegan(c: Combate, x: EnElAire, o: Participante): LineaDeCono[] {
  const { desde, cono } = x.tecnica.tiro ?? {};
  const pos = dondeLePilla(x, o);
  if (!desde || !cono || !pos || x.pasado) return [];
  const pasa = (l: LineaDeCono) => l.cruzan?.includes(o.nombre) || (enLinea(desde, l.hacia, pos, largoDe(x.tecnica)) && !tapado(c, x.tecnica, desde, pos));
  return cono.filter((l) => !l.parado && !l.hechos.includes(o.nombre) && pasa(l));
}

/** Está en la línea del proyectil (o la ha cruzado), sin nada en medio que lo tape. */
export function enTrayectoria(c: Combate, x: EnElAire, o: Participante): boolean {
  if (x.pasado) return false;
  if (x.tecnica.tiro?.cono) return lineasQueLlegan(c, x, o).length > 0;
  if (x.cruzan?.includes(o.nombre)) return true;
  const tiro = x.tecnica.tiro;
  const pos = dondeLePilla(x, o);
  return !!tiro && !!pos && enLinea(tiro.desde, tiro.hacia, pos, largoDe(x.tecnica) + bulto(o), ladoDe(x.tecnica) + bulto(o)) && !tapado(c, x.tecnica, tiro.desde, pos);
}

/** Los que tienen un proyectil encima y aún no han reaccionado, del más cercano al más lejano. */
export function enSuCamino(c: Combate, x: Pendiente): Participante[] {
  const tiro = x.tecnica.tiro;
  if (!tiro || x.tecnica.parado) return [];
  const delante = (p: Participante) => (tiro.cono ? distanciaEntre(tiro.desde, dondeLePilla(x, p)!) : respectoALinea(tiro.desde, tiro.hacia, dondeLePilla(x, p)!).delante);
  return c.participantes
    .filter((p) => p.pos && p.nombre !== x.atacante && !(x.tecnica.taladro && (p.invocador === x.atacante || buscarParticipante(c, x.atacante)?.invocador === p.nombre)) && !p.escapado && !estaInconsciente(p) && (tiro.cono || !x.resueltoContra.includes(p.nombre)) && enTrayectoria(c, x, p))
    .sort((a, b) => delante(a) - delante(b));
}

/** Resolver un proyectil contra alguien: por qué no toca (motivo), que no le da (falla) o null. */
export function motivoTrayectoria(c: Combate, x: Pendiente, o: Participante): { motivo: string } | { falla: string } | null {
  const t = x.tecnica;
  if (!t.tiro || !o.pos) return null;
  if (t.tiro.cono) return motivoCono(c, x, o, t.tiro.cono);
  if (x.resueltoContra.includes(o.nombre)) return null;
  if (t.parado) return { motivo: `${t.nombre} ya se ha parado en ${t.parado}: no llega a ${o.nombre}.` };
  const camino = enSuCamino(c, x);
  const primero = camino[0];
  // En la línea pero lejos o tapado: lo cuenta noLlega.
  if (!camino.includes(o) && enLinea(t.tiro.desde, t.tiro.hacia, o.pos, Infinity, ladoDe(t))) return null;
  if (primero && primero !== o) {
    const que = camino.includes(o) ? "antes pasa por" : `${o.nombre} no está en su trayectoria; en ella está`;
    return { motivo: `${t.nombre} va en línea recta: ${que} ${primero.nombre}. Resuélvelo primero contra ${primero.nombre}, con su reacción.` };
  }
  if (primero) return null;
  return { falla: `${t.nombre} va hacia (${t.tiro.hacia.x}, ${t.tiro.hacia.y}) y no pasa por donde está ${o.nombre}: no le da.` };
}

/** Lo mismo con varios en cono. */
function motivoCono(c: Combate, x: Pendiente, o: Participante, cono: LineaDeCono[]): { motivo: string } | { falla: string } | null {
  const { nombre, tiro } = x.tecnica;
  const camino = enSuCamino(c, x);
  if (camino.length && camino[0] !== o) {
    return { motivo: `${nombre} son ${cono.length} proyectiles en cono: ${camino.includes(o) ? "antes llegan a" : `ninguno llega a ${o.nombre}; sí a`} ${camino[0]!.nombre}. Resuélvelo primero contra ${camino[0]!.nombre}, con su reacción.` };
  }
  if (camino.length) return null;
  if (x.resueltoContra.includes(o.nombre)) return { motivo: `A ${o.nombre} ya no le llega ningún otro proyectil de ${nombre}.` };
  const suyas = cono.filter((l) => enLinea(tiro!.desde, l.hacia, o.pos!));
  const parada = suyas.find((l) => l.parado);
  if (parada) return { motivo: `El proyectil de ${nombre} que iba hacia ${o.nombre} se ha parado en ${parada.parado}: no le llega.` };
  // En una línea pero lejos o tapado: lo cuenta noLlega.
  if (suyas.length) return null;
  return { falla: `${nombre} va en cono hacia (${tiro!.hacia.x}, ${tiro!.hacia.y}) y ninguno de los ${cono.length} proyectiles pasa por donde está ${o.nombre}: no le da.` };
}

/** Hasta dónde llega dibujado cada proyectil del cono que sigue en el aire. */
/** `i`: cuál de ellos es. */
export const finesDeCono = (c: Combate, t: TecnicaLanzada): (Punto & { i: number })[] => (t.tiro?.cono ?? []).flatMap((l, i) => (l.parado ? [] : [{ ...finDeTiro(c, t, l.hacia), i }]));

/** El primer obstáculo que encuentra en línea recta, y a cuántos metros. */
export function topeDe(c: Combate, t: TecnicaLanzada, desde: Punto, hacia: Punto, largo: number): { d: number; en: ElementoMapa } | null {
  if (vuelaSola(t)) return null;
  const l = distanciaEntre(desde, hacia);
  const obstaculos = (c.mapa?.elementos ?? []).filter((e) => e.tipo === "obstaculo" && !dentroDe(desde, e));
  const cupulas = (c.mapa?.elementos ?? []).filter((e) => e.tipo === "cupula" && !salioAntes(c, e, t));
  const dentroAlSalir = cupulas.filter((e) => enCupula(e, desde));
  const bordes = (c.mapa?.elementos ?? []).filter((e) => e.hondo);
  for (let i = 1; obstaculos.length + cupulas.length + bordes.length && i / 10 <= largo; i++) {
    const d = i / 10;
    const z = (desde.z ?? 0) + (((hacia.z ?? 0) - (desde.z ?? 0)) * d) / l;
    const p = { x: desde.x + ((hacia.x - desde.x) * d) / l, y: desde.y + ((hacia.y - desde.y) * d) / l };
    const en = obstaculos.find((e) => (z <= 0 || z < alturaDe(e)) && dentroDe(p, e)) ?? cupulas.find((e) => enCupula(e, { ...p, z }) !== dentroAlSalir.includes(e)) ?? bordeEntre(bordes, desde, { ...p, z });
    if (en) return { d, en };
  }
  return null;
}

/** Hasta dónde llega dibujado: su Rango, o el más lejano que haya delante, o lo que lo tape. */
export function finDeTiro(c: Combate, t: TecnicaLanzada, hacia: Punto = t.tiro!.hacia): Punto {
  const { desde } = t.tiro!;
  const l = distanciaEntre(desde, hacia);
  const lejos = Math.max(l, ...c.participantes.map((p) => (p.pos ? respectoALinea(desde, hacia, p.pos).delante : 0)));
  const largo = t.corta ? Math.min(rangoDe(t) || l, l) : rangoDe(t) || lejos;
  const en = (d: number): Punto => ({ x: desde.x + ((hacia.x - desde.x) * d) / l, y: desde.y + ((hacia.y - desde.y) * d) / l, z: Math.max(0, (desde.z ?? 0) + (((hacia.z ?? 0) - (desde.z ?? 0)) * d) / l) });
  const d = topeDe(c, t, desde, hacia, largo)?.d ?? largo;
  const r = (n: number) => Math.round(n * 10) / 10 + 0;
  const f = en(d);
  return { x: r(f.x), y: r(f.y) };
}

/**
 * Al cerrar el turno: lo que ha llegado al final de su trayectoria sin dar a nadie (Ivan,
 * 22-12-2026). Un arma arrojada se clava ahí, en el suelo o en el obstáculo que la para, y ahí
 * se queda; un jutsu se deshace. Lo bloqueado o chocado se paró antes y no cuenta.
 */
export function finDeTrayectorias(c: Combate): string[] {
  const frases: string[] = [];
  for (const x of c.pendientes ?? []) {
    const t = x.tecnica;
    // La granada que ha estallado sin nadie cerca también se queda ahí, rota.
    const quien = t.explosion && t.vuelo && t.centro && !x.opcional ? buscarParticipante(c, x.atacante) : null;
    if (quien && t.arrojadas?.some((n) => esGranada(partesDeArma(n).arma))) granadaRotaEn(c, quien, t.centro!);
    if (!t.tiro || t.taladro || x.opcional) continue;
    const todas = t.tiro.cono ? t.tiro.cono.map((l, i) => ({ hacia: l.hacia, parado: l.parado, i })) : [{ hacia: t.tiro.hacia, parado: t.parado, i: 0 }];
    // La que ha dado a alguien (o se la han parado) solo cuenta si lleva algo atado: cae a sus pies.
    for (const l of todas) {
      if (t.caidas?.includes(l.i)) continue;
      const nombre = t.arrojadas?.[l.i];
      const o = l.parado ? buscarParticipante(c, l.parado) : null;
      if (o?.pos && nombre && partesDeArma(nombre).lleva.some((h) => esHilo(h) || esSello(h))) frases.push(`${describirClavada(clavar(c, x, nombre, { x: o.pos.x, y: o.pos.y, en: o.nombre, aLosPies: true }))}.`);
    }
    const lineas = todas.filter((l) => !l.parado);
    const { desde } = t.tiro;
    for (const l of lineas) {
      const nombre = t.arrojadas?.[l.i];
      if (!nombre) continue;
      const suyo = buscarParticipante(c, x.atacante);
      if (suyo && vuelveSiNoDa(partesDeArma(nombre).arma)) {
        const { arma, lleva } = partesDeArma(nombre);
        if (suyo.esPJ) c.vuelven = [...(c.vuelven ?? []), nombre];
        else recuperarMunicion(suyo, [arma, ...lleva]);
        frases.push(`${arma} de ${x.atacante} no ha dado a nadie y vuelve a su mano.`);
        continue;
      }
      const fin = finDeTiro(c, t, l.hacia);
      const en = topeDe(c, t, desde, l.hacia, distanciaEntre(desde, fin) + 0.2)?.en;
      const clavada = clavar(c, x, nombre, { x: fin.x, y: fin.y, ...(en ? { en: en.nombre } : {}) });
      frases.push(`${describirClavada(clavada)}: no ha dado a nadie.`);
    }
    if (!t.arrojadas?.length && cubre(c, x)) frases.push(`${t.nombre} (${t.id}) de ${x.atacante} llega al final de su trayectoria sin dar a nadie y se deshace.`);
  }
  return frases;
}
/** Dónde se encuentran dos lanzamientos: donde se cortan sus líneas o, si van de frente, a medio camino. */
export function dondeSeCruzan(a: Punto, haciaA: Punto, b: Punto, haciaB: Punto): { x: number; y: number } {
  const r = (n: number) => Math.round(n * 10) / 10 + 0;
  const medio = { x: r((a.x + b.x) / 2), y: r((a.y + b.y) / 2) };
  const [u, v] = [{ x: haciaA.x - a.x, y: haciaA.y - a.y }, { x: haciaB.x - b.x, y: haciaB.y - b.y }];
  const [lu, lv, entre] = [Math.hypot(u.x, u.y), Math.hypot(v.x, v.y), Math.hypot(b.x - a.x, b.y - a.y)];
  const cruz = u.x * v.y - u.y * v.x;
  // Casi paralelas (menos de 10°): el corte saldría en cualquier sitio.
  if (lu < 0.1 || lv < 0.1 || Math.abs(cruz) < 0.17 * lu * lv) return medio;
  const k = ((b.x - a.x) * v.y - (b.y - a.y) * v.x) / cruz;
  const j = ((b.x - a.x) * u.y - (b.y - a.y) * u.x) / cruz;
  if (k < 0 || j < 0 || k * lu > entre || j * lv > entre) return medio;
  return { x: r(a.x + u.x * k), y: r(a.y + u.y * k) };
}
/** Las de esos tamaños caen ahí al chocar en el aire. Las copias de un shuriken se deshacen. */
export function dejarCaer(c: Combate, p: Participante, t: TecnicaLanzada, tamanos: number[], sitio: { x: number; y: number }): string[] {
  const armas = t.arrojadas ?? [];
  const copias = Math.max(1, Math.round((t.tamanos?.length ?? 0) / Math.max(1, armas.length)));
  const quedan = [...tamanos];
  const caen = armas.flatMap((nombre, i) => {
    const k = t.caidas?.includes(i) ? -1 : quedan.indexOf(t.tamanos?.[i * copias] ?? 0);
    if (k < 0) return [];
    quedan.splice(k, 1);
    return [{ nombre, i }];
  });
  t.caidas = [...(t.caidas ?? []), ...caen.map((x) => x.i)];
  return caen.map(({ nombre }) => describirClavada(clavar(c, { atacante: p.nombre, tecnica: t }, nombre, { ...sitio, desviada: true })));
}

/** Deja un arma clavada en el escenario, con lo que haría una sola si volviera tirando del hilo. */
function clavar(c: Combate, x: Pick<Pendiente, "atacante" | "tecnica">, nombre: string, sitio: Pick<ArmaClavada, "x" | "y" | "en" | "aLosPies" | "desviada">): ArmaClavada {
  c.ultimaClavada = (c.ultimaClavada ?? 0) + 1;
  const { proyectiles: _p, arrojadas, tiro: _t, parado: _q, golpesDados: _g, golpeados: _h, humo: _u, ...una } = (arrojaVarias(x.tecnica) ? parteDelCono(x.tecnica, 1) : x.tecnica) as TecnicaLanzada;
  const conHilo = partesDeArma(nombre).lleva.some(esHilo);
  const k: ArmaClavada = { id: c.ultimaClavada, desde: c.turno + 1, nombre, de: x.atacante, ...sitio, ...(conHilo && x.tecnica.hiloVisto !== undefined ? { hiloVisto: x.tecnica.hiloVisto } : {}), ...(conHilo && arrojadas ? { golpe: { ...una, hilo: true } } : {}) };
  c.clavadas = [...(c.clavadas ?? []), k];
  return k;
}
const arrojaVarias = (t: TecnicaLanzada) => (t.arrojadas?.length ?? 0) > 1;
/** Sin el hilo que el PJ no ha visto: estas frases también le llegan a él. */
export const describirClavada = (k: ArmaClavada): string => `${k.hiloVisto === false ? sinHilo(k.nombre) : k.nombre} de ${k.de}, ${k.aLosPies ? `a los pies de ${k.en}` : k.pegado ? `pegado a ${k.pegado}` : k.colocado ? "colocado" : k.desviada ? "en el suelo" : `clavado en ${k.en ?? "el suelo"}`}, en (${k.x}, ${k.y})${k.suelto && k.hiloVisto !== false ? `, con el hilo suelto y clavado en (${k.suelto.x}, ${k.suelto.y})` : ""}`;

/** Un punto está en la franja de un área en línea recta. */
function enFranja(a: Participante, t: TecnicaLanzada, p: Punto): boolean {
  if (!t.forma?.linea || !t.centro || !a.pos) return false;
  const { delante, aparte } = respectoALinea(a.pos, t.centro, p);
  const largo = rangoDe(t) || valorDe(t.efectos, RADIO_DE_AREA) || Infinity;
  // Aian Tēru barre también hacia atrás.
  return (delante > 0 || !!t.forma.atras) && aparte <= t.forma.linea / 2 + 0.05 && Math.abs(metrosDelante(a.pos, p, t.centro)) <= largo + 0.05;
}

/**
 * Al moverse: lo que cruza por el camino. Queda apuntado en el ataque, que hay que resolver
 * también contra él. Quien ya estaba en la línea y se aparta, no la cruza.
 */
export function cruzar(c: Combate, p: Participante, ruta: Punto[]): string[] {
  const camino: Punto[] = [];
  for (let i = 1; i < ruta.length; i++) {
    const [a, b] = [ruta[i - 1]!, ruta[i]!];
    const n = Math.max(1, Math.ceil(distanciaEntre(a, b) / 0.25));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) camino.push({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n, z: (a.z ?? 0) + (((b.z ?? 0) - (a.z ?? 0)) * k) / n });
  }
  const frases: string[] = [];
  for (const x of c.pendientes ?? []) {
    const a = buscarParticipante(c, x.atacante);
    const t = x.tecnica;
    if (!a || a === p || x.resueltoContra.length || x.cruzan?.includes(p.nombre)) continue;
    // Solo lo que está en el aire en ese segundo.
    if (porSegundos(c) && (x.segundo ?? 1) !== c.segundo) continue;
    if (t.tiro?.cono) {
      const { desde, cono } = t.tiro;
      const en = (l: LineaDeCono, q: Punto) => enLinea(desde, l.hacia, q, largoDe(t)) && !tapado(c, t, desde, q);
      const cruza = camino.length ? cono.filter((l) => !l.cruzan?.includes(p.nombre) && !en(l, camino[0]!) && camino.some((q) => en(l, q))) : [];
      for (const l of cruza) l.cruzan = [...(l.cruzan ?? []), p.nombre];
      if (cruza.length) frases.push(`Cruza la trayectoria de ${cruza.length} proyectil${cruza.length > 1 ? "es" : ""} de ${t.nombre} (${t.id}) de ${a.nombre}: es un ataque contra ${p.nombre} y tiene que reaccionar.`);
      continue;
    }
    const pasa = (q: Punto) => (t.tiro ? enLinea(t.tiro.desde, t.tiro.hacia, q, largoDe(t), ladoDe(t)) && !tapado(c, t, t.tiro.desde, q) : enFranja(a, t, q));
    if (!camino.length || pasa(camino[0]!) || !camino.some(pasa)) continue;
    x.cruzan = [...(x.cruzan ?? []), p.nombre];
    frases.push(
      t.tiro
        ? `Cruza la trayectoria de ${t.nombre} (${t.id}) de ${a.nombre}: es un ataque contra ${p.nombre} y tiene que reaccionar.`
        : `Atraviesa la zona de ${t.nombre} (${t.id}) de ${a.nombre}: recibe su daño (resolver_ataque contra ${p.nombre}; no puede esquivarlo).`,
    );
  }
  return frases;
}

/**
 * Va a un sitio donde ahora no hay nadie (Ivan, 22-12-2026): lo cubre. No se da por fallado ni
 * hace esperar a los demás ataques; es un ataque contra quien esquive hacia ahí o lo cruce.
 */
export const cubre = (c: Combate, x: Pendiente): boolean => (x.alcanza ? !quedanEnExplosion(c, x).length : false) || !!x.tecnica.tiro && !x.resueltoContra.length && !x.cruzan?.length && !enSuCamino(c, x).length && !porElAgua(c, x).length;

/** Contra quién falta resolverlo todavía, aunque ya se haya resuelto contra otro. */
export function faltanEnCamino(c: Combate, x: Pendiente): string[] {
  const cruzan = (x.cruzan ?? []).filter((n) => !x.resueltoContra.includes(n) && !x.tecnica.parado);
  if (x.alcanza) return quedanEnExplosion(c, x);
  // Raiton: después, quienes están en el agua que ha tocado (electricidad.ts).
  const camino = x.resueltoContra.length || x.tecnica.tiro ? enSuCamino(c, x) : [];
  const agua = x.resueltoContra.length || (x.tecnica.tiro && !camino.length) ? porElAgua(c, x).map((p) => p.nombre) : [];
  return [...new Set([...(x.resueltoContra.length ? camino.map((p) => p.nombre) : []), ...cruzan, ...agua])];
}

const CUBRE = "ahora no hay nadie: cubre ese sitio y es un ataque contra quien esquive hacia ahí o lo cruce";

/** Para el narrador: hacia dónde va y a quién pilla. */
export function describirTrayectoria(c: Combate, x: Pendiente): string {
  const agua = describirAgua(c, x);
  return textoBlanco(x) + porDonde(c, x) + (agua ? ` (${agua.replace(/\.$/, "")})` : "");
}
function porDonde(c: Combate, x: Pendiente): string {
  const tiro = x.tecnica.tiro;
  if (x.tecnica.ola) return describirOlaPendiente(c, x);
  if (x.alcanza) return ` en (${x.tecnica.centro!.x}, ${x.tecnica.centro!.y}): pilla a ${quedanEnExplosion(c, x).join(" y a ") || "nadie más"}`;
  if (!tiro) return x.cruzan?.length ? ` (lo atraviesan ${x.cruzan.join(", ")})` : "";
  if (tiro.cono) {
    const van = enSuCamino(c, x).map((p) => `${lineasQueLlegan(c, x, p).length} hacia ${p.nombre}`);
    return ` en cono hacia (${tiro.hacia.x}, ${tiro.hacia.y}), ${tiro.cono.length} proyectiles: ${van.length ? `por orden, ${van.join(", ")}` : CUBRE}`;
  }
  const camino = enSuCamino(c, x).map((p) => p.nombre);
  return ` hacia (${tiro.hacia.x}, ${tiro.hacia.y}), en línea recta: ${camino.length ? `en su camino, por orden, ${camino.join(", ")}` : CUBRE}`;
}
