/**
 * Combate: los enjambres de los Aburame (Kikaichu, ABUR101B; Ivan, 27-12-2026: como los de los
 * Kamizuru, que ya llevaba el motor).
 *
 * - Tiene tantos como su Tenketsu y manda a la vez [MDESx1] (`recursos.Enjambres.aLaVez`, que solo
 *   llevan los Aburame). Mueren y vuelven como los Kamizuru (enjambresMuertos, atacarEnjambres).
 * - Por muchos que impacten, un solo Bloqueo por técnica.
 * - Quitan visión: 2 de Reducción de Visión por cada uno que llega, hasta el final del turno siguiente o
 *   mientras sigan pegados (`verMenos`; Ivan, 27-12-2026).
 * - No son armas: no se arrojan ni se empuñan (Ivan, 27-12-2026).
 * - Kikaichū No Hōi: los que impactan se quedan sobre el objetivo y le dan Restricción hasta que el Aburame
 *   deja de mantenerla (`adherir`, `soltarEnjambres`); ya pegados, da igual que salga del Rango. Se los quita un
 *   ataque de área que haga daño, que los mata (`matarPegados`, `matarConSuArea`), o 1 acción y su Fuerza
 *   contra el Control de Chakra del Aburame, y vuelven vivos (`sacudirse`; Ivan, 27-12-2026). Con ella activa, los demás ataques con enjambres hacen lo mismo. Los pegados cuentan
 *   entre los que maneja a la vez.
 * - Tate: los que siguen dentro del cuerpo paran cada golpe que entra sin defensa (`pararConTate`): antes van
 *   la Esquiva, el Bloqueo y el choque, y lo que los atraviese ya no lo paran (Ivan, 27-12-2026).
 * - Yūdō Mushi: los pegados repiten sus efectos cada turno (`repetirPegados`), y los que un ataque fuera a matar
 *   lo esquivan o lo bloquean con la Esquiva o el Bloqueo que el Aburame tenga activos (`defenderEnjambres`).
 * - Kikai Hyouji: al poner una trampa deja dentro los enjambres que diga, sin coste (Ivan, 27-12-2026). Cuentan entre los que
 *   maneja a la vez hasta que salta, y entonces atacan a quien la dispara, además de lo que lleve (`saltanEnjambres`). La
 *   disparan ellos cuando alguien entra en su zona, aunque sea de hilo o a distancia (trampas.ts).
 * - Gekido suma por cada enjambre que ataca.
 * - Renunciando al Chakra que regenera ese turno, crea otro si le falta alguno (`crearEnjambre`).
 */
import { matarReina } from "./reina.js";
import { GEKIDO, HOI, HYOUJI, KIKAICHU, RAZAS, RINKAICHU, TATE, VISION_POR_ENJAMBRE, YUDO, type Raza } from "../kikaichu.js";
import type { Combate, EfectoActivo, Participante, TecnicaLanzada } from "./base.js";
import { dañoDe, recuperarRecurso } from "./medidores.js";
import { gastarAlBloquear, motivoSinAccionParaBloquear } from "./acciones.js";
import { alcanceDeEsquiva } from "./defensas.js";
import { movimientosLibres } from "./plan.js";
import { mejorasDeResistencia } from "./comparativas.js";
import { declararSinAccion } from "./aldea.js";
import { aplicarEfecto, estaInconsciente, perderVida, radioDeArea } from "./ataque.js";
import { atributosEnCombate, buscarParticipante, ganaComparativa, nivelIntensidad, normal, valorDe } from "./preparar.js";
import { formulaDe } from "./tecnicas.js";

/** Cuántos puede mandar ahora; null si no es un Aburame. */
export function enjambresListos(p: Participante | null | undefined): number | null {
  const r = p?.recursos?.Enjambres;
  return r?.aLaVez === undefined ? null : p!.cambiaEnjambres ? 0 : Math.max(0, Math.min(r.valor, r.aLaVez) - (r.fuera ?? 0));
}

