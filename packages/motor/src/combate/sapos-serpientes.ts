/**
 * Combate: técnicas de sapos y serpientes con una mecánica propia (Ivan, 22-12-2026: «Vale» a las
 * cinco propuestas). Lo que se lee de su línea «Daño:» está en lecturas.ts.
 *
 * - Yatai Kuzushi (INGA103E): si el sapo llega al cuerpo, el objetivo queda «Aplastado» 2 turnos: ni
 *   se mueve ni actúa. Se libra antes si el sapo recibe [MCCKx40] de daño (objetivo «sapo de X»).
 * - Tsuba Haki (INGA201E): cada bola es un golpe y cae donde se diga (`centros`, en ataque.ts).
 * - Sanhebi (INSE101E): contra la embestida, una defensa física aguanta la mitad y una que no lo es
 *   no la para.
 * - Doku Outsu (INSE202E): un turno cargando, sin moldear chakra nuevo, y al empezar el siguiente el
 *   motor dispara. A quien ya sangraba lo paraliza el turno siguiente y, si nadie lo cura, muere al
 *   acabar el tercero.
 * - Sen'Eijashu (INSE303E): cada serpiente es un golpe (unidades.ts); en un choque vale la mitad.
 *   Mientras se mantengan (10 por turno cada una) muerden cada turno, sin acción (Ivan, 22-12-2026).
 *
 * Los «N turnos» cuentan enteros los siguientes al golpe, como en pactos.ts.
 */
import { calcularFormula, type EfectoCalculado } from "../pasivas.js";
import { declararSinAccion } from "./aldea.js";
import { estaInconsciente, type ResultadoAtaque } from "./ataque.js";
import { ID_BLOQUEO, ID_ESQUIVA, ID_POSTURA, conPendiente, type Combate, type EfectoActivo, type Participante, type TecnicaLanzada } from "./base.js";
import { dañoDe } from "./medidores.js";
import { noLlega, posicionEntre } from "./posiciones.js";
import { atributosEnCombate, buscarParticipante, motivoInmovilizado, normal } from "./preparar.js";
import { elementoLanzada } from "./resistencias.js";

export const APLASTADO = "Aplastado";
export const PARALIZADO = "Paralizado por el veneno";
export const PARO = "Paro cardíaco";
/** Turnos hasta morir de Doku Outsu si nadie lo cura. */
const TURNOS_PARO = 3;

const dice = (efectos: EfectoCalculado[], re: RegExp) => efectos.some((e) => e.valor === null && re.test(normal(e.tipo).trim()));

// ---- Yatai Kuzushi: el sapo encima ----

/** Tras el golpe: quién lanzó el sapo y cuánta Vida tiene. */
export function caerSapo(atq: Participante, obj: Participante, r: ResultadoAtaque): string | null {
  const nuevo = r.receptor === obj.nombre ? r.efectos.find((e) => e.nombre === APLASTADO) : undefined;
  const e = nuevo && obj.efectos.find((x) => x === nuevo);
  if (!e) return null;
  e.vida = calcularFormula("MCCKx40", atributosEnCombate(atq)) ?? 0;
  e.lanzador = atq.nombre;
  return `${obj.nombre} queda inmovilizado bajo el sapo ${e.valor} turnos. El sapo se va antes si recibe ${e.vida} de daño (objetivo «sapo de ${atq.nombre}»).`;
}

/** «sapo de Naru»: por quien lo invocó o por quien está debajo. */
export function objetivoSapo(c: Combate, nombre: string): { debajo: Participante; sapo: EfectoActivo } | null {
  const de = /^(?:el\s+)?sapo(?:\s+gigante)?\s+de\s+(.+)$/i.exec(nombre.trim())?.[1]?.trim().toLowerCase();
  if (!de || buscarParticipante(c, nombre)) return null;
  for (const p of c.participantes) {
    const sapo = p.efectos.find((e) => e.nombre === APLASTADO && (e.lanzador?.toLowerCase() === de || p.nombre.toLowerCase() === de));
    if (sapo) return { debajo: p, sapo };
  }
  return null;
}

