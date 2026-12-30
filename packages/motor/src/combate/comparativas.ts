/** Combate: comparativas (parte de combate.ts, dividido por mecánica el 19-12-2026). */
import { crearEnjambre } from "./kikaichu.js";
import { ocultarse } from "./oculto.js";
import { BAJO_CONTROL, CONTROL_FISICO, caerEnLaIlusion, conDados, type Dados } from "./ilusiones.js";
import { FUTATSU } from "./liberarse.js";
import { AGARRE } from "./maniobras.js";
import { alRecuperarChakra } from "./remedios.js";
import { clonesDe, motivoClonNoRegenera, SOLIDOS } from "./clones.js";
import { olvidarClones } from "./despiste.js";
import { motivoReflejoNPC, reflejarNPC } from "./clanes-npc.js";
import type { ModoArma } from "../armas.js";
import { TECNICAS_QUE_CORTAN, VARIANTE_QUE_CORTA } from "../cortes.js";
import { calcularChakra, calcularVida, modificador, type Atributos, type Cuerpo } from "../atributos.js";
import { BONO_CRITICO_SIGILO, esCritico, tirarDado, type Aleatorio } from "../dados.js";
import { calcularFormula, efectosDe, type Atr, type EfectoCalculado } from "../pasivas.js";
import { reglaEspecialidad, type CondicionEsp, type ReglaEspecialidad } from "../especialidades.js";
import type { DatosInvocacion, InvocacionCalculada, FichaJefe } from "../invocaciones.js";
import { enfrentarAtaque, estaInconsciente, quitarEfecto, type ResultadoAtaque } from "./ataque.js";
import { type Combate, type Participante, type Pendiente, type TecnicaLanzada } from "./base.js";
import { noLoSorprende } from "./aturdido.js";
import { recuperarFuente } from "./manos.js";
import { dañoDe, recuperarRecurso } from "./medidores.js";
import { motivoConcentrado, motivoSinConcentracion } from "./concentrado.js";
import { NOMBRE_ATR, abrazoDe, atributosEnCombate, buscarParticipante, delBandoPJ, ganaComparativa, inmovilizacion, moverAumento, normal, valorDe } from "./preparar.js";
import { presaDe } from "./agarres.js";
import { presaDeGatos } from "./cascabeles.js";
import { esElemental, modoArmaDe } from "./resistencias.js";
import { pagarChakra } from "./senjutsu.js";
import { formulaDe } from "./tecnicas.js";
// ---------------------------------------------------------------------------
// Comparativas (normas 13.8) y Sigilo (13.6)
// ---------------------------------------------------------------------------

export type TipoResistencia = "control_fisico" | "control_mental" | "ilusion";
export const ATRIBUTO_RESISTE: Record<TipoResistencia, keyof Atributos> = { control_fisico: "FUE", control_mental: "DES", ilusion: "CCK" };

/**
 * Normas 13.8: resistencia por defecto contra la Inteligencia de quien lanza:
 * control físico con Fuerza, control mental con Destreza, ilusión con Control de
 * Chakra. Al liberarse, +10 acumulativo por turno atrapado.
 */
/**
 * Comparativa que trae la técnica: «[FUEx1] de Comparativa en Control Físico»
 * (Agarre), «[DESx1] para Comparativa de Control Físico» (Hakke) y «[DESx1] de
 * Destreza para Comparativa» (Kyōdai Enketsu, Kotaro). 0 si no trae.
 */
export const comparativaPropia = (t: TecnicaLanzada | null, tipo: TipoResistencia): number =>
  valorDe(t?.efectos ?? [], /^de (destreza|inteligencia) para comparativa$/) +
  (tipo === "control_fisico" ? valorDe(t?.efectos ?? [], /^(de comparativa en|para comparativa de) control fisico\.?$/) + (t?.id === AGARRE ? valorDe(t.efectos, /^de fuerza$/) : 0) : 0);

