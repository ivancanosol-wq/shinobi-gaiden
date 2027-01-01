import {
  PASIVA_RAKAN,
  motivoKaigan,
  cansar,
  motivoInmune,
  trasAlterar,
  motivoUnaVez,
  resistenciasDeFicha,
  atributosEnCombate,
  buscarParticipante,
  cambiarTamano,
  chakraRegenerado,
  empezarCombate,
  entablarTaijutsu,
  romperEntablado,
  romperEncierro,
  curaPorCanal,
  estadoCombate,
  efectosDe,
  anotarDeclaracion,
  cerrarTurno,
  conPendiente,
  motivoBlanco,
  clonesDe,
  maximoDeNinken,
  sacarNinken,
  crearClones,
  type TecnicaLanzada,
  ajustarEscena,
  describirEscenario,
  mover,
  noLlega,
  posicionEntre,
  prepararEscenario,
  sigiloPorPosicion,
  aCiegas,
  descubrir,
  motivoBuscar,
  delatadoPorAstros,
  alLiberarse,
  seguirPlan,
  escenarioDe,
  aldeaDelLugar,
  NIVEL_KINOBORI,
  motivoTormenta,
  nieblaDelLugar,
  listaDeEscenarios,
  controlaJugador,
  faltaPorResolver,
  motivoEsquivaHacia,
  pendienteDe,
  ponerAlas,
  ID_BLOQUEO,
  ID_ESQUIVA,
  ID_KAWARIMI,
  UCHI_MAWASHI,
  cansarseAlLiberarse,
  segundaMente,
  numeroDeNivel,
  regenerarEnSuSegundo,
  concentrarse,
  concentrarClones,
  romperSiNoPuede,
  salirDeConcentracion,
  resistir,
  caerEnIlusion,
  limpiarBaba,
  salirDeIlusion,
  resolverAtaque,
  tiradaSigilo,
  totalSigilo,
  aplicarHeridasNPC,
  intentarHuir,
  liberar,
  motivoLiberarse,
  aguantarAgarre,
  dañoAlAgarrar,
  gastarSigiloDelGolpeFuerte,
  motivoAguantado,
  reduccionDeteccion,
  motivoNoLoVe,
  tapadoPorCeniza,
  quienLoSigue,
  ID_MARCAR,
  idDeOlfatear,
  marcar,
  marcasDelCombate,
  recordarOlores,
  olfatear,
  rastrosDelCombate,
  recuperarRastro,
  sigiloAnte,
  visionAnte,
  loNotaDentro,
  ventajaAlDescubrir,
  desactivarTecnica,
  esPosturaAnimal,
  POSTURA_HUMANA,
  cambiarRespiracion,
  gastarAccion,
  llevaEnjambresDe,
  presaDe,
  ponerTate,
  CONTROL_FISICO,
  sacudirse,
  gastarHide,
  tirarEmboscada,
  tirarIniciativa,
  recogerSombras,
  unirSombra,
  accionSenjutsu,
  type AccionSenjutsu,
  type ModoSennin,
  caerBajoControl,
  cierraGraves,
  comparaInteligencia,
  esOrdenDeEscudo,
  motivoControl,
  motivoCuraSaibou,
  ordenarASer,
  juntarTodos,
  conoceMonosEnFicha,
  sinComparar,
  soltarDe,
  trasDesactivar,
  aplicarCuracion,
  curacionDe,
  curarSecuelas,
  tieneCuracion,
  type EfectoCalculado,
  INVOCAR,
  amputacionesDe,
  aplicarAmputaciones,
  aplicarSecuelas,
  motivoSellos,
  heridasDeRivales,
  secuelasDelCombate,
  type HeridasNPC,
  textoSecuelas,
  type Secuelas,
  type Combate,
  type DatosLuchador,
  type Defensa,
  type Participante,
  type TipoResistencia,
  BAJO_CONTROL,
  caerEnLaIlusion,
  conDados,
  esIlusion,
  seResiste,
  fueraDelArea,
  ganaComparativa,
  gastarKai,
  intentarSalir,
  marcaDe,
  menosPorInstinto,
  mentalPendiente,
  motivoCampo,
  motivoSinIlusion,
  ponerControl,
  buscarFamilia,
  bonoDeMejora,
  calcularInvocacion,
  caparazonDeInvocacion,
  desinvocar,
  golpeDeInvocacion,
  abrazoDeInvocacion,
  invocar,
  leerFamilias,
  retirarInvocaciones,
  sumarBonos,
  tamanoQueDesbloquea,
  TAMANOS_INVOCACION,
  type FamiliaInvocacion,
  bonosDeFicha,
  aplicarPasivasPermanentes,
  contraataquesDeFicha,
  prepararRecursos,
  prepararEscena,
  delBandoPJ,
  marcarSorpresa,
  pasaInadvertido,
  busquedaExtra,
  reflejarGenjutsu,
  cambiarEscena,
  type Escena,
  type MomentoEscena,
  atacarEnjambres,
  moverTrampa,
  LIMITE_KEISHO,
  maximoDeUnidades,
  activarTrampa,
  colocarTrampa,
  atar,
  chasquido,
  detonarClavada,
  esperarHasta,
  idDeClavada,
  quienGasta,
  segundoDelPlan,
  esBombaDeHumo,
  esGranada,
  esSello,
  partesDeArma,
  ID_CHOQUE,
  cortarFila,
  avanzar,
  loHecho,
  ponerDondeLePilla,
  ponerEnSuSitio,
  soltarVacio,
  porSegundos,
  declaraDespues,
  declararMovimiento,
  loMuevenOtros,
  esperaAlJugador,
  ordenAlDeclarar,
  fotoDeFila,
  refuerzaCon,
  recogerClavada,
  recuperarUnidad,
  armasAlGanar,
  BANDANA,
  MANTA,
  ponerManta,
  sigiloDeManta,
  loQueProtege,
  soltarHilo,
  seAta,
  sigiloDelHumo,
  tirarDelHilo,
  buscarObjeto,
  quitarTetsubishi,
  trampaDescubierta,
  gastarUnidades,
  unidadesDe,
  type TamanoInvocacion,
  buscarArma,
  clanDe,
  enInventario,
  motivoArmas,
  objetoDeRemedio,
  usarArmas,
  usarRemedio,
  type ArmaDeUso,
} from '@shinobi/motor';

import { esInuzukaNPC, ninkenDeFicha } from '../ninken.js';
import { ErrorHerramienta, type Herramienta } from '../claude.js';
import { calcularEstado, leerAtributos, leerCuerpo } from '../estado.js';
import { especialidadesDeNPC, especialidadesDelPJ, primerElementoDeNPC, primerElementoDelPJ, tieneElementoNPC, tieneElementoPJ } from '../especialidades.js';
import { especialidadesDeJefe, fichaDeJefe, tecnicasDeJefe } from '../jefes.js';
import { comprobarEnFicha, mejorasCompradas, tecnicaParaUso } from '../uso-tecnica.js';
import { leerDoc } from '../prompts.js';
import { aldeaDeNPC, usaTenkkenro, enjambresDeNPC, basesDeNPC, basesDelPJ, efectosDeTexto, esTenro, pasivasDelPJ, resistenciasDe } from '../pasivas.js';
import { sueltaEnFicha } from '../tecnicas-sueltas.js';
import { ficha, guardarInventario, kitsPorUsar, type ContextoHerramientas } from './sesion.js';
import { inventarioDe } from '../ficha-datos.js';
import { conVasija } from '../vasija.js';
import { catalogoDeUso, catalogoTienda, compradorDe } from '../tienda.js';

/**
 * Turnos por el motor (decisión de Ivan, 18-12-2026; motor turnos.ts). En cada respuesta
 * del narrador con un combate en curso se cierra un turno: justo antes de la primera
 * acción nueva de un NPC (enemigo o aliado), cuando ya está resuelto lo pendiente; si no
 * declara nada, al terminar la respuesta (cerrarAlTerminar).
 */
export async function antesDeDeclarar(ctx: ContextoHerramientas, c: Combate, p: Participante, reaccion: boolean, id: string): Promise<object | null> {
  const r = ctx.respuesta;
  if (!r || controlaJugador(c, p)) return null;
  if (reaccion || refuerzaCon(p, id) || [ID_ESQUIVA, ID_BLOQUEO, ID_KAWARIMI, UCHI_MAWASHI].includes(id)) return null;
  // Quien ganó al jugador en la iniciativa declara después que él: lo suyo es de este turno, que sigue abierto (Ivan, 25-12-2026).
  const despues = () => declaraDespues(c, p, c.participantes.find((x) => x.esPJ)!);
  if (despues()) {
    // Si el turno se ha parado en cada segundo, lo suyo ya está jugado (segundo-a-segundo.ts; Ivan, 29-12-2026).
    if (!r.cerrar || r.cerrado || (c.enCurso && !c.enCurso.atascado)) throw new ErrorHerramienta(aunNoDeclara(p));
    return null;
  }
  if (!r.cerrar || r.cerrado) return null;
  const cierre = await cerrarYa(ctx, c);
  // Tras una emboscada, el orden cambia en el segundo turno.
  if (despues()) throw new ErrorHerramienta(`El motor ha cerrado el turno. ${aunNoDeclara(p)}`);
  return cierre;
}
const aunNoDeclara = (p: Participante) => `${p.nombre} declara después que el jugador (sacó más en la iniciativa): no ha hecho nada todavía. Lo que haga lo decides en tu próxima respuesta, cuando el jugador haya declarado, y se resuelve en esa misma.`;

/** El punto «x, y» al que esquiva un NPC. */
function puntoEsquiva(v: unknown): { x: number; y: number } | undefined {
  if (typeof v !== 'string' || !v.trim()) return undefined;
  const m = /^\s*\(?\s*(-?\d+(?:[.,]\d+)?)\s*[,;]\s*(-?\d+(?:[.,]\d+)?)\s*\)?\s*$/.exec(v);
  if (!m) throw new ErrorHerramienta(`«${v}» no es un punto: di «x, y», en metros.`);
  return { x: Number(m[1]!.replace(',', '.')), y: Number(m[2]!.replace(',', '.')) };
}

/** Cierra el turno ahora (si falta algo por resolver, se lo dice al narrador). */
async function cerrarYa(ctx: ContextoHerramientas, c: Combate): Promise<object> {
  const falta = faltaPorResolver(c, ctx.respuesta?.id);
  if (falta) throw new ErrorHerramienta(falta);
  const cierre = cerrarTurno(c, ctx.respuesta?.id);
  await lasQueVuelven(ctx, c);
  if (ctx.respuesta) ctx.respuesta.cerrado = true;
  if (cierre.fin) {
    const { armas } = await acabarCombate(ctx, c);
    throw new ErrorHerramienta(
      `Turno ${cierre.turno} cerrado por el motor${cierre.avisos.length ? ` (${cierre.avisos.join(' ')})` : ''}. ${cierre.fin} El combate ha terminado: nárralo y vuelve a narrar libre (13.10).${armas ? ` ${armas}` : ''}${cierre.muertePJ ? ' El PJ ha muerto: llama a muerte_del_pj.' : ''}`,
    );
  }
  await guardarCombate(ctx, c);
  return {
    turno: cierre.turno,
    aviso: `El motor ha cerrado el turno ${cierre.turno}; empieza el ${c.turno}. Lo que declares ahora es del turno nuevo y se resuelve en tu próxima respuesta, cuando el jugador haya reaccionado.${cierre.muertePJ ? ' El PJ ha muerto: llama a muerte_del_pj.' : ''}`,
    ...(cierre.avisos.length ? { alCerrar: cierre.avisos } : {}),
  };
}

/** Su movimiento se declara y va en su segundo; a quien cae o mueven otros, se le mueve ya. */
export const vaPorSegundos = (c: Combate, p: Participante): boolean => porSegundos(c) && !p.cayendo && !loMuevenOtros(p);
/** Tras lanzar una técnica en combate: reacción o ataque pendiente (motor turnos.ts). */
export function despuesDeDeclarar(ctx: ContextoHerramientas, c: Combate, p: Participante, reaccion: boolean): void {
  anotarDeclaracion(c, p, { reaccion, respuesta: ctx.respuesta?.id });
}

/**
 * Al terminar la respuesta del narrador: si no se ha cerrado el turno (ningún NPC ha
 * declarado nada nuevo), se cierra ahora. Devuelve lo que el narrador tiene que arreglar
 * o narrar antes de acabar (falta algo por resolver, o el PJ ha muerto), o null.
 */
export async function cerrarAlTerminar(ctx: ContextoHerramientas): Promise<string | null> {
  const r = ctx.respuesta;
  const c = combateDe(ctx);
  // Nadie más ataca al PJ: si estaba concentrado, ya puede actuar (concentrado.ts).
  if (r?.cerrar && r.cerrado && c && salirDeConcentracion(c)) await guardarCombate(ctx, c);
  if (!r?.cerrar || r.cerrado || !c) return null;
  const falta = faltaPorResolver(c, r.id);
  if (falta) return `${falta} Hazlo ahora con las herramientas y añade solo el resultado, sin repetir lo que ya has narrado.`;
  const cierre = cerrarTurno(c, r.id);
  await lasQueVuelven(ctx, c);
  r.cerrado = true;
  salirDeConcentracion(c);
  if (cierre.fin) await acabarCombate(ctx, c);
  else await guardarCombate(ctx, c);
  // Quienes en este turno declaraban después que el jugador y en el nuevo van antes (tras una emboscada).
  const pj = c.participantes.find((x) => x.esPJ)!;
  const ahora = cierre.fin || cierre.muertePJ ? [] : ordenAlDeclarar(c).filter((x) => !x.esPJ && declaraDespues(c, x, pj, cierre.turno) && declaraDespues(c, pj, x));
  if (ahora.length) return `El motor ha cerrado el turno ${cierre.turno}. En el ${c.turno} ${ahora.map((x) => x.nombre).join(' y ')} ${ahora.length > 1 ? 'declaran' : 'declara'} antes que el jugador: hazlo ahora con tecnica_npc y añade solo eso.`;
  if (cierre.muertePJ) return `Al cerrar el turno: ${cierre.avisos.join(' ')} El PJ ha muerto: llama a muerte_del_pj y nárralo en pocas líneas, sin repetir lo ya narrado.`;
  return null;
}

/** Con el nombre con que la lleva, si es una Chakura Tō o sale de otra (los senbon de un Kodon). */
function vuelve(c: CompradorPJ, o: ArmaDeUso): ArmaDeUso {
  const suya = enInventario(c.inventario, o);
  return suya ? { ...o, nombre: suya } : o;
}

type CompradorPJ = Awaited<ReturnType<typeof compradorDe>>;
/** Un arma y lo que lleva atado, de vuelta al inventario; si algo no cabe, su nombre. */
function devolverArma(catalogo: Awaited<ReturnType<typeof catalogoTienda>>, comprador: CompradorPJ, nombre: string): CompradorPJ | string {
  const { arma, lleva } = partesDeArma(nombre);
  let c = comprador;
  for (const n of [arma, ...lleva]) {
    const o = buscarArma(catalogo, n === 'Flecha' ? 'Arco y Flechas' : n);
    // Una flecha suelta, sin el arco, no se guarda.
    if (!o || (n === 'Flecha' && !unidadesDe(c.inventario, o.nombre))) continue;
    const mas = recuperarUnidad(c, vuelve(c, o));
    if (!mas) return o.nombre;
    c = mas;
  }
  return c;
}

/** Al ganar, el PJ recupera sus armas clavadas con lo que llevan atado (Ivan, 23-12-2026). Lo que no le cabe se queda. */
async function recuperarArmas(ctx: ContextoHerramientas, c: Combate): Promise<string | null> {
  return devolver(ctx, armasAlGanar(c).map((k) => k.nombre));
}
/** El Boomerang que no ha dado a nadie ya está en su mano al cerrarse el turno. */
async function lasQueVuelven(ctx: ContextoHerramientas, c: Combate): Promise<void> {
  const suyas = c.vuelven ?? [];
  delete c.vuelven;
  await devolver(ctx, suyas);
}
/** El escudo y la bandana que lleva el PJ (escudos.ts del motor). */
async function protegeAlPJ(ctx: ContextoHerramientas): Promise<string[]> {
  if (!ctx.rutaDocs) return [];
  const { inventario, equipo } = await inventarioDe((ficha(ctx).datos as Record<string, unknown> | null)?.inventario, ctx.rutaDocs);
  return loQueProtege([...equipo, ...Object.values(inventario).flat().map((o) => o.nombre)]);
}

async function devolver(ctx: ContextoHerramientas, armas: string[]): Promise<string | null> {
  if (!armas.length || !ctx.rutaDocs) return null;
  const catalogo = await catalogoDeUso(ctx.rutaDocs);
  let comprador = await compradorDe(ficha(ctx) as unknown as Parameters<typeof compradorDe>[0], ctx.rutaDocs);
  const [vuelven, noCaben]: [string[], string[]] = [[], []];
  for (const nombre of armas) {
    const mas = devolverArma(catalogo, comprador, nombre);
    if (typeof mas === 'string') noCaben.push(nombre);
    else {
      comprador = mas;
      vuelven.push(nombre);
    }
  }
  if (vuelven.length) await guardarInventario(ctx, ficha(ctx), comprador.inventario);
  return [vuelven.length ? `El PJ recoge del suelo lo suyo, ya en su inventario: ${vuelven.join(', ')}.` : '', noCaben.length ? `No le cabe y se queda allí: ${noCaben.join(', ')}.` : ''].filter(Boolean).join(' ');
}

/** Una amputación es para siempre (Ivan, 25-12-2026): se guarda en la ficha, no en la misión. */
async function guardarAmputaciones(ctx: ContextoHerramientas, c: Combate): Promise<void> {
  for (const p of c.participantes) {
    const amputaciones = amputacionesDe(p);
    if (!amputaciones || p.invocador) continue;
    if (p.esPJ) {
      const f = ficha(ctx);
      const datos = { ...((f.datos as Record<string, unknown> | null) ?? {}), amputaciones };
      await ctx.sesion.actualizarFicha(ctx.partida.id, { datos });
      f.datos = datos;
      continue;
    }
    const n = ctx.estado.npcs.find((x) => x.nombre === p.nombre);
    if (!n) continue;
    n.ficha = { ...n.ficha, amputaciones };
    await ctx.sesion.actualizarNpc(n.id, { ficha: n.ficha });
  }
}

const SIN_YOSHI = 'El rastro es de Yoshi No Ko (INUZ002R): el PJ no tiene esa rama.';
const tieneYoshi = (ctx: ContextoHerramientas): boolean => /inuzuka/i.test(clanDe(ficha(ctx).nombre)) && ramasDe(ctx).some((r) => r === 2);
const ramasDe = (ctx: ContextoHerramientas): number[] =>
  (((ficha(ctx).datos as { arboles?: { documento?: string; arbol?: string; ramas?: { rama?: number; nivel?: number }[] }[] } | null)?.arboles ?? []).find((a) => /inuzuka/i.test(`${a.documento} ${a.arbol}`))?.ramas ?? []).flatMap((r) => (r.rama && (r.nivel ?? 1) > 0 ? [r.rama] : []));
/** Fuera de combate, el Ninken del PJ memoriza un olor sin gastar nada: lo tendrá en los combates de esta misión. */
async function olfatearSinCombate(ctx: ContextoHerramientas, d: Record<string, unknown>): Promise<object> {
  const m = ctx.estado.mision;
  if (!m) throw new ErrorHerramienta('No hay misión en curso');
  if (!tieneYoshi(ctx)) throw new ErrorHerramienta(SIN_YOSHI);
  const f = ficha(ctx);
  const pedido = texto(d.personaje, 'personaje');
  const perro = ninkenDeFicha(f, Infinity).find((n) => n.nombre.toLowerCase() === pedido.toLowerCase());
  if (!perro) throw new ErrorHerramienta(`«${pedido}» no es un Ninken del PJ.`);
  const de = texto(d.objetivo, 'objetivo');
  m.estado = { ...m.estado, rastros: { ...((m.estado.rastros as Record<string, string> | undefined) ?? {}), [perro.nombre]: de } };
  await ctx.sesion.actualizarMision(m.id, { estado: m.estado });
  return { resumen: `${perro.nombre} memoriza el olor de ${de}: seguirá su rastro lo que queda de misión o hasta memorizar otro.` };
}