export function motivoEnjambres(p: Participante, cuantos: number): string | null {
  const listos = enjambresListos(p);
  if (!cuantos || (listos !== null && cuantos <= listos)) return null;
  if (p.cambiaEnjambres) return `${p.nombre} está cambiando los insectos de su cuerpo por los de la vasija: no atacan ni defienden hasta el turno siguiente.`;
  return listos === null ? `${p.nombre} no tiene enjambres de Kikaichū.` : `${p.nombre} puede mandar ${listos} enjambre${listos === 1 ? "" : "s"} a la vez ([MDESx1], de los ${p.recursos!.Enjambres!.valor} que le quedan${p.recursos!.Enjambres!.fuera ? `; ${p.recursos!.Enjambres!.fuera} están ocupados` : ""}).`;
}

/** Al lanzarla: su único Bloqueo, la Restricción del Hōi activo y el Gekido, que suma por cada uno. */
export function prepararEnjambres(p: Participante, t: TecnicaLanzada): string[] {
  if ((t.id !== KIKAICHU && t.id !== HOI) || !t.enjambres) return [];
  const notas: string[] = [];
  if (p.rinkaichu) return notas;
  const raza = p.razaKikaichu && RAZAS[p.razaKikaichu];
  // Una raza de la vasija hace lo suyo en vez del Bloqueo (vasija.ts).
  if (raza) t.efectos = [...t.efectos.filter((e) => normal(e.tipo).trim() !== "de bloqueo"), { valor: raza.valor * t.enjambres, tipo: raza.tipo }];
  else if (!t.efectos.some((e) => normal(e.tipo).trim() === "de bloqueo")) t.efectos = [...t.efectos, { valor: formulaDe(p, "[MCCKx1]"), tipo: "de Bloqueo" }];
  // Su ficha ya lo dice «por Enjambre»: aquí, el total.
  t.efectos = [...t.efectos.filter((e) => !/^de reduccion de vision por enjambre$/.test(normal(e.tipo).trim())), { valor: VISION_POR_ENJAMBRE * t.enjambres, tipo: "de Reducción de Visión (2 turnos)" }];
  const hoi = t.id === HOI ? undefined : p.mantenidas.find((m) => m.id === HOI);
  const restringe = valorDe(hoi?.efectos ?? [], RESTRINGE);
  if (restringe > 0) {
    t.efectos = [...t.efectos, { valor: restringe, tipo: "de Restricción" }];
    notas.push(`Kikaichū No Hōi: +${restringe} de Restricción`);
  }
  const valor = p.especialidades?.includes(GEKIDO) ? formulaDe(p, "[MCCKx1]") * t.enjambres : 0;
  if (valor > 0) {
    t.efectos = [...t.efectos, { valor, tipo: "de Daño" }];
    notas.push(`Kikaichū No Gekido: +${valor} de Daño por ${cuantos(t.enjambres)}`);
  }
  return notas;
}
const VISION = "Reducción de Visión";
/** Cómo se llama en el combate lo que hace cada raza. */
const NOMBRE_DE_RAZA: Record<Raza, string> = { Venenosos: "Infección", Chupadores: "Chakra drenado", Pegajosos: "Reducción de Velocidad" };
const RESTRINGE = /^de restriccion$/;
const cuantos = (n: number) => `${n} enjambre${n === 1 ? "" : "s"}`;
const pegadosEn = (o: Participante): EfectoActivo[] => o.efectos.filter((e) => e.enjambres && e.origen === HOI);

/** Los que lleva encima no le dejan ver, mientras sigan ahí. */
function verMenos(o: Participante): void {
  const n = pegadosEn(o).reduce((s, e) => s + e.enjambres!, 0);
  o.efectos = o.efectos.filter((e) => !(e.nombre === VISION && e.origen === HOI));
  if (n) o.efectos.push({ nombre: VISION, valor: VISION_POR_ENJAMBRE * n, nivel: null, turnos: null, origen: HOI, tecnica: "Kikaichū No Hōi" });
}

