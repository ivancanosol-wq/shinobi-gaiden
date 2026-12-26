/**
 * Estado Gigante (normas 14; Ivan, 23-12-2026): el motor lo pone al lanzar las técnicas cuyo texto
 * lo da y lo quita al dejar de mantenerlas. Sus números están en `cambiarTamano`.
 *
 * - Al moverse, los árboles y las rocas que se interponen no lo frenan: los derriba (Ivan). Los
 *   muros y las casas siguen ahí. Volando, pasa por encima y no derriba nada.
 * - Chō Harite (Akimichi): gasta toda su Gordura (5 como poco) y crece 1 metro por punto. Pierde 1
 *   al final de cada turno y 1 más si ese turno le han superado el Escudo; sin puntos, se acaba. En
 *   vez del Nikudan Sensha da el golpe del Chō Harite, una vez por turno.
 * - Tate Eboshi (Hōzuki): invierte 10 de Hidratación, en contacto con el agua; mientras dura no la
 *   gasta ni la recupera, y si sale del agua se deshace. Solo técnicas de su clan, Suiton, Taijutsu o Bukijutsu.
 * - Raijinga (Jiki): 15 m de alto, Velocidad = Control de Chakra − 30, y solo técnicas Jiki.
 * - Kyōyū Kankaku (Yamanaka, con un Nara y un Akimichi): los ataques del Akimichi son de Gigante hasta
 *   que el Yamanaka o el Nara caigan o queden inmovilizados.
 */
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { estaInconsciente } from "./ataque.js";
import { atributosEnCombate, buscarParticipante, cambiarTamano, motivoNoActua, normal } from "./preparar.js";
import { esferaEn } from "./agua.js";
import { AGUA_GRANDE, tamanoDelAgua } from "./fuentes.js";
import { enAgua, type ElementoMapa } from "./posiciones.js";
import { dejarCaer } from "./huecos.js";
import { apoyoDe, conCupulas, derribable, tocaRuta, type Punto } from "./ruta.js";
import { desactivarMantenida } from "./tecnicas.js";
import { enVuelo } from "./vuelo.js";
import { golpeDeExtremidadGigante } from "./gordura.js";

const HARITE = "AKIM201E";
const EBOSHI = "HOZU201E";
const RAIJINGA = "JIKI203E";
const KYOYU = "YAMA303E";
const NIKUDAN = "AKIM002R";
/** Sōtōrō y Santōrō (Inuzuka), además de las tres de arriba. */
const DAN_GIGANTE = [HARITE, EBOSHI, RAIJINGA, "INUZ103E"];
const GORDURA_MINIMA = 5;
const HIDRATACION = 10;
export const PROPIEDAD_GIGANTE = "Ataques de Gigante";

/** Metros a partir de los que una criatura es Gigante: un jefe de invocación de ese tamaño lo es siempre. */
export const METROS_DE_GIGANTE = 3;

const forma = (p: Participante, id: string) => p.gigante?.por === id;

/** Por qué no puede lanzar esa técnica: le falta lo que pide para ser Gigante, o su forma no la admite. */
export function motivoGigante(c: Combate, p: Participante, t: { id: string; nombre: string; naturaleza: string }, aliados?: Participante[]): string | null {
  if (DAN_GIGANTE.includes(t.id) && p.tamano) return `${p.nombre} ya es ${p.tamano === "gigante" ? "Gigante" : "Diminuto"}.`;
  if (t.id === HARITE && p.recursos?.Gordura && p.recursos.Gordura.valor < GORDURA_MINIMA) return `${t.nombre} necesita al menos ${GORDURA_MINIMA} de Gordura y ${p.nombre} tiene ${p.recursos.Gordura.valor}.`;
  if (t.id === EBOSHI) {
    if (p.recursos?.Hidratación && p.recursos.Hidratación.valor < HIDRATACION) return `${t.nombre} necesita ${HIDRATACION} de Hidratación y ${p.nombre} tiene ${p.recursos.Hidratación.valor}.`;
    if (c.mapa && p.pos && !enAgua(c, p.pos)) return `${t.nombre} necesita estar en contacto con el agua y ${p.nombre} no lo está.`;
    if (c.mapa && p.pos && !esferaEn(c, p.pos) && tamanoDelAgua(c, p.pos) < AGUA_GRANDE - 0.05) return `${t.nombre} necesita un agua de ${AGUA_GRANDE} m de radio y la de ${p.nombre} es más pequeña.`;
  }
  if (t.id === KYOYU && aliados && aliados.length > 1 && !akimichiDe(aliados)) return `${t.nombre} con un Nara y un Akimichi: ninguno de los que nombras en «aliados» es Akimichi.`;
  if (t.id.startsWith("DEFE")) return null; // esquivar y bloquear no son técnicas de ningún clan
  if (forma(p, RAIJINGA) && !t.id.startsWith("JIKI")) return `Dentro de Raijinga, ${p.nombre} solo puede usar técnicas del clan Jiki.`;
  if (forma(p, EBOSHI) && !t.id.startsWith("HOZU") && !/suiton|taijutsu|bukijutsu/.test(normal(`${t.naturaleza} ${t.nombre}`))) return `Con Tate Eboshi, ${p.nombre} solo puede usar técnicas de su clan, Suiton, Taijutsu o Bukijutsu.`;
  return null;
}