/** Termina el combate (normas 13.10): heridas que siguen, NPC como han quedado y armas que recupera el PJ. */
export async function acabarCombate(ctx: ContextoHerramientas, c: Combate): Promise<{ estadoFinal: string; secuelasPJ: string | null; armas: string | null }> {
  juntarTodos(c); // Bunretsu: los dos cuerpos vuelven a ser uno
  const final = estadoCombate(c);
  await guardarCombate(ctx, c); // copia la Vida y el Chakra del PJ
  const pj = c.participantes.find((p) => p.esPJ);
  const secuelas = pj ? secuelasDelCombate(pj) : null;
  await guardarAmputaciones(ctx, c);
  const rivales = heridasDeRivales(c);
  const armas = await recuperarArmas(ctx, c);
  await guardarCombate(ctx, null);
  const m = ctx.estado.mision!;
  const { secuelasPJ: _antes, heridasNPC: previas, ...resto } = m.estado;
  const rastros = { ...((resto.rastros as Record<string, string> | undefined) ?? {}), ...rastrosDelCombate(c) };
  const marcas = { ...((resto.marcas as Record<string, string[]> | undefined) ?? {}), ...marcasDelCombate(c) };
  const reinasMuertas = c.participantes.filter((p) => p.sinReina).map((p) => p.nombre);
  const heridasNPC = { ...((previas as Record<string, HeridasNPC> | undefined) ?? {}) };
  // Quien luchó ahora se guarda como ha quedado (sin heridas, se borra).
  for (const p of c.participantes.filter((x) => !x.esPJ)) delete heridasNPC[p.nombre.toLowerCase()];
  Object.assign(heridasNPC, rivales);
  m.estado = { ...resto, ...(secuelas ? { secuelasPJ: secuelas } : {}), ...(Object.keys(heridasNPC).length ? { heridasNPC } : {}), ...(Object.keys(rastros).length ? { rastros } : {}), ...(Object.keys(marcas).length ? { marcas } : {}), ...(reinasMuertas.length ? { reinasMuertas } : {}) };
  await ctx.sesion.actualizarMision(m.id, { estado: m.estado });
  return { estadoFinal: final, secuelasPJ: secuelas ? textoSecuelas(secuelas) : null, armas };
}

/**
 * Combate por el motor (decisión del usuario, 8-12-2026): la IA decide lo que
 * hacen los NPC sin saber lo que hará el PJ y narra; el motor enfrenta las
 * acciones con los números de las técnicas y las normas 13 y 14. El estado del
 * combate va en la misión en curso (Mision.estado.combate). Cada NPC lucha con
 * su ficha; el PJ, con la suya.
 */

/** El PJ, si no tiene mejoras de Daño con las que reforzar ese jutsu en un choque (motor choque.ts): se resuelve al momento. */
async function sinMejorasDeDaño(ctx: ContextoHerramientas, id: string | undefined): Promise<string[]> {
  if (!id || !ctx.rutaDocs) return [];
  const f = ficha(ctx);
  for (const x of [id, ID_CHOQUE]) {
    const t = await tecnicaParaUso(ctx.rutaDocs, x);
    if (!('motivo' in t) && mejorasCompradas(f.datos, t).some((m) => /daño/i.test(m.efecto))) return [];
  }
  return [f.nombre];
}

const MOMENTOS = ['dia', 'noche', 'amanecer', 'anochecer', 'sin_cielo'];
const MEDIOS = ['al_aire', 'bajo_el_agua', 'niebla', 'humo', 'lluvia', 'nieve', 'tormenta_de_arena'];
/** Los que no quitan la niebla ni el humo que haya. */
const CLIMAS_DE_ESCENA: Record<string, NonNullable<Escena['clima']>> = { lluvia: 'lluvia', nieve: 'nieve', tormenta_de_arena: 'tormenta de arena' };
const SIN_ESCENARIO = 'Falta el escenario: coloca a todos con «escenario» (posiciones y terreno) antes de resolver.';
const esquema = (props: Record<string, object>, requeridos = Object.keys(props)) => ({
  type: 'object' as const,
  properties: props,
  required: requeridos,
  additionalProperties: false,
});

export const NUMEROS_FICHA = ['FUE', 'DES', 'CCK', 'INT', 'salud', 'velocidad', 'tenketsu', 'sigilo'] as const;
/** Atributos y cuerpo de una ficha de NPC (normas 16), para guardar_npc y empezar_combate. */
export const ESQUEMA_NUMEROS = esquema(Object.fromEntries(NUMEROS_FICHA.map((k) => [k, { type: 'integer' }])));

/** Lee los números de combate de un NPC (guardados en su ficha o pasados ahora). */
export function numerosDe(v: unknown): Pick<DatosLuchador, 'atributos' | 'cuerpo'> | null {
  const o = (v ?? {}) as Record<string, unknown>;
  if (!NUMEROS_FICHA.every((k) => typeof o[k] === 'number' && Number.isInteger(o[k]))) return null;
  const n = (k: string) => o[k] as number;
  if (['FUE', 'DES', 'CCK', 'INT'].some((k) => n(k) < 0 || n(k) > 100)) return null;
  if (['salud', 'velocidad', 'tenketsu', 'sigilo'].some((k) => n(k) < 1)) return null;
  return {
    atributos: { FUE: n('FUE'), DES: n('DES'), CCK: n('CCK'), INT: n('INT') },
    cuerpo: { salud: n('salud'), velocidad: n('velocidad'), tenketsu: n('tenketsu'), sigilo: n('sigilo') },
  };
}

/** Normas 7: virtudes y defectos del PJ que cambian números en combate. */
function rasgosDe(datos: unknown): string[] {
  const lista = ((datos ?? {}) as { virtudesDefectos?: unknown }).virtudesDefectos;
  return Array.isArray(lista) ? lista.map((x) => (x as { nombre?: unknown })?.nombre).filter((n): n is string => typeof n === 'string') : [];
}

export function combateDe(ctx: ContextoHerramientas): Combate | null {
  return (ctx.estado.mision?.estado.combate as Combate | undefined) ?? null;
}

/** Guarda el combate en la misión y copia la Vida y el Chakra del PJ a su ficha. */
export async function guardarCombate(ctx: ContextoHerramientas, c: Combate | null): Promise<void> {
  const m = ctx.estado.mision;
  if (!m) throw new ErrorHerramienta('No hay misión en curso');
  const { combate: _quitar, ...resto } = m.estado;
  m.estado = c ? { ...resto, combate: c } : resto;
  await ctx.sesion.actualizarMision(m.id, { estado: m.estado });
  const pj = c?.participantes.find((p) => p.esPJ);
  const f = ctx.partida.ficha as { vidaActual: number; chakraActual: number } | null;
  if (pj && f && (f.vidaActual !== pj.vida || f.chakraActual !== pj.chakra)) {
    await ctx.sesion.actualizarFicha(ctx.partida.id, { vidaActual: pj.vida, chakraActual: pj.chakra });
    f.vidaActual = pj.vida;
    f.chakraActual = pj.chakra;
  }
}

function texto(v: unknown, nombre: string): string {
  if (typeof v !== 'string' || !v.trim()) throw new ErrorHerramienta(`Falta «${nombre}»`);
  return v.trim();
}

function enCombate(ctx: ContextoHerramientas): Combate {
  const c = combateDe(ctx);
  if (!c) throw new ErrorHerramienta('No hay ningún combate en curso: empiézalo con empezar_combate.');
  return c;
}

function participante(c: Combate, nombre: unknown, campo: string): Participante {
  const n = texto(nombre, campo);
  const p = buscarParticipante(c, n);
  if (!p) throw new ErrorHerramienta(`«${n}» no está en el combate. Están: ${c.participantes.map((x) => x.nombre).join(', ')}.`);
  return p;
}

/** La escena que pasa el narrador (momento y medio), si pasa alguna. */
function escenaDe(e: unknown): Escena | null {
  const d = (e ?? {}) as { momento?: unknown; medio?: unknown };
  const m = typeof d.momento === 'string' && MOMENTOS.includes(d.momento) ? (d.momento as MomentoEscena) : undefined;
  const medio = typeof d.medio === 'string' && MEDIOS.includes(d.medio) ? d.medio : undefined;
  const agua = medio ? medio === 'bajo_el_agua' : undefined;
  const niebla = medio === 'niebla' || medio === 'humo' ? medio : medio && !CLIMAS_DE_ESCENA[medio] ? null : undefined;
  // Lluvia o nieve: el terreno queda húmedo (Yukigakure; Ivan, 22-12-2026). Pueden coincidir con la niebla: solo «al_aire» lo quita todo.
  const clima = medio && CLIMAS_DE_ESCENA[medio] ? CLIMAS_DE_ESCENA[medio] : medio === 'al_aire' ? null : undefined;
  if (m === undefined && medio === undefined) return null;
  return { ...(m ? { momento: m } : {}), ...(agua !== undefined ? { bajoElAgua: agua } : {}), ...(niebla !== undefined ? { niebla } : {}), ...(clima !== undefined ? { clima } : {}) };
}