/** Atacar al sapo: el daño baja su Vida y, a 0, se desinvoca y libera a quien tenía debajo. */
export function atacarSapo(
  c: Combate,
  nombreAtacante: string,
  x: { debajo: Participante; sapo: EfectoActivo },
  opciones: { tecnica?: string; respuesta?: string },
): ResultadoAtaque | { motivo: string } {
  const a = buscarParticipante(c, nombreAtacante);
  if (!a) return { motivo: `«${nombreAtacante}» no está en el combate.` };
  return conPendiente<ResultadoAtaque>(c, a, x.debajo, opciones, () => {
    const t = a.ultima;
    if (!t) return { motivo: `${a.nombre} no ha lanzado ninguna técnica: primero usar_tecnica o tecnica_npc.` };
    const lejos = noLlega(c, a, x.debajo, t, posicionEntre(c, a, x.debajo));
    if (lejos) return { resumen: lejos.replace(x.debajo.nombre, "el sapo"), daño: 0, receptor: null, efectos: [] };
    const clave = `sapo de ${x.sapo.lanzador}`;
    const dados = t.golpesDados?.[clave] ?? 0;
    if (dados >= (t.golpes ?? 1)) return { motivo: `${t.nombre} ya ha golpeado al sapo.` };
    t.golpesDados = { ...t.golpesDados, [clave]: dados + 1 };
    const daño = dañoDe(t);
    x.sapo.vida = Math.max(0, (x.sapo.vida ?? 0) - daño);
    const cae = x.sapo.vida <= 0;
    if (cae) x.debajo.efectos = x.debajo.efectos.filter((e) => e !== x.sapo);
    return {
      resumen: `${t.nombre} golpea al sapo gigante con ${daño} de daño: ${cae ? `se desinvoca y ${x.debajo.nombre} queda libre` : `le quedan ${x.sapo.vida} de Vida`}.`,
      daño: 0,
      receptor: null,
      efectos: [],
    };
  });
}

// ---- Sanhebi: la embestida contra las defensas ----

export const esEmbestida = (t: TecnicaLanzada) => dice(t.efectos, /^doble a defensas fisicas$/);

/** Defensas que no son de materia: barreras de chakra o de luz, muros de rayo o de viento (por su texto). */
const DEFENSA_NO_FISICA = ["ARAS002R", "HYOU001R", "HYUG101E", "MIRO002R", "MIRO202E", "MIRO303E", "SHOK002R", "SPLO003R", "TATS203E"];
const defensaNoFisica = (t: TecnicaLanzada) => DEFENSA_NO_FISICA.includes(t.id) || /^(katon|raiton|fuuton|ranton)\b/.test(elementoLanzada(t));

/** Lo que aguanta de verdad una defensa: `null` es el Bloqueo (el cuerpo, física). */
export function aguanteContra(t: TecnicaLanzada, defensa: TecnicaLanzada | null, aguanta: number): number {
  if (!esEmbestida(t)) return aguanta;
  if (defensa && defensaNoFisica(defensa)) return 0;
  return Math.ceil(aguanta / 2);
}

/** «Valen la mitad en choque de jutsus» (Sen'Eijashu). */
export const enChoque = (t: TecnicaLanzada, daño: number) => (dice(t.efectos, /^mitad en choque$/) ? Math.floor(daño / 2) : daño);

// ---- Sen'Eijashu: muerden cada turno que se mantienen ----

const SEN_EIJASHU = "INSE303E";

/** Va de las primeras en registrarTecnica: los turnos siguientes no llevan los bonos de un uso de este. */
export function prepararSerpientes(p: Participante, t: TecnicaLanzada, mantenida: boolean): string[] {
  if (t.id !== SEN_EIJASHU || !mantenida) return [];
  p.serpientes = { ...t, efectos: t.efectos.map((e) => ({ ...e })) };
  return [`${t.nombre}: mientras las mantenga, las serpientes vuelven a morder cada turno sin gastar acción (lo declara el motor; tú dices a quién van al resolverlas)`];
}

/** Al empezar un turno, ya cobrado el anterior: los mordiscos de quien las mantiene, como ataque pendiente. */
export function serpientesDelTurno(c: Combate, respuesta?: string): string[] {
  const avisos: string[] = [];
  for (const p of c.participantes) {
    const t = p.serpientes;
    if (!t) continue;
    if (p.escapado || estaInconsciente(p) || !p.mantenidas.some((m) => m.id === t.id)) {
      delete p.serpientes;
      continue;
    }
    if (motivoInmovilizado(p)) {
      avisos.push(`${p.nombre} está inmovilizado: este turno sus serpientes (${t.nombre}) no muerden.`);
      continue;
    }
    declararSinAccion(c, p, { ...t, efectos: t.efectos.map((e) => ({ ...e })) }, respuesta);
    avisos.push(`Las ${t.golpes ?? 1} serpientes de ${p.nombre} (${t.nombre}, ${t.id}) vuelven a morder, sin gastar acción: quedan pendientes de resolver, una vez por serpiente (15 m; «fuera_de_alcance» si no llegan a nadie).`);
  }
  return avisos;
}

