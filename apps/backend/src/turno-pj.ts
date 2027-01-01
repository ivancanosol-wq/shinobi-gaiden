/**
 * El turno del jugador lo juega el motor (Ivan, 29-12-2026: «buscaría una manera para que puedas elegir
 * en el motor todo»): antes de que conteste el narrador, el servidor lanza lo que el jugador eligió en
 * las ventanas y resuelve los ataques contra el PJ con la defensa que puso. Usa las mismas herramientas
 * que el narrador, así que el motor lo comprueba igual; lo que no sale queda dicho para el narrador.
 */
import { KIT_DE_TRAMPAS, CONCENTRARSE, OCULTARSE, ID_BLOQUEO, ID_CHOQUE, ID_ESQUIVA, ID_KAWARIMI, UCHI_MAWASHI, buscarParticipante, declaraDespues, delBandoPJ, estaInconsciente, type Combate, type LanzaPlan, type Participante } from '@shinobi/motor';
import { ErrorHerramienta, type LlamadaHerramienta } from './claude.js';
import { combateDe, guardarCombate } from './herramientas/combate.js';
import { herramientasSesion, type ContextoHerramientas } from './herramientas/sesion.js';

export interface TurnoDelPJ {
  /** Lo que ha hecho, en frases para el narrador. */
  hecho: string[];
  /** Lo que no ha salido, con el motivo del motor. */
  fallos: string[];
  /** Las llamadas, para guardarlas con la respuesta como las del narrador. */
  llamadas: LlamadaHerramienta[];
}

/** Lo que no es una técnica (herramientas, concentrarse, órdenes al Ninken…) lo sigue haciendo el narrador. */
const esTecnica = (t: LanzaPlan): boolean => !t.id.includes(':') && t.id !== CONCENTRARSE && t.id !== OCULTARSE;

const RENSOKU = 'TAIJ103E';
const ICHI_NI = 'TAIJ202E';
const ZUTSU = 'TAIJ201E';
/** Las especialidades que se declaran en el mismo golpe; Rensoku Dageki e Ichi-Ni van en los de después. */
const conElGolpe = (t: LanzaPlan): string[] => (t.con ?? []).map((x) => x.id).filter((id) => id !== RENSOKU && id !== ICHI_NI).concat(t.ventaja ? `Chakura Tō:${t.ventaja}` : [], t.efecto ? `Ryūha:${t.efecto}` : [], t.mecanismo ? KIT_DE_TRAMPAS : []);

/** Un golpe más de la cadena, con las mismas mejoras y en la misma acción. */
export const golpeDeCadena = (t: LanzaPlan): Record<string, unknown> => ({ ...entradaDe({ ...t, con: undefined }, false), con: [RENSOKU] });
/** Zutsū Uchi solo vale fuera del entablado: si siguen en él, va el Golpe Fuerte sin ella y sin pagarla. */
export const sinZutsuEntablado = (t: LanzaPlan, p: Participante): LanzaPlan => (p.entablado && t.con?.some((x) => x.id === ZUTSU) ? { ...t, con: t.con.filter((x) => x.id !== ZUTSU) } : t);
/** Los golpes de más que ha pedido. */
export const golpesDeMas = (t: LanzaPlan): number => t.con?.find((x) => x.id === RENSOKU)?.veces ?? 0;
/** El Golpe Fuerte de Ichi-Ni, si lo ha pedido. */
export function golpeDeIchiNi(t: LanzaPlan): Record<string, unknown> | null {
  const x = t.con?.find((y) => y.id === ICHI_NI);
  return x ? { ...entradaDe({ id: 'TAIJ002R', nombre: 'Golpe Fuerte', apunta: false, ...(x.mejoras ? { mejoras: x.mejoras } : {}) }, false), con: [ICHI_NI] } : null;
}
/** Uke Nagashi: la defensa que activa antes del golpe, si no la tiene ya. */
export function defensaDeUke(t: LanzaPlan, p: Participante): { que: string; entrada: Record<string, unknown> } | null {
  const x = t.con?.find((y) => y.defensa);
  return !x || p[x.defensa!] ? null : { que: x.defensa === 'bloqueo' ? 'el Bloqueo' : 'la Esquiva', entrada: activarDefensa(x.defensa!, x.mejoras) };
}
export const activarDefensa = (defensa: 'esquiva' | 'bloqueo', mejoras: { indice: number }[] = []): Record<string, unknown> => ({
  id: defensa === 'bloqueo' ? ID_BLOQUEO : ID_ESQUIVA,
  modo: 'activar',
  mejoras: mejoras.map((m) => m.indice),
  extra: 0,
  motivo: `${defensa === 'bloqueo' ? 'Bloqueo' : 'Esquiva'} que eligió el jugador en las ventanas`,
  reaccion: true,
});
/** Lo que va con la defensa: Kawarimi, en vez de la Esquiva; Uchi Mawashi, detrás del Bloqueo. */
export const conLaDefensa = (id: string): Record<string, unknown> => ({ id, modo: 'activar', mejoras: [], extra: 0, motivo: 'Va con la defensa que eligió el jugador', reaccion: true });