/** Al soltarse: la técnica que lo retiene, aunque quien lo tiene haya usado otra después (golpearlo mientras lo agarra). */
function queRetiene(a: Participante, o: Participante, tipo: TipoResistencia): TecnicaLanzada | null {
  const nombre = tipo === "control_fisico" ? CONTROL_FISICO : tipo === "control_mental" ? BAJO_CONTROL : "";
  const e = o.efectos.find((x) => x.nombre === nombre && x.lanzador === a.nombre);
  if (!e || a.ultima?.id === e.origen) return a.ultima;
  const m = a.mantenidas.find((x) => x.id === e.origen);
  return m ? { id: m.id, nombre: m.nombre, naturaleza: "", nivel: m.nivel ?? 0, efectos: m.efectos ?? [] } : a.ultima;
}

/**
 * Ugoki (RESI102E): «[MFUEx2] de Umbral - [MFUEx2] de Velocidad Perdida». Mientras lo mantiene,
 * si un control físico le gana por no más que su Umbral (Inteligencia del enemigo menos
 * su Fuerza, con lo que sume cada uno), el control no es total: se mueve con torpeza
 * (pierde esa Velocidad mientras dure) y no puede defenderse, atacar ni usar técnicas o
 * respuestas, salvo Taijutsu cuerpo a cuerpo (decisión mía: la Velocidad baja solo así).
 */
export const UMBRAL = /^de umbral$/;
/** Meikaku (RESI302E) y Futatsu también dicen «Umbral», pero para percibir y contra un control mental: no aflojan uno físico. */
export function umbralUgoki(p: Participante): { umbral: number; velocidad: number } {
  const m = p.mantenidas.find((x) => x.id !== "RESI302E" && x.id !== FUTATSU && valorDe(x.efectos ?? [], UMBRAL) > 0);
  return m ? { umbral: valorDe(m.efectos!, UMBRAL), velocidad: valorDe(m.efectos!, /^de velocidad( perdida)?$/) } : { umbral: 0, velocidad: 0 };
}
/** Se mueve con torpeza bajo el control (Ugoki): resta su Velocidad hasta liberarse o dejar de mantenerlo. */
export function ponerTorpeza(p: Participante, de?: string): void {
  const { velocidad } = umbralUgoki(p);
  if (p.efectos.some((e) => e.nombre === "Ugoki")) return;
  const aumento = { velocidad: -velocidad };
  moverAumento(p, aumento, 1);
  p.efectos.push({ nombre: "Ugoki", valor: velocidad, nivel: null, turnos: null, tecnica: "Ugoki", aumento, ...(de ? { lanzador: de } : {}) });
}
export function quitarTorpeza(p: Participante): void {
  const e = p.efectos.find((x) => x.nombre === "Ugoki");
  if (!e) return;
  quitarEfecto(p, e);
  p.efectos = p.efectos.filter((x) => x !== e);
}

/** Al liberarse: «Ventaja al Liberarse» (Kidō) y lo que sube por turno atrapado (Tekkō, Tōsō, Gōryū). */
export function alLiberarse(p: Participante, k: keyof Atributos): number {
  const porTurno = new RegExp("^de " + normal(NOMBRE_ATR[k]) + " por turno$");
  return p.mantenidas.reduce((s, m) => s + valorDe(m.efectos ?? [], /^de ventaja al liberarse$/) + p.atrapado * valorDe(m.efectos ?? [], porTurno), 0);
}

/** Resistencia Física, Mental o Ilusoria (RESI001R-003R): sus mejoras suman a esta comparativa y se gastan. */
export function mejorasDeResistencia(p: Participante, k: keyof Atributos): number {
  const t = p.ultima;
  if (!t || RESISTE_CON[t.id] !== k) return 0;
  p.ultima = null;
  return valorDe(t.efectos, new RegExp("^de " + normal(NOMBRE_ATR[k]) + "$"));
}
export const RESISTE_CON: Record<string, keyof Atributos> = { RESI001R: "FUE", RESI002R: "DES", RESI003R: "CCK" };