/** Los pegados y los que esperan en una trampa cuentan entre los que maneja a la vez. */
export function contarPegados(c: Combate): void {
  c.participantes.forEach(verMenos);
  for (const p of c.participantes) {
    const r = p.recursos?.Enjambres;
    if (r?.aLaVez === undefined) continue;
    const fuera = c.participantes.flatMap(pegadosEn).reduce((s, e) => s + (e.de === p.nombre ? e.enjambres! : 0), 0) + c.participantes.filter((o) => o.efectos.some((e) => e.origen === RINKAICHU && e.de === p.nombre)).length + (c.trampas ?? []).reduce((s, t) => s + (t.dueño === p.nombre ? (t.enjambres ?? 0) : 0), 0) + (p.exploradorDentro ? 1 : 0) + (p.reina?.escolta ? 1 : 0);
    if (fuera) r.fuera = fuera;
    else delete r.fuera;
  }
}

/** Por qué no puede dejar tantos en la trampa que va a poner, o null. */
export const motivoEnTrampa = (p: Participante, n: number): string | null =>
  !n ? null : p.rinkaichu ? `Los Rinkaichū de ${p.nombre} mueren fuera de un cuerpo: no esperan en una trampa.` : p.especialidades?.includes(HYOUJI) ? motivoEnjambres(p, n) : `${p.nombre} no tiene Kikai Hyouji (${HYOUJI}): no puede meter sus enjambres en una trampa.`;

/** Salta la trampa: los que esperaban dentro atacan a quien la ha disparado. */
export function saltanEnjambres(c: Combate, dueño: Participante | null | undefined, n: number | undefined, victima: string, vista: boolean, respuesta?: string): string[] {
  if (!n || !dueño) return [];
  contarPegados(c);
  if (dueño.escapado || estaInconsciente(dueño)) return [];
  const t: TecnicaLanzada = { id: KIKAICHU, nombre: "Kikaichu", naturaleza: "Pasiva", nivel: 0, suelta: true, efectos: [], enjambres: n, ...(vista ? {} : { noLaVen: [victima] }) };
  prepararEnjambres(dueño, t);
  declararSinAccion(c, dueño, t, respuesta).alcanza = [victima];
  return [`Kikai Hyouji: ${cuantos(n)} de ${dueño.nombre} ${n === 1 ? "ataca" : "atacan"} a ${victima} (resolver_ataque, tecnica ${KIKAICHU})${vista ? "" : "; no los vio y no puede defenderse"}.`];
}

/** Tras impactar con el Hōi, o con él activo: se quedan encima. Más enjambres no suman Restricción: vale la mayor. */
export function adherir(c: Combate, atq: Participante, obj: Participante, t: TecnicaLanzada, efectos: EfectoActivo[]): string | null {
  const m = atq.mantenidas.find((x) => x.id === HOI);
  const cegado = efectos.find((e) => e.nombre === VISION);
  if (!t.enjambres || !m || atq === obj) return null;
  const nueva = efectos.find((e) => e.nombre === "Restricción");
  if (!nueva) return null;
  const antes = pegadosEn(obj).find((e) => e.de === atq.nombre);
  const n = t.enjambres;
  const valor = Math.max(nueva.valor, antes?.valor ?? 0);
  obj.efectos = [
    ...obj.efectos.filter((e) => e !== nueva && e !== antes && e !== cegado),
    { ...nueva, valor, nivel: nivelIntensidad(valor), turnos: null, origen: HOI, tecnica: m.nombre, de: atq.nombre, enjambres: n + (antes?.enjambres ?? 0), pegadosEn: c.turno },
  ];
  contarPegados(c);
  return `${n === 1 ? "El enjambre se queda" : `Los ${n} enjambres se quedan`} sobre ${obj.nombre}: Restricción mientras siga${n === 1 ? "" : "n"} ahí.`;
}