export const entradaDe = (t: LanzaPlan, reaccion: boolean): Record<string, unknown> => ({
  id: t.id,
  ...(t.clon ? { npc: t.clon } : { modo: 'activar', extra: 0, motivo: 'Lo que eligió el jugador en las ventanas' }),
  mejoras: (t.mejoras ?? []).filter((x) => !x.de).map((x) => x.indice),
  ...(t.mejoras?.some((x) => x.de) ? { prestadas: t.mejoras.filter((x) => x.de).map((x) => x.indice) } : {}),
  ...(t.variante ? { variante: t.variante } : {}),
  ...(t.objetos?.length ? { objetos: t.objetos } : {}),
  ...(t.cantidad ? { cantidad: t.cantidad } : {}),
  ...(conElGolpe(t).length ? { con: conElGolpe(t) } : {}),
  ...(reaccion ? { reaccion: true } : {}),
});

/** Un resultado en una línea: lo que dice el motor, sin el detalle que el narrador no necesita. */
export function resumen(r: unknown): string {
  if (typeof r === 'string') return r;
  const o = (r ?? {}) as Record<string, unknown>;
  const partes = ['resumen', 'tecnica', 'nivel', 'coste', 'efectos', 'va_contra', 'notas', 'avisos']
    .filter((k) => o[k] !== undefined && o[k] !== null && !(Array.isArray(o[k]) && !(o[k] as unknown[]).length))
    .map((k) => `${k}: ${typeof o[k] === 'object' ? JSON.stringify(o[k]) : String(o[k])}`);
  return partes.join('; ') || JSON.stringify(o).slice(0, 300);
}

/**
 * Juega lo que el jugador dejó en `Combate.planPJ`. Se llama una vez por mensaje, antes del narrador.
 * Devuelve null si no hay plan o ya se jugó.
 */
export async function jugarTurnoDelPJ(ctx: ContextoHerramientas): Promise<TurnoDelPJ | null> {
  const c = combateDe(ctx);
  const plan = c?.planPJ;
  // Sin las ventanas del turno (combates de antes, sin mapa) lo sigue haciendo el narrador.
  const pj = c?.participantes.find((p) => p.esPJ);
  if (!c || !plan || !pj || plan.jugado) return null;
  const herramientas = herramientasSesion(ctx);
  const turno: TurnoDelPJ = { hecho: [], fallos: [], llamadas: [] };
  const usar = async (nombre: string, entrada: Record<string, unknown>, que: string, probar = false): Promise<boolean> => {
    const h = herramientas.find((x) => x.definicion.name === nombre)!;
    try {
      const resultado = await h.ejecutar(entrada);
      turno.llamadas.push({ nombre, entrada, resultado, error: false });
      turno.hecho.push(`${que}: ${resumen(resultado)}`);
      return true;
    } catch (e) {
      if (!(e instanceof ErrorHerramienta)) throw e;
      // Probando si ya toca resolver algo, un «todavía no» no es un fallo: lo hará el narrador.
      if (probar) return false;
      turno.llamadas.push({ nombre, entrada, resultado: e.message, error: true });
      turno.fallos.push(`${que}: ${e.message}`);
      return false;
    }
  };
  const lanzar = (t: LanzaPlan, reaccion: boolean) =>
    usar(t.clon ? 'tecnica_npc' : 'usar_tecnica', entradaDe(t, reaccion), `${t.clon ?? pj.nombre} lanza ${t.nombre} (${t.id}${t.variante ? `, ${t.variante}` : ''})${reaccion ? ' como reacción' : ''}`);

  // 1. Las reacciones con técnica; Choque, delante del ninjutsu con el que choca (choque.ts).
  const acciones = (plan.acciones ?? []).filter(esTecnica);
  const conTecnica = plan.reacciones.flatMap((r) => (r.defensa === 'tecnica' && r.lanza && esTecnica(r.lanza) ? [r.lanza] : []));
  const choque = conTecnica.some((t) => t.choca) ? acciones.find((t) => t.id === ID_CHOQUE && !t.clon) : undefined;
  if (choque) await lanzar(choque, true);
  for (const t of conTecnica) await lanzar(t, true);
  // 2. Lo que lanza, en el orden en que lo eligió; con Kage Shuriken, otra vez en su sombra.
  for (const pedida of acciones) {
    if (pedida === choque) continue;
    const suyo = combateDe(ctx)!.participantes.find((p) => p.esPJ)!;
    const t = sinZutsuEntablado(pedida, suyo);
    const uke = defensaDeUke(t, suyo);
    if (uke) await usar('usar_tecnica', uke.entrada, `${pj.nombre} activa ${uke.que} para Uke Nagashi`);
    const salio = await lanzar(t, false);
    if (salio && t.sombra) await usar('usar_tecnica', { ...entradaDe({ ...t, id: 'BUKI202E', variante: undefined, mejoras: [] }, false) }, `${pj.nombre} lo repite en su sombra (Kage Shuriken)`);
  }
  // 3. Los ataques contra el PJ, con la defensa que eligió: el motor rechaza lo que aún no toca, y ahí para.
  // Si alguien declara después que él, antes lo declara el narrador: resolver ya le quitaría sus segundos.
  const despues = c.participantes.some((p) => !p.esPJ && !estaInconsciente(p) && declaraDespues(c, p, pj));
  if (!despues) await defenderse(ctx, pj.nombre, plan.reacciones, usar);
  const ahora = combateDe(ctx);
  if (ahora?.planPJ) {
    ahora.planPJ.jugado = { hecho: turno.hecho, fallos: turno.fallos };
    await guardarCombate(ctx, ahora);
  }
  return turno;
}