export function resistir(
  atacante: Participante,
  defensor: Participante,
  tipo: TipoResistencia,
  liberandose = false,
  /** Si la técnica indica otra comparativa (Maki: Fuerza contra Control de Chakra), sus atributos. */
  con: { atacante?: keyof Atributos; defensor?: keyof Atributos } = {},
) {
  // Normas 14: al liberarse de una Inmovilización [X], X se suma a quien lo retiene.
  // Clan Nara (decisión de Ivan, 13-12-2026): sus controles van contra el Control de Chakra.
  // Abrazo de Hebi Hime: Fuerza del atrapado contra el Control de Chakra de ella (+10 por turno).
  const ab = liberandose ? abrazoDe(defensor) : undefined;
  if (ab && ab.tecnica === atacante.nombre) con = { atacante: "CCK", defensor: "FUE", ...con };
  // Agarres de los clanes de NPC (agarres.ts): Fuerza contra lo que dice la técnica.
  const presa = liberandose ? presaDe(defensor) : undefined;
  if (presa?.compara) con = { atacante: presa.compara, defensor: "FUE" };
  const lanzada = liberandose ? queRetiene(atacante, defensor, tipo) : atacante.ultima;
  const porDefecto: keyof Atributos = lanzada?.id.startsWith("NARA") ? "CCK" : "INT";
  // Patrón 18 (Ivan, 16-12-2026): si la técnica dice con qué se compara, vale eso con sus mejoras.
  const suya = presa || ab?.tecnica === atacante.nombre ? 0 : comparativaPropia(lanzada, tipo);
  // Ninpō: Shuryō: la Fuerza del atrapado contra la de los gatos, que ya lleva lo que sube por turno.
  const gatos = liberandose ? presaDeGatos(defensor) : undefined;
  if (gatos) {
    const fuerza = atributosEnCombate(defensor).FUE + alLiberarse(defensor, "FUE") + mejorasDeResistencia(defensor, "FUE");
    return { atacante: gatos.valor, defensor: fuerza, gana: ganaComparativa(gatos.valor, fuerza) };
  }
  // Shinjūzanshu: fuerza bruta contra lo que aguanta la tierra.
  if (presa?.bruta) {
    const fuerza = atributosEnCombate(defensor).FUE + alLiberarse(defensor, "FUE") + mejorasDeResistencia(defensor, "FUE");
    return { atacante: presa.vida ?? 0, defensor: fuerza, gana: ganaComparativa(presa.vida ?? 0, fuerza), con: { atacante: "CCK" as const, defensor: "FUE" as const } };
  }
  const valorAtq = (suya || atributosEnCombate(atacante)[con.atacante ?? porDefecto]) + (presa ? 0 : valorDe(lanzada?.efectos ?? [], /^de comparativa$/)) + (liberandose ? inmovilizacion(defensor) : 0);
  const k = con.defensor ?? ATRIBUTO_RESISTE[tipo];
  const valorDef = atributosEnCombate(defensor)[k] + (liberandose ? 10 * defensor.atrapado + alLiberarse(defensor, k) : 0) + mejorasDeResistencia(defensor, k);
  const gana = ganaComparativa(valorAtq, valorDef);
  const u = umbralUgoki(defensor);
  const torpe = tipo === "control_fisico" && gana === "atacante" && u.umbral > 0 && valorAtq - valorDef <= u.umbral;
  if (torpe) ponerTorpeza(defensor, atacante.nombre);
  else if (gana === "atacante") quitarTorpeza(defensor);
  return {
    atacante: valorAtq,
    defensor: valorDef,
    gana,
    ...(suya ? { conSuTecnica: lanzada!.nombre, ...(valorDe(lanzada!.efectos, /^de inteligencia para comparativa$/) ? { conInteligencia: true as const } : {}) } : {}),
    ...(presa?.compara ? { con: { atacante: presa.compara, defensor: "FUE" as const } } : {}),
    ...(torpe
      ? { ugoki: `Ugoki: el control no es total (diferencia ${valorAtq - valorDef}, umbral ${u.umbral}). ${defensor.nombre} se mueve con torpeza (−${u.velocidad} de Velocidad) y no puede defenderse, atacar ni usar técnicas o respuestas, salvo Taijutsu cuerpo a cuerpo.` }
      : {}),
  };
}