/** El golpe con la palma del Chō Harite: el Nikudan Sensha de un Akimichi en esa forma. */
export const esPalma = (p: Participante, t: { id: string }): boolean => t.id === NIKUDAN && forma(p, HARITE);

const akimichiDe = (aliados: Participante[]) => aliados.find((q) => q.recursos?.Gordura);

/** Al lanzarla: pasa a Gigante, paga lo que pide y crece. */
export function hacerseGigante(p: Participante, t: TecnicaLanzada, mantenida: boolean, aliados?: Participante[]): string[] {
  if (esPalma(p, t)) {
    // «En su lugar tiene el Chō Harite»: un golpe con la palma, con los mismos efectos.
    t.nombre = "Chō Harite";
    t.naturaleza = "Taijutsu";
    delete t.forma;
    t.efectos = t.efectos
      .filter((e) => !/^de (rango|radio|gordura)/.test(normal(e.tipo)))
      .map((e) => (/^de resistencia\/dano$/.test(normal(e.tipo).trim()) ? { ...e, tipo: "de Daño" } : e));
    return ["Chō Harite: golpe con la palma, una vez por turno; choca contra Ninjutsu y Taijutsu"];
  }
  if (t.id === KYOYU && aliados && aliados.length > 1) {
    const q = akimichiDe(aliados);
    if (!q) return [];
    q.efectos = q.efectos.filter((e) => e.nombre !== PROPIEDAD_GIGANTE);
    q.efectos.push({ nombre: PROPIEDAD_GIGANTE, valor: 0, nivel: null, turnos: null, origen: t.id, tecnica: t.nombre, ...(mantenida ? { de: p.nombre } : {}), sostienen: [p.nombre, ...aliados.filter((x) => x !== q && x !== p).map((x) => x.nombre)] });
    return [`Los ataques de ${q.nombre} son de Gigante mientras no interrumpan a los otros dos`];
  }
  if (!DAN_GIGANTE.includes(t.id) || !mantenida || p.tamano) return [];
  let puntos: number | undefined;
  let alto: number | undefined;
  const notas: string[] = [];
  const { Gordura, Hidratación } = p.recursos ?? {};
  if (t.id === HARITE && Gordura) {
    puntos = Gordura.valor;
    alto = (p.altura ?? 1.7) + puntos;
    Gordura.valor = 0;
    notas.push(`gasta sus ${puntos} de Gordura y crece ${puntos} m`);
  }
  if (t.id === EBOSHI && Hidratación) {
    Hidratación.valor = Math.max(0, Hidratación.valor - HIDRATACION);
    notas.push(`invierte ${HIDRATACION} de Hidratación`);
  }
  if (t.id === RAIJINGA) alto = 15;
  cambiarTamano(p, "gigante");
  p.gigante = { por: t.id, ...(puntos ? { puntos } : {}), ...(alto !== undefined ? { antes: p.altura ?? null } : {}) };
  if (alto !== undefined) p.altura = alto;
  return [`${p.nombre} es Gigante mientras la mantenga (Escudo ${p.escudo})${notas.length ? `: ${notas.join(", ")}` : ""}`];
}

/** Al dejar de mantenerla vuelve a su tamaño. */
export function dejarDeSerGigante(p: Participante, id: string): void {
  if (forma(p, id)) cambiarTamano(p, null);
}