/** Al acabar cada segundo y al cerrar el turno: vuelven si el Hōi ya no está activo. */
export function soltarEnjambres(c: Combate): string[] {
  const avisos: string[] = [];
  for (const o of c.participantes) {
    for (const e of pegadosEn(o)) {
      const p = buscarParticipante(c, e.de!);
      if (p && !p.escapado && p.mantenidas.some((x) => x.id === HOI)) continue;
      o.efectos = o.efectos.filter((x) => x !== e);
      avisos.push(`${o.nombre} se libra de la Restricción: ${e.de} ya no mantiene el Hōi y ${e.enjambres === 1 ? "el enjambre vuelve" : `los ${e.enjambres} enjambres vuelven`} con él.`);
    }
  }
  contarPegados(c);
  return avisos;
}

/** Vuelven con él todos los que tenga pegados a alguien. */
export function despegar(c: Combate, p: Participante): string[] {
  const avisos: string[] = [];
  for (const o of c.participantes)
    for (const e of pegadosEn(o)) {
      if (e.de !== p.nombre) continue;
      o.efectos = o.efectos.filter((x) => x !== e);
      avisos.push(`${o.nombre} se libra de la Restricción: ${e.enjambres === 1 ? "el enjambre vuelve" : `los ${e.enjambres} enjambres vuelven`} con ${p.nombre}.`);
    }
  contarPegados(c);
  return avisos;
}

/** Yūdō Mushi: los que siguen pegados repiten sus efectos cada turno, el Bloqueo y el daño del Gekido, desde el siguiente al que se pegaron. */
export function repetirPegados(c: Combate): string[] {
  return c.participantes.flatMap((o) =>
    pegadosEn(o).flatMap((e) => {
      const p = buscarParticipante(c, e.de!);
      if (!p?.especialidades?.includes(YUDO) || (e.pegadosEn ?? 0) >= c.turno) return [];
      const bloqueo = formulaDe(p, "[MCCKx1]");
      const daño = p.especialidades.includes(GEKIDO) ? bloqueo * e.enjambres! : 0;
      const raza = p.razaKikaichu && RAZAS[p.razaKikaichu];
      if (bloqueo <= 0 && !raza) return [];
      const hace = raza ? raza.valor * e.enjambres! : bloqueo;
      const nombre = p.razaKikaichu ? NOMBRE_DE_RAZA[p.razaKikaichu] : "Bloqueo";
      aplicarEfecto(o, { nombre, valor: hace, nivel: null, turnos: p.razaKikaichu === "Pegajosos" ? 2 : null, ...(raza ? { origen: KIKAICHU, tecnica: "Kikaichu" } : {}) });
      if (daño) perderVida(o, daño);
      return [`Yūdō Mushi: ${cuantos(e.enjambres!)} de ${p.nombre} ${e.enjambres === 1 ? "vuelve" : "vuelven"} a atacar a ${o.nombre} sin despegarse: ${hace} de ${nombre}${daño ? ` y ${daño} de daño` : ""}.`];
    }),
  );
}

/**
 * Yūdō Mushi: antes de que un ataque los mate, el Aburame les manda esquivarlo o, si no puede, bloquearlo. Cuesta lo
 * mismo que si se defendiera él (1 de movimiento, su potencial o su Resistencia; bloquear, además, 1 acción) y no
 * lo cubre a él. Null si no puede: mueren.
 */