/**
 * Normas 13.6 (decisión del usuario, 12-12-2026: Sigilo contra Sigilo): el que se
 * oculta tira 1d20 + su Sigilo (menos las reducciones del rival) y el que busca
 * 1d20 + su Sigilo. Si el que busca iguala o supera, detecta. Un crítico
 * (20) suma +5 al resultado de quien lo saca y nada más: ya no detecta siempre, así que si los dos lo
 * sacan quedan como estaban (Ivan, 22-12-2026).
 */
/**
 * Un rival hace algo con Hide y el bando del PJ no lo ve (Ivan, 22-12-2026: «solamente no narra lo
 * que supera la tirada de Sigilo con acción de Hide»). Si es moverse, no sale en el mapa; si es una
 * técnica, no sale en el panel. Devuelve si hay que callarlo.
 */
export function pasaInadvertido(c: Combate, oculto: string, buscador: string, moverse: boolean): boolean {
  const o = buscarParticipante(c, oculto);
  const b = buscarParticipante(c, buscador);
  if (!o || !b) return false;
  if (moverse || !o.ultima) ocultarse(c, o, b);
  if (delBandoPJ(c, o) || !delBandoPJ(c, b)) return false;
  const t = o.ultima;
  if (moverse || !t) o.inadvertido = { ...o.inadvertido, posicion: true };
  else {
    o.inadvertido = { ...o.inadvertido, tecnicas: [...(o.inadvertido?.tecnicas ?? []), t.id] };
    const p = (c.pendientes ?? []).find((x) => x.tecnica === t || (x.atacante === o.nombre && x.tecnica.id === t.id && !x.resueltoContra.length));
    if (p) p.oculto = true;
    // Ha sacado clones sin que se vea: tampoco se los ve a ellos este turno, ni se han delatado (despiste.ts).
    const nuevos = SOLIDOS[t.id] ? clonesDe(c, o, t.id) : [];
    for (const x of nuevos) x.inadvertido = { posicion: true };
    if (nuevos.length) olvidarClones(c, o, nuevos.map((x) => x.nombre));
  }
  return true;
}

/**
 * Reflejos (Ivan, 18-12-2026: «que refleje solo el tipo de ataque que pueda»).
 * Go-Banme (IWATAI) lanzado como reacción, sin variante: desde nivel 3 refleja un
 * Taijutsu de nivel igual o menor que el suyo; desde nivel 4, también armas arrojadas
 * (y técnicas Arrojadizas) con el doble de daño. El golpe no le toca y le llega entero
 * al atacante, con sus efectos.
 */
/**
 * Shidan Kagami (SPTO303E): «si le va a acertar un ninjutsu de hasta [CCKx1] de daño, lo refleja en la
 * dirección que desee, salvo hacia el lanzador original». Solo ninjutsu (Ivan, 18-12-2026: «que refleje
 * el tipo de ataque que puede reflejar»): no le toca, y puede mandarlo contra otro.
 */
const REFLEJA_NINJUTSU = /^de ninjutsu reflejado$/;
export const esNinjutsu = (t: Pick<TecnicaLanzada, "naturaleza" | "elemento" | "id" | "arma" | "proyectil">) =>
  !modoArmaDe(t) && (esElemental(t) || /^(ninjutsu|yin|yang)$/.test(normal(t.naturaleza).trim()));