// ---- Doku Outsu: cargar, disparar, paralizar y matar ----

const PARO_SI_SANGRABA = /^paro cardiaco si sangraba$/;

/** Al lanzarla solo carga: el disparo, con sus mejoras y bonos, sale el turno siguiente. */
export function cargarVeneno(p: Participante, t: TecnicaLanzada): string[] {
  if (!dice(t.efectos, PARO_SI_SANGRABA)) return [];
  p.carga = { ...t, efectos: t.efectos.map((e) => ({ ...e })) };
  t.efectos = [{ valor: null, tipo: "acumula veneno en el paladar: dispara al empezar el turno siguiente" }];
  return [`${t.nombre}: este turno solo acumula el veneno; puede moverse y combatir, pero no hablar ni lanzar jutsus nuevos. El motor lo dispara al empezar el turno siguiente, sin gastar acción`];
}

/** Mientras carga no moldea chakra nuevo: solo Taijutsu, armas y las defensas del cuerpo. */
export function motivoCargando(p: Participante, id = "", naturaleza = ""): string | null {
  if (!p.carga || [ID_ESQUIVA, ID_BLOQUEO, ID_POSTURA].includes(id) || /taijutsu|bukijutsu/.test(normal(naturaleza))) return null;
  return `${p.nombre} está acumulando el veneno de ${p.carga.nombre}: este turno puede moverse y combatir con Taijutsu o armas, pero no moldear chakra para otro jutsu.`;
}

/** Al empezar un turno: el disparo de quien cargó en el anterior, como ataque pendiente. */
export function dispararCargas(c: Combate, respuesta?: string): string[] {
  const avisos: string[] = [];
  for (const p of c.participantes) {
    const t = p.carga;
    if (!t) continue;
    delete p.carga;
    if (p.escapado || estaInconsciente(p) || motivoInmovilizado(p)) {
      avisos.push(`${p.nombre} no puede disparar ${t.nombre}: pierde el veneno que había acumulado.`);
      continue;
    }
    declararSinAccion(c, p, t, respuesta);
    avisos.push(`${p.nombre} dispara el veneno de ${t.nombre} (${t.id}), sin gastar acción ni Chakra: queda pendiente de resolver.`);
  }
  return avisos;
}

/** Lo que deja al cuerpo si ya sangraba antes del golpe. */
export function efectosDeParo(t: TecnicaLanzada, sangraba: boolean): EfectoActivo[] {
  if (!sangraba || !dice(t.efectos, PARO_SI_SANGRABA)) return [];
  const base = { nivel: null, origen: t.id, tecnica: t.nombre };
  return [
    { nombre: PARALIZADO, valor: 1, turnos: 2, ...base },
    { nombre: PARO, valor: TURNOS_PARO, turnos: null, reciente: true, ...base },
  ];
}

/** Al cerrar el turno: la cuenta atrás. El turno del golpe no cuenta. */
export function paroAlFinal(p: Participante): string[] {
  const e = p.efectos.find((x) => x.nombre === PARO);
  if (!e) return [];
  if (e.reciente) delete e.reciente;
  else e.valor -= 1;
  if (e.valor > 0) return [`El veneno de ${e.tecnica} va hacia el corazón de ${p.nombre}: si nadie lo cura con una técnica sanadora, muere en ${e.valor} turno${e.valor > 1 ? "s" : ""}.`];
  p.efectos = p.efectos.filter((x) => x !== e);
  p.vida = 0;
  return [`${p.nombre} muere por paro cardíaco: nadie le ha curado el veneno de ${e.tecnica}${p.esPJ ? " (muerte_del_pj)" : ""}.`];
}

/** Cualquier técnica sanadora corta el veneno y la parálisis. */
export function curarParo(p: Participante): boolean {
  const antes = p.efectos.length;
  p.efectos = p.efectos.filter((e) => e.nombre !== PARO && e.nombre !== PARALIZADO);
  return p.efectos.length < antes;
}