async function defenderse(
  ctx: ContextoHerramientas,
  nombrePJ: string,
  reacciones: NonNullable<Combate['planPJ']>['reacciones'],
  usar: (nombre: string, entrada: Record<string, unknown>, que: string, probar?: boolean) => Promise<boolean>,
): Promise<void> {
  for (let vuelta = 0; vuelta < 12; vuelta++) {
    const c = combateDe(ctx);
    const yo = c?.participantes.find((p) => p.esPJ);
    if (!c || !yo) return;
    const x = (c.pendientes ?? [])
      .filter((y) => !y.resueltoContra.includes(nombrePJ) && !y.forcejeo)
      .find((y) => reacciones.some((r) => r.ataque === y.id));
    if (!x) return;
    const r = reacciones.find((y) => y.ataque === x.id)!;
    const igual = r.con === undefined ? r : (reacciones.find((y) => y.ataque === r.con) ?? r);
    const defensa = igual.defensa;
    // Con una técnica suya (chocar, un muro, Kawarimi…) lo resuelve el narrador: depende de cómo salió.
    if (defensa === 'tecnica') return;
    const atacante = buscarParticipante(c, x.atacante);
    if (!atacante || delBandoPJ(c, atacante)) return;
    const que = `${x.tecnica.nombre} de ${x.atacante} contra ${nombrePJ}`;
    const kawarimi = igual.especialidad === ID_KAWARIMI;
    if (kawarimi && !yo.kawarimi && !(await usar('usar_tecnica', conLaDefensa(ID_KAWARIMI), `${nombrePJ} hace el Kawarimi No Jutsu`))) return;
    if (defensa === 'esquiva' && !kawarimi && !yo.esquiva && !(await usar('usar_tecnica', activarDefensa('esquiva', igual.mejoras), `${nombrePJ} activa la Esquiva`))) return;
    if (defensa === 'bloqueo' && !yo.bloqueo && !(await usar('usar_tecnica', activarDefensa('bloqueo', igual.mejoras), `${nombrePJ} activa el Bloqueo`))) return;
    // Si no le sale, bloquea igual.
    if (igual.especialidad === UCHI_MAWASHI && !yo.desvia) await usar('usar_tecnica', conLaDefensa(UCHI_MAWASHI), `${nombrePJ} usa Uchi Mawashi`);
    const ok = await usar('resolver_ataque', { atacante: x.atacante, objetivo: nombrePJ, defensa: defensa === 'bloqueo' && r.bandana ? 'bloqueo_bandana' : defensa, tecnica: x.tecnica.id }, `${que}, ${defensa === 'ninguna' ? 'sin defenderse' : defensa}`, true);
    if (!ok) return;
  }
}

/** Para el narrador, en <combate>: lo que ya está hecho y no se repite. */
export function textoTurnoDelPJ(t: { hecho: string[]; fallos: string[] }): string {
  const partes = [
    'El motor ya ha jugado lo que el jugador eligió en las ventanas, con las mismas herramientas que tú: no lo vuelvas a lanzar ni a resolver, y narra lo que dicen los resultados.',
    ...(t.hecho.length ? ['Hecho:', ...t.hecho.map((x) => `- ${x}`)] : []),
    ...(t.fallos.length ? ['No ha salido (el motor lo ha rechazado; narra que no le da tiempo o no puede, sin inventar otra cosa):', ...t.fallos.map((x) => `- ${x}`)] : []),
  ];
  return partes.join('\n');
}