function motivoShidan(obj: Participante, t: TecnicaLanzada, max: number): string | null {
  if (!esNinjutsu(t)) return `${obj.ultima!.nombre} solo refleja ninjutsu; ${t.nombre} no lo es (si es una especialidad de ninjutsu, el motor no lo sabe: resuélvelo con otra defensa).`;
  if (dañoDe(t) > max) return `${t.nombre} hace ${dañoDe(t)} de Daño: el Shidan Kagami de ${obj.nombre} solo refleja ninjutsu de hasta ${max}.`;
  return null;
}
export function motivoReflejo(obj: Participante, t: TecnicaLanzada): string | null {
  const g = obj.ultima;
  const shidan = g ? valorDe(g.efectos, REFLEJA_NINJUTSU) : 0;
  if (shidan > 0) return motivoShidan(obj, t, shidan);
  // Shishi Gekko y Houshoku Bakemono (clanes-npc.ts).
  const npc = motivoReflejoNPC(obj, t);
  if (npc !== undefined) return npc;
  if (!g || g.id !== "IWATAI" || g.nivel < 3 || /\(/.test(g.nombre)) return `${obj.nombre} no tiene el Go-Banme de nivel 3 o más lanzado como reacción (sin variante): no puede reflejar.`;
  if (modoArmaDe(t) === "arrojadiza") return g.nivel >= 4 ? null : `El Go-Banme de nivel ${g.nivel} no refleja armas arrojadas (desde nivel 4).`;
  if (!/taijutsu/.test(normal(t.naturaleza)) || modoArmaDe(t)) return `El Go-Banme solo refleja Taijutsu${g.nivel >= 4 ? " y armas arrojadas" : ""}; ${t.nombre} no lo es.`;
  if (t.nivel > g.nivel) return `${t.nombre} es de nivel ${t.nivel} y el Go-Banme de ${obj.nombre}, de nivel ${g.nivel}: solo refleja Taijutsu de nivel igual o menor.`;
  return null;
}
export function reflejar(c: Combate, atq: Participante | undefined, obj: Participante | undefined, t: TecnicaLanzada | undefined, dados: number): ResultadoAtaque | { motivo: string } {
  if (!atq || !obj || !t) return { motivo: "Falta el atacante, el objetivo o la técnica." };
  const mal = motivoReflejo(obj, t);
  if (mal) return { motivo: mal };
  if (valorDe(obj.ultima?.efectos ?? [], REFLEJA_NINJUTSU) > 0) {
    // Shidan Kagami: el ninjutsu no le toca y queda en sus manos para mandarlo contra otro.
    if (t.golpes) t.golpesDados = { ...t.golpesDados, [obj.nombre]: dados + 1 };
    const { golpes: _g, golpesDados: _d, golpeados: _h, tiro: _t, parado: _p, proyectiles: _n, ...desviado } = t;
    obj.ultima = { ...desviado, efectos: t.efectos.map((e) => ({ ...e })) };
    return {
      receptor: null,
      daño: 0,
      efectos: [],
      vidaReceptor: `${obj.vida} / ${obj.vidaMax}`,
      resumen: `${obj.nombre} refleja ${t.nombre} con el Shidan Kagami: no le toca. Puede desviarlo hasta 90º contra otro que no sea ${atq.nombre}: resolver_ataque con atacante ${obj.nombre}; si no, se pierde.`,
    } as ResultadoAtaque;
  }
  if (motivoReflejoNPC(obj, t) === null) {
    const r = reflejarNPC(atq, obj, t) ?? enfrentarAtaque(c, atq.nombre, obj.nombre, "ninguna");
    if (!("motivo" in r) && t.golpes) t.golpesDados = { ...t.golpesDados, [obj.nombre]: dados + 1 };
    return "motivo" in r || r.receptor === null ? r : { ...r, resumen: `${obj.nombre} no gana en Fuerza y Shishi Gekko no lo desvía: ${r.resumen}` };
  }
  const doble = modoArmaDe(t) === "arrojadiza";
  atq.ultima = doble ? { ...t, efectos: t.efectos.map((e) => (e.valor !== null && /^de dano$/.test(normal(e.tipo)) ? { ...e, valor: e.valor * 2 } : e)) } : t;
  const r = enfrentarAtaque(c, atq.nombre, atq.nombre, "ninguna");
  atq.ultima = t;
  if ("motivo" in r) return r;
  if (t.golpes) t.golpesDados = { ...t.golpesDados, [obj.nombre]: dados + 1 };
  return { ...r, resumen: `${obj.nombre} refleja ${t.nombre} con el Go-Banme${doble ? " (el doble de daño)" : ""}: ${r.resumen}` };
}

/**
 * Gyakuten No Kagami (UCHI103E): si el Uchiha con el Sharingan activo se libra de un
 * Genjutsu, puede devolverlo a quien lo lanzó, hasta [MINTx1] de nivel, pagando su
 * coste completo. El lanzador resiste entonces su propia ilusión.
 */
export function reflejarGenjutsu(c: Combate, atacante: Participante, uchiha: Participante, rng?: Aleatorio): { motivo: string } | { pagado: number; resistencia: ReturnType<typeof resistir> & { dados: Dados }; cae: string | null } {
  const t = atacante.ultima;
  if (!t) return { motivo: `${atacante.nombre} no ha lanzado ninguna técnica.` };
  if (!(uchiha.especialidades ?? []).includes("UCHI103E")) return { motivo: `${uchiha.nombre} no tiene Gyakuten No Kagami (UCHI103E).` };
  if (!uchiha.mantenidas.some((m) => m.id === "UCHI101B" || m.id === "UCHI102B")) return { motivo: `${uchiha.nombre} necesita el Sharingan activo para reflejar el Genjutsu.` };
  const max = formulaDe(uchiha, "MINTx1");
  if (t.nivel > max) return { motivo: `${t.nombre} es de nivel ${t.nivel}: ${uchiha.nombre} refleja ilusiones hasta nivel ${max}.` };
  const coste = t.coste ?? 0;
  pagarChakra(uchiha, coste);
  const propia = uchiha.ultima;
  const devuelta = { ...t, efectos: [...t.efectos], sufrida: [] };
  uchiha.ultima = devuelta;
  const resistencia = conDados(resistir(uchiha, atacante, "ilusion"), rng);
  uchiha.ultima = propia;
  const cae = resistencia.gana === "atacante" ? caerEnLaIlusion(c, uchiha, atacante, devuelta, resistencia.atacante - resistencia.defensor) : null;
  return { pagado: coste, resistencia, cae };
}

/** `ataque`: la tirada es por lo último que ha lanzado, no por moverse sin que lo vean. */
export function marcarSorpresa(c: Combate, oculto: string, buscador: string, margen: number, ataque = true): void {
  const o = buscarParticipante(c, oculto);
  const b = buscarParticipante(c, buscador);
  const x = ataque ? c.pendientes?.find((y) => y.tecnica === o?.ultima && !y.resueltoContra.includes(b?.nombre ?? "")) : undefined;
  if (o && b && margen > 0) b.sorpresa = { de: o.nombre, valor: margen, ...(x?.id !== undefined ? { ataque: x.id } : {}) };
}

/** No ha visto venir ese ataque: no puede chocar con él, desviarlo, bloquearlo ni esquivarlo (Ivan, 25-12-2026: «Si lo detecta lo desvía; si no, no puede», «Sin esquiva»). Solo lo esquiva quien tiene Mugen Hanshoku (defensas.ts). */
export const noLoVeVenir = (o: Participante, x: Pick<Pendiente, "id" | "atacante" | "tecnica">): boolean =>
  !!x.tecnica.noLaVen?.includes(o.nombre) ||
  o.sorpresa?.de === x.atacante && (o.sorpresa.ataque === undefined || o.sorpresa.ataque === x.id) && !noLoSorprende(o, x.tecnica);
export const motivoNoLoVeVenir = (o: Participante, x: Pick<Pendiente, "atacante" | "tecnica">): string =>
  `${o.nombre} no ha visto venir ${x.tecnica.nombre} de ${x.atacante} (Sigilo, normas 13.6): no puede esquivarlo, bloquearlo, chocar con él ni desviarlo.`;

/**
 * Byakugan (HYUG101B, HYUG102B; Ivan, 18-12-2026: «ve más lejos y detecta»): cada punto de visión
 * puede gastarse, una vez por turno, en una tirada de búsqueda adicional. Si la búsqueda falla, el motor
 * gasta los puntos que le queden ese turno, uno por tirada, hasta detectar.
 */
export function puntosDeVision(p: Participante, turno: number): number {
  const m = p.mantenidas.find((x) => x.id === "HYUG101B" || x.id === "HYUG102B");
  if (!m) return 0;
  const total = m.id === "HYUG102B" ? 1 : Math.max(1, valorDe(m.efectos ?? [], /^de puntos de vision$/));
  const usadas = p.busquedasExtra?.turno === turno ? p.busquedasExtra.usadas : 0;
  return Math.max(0, total - usadas);
}
/** Tirada de Sigilo: dado + Sigilo, y +5 si el dado es un crítico. */
export const totalSigilo = (dado: number, sigilo: number): number => dado + sigilo + (esCritico(dado) ? BONO_CRITICO_SIGILO : 0);
export function busquedaExtra(p: Participante, turno: number, oculto: number, sigiloBusca: number, rng?: Aleatorio): { dados: number[]; detectada: boolean } {
  const dados: number[] = [];
  let libres = puntosDeVision(p, turno);
  let detectada = false;
  while (libres > 0 && !detectada) {
    const d = tirarDado(20, rng);
    dados.push(d);
    libres -= 1;
    p.busquedasExtra = { turno, usadas: (p.busquedasExtra?.turno === turno ? p.busquedasExtra.usadas : 0) + 1 };
    detectada = totalSigilo(d, sigiloBusca) >= oculto;
  }
  return { dados, detectada };
}

export function tiradaSigilo(sigilo: number, reduccion = 0, rng?: Aleatorio, sigiloBusca = 0) {
  const dadoOculto = tirarDado(20, rng);
  const dadoBusca = tirarDado(20, rng);
  const efectivo = sigilo - Math.max(0, reduccion);
  const criticoOculto = esCritico(dadoOculto);
  const criticoBusca = esCritico(dadoBusca);
  const oculto = totalSigilo(dadoOculto, efectivo);
  const busca = totalSigilo(dadoBusca, sigiloBusca);
  const detectada = busca >= oculto;
  return { dadoOculto, dadoBusca, sigilo: efectivo, sigiloBusca, oculto, busca, detectada, criticoOculto, criticoBusca };
}

// ---------------------------------------------------------------------------
// Regenerar Chakra por Tenketsu (normas 14)
// ---------------------------------------------------------------------------

/**
 * «Chakra Regenerado» de una lista de efectos: lo que suma a la regeneración
 * por Tenketsu y, aparte, lo que se recupera solo al final de cada turno
 * («… Regenerados por Turno»).
 */
export function chakraRegenerado(efectos: EfectoCalculado[]): { alRegenerar: number; porTurno: number } {
  let alRegenerar = 0;
  let porTurno = 0;
  for (const e of efectos) {
    if (e.valor === null) continue;
    const t = normal(e.tipo).replace(/^de\s+/, "");
    if (!/^(salud y )?chakra regenerad/.test(t)) continue;
    if (/por turno/.test(t)) porTurno += e.valor;
    else alRegenerar += e.valor;
  }
  return { alRegenerar, porTurno };
}

export interface ResultadoRegenerar {
  /** 4 × Tenketsu actual (con el Bloqueo de tenketsu ya restado). */
  base: number;
  /** Lo que suman las técnicas: mantenidas, pasivas o el extra que se pasa. */
  tecnicas: number;
  /** Lo que de verdad recupera, sin pasar del máximo. */
  ganado: number;
  chakra: string;
  /** Los que le quedan, si ha creado un enjambre en vez de regenerar Chakra (kikaichu.ts). */
  enjambres?: string;
  /** Si ha recuperado una fuente de agua en vez de Chakra (Mimesis). */
  fuentes?: string;
}

/**
 * Normas 14: regenera 4 × Tenketsu de Chakra, una vez por turno. En su turno gasta
 * 1 acción y ese segundo no se defiende (regenerarEnSuSegundo, en segundos.ts). Cuenta el Tenketsu actual, así
 * que el efecto Bloqueo la reduce. Suman las técnicas mantenidas con «Chakra
 * Regenerado» y el extra (pasivas, técnicas que el motor no lleva); «doble»,
 * cuando una técnica dice que ese turno regenera el doble (comer lleno lo pone solo: shokuji.ts).
 */
export function regenerarChakra(p: Participante, opciones: { extra?: number; doble?: boolean; fuente?: boolean; enjambre?: boolean } = {}): ResultadoRegenerar {
  if (estaInconsciente(p)) throw new RangeError(`${p.nombre} está inconsciente y no puede regenerar Chakra (normas 13.2).`);
  const sin = motivoClonNoRegenera(p) ?? motivoSinConcentracion(p) ?? motivoConcentrado(p);
  if (sin) throw new RangeError(sin);
  if (p.regenerado) throw new RangeError(`${p.nombre} ya ha regenerado Chakra este turno (normas 14: una vez por turno).`);
  // Mimesis: renuncia al Chakra de este turno y recupera una fuente de agua (manos.ts).
  if (opciones.fuente) {
    const r = recuperarFuente(p);
    if ("motivo" in r) throw new RangeError(r.motivo);
    p.regenerado = true;
    return { base: 0, tecnicas: 0, ganado: 0, chakra: `${p.chakra} / ${p.chakraMax}`, fuentes: r.fuentes };
  }
  if (opciones.enjambre) {
    const r = crearEnjambre(p);
    if ("motivo" in r) throw new RangeError(r.motivo);
    // Los Rinkaichū cuestan Salud, y el Chakra lo regenera igual (rinkaichu.ts).
    if (p.rinkaichu) return { ...regenerarChakra(p, { ...opciones, enjambre: false }), enjambres: r.enjambres };
    p.regenerado = true;
    return { base: 0, tecnicas: 0, ganado: 0, chakra: `${p.chakra} / ${p.chakraMax}`, enjambres: r.enjambres };
  }
  const base = 4 * p.cuerpoActual.tenketsu * (opciones.doble || p.comioLleno ? 2 : 1);
  const deMantenidas = p.mantenidas.reduce((s, m) => s + chakraRegenerado(m.efectos ?? []).alRegenerar, 0);
  const tecnicas = deMantenidas + Math.max(0, Math.floor(opciones.extra ?? 0));
  const ganado = Math.max(0, Math.min(base + tecnicas, p.chakraMax - p.chakra));
  p.chakra += ganado;
  p.regenerado = true;
  // Mizu Junkan (HOZU101B): hidratarse comparte ciclo con la regeneración de Chakra: +[MCCKx1] de Hidratación.
  if (p.recursos?.Hidratación) recuperarRecurso(p, "Hidratación", calcularFormula("MCCKx1", atributosEnCombate(p)) ?? 0);
  alRecuperarChakra(p);
  return { base, tecnicas, ganado, chakra: `${p.chakra} / ${p.chakraMax}` };
}