export function herramientasCombate(ctx: ContextoHerramientas): Herramienta[] {
  const empezar: Herramienta = {
    definicion: {
      name: 'empezar_combate',
      description:
        'Empieza un combate dentro de la misión (normas 13). Llámala en cuanto haya combate, antes de resolver nada: el motor tira la iniciativa de cada uno (1d20 + Velocidad) y te dice en qué orden se declara, de menos a más: quien más saca declara el último y puede reaccionar; un 20 es crítico y da a quien lo saca una acción más en el primer turno. El PJ entra con su ficha, su Vida y su Chakra actuales. Cada rival entra con su propia ficha: si es un NPC guardado con sus números (guardar_npc con «combate»), se usan los guardados; si no, pasa sus atributos y su cuerpo. miembros > 1 para un grupo de NPC olvidables iguales (normas 13.9); 1 si es uno solo. aliado: true si ese NPC lucha en el bando del PJ (compañero de equipo, maestro…): no cuenta para la iniciativa ni persigue al PJ si huye, y le llegan los bonos a aliados; false para los rivales. Hace falta al menos un rival. El motor calcula Vida y Chakra con la fórmula 6.3. rasgos: Instinto de Supervivencia o Voluntad Vacilante si el rival lo tiene (normas 7; [] si no); los del PJ salen de su ficha. Con menos del 20 % de Vida, el motor cambia sus atributos y solo le deja acciones defensivas. Las especialidades que aplica el motor salen de la ficha de cada uno (del NPC guardado, por su ID o su nombre): guárdalas en su ficha con guardar_npc. momento (dia, noche, amanecer, anochecer, o sin_cielo si no se ve el cielo, como bajo tierra) y medio (al_aire, bajo_el_agua, niebla o humo si hay niebla o humo denso en el campo, lluvia o nieve si llueve o nieva, o tormenta_de_arena, solo en Suna y su desierto) son la escena: el motor aplica los bonos que dependen de ella (Hiru y Yoru de los Shoku, Hoshigaki bajo el agua, el Control de Nieve de Yukigakure con lluvia o nieve). De noche se ve peor (Reducción de Visión 5) y en niebla o humo denso, mucho peor (10), salvo con un dōjutsu activo que vea a través. Si la escena cambia, pásala en cambiar_escena. emboscada: solo si un bando espera oculto a que llegue el otro («rivales» si emboscan al PJ, «pj» si es él quien embosca): no se tira iniciativa; quien llega tira Sigilo contra el oculto y, si lo descubre, empieza su bando; si no, empiezan los ocultos y su primer golpe es inadvertido (Ivan, 19-12-2026). clones: quién ya tenía fuera clones que sacó antes del combate con su técnica y siguen en pie (nombres; [] o nada si nadie). Justo después, el escenario (escenario), con ellos.',
      input_schema: esquema({
        rivales: {
          type: 'array',
          items: esquema({
            nombre: { type: 'string' },
            miembros: { type: 'integer' },
            aliado: { type: 'boolean' },
            rasgos: { type: 'array', items: { type: 'string', enum: ['Instinto de Supervivencia', 'Voluntad Vacilante'] } },
            ...ESQUEMA_NUMEROS.properties,
          }),
        },
        momento: { type: 'string', enum: MOMENTOS },
        medio: { type: 'string', enum: MEDIOS },
        emboscada: { type: 'string', enum: ['pj', 'rivales'] },
        clones: { type: 'array', items: { type: 'string' } },
      }, ['rivales', 'momento', 'medio']),
      strict: true,
    },
    async ejecutar(e) {
      if (!ctx.estado.mision) throw new ErrorHerramienta('Solo se combate dentro de una misión: empiézala antes.');
      if (combateDe(ctx)) throw new ErrorHerramienta('Ya hay un combate en curso: termínalo con terminar_combate.');
      const f = ctx.partida.ficha;
      if (!f) throw new ErrorHerramienta('El jugador todavía no tiene personaje');
      const lista = ((e ?? {}) as { rivales?: unknown }).rivales;
      if (!Array.isArray(lista) || !lista.length) throw new ErrorHerramienta('Hace falta al menos un rival');
      const rivales: DatosLuchador[] = await Promise.all(lista.map(async (r) => {
        const o = (r ?? {}) as Record<string, unknown>;
        const nombre = texto(o.nombre, 'nombre');
        const guardado = ctx.estado.npcs.find((n) => n.nombre.toLowerCase() === nombre.toLowerCase());
        const numeros = numerosDe(guardado?.ficha.combate) ?? numerosDe(o);
        if (!numeros) throw new ErrorHerramienta(`Faltan los atributos (0-100) o el cuerpo (1 o más) de «${nombre}».`);
        const miembros = typeof o.miembros === 'number' && o.miembros > 1 ? Math.min(50, Math.floor(o.miembros)) : 1;
        const rasgos = Array.isArray(o.rasgos) ? o.rasgos.filter((x): x is string => typeof x === 'string') : [];
        // Especialidades que aplica el motor: solo las que tiene su ficha (Ivan, 13-12-2026).
        const especialidades = guardado && ctx.rutaDocs ? await especialidadesDeNPC(guardado.ficha, ctx.rutaDocs) : [];
        return { nombre: guardado?.nombre ?? nombre, ...numeros, miembros, rasgos, especialidades, primerElemento: primerElementoDeNPC(guardado?.ficha), ...(o.aliado === true ? { aliado: true } : {}) };
      }));
      const { barras } = calcularEstado({ ...ctx.partida, misionActiva: null });
      let c: Combate;
      try {
        c = empezarCombate(
          { nombre: f.nombre, atributos: leerAtributos(f.atributos), cuerpo: leerCuerpo(f.cuerpo), vida: f.vidaActual, chakra: f.chakraActual, rasgos: rasgosDe(f.datos), primerElemento: primerElementoDelPJ(f.datos), especialidades: ctx.rutaDocs ? await especialidadesDelPJ(f.datos, ctx.rutaDocs) : [] },
          rivales,
        );
      } catch (err) {
        throw new ErrorHerramienta((err as Error).message);
      }
      // Quién tiene Katon y Fuuton: la ceniza de los Sarutobi (ceniza.ts).
      for (const [i, p] of c.participantes.entries()) {
        const ficha = i ? ctx.estado.npcs.find((n) => n.nombre === p.nombre)?.ficha : f.datos;
        const tiene = i ? tieneElementoNPC : tieneElementoPJ;
        if (tiene(ficha, 'Katon')) p.conKaton = true;
        if (tiene(ficha, 'Fuuton')) p.conFuuton = true;
        // La arena no frena a los de Suna ni la niebla estorba a los de Kiri (arena.ts).
        const aldea = i ? ctx.rutaDocs && (await aldeaDeNPC(p.nombre, ficha, ctx.rutaDocs)) : f.aldea?.toLowerCase();
        if (aldea) p.aldea = aldea;
        // Kinobori No Waza a nivel 3: en la lava solo se quema (lava.ts).
        if ((sueltaEnFicha(ficha, { nombre: 'Kinobori No Waza', clase: 'general' })?.nivel ?? 0) >= NIVEL_KINOBORI) p.pisaLava = true;
      }
      // El PJ, con los máximos de su ficha.
      const pj = c.participantes[0]!;
      pj.protege = await protegeAlPJ(ctx);
      if (ctx.rutaDocs && !(await kitsPorUsar(ctx))) pj.kitSinSigilo = true;
      pj.vidaMax = barras!.vidaMax;
      pj.chakraMax = barras!.chakraMax;
      // Normas 13.10: entra con los efectos medios y críticos de un combate anterior de la misión.
      const secuelas = ctx.estado.mision.estado.secuelasPJ as Secuelas | undefined;
      aplicarSecuelas(pj, secuelas);
      // Lo que le amputaron en otra misión sigue sin tenerlo (manos.ts del motor; Ivan, 25-12-2026).
      aplicarAmputaciones(pj, (f.datos as { amputaciones?: unknown } | null)?.amputaciones);
      // Lo mismo vale para los NPC: si ya lucharon en esta misión, vuelven como quedaron.
      const heridos = (ctx.estado.mision.estado.heridasNPC as Record<string, HeridasNPC> | undefined) ?? {};
      for (const p of c.participantes.slice(1)) {
        aplicarHeridasNPC(p, heridos[p.nombre.toLowerCase()]);
        aplicarAmputaciones(p, ctx.estado.npcs.find((n) => n.nombre === p.nombre)?.ficha.amputaciones);
      }
      // Normas 10.1: Senjutsu para quien lo tiene (el PJ con el árbol; los NPC guardados que lo nombran en su ficha).
      if (tieneSenjutsuPJ(f.datos)) pj.senjutsu = { puntos: 0, modo: null, reserva: 0 };
      // Pacto de invocación: el PJ, por su árbol; los NPC guardados, por su ficha.
      // Resistencias de su ficha (pasivas): al Veneno y al Sangrado (Ivan, 14-12-2026).
      if (ctx.rutaDocs) {
        const pasivas = (await pasivasDelPJ(f, ctx.rutaDocs)).map((x) => ({
          id: x.id,
          nombre: x.nombre,
          efectos: efectosDeTexto(x.efecto),
        }));
        // Pasivas que suben siempre una estadística (Jinsoku: Velocidad).
        aplicarPasivasPermanentes(pj, pasivas);
        // Quien aprendió Fukumimizu No Tsubo antes de que la vasija fuera un objeto la recibe ahora (Ivan, 27-12-2026).
        const datos = conVasija((f.datos as Record<string, unknown> | null) ?? {});
        if (datos.vasijaEntregada && datos !== f.datos) {
          await ctx.sesion.actualizarFicha(ctx.partida.id, { datos });
          f.datos = datos as typeof f.datos;
        }
        // Bonos de Daño de sus pasivas (Kyodai Sensu: +Daño a sus Fuuton), todo el combate.
        pj.efectos.push(...bonosDeFicha(pasivas));
        // Contraataques de su jutsu base (Origami: quien le golpea cuerpo a cuerpo se hiere), todo el combate.
        const bases = (await basesDelPJ(f, ctx.rutaDocs)).map((x) => ({ ...x, efectos: efectosDeTexto(x.efecto) }));
        pj.efectos.push(...contraataquesDeFicha(bases));
        // Resistencias de su ficha (normas 14).
        const r = await resistenciasDe(f, ctx.rutaDocs);
        if (r) pj.resistencias = r;
        // Medidores de clan: Gordura, Hidratación y Furor (decisión de Ivan, 16-12-2026).
        // Kamizuru: enjambres vivos, tantos como su ficha (Ivan, 17-12-2026).
        const enjambres = maximoDeUnidades('enjambre', await pasivasDelPJ(f, ctx.rutaDocs));
        prepararRecursos(pj, bases.map((x) => x.id.slice(0, 4)), enjambres);
        prepararEscena(pj, [...bases, ...usaTenkkenro(f.datos)]);
      }
      // Los NPC, igual por el jutsu base de su clan (Ivan, 17-12-2026): resistencias y contraataques.
      if (ctx.rutaDocs) {
        for (const p of c.participantes.slice(1)) {
          const g = ctx.estado.npcs.find((n) => n.nombre.toLowerCase() === p.nombre.toLowerCase());
          // Pasiva Rakan (RAKA101B): menos daño de los Taijutsus, si su ficha lleva alguna técnica del árbol.
          if (/\bRAKA\d{3}[BRE]\b/.test(JSON.stringify(g?.ficha ?? {}))) p.resistencias = { ...p.resistencias, taijutsu: PASIVA_RAKAN };
          // Kaigan (TENR101B): los Tenrō, inmunes a las técnicas de miedo y emociones (23-12-2026).
          if (esTenro(p.nombre, g?.ficha)) p.kaigan = true;
          const bases = (await basesDeNPC(p.nombre, g?.ficha, p.atributos, ctx.rutaDocs)).map((x) => ({ ...x, efectos: efectosDeTexto(x.efecto) }));
          prepararEscena(p, [...bases, ...usaTenkkenro(g?.ficha)]);
          if (!bases.length) continue;
          // Medidores de clan también para los NPC (Ivan, 18-12-2026).
          prepararRecursos(p, bases.map((x) => x.id.slice(0, 4)), enjambresDeNPC(bases, g?.ficha));
          const efectosR = bases.flatMap((x) => (x.pasiva ? x.efectos : x.efectos.filter((e) => /^de resistencia a (bukijutsu|cortes y clavadas)$/i.test(e.tipo))));
          const r = resistenciasDeFicha(efectosR);
          if (r) p.resistencias = { ...p.resistencias, ...r };
          p.efectos.push(...contraataquesDeFicha(bases.filter((x) => !x.pasiva)));
        }
      }
      // Rango (límite del Hi No Ishi No Keishō, SARU202E).
      pj.rango = String(f.rango).toLowerCase();
      for (const p of c.participantes.slice(1)) {
        const g = ctx.estado.npcs.find((n) => n.nombre.toLowerCase() === p.nombre.toLowerCase());
        if (typeof g?.ficha.rango === 'string') p.rango = g.ficha.rango.toLowerCase();
        // Un ninja lleva su bandana desde que es genin; el escudo, si su ficha lo nombra (escudos.ts del motor).
        const suyo = loQueProtege([...(/gen|ch[uū]nin|j[oō]nin|anbu|sannin|kage/.test(p.rango ?? '') ? [BANDANA] : []), ...(/kareriroru/i.test(JSON.stringify(g?.ficha ?? {})) ? ['Kareriroru Tate'] : [])]);
        if (suyo.length) p.protege = suyo;
      }
      const pactoPJ = pactoDelPJ(f.datos);
      if (pactoPJ) pj.pacto = pactoPJ;
      for (const p of c.participantes.slice(1)) {
        const g = ctx.estado.npcs.find((n) => n.nombre.toLowerCase() === p.nombre.toLowerCase());
        if (typeof g?.ficha.pacto === 'string') p.pacto = g.ficha.pacto;
        if (g && conoceMonosEnFicha(g.ficha)) p.conoceMonos = true;
      }
      for (const p of c.participantes.slice(1)) {
        const g = ctx.estado.npcs.find((n) => n.nombre.toLowerCase() === p.nombre.toLowerCase());
        if (g && /senjutsu|sennin|senp[oō]/i.test(JSON.stringify(g.ficha))) p.senjutsu = { puntos: 0, modo: null, reserva: 0 };
      }
      // El Ninken de cada Inuzuka, desde el principio y junto a él (Ivan, 24-12-2026; ninken.ts del motor).
      const ninken = c.participantes.slice().flatMap((p) => {
        if (p.esPJ) return sacarNinken(c, p, ninkenDeFicha(f, maximoDeNinken(p.atributos, p.especialidades)).map((n) => ({ nombre: n.nombre, ...(n.alfa ? { alfa: n.alfa.mejora } : {}) })));
        return esInuzukaNPC(p.nombre, ctx.estado.npcs.find((n) => n.nombre.toLowerCase() === p.nombre.toLowerCase())?.ficha) ? sacarNinken(c, p, [`Ninken de ${p.nombre}`]) : [];
      });
      for (const p of ninken) aplicarHeridasNPC(p, heridos[p.nombre.toLowerCase()]);
      // El Insecto Reina que murió «no se reemplaza en el resto de la misión» (Kansen To Michibiki).
      const sinReina = (ctx.estado.mision.estado.reinasMuertas ?? []) as string[];
      for (const p of c.participantes) if (sinReina.includes(p.nombre)) p.sinReina = true;
      // El rastro «dura la misión en que se obtuvo» (Yoshi No Ko).
      const rastros = (ctx.estado.mision.estado.rastros ?? {}) as Record<string, string>;
      for (const p of ninken) recuperarRastro(p, rastros[p.nombre], ((ctx.estado.mision.estado.marcas ?? {}) as Record<string, string[]>)[p.nombre]);
      // Shuryō Mark: el Ninken recuerda a quienes su dueño ya conocía (Ivan, 26-12-2026).
      const conocidos = new Set(ctx.estado.npcs.filter((n) => n.ficha.conocido !== false).map((n) => n.nombre.toLowerCase()));
      for (const x of ninken) {
        const esMio = c.participantes.some((p) => p.esPJ && p.nombre === x.invocador);
        recordarOlores(x, c.participantes.filter((p) => !p.invocador && (esMio ? conocidos.has(p.nombre.toLowerCase()) : !!p.esPJ && conocidos.has(x.invocador!.toLowerCase()))).map((p) => p.nombre));
      }
      // Clones que ya estaban fuera (Ivan, 24-12-2026): entran como luchadores, sin volver a pagarlos.
      const fuera = (ctx.estado.mision.estado.clonesFuera ?? {}) as Record<string, TecnicaLanzada>;
      const pedidos = (e as { clones?: unknown }).clones;
      const conClones: string[] = [];
      for (const n of Array.isArray(pedidos) ? pedidos : []) {
        const p = String(n).trim().toLowerCase() === 'pj' ? pj : c.participantes.find((x) => x.nombre.toLowerCase() === String(n).trim().toLowerCase());
        const t = p && Object.entries(fuera).find(([k]) => k.toLowerCase() === p.nombre.toLowerCase())?.[1];
        if (!p || !t) throw new ErrorHerramienta(`«${String(n)}» no ha sacado clones en esta misión antes del combate: quítalo de «clones».`);
        crearClones(c, p, structuredClone(t));
        conClones.push(...clonesDe(c, p).map((x) => x.nombre));
      }
      if (ctx.estado.mision.estado.clonesFuera) {
        const { clonesFuera: _, ...resto } = ctx.estado.mision.estado;
        ctx.estado.mision.estado = resto;
      }
      // Bonos de escena (Ivan, 18-12-2026).
      const avisosEscena = cambiarEscena(c, escenaDe(e) ?? {});
      // Decisión de Ivan (13-12-2026): quién empieza se tira con la Velocidad.
      // Un crítico (20) da una acción más en el primer turno (Ivan, 22-12-2026).
      // Emboscada (Ivan, 19-12-2026): sin iniciativa; quien llega tira Sigilo contra el oculto.
      const emb = (e as { emboscada?: unknown } | undefined)?.emboscada;
      const ini =
        emb === 'pj' || emb === 'rivales'
          ? (() => {
              const r = tirarEmboscada(c, emb);
              const rival = c.participantes.find((p) => !p.esPJ)!;
              return { empiezaPJ: r.empiezaPJ, empieza: ordenAlDeclarar(c)[0]?.nombre ?? rival.nombre, texto: r.resumen };
            })()
          : (() => {
              const i = tirarIniciativa(c);
              return { empiezaPJ: i.empiezaPJ, empieza: i.empieza, texto: `${i.tiradas.map((t) => `${t.nombre}: 1d20 (${t.tirada}) + Velocidad ${t.velocidad} = ${t.total}`).join(' · ')}${i.criticos.map((n) => ` · ¡Crítico! ${n} tiene una acción más en el primer turno`).join('')}` };
            })();
      await guardarCombate(ctx, c);
      const tirada = ini.texto;
      const orden = ordenAlDeclarar(c);
      const yo = orden.find((p) => p.esPJ)!;
      // Declara primero: solo la Postura le defiende de lo que hagan los demás (Ivan, 25-12-2026).
      const primeros = 'Declaras antes que los demás: de lo que te lancen este turno solo te defiende la Postura Defensiva. ';
      const antes = orden.filter((p) => declaraDespues(c, yo, p)).map((p) => p.nombre);
      const despues = orden.filter((p) => declaraDespues(c, p, yo)).map((p) => p.nombre);
      // Gana el PJ (Ivan, 18-12-2026): la respuesta se corta con un mensaje fijo, sin otra ronda de Claude,
      // en cuanto esté puesto el escenario (19-12-2026).
      if (ini.empiezaPJ && ctx.respuesta) ctx.respuesta.corteTrasEscenario = `**${emb ? 'Emboscada' : 'Iniciativa'}** · ${tirada}.\n\n**Empiezas tú.** ${primeros}¿Qué hace tu personaje?`;
      return {
        turno: c.turno,
        estado: estadoCombate(c),
        [emb ? 'emboscada' : 'iniciativa']: tirada,
        empieza: ini.empieza,
        orden: orden.map((p) => p.nombre),
        escena: avisosEscena,
        ...(ninken.length ? { ninken: `Entran también ${ninken.map((p) => `${p.nombre} (de ${p.invocador})`).join(', ')}, junto a su dueño: 1 acción y 3 de movimiento por turno, con tecnica_npc y su nombre; el del PJ hace lo que diga el jugador.` } : {}),
        ...(conClones.length ? { clones: `Entran también ${conClones.join(', ')}: colócalos en escenario.` } : {}),
        // Las herramientas de combate llegan en la siguiente ronda de este mismo turno (chat.ts, fases).
        aviso: ini.empiezaPJ
          ? 'Combate empezado y el PJ declara primero. Pon ahora el escenario con escenario (posiciones y terreno; las trampas preparadas, con trampa); en cuanto esté, el motor cierra tu respuesta con la tirada y «Empiezas tú». No lances ni resuelvas nada más.'
          : `Combate empezado: se declara de menos a más iniciativa. Pon ahora el escenario con escenario (posiciones y terreno; las trampas preparadas, con trampa). Enséñale al jugador la tirada y describe dónde está cada uno (13.1, turno 1). Declara ahora solo lo que hacen ${antes.join(', ')}, que van antes que el PJ, con tecnica_npc y mover; todo queda pendiente: no lo resuelvas todavía. Cuéntale al jugador lo que ve venir y pregúntale cómo reacciona y qué hace.${despues.length ? ` ${despues.join(', ')} ${despues.length > 1 ? 'declaran' : 'declara'} después que él, en tu próxima respuesta: di que se ${despues.length > 1 ? 'preparan' : 'prepara'}, no lo que hará.` : ''}`,
      };
    },
  };

  const ataque: Herramienta = {
    definicion: {
      name: 'resolver_ataque',
      description:
        'Enfrenta el ataque pendiente del atacante, salvo los genjutsus, que van con resistir_control (el primero que lanzó con usar_tecnica o tecnica_npc y aún no se ha resuelto; tecnica: su ID si lo mandó varias veces; Hachi Hebi, «INSE201E:3» manda 3 serpientes a este objetivo; Yamata, «INSE203E:embestida» o «:mordisco»). Si ataca a un clon ilusorio del Bunshin No Jutsu, objetivo «clon de X» (el sapo de Yatai Kuzushi, «sapo de X»; una serpiente de Hachi Hebi, «serpiente de X»; un murciélago de Yogyuu, «murciélago de X»; lo que retiene a un apresado que se puede romper desde fuera, «presa de X»; un muro de jutsu en pie, su nombre en el escenario o «muro de X»; si está en medio, el motor ya lo hace chocar contra él): el clon se desvanece y el atacante sufre la Confusión que diga el Bunshin; si el objetivo tiene clones, el motor sortea a cuál va quien no distingue al verdadero y rechaza cualquier otro, y con el Sharingan activo no deja atacar a una ilusión. Lo demás, en su orden: el motor rechaza uno mientras quede otro anterior sin resolver (un proyectil que cubre un sitio vacío no se resuelve hasta que alguien pase por ahí), y el defensor reacciona a cada uno en ese orden; lo que acaba de declarar un NPC que va antes que el jugador, también contra otro NPC, espera a tu próxima respuesta; lo de quien declara después que él se resuelve en la misma. El turno va segundo a segundo: el motor dice cuál toca, mueve a cada uno en su segundo y rechaza lo que se salte; los que llegan en el mismo segundo se paran con una sola defensa: pon la misma en cada uno y el motor la cobra una vez. Quien declaró antes que el atacante no puede reaccionar: «ninguna», y si está en Postura Defensiva el motor esquiva o bloquea solo. La defensa es la reacción del objetivo, con las normas 13: «ninguna» (impacta siempre, 13.1), esquivar y bloquear gastan 1 de las 3 acciones de movimiento del turno por ataque (bloquear, además 1 de las 3 acciones normales: la cobra el motor aquí), aparte de su cooldown, y el motor no deja si no le quedan; «esquiva» (necesita la Esquiva activa con nivel y potencial suficientes; si esquiva un NPC (o el PJ, lo que le copia quien está atrapado en su Kagemane: a donde haya dicho el jugador), hacia: el punto «x, y» al que se aparta, de 1 metro a Velocidad/2, según lo que él ve; si por ahí pasa otro ataque, tendrá que reaccionar también a ese; Kawarimi No Jutsu, DEFE101E, se lanza antes con «reaccion» y se resuelve con «esquiva»), «bloqueo» (necesita el Bloqueo activo; el excedente pasa; «bloqueo_bandana», si el jugador dice que se cubre con la placa de su bandana: una vez por combate), «choque» (el objetivo ya ha lanzado la técnica con la que lo para; dos ninjutsus solo chocan si uno de los dos ha lanzado antes Choque, DEFE003R, y contra un golpe o un arma hace falta además Kōgeki Sakidori: si no, el motor lo dice y el ataque llega; si siguen empujando, quien va perdiendo puede reforzar su jutsu, y se acaba con otro «choque»; para proteger a un compañero, «objetivo» es él, y quien lo protege ha lanzado Choque y su ninjutsu con «reaccion»; un muro que queda en el mapa no choca, tapa: si se ha levantado, defensa «ninguna» y el motor le hace el daño al muro; la diferencia sigue y cuenta la ventaja elemental; un Golpe Rápido, TAIJ001R, lanzado como reacción a 2 m de quien lanza un jutsu a distancia, lo cancela para todos; igual las que interrumpen: Senkou, Nanoshibari, Maki No Uzu y Mecanismo Elemental con Suiton, a su alcance; y un golpe o un arma, un jutsu de 2 s o más de preparación si le rompe la concentración) o «fuera_de_alcance», o «reflejo» (el objetivo acaba de lanzar como reacción el Go-Banme: desde nivel 3 refleja Taijutsu de su nivel o menor y desde nivel 4 también armas arrojadas al doble, y el golpe le llega al atacante; o el Shidan Kagami, que refleja ninjutsu hasta su número y lo puede desviar contra otro que no sea el atacante. El motor comprueba si puede). La reacción del PJ es la que el jugador ha declarado; la de un NPC la decides tú sin saber lo que hará el PJ. Si el golpe deja a alguien sin poder actuar, el motor quita lo que tenía en los segundos siguientes y lo dice: no lo resuelvas; lo del mismo segundo sale igual. El motor resta la Vida y aplica los efectos al cuerpo (también Reducción de estadísticas y atributos, Chakra drenado, Inmovilización, y dice los metros de Empuje). Lo que dura «mientras dure la técnica» acaba cuando el atacante deja de mantenerla. Llámala una vez por objetivo; si manda varias redes, haces, soles, flechas o series, una vez por cada una, con la defensa de cada una.  Posiciones: el motor las saca del escenario (antes, escenario y, para acercarse, mover): si el objetivo está más lejos que el Rango de la técnica, a más de 2 m en un golpe cuerpo a cuerpo o tras un obstáculo en un ataque a distancia, no llega; también sabe si llega por la espalda y aleja con el Empuje. Enjambres Kamizuru: si su enjambre pierde un choque, muere (lo resta el motor); si el ataque va contra los enjambres de «objetivo» y no contra su cuerpo, pasa en contra_enjambres cuántos alcanza: mueren y su dueño no recibe daño.',
      input_schema: esquema(
        {
          atacante: { type: 'string' },
          objetivo: { type: 'string' },
          defensa: { type: 'string', enum: ['ninguna', 'esquiva', 'bloqueo', 'bloqueo_bandana', 'choque', 'fuera_de_alcance', 'reflejo'] },
          contra_enjambres: { type: 'integer' },
          tecnica: { type: 'string' },
          hacia: { type: 'string' },
        },
        ['atacante', 'objetivo', 'defensa'],
      ),
      strict: true,
    },
    async ejecutar(e) {
      const c = enCombate(ctx);
      const d = (e ?? {}) as Record<string, unknown>;
      const pedida = typeof d.tecnica === 'string' ? d.tecnica.trim() : '';
      // «INSE201E:3», «INSE203E:embestida»: qué cabezas van a este objetivo (Ivan, 22-12-2026).
      const cabezas = /^(INSE20[13]E|INMU102E)\s*:\s*(\S+)$/i.exec(pedida);
      const opciones = {
        tecnica: cabezas?.[1] ?? (pedida || undefined),
        respuesta: ctx.respuesta?.id,
        hacia: puntoEsquiva(d.hacia),
        ...(cabezas ? { forma: cabezas[2] } : {}),
      };
      if (!c.mapa) throw new ErrorHerramienta(SIN_ESCENARIO);
      if (typeof d.contra_enjambres === 'number' && d.contra_enjambres > 0) {
        const a = participante(c, d.atacante, 'atacante');
        const o = participante(c, d.objetivo, 'objetivo');
        const n = d.contra_enjambres;
        const m = conPendiente(c, a, o, opciones, () => atacarEnjambres(c, a.nombre, o.nombre, n));
        if ('motivo' in m) throw new ErrorHerramienta(m.motivo);
        await guardarCombate(ctx, c);
        return { ...m, estado: estadoCombate(c) };
      }
      const a = buscarParticipante(c, String(d.atacante));
      const o = buscarParticipante(c, String(d.objetivo));
      const suyo = a ? pendienteDe(c, a, opciones.tecnica) : undefined;
      // El PJ lo dice en las ventanas, salvo contra lo que copia el atrapado en su sombra, que aún no existía (imitar.ts del motor).
      const sinDecir = d.defensa === 'esquiva' && a && o && (!o.esPJ || suyo?.imita !== undefined) && !opciones.hacia ? motivoEsquivaHacia(c, o, suyo, undefined) : null;
      if (sinDecir) throw new ErrorHerramienta(sinDecir);
      const sinRefuerzo = d.defensa === 'choque' && a && o ? await sinMejorasDeDaño(ctx, a.esPJ ? pendienteDe(c, a, opciones.tecnica)?.tecnica.id : o.esPJ ? (o.reaccion ?? o.ultima)?.id : undefined) : [];
      if (o?.esPJ) o.protege = await protegeAlPJ(ctx);
      const bandana = d.defensa === 'bloqueo_bandana';
      const r = resolverAtaque(c, texto(d.atacante, 'atacante'), texto(d.objetivo, 'objetivo'), bandana ? 'bloqueo' : (d.defensa as Defensa), { ...opciones, sinRefuerzo, ...(bandana ? { bandana } : {}) });
      if ('motivo' in r) throw new ErrorHerramienta(r.motivo);
      // Una invocación a 0 de Vida se desinvoca en el momento.
      const desinvocadas = retirarInvocaciones(c);
      if (desinvocadas.length) r.resumen = `${r.resumen} ${desinvocadas.join(' ')}`;
      await guardarCombate(ctx, c);
      delete r.dado; // el dado del crítico solo se cuenta cuando sale (va en el resumen)
      const receptorPJ = r.receptor && buscarParticipante(c, r.receptor)?.esPJ;
      return {
        ...r,
        efectos: r.efectos.map((x) => `${x.nombre} ${x.nivel ?? x.valor}`),
        ...(receptorPJ && r.muerte ? { aviso: 'El PJ estaba a 0 PV y ha recibido daño: muere (normas 13.2). Llama a muerte_del_pj.' } : {}),
      };
    },
  };

  const curacion: Herramienta = {
    definicion: {
      name: 'aplicar_curacion',
      description:
        'Aplica la cura de la última técnica sanadora que ha lanzado «usuario» (con usar_tecnica o tecnica_npc) a «objetivo» (puede ser él mismo). Normas 14: «Curación» recupera Salud ×1, ×5 o ×10 en PV según su nivel (básica, media, crítica); «Vida curada» son PV directos; «Salud Curada» devuelve Salud. Además cierra las heridas (Sangrado y Lesión) que no pasan de su nivel: una básica, las leves; una media, también las medias; una crítica, todas (decisión de Ivan, 13-12-2026). Fuera de combate, solo sobre el PJ. Iryō Suraggu con babosas de Katsuyu Bunretsu repartidas: solo a quien lleva una, una vez cada uno por lanzamiento, y el motor divide la curación entre los que las llevan (mínimo 4).',
      input_schema: esquema({ usuario: { type: 'string' }, objetivo: { type: 'string' } }),
      strict: true,
    },
    async ejecutar(e) {
      const d = (e ?? {}) as Record<string, unknown>;
      const c = combateDe(ctx);
      if (c) {
        const u = participante(c, d.usuario, 'usuario');
        const o = participante(c, d.objetivo, 'objetivo');
        if (!u.ultima || !tieneCuracion(u.ultima.efectos)) throw new ErrorHerramienta(`La última técnica de ${u.nombre} no cura.`);
        // Iryō Suraggu con las babosas de Katsuyu Bunretsu repartidas: a distancia y dividida.
        const canal = curaPorCanal(c, u, o);
        if (canal && 'motivo' in canal) throw new ErrorHerramienta(canal.motivo);
        // Saibou Haishutsu: a otro, tocándolo y sin estar caído; cierra heridas graves (Ivan, 22-12-2026).
        const noSirve = o.muerto ? `${o.nombre} ha muerto: no hay cura que valga.` : motivoCuraSaibou(u, o);
        if (noSirve) throw new ErrorHerramienta(noSirve);
        const r = aplicarCuracion(o, canal ? canal.efectos : u.ultima.efectos, cierraGraves(u.ultima));
        const alas = ponerAlas(o, u.ultima);
        await guardarCombate(ctx, c);
        return { objetivo: o.nombre, ...(canal ? { canal: canal.nota } : {}), recuperado: r.pv, vida: `${o.vida} / ${o.vidaMax}`, nivel: r.nivel, ...(r.salud ? { salud: `+${r.salud}` } : {}), ...(r.curadas.length ? { heridasCuradas: r.curadas.join(', ') } : {}), ...(alas ? { alas } : {}) };
      }
      // Fuera de combate: la cura guardada al lanzar la técnica, sobre el PJ.
      const m = ctx.estado.mision;
      const f = ctx.partida.ficha;
      const guardada = m?.estado.curacion as { usuario: string; efectos: EfectoCalculado[] } | undefined;
      if (!m || !f || !guardada) throw new ErrorHerramienta('No hay ninguna técnica sanadora lanzada: lánzala antes con usar_tecnica o tecnica_npc.');
      if (texto(d.usuario, 'usuario').toLowerCase() !== guardada.usuario.toLowerCase()) throw new ErrorHerramienta(`La última técnica sanadora la lanzó ${guardada.usuario}.`);
      const objetivo = texto(d.objetivo, 'objetivo');
      if (!f.nombre.toLowerCase().startsWith(objetivo.toLowerCase()) && objetivo.toLowerCase() !== f.nombre.toLowerCase()) throw new ErrorHerramienta('Fuera de combate solo se cura al PJ con el motor; a los NPC, nárralo.');
      const secuelas = (m.estado.secuelasPJ as Secuelas | undefined) ?? null;
      const cuerpo = leerCuerpo(f.cuerpo);
      const cura = curacionDe(guardada.efectos, cuerpo.salud - (secuelas?.resta.salud ?? 0));
      const { barras } = calcularEstado({ ...ctx.partida, misionActiva: null });
      const vida = Math.min(barras!.vidaMax, f.vidaActual + cura.pv);
      const recuperado = vida - f.vidaActual;
      await ctx.sesion.actualizarFicha(ctx.partida.id, { vidaActual: vida });
      f.vidaActual = vida;
      const { curacion: _usada, secuelasPJ: _antes, ...resto } = m.estado;
      let quedan = secuelas;
      let curadas: string[] = [];
      if (secuelas && cura.nivel) {
        const t = curarSecuelas(secuelas, cura.nivel, cura.salud);
        quedan = t.quedan;
        curadas = t.curadas.map((x) => `${x.nombre} ${x.nivel}`);
      }
      m.estado = quedan ? { ...resto, secuelasPJ: quedan } : resto;
      await ctx.sesion.actualizarMision(m.id, { estado: m.estado });
      return {
        objetivo: f.nombre,
        recuperado,
        vida: `${vida} / ${barras!.vidaMax}`,
        nivel: cura.nivel,
        ...(curadas.length ? { heridasCuradas: curadas.join(', ') } : {}),
        ...(quedan ? { heridas: `Sigue con ${textoSecuelas(quedan)}.` } : {}),
      };
    },
  };

  const resistencia: Herramienta = {
    definicion: {
      name: 'resistir_control',
      description:
        'Comparativa de resistencia por defecto (normas 13.8) contra el control que el atacante tenga pendiente, en su segundo (tecnica: su ID si ha lanzado varias cosas): control físico con Fuerza, control mental con Destreza, ilusión con Control de Chakra, contra la Inteligencia del atacante (Control de Chakra si es una técnica Nara; si la técnica trae su propia comparativa, como Agarre o Hakke, el motor usa esa). En empate gana quien resiste. Todo genjutsu (también con daño) va aquí con tipo ilusion, nunca con resolver_ataque: no se esquiva, bloquea ni choca. En las ilusiones cada lado suma 1d20, que tira el motor; quien pierde sufre a la vez su daño y sus efectos («efecto»), y al cerrar cada turno el motor repite la tirada solo, con +10 por turno dentro, y dice si sale: no la repitas tú. Solo deja sin moverse la ilusión que lo diga. liberandose: true si el objetivo ya está atrapado o inmovilizado y gasta una acción en liberarse (+10 por turno atrapado; la Inmovilización suma su valor al atacante; si gana, queda libre); en una ilusión es una tirada de más. Un inmovilizado no tiene acciones de movimiento (ni moverse, ni esquivar, ni bloquear), pero sí sus 3 acciones. Si el texto de la técnica indica otra comparativa (por ejemplo, Maki: «compara su Fuerza con el Control de Chakra del usuario»), pasa esos atributos en atributo_atacante y atributo_objetivo; si no dice nada, no los pases. Nitari Ishi, Kai Denpa, Onitsuki y Senritsu: Menor (ilusion), Shihai No Enshuu (control_fisico), Hebi Aikyou, Sunekosuri, Kioku y el terror de Kiriri Kyōsatsu (control_mental, uno por afectado) no hacen daño: también se resuelven aquí y el motor dice en «efecto» lo que le pasa y cuánto dura; quien controla decide lo que hace la víctima, con sus acciones y su Chakra, nunca contra su vida. Si el objetivo mantiene Ugoki y el control le gana por no más que su Umbral, el motor lo dice en «ugoki»: se mueve con torpeza y solo puede hacer Taijutsu cuerpo a cuerpo. Si el objetivo está más lejos que el Rango de la técnica (Kagemane…) o tras un obstáculo, no llega (lo saca el motor del escenario). reflejar: true solo si el objetivo es un Uchiha con Gyakuten No Kagami y el Sharingan activo, la técnica es una ilusión y el jugador (o tú, con un NPC) quiere devolverla si se libra: si resiste, el motor le cobra el coste de la ilusión y el atacante la resiste.',
      input_schema: esquema({
        atacante: { type: 'string' },
        objetivo: { type: 'string' },
        tipo: { type: 'string', enum: ['control_fisico', 'control_mental', 'ilusion'] },
        liberandose: { type: 'boolean' },
        atributo_atacante: { type: 'string', enum: ['FUE', 'DES', 'CCK', 'INT'] },
        atributo_objetivo: { type: 'string', enum: ['FUE', 'DES', 'CCK', 'INT'] },
        reflejar: { type: 'boolean' },
        tecnica: { type: 'string' },
      }, ['atacante', 'objetivo', 'tipo', 'liberandose']),
      strict: false,
    },
    async ejecutar(e) {
      const c = enCombate(ctx);
      const d = (e ?? {}) as Record<string, unknown>;
      const a = participante(c, d.atacante, 'atacante');
      const o = participante(c, d.objetivo, 'objetivo');
      const liberandose = d.liberandose === true;
      const pedida = typeof d.tecnica === 'string' && d.tecnica.trim() ? d.tecnica.trim().toUpperCase() : undefined;
      // Sin decir cuál, lo primero suyo sin resolver que se resiste; si no hay, su primer ataque.
      const control = liberandose || pedida ? undefined : c.pendientes?.find((x) => x.atacante === a.nombre && !x.resueltoContra.includes(o.nombre) && (seResiste(x.tecnica) || esIlusion(x.tecnica)));
      const cual = pedida ?? control?.tecnica.id;
      const previsto = pendienteDe(c, a, cual);
      const suya = liberandose ? null : (previsto?.tecnica ?? a.ultima);
      // Un genjutsu va siempre como ilusión; de uno que ya sufre, la marca dice que lo es (Ivan, 25-12-2026).
      const tipo: TipoResistencia = esIlusion(suya) || (liberandose && d.tipo === 'control_mental' && !o.efectos.some((x) => x.nombre === BAJO_CONTROL && x.lanzador === a.nombre) && marcaDe(o, a)) ? 'ilusion' : (d.tipo as TipoResistencia);
      const deIlusion = liberandose && tipo === 'ilusion';
      const sacude = liberandose && tipo === 'control_fisico' && llevaEnjambresDe(o, a) && presaDe(o)?.lanzador !== a.nombre && !o.efectos.some((x) => x.nombre === CONTROL_FISICO && x.lanzador === a.nombre);
      // Normas 13.8: liberarse cuesta una de las 3 acciones.
      if (liberandose) {
        const no = sacude ? null : motivoLiberarse(a, o) ?? motivoAguantado(c, a, o) ?? (deIlusion ? motivoSinIlusion(a, o) : null);
        if (no) throw new ErrorHerramienta(no);
        const m = gastarAccion(o);
        if (m) throw new ErrorHerramienta(m);
      }
      // Los enjambres pegados del Hōi (kikaichu.ts del motor; Ivan, 27-12-2026).
      if (sacude) {
        const r = sacudirse(c, a, o);
        await guardarCombate(ctx, c);
        return { ...r, comparan: `Fuerza de ${o.nombre} contra Control de Chakra de ${a.nombre}` };
      }
      if (deIlusion) {
        const r = intentarSalir(a, o);
        const alterado = trasAlterar(c, o).join(' ');
        const movimiento = r.sale ? alLiberarse(c, o) : null;
        await guardarCombate(ctx, c);
        return {
          atacante: r.atacante,
          defensor: r.defensor,
          gana: r.gana,
          dados: r.dados,
          comparan: `${r.tecnica}: 1d20 + Inteligencia de ${a.nombre} contra 1d20 + Control de Chakra de ${o.nombre}`,
          resultado: r.sale ?? `${o.nombre} sigue en ${r.tecnica}${'mente' in r ? ': no rompe el Control Mental que lleva dentro' : ''}.`,
          ...(alterado ? { ademas: alterado } : {}),
          ...(movimiento ? { movimiento } : {}),
        };
      }
      const otro = liberandose ? null : motivoBlanco(c, a, o.nombre, previsto);
      if (otro) throw new ErrorHerramienta(otro);
      // En su segundo, y donde le pilla (segundos.ts del motor).
      if (!liberandose && !(previsto && esperaAlJugador(c, previsto, ctx.respuesta?.id))) avanzar(c);
      const aSuSitio = liberandose ? () => {} : ponerDondeLePilla(previsto, o);
      const atr = (v: unknown) => (v === 'FUE' || v === 'DES' || v === 'CCK' || v === 'INT' ? v : undefined);
      // Rango (Kagemane y demás; Ivan, 19-12-2026): al lanzar el control, el escenario decide si llega.
      if (suya) {
        if (!c.mapa) throw new ErrorHerramienta(SIN_ESCENARIO);
        // Un espíritu (Kuma Kutsemono) es inmune a los genjutsus.
        const inmune = tipo === 'ilusion' && !!o.invocacion?.fantasma;
        const lejos = a === o ? null : inmune ? `${o.nombre} es fantasmal: las ilusiones no le afectan.` : motivoKaigan(o, suya, true) ?? motivoInmune(o, suya) ?? motivoUnaVez(o, suya) ?? (liberandose ? null : aCiegas(c, a, o, suya, previsto)) ?? motivoCampo(c, o, suya) ?? motivoControl(a, o, suya) ?? fueraDelArea(c, a, o, suya, previsto?.resueltoContra ?? []) ?? noLlega(c, a, o, suya, posicionEntre(c, a, o));
        if (lejos) {
          const p = conPendiente(c, a, o, { tecnica: cual, respuesta: ctx.respuesta?.id }, () => ({ lejos }));
          aSuSitio();
          if ('motivo' in p) throw new ErrorHerramienta(p.motivo);
          avanzar(c);
          const pasa = loHecho(c);
          await guardarCombate(ctx, c);
          return { resultado: lejos, ...(pasa.length ? { ademas: pasa.join(' ') } : {}) };
        }
      }
      const fila = liberandose ? null : fotoDeFila(c, previsto);
      const pend = conPendiente(c, a, o, { ...(liberandose ? {} : { tecnica: cual }), respuesta: ctx.respuesta?.id, liberandose }, () => {
        // Sunekosuri entra «si supera su Inteligencia»; en un cuerpo que no puede moverse, sin comparar (cuerpo-ajeno.ts del motor).
        const mente = !liberandose && comparaInteligencia(a.ultima);
        const base = resistir(a, o, tipo, liberandose, { atacante: mente ? 'INT' : atr(d.atributo_atacante), defensor: mente ? 'INT' : atr(d.atributo_objetivo) });
        const gana = liberandose ? null : sinComparar(o, a.ultima);
        if (gana) return { lanzada: a.ultima, r: { ...base, gana } };
        // Las ilusiones, con 1d20 en cada lado (Ivan, 25-12-2026).
        if (tipo === 'ilusion' && !liberandose) return { lanzada: a.ultima, r: conDados({ ...base, defensor: base.defensor + gastarKai(o) }) };
        // Instinto De Supervivencia: ve venir un golpe y quien lo controla pierde Inteligencia.
        const menos = liberandose && (!base.conSuTecnica || base.conInteligencia) ? menosPorInstinto(o) : 0;
        return { lanzada: a.ultima, r: menos ? { ...base, atacante: base.atacante - menos, gana: ganaComparativa(base.atacante - menos, base.defensor) } : base };
      });
      if ('motivo' in pend) {
        aSuSitio();
        throw new ErrorHerramienta(pend.motivo);
      }
      const { lanzada } = pend;
      if (!liberandose) gastarSigiloDelGolpeFuerte(a, o);
      let r: typeof pend.r = pend.r;
      let ajeno: string | null = null;
      if (r.gana === 'atacante') {
        // Un genjutsu entra entero: su daño, sus efectos y la marca para volver a tirar cada turno (ilusiones.ts del motor).
        if (!liberandose && lanzada && esIlusion(lanzada)) ajeno = caerEnLaIlusion(c, a, o, lanzada, r.atacante - r.defensor);
        // Petrificación, control mental, posesión, amnesia y dolor compartido (Ivan, 22-12-2026).
        // Futatsu: el control mental entra, pero no manda.
        else if (!liberandose && tipo === 'control_mental' && (ajeno = segundaMente(a, o, lanzada, r.atacante - r.defensor))) {
          /* sin más efectos */
        } else if (!liberandose) {
          ajeno = [caerBajoControl(a, o, lanzada, tipo), romperSiNoPuede(o)].filter(Boolean).join(' ') || null;
          if (!('ugoki' in r)) ponerControl(a, o, lanzada, tipo);
          // Kansetsu Dageki: el Agarre hace daño desde que se ejecuta.
          ajeno = [ajeno, dañoAlAgarrar(a, o)].filter(Boolean).join(' ') || null;
        }
      } else if (liberandose) {
        const mental = tipo === 'control_fisico' ? (mentalPendiente(a, o) ?? aguantarAgarre(c, a, o)) : null;
        if (mental) {
          ajeno = mental;
          r = { ...r, gana: 'atacante' };
        } else {
          ajeno = [soltarDe(a, o), cansarseAlLiberarse(o, tipo)].filter(Boolean).join(' ') || null;
          recogerSombras(c); // apunta que lo tenía, por si es el último
          liberar(o);
        }
      } else {
        ajeno = cansar(a, o, lanzada); // Senritsu: Morpheo
        // El Agarre resistido no sigue activo ni se cobra (Ivan, 27-12-2026).
        ajeno = [ajeno, soltarVacio(c, a)].filter(Boolean).join(' ') || null;
      }
      // Lo que el narrador resuelve como ilusión sin que lo sea para el motor (Mugon No Namekuji: Ivan, 22-12-2026).
      const ilusion = tipo !== 'ilusion' || (lanzada && esIlusion(lanzada)) ? null : r.gana === 'atacante' ? (liberandose ? null : caerEnIlusion(a, o, lanzada)) : liberandose ? salirDeIlusion(o) : null;
      // Sordo, dormido o sin voz: lo que eso le quita (alterados.ts del motor).
      const cambios = [...trasAlterar(c, o), ...cortarFila(c, fila)];
      aSuSitio(r.gana === 'atacante' && tipo !== 'ilusion');
      // Antes de avanzar: en el segundo siguiente ya se mira si la sombra le llega.
      if (tipo === 'control_fisico') unirSombra(c, a, o, r.gana === 'atacante', liberandose ? a.ultima : lanzada);
      if (!liberandose) avanzar(c);
      // El Kagemane que se queda sin nadie se acaba (sombras.ts del motor; Ivan, 26-12-2026).
      const alterado = [...cambios, ...loHecho(c), ...recogerSombras(c)].join(' ');
      // Si el jugador eligió en el mapa a dónde iría al liberarse, el motor lo mueve ahora.
      const planeado = o.esPJ && !liberandose ? seguirPlan(c) : null;
      const alSoltarse = r.gana !== 'atacante' && liberandose ? alLiberarse(c, o) : null;
      // Gyakuten No Kagami (Ivan, 18-12-2026): si se libra de una ilusión, puede devolverla.
      let reflejo: string | undefined;
      if (d.reflejar === true && tipo === 'ilusion' && r.gana !== 'atacante') {
        const g = reflejarGenjutsu(c, a, o);
        if ('motivo' in g) reflejo = `No la refleja: ${g.motivo}`;
        else reflejo = `${o.nombre} devuelve la ilusión con Gyakuten No Kagami (paga ${g.pagado} de Chakra): ${o.nombre} ${g.resistencia.atacante} contra ${a.nombre} ${g.resistencia.defensor}; ${g.resistencia.gana === 'atacante' ? `${a.nombre} queda bajo su propia ilusión. ${g.cae ?? ''}`.trim() : `${a.nombre} la resiste.`}`;
      }
      await guardarCombate(ctx, c);
      const NOMBRE = { FUE: 'Fuerza', DES: 'Destreza', CCK: 'Control de Chakra', INT: 'Inteligencia' } as const;
      const DEF = { control_fisico: 'FUE', control_mental: 'DES', ilusion: 'CCK' } as const;
      return {
        ...r,
        comparan: `${r.conSuTecnica ? `La comparativa de ${r.conSuTecnica}` : NOMBRE[r.con?.atacante ?? atr(d.atributo_atacante) ?? ((lanzada ?? a.ultima)?.id.startsWith('NARA') ? 'CCK' : 'INT')]} de ${a.nombre} contra ${NOMBRE[r.con?.defensor ?? atr(d.atributo_objetivo) ?? DEF[tipo]]} de ${o.nombre}${'dados' in r ? ', con 1d20 cada uno' : ''}`,
        resultado: r.gana === 'atacante' ? `${o.nombre} queda bajo la técnica de ${a.nombre}.` : liberandose ? `${o.nombre} se libera.` : `${o.nombre} resiste.`,
        ...(reflejo ? { reflejo } : {}),
        ...(ajeno ? { efecto: ajeno } : {}),
        ...(ilusion ? { ilusion } : {}),
        ...(alterado ? { ademas: alterado } : {}),
        ...(alSoltarse || planeado ? { movimiento: [alSoltarse, planeado].filter(Boolean).join(' ') } : {}),
      };
    },
  };

  const sigilo: Herramienta = {
    definicion: {
      name: 'tirada_sigilo',
      description:
        'Tirada de Sigilo (normas 13.6, Sigilo contra Sigilo): una acción sigilosa o una búsqueda. En combate, con escenario, el motor mira la última técnica de «personaje» (lánzala antes) y si el buscador le ve de frente o de espaldas: Uso De Herramientas y Kaze No Kage restan de frente; Reikyori Mizudeppō suma por la espalda a quemarropa. manta: true (con moverse) si se esconde quieto bajo su Manta de Camuflaje: [MINT+MDES] más, y sale de ella si se mueve o ataca. moverse: true si lo que hace oculto es moverse, sin técnica: en combate gasta 1 de sus 3 acciones (Ivan, 18-12-2026); con técnica, la acción ya la gasta la técnica. Quien gana con moverse queda oculto: los rivales no saben dónde está hasta que lo descubran o ataque, y moverse otro turno pide otra tirada (normas 13.6). Al meterse en el humo o la niebla densa de un sitio no la llames: la tirada la hace el motor, gratis. buscar: true si es un rival que intenta descubrir, al final de su turno, a quien ya está oculto: una vez por turno, sin gastar nada ninguno de los dos. «personaje» es quien se oculta y «buscador» quien puede descubrirlo. En combate todos están atentos sin tener que buscar: el buscador es el rival al que va la acción (si la pueden notar varios, el de más Sigilo). Fuera de combate, quien vigila o busca. Cada uno tira 1d20 + su Sigilo; si el buscador iguala o supera, lo detecta (un 20 es crítico: suma +5 al resultado de quien lo saca). En combate valen los participantes; fuera, el PJ y los NPC guardados con «combate» (si el buscador no tiene ficha, guárdalo antes con guardar_npc). reduccion: lo que resta al que se oculta un dōjutsu o sensorial del buscador que no esté ya mantenido en el combate (lo mantenido y la Postura Defensiva activada este turno los suma el motor); 0 si nada.',
      input_schema: esquema({ personaje: { type: 'string' }, buscador: { type: 'string' }, reduccion: { type: 'integer' }, moverse: { type: 'boolean' }, buscar: { type: 'boolean' }, manta: { type: 'boolean' } }, ['personaje', 'buscador', 'reduccion']),
      strict: true,
    },
    async ejecutar(e) {
      const d = (e ?? {}) as Record<string, unknown>;
      const c = combateDe(ctx);
      const sigiloDe = (campo: 'personaje' | 'buscador'): { nombre: string; valor: number } => {
        const n = texto(d[campo], campo);
        if (c) {
          const p = participante(c, n, campo);
          return { nombre: p.nombre, valor: p.cuerpoActual.sigilo };
        }
        const f = ctx.partida.ficha;
        if (!f) throw new ErrorHerramienta('El jugador todavía no tiene personaje');
        if (n.toLowerCase() === f.nombre.toLowerCase() || n.toLowerCase() === 'pj') return { nombre: f.nombre, valor: leerCuerpo(f.cuerpo).sigilo };
        const npc = ctx.estado.npcs.find((x) => x.nombre.toLowerCase() === n.toLowerCase());
        const numeros = numerosDe(npc?.ficha.combate);
        if (!npc || !numeros) {
          throw new ErrorHerramienta(`No tengo el Sigilo de «${n}»: guárdalo antes con guardar_npc y su «combate» (atributos y cuerpo de su ficha, normas 16).`);
        }
        return { nombre: npc.nombre, valor: numeros.cuerpo.sigilo };
      };
      const oculto = sigiloDe('personaje');
      const busca = sigiloDe('buscador');
      // Normas 13.6: en combate, un Hide por personaje y turno.
      const buscar = !!c && d.buscar === true;
      const bajoManta = d.manta === true && !buscar;
      if (bajoManta && !c) throw new ErrorHerramienta('La manta solo cuenta en combate.');
      if (bajoManta && d.moverse !== true) throw new ErrorHerramienta('Esconderse bajo la manta es ocultarse sin técnica: pasa también moverse.');
      if (bajoManta && participante(c!, d.personaje, 'personaje').esPJ && !unidadesDe((await compradorDe(ficha(ctx) as unknown as Parameters<typeof compradorDe>[0], ctx.rutaDocs!)).inventario, MANTA)) throw new ErrorHerramienta(`El PJ no lleva ${MANTA}.`);
      const sinTecnica = d.moverse === true || buscar;
      if (c && buscar) {
        const m = motivoBuscar(c, participante(c, d.buscador, 'buscador'), participante(c, d.personaje, 'personaje'));
        if (m) throw new ErrorHerramienta(m);
      } else if (c) {
        const oculta = participante(c, d.personaje, 'personaje');
        const m = gastarHide(oculta);
        if (m) throw new ErrorHerramienta(m);
        // Moverse oculto (sin técnica) gasta 1 acción: 1 acción = 1 segundo (Ivan, 18-12-2026).
        // Tras un Shunshin No Kōri que lo saca de la vista, no (motor, yuki.ts).
        if (d.moverse === true && oculta.saltoDeHielo) delete oculta.saltoDeHielo;
        else if (d.moverse === true) {
          const a = gastarAccion(oculta);
          if (a) throw new ErrorHerramienta(a);
        }
      }
      // Tentai Kage de noche (SHOK203E): en la zona de un rival no se puede ocultar.
      const astros = c ? delatadoPorAstros(c, participante(c, d.personaje, 'personaje')) : null;
      if (c && astros) {
        descubrir(participante(c, d.personaje, 'personaje'));
        await guardarCombate(ctx, c);
        return { resultado: 'Detectada', motivo: astros };
      }
      // Normas 13.6: las técnicas mantenidas del buscador (dōjutsu, sensoriales) restan solas.
      const auto = c ? reduccionDeteccion(participante(c, d.buscador, 'buscador'), c.turno, participante(c, d.personaje, 'personaje')) + (sinTecnica ? 0 : loNotaDentro(participante(c, d.buscador, 'buscador'))) : 0;
      // Reducción de Visión del buscador: resta a su tirada para descubrir; al ocultarse él, no cuenta (Ivan, 16-12-2026).
      const vision = c ? visionAnte(c, participante(c, d.buscador, 'buscador'), participante(c, d.personaje, 'personaje')) : 0;
      // Gakki y Kumoryū Uragiri: lo que suma a descubrir (Ivan, 24-12-2026).
      const ventaja = c ? ventajaAlDescubrir(participante(c, d.buscador, 'buscador'), !sinTecnica, { c, o: participante(c, d.personaje, 'personaje') }) : { valor: 0, notas: [] };
      // De frente o por la espalda, con la técnica que hace oculto (Ivan, 20-12-2026).
      // Moverse o seguir oculto no usa la última técnica: ni su resta de frente ni sus mejoras (26-12-2026).
      const porPosicion = c && !sinTecnica ? sigiloPorPosicion(c, participante(c, d.personaje, 'personaje'), participante(c, d.buscador, 'buscador')) : { valor: 0, notas: [] };
      // Dentro del humo de una bomba, más Sigilo al ocultarse (objetos.md; Ivan, 22-12-2026).
      const ceniza = c ? tapadoPorCeniza(c, participante(c, d.buscador, 'buscador'), participante(c, d.personaje, 'personaje')) : null;
      if (ceniza?.sigilo) {
        porPosicion.valor += ceniza.sigilo;
        porPosicion.notas.push(`+${ceniza.sigilo} por la ceniza`);
      }
      if (c && bajoManta) {
        const suma = sigiloDeManta(participante(c, d.personaje, 'personaje'));
        porPosicion.valor += suma;
        porPosicion.notas.push(`+${suma} por la manta`);
      }
      const deHumo = c ? sigiloDelHumo(c, participante(c, d.personaje, 'personaje')) : 0;
      if (deHumo) {
        porPosicion.valor += deHumo;
        porPosicion.notas.push(`+${deHumo} por el humo`);
      }
      // Con su rastro, un Ninken (o los insectos de Jumon No Kansatsu) quita todo lo que suba su Sigilo (Yoshi No Ko; Ivan, 26-12-2026).
      const rastrea = c ? quienLoSigue(c, participante(c, d.buscador, 'buscador'), participante(c, d.personaje, 'personaje')) : undefined;
      if (c && rastrea) {
        oculto.valor = sigiloAnte(c, participante(c, d.buscador, 'buscador'), participante(c, d.personaje, 'personaje'));
        porPosicion.valor = 0;
        porPosicion.notas = [`${rastrea} su rastro: sin modificadores`];
      }
      const r = tiradaSigilo(oculto.valor + porPosicion.valor, (typeof d.reduccion === 'number' ? d.reduccion : 0) + auto, undefined, Math.max(0, busca.valor - vision) + ventaja.valor);
      // Byakugan: si falla, gasta sus puntos de visión en búsquedas adicionales (una por punto y turno).
      const extra = c && !r.detectada ? busquedaExtra(participante(c, d.buscador, 'buscador'), c.turno, r.oculto, r.sigiloBusca) : null;
      if (extra?.detectada) r.detectada = true;
      // La bruma de los Otenki: a quien no alcanza a ver, no le descubre (clima.ts; Ivan, 22-12-2026).
      const bruma = c ? motivoNoLoVe(c, participante(c, d.buscador, 'buscador'), participante(c, d.personaje, 'personaje')) ?? ceniza?.motivo ?? null : null;
      if (bruma) r.detectada = false;
      // Si pasa inadvertido, el buscador no puede defenderse de su siguiente golpe (Ivan, 25-12-2026).
      if (c && r.detectada) descubrir(participante(c, d.personaje, 'personaje'));
      if (c && !r.detectada && !buscar) marcarSorpresa(c, oculto.nombre, busca.nombre, r.oculto - r.busca, d.moverse !== true);
      // Lo único que no se narra de un rival: lo que hace con Hide y no se le ve (Ivan, 22-12-2026).
      const callar = c && !r.detectada && !buscar ? pasaInadvertido(c, oculto.nombre, busca.nombre, d.moverse === true) : false;
      if (c && bajoManta && !r.detectada) ponerManta(participante(c, d.personaje, 'personaje'));
      const delRival = c ? !delBandoPJ(c, participante(c, d.personaje, 'personaje')) : false;
      if (c) await guardarCombate(ctx, c);
      return {
        ...(c && !r.detectada && !buscar ? { sorpresa: `Si ${oculto.nombre} golpea a ${busca.nombre} este turno, ${busca.nombre} no puede esquivar ese golpe, bloquearlo, chocar con él ni desviarlo, ni con la Postura Defensiva: resuélvelo con «ninguna».` } : {}),
        oculto: `${oculto.nombre}: ${r.dadoOculto} + Sigilo ${r.sigilo}${porPosicion.notas.length ? ` (${porPosicion.notas.join('; ')})` : ''}${r.criticoOculto ? ' + 5 (¡crítico!)' : ''} = ${r.oculto}`,
        buscador: `${busca.nombre}: ${r.dadoBusca} + Sigilo ${r.sigiloBusca}${vision ? ` (${busca.valor} − ${vision} por Reducción de Visión${ventaja.valor ? `, ${ventaja.notas.join(', ')}` : ''})` : ventaja.valor ? ` (${ventaja.notas.join(', ')})` : ''}${r.criticoBusca ? ' + 5 (¡crítico!)' : ''} = ${r.busca}`,
        ...(extra?.dados.length ? { byakugan: `${busca.nombre} gasta ${extra.dados.length} punto${extra.dados.length > 1 ? 's' : ''} de visión en buscar otra vez: ${extra.dados.map((x) => totalSigilo(x, r.sigiloBusca)).join(', ')}${extra.detectada ? ' (le encuentra)' : ''}.` } : {}),
        ...(bruma ? { bruma } : {}),
        resultado: r.detectada ? 'Detectada' : 'Indetectable',
        ...(callar
          ? { narrar: `${busca.nombre} no lo ve: no lo cuentes ni lo insinúes hasta que se resuelva. Lo demás que haga ${oculto.nombre}, sí.` }
          : delRival && r.detectada
            ? { narrar: `${busca.nombre} lo ve: cuéntalo como cualquier otra acción.` }
            : {}),
      };
    },
  };

  const desactivar: Herramienta = {
    definicion: {
      name: 'desactivar_tecnica',
      description: 'Desactiva una técnica de un participante: la mantenida entra en cooldown 1 turno (normas 13.1); la que no se mantiene y sigue activa hasta el final del combate (Ressōshiki, Henjinshiki…) se quita. Kikaichū No Tate (ABUR102E) la apaga y, si ya lo estaba, la enciende.',
      input_schema: esquema({ usuario: { type: 'string' }, id: { type: 'string' } }),
      strict: true,
    },
    async ejecutar(e) {
      const c = enCombate(ctx);
      const d = (e ?? {}) as Record<string, unknown>;
      const p = participante(c, d.usuario, 'usuario');
      if (texto(d.id, 'id').toUpperCase() === 'INUZ001R' && p.mantenidas.some((m) => esPosturaAnimal(m.id, m.forma))) throw new ErrorHerramienta(`${p.nombre} está a cuatro patas por Kirisaku No Inuzuka: vuelve a la humana con su Shikyaku No Jutsu (INUZ001R), variante «${POSTURA_HUMANA}», que gasta 1 acción.`);
      if (texto(d.id, 'id').toUpperCase() === 'ABUR102E') {
        const r = ponerTate(p, !!p.tateApagado);
        if ('motivo' in r) throw new ErrorHerramienta(r.motivo);
        await guardarCombate(ctx, c);
        return { resultado: r.resumen };
      }
      // También por su nombre: Claude lo dice a veces en vez del ID, y rechazarlo gasta una ronda (partida del 27-12-2026).
      const dicho = texto(d.id, 'id').toLowerCase();
      const id = p.mantenidas.find((m) => m.nombre.toLowerCase() === dicho)?.id ?? dicho.toUpperCase();
      if (!desactivarTecnica(p, id)) throw new ErrorHerramienta(`${p.nombre} no tiene activa esa técnica. Mantiene: ${p.mantenidas.map((m) => `${m.nombre} (${m.id})`).join(', ') || 'ninguna'}.`);
      const avisos = trasDesactivar(c);
      await guardarCombate(ctx, c);
      return { estado: estadoCombate(c), ...(avisos.length ? { avisos } : {}) };
    },
  };

  const regenerar: Herramienta = {
    definicion: {
      name: 'regenerar_chakra',
      description:
        'Un participante regenera Chakra por Tenketsu (normas 14): 4 × su Tenketsu actual (el efecto Bloqueo lo reduce), una vez por turno. Gasta 1 acción, y en ese segundo no esquiva ni bloquea: el motor lo rechaza. Declárala con sus demás acciones, en su orden; segundo: 0 si va seguida, o el segundo al que espera (2 o 3). El motor suma solo las técnicas mantenidas con «Chakra Regenerado». tecnicas: IDs de otras técnicas que tenga y que sumen «Chakra Regenerado» al regenerar (por ejemplo el Oni Keitaigaku de los Onikuma, «ONIK101B»); el motor calcula su número con los atributos de quien regenera; [] si ninguna. doble: true solo si una técnica dice que ese turno regenera el doble y se cumple su condición (por ejemplo, comer con la Gordura al máximo, AKIM003R). fuente: true solo si un Terumi con el Dominio De La Forma Del Agua (TERU003R) renuncia a ese Chakra para recuperar 1 fuente de agua dentro del cuerpo; si no, false. enjambre: true si un Aburame renuncia al Chakra de este turno para crear 1 enjambre de Kikaichū de los que ha perdido (con los Rinkaichū cuesta 1 de Salud y el Chakra lo regenera igual); si no, false.',
      input_schema: esquema({ participante: { type: 'string' }, tecnicas: { type: 'array', items: { type: 'string' } }, doble: { type: 'boolean' }, fuente: { type: 'boolean' }, enjambre: { type: 'boolean' }, segundo: { type: 'integer' } }),
      strict: true,
    },
    async ejecutar(e) {
      const c = enCombate(ctx);
      const d = (e ?? {}) as Record<string, unknown>;
      const p = participante(c, d.participante, 'participante');
      const cierre = await antesDeDeclarar(ctx, c, p, false, 'REGENERAR');
      let extra = 0;
      const sumadas: string[] = [];
      for (const id of Array.isArray(d.tecnicas) ? d.tecnicas : []) {
        if (typeof id !== 'string' || !id.trim()) continue;
        if (!ctx.rutaDocs) throw new ErrorHerramienta('No se pueden leer los documentos de técnicas');
        const t = await tecnicaParaUso(ctx.rutaDocs, id);
        if ('motivo' in t) throw new ErrorHerramienta(t.motivo);
        const suma = chakraRegenerado(efectosDe(t.efecto, atributosEnCombate(p), numeroDeNivel(t.datos.nivel))).alRegenerar;
        if (suma <= 0) throw new ErrorHerramienta(`${t.tecnica.nombre} (${t.tecnica.id}) no suma «Chakra Regenerado» al regenerar.`);
        extra += suma;
        sumadas.push(`${t.tecnica.nombre}: +${suma}`);
      }
      let r;
      try {
        r = regenerarEnSuSegundo(c, p, { extra, doble: d.doble === true, fuente: d.fuente === true, enjambre: d.enjambre === true }, Number(d.segundo) || 0);
      } catch (err) {
        throw new ErrorHerramienta((err as Error).message);
      }
      await guardarCombate(ctx, c);
      return { ...(cierre ? { turnoCerrado: cierre } : {}), participante: p.nombre, ...r, ...(sumadas.length ? { tecnicasSumadas: sumadas } : {}) };
    },
  };

  const concentra: Herramienta = {
    definicion: {
      name: 'concentrarse',
      description:
        'Un participante entra en estado Concentrado (normas 14), o manda a sus clones a concentrarse por él. segundos (1 a 3): cada uno gasta 1 acción; el primero recupera su regeneración normal de Chakra y los demás, 2 × Tenketsu si nada le rompe la concentración. Mientras tanto no usa técnicas ni se mueve, esquiva o bloquea: lo que le ataquen se resuelve con «ninguna». clones: cuántos de sus clones sólidos se concentran, cada uno con su acción: al acabar el turno le dan a su dueño 2 × su Tenketsu si siguen en pie, y el dueño puede seguir luchando (para uno concreto, su nombre en participante y segundos 1). Cualquiera puede hacerlo, también los NPC. Para el PJ, solo si el jugador lo dice. El motor avisa cuando algo rompe la concentración.',
      input_schema: esquema({ participante: { type: 'string' }, segundos: { type: 'integer' }, clones: { type: 'integer' } }, ['participante']),
    },
    async ejecutar(e) {
      const c = enCombate(ctx);
      const d = (e ?? {}) as Record<string, unknown>;
      const p = participante(c, d.participante, 'participante');
      const segundos = Number(d.segundos ?? 0);
      const clones = Number(d.clones ?? 0);
      if (!segundos && !clones) throw new ErrorHerramienta('Di «segundos» (1 a 3), «clones» o las dos cosas.');
      const cierre = await antesDeDeclarar(ctx, c, p, false, 'CONCENTRARSE');
      const hecho: string[] = [];
      for (const r of [clones ? concentrarClones(c, p, clones) : null, segundos ? concentrarse(p, segundos) : null]) {
        if (!r) continue;
        if ('motivo' in r) {
          if (hecho.length) await guardarCombate(ctx, c);
          throw new ErrorHerramienta([...hecho, r.motivo].join(' '));
        }
        hecho.push(r.resumen);
      }
      await guardarCombate(ctx, c);
      return { ...(cierre ? { turnoCerrado: cierre } : {}), participante: p.nombre, resultado: hecho.join(' ') };
    },
  };

  const escena: Herramienta = {
    definicion: {
      name: 'cambiar_escena',
      description:
        'La escena del combate cambia (amanece, anochece, entran o salen del agua, se levanta o se disipa la niebla o el humo, empieza o para de llover o nevar): pasa solo lo que cambia. El motor aplica desde ese momento las pasivas que dependen de la escena (14). Antes iba en fin_de_turno; ahora el turno lo cierra el motor solo (Ivan, 18-12-2026). Voluntad de Fuego (Sarutobi, Hi No Ishi): llámala justo después de empezar_combate si hay un Sarutobi o alguien con su Keishō, y cuando cambie. konoha: quiénes luchan en defensa de Konoha o en una misión de guerra por Konoha; protegen: quiénes, además, protegen algo; keisho: los aliados a los que un Sarutobi con Hi No Ishi No Keishō extiende su Voluntad de Fuego (Genin 1, Chūnin 2, Jōnin 3; Tokubetsu Jōnin y ANBU, todo su escuadrón; el del Kage lo narras tú). Cada lista sustituye a la anterior; [] la vacía. El motor suma el Daño y resta a cada golpe recibido.',
      input_schema: esquema(
        {
          momento: { type: 'string', enum: MOMENTOS },
          medio: { type: 'string', enum: MEDIOS },
          konoha: { type: 'array', items: { type: 'string' } },
          protegen: { type: 'array', items: { type: 'string' } },
          keisho: { type: 'array', items: { type: 'string' } },
        },
        [],
      ),
      strict: false,
    },
    async ejecutar(e) {
      const c = enCombate(ctx);
      const d = (e ?? {}) as Record<string, unknown>;
      const nombres = (k: string) => {
        if (d[k] === undefined) return undefined;
        if (!Array.isArray(d[k])) throw new ErrorHerramienta(`«${k}» es una lista de nombres.`);
        return (d[k] as unknown[]).map((x) => participante(c, x, k).nombre);
      };
      const konoha = nombres('konoha');
      const protegen = nombres('protegen');
      const keisho = nombres('keisho');
      if (keisho?.length) {
        // Límite por rango del Sarutobi (SARU202E): Genin 1, Chūnin 2, Jōnin 3; Tokubetsu y ANBU, su escuadrón.
        const sarutobis = c.participantes.filter((s) => (s.especialidades ?? []).includes('SARU202E'));
        if (!sarutobis.length) throw new ErrorHerramienta('Nadie en el combate tiene Hi No Ishi No Keishō (SARU202E).');
        const limite = sarutobis.reduce((s, x) => s + (LIMITE_KEISHO[x.rango ?? ''] ?? (x.rango ? Infinity : 1)), 0);
        if (keisho.length > limite) throw new ErrorHerramienta(`Con su rango, el Keishō solo llega a ${limite} aliado${limite === 1 ? '' : 's'}.`);
      }
      const base = escenaDe(e) ?? {};
      const arena = motivoTormenta(c, base);
      if (arena) throw new ErrorHerramienta(arena);
      if (base.niebla) base.niebla = nieblaDelLugar(c, base.niebla); // en Kiri, clara
      const nueva = { ...base, ...(konoha ? { konoha } : {}), ...(protegen ? { protegen } : {}), ...(keisho ? { keisho } : {}) };
      if (!Object.keys(nueva).length) throw new ErrorHerramienta('Pasa «momento», «medio» o las listas de la Voluntad de Fuego.');
      const avisos = cambiarEscena(c, nueva);
      await guardarCombate(ctx, c);
      return { ...(avisos.length ? { avisos } : { resumen: 'Escena cambiada.' }) };
    },
  };

  // Escenario y movimiento (posiciones.ts; decisiones de Ivan, 19-12-2026).
  const escenario: Herramienta = {
    definicion: {
      name: 'escenario',
      description:
        'Escenario del combate (Ivan, 19-12-2026). Llámala justo después de empezar_combate, antes de resolver nada, y otra vez si alguien cambia de sitio sin moverse por su pie (un salto con técnica, una caída, una invocación que aparece) o cambia el terreno. Plano en metros: el PJ en (0, 0) al empezar, «y» hacia delante (norte), «x» a la derecha (este). posiciones: dónde está cada participante (altura: solo si no mide 1,7 m: Gigante, animal, niño; alto: metros sobre el suelo: si su punto cae en un obstáculo está encima de él, y con alto 0, dentro, como en una casa). elementos: el terreno con números, todo de una vez (sustituye al anterior): obstaculo (árbol, roca, muro, con su altura: corta la línea de los ataques a distancia que no le pasan por encima, se trepa o se rodea, y con sol echa sombra), agua (río, lago: se camina por encima; se puede sumergir), arena (una zona de arena: frena a quien no es de Suna, el fuego dura allí un turno y refuerza los jutsus de arena), lava (quema a quien la pisa, la cruza o es empujado a ella, alumbra 5 m a oscuras y refuerza a los Kazan: el motor lo aplica), hielo (suelo de hielo: agua sólida, se anda por encima; el agua que congela un Hyōton la pone el motor), agujero (ancho y poco hondo; el agua, la lava o el aceite que lo toquen lo llenan), grieta (rectángulo largo, estrecho y muy hondo: corta el paso y se traga los líquidos) y crater (redondo, en cuesta: se cruza andando y su borde tapa a quien está dentro), los tres con sus metros de profundidad en altura: a un agujero o una grieta se cae (1 de Daño por metro, tras un turno entero «Cayendo» con 1 acción y 0 de movimiento; si aún no ha llegado abajo, luego se agarra a la pared con 1 de movimiento; lo hace el motor), se saltan si caben en Velocidad/4 m o se rodean, sombra (una que no sea del sol ni del fuego: Kagesō), cueva (sin cielo y Reducción de Visión 5). Redondos con radio; rectángulos con ancho (este-oeste) y largo (norte-sur), centrados en x, y. El resto del terreno no tiene números: nárralo. lugar: si la escena está en un lugar de la biblioteca (lore 8.7), pasa su nombre y el motor pone su terreno (el PJ en el centro, en 0, 0; elementos suma lo que haya de más). Los que valen para cualquier aldea son de la del PJ; si están en otra, ponla delante («Suna: Academia»). En los de Suna y en el Desierto todo el suelo es de arena y en los de Kiri hay niebla: los pone el motor. aldea: solo si la escena está en un sitio de Suna o de Kiri que no sale en la biblioteca. de_suna y de_kiri: quiénes son de esa aldea y el motor no lo sabe (el PJ y los de sus clanes ya cuentan): a los de Suna no les frena la arena y a los de Kiri no les estorba la niebla natural. Lugares: ' + listaDeEscenarios() + ' sol: hacia dónde está el sol (las sombras de obstáculos y cuerpos van al lado contrario; de noche y en cuevas, solo las del fuego: pon las antorchas y braseros como obstaculo con ese nombre, y nunca hogueras ni fogatas; alumbran 10 m, quitan la Reducción de Visión de la noche y echan sombras). Con esto el motor sabe las distancias, el Rango de cada técnica, si un obstáculo tapa la línea, si un golpe llega por la espalda y las sombras para el Kagemane.',
      input_schema: esquema(
        {
          posiciones: { type: 'array', items: esquema({ nombre: { type: 'string' }, x: { type: 'number' }, y: { type: 'number' }, altura: { type: 'number' }, alto: { type: 'number' } }, ['nombre', 'x', 'y']) },
          elementos: {
            type: 'array',
            items: esquema(
              {
                nombre: { type: 'string' },
                tipo: { type: 'string', enum: ['obstaculo', 'agua', 'arena', 'lava', 'hielo', 'agujero', 'grieta', 'crater', 'sombra', 'cueva'] },
                x: { type: 'number' },
                y: { type: 'number' },
                radio: { type: 'number' },
                ancho: { type: 'number' },
                largo: { type: 'number' },
                altura: { type: 'number' },
              },
              ['nombre', 'tipo', 'x', 'y'],
            ),
          },
          sol: { type: 'string', enum: ['norte', 'sur', 'este', 'oeste', 'ninguno'] },
          lugar: { type: 'string' },
          aldea: { type: 'string', enum: ['suna', 'kiri'] },
          de_suna: { type: 'array', items: { type: 'string' } },
          de_kiri: { type: 'array', items: { type: 'string' } },
        },
        [],
      ),
      strict: false,
    },
    async ejecutar(e) {
      const c = enCombate(ctx);
      const d = (e ?? {}) as Record<string, unknown>;
      const num = (v: unknown, campo: string): number => {
        if (typeof v !== 'number' || !Number.isFinite(v)) throw new ErrorHerramienta(`«${campo}» tiene que ser un número de metros.`);
        return v;
      };
      const posiciones = Array.isArray(d.posiciones)
        ? d.posiciones.map((x) => {
            const o = (x ?? {}) as Record<string, unknown>;
            return { nombre: texto(o.nombre, 'nombre'), x: num(o.x, 'x'), y: num(o.y, 'y'), ...(typeof o.altura === 'number' && o.altura > 0 ? { altura: o.altura } : {}), ...(typeof o.alto === 'number' && o.alto >= 0 ? { alto: o.alto } : {}) };
          })
        : undefined;
      const TIPOS = ['obstaculo', 'agua', 'arena', 'lava', 'hielo', 'agujero', 'grieta', 'crater', 'sombra', 'cueva'] as const;
      const elementos = Array.isArray(d.elementos)
        ? d.elementos.map((x) => {
            const o = (x ?? {}) as Record<string, unknown>;
            const tipo = TIPOS.find((t) => t === o.tipo);
            if (!tipo) throw new ErrorHerramienta('«tipo» es obstaculo, agua, arena, lava, hielo, agujero, grieta, crater, sombra o cueva.');
            const opc = (k: 'radio' | 'ancho' | 'largo' | 'altura') => (typeof o[k] === 'number' && (o[k] as number) > 0 ? { [k]: o[k] as number } : {});
            const sitio = { nombre: texto(o.nombre, 'nombre'), x: num(o.x, 'x'), y: num(o.y, 'y'), ...opc('radio'), ...opc('ancho'), ...opc('largo') };
            // Lo que baja: `altura` son sus metros de profundidad (huecos.ts del motor).
            if (tipo === 'agujero' || tipo === 'grieta' || tipo === 'crater') return { ...sitio, tipo: 'suelo' as const, aspecto: tipo, hondo: opc('altura').altura ?? (tipo === 'grieta' ? 20 : 2) };
            return { ...sitio, tipo, ...opc('altura') };
          })
        : undefined;
      let lugar: ReturnType<typeof escenarioDe>;
      if (d.lugar !== undefined) {
        lugar = escenarioDe(texto(d.lugar, 'lugar'));
        if (!lugar) throw new ErrorHerramienta(`No hay ningún lugar «${String(d.lugar)}». Lugares: ${listaDeEscenarios()}`);
      }
      const terreno = lugar ? [...lugar.elementos, ...(elementos ?? [])] : elementos;
      const sol = d.sol === 'ninguno' ? null : d.sol === 'norte' || d.sol === 'sur' || d.sol === 'este' || d.sol === 'oeste' ? d.sol : undefined;
      const vecinos = (['suna', 'kiri'] as const).flatMap((aldea) => {
        const quienes = d[`de_${aldea}`];
        return Array.isArray(quienes) ? quienes.map((x) => ({ p: participante(c, x, `de_${aldea}`), aldea })) : [];
      });
      const aldea = lugar ? aldeaDelLugar(String(d.lugar), lugar, ctx.partida.ficha?.aldea) : d.aldea;
      for (const x of vecinos) x.p.aldea = x.aldea;
      if (!vecinos.length && !aldea && !posiciones && !terreno && sol === undefined) throw new ErrorHerramienta('Pasa posiciones, lugar, elementos o sol.');
      const r = prepararEscenario(c, { ...(posiciones ? { posiciones } : {}), ...(terreno ? { elementos: terreno } : {}), ...(lugar ? { lugar: { nombre: lugar.nombre, elementos: lugar.elementos.length } } : {}), ...(sol !== undefined ? { sol } : {}), ...(aldea === 'suna' ? { suelo: 'arena' as const } : {}), ...(aldea === 'kiri' ? { niebla: true } : {}) });
      if ('motivo' in r) throw new ErrorHerramienta(r.motivo);
      const sinColocar = c.participantes.filter((p) => !p.pos).map((p) => p.nombre);
      await guardarCombate(ctx, c);
      // Si empezaba el PJ, la respuesta se corta ahora con «Empiezas tú».
      if (ctx.respuesta?.corteTrasEscenario && !sinColocar.length) {
        ctx.respuesta.corte = ctx.respuesta.corteTrasEscenario;
        delete ctx.respuesta.corteTrasEscenario;
      }
      return { escenario: r.resumen, ...(sinColocar.length ? { aviso: `Falta colocar a ${sinColocar.join(', ')}.` } : {}) };
    },
  };

  const moverse: Herramienta = {
    definicion: {
      name: 'mover',
      description:
        'Alguien se mueve por el escenario (Ivan, 19-12-2026). Cada segundo del turno avanza hasta Velocidad/2 metros (normas 6.2); en un turno hay 3 acciones de movimiento, aparte de las 3 acciones: moverse gasta una por segundo (segundos: 1 a 3) y esquivar o bloquear, una por ataque (bloquear, además, 1 acción). Va a la vez que sus acciones: lo declaras y el motor lo mueve al llegar a cada segundo, empezando por el primero que tenga libre o por «desde» (1 a 3). Lo que le llegue en ese mismo segundo le pilla igual, salvo que esquive; lo de segundos siguientes, no, si ya no está ahí. Los obstáculos no se atraviesan: el motor los trepa o los rodea, lo más corto, y cuenta esos metros (también los de subir y bajar). hacia: se acerca a ese personaje (se queda a 1 m, cuerpo a cuerpo) o, con el nombre de un obstáculo («Árbol 3»), se sube a él y se queda encima; si no llega, queda agarrado a la pared y sigue otro turno; alejarse_de: se aleja; o x, y: va a ese punto. metros: cuántos, si no son todos los que puede. sumergirse: true para meterse bajo el agua (solo dentro de un elemento agua), false para salir. Un golpe cuerpo a cuerpo necesita estar a 2 m o menos: declara el movimiento antes de lanzarlo. El motor no deja moverse a quien está inmovilizado o mantiene o acaba de usar una técnica que le deja quieto (normas 13.11).',
      input_schema: esquema(
        {
          personaje: { type: 'string' },
          segundos: { type: 'integer' },
          hacia: { type: 'string' },
          alejarse_de: { type: 'string' },
          x: { type: 'number' },
          y: { type: 'number' },
          metros: { type: 'number' },
          desde: { type: 'integer' },
          sumergirse: { type: 'boolean' },
        },
        ['personaje', 'segundos'],
      ),
      strict: false,
    },
    async ejecutar(e) {
      const c = enCombate(ctx);
      if (!c.mapa) throw new ErrorHerramienta(SIN_ESCENARIO);
      const d = (e ?? {}) as Record<string, unknown>;
      const p = participante(c, d.personaje, 'personaje');
      const punto = typeof d.x === 'number' && typeof d.y === 'number' ? { x: d.x, y: d.y } : undefined;
      const datos = {
        segundos: typeof d.segundos === 'number' ? d.segundos : 0,
        ...(typeof d.hacia === 'string' && d.hacia.trim() ? { hacia: d.hacia.trim() } : {}),
        ...(typeof d.alejarse_de === 'string' && d.alejarse_de.trim() ? { alejarse_de: d.alejarse_de.trim() } : {}),
        ...(punto ? { punto } : {}),
        ...(typeof d.metros === 'number' && d.metros >= 0 ? { metros: d.metros } : {}),
        ...(typeof d.sumergirse === 'boolean' ? { sumergirse: d.sumergirse } : {}),
      };
      // Segundo a segundo (segundos.ts del motor; Ivan, 25-12-2026): se declara y el motor lo mueve al llegar.
      if (vaPorSegundos(c, p)) {
        if ((p.esPJ && c.planPJ?.mover) || c.planPJ?.pasos?.some((x) => (p.esPJ ? !x.clon : x.clon === p.nombre))) throw new ErrorHerramienta('El jugador ya eligió en las ventanas a dónde va: lo mueve el motor.');
        const cierre = await antesDeDeclarar(ctx, c, p, false, 'MOVER');
        const ya = declararMovimiento(c, p.nombre, { ...datos, ...(typeof d.desde === 'number' ? { desde: d.desde } : {}) });
        if ('motivo' in ya) throw new ErrorHerramienta(`${ya.motivo}${cierre ? ` (El motor ya ha cerrado el turno anterior: empieza el ${c.turno}.)` : ''}`);
        await guardarCombate(ctx, c);
        return { ...(cierre ? { turnoCerrado: cierre } : {}), resumen: ya.resumen };
      }
      const r = mover(c, p.nombre, datos);
      if ('motivo' in r) throw new ErrorHerramienta(r.motivo);
      const avisos = ajustarEscena(c, p);
      await guardarCombate(ctx, c);
      return { resumen: r.resumen, ...(avisos.length ? { avisos } : {}) };
    },
  };

  // Trampas (trampas.ts; decisiones de Ivan, 19-12-2026).
  const trampa: Herramienta = {
    definicion: {
      name: 'trampa',
      description:
        'Trampas en el combate (objetos.md: Kit de Trampas y Tetsubishi; Ivan, 19-12-2026). Necesita el escenario. «colocar»: quien la pone, en x, y; carga kit (con el Kit de Trampas: lleva el ataque Bukijutsu arrojadizo o empuñado, o un sello explosivo, que se lanzará al saltar), tetsubishi (esparcidos; radio [MDESx1]) o tecnica (una técnica que diga que se usa como trampa, en lleva); activacion pisar (salta al entrar un rival), distancia (la activa su dueño desde el turno siguiente) o hilo (un hilo metálico tendido de hilo_x, hilo_y a hilo_x2, hilo_y2, [MDESx5] m como mucho; gasta 1 Hilo metálico): el rival que lo cruza sin verlo (Sigilo, lo tira el motor al moverse) la hace saltar; si lo ve, lo atraviesa sin que salte; el bando de quien la puso lo cruza sin tirar. Si lleva solo «Sello explosivo» o «Bomba de humo», al saltar la aplica el motor donde está puesta, contra todos los de su Radio: no lances nada, resuelve lo que diga. Cuesta un turno completo (2 acciones con Senryaku No Ura); preparada: true solo para las que ya estaban puestas antes del combate (emboscada), justo tras escenario. Cuántas: tantas como munición tenga el Kit; los Tetsubishi gastan 1. «activar»: el dueño la hace saltar sobre victima (que esté en su zona). «quitar»: quien lleva Tetsubishi clavados se quita cuantos (1 acción cada uno). «mover»: solo la que lleve insectos del Jumon No Kikai de un Aburame, a x, y, una vez por turno y gratis; una trampa que solo vaya a llevar insectos se coloca con lleva «Insectos», y se meten después con usar_tecnica o tecnica_npc (ABUR002R, ABUR201E), con centro en la trampa. enjambres: con Kikai Hyouji (ABUR202E), cuántos de sus Kikaichū deja dentro al colocarla, sin coste. «descubierta»: un rival vio cómo se ponía (tirada_sigilo): se pierde. Al saltar, la víctima tira Sigilo contra la trampa: si la ve, no la pisa; si no, lo que lleva lo lanzas tú con usar_tecnica o tecnica_npc del dueño (no gasta acción) y lo resuelves con resolver_ataque: el golpe es inadvertido. Pisarlas lo hace mover solo.',
      input_schema: esquema(
        {
          accion: { type: 'string', enum: ['colocar', 'activar', 'quitar', 'descubierta', 'mover'] },
          personaje: { type: 'string' },
          x: { type: 'number' },
          y: { type: 'number' },
          radio: { type: 'number' },
          carga: { type: 'string', enum: ['kit', 'tetsubishi', 'tecnica'] },
          lleva: { type: 'string' },
          enjambres: { type: 'integer' },
          activacion: { type: 'string', enum: ['pisar', 'distancia', 'hilo'] },
          hilo_x: { type: 'number' },
          hilo_y: { type: 'number' },
          hilo_x2: { type: 'number' },
          hilo_y2: { type: 'number' },
          preparada: { type: 'boolean' },
          secreta: { type: 'boolean' },
          numero: { type: 'integer' },
          victima: { type: 'string' },
          cuantos: { type: 'integer' },
        },
        ['accion', 'personaje'],
      ),
      strict: false,
    },
    async ejecutar(e) {
      const c = enCombate(ctx);
      if (!c.mapa) throw new ErrorHerramienta(SIN_ESCENARIO);
      const d = (e ?? {}) as Record<string, unknown>;
      const p = participante(c, d.personaje, 'personaje');
      const accion = d.accion;
      if (accion === 'colocar') {
        if (typeof d.x !== 'number' || typeof d.y !== 'number') throw new ErrorHerramienta('Pasa x e y: dónde se pone.');
        const carga = d.carga === 'kit' || d.carga === 'tetsubishi' || d.carga === 'tecnica' ? d.carga : null;
        if (!carga) throw new ErrorHerramienta('«carga» es kit, tetsubishi o tecnica.');
        const activacion = d.activacion === 'distancia' || d.activacion === 'hilo' ? d.activacion : 'pisar';
        const [hx, hy, hx2, hy2] = [d.hilo_x, d.hilo_y, d.hilo_x2, d.hilo_y2];
        const hilo = typeof hx === 'number' && typeof hy === 'number' && typeof hx2 === 'number' && typeof hy2 === 'number' ? { desde: { x: hx, y: hy }, hasta: { x: hx2, y: hy2 } } : null;
        if (activacion === 'hilo' && !hilo) throw new ErrorHerramienta('Con hilo, pasa hilo_x, hilo_y, hilo_x2 e hilo_y2: entre qué dos puntos va.');
        // Lo que se queda puesto se gasta ya: el hilo y lo que salta solo. Un arma la gasta quien la lanza al saltar.
        const lleva = typeof d.lleva === 'string' ? d.lleva.split(/,| y | con /).map((x) => x.trim()).filter(Boolean) : [];
        const sola = lleva.some((x) => esSello(x) || esBombaDeHumo(x)) && lleva.every((x) => esSello(x) || esBombaDeHumo(x) || esGranada(x));
        // Límite del PJ (Ivan): tantas como munición tenga el Kit; los Tetsubishi se gastan.
        let inv: Awaited<ReturnType<typeof inventarioDe>>['inventario'] | null = null;
        if (p.esPJ && (carga !== 'tecnica' || activacion === 'hilo')) {
          const f = ficha(ctx);
          inv = (await inventarioDe((f.datos as Record<string, unknown> | null)?.inventario, ctx.rutaDocs!)).inventario;
          if (carga === 'kit') {
            const kit = unidadesDe(inv, 'Kit de Trampas');
            if (!kit) throw new ErrorHerramienta('El PJ no lleva Kit de Trampas.');
            const puestas = (c.trampas ?? []).filter((t) => t.dueño === p.nombre && t.carga === 'kit').length;
            if (puestas >= kit) throw new ErrorHerramienta(`El Kit de Trampas solo da para ${kit} trampa${kit === 1 ? '' : 's'} a la vez (su munición) y ya hay ${puestas}.`);
          } else if (carga === 'tetsubishi' && !unidadesDe(inv, 'Tetsubishi')) throw new ErrorHerramienta('El PJ no lleva Tetsubishi.');
          const catalogo = await catalogoTienda(ctx.rutaDocs!);
          for (const n of [...(activacion === 'hilo' ? ['Hilo metálico'] : []), ...(carga === 'kit' && sola ? lleva : [])]) {
            const o = buscarObjeto(catalogo, n)?.nombre ?? n;
            if (!unidadesDe(inv, o)) throw new ErrorHerramienta(`El PJ no lleva ${o}.`);
            inv = gastarUnidades(inv, o, 1);
          }
        }
        // Una por misión (Senryaku No Ura; Ivan, 1-1-2027).
        const secretas = (ctx.estado.mision?.estado.trampasSecretas ?? []) as string[];
        if (d.secreta === true && secretas.includes(p.nombre)) throw new ErrorHerramienta(`${p.nombre} ya ha puesto su trampa secreta en esta misión.`);
        const r = colocarTrampa(c, p.nombre, {
          x: d.x,
          y: d.y,
          carga,
          activacion,
          ...(activacion === 'hilo' && hilo ? { hilo } : {}),
          ...(typeof d.radio === 'number' && d.radio > 0 ? { radio: d.radio } : {}),
          ...(typeof d.lleva === 'string' && d.lleva.trim() ? { lleva: d.lleva.trim() } : {}),
          ...(d.preparada === true ? { preparada: true } : {}),
          ...(d.secreta === true ? { secreta: true } : {}),
          ...(typeof d.enjambres === 'number' && d.enjambres > 0 ? { enjambres: Math.floor(d.enjambres) } : {}),
        });
        if ('motivo' in r) throw new ErrorHerramienta(r.motivo);
        if (p.esPJ && inv) await guardarInventario(ctx, ficha(ctx), carga === 'tetsubishi' ? gastarUnidades(inv, 'Tetsubishi', 1) : inv);
        if (d.secreta === true && ctx.estado.mision) ctx.estado.mision.estado = { ...ctx.estado.mision.estado, trampasSecretas: [...secretas, p.nombre] };
        await guardarCombate(ctx, c);
        return { resumen: r.resumen, numero: r.trampa.id };
      }
      if (accion === 'activar') {
        if (typeof d.numero !== 'number') throw new ErrorHerramienta('Pasa «numero»: qué trampa.');
        const v = participante(c, d.victima, 'victima');
        const r = activarTrampa(c, p.nombre, d.numero, v.nombre, undefined, ctx.respuesta?.id);
        if ('motivo' in r) throw new ErrorHerramienta(r.motivo);
        await guardarCombate(ctx, c);
        return { resumen: r.resumen };
      }
      if (accion === 'quitar') {
        const r = quitarTetsubishi(c, p.nombre, typeof d.cuantos === 'number' ? d.cuantos : 1);
        if ('motivo' in r) throw new ErrorHerramienta(r.motivo);
        await guardarCombate(ctx, c);
        return { resumen: r.resumen };
      }
      if (accion === 'descubierta') {
        if (typeof d.numero !== 'number') throw new ErrorHerramienta('Pasa «numero»: qué trampa.');
        const r = trampaDescubierta(c, d.numero);
        if (!r) throw new ErrorHerramienta(`No hay trampa n.º ${d.numero}.`);
        await guardarCombate(ctx, c);
        return { resumen: r };
      }
      if (accion === 'mover') {
        if (typeof d.numero !== 'number' || typeof d.x !== 'number' || typeof d.y !== 'number') throw new ErrorHerramienta('Pasa «numero», x e y: qué trampa y a dónde.');
        const r = moverTrampa(c, p.nombre, d.numero, { x: d.x, y: d.y });
        if ('motivo' in r) throw new ErrorHerramienta(r.motivo);
        await guardarCombate(ctx, c);
        return { resumen: r.resumen };
      }
      throw new ErrorHerramienta('«accion» es colocar, activar, quitar, descubierta o mover.');
    },
  };

  // Herramientas de Bukijutsu (motor herramientas.ts; Ivan, 22-12-2026).
  const herramienta: Herramienta = {
    definicion: {
      name: 'herramienta',
      description:
        'Herramientas de Bukijutsu en combate (Ivan, 22-12-2026); cada una gasta 1 acción de personaje, menos soltar o coger el hilo. «atar»: deja preparada un arma con hilo metálico, sello explosivo o bomba de humo (arma y herramienta; varias, separadas por comas) para lanzarla después sin pagar la acción de atar (con Kōgu No Ketsugō no gasta). Unir sello explosivo e hilo metálico a la misma arma cuesta las 3 acciones del turno, también con esa especialidad (1 acción con Shunkan Riyō, y el motor gasta dos de cada uno; si no le llegan, las 3); un NPC que la tenga ya las trae hechas y el PJ lo dice al empezar el combate («lleva preparado» en el estado). Sobre un arma clavada o un sello explosivo colocado suelto (BUKI003R) (numero, el n.º que sale en el escenario): «detonar» la suya con sello, desde el turno siguiente a clavarse, o soltar las hojas de su Kunai Granada con el hilo; «tirar_hilo», si lleva hilo que llegue: vuelve en línea recta a su mano y es un ataque contra quien esté en medio; «soltar_hilo»: deja la punta del hilo clavada donde está, y «coger_hilo», a 2 m o menos de ella, la vuelve a llevar; no gastan nada y el jugador lo elige en la app o escribiéndolo. «recoger», a 2 m o menos, también la de un rival. «olfatear»: un Ninken (personaje) memoriza el olor de «objetivo» para seguir su rastro, si su dueño tiene Yoshi No Ko; en combate gasta su acción, y vale tenerlo a 2 m, un arma suya a 2 m o haberlo mordido. «herramienta»: solo si lleva encima una muestra (ropa, sangre u otro objeto suyo) que ya haya salido en la historia. Fuera de combate no gasta nada. Dura la misión. «marcar»: el Ninken (personaje) de quien tenga Shuryō Mark gasta su acción y marca a todos los rivales que vea en su radio, sin objetivo. «chasquido»: el Sarutobi con Katon enciende su nube de ceniza (Haisekishō), sin numero. «botiquin» y «analgesico»: pide el turno entero (3 acciones; 1 con Shunkan Riyō y dos usos), sin estar entablado ni con un ataque encima, en él o en «objetivo» a 2 m. «para»: con el botiquín, vida, salud, velocidad o sangrado; con los analgésicos, salud, velocidad, tenketsu o sigilo (a cambio de una Infección que baja sola). El motor aplica todo: lo que diga que pilla a alguien se resuelve con resolver_ataque contra cada uno, con su reacción. Si el jugador lo eligió en las ventanas del turno, sale en su plan: hazlo tal cual.',
      input_schema: esquema(
        {
          accion: { type: 'string', enum: ['atar', 'detonar', 'tirar_hilo', 'soltar_hilo', 'coger_hilo', 'recoger', 'chasquido', 'botiquin', 'analgesico', 'pildora', 'olfatear', 'marcar'] },
          personaje: { type: 'string' },
          numero: { type: 'integer' },
          arma: { type: 'string' },
          herramienta: { type: 'string' },
          para: { type: 'string', enum: ['vida', 'salud', 'velocidad', 'sangrado', 'tenketsu', 'sigilo'] },
          objetivo: { type: 'string' },
          segundo: { type: 'integer', description: 'Si espera: el segundo del turno (1 a 3) en que lo hace, como en usar_tecnica. Sin esto, su siguiente acción.' },
        },
        ['accion', 'personaje'],
      ),
      strict: false,
    },
    async ejecutar(e) {
      const d = (e ?? {}) as Record<string, unknown>;
      if (d.accion === 'olfatear' && !combateDe(ctx)) return olfatearSinCombate(ctx, d);
      const c = enCombate(ctx);
      const p = participante(c, d.personaje, 'personaje');
      const cierre = await antesDeDeclarar(ctx, c, p, false, 'BUKI003R');
      // Desde donde esté en ese segundo (segundos.ts del motor).
      const pedido = (d.accion === 'marcar' ? segundoDelPlan(c, ID_MARCAR, p.nombre) : undefined) ?? (d.accion === 'olfatear' && typeof d.objetivo === 'string' ? segundoDelPlan(c, idDeOlfatear(participante(c, d.objetivo, 'objetivo').nombre), p.nombre) : undefined) ?? (p.esPJ && typeof d.numero === 'number' ? segundoDelPlan(c, idDeClavada(String(d.accion), d.numero)) : undefined) ?? (typeof d.segundo === 'number' ? d.segundo : 0);
      // Soltar o coger el hilo no gasta acción: no deja pasar ninguna.
      const espera = d.accion === 'soltar_hilo' || d.accion === 'coger_hilo' ? { deshacer: () => {} } : esperarHasta(c, p, pedido);
      if ('motivo' in espera) throw new ErrorHerramienta(espera.motivo);
      const volver = ponerEnSuSitio(c, p, Math.min(3, Math.max(pedido, c.segundo ?? 1, (quienGasta(c, p).acciones ?? 0) + 1)));
      try {
      const catalogo = await catalogoDeUso(ctx.rutaDocs!);
      const comprador = p.esPJ ? await compradorDe(ficha(ctx) as unknown as Parameters<typeof compradorDe>[0], ctx.rutaDocs!) : null;
      let r: { motivo: string } | { resumen: string };
      if (d.accion === 'atar') {
        const pedida = buscarArma(catalogo, texto(d.arma, 'arma'), { clan: clanDe(p.nombre), especialidades: p.especialidades ?? [] });
        const arma = pedida && comprador ? vuelve(comprador, pedida) : pedida;
        const hs = texto(d.herramienta, 'herramienta').split(/,| y /).map((x) => buscarObjeto(catalogo, x.trim()));
        if (!arma || arma.categoria === 'herramientas') throw new ErrorHerramienta('«arma» es un arma de objetos.md.');
        if (!hs.every((h) => h && seAta(h.nombre))) throw new ErrorHerramienta('«herramienta» es Hilo metálico, Sello explosivo o Bomba de humo.');
        for (const o of [arma, ...hs.map((h) => h!)]) if (comprador && !unidadesDe(comprador.inventario, o.nombre)) throw new ErrorHerramienta(`El PJ no lleva ${o.nombre}.`);
        const atado = atar(p, arma.nombre === 'Arco y Flechas' ? 'Flecha' : arma.nombre, hs.map((h) => h!.nombre), comprador ? (h) => unidadesDe(comprador.inventario, h) : undefined);
        r = atado;
        // Shunkan Riyō (BUKI301E): lo que gasta de más, ya; lo que va atado, al lanzarla.
        if (comprador && 'dobles' in atado && atado.dobles.length) await guardarInventario(ctx, ficha(ctx), atado.dobles.reduce((inv, h) => gastarUnidades(inv, h, 1), comprador.inventario));
      } else if (d.accion === 'botiquin' || d.accion === 'analgesico' || d.accion === 'pildora') {
        const objeto = objetoDeRemedio(d.accion);
        const o = d.objetivo === undefined ? p : participante(c, d.objetivo, 'objetivo');
        const usa = buscarObjeto(catalogo, objeto)!;
        const de = (n: number) => ({ tecnica: 'BUKI003R', objetos: Array(n).fill(usa), reaccion: false });
        // Un NPC lleva lo que le cabe (armas-turno.ts).
        const usos = comprador ? unidadesDe(comprador.inventario, objeto) : motivoArmas(p, de(2)) ? (motivoArmas(p, de(1)) ? 0 : 1) : 2;
        const hecho = usarRemedio(c, p, o, d.accion, texto(d.para, 'para'), usos);
        r = hecho;
        if ('gastados' in hecho) {
          if (comprador) await guardarInventario(ctx, ficha(ctx), gastarUnidades(comprador.inventario, objeto, hecho.gastados));
          else usarArmas(p, de(hecho.gastados));
        }
      } else if (d.accion === 'olfatear') {
        const dueño = p.invocador ? participante(c, p.invocador, 'personaje') : p;
        if (dueño.esPJ && !tieneYoshi(ctx)) throw new ErrorHerramienta(SIN_YOSHI);
        r = olfatear(c, p, participante(c, d.objetivo, 'objetivo'), typeof d.herramienta === 'string' && d.herramienta.trim() ? d.herramienta.trim() : undefined);
      } else if (d.accion === 'marcar') {
        r = marcar(c, p);
      } else if (d.accion === 'chasquido') {
        r = chasquido(c, p, ctx.respuesta?.id);
      } else {
        if (typeof d.numero !== 'number') throw new ErrorHerramienta('Pasa «numero»: qué arma clavada.');
        const id = ctx.respuesta?.id;
        if (d.accion === 'detonar') r = detonarClavada(c, p, d.numero, id);
        else if (d.accion === 'tirar_hilo' || d.accion === 'recoger') {
          // Lo que recupera vuelve al inventario del PJ; si no le cabe, no llega a cogerlo.
          const k = (c.clavadas ?? []).find((x) => x.id === d.numero);
          const despues = comprador && k ? devolverArma(catalogo, comprador, k.nombre) : comprador;
          if (typeof despues === 'string') throw new ErrorHerramienta(`${despues} no le cabe al PJ (normas 15.1): tiene que dejar algo antes.`);
          r = d.accion === 'recoger' ? recogerClavada(c, p, d.numero) : tirarDelHilo(c, p, d.numero, id);
          if (!('motivo' in r) && despues) await guardarInventario(ctx, ficha(ctx), despues.inventario);
        } else if (d.accion === 'soltar_hilo' || d.accion === 'coger_hilo') r = soltarHilo(c, p, d.numero, d.accion === 'soltar_hilo');
        else throw new ErrorHerramienta('«accion» es atar, detonar, tirar_hilo, soltar_hilo, coger_hilo, recoger, chasquido, botiquin, analgesico, pildora, olfatear o marcar.');
      }
      if ('motivo' in r) throw new ErrorHerramienta(r.motivo);
      return { ...(cierre ? { turnoCerrado: cierre } : {}), resumen: r.resumen };
      } catch (error) {
        espera.deshacer();
        throw error;
      } finally {
        volver();
        await guardarCombate(ctx, c);
      }
    },
  };

  const terminar: Herramienta = {
    definicion: {
      name: 'terminar_combate',
      description:
        'Termina el combate por rendición, pacto o tregua, o cuando la escena lo acaba sin que un bando caiga (si todo un bando cae o huye, el motor lo termina solo al cerrar el turno). Normas 13.10: los PV y el Chakra se quedan como están; el Sangrado y la Lesión del PJ siguen (también en el siguiente combate de la misión) hasta que lo traten (cambiar_vida_chakra con tratamiento) o termine la misión. Al terminar no se recupera nada: una noche de descanso (pasar_dias) recupera PV y Chakra. Los rivales que vuelvan a luchar en esta misión entran como han quedado.',
      input_schema: esquema({ motivo: { type: 'string' } }),
      strict: true,
    },
    async ejecutar() {
      const c = enCombate(ctx);
      const r = await acabarCombate(ctx, c);
      if (ctx.respuesta) ctx.respuesta.cerrado = true;
      return { terminado: true, estadoFinal: r.estadoFinal, ...(r.secuelasPJ ? { secuelasPJ: r.secuelasPJ } : {}), ...(r.armas ? { armasRecuperadas: r.armas } : {}) };
    },
  };

  const tamano: Herramienta = {
    definicion: {
      name: 'cambiar_tamano',
      description:
        'Un participante pasa a Gigante o Diminuto (normas 14) porque una técnica lo dice, o vuelve a su tamaño («normal») cuando termina. El motor aplica los números: Gigante, +5 a las estadísticas de cuerpo, +1 a todos los modificadores, Escudo [FUE+CCK] que para el daño y se rellena cada turno, y no esquiva ofensivas de no gigantes; Diminuto, +5 Sigilo y −5 al resto, +1 MDES y MINT, −1 MFUE y MCCK, daño al 50 %, Esquiva sin cooldown y no bloquea a no diminutos. Chō Harite, Tate Eboshi, Sōtōrō, Raijinga y los jefes de invocación grandes ya lo ponen y lo quitan solos: con ellos no la uses.',
      input_schema: esquema({ participante: { type: 'string' }, tamano: { type: 'string', enum: ['gigante', 'diminuto', 'normal'] } }),
      strict: true,
    },
    async ejecutar(e) {
      const c = enCombate(ctx);
      const d = (e ?? {}) as Record<string, unknown>;
      const p = participante(c, d.participante, 'participante');
      if (d.tamano !== 'gigante' && d.tamano !== 'diminuto' && d.tamano !== 'normal') throw new ErrorHerramienta('«tamano» debe ser gigante, diminuto o normal');
      if (p.gigante) throw new ErrorHerramienta(`${p.nombre} es Gigante por una técnica que mantiene: vuelve a su tamaño al desactivarla (desactivar_tecnica).`);
      cambiarTamano(p, d.tamano === 'normal' ? null : d.tamano);
      await guardarCombate(ctx, c);
      return { estado: estadoCombate(c) };
    },
  };

  const entablar: Herramienta = {
    definicion: {
      name: 'entablar_taijutsu',
      description:
        'Entablar Taijutsu (normas 13.5). «resolver»: los dos han lanzado ya su maniobra con usar_tecnica o tecnica_npc (Golpe Rápido TAIJ001R, Golpe Fuerte TAIJ002R o Agarre TAIJ003R, con sus mejoras), elegida sin saber la del otro. El motor compara: comparativa de la maniobra, +[MFUEx1] a quien vence en el piedra, papel o tijera y a quien ganó el anterior con Agarre; con la misma maniobra, Golpe Rápido y Golpe Fuerte comparan el daño. Quien gana aplica su Taijutsu sin esquiva ni bloqueo; empate, se anulan. Dentro del entablado las maniobras no gastan cooldown. tecnicasA/tecnicasB: IDs de otras técnicas que suben la comparativa de ese lado (por ejemplo Uke Nagashi, TAIJ101E); [] si ninguna. «romper»: a se aleja; los dos pasan 1 turno sin poder entablar (b se ignora). Quien está agarrado no puede romperlo ni alejarse. Distancia (Ivan, 20-12-2026): se mide al resolver, después de la reacción del otro (si se aleja, con mover, antes): «a» es quien entabla y llega hasta lo que avanza en un segundo (Velocidad/2, como poco 2 m); si está más lejos, falla; si llega, se pone a 1 m. Si luego uno se aleja más de lo que el otro avanza en un segundo, mover rompe el entablado solo.',
      input_schema: esquema({
        accion: { type: 'string', enum: ['resolver', 'romper'] },
        a: { type: 'string' },
        b: { type: 'string' },
        tecnicasA: { type: 'array', items: { type: 'string' } },
        tecnicasB: { type: 'array', items: { type: 'string' } },
      }),
      strict: true,
    },
    async ejecutar(e) {
      const c = enCombate(ctx);
      const d = (e ?? {}) as Record<string, unknown>;
      if (d.accion === 'romper') {
        const r = romperEntablado(c, texto(d.a, 'a'));
        if ('motivo' in r) throw new ErrorHerramienta(r.motivo);
        await guardarCombate(ctx, c);
        return { ...r, estado: estadoCombate(c) };
      }
      if (d.accion !== 'resolver') throw new ErrorHerramienta('«accion» debe ser «resolver» o «romper»');
      const a = participante(c, d.a, 'a');
      const b = participante(c, d.b, 'b');
      const extra = async (p: Participante, ids: unknown) => {
        let suma = 0;
        for (const id of Array.isArray(ids) ? ids : []) {
          if (typeof id !== 'string' || !id.trim()) continue;
          if (!ctx.rutaDocs) throw new ErrorHerramienta('No se pueden leer los documentos de técnicas');
          const t = await tecnicaParaUso(ctx.rutaDocs, id);
          if ('motivo' in t) throw new ErrorHerramienta(t.motivo);
          const v = efectosDe(t.efecto, atributosEnCombate(p), numeroDeNivel(t.datos.nivel))
            .filter((x) => x.valor !== null && /comparativa/i.test(x.tipo) && !/control/i.test(x.tipo))
            .reduce((s2, x) => s2 + x.valor!, 0);
          if (v <= 0) throw new ErrorHerramienta(`${t.tecnica.nombre} (${t.tecnica.id}) no sube la comparativa en Entablar Taijutsu.`);
          suma += v;
        }
        return suma;
      };
      // El turno por segundos ya las ha resuelto: entablarlas otra vez repetiría el golpe.
      if (c.enCurso && !c.enCurso.atascado && c.planPJ?.jugado) throw new ErrorHerramienta('Este turno ya se ha jugado, golpes incluidos: cuéntalo como dice <combate>. Si se entabla, es con las maniobras del turno siguiente.');
      const suma = { a: await extra(a, d.tecnicasA), b: await extra(b, d.tecnicasB) };
      if (!c.pendientes?.some((x) => esperaAlJugador(c, x, ctx.respuesta?.id))) avanzar(c);
      const r = entablarTaijutsu(c, a.nombre, b.nombre, suma);
      if ('motivo' in r) throw new ErrorHerramienta(r.motivo);
      // Las dos maniobras quedan resueltas (turnos por el motor).
      for (const [x, y] of [[a, b], [b, a]] as const) {
        const pend = pendienteDe(c, x);
        if (pend && !pend.resueltoContra.includes(y.nombre)) pend.resueltoContra.push(y.nombre);
      }
      avanzar(c);
      const pasa = loHecho(c);
      await guardarCombate(ctx, c);
      return { ...r, ...(pasa.length ? { ademas: pasa.join(' ') } : {}), estado: estadoCombate(c) };
    },
  };

  const senjutsu: Herramienta = {
    definicion: {
      name: 'senjutsu',
      description:
        'Senjutsu en combate (normas 10.1), para quien lo tiene. accion: «meditar» (inmóvil y con los ojos cerrados: +1 punto de chakra natural, el doble en la Ciudad de Invocación con ciudad true; con Bunshin Meisō, clones = cuántos Kage Bunshin salen a meditar, hasta 3: reúnen 1 punto por turno y se lo dan al deshacerse, con invocacion «desinvocar» o si los destruyen; con más de 10 puntos, estatua); «convertir» (una vez por turno, 50 de Chakra → 1 punto); «entrar_inicial», «entrar_imperfecto», «entrar_perfecto» (hacen falta 3, 5 o 10 puntos; Imperfecto +5 y Perfecto +10 a las estadísticas de cuerpo; el Perfecto gasta 5 puntos al final de cada turno); «salir» (no con más de 7 puntos en Inicial o Imperfecto); «recargar» (1 punto → 25 de Chakra en la reserva del modo: 100, 200 o 300; las técnicas la gastan antes que el Chakra); «potenciar» (1 punto → +[MCCKx2] de Daño a la última técnica lanzada, antes de resolver_ataque). Los Senpō exigen un Modo Sennin.',
      input_schema: esquema(
        {
          participante: { type: 'string' },
          accion: { type: 'string', enum: ['meditar', 'convertir', 'entrar_inicial', 'entrar_imperfecto', 'entrar_perfecto', 'salir', 'recargar', 'potenciar'] },
          ciudad: { type: 'boolean' },
          clones: { type: 'integer' },
        },
        ['participante', 'accion'],
      ),
      strict: false,
    },
    async ejecutar(e) {
      const c = enCombate(ctx);
      const d = (e ?? {}) as Record<string, unknown>;
      const p = participante(c, d.participante, 'participante');
      const acc = String(d.accion ?? '');
      const accion: AccionSenjutsu | null =
        acc === 'meditar'
          ? { tipo: 'meditar', ciudad: d.ciudad === true, clones: typeof d.clones === 'number' ? d.clones : 0 }
          : acc.startsWith('entrar_')
            ? { tipo: 'entrar', modo: acc.slice(7) as ModoSennin }
            : ['convertir', 'salir', 'recargar', 'potenciar'].includes(acc)
              ? ({ tipo: acc } as AccionSenjutsu)
              : null;
      if (!accion || (accion.tipo === 'entrar' && !['inicial', 'imperfecto', 'perfecto'].includes(accion.modo))) throw new ErrorHerramienta('«accion» no válida');
      const r = accionSenjutsu(p, accion, c);
      if ('motivo' in r) throw new ErrorHerramienta(r.motivo);
      await guardarCombate(ctx, c);
      return { resumen: r.resumen, estado: estadoCombate(c) };
    },
  };

  const situacion: Herramienta = {
    definicion: {
      name: 'huir_o_respirar',
      description:
        'accion «huir»: un participante declara que huye (normas 13.10; cuenta como acción). El motor compara su Velocidad con la de sus perseguidores y, al cerrar el turno, si sigue siendo más rápido que todos, escapa (si es el PJ, el combate termina). Quien tiene Nunca Eludir no puede. accion «sin_aire»: empieza a aguantar la respiración (bajo el agua, en una nube de veneno; 13.1): aguanta 3 turnos y desde el 4.º pierde el 10 % de su Vida máxima por turno, que el motor cobra al cerrar el turno. accion «respira»: vuelve a respirar. «sale_de_llamas» / «entra_en_llamas»: sale o entra en una zona en llamas (Enryūka); quien sigue dentro al cerrar el turno recibe la Quemadura. «romper_encierro»: quien está encerrado en la carne de Gamaguchi Shibari golpea la carne con la ofensiva que acaba de lanzar (usar_tecnica o tecnica_npc, sin resolver_ataque): su Daño resta a la Resistencia y, a 0, sale. «limpiar_baba»: se quita la baba corrosiva de Fushoku-Sei Suraimu antes de que vuelva a dañarle; tiene que estar en agua del escenario, o él o alguien de su bando haber lanzado este turno un Suiton o un Fuuton.',
      input_schema: esquema({ participante: { type: 'string' }, accion: { type: 'string', enum: ['huir', 'sin_aire', 'respira', 'sale_de_llamas', 'entra_en_llamas', 'romper_encierro', 'limpiar_baba'] } }),
      strict: false,
    },
    async ejecutar(e) {
      const c = enCombate(ctx);
      const d = (e ?? {}) as Record<string, unknown>;
      const p = participante(c, d.participante, 'participante');
      let resumen: string;
      if (d.accion === 'huir') {
        const r = intentarHuir(p, c, p.esPJ ? rasgosDe(ctx.partida.ficha?.datos) : (p.rasgos ?? []));
        if ('motivo' in r) throw new ErrorHerramienta(r.motivo);
        const m = gastarAccion(p);
        if (m) throw new ErrorHerramienta(m);
        resumen = r.resumen;
      } else if (d.accion === 'sin_aire' || d.accion === 'respira') resumen = cambiarRespiracion(p, d.accion === 'sin_aire');
      else if (d.accion === 'sale_de_llamas' || d.accion === 'entra_en_llamas') {
        const z = c.zonas?.filter((x) => !x.lava).at(-1);
        if (!z) throw new ErrorHerramienta('No hay ninguna zona en llamas.');
        if (z.sitios?.length && p.pos) throw new ErrorHerramienta('Las llamas tienen su sitio en el mapa: el motor quema a quien esté dentro al cerrar el turno. Para salir o entrar, usa mover.');
        const fuera = (z.dentro ?? []).filter((n) => n !== p.nombre);
        z.dentro = d.accion === 'entra_en_llamas' ? [...fuera, p.nombre] : fuera;
        resumen = d.accion === 'entra_en_llamas' ? `${p.nombre} está en las llamas de ${z.tecnica}.` : `${p.nombre} sale de las llamas de ${z.tecnica}.`;
      } else if (d.accion === 'romper_encierro') {
        const r = romperEncierro(c, p);
        if ('motivo' in r) throw new ErrorHerramienta(r.motivo);
        resumen = r.resumen;
      } else if (d.accion === 'limpiar_baba') {
        const r = limpiarBaba(c, p);
        if ('motivo' in r) throw new ErrorHerramienta(r.motivo);
        resumen = r.resumen;
      } else throw new ErrorHerramienta('«accion» debe ser huir, sin_aire, respira, sale_de_llamas, entra_en_llamas, romper_encierro o limpiar_baba');
      await guardarCombate(ctx, c);
      return { resumen };
    },
  };

  const invocacion: Herramienta = {
    definicion: {
      name: 'invocacion',
      description:
        'Invocaciones en combate (tecnicas-invocaciones.md), con el motor. accion «invocar»: el invocador (PJ o NPC con pacto) gasta una acción y el Chakra de invocar; la invocación entra en el combate en su bando y él paga su mantenimiento al cerrar cada turno. Las normales (tamano pequeño, mediano o grande; el mediano y el grande necesitan su mejora de desbloqueo) usan los atributos del invocador y la tabla de su familia: Vida en % de la suya, Velocidad, Sigilo, daño, veneno. mejoras: posiciones (0-5) en la tabla de la rama 1 de su árbol que suman a la invocación (Vida, Resistencia, Daño, Velocidad, veneno, caparazón), con su coste. Si no lo pasas, el PJ usa y paga todas las que tiene compradas (máximo 5); pasa [] solo si el jugador dice que no las paga, o una lista si elige algunas. jefe: el nombre de un jefe (Fukasaku, Katsuyu, Enma…) si el invocador tiene su especialidad: lucha con su propia ficha; antes, decide si acude (no vienen por capricho). Al invocarlo, «tecnicas» dice las únicas que puede lanzar. accion «atacar»: la invocación normal (o el jefe que tenga «golpe») golpea con el daño de su tamaño (gasta una acción del invocador, o del jefe; luego resolver_ataque con la invocación como atacante). El Oso Fantasma de Kuma Kutsemono (INOS102E, con usar_tecnica) tiene «atacar» (zarpazo) y «mordisco». Las técnicas de la invocación (las de su árbol, o las de la ficha del jefe) se lanzan con tecnica_npc usando su nombre: las de la normal gastan las acciones y el Chakra del invocador; el jefe tiene su propio Chakra y sus 3 acciones (sus golpes y técnicas gastan los suyos). accion «abrazo» (Hebi Hime, si está en su ficha): agarra y muerde a un objetivo a menos de 2 m (gasta una acción del invocador; luego resolver_ataque); si llega, queda atrapado: se libera con resistir_control y liberandose (su Fuerza contra el Control de Chakra de ella, +10 por turno) y si no lo logra en 2 turnos cae inconsciente por asfixia (al cerrar el turno). Si cae a 0 de Vida, ella se lo traga y desaparece (lo narras tú). Los seres que crea una técnica de clan (Doki, seres de tinta, bestia y dragón Kujaku, Aokuchinawa) entran solos en el combate al lanzarla; «atacar» con `ataque` les da una orden de las que salen en el estado (gasta la acción de su dueño) y «desinvocar» los retira. accion «caparazon» (tortugas): suma la Resistencia del caparazón. accion «desinvocar»: la retira. Se desinvoca sola a 0 de Vida o si el invocador no puede mantenerla. familia: solo para un NPC sin pacto guardado.',
      input_schema: esquema(
        {
          accion: { type: 'string', enum: ['invocar', 'atacar', 'mordisco', 'abrazo', 'caparazon', 'desinvocar'] },
          invocador: { type: 'string' },
          nombre: { type: 'string', description: 'Nombre de la invocación en el combate (por defecto, el del jefe o «Familia tamaño»).' },
          tamano: { type: 'string', enum: ['pequeño', 'mediano', 'grande'] },
          jefe: { type: 'string' },
          mejoras: { type: 'array', items: { type: 'integer' } },
          familia: { type: 'string' },
          ataque: { type: 'string', description: 'Con «atacar», lo que hace un ser creado por una técnica de clan: una de sus órdenes (takku, kui, ken…).' },
        },
        ['accion'],
      ),
      strict: false,
    },
    async ejecutar(e) {
      const c = enCombate(ctx);
      const d = (e ?? {}) as Record<string, unknown>;
      const accion = String(d.accion ?? '');
      if (accion !== 'invocar') {
        const nombre = texto(d.nombre, 'nombre');
        const quien = participante(c, nombre, 'nombre');
        const ataca = accion === 'atacar' || accion === 'mordisco' || accion === 'abrazo';
        // Seres de técnicas de clan (seres.ts del motor): su orden va en `ataque`; la que protege es una reacción.
        const deSer = accion === 'atacar' && !!quien.invocacion?.ser;
        const orden = typeof d.ataque === 'string' ? d.ataque : undefined;
        const escudo = deSer && esOrdenDeEscudo(quien, orden);
        if (ataca) await antesDeDeclarar(ctx, c, quien, escudo, 'INVOCACION');
        const r = deSer ? ordenarASer(c, nombre, orden) : accion === 'atacar' ? golpeDeInvocacion(c, nombre) : accion === 'mordisco' ? golpeDeInvocacion(c, nombre, 'mordisco') : accion === 'abrazo' ? abrazoDeInvocacion(c, nombre) : accion === 'caparazon' ? caparazonDeInvocacion(c, nombre) : accion === 'desinvocar' ? desinvocar(c, nombre) : { motivo: '«accion» debe ser invocar, atacar, mordisco, abrazo, caparazon o desinvocar' };
        if ('motivo' in r) throw new ErrorHerramienta(r.motivo);
        if (ataca) despuesDeDeclarar(ctx, c, quien, escudo);
        await guardarCombate(ctx, c);
        return { resumen: r.resumen, estado: estadoCombate(c) };
      }
      if (!ctx.rutaDocs) throw new ErrorHerramienta('No se pueden leer los documentos de técnicas');
      const inv = participante(c, d.invocador ?? 'PJ', 'invocador');
      const sellos = motivoSellos(inv, { id: INVOCAR, naturaleza: 'Ninjutsu' }, [], c.turno);
      if (sellos) throw new ErrorHerramienta(sellos);
      await antesDeDeclarar(ctx, c, inv, false, 'INVOCAR');
      const familias = await familiasDeInvocacion(ctx.rutaDocs);
      const claveFamilia = inv.pacto ?? (inv.esPJ ? null : typeof d.familia === 'string' ? d.familia : null);
      if (!claveFamilia) throw new ErrorHerramienta(inv.esPJ ? 'El PJ no tiene pacto de invocación.' : `${inv.nombre} no tiene pacto guardado: pasa su «familia».`);
      const fam = buscarFamilia(familias, claveFamilia);
      if (!fam) throw new ErrorHerramienta(`No hay ninguna familia «${claveFamilia}». Son: ${familias.map((x) => x.nombre).join(', ')}.`);
      const datosPJ = ctx.partida.ficha?.datos;
      if (typeof d.jefe === 'string' && d.jefe.trim()) {
        const n = d.jefe.trim().toLowerCase();
        const j = fam.jefes.find((x) => x.nombre.toLowerCase().includes(n) || n.includes(x.nombre.toLowerCase()));
        if (!j) throw new ErrorHerramienta(`${fam.nombre} no tiene ese jefe. Tiene: ${fam.jefes.map((x) => x.nombre).join(', ')}.`);
        if (inv.esPJ) {
          const t = await tecnicaParaUso(ctx.rutaDocs, j.id);
          if ('motivo' in t) throw new ErrorHerramienta(t.motivo);
          const ok = comprobarEnFicha(datosPJ, t, []);
          if ('motivo' in ok) throw new ErrorHerramienta(ok.motivo);
        }
        const ficha = await fichaDeJefe(ctx.rutaDocs, j.nombre);
        if (!ficha) throw new ErrorHerramienta(`No encuentro la ficha de ${j.nombre} en personajes-del-mundo.md.`);
        const r = invocar(c, inv.nombre, typeof d.nombre === 'string' && d.nombre.trim() ? d.nombre.trim() : ficha.nombre, {
          jefe: ficha,
          familia: fam.nombre,
          coste: j.coste,
          porTurno: j.porTurno,
          especialidades: await especialidadesDeJefe(ctx.rutaDocs, ficha),
          // «Además de los ataques de un gato grande»: el golpe grande de su familia con los atributos del jefe.
          ...(ficha.golpeGrande ? { golpe: calcularInvocacion(fam, 'grande', { atributos: ficha.atributos, cuerpo: ficha.cuerpo, vidaMax: 0 }, sumarBonos([])).golpe } : {}),
        });
        if ('motivo' in r) throw new ErrorHerramienta(r.motivo);
        await guardarCombate(ctx, c);
        const golpe = r.invocacion.invocacion!.golpe;
        return {
          resumen: r.resumen,
          arboles: ficha.arboles,
          tecnicas: (await tecnicasDeJefe(ctx.rutaDocs, r.invocacion.invocacion!, ficha)).map((x) => `${x.nombre} (${x.id})`),
          ...(golpe ? { golpe: golpe.map((x) => `${x.valor} ${x.tipo}`).join(', ') } : {}),
          estado: estadoCombate(c),
        };
      }
      const tamano = (typeof d.tamano === 'string' && TAMANOS_INVOCACION.includes(d.tamano as TamanoInvocacion) ? d.tamano : 'pequeño') as TamanoInvocacion;
      const rama = await tecnicaParaUso(ctx.rutaDocs, `IN${fam.codigo}001R`);
      if ('motivo' in rama) throw new ErrorHerramienta(rama.motivo);
      const atr = atributosEnCombate(inv);
      // Ivan (14-12-2026): si el jugador no dice nada, el PJ usa (y paga) todas las mejoras
      // que tiene compradas y suman a la invocación (como mucho 5); puede decidir no pagarlas.
      const indices = Array.isArray(d.mejoras)
        ? d.mejoras.filter((x): x is number => Number.isInteger(x))
        : inv.esPJ
          ? rama.mejorasRama
              .filter((m) => bonoDeMejora(m.efecto, atr) && !('motivo' in comprobarEnFicha(datosPJ, rama, [m.indice])))
              .map((m) => m.indice)
              .slice(0, 5)
          : [];
      if (indices.length > 5) throw new ErrorHerramienta('Como mucho 5 mejoras (normas 10).');
      const bonos = [];
      let costeMejoras = 0;
      for (const i of indices) {
        const m = rama.mejorasRama[i];
        if (!m) throw new ErrorHerramienta(`La rama 1 de ${fam.nombre} tiene las mejoras 0 a ${rama.mejorasRama.length - 1}.`);
        const b = bonoDeMejora(m.efecto, atr);
        if (!b) throw new ErrorHerramienta(`«${m.nombre}» no suma a la invocación (${m.efecto}).`);
        bonos.push(b);
        costeMejoras += Number(/\d+/.exec(m.coste)?.[0] ?? 0);
      }
      if (inv.esPJ) {
        // Tamaño: hace falta su mejora de desbloqueo; las mejoras, compradas.
        const desbloqueo = rama.mejorasRama.find((m) => tamanoQueDesbloquea(m.efecto) === tamano);
        const pedidas = [...indices, ...(tamano !== 'pequeño' && desbloqueo ? [desbloqueo.indice] : [])];
        const ok = comprobarEnFicha(datosPJ, rama, pedidas);
        if ('motivo' in ok) throw new ErrorHerramienta(tamano !== 'pequeño' && desbloqueo && /no tiene/.test(ok.motivo) ? `${ok.motivo} Para el tamaño ${tamano} hace falta «${desbloqueo.nombre}».` : ok.motivo);
      }
      const calc = calcularInvocacion(fam, tamano, { atributos: inv.atributos, cuerpo: inv.cuerpo, vidaMax: inv.vidaMax }, sumarBonos(bonos));
      calc.coste += costeMejoras;
      const nombre = typeof d.nombre === 'string' && d.nombre.trim() ? d.nombre.trim() : `${fam.nombre} ${tamano}`;
      const r = invocar(c, inv.nombre, nombre, { normal: calc });
      if ('motivo' in r) throw new ErrorHerramienta(r.motivo);
      await guardarCombate(ctx, c);
      return {
        resumen: r.resumen,
        golpe: calc.golpe.map((x) => `${x.valor} ${x.tipo}`).join(', '),
        acciones: fam.tamanos[tamano].acciones,
        estado: estadoCombate(c),
      };
    },
  };

  return [empezar, ataque, curacion, resistencia, sigilo, desactivar, regenerar, concentra, tamano, entablar, escena, escenario, moverse, trampa, herramienta, terminar, senjutsu, situacion, invocacion];
}