export function defenderEnjambres(p: Participante, t: TecnicaLanzada): string | null {
  if (p.cambiaEnjambres || p.rinkaichu || !p.especialidades?.includes(YUDO) || p.recursos?.Enjambres?.aLaVez === undefined || movimientosLibres(p) < 1) return null;
  if (p.esquiva) {
    const { nivel, coste } = alcanceDeEsquiva({ ...p, kawarimi: undefined }, t.nivel);
    if (t.nivel <= nivel && p.esquiva.potencial >= coste) {
      p.esquiva.potencial -= coste;
      p.defendidos = (p.defendidos ?? 0) + 1;
      return `Yūdō Mushi: los enjambres de ${p.nombre} esquivan ${t.nombre} (1 de movimiento y ${coste} de potencial; le quedan ${p.esquiva.potencial}). A su dueño no lo cubre.`;
    }
  }
  const daño = dañoDe(t);
  if (!p.bloqueo || p.bloqueo.resistencia < daño || motivoSinAccionParaBloquear(p)) return null;
  p.bloqueo.resistencia -= daño;
  gastarAlBloquear(p);
  p.defendidos = (p.defendidos ?? 0) + 1;
  return `Yūdō Mushi: los enjambres de ${p.nombre} bloquean ${t.nombre} (1 acción y 1 de movimiento; al Bloqueo le quedan ${p.bloqueo.resistencia} de resistencia). A su dueño no lo cubre.`;
}

const esAreaConDaño = (t: TecnicaLanzada): boolean => dañoDe(t) > 0 && (radioDeArea(t) > 0 || !!t.forma?.cono);

function morir(c: Combate, o: Participante, t: TecnicaLanzada): string | null {
  const salvados: string[] = [];
  const suyos = pegadosEn(o).filter((e) => {
    const p = buscarParticipante(c, e.de!);
    const salva = p && defenderEnjambres(p, t);
    if (salva) salvados.push(salva);
    return !salva;
  });
  if (!suyos.length) return salvados.join(" ") || null;
  for (const e of suyos) {
    const r = buscarParticipante(c, e.de!)?.recursos?.Enjambres;
    if (r) r.valor = Math.max(0, r.valor - e.enjambres!);
  }
  o.efectos = o.efectos.filter((e) => !suyos.includes(e));
  contarPegados(c);
  return `${salvados.map((x) => `${x} `).join("")}${t.nombre} mata a los enjambres que llevaba encima ${o.nombre} (${suyos.reduce((s, e) => s + e.enjambres!, 0)}): se libra de la Restricción.`;
}

/** Un ataque de área que hace daño y le da, sea de quien sea. */
export const matarPegados = (c: Combate, obj: Participante, t: TecnicaLanzada, impacta: boolean): string | null => (impacta && esAreaConDaño(t) ? [morir(c, obj, t), matarReina(c, obj)].filter(Boolean).join(" ") || null : null);

/** El área que él mismo lanza a su alrededor: a él no le da, pero a los que lleva encima sí. */
export function matarConSuArea(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  const m = c && t.centroUsuario && esAreaConDaño(t) ? [morir(c, p, t), matarReina(c, p)].filter(Boolean).join(" ") : null;
  return m ? [m] : [];
}

/** Lleva encima enjambres suyos: con qué no se los quita (`contra_enjambres` va contra los del Aburame). */
export const motivoPegados = (obj: Participante): string | null =>
  pegadosEn(obj).length ? `${obj.nombre} lleva los enjambres pegados: solo se los quita un ataque de área que haga daño (resolver_ataque normal contra ${obj.nombre}, o un área suya a su alrededor) o 1 acción con resistir_control y liberandose, su Fuerza contra el Control de Chakra del Aburame.` : null;

export const llevaEnjambresDe = (o: Participante, a: Participante): boolean => pegadosEn(o).some((e) => e.de === a.nombre);

/** Gastada 1 acción: Fuerza contra Control de Chakra (normas 13.8: en empate gana quien resiste). Vuelven vivos. */
export function sacudirse(c: Combate, a: Participante, o: Participante): { atacante: number; defensor: number; gana: "atacante" | "defensor"; resultado: string } {
  const atacante = atributosEnCombate(a).CCK;
  const defensor = atributosEnCombate(o).FUE + mejorasDeResistencia(o, "FUE");
  const gana = ganaComparativa(atacante, defensor);
  if (gana === "defensor") {
    o.efectos = o.efectos.filter((e) => !(pegadosEn(o).includes(e) && e.de === a.nombre));
    contarPegados(c);
  }
  return { atacante, defensor, gana, resultado: gana === "defensor" ? `${o.nombre} se sacude los enjambres, que vuelven con ${a.nombre}, y se libra de la Restricción.` : `${o.nombre} no consigue quitarse los enjambres de encima.` };
}