/** Al cerrar el turno, antes de rellenar el Escudo: lo que se gasta y lo que se deshace. */
export function giganteAlFinal(c: Combate, p: Participante): string[] {
  atacaComoGigante(c, p); // se quita si ya no lo sostienen
  const g = p.gigante;
  const avisos: string[] = [];
  if (g?.por === HARITE && g.puntos !== undefined) {
    const pierde = p.escudo === 0 ? 2 : 1;
    g.puntos = Math.max(0, g.puntos - pierde);
    p.altura = Math.max(g.antes ?? 1.7, (p.altura ?? 1.7) - pierde);
    if (!g.puntos) {
      desactivarMantenida(p, HARITE);
      avisos.push(`${p.nombre} se queda sin Gordura y deja de ser Gigante.`);
    } else avisos.push(`${p.nombre} pierde ${pierde} de la Gordura de su transformación (le quedan ${g.puntos}).`);
  }
  if (g?.por === EBOSHI && c.mapa && p.pos && !enAgua(c, p.pos)) {
    desactivarMantenida(p, EBOSHI);
    avisos.push(`${p.nombre} pierde el contacto con el agua: Tate Eboshi se deshace.`);
  }
  return avisos;
}

/**
 * Lo es, golpea con una extremidad gigante (gordura.ts), o los que sostienen los «Ataques de
 * Gigante» del Akimichi siguen en pie y sin inmovilizar.
 */
export function atacaComoGigante(c: Combate, p: Participante, t?: TecnicaLanzada): boolean {
  if (p.tamano === "gigante" || (t && golpeDeExtremidadGigante(p, t))) return true;
  const e = p.efectos.find((x) => x.nombre === PROPIEDAD_GIGANTE);
  if (!e) return false;
  const siguen = (e.sostienen ?? []).every((n, i) => {
    const q = buscarParticipante(c, n);
    // El primero es el Yamanaka: si la mantiene, dura lo que la mantenga.
    return !!q && (i > 0 || !e.de || q.mantenidas.some((m) => m.id === KYOYU)) && !q.escapado && !estaInconsciente(q) && !motivoNoActua(q);
  });
  if (!siguen) p.efectos = p.efectos.filter((x) => x !== e);
  return siguen;
}

/** Con su forma no gasta ni recupera ese medidor. */
export const medidorQuieto = (p: Participante, medidor: string): boolean => (medidor === "Hidratación" && forma(p, EBOSHI)) || (medidor === "Gordura" && forma(p, HARITE));

/** Velocidad propia de la forma: Raijinga, Control de Chakra − 30. */
export const velocidadDeGigante = (p: Participante): number | null => (forma(p, RAIJINGA) ? Math.max(1, atributosEnCombate(p).CCK - 30) : null);

/** Va a pie y es Gigante: los árboles y las rocas no le hacen trepar ni rodear. */
export const arrasa = (p: Participante): boolean => p.tamano === "gigante" && !enVuelo(p);

/** El terreno que cuenta para moverse. */
export function terrenoDe(c: Combate, p: Participante): ElementoMapa[] {
  // Volando pasa por encima de agujeros, grietas y cráteres (huecos.ts).
  const suelo = enVuelo(p) ? (c.mapa?.elementos ?? []).filter((e) => !e.hondo) : (c.mapa?.elementos ?? []);
  const todo = conCupulas(suelo, p.pos, (e) => e.jutsu?.de === p.nombre);
  return arrasa(p) ? todo.filter((e) => !derribable(e)) : todo;
}

/** Derriba los árboles y rocas por los que ha pasado; quien estuviera encima cae. */
export function derribarAlPasar(c: Combate, p: Participante, ruta: Punto[]): string | null {
  if (!c.mapa || !arrasa(p)) return null;
  const antes = c.mapa.elementos;
  const caen = antes.filter((e) => derribable(e) && tocaRuta(e, ruta));
  if (!caen.length) return null;
  return `A su paso ${derribar(c, caen, p)}`;
}

/** Quita del mapa árboles y rocas; quien estuviera encima cae. */
export function derribar(c: Combate, caen: ElementoMapa[], menos?: Participante): string {
  if (!c.mapa) return "";
  const antes = c.mapa.elementos;
  const encima = c.participantes.filter((q) => q !== menos && q.pos?.z && q.pos.z > 0 && caen.some((e) => apoyoDe([e], q.pos!)));
  if (c.mapa.delLugar !== undefined) {
    const delLugar = antes.slice(0, c.mapa.delLugar);
    c.mapa.derribados = [...(c.mapa.derribados ?? []), ...caen.filter((e) => delLugar.includes(e)).map((e) => e.nombre)];
    c.mapa.delLugar = delLugar.filter((e) => !caen.includes(e)).length;
  }
  c.mapa.elementos = antes.filter((e) => !caen.includes(e));
  dejarCaer(c, encima);
  return `destruye ${caen.map((e) => e.nombre).join(", ")}.${encima.length ? ` ${encima.map((q) => q.nombre).join(" y ")}, que estaba encima, cae.` : ""}`;
}