/** Normas 10.1: el PJ tiene Senjutsu si aprendió su árbol («Senjutsu (Gama)»). */
function tieneSenjutsuPJ(datos: unknown): boolean {
  const arboles = ((datos ?? {}) as { arboles?: unknown }).arboles;
  return Array.isArray(arboles) && arboles.some((a) => /^senjutsu/i.test(String((a as { nombre?: unknown })?.nombre ?? '')));
}

/** Pacto del PJ: la familia de su árbol de invocación. */
function pactoDelPJ(datos: unknown): string | null {
  const arboles = ((datos ?? {}) as { arboles?: unknown }).arboles;
  if (!Array.isArray(arboles)) return null;
  const a = arboles.find((x) => (x as { documento?: unknown })?.documento === 'tecnicas-invocaciones') as { arbol?: unknown; nombre?: unknown } | undefined;
  const n = a && (typeof a.arbol === 'string' ? a.arbol : typeof a.nombre === 'string' ? a.nombre : null);
  return n || null;
}

let familiasCache: { ruta: string; familias: FamiliaInvocacion[] } | null = null;
async function familiasDeInvocacion(rutaDocs: string): Promise<FamiliaInvocacion[]> {
  if (familiasCache?.ruta !== rutaDocs) familiasCache = { ruta: rutaDocs, familias: leerFamilias(await leerDoc(rutaDocs, 'tecnicas-invocaciones.md')) };
  return familiasCache.familias;
}