/**
 * Kikaichū No Tate: los que siguen dentro del cuerpo se posan en la piel. Cada golpe que le llega destruye uno,
 * o dos si pasa de [CCKx1], y le bloquea un Tenketsu por cada uno; paran ese daño y absorben todos los efectos,
 * aunque el daño los atraviese. Null si no lo tiene, está apagado o no le quedan dentro.
 */
export function pararConTate(p: Participante, t: TecnicaLanzada, daño: number, conEfectos: boolean): { daño: number; frase: string } | null {
  const r = p.recursos?.Enjambres;
  if (r?.aLaVez === undefined || !p.especialidades?.includes(TATE) || p.tateApagado || p.cambiaEnjambres || p.rinkaichu || (daño <= 0 && !conEfectos)) return null;
  const dentro = r.valor - (r.fuera ?? 0);
  if (dentro <= 0) return null;
  const limite = formulaDe(p, "[CCKx1]");
  const mueren = Math.min(dentro, daño > limite ? 2 : 1);
  const para = Math.min(daño, limite);
  r.valor -= mueren;
  p.cuerpoActual.tenketsu = Math.max(0, p.cuerpoActual.tenketsu - mueren);
  const sigue = daño - para;
  return { daño: sigue, frase: `Kikaichū No Tate para ${para} de daño de ${t.nombre}${conEfectos ? " y todos sus efectos" : ""}: ${mueren === 1 ? "muere 1 enjambre" : `mueren ${mueren} enjambres`} (le quedan ${r.valor}/${r.max}) y se le bloquea${mueren === 1 ? " 1" : `n ${mueren}`} Tenketsu${sigue ? `; pasan ${sigue}` : ""}` };
}

/** Lo apaga o lo enciende a voluntad: no gasta nada. */
export function ponerTate(p: Participante | undefined, activo: boolean): { motivo: string } | { resumen: string } {
  if (!p || p.recursos?.Enjambres?.aLaVez === undefined || !p.especialidades?.includes(TATE)) return { motivo: `${p?.nombre ?? "Nadie"} no tiene Kikaichū No Tate.` };
  if (activo) delete p.tateApagado;
  else p.tateApagado = true;
  return { resumen: activo ? `Los insectos de ${p.nombre} vuelven a protegerle la piel.` : `${p.nombre} guarda a sus insectos: los golpes le llegan directos.` };
}

/** Para el panel del jugador; null si no lo tiene. */
export function tateDe(p: Participante | undefined): { activo: boolean; enjambres: number } | null {
  const r = p?.recursos?.Enjambres;
  return r?.aLaVez !== undefined && !p!.rinkaichu && p!.especialidades?.includes(TATE) ? { activo: !p!.tateApagado, enjambres: Math.max(0, r.valor - (r.fuera ?? 0)) } : null;
}

/** En vez de regenerar Chakra este turno; los Rinkaichū, a cambio de 1 de Salud. */
export function crearEnjambre(p: Participante): { motivo: string } | { enjambres: string } {
  const r = p.recursos?.Enjambres;
  if (r?.aLaVez === undefined) return { motivo: `${p.nombre} no tiene enjambres de Kikaichū.` };
  if (p.rinkaichu && p.cuerpoActual.salud <= 1) return { motivo: `A ${p.nombre} solo le queda 1 de Salud: crear un enjambre de Rinkaichū la gastaría y caería inconsciente.` };
  if (!recuperarRecurso(p, "Enjambres", 1)) return { motivo: `${p.nombre} ya tiene todos sus enjambres (${r.max}).` };
  if (p.rinkaichu) p.cuerpoActual.salud -= 1;
  return { enjambres: `${r.valor}/${r.max}` };
}
