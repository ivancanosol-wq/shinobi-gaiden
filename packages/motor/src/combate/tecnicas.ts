/** Combate: tecnicas (parte de combate.ts, dividido por mecánica el 19-12-2026). */
import { sacarReina } from "./reina.js";
import { usarVasija } from "./vasija.js";
import { lanzarRinkaichu } from "./rinkaichu.js";
import { soltarExplorador } from "./explorador.js";
import { matarConSuArea, prepararEnjambres } from "./kikaichu.js";
import { motivoGirando, puedeDejarDeGirar, retomarTsuga } from "./tsuga.js";
import { abrirCampo, declararIlusion, esGenjutsu, esIlusion, kaiAOtros, sumarALaIlusion } from "./ilusiones.js";
import { apuntarCreada, reforzarArmas } from "./armas-creadas.js";
import { TSUGA, enfriarShikyaku, esPosturaAnimal, morder, POSTURA_HUMANA, SHIKYAKU, motivoCuatroPatas, prepararShikyaku, prepararSotoro, prepararTsuga, prepararYoshi, usarNinken, vaFundido } from "./ninken.js";
import { esArmadura, ponerArmadura, quitarArmadura } from "./armaduras.js";
import { masEsquiva, prepararZigzag, sumarEsquiva, quemarseConCadenas, sumarBrazos } from "./efectos-texto.js";
import { motivoSinVoz } from "./alterados.js";
import { SHUNPO, ajustarRyoiki, prepararShunpo } from "./yuki.js";
import { dejarDeSerGigante, esPalma, hacerseGigante } from "./gigante.js";
import { echarAVolar, quitarVolando } from "./vuelo.js";
import { motivoOlvidada } from "./cuerpo-ajeno.js";
import { crearSeres, motivoSoloArbol } from "./seres.js";
import { aliadosDeTecnica, avisoDeTenrou, cederEnergia, lanzarDeClanNPC, resucitarConTensei } from "./clanes-npc.js";
import { cambiarTerreno } from "./terreno.js";
import { frenarConLlamas, prepararAterrizaje } from "./huecos.js";
import { hacerseArena } from "./arena.js";
import { HIRU_TO_YORU, lanzarBola } from "./cielo.js";
import { avisoDeSalto } from "./desplazar.js";
import { YOROI, cuidarYoroi, usarSatetsu } from "./satetsu.js";
import { ESFERA, crearEsfera } from "./agua.js";
import { dejarAgua } from "./fuentes.js";
import { crearDragones } from "./dragones.js";
import { crearOla } from "./ola.js";
import { ajustarClima, aplicarClima, cambiarClima, enTempestad } from "./clima.js";
import { CENIZA, HONO, crearCeniza, prestarCeniza, vientoYCeniza } from "./ceniza.js";
import { DOKA, aplicarMaterial, evadirComoPapel, esOrdenDelTerreno, turnoDelTerreno } from "./materiales.js";
import { dentroDelContorno } from "./electricidad.js";
import { apuntarKorin, distanciaEntre, quedarseQuieto } from "./posiciones.js";
import { prepararSelloDeSangre } from "./sangre.js";
import { crearSuelo } from "./suelos.js";
import { repartirBabosas } from "./babosas.js";
import { cubrirDeVeneno } from "./venenos.js";
import { cargarBolas } from "./aceite.js";
import { romperDeLejos } from "./concentrado.js";
import { borrarImagenes, crearClones } from "./clones.js";
import { seRepara } from "./terreno.js";
import { crearGases, esShikan, lanzarIdo } from "./gases.js";
import { apuntarLimpieza, crearBaba } from "./babas.js";
import { ponerCascabeles } from "./cascabeles.js";
import { esDeTrampa, meterInsectos } from "./insectos-trampa.js";
import { soltarMurcielagos } from "./murcielagos.js";
import { invocarOsoFantasma } from "./oso-fantasma.js";
import { prepararLlamaradas, sacudirBarreras } from "./aldea.js";
import { lanzarSueltasNPC } from "./sueltas-npc.js";
import { apuntarMostrada, crearCopias } from "./copias.js";
import { lanzarSanpo } from "./sanpo.js";
import { levantarPolvo } from "./polvo.js";
import { usarForja, turnosSinPagar, zarpazos } from "./pactos.js";
import { cargarVeneno, prepararSerpientes } from "./sapos-serpientes.js";
import { TECNICAS_QUE_CORTAN, VARIANTE_QUE_CORTA } from "../cortes.js";
import { calcularChakra, calcularVida, modificador, type Atributos, type Cuerpo } from "../atributos.js";
import { tirarDado, type Aleatorio } from "../dados.js";
import { calcularFormula, efectosDe, type Atr, type EfectoCalculado } from "../pasivas.js";
import { AGARRE, prepararManiobra } from "./maniobras.js";
import { esperaDeTabla, sinEsperaDeTabla } from "../tablas/lector.js";
import { duraDeTabla, toca } from "../tablas/momento.js";
import { DOMINIO, MIMESIS, NAIZAI, amputar, gastarFuentes, lanzarPorLaBoca, motivoBoca, motivoFuentes, yaPorLaBoca } from "./manos.js";
import { reglaEspecialidad, type CondicionEsp, type ReglaEspecialidad } from "../especialidades.js";
import type { DatosInvocacion, InvocacionCalculada, FichaJefe } from "../invocaciones.js";
import { mojarTerreno } from "./hielo.js";
import { hacerseGoma } from "./goma.js";
import { contraataque, ponerManta, prepararContraataques, quitarEfecto, resolverAtaque } from "./ataque.js";
import { UCHI_MAWASHI, ponerEsquiva, prepararKawarimi, prepararUchi, quitarEsquiva } from "./defensas.js";
import { activarInstinto } from "./liberarse.js";
import { ID_BLOQUEO, ID_ESQUIVA, ID_KAWARIMI, ID_POSTURA, type Combate, type Nube, type Participante, type TecnicaLanzada, type Visibilidad } from "./base.js";
import { UMBRAL, quitarTorpeza } from "./comparativas.js";
import { descubrirHilo } from "./herramientas.js";
import { alLanzarPresencia } from "./aturdido.js";
import { ID_CHOQUE, llevarChoque, prepararChoque, reforzarChoque, refuerzaCon } from "./choque.js";
import { MANIOBRAS } from "./entablar.js";
import { acabarChoModo, devolverGordura } from "./gordura.js";
import { BUBUN } from "../bubun.js";
import { ajustarEscena, aplicarEscena, darBonos, hinoiri, resistenciaDe, usarRecursos } from "./medidores.js";
import { DURACION_BONO, aplicarModos, atributosEnCombate, aumentoDeMantenida, buscarParticipante, claseBono, delBandoPJ, esDaño, moverAumento, normal, partesDeMejora, potencialEsquiva, resistenciaBloqueo, sumarBonos, valorDe } from "./preparar.js";
import { segundoDe } from "./segundos.js";
import { motivoSinCuerpo, velocidadAlRodar } from "./nikudan.js";
import { comeSinEsperar } from "./shokuji.js";
// ---------------------------------------------------------------------------
// Usar técnicas dentro del combate
// ---------------------------------------------------------------------------

/**
 * Normas 13.1: todo jutsu tiene 1 turno de cooldown; un mantenido entra en
 * cooldown al desactivarlo. Devuelve el motivo si no se puede usar. Con el combate (`c`), el Tsūga que se puede dejar no estorba.
 */
export function motivoCooldown(p: Participante, id: string, c?: Combate): string | null {
  const olvidada = motivoOlvidada(p, id);
  if (olvidada) return olvidada;
  const sinVoz = motivoSinVoz(p, id);
  if (sinVoz) return sinVoz;
  const soloSuyas = motivoSoloArbol(p, id);
  if (soloSuyas) return soloSuyas;
  const cuatroPatas = motivoCuatroPatas(p, id) ?? (c && puedeDejarDeGirar(c, p) ? null : motivoGirando(p, id)) ?? motivoSinCuerpo(p, id);
  if (cuatroPatas) return cuatroPatas;
  // Quien va perdiendo un choque lo refuerza sin esperar (choque.ts).
  if (refuerzaCon(p, id) || comeSinEsperar(p, id)) return null;
  const n = p.cooldowns[id] ?? 0;
  return n > 0 ? `${p.nombre} tiene esa técnica en cooldown (${n} turno${n > 1 ? "s" : ""}, normas 13.1).` : null;
}

// ---------------------------------------------------------------------------
// Especialidades que aplica el motor (especialidades.ts, Ivan 13-12-2026)
// ---------------------------------------------------------------------------

export function reglasDe(p: Participante): { id: string; regla: ReglaEspecialidad }[] {
  return (p.especialidades ?? []).flatMap((id) => {
    const regla = reglaEspecialidad(id);
    return regla ? [{ id, regla }] : [];
  });
}

export const tieneEfecto = (efectos: EfectoCalculado[], tipo: string) => efectos.some((e) => new RegExp(`\\b${tipo}\\b`).test(normal(e.tipo)));

export function cumpleCondicion(p: Participante, t: { id: string; naturaleza: string; efectos: EfectoCalculado[] }, c: CondicionEsp): boolean {
  if (c.ids && !c.ids.includes(t.id)) return false;
  if (c.naturalezas && !c.naturalezas.some((n) => normal(n) === normal(t.naturaleza))) return false;
  if (c.efecto && !tieneEfecto(t.efectos, c.efecto)) return false;
  if (c.mantiene && !c.mantiene.some((id) => p.mantenidas.some((m) => m.id === id))) return false;
  if (c.fueraDeEntablado && p.entablado) return false;
  if (c.enEntablado && !p.entablado) return false;
  return true;
}

/** Suma a la técnica lo que le añaden las especialidades del que la lanza. Devuelve una nota por cada una. */
export function reforzarPorEspecialidades(p: Participante, t: TecnicaLanzada): string[] {
  const notas: string[] = [];
  const atr = atributosEnCombate(p);
  for (const { id, regla } of reglasDe(p)) {
    const a = regla.alLanzar;
    if (!a || !cumpleCondicion(p, t, a.cond)) continue;
    if (a.siFalta && tieneEfecto(t.efectos, a.siFalta)) continue;
    const antes = t.efectos.length;
    if (a.añade) t.efectos.push(...efectosDe(a.añade, atr, t.nivel));
    if (a.duplica) t.efectos.push(...t.efectos.filter((e) => new RegExp(`\\b${a.duplica}\\b`).test(normal(e.tipo))).map((e) => ({ ...e })));
    if (a.dañoPorVelocidad) {
      const v = p.cuerpoActual.velocidad + velocidadAlRodar(p, t);
      if (v > 0) t.efectos.push({ valor: v, tipo: "de Daño" });
    }
    if (t.efectos.length > antes) notas.push(`${id}: ${t.efectos.slice(antes).map((e) => (e.valor === null ? e.tipo : `${e.valor} ${e.tipo}`)).join(", ")}`);
  }
  return notas;
}

/** Lo que suman a la Resistencia de un jutsu Rocoso Sawarabi No Mai y Tsuchi No Bō. */
export const rocosoDe = (p: Participante, t: { id: string; naturaleza: string }): number =>
  reglasDe(p).reduce((s, { regla: { rocoso: r } }) => s + (r && (normal(t.naturaleza) === "doton" || (!!r.clan && t.id.startsWith(r.clan))) ? formulaDe(p, r.formula) : 0), 0);

/** Se la suma a la técnica, si tiene Resistencia. */
function reforzarRocoso(p: Participante, t: TecnicaLanzada): string[] {
  const e = t.efectos.find((x) => x.valor !== null && normal(x.tipo).trim() === "de resistencia");
  const suma = e ? rocosoDe(p, t) : 0;
  if (!e || suma <= 0) return [];
  e.valor! += suma;
  return [`${t.nombre}: +${suma} de Resistencia por Rocoso`];
}

/** «RAIT102E:3» → { id: "RAIT102E", partes: 3 }. */
export function leerDeclarada(d: string): { id: string; partes: number | null } {
  const [id, n] = d.trim().toUpperCase().split(":");
  const partes = n === undefined ? null : Math.floor(Number(n));
  return { id: id!, partes: Number.isFinite(partes) ? partes : null };
}

/**
 * Comprueba las especialidades que el narrador declara para este uso («con»):
 * que el usuario las tenga, que sean de las que se declaran, que valgan para
 * esta técnica y que no se hayan gastado. Devuelve el motivo si alguna falla.
 */
export function motivoDeclaradas(p: Participante, t: { id: string; naturaleza: string }, con: string[]): string | null {
  for (const d of con) {
    const { id, partes } = leerDeclarada(d);
    const regla = reglaEspecialidad(id)?.alDeclarar;
    if (!regla) return `${id} no es una especialidad que se declare al usar una técnica.`;
    if (!(p.especialidades ?? []).includes(id)) return `${p.nombre} no tiene la especialidad ${id}.`;
    if (!cumpleCondicion(p, { ...t, efectos: [] }, { ...regla.cond, efecto: undefined })) return `${id} no se puede usar con esa técnica${regla.cond.enEntablado ? " (solo en Entablar Taijutsu)" : regla.cond.fueraDeEntablado ? " (solo fuera de Entablar Taijutsu)" : ""}.`;
    const boca = id === DOMINIO ? motivoBoca(p, t) : null;
    if (boca) return boca;
    // Yūkei No Jutsu, con cualquier ilusión; las que van sobre otra especialidad cuentan con ella.
    if (regla.enIlusion && !esIlusion(t) && !con.some((x) => ["YIN101E", "YIN201E"].includes(leerDeclarada(x).id))) return `${id} solo se usa con un genjutsu.`;
    if (regla.frenaCaida && !p.cayendo) return `${id} solo la aplica el motor mientras ${p.nombre} está cayendo.`;
    if (regla.unaVezPorCombate && p.gastadas?.includes(id)) return `${p.nombre} ya usó ${id} en este combate (una vez por combate).`;
    if (regla.partesHasta) {
      const max = Math.max(1, formulaDe(p, regla.partesHasta));
      if (partes === null || partes < 1 || partes > max) return `Con ${id} di en cuántas partes se reparte: «${id}:N», con N de 1 a ${max}.`;
    }
  }
  return motivoFuentes(p, con);
}

/** Alguna especialidad declarada deja repetir la técnica aunque esté en cooldown (Rensoku Dageki). */
export function declaradaIgnoraCooldown(p: Participante, id: string, con: string[]): boolean {
  return con.some((d) => {
    const r = reglaEspecialidad(leerDeclarada(d).id)?.alDeclarar;
    return !!r?.ignoraCooldown && (p.especialidades ?? []).includes(leerDeclarada(d).id) && (!r.cond.ids || r.cond.ids.includes(id));
  });
}

/** Chakra de más de las que se declaran. */
export const costeDeDeclaradas = (con: string[]): number => con.reduce((s, d) => s + (reglaEspecialidad(leerDeclarada(d).id)?.alDeclarar?.coste ?? 0), 0) - (yaPorLaBoca(con) ? reglaEspecialidad(DOMINIO)!.alDeclarar!.coste! : 0);

/** Aplica a la técnica las especialidades declaradas (ya comprobadas con motivoDeclaradas). */
export function aplicarDeclaradas(p: Participante, t: TecnicaLanzada, con: string[]): string[] {
  const notas: string[] = [];
  const atr = atributosEnCombate(p);
  for (const d of con) {
    const { id, partes } = leerDeclarada(d);
    const r = reglaEspecialidad(id)?.alDeclarar;
    if (!r) continue;
    const base = t.dañoBase ?? 0;
    const daño = t.efectos.find((e) => e.valor !== null && normal(e.tipo).trim() === "de dano");
    const cambios: string[] = [];
    if (r.sinDañoBase && daño && base > 0) {
      daño.valor = Math.max(0, daño.valor! - base);
      if (daño.valor === 0) t.efectos.splice(t.efectos.indexOf(daño), 1);
      cambios.push(`sin los ${base} de daño base`);
    }
    if (r.dobleDañoBase && base > 0) {
      if (daño) daño.valor! += base;
      else t.efectos.push({ valor: base, tipo: "de Daño" });
      cambios.push(`+${base} de Daño (daño base doble)`);
    }
    if (r.añade) {
      const nuevos = efectosDe(r.añade, atr, t.nivel);
      t.efectos.push(...nuevos);
      cambios.push(nuevos.map((e) => (e.valor === null ? e.tipo : `${e.valor} ${e.tipo}`)).join(", "));
    }
    if (r.partesHasta && partes && partes > 1) {
      for (const e of t.efectos) if (e.valor !== null && esDaño(e.tipo)) e.valor = Math.floor(e.valor / partes);
      // Cada esfera es un golpe con su parte; la mejora de Daño ya va repartida.
      t.golpes = partes;
      delete t.mejoraDaño;
      cambios.push(`daño repartido en ${partes} partes; llama a resolver_ataque una vez por cada una`);
    }
    if (r.arriba && tieneEfecto(t.efectos, "rafaga")) {
      t.arriba = true;
      cambios.push("el Empuje lo lanza hacia arriba");
    }
    if (id === DOMINIO || id === MIMESIS) cambios.push(lanzarPorLaBoca(p, t, id === DOMINIO ? (partes ?? 0) : 0));
    if (id === NAIZAI) cambios.push(gastarFuentes(p, t, partes ?? 0));
    if (r.frenaCaida) cambios.push(frenarConLlamas(p, t));
    const enSuMente = declararIlusion(p, t, id);
    if (enSuMente) cambios.push(enSuMente);
    if (r.unaVezPorCombate) p.gastadas = [...(p.gastadas ?? []), id];
    notas.push(`${id}: ${cambios.join(", ") || "declarada"}`);
  }
  return notas;
}

/** Técnica que una especialidad del usuario deja sin coste de Chakra ni cooldown (Senju). */
export function gratisPorEspecialidad(p: Participante | undefined, id: string): string | null {
  return p ? (reglasDe(p).find((r) => r.regla.sinCoste?.includes(id))?.id ?? null) : null;
}

/** Valor de una fórmula de especialidad («[MINTx5]») con los atributos del usuario en combate. */
export function formulaDe(p: Participante, f: string): number {
  return calcularFormula(f.replace(/^\[|\]$/g, ""), atributosEnCombate(p)) ?? 0;
}

/**
 * Apunta en el combate una técnica ya pagada: cooldown, mantenida, defensa activa
 * (Esquiva da potencial y nivel; Bloqueo, resistencia) y la deja como la última
 * lanzada, para enfrentarla después con resolverAtaque.
 */
/**
 * Mejoras de estadísticas a otros (patrón 17): «Velocidad y Destreza de Aliados»
 * (Presto), mientras la mantenga, a quienes nombre el narrador o a su bando sin él;
 * y las de una técnica que toma otro (jalea real), a quien la tome y sus turnos.
 */
export function darMejoras(p: Participante, t: TecnicaLanzada, mantiene: boolean, c?: Combate, aliados?: Participante[]): string[] {
  const notas: string[] = [];
  const laToma = !mantiene && t.efectos.some((e) => claseBono(e)?.para === "quien");
  for (const e of t.efectos) {
    if (e.valor === null || e.valor <= 0) continue;
    const deAliados = /^(.+) de aliados$/i.exec(e.tipo.trim())?.[1];
    if (!deAliados && !laToma) continue;
    const aumento = Object.fromEntries(partesDeMejora(deAliados ?? e.tipo, e.valor));
    if (!Object.keys(aumento).length) continue;
    const a = aliados?.length ? aliados : deAliados ? (c?.participantes ?? []).filter((x) => x !== p && delBandoPJ(c!, x) === delBandoPJ(c!, p)) : [p];
    for (const q of a) {
      // La misma técnica otra vez: se renueva, no se suma.
      const previa = q.efectos.find((x) => x.aumento && x.origen === t.id);
      if (previa) {
        quitarEfecto(q, previa);
        q.efectos = q.efectos.filter((x) => x !== previa);
      }
      moverAumento(q, aumento, 1);
      q.efectos.push({ nombre: "Mejora", valor: e.valor, nivel: null, turnos: mantiene ? null : DURACION_BONO[t.id] ?? null, origen: t.id, tecnica: t.nombre, aumento, ...(mantiene ? { de: p.nombre } : {}) });
    }
    if (a.length) notas.push(`${t.nombre}: +${e.valor} ${deAliados ?? e.tipo} para ${a.map((x) => x.nombre).join(", ")}`);
  }
  return notas;
}

/**
 * Sennin Perfecto (SENJ102E; Ivan, 20-12-2026): «x2 al Daño del Senjutsu». En Modo Perfecto,
 * el Daño de sus técnicas de Senjutsu (SENJ y las Senpō, SP**) se dobla: base, mejoras y bonos.
 */
export const ES_SENJUTSU = /^(SENJ|SP[A-Z]{2})\d{3}[A-Z]$/;
export function doblarSenjutsu(p: Participante, t: TecnicaLanzada): string[] {
  if (p.senjutsu?.modo !== "perfecto" || !ES_SENJUTSU.test(t.id.replace(/:.*$/, ""))) return [];
  let antes = 0;
  t.efectos = t.efectos.map((e) => {
    if (e.valor === null || !esDaño(e.tipo)) return e;
    antes += e.valor;
    return { ...e, valor: e.valor * 2 };
  });
  return antes > 0 ? [`Sennin Perfecto: Daño del Senjutsu x2 (${antes} → ${antes * 2})`] : [];
}

export function registrarTecnica(
  p: Participante,
  t: TecnicaLanzada,
  opciones: { porTurno?: number | null; mantener?: boolean; con?: string[]; combate?: Combate; aliados?: Participante[] } = {},
): string[] {
  // Los insectos de una trampa no se mantienen: su coste por turno se paga al saltar (insectos-trampa.ts).
  const alSaltar = esDeTrampa(t.id) ? (opciones.porTurno ?? 0) : 0;
  if (alSaltar) opciones = { ...opciones, porTurno: null };
  if (opciones.mantener) return []; // pagar un turno más no cambia nada más
  if (t.id === ID_CHOQUE) return prepararChoque(p, t);
  if (opciones.combate && refuerzaCon(p, t.id)) return reforzarChoque(opciones.combate, p, t);
  const con = opciones.con ?? [];
  // Usar algo que no es del clan es dejar de girar (tsuga.ts).
  const deja = opciones.combate && motivoGirando(p, t.id) && puedeDejarDeGirar(opciones.combate, p) && desactivarMantenida(p, TSUGA);
  const giro = retomarTsuga(p, t);
  // La postura de Kirisaku se mantiene sin pagar.
  const mantiene = (duraDeTabla(t.id) ? duraDeTabla(t.id) === "Mantenido" : !!opciones.porTurno) || esPosturaAnimal(t.id, t.variante);
  const aliados = aliadosDeTecnica(opciones.combate, p, t, opciones.aliados);
  if (t.id === CENIZA && t.variante === HONO) {
    const da = prestarCeniza(opciones.combate, p, t, opciones.aliados);
    p.ultima = t;
    p.cooldowns[t.id] = 2;
    return da;
  }
  const notas = [
    ...(deja ? [`${p.nombre} deja de girar para usar ${t.nombre}: el Tsūga se acaba`] : []),
    ...avisoDeTenrou(p),
    ...lanzarDeClanNPC(opciones.combate, p, t),
    ...prepararLlamaradas(p, t),
    ...prepararSerpientes(p, t, mantiene),
    ...aplicarEscena(p, t, opciones.combate),
    ...aplicarModos(p, t),
    ...usarRecursos(p, t, mantiene),
    ...aplicarDeclaradas(p, t, con),
    ...prepararManiobra(opciones.combate, p, t, con),
    ...(t.id === ID_KAWARIMI ? prepararKawarimi(p, t) : t.id === UCHI_MAWASHI ? prepararUchi(p, t) : activarInstinto(p, t)),
    ...vientoYCeniza(p, t),
    ...reforzarPorEspecialidades(p, t),
    ...reforzarRocoso(p, t),
    ...usarForja(p, t),
    ...zarpazos(p, t),
    ...sumarBrazos(p, t),
    ...quemarseConCadenas(p, t),
    ...prepararZigzag(p, t),
    ...morder(opciones.combate, p, t),
    ...prepararShikyaku(p, t, opciones.combate?.turno),
    ...prepararSotoro(p, t),
    ...prepararYoshi(opciones.combate, p, t),
    ...prepararTsuga(opciones.combate, p, t),
    ...reforzarArmas(opciones.combate, p, t),
    ...lanzarRinkaichu(opciones.combate, p, t),
    ...prepararEnjambres(p, t),
    ...sumarBonos(p, t, opciones.combate),
    ...matarConSuArea(opciones.combate, p, t),
    ...amputar(p, t, con, mantiene),
    ...aplicarMaterial(p, t, opciones.combate),
    ...evadirComoPapel(p, t),
    ...aplicarClima(opciones.combate, t),
    ...doblarSenjutsu(p, t),
    ...darBonos(p, t, mantiene, opciones.combate, aliados),
    ...darMejoras(p, t, mantiene, opciones.combate, aliados),
    ...prepararContraataques(p, t, mantiene),
    ...ponerManta(p, t),
    ...ponerArmadura(p, t, mantiene),
    ...sumarEsquiva(p, t, mantiene),
    ...hinoiri(opciones.combate, p),
    ...(t.id === CENIZA && (p.pos || t.variante) ? crearCeniza(opciones.combate, p, t) : nubeDeTecnica(opciones.combate, p, t, mantiene)),
    ...levantarPolvo(opciones.combate, p, t),
    ...descubrirHilo(opciones.combate, p, t),
    ...crearClones(opciones.combate, p, t),
    ...alLanzarPresencia(opciones.combate, p, t),
    ...romperDeLejos(opciones.combate, p, t),
    ...lanzarSueltasNPC(opciones.combate, p, t, opciones.aliados),
    ...apuntarKorin(opciones.combate, p, t),
    ...quedarseQuieto(p, t),
    ...prepararSelloDeSangre(p, t),
    ...crearSuelo(opciones.combate, p, t),
    ...crearBaba(opciones.combate, p, t),
    ...crearGases(opciones.combate, p, t),
    ...lanzarIdo(opciones.combate, p, t),
    ...apuntarLimpieza(opciones.combate, p, t),
    ...repartirBabosas(opciones.combate, p, t, opciones.aliados),
    ...cubrirDeVeneno(opciones.combate, p, t, opciones.aliados),
    ...cargarBolas(t),
    ...sacudirBarreras(opciones.combate, p, t),
    ...cargarVeneno(p, t),
    ...soltarMurcielagos(p, t),
    ...sumarALaIlusion(opciones.combate, p, t),
    ...kaiAOtros(opciones.combate, p, t, opciones.aliados),
    ...abrirCampo(opciones.combate, p, t),
    ...ponerCascabeles(opciones.combate, p, t),
    ...meterInsectos(opciones.combate, p, t, alSaltar),
    ...soltarExplorador(opciones.combate, p, t),
    ...sacarReina(opciones.combate, p, t),
    ...usarVasija(opciones.combate, p, t),
    ...invocarOsoFantasma(opciones.combate, p, t),
    ...crearSeres(opciones.combate, p, t, mantiene, opciones.aliados),
    ...usarNinken(opciones.combate, p, t, opciones.aliados),
    ...crearCopias(opciones.combate, p, t, opciones.aliados),
    ...lanzarSanpo(opciones.combate, p, t, opciones.aliados),
    ...cederEnergia(p, t),
    ...resucitarConTensei(p, t, opciones.aliados),
    ...mojarTerreno(opciones.combate, t),
    ...hacerseGoma(p, t),
    ...prepararAterrizaje(p, t, opciones.aliados),
    ...cambiarClima(opciones.combate, p, t),
    ...echarAVolar(p, t, mantiene, opciones.aliados),
    ...hacerseGigante(p, t, mantiene, opciones.aliados),
    ...hacerseArena(p, t),
    ...avisoDeSalto(t),
    ...lanzarBola(opciones.combate, p, t),
    ...usarSatetsu(opciones.combate, p, t, mantiene),
    ...cambiarTerreno(opciones.combate, p, t, mantiene, con, aliados),
    ...dejarAgua(opciones.combate, p, t, mantiene),
    ...crearOla(opciones.combate, p, t),
    ...crearDragones(opciones.combate, p, t),
    ...crearEsfera(opciones.combate, p, t, mantiene),
    ...prepararShunpo(opciones.combate, p, t),
    ...apuntarCreada(opciones.combate, p, t),
    ...ajustarRyoiki(opciones.combate),
  ];
  notas.push(...llevarChoque(p, t));
  p.ultima = t;
  if (opciones.combate) apuntarMostrada(p, t);
  // La palma del Chō Harite es un golpe: ni se mantiene ni pasa de una vez por turno (gigante.ts).
  if (esPalma(p, t)) {
    p.cooldowns[t.id] = 1;
    return notas;
  }
  // Resistencia al daño recibido / externo: escudo; contra ninjutsu elemental: solo para ese daño (Ivan, 14-12-2026).
  const alDaño = valorDe(t.efectos, /^de (resistencia al dano (recibido|externo)|fuerza y resistencia)$/);
  if (alDaño > 0 && !t.enMapa && !esArmadura(t.id)) {
    p.escudo = (p.escudo ?? 0) + alDaño;
    notas.push(`${alDaño} de Resistencia al daño: para el daño antes que la Vida`);
  }
  // «Resistencia a Aliados» (Miko Okage, Miroku): el mismo escudo a quienes nombre el narrador
  // en `aliados`, o a todo su bando con él (el aura le cubre también a él).
  const aAliados = valorDe(t.efectos, /^de resistencia a aliados$/);
  if (aAliados > 0) {
    const c = opciones.combate;
    const a = opciones.aliados?.length ? opciones.aliados : c ? c.participantes.filter((x) => delBandoPJ(c, x) === delBandoPJ(c, p)) : [p];
    for (const q of a) q.escudo = (q.escudo ?? 0) + aAliados;
    // Bendición (Ivan, 17-12-2026): mientras la mantenga, los efectos solo entran si el daño supera ese número y la Vida no baja de 1.
    const aEfectos = valorDe(t.efectos, /^de resistencia a efectos secundarios$/);
    if (aEfectos > 0)
      for (const q of a) {
        q.efectos = q.efectos.filter((x) => !(x.nombre === "Bendición" && x.origen === t.id));
        q.efectos.push({ nombre: "Bendición", valor: aEfectos, nivel: null, turnos: opciones.porTurno ? null : 1, origen: t.id, tecnica: t.nombre, ...(opciones.porTurno ? { de: p.nombre } : {}) });
      }
    notas.push(
      `${t.nombre}: ${aAliados} de Resistencia al daño para ${a.map((x) => x.nombre).join(", ")}: para el daño antes que la Vida${aEfectos > 0 ? `. Mientras dure, los efectos de una ofensiva solo entran si hace más de ${aEfectos} de daño, y su Vida no baja de 1` : ""}`,
    );
  }
  for (const [re, soloArrojadizas] of [[/^de resistencia a armas$/, false], [/^de resistencia a proyectiles( fisicos)?$/, true]] as const) {
    const valor = valorDe(t.efectos, re);
    if (valor <= 0) continue;
    p.escudoArmas = [...(p.escudoArmas ?? []).filter((x) => x.tecnica !== t.nombre), { valor, soloArrojadizas, tecnica: t.nombre, ...(/fisicos/.test(re.source) && t.efectos.some((e) => /proyectiles f[ií]sicos/i.test(e.tipo)) ? { nivel: t.nivel } : {}) }];
    notas.push(`${t.nombre}: para ${valor} de daño de armas ${soloArrojadizas ? "arrojadas y técnicas arrojadizas" : "empuñadas o arrojadas y técnicas arrojadizas"} hasta el final del turno; mientras aguante, no pasan sus efectos`);
  }
  // Suika No Jutsu (Ivan, 18-12-2026): reacción que amortigua el siguiente golpe físico directo con Hidratación.
  const amort = t.efectos.find((e) => e.valor !== null && /^de resistencia, consume 1 de hidratacion cada \d+ de dano amortiguado$/.test(normal(e.tipo).trim()));
  if (amort) {
    const cada = Number(/cada (\d+) de/.exec(normal(amort.tipo))![1]) || 1;
    p.amortigua = { valor: amort.valor!, cada };
    notas.push(`${t.nombre}: amortigua hasta ${amort.valor} del siguiente golpe físico de este turno; 1 de Hidratación por cada ${cada} de daño amortiguado`);
  }
  const elemental = valorDe(t.efectos, /^de resistencia contra (el )?ninjutsu elemental$/);
  if (elemental > 0) {
    p.escudoElemental = (p.escudoElemental ?? 0) + elemental;
    notas.push(`${elemental} de Resistencia contra ninjutsu elemental`);
  }
  // La Postura Defensiva dura solo este turno, y no se cobra más (Ivan, 25-12-2026).
  const porTurno = t.id === ID_POSTURA ? 0 : opciones.porTurno;
  if (t.id === SHIKYAKU && t.variante === POSTURA_HUMANA) desactivarMantenida(p, SHIKYAKU);
  else if (mantiene || t.id === ID_POSTURA) {
    moverAumento(p, p.mantenidas.find((m) => m.id === t.id)?.aumento, -1);
    devolverGordura(p, t.id);
    const pagado = t.id === BUBUN ? (p.mantenidas.find((m) => m.id === t.id)?.pagado ?? 0) + (t.coste ?? 0) : 0;
    // La Fuerza de las mejoras del Agarre es la del propio agarre (comparativaPropia).
    const aumento = t.id === AGARRE ? {} : aumentoDeMantenida(t.efectos);
    // Un material pesado no deja la Velocidad a 0 (materiales.ts).
    if (t.id === DOKA && (aumento.velocidad ?? 0) < 0) aumento.velocidad = Math.max(aumento.velocidad!, Math.min(0, 1 - p.cuerpoActual.velocidad));
    moverAumento(p, aumento, 1);
    p.mantenidas = p.mantenidas
      .filter((m) => m.id !== t.id)
      .concat({
        id: t.id,
        nombre: t.nombre,
        porTurno: turnoDelTerreno(p, t, porTurno ?? 0),
        efectos: t.efectos,
        nivel: t.nivel,
        ...(pagado ? { pagado } : {}),
        ...(t.gordura ? { gordura: t.gordura } : {}),
        ...(t.gorduraLibre ? { gorduraLibre: t.gorduraLibre } : {}),
        ...(t.gorduraDeMas ? { gorduraDeMas: t.gorduraDeMas } : {}),
        ...(t.variante ? { forma: t.variante } : {}),
        ...(giro ? { lanzada: giro } : {}),
        ...(t.resistenciaBaika !== undefined ? { resistencia: t.resistenciaBaika } : {}),
        ...(opciones.combate && t.conNinken?.length && !vaFundido(opciones.combate, p) ? { medias: t.conNinken } : {}),
        ...(turnosSinPagar(t) ? { gratis: turnosSinPagar(t) } : {}),
        ...(esGenjutsu(t) ? { genjutsu: true as const } : {}),
        ...(t.como ? { como: t.como } : {}),
        ...(Object.keys(aumento).length ? { aumento } : {}),
        // Desde qué turno está activa.
        ...(opciones.combate ? { desde: (t.id === ID_POSTURA ? undefined : p.mantenidas.find((m) => m.id === t.id)?.desde) ?? opciones.combate.turno } : {}),
        // Jugando segundo a segundo se activa ya en el suyo (parada.ts).
        ...(t.id === ID_POSTURA && opciones.combate?.iniciativas && (!opciones.combate.enCurso || opciones.combate.enCurso.acabado || opciones.combate.enCurso.segundo >= 3) ? { segundo: segundoDe(opciones.combate, p) } : {}),
      });
    if (t.id === YOROI) cuidarYoroi(opciones.combate, p, opciones.porTurno ?? 0);
  } else if (
    !(p.entablado && MANIOBRAS.includes(t.id)) &&
    !gratisPorEspecialidad(p, t.id) &&
    !esOrdenDelTerreno(t) &&
    !seRepara(t.id) &&
    !declaradaIgnoraCooldown(p, t.id, con) &&
    !(t.finta && (p.entablado || toca("TAIJ102E", "Quitar cooldown de Golpe Rápido", { momento: "Al lanzarla", entablado: false }))) &&
    !sinEsperaDeTabla(t.id) &&
    // BUKI101B: «como el Bukijutsu usa armas con munición, no tiene cooldown entre turnos».
    normal(t.naturaleza).trim() !== "bukijutsu" &&
    // Kōri Shunpō: «no tiene cooldown y puede repetirse cuantas veces haga falta».
    t.id !== SHUNPO
  ) {
    // Este turno y el siguiente (baja a 1 al terminar este); «1 vez por turno» en su tabla (Kōsoku Shime), solo este.
    p.cooldowns[t.id] = esperaDeTabla(t.id) === "este turno" ? 1 : 2;
  }
  if (t.id === ID_ESQUIVA) {
    // DEFE001R: nivel 1 de base, +1 por cada mejora «+1 Nivel» aplicada.
    ponerEsquiva(p, t);
    if (p.tamano === "diminuto") delete p.cooldowns[t.id]; // normas 14: sin cooldown de Esquiva
  } else if (t.id === ID_BLOQUEO) {
    p.bloqueo = { resistencia: resistenciaDe(t) || enTempestad(opciones.combate, resistenciaBloqueo(atributosEnCombate(p))) };
  } else if (t.id === ID_POSTURA) {
    // DEFE101B: «al activarla reinicia el cooldown de Esquiva, Bloqueo y Choque»: se pueden volver a usar ya.
    const reinicia = [ID_ESQUIVA, ID_BLOQUEO, ID_CHOQUE].filter((id) => p.cooldowns[id]);
    for (const id of reinicia) delete p.cooldowns[id];
    if (reinicia.includes(ID_ESQUIVA)) quitarEsquiva(p);
    if (reinicia.includes(ID_BLOQUEO)) p.bloqueo = null;
    if (p.bloqueo) p.bloqueo.renovable = true;
    if (reinicia.length) notas.push(`Postura Defensiva: reinicia el cooldown de ${reinicia.join(", ")}; se pueden volver a usar`);
  }
  // El clima cambia estadísticas al ponerlo y al potenciarlo (clima.ts).
  if (t.id.startsWith("OTEN")) notas.push(...ajustarClima(opciones.combate));
  if (t.id === HIRU_TO_YORU && opciones.combate) for (const q of opciones.combate.participantes) notas.push(...ajustarEscena(opciones.combate, q));
  return notas;
}

/** Desactiva una técnica mantenida: entra en cooldown 1 turno (normas 13.1). */
/** Reducción de Visión que sufre (Ivan, 16-12-2026): resta a la tirada con la que busca (la Esquiva la baja la sorpresa, 18-12-2026). */
export const reduccionVision = (p: Participante) => p.efectos.filter((e) => e.nombre === "Reducción de Visión").reduce((s, e) => s + e.valor, 0) + visionDeEscena(p);

/**
 * Visión por escena (Ivan, 18-12-2026): de noche, Reducción de Visión 5; con niebla o humo
 * denso, 10, y con niebla clara, 5 (Ivan, 24-12-2026; si coinciden, la mayor; decisión mía). Se libra quien tenga activo un dōjutsu
 * que vea a través: el Byakugan ve a través de todo y el Sharingan ve el chakra a bastantes
 * metros (Ivan); el Aokigan, en la niebla. La niebla de una técnica que diga que tapa el
 * Sharingan lo sigue tapando por su texto.
 */
/*
 * Dōjutsu en malas condiciones (Ivan, 18-12-2026: «mirar si aplican la visibilidad»), por su texto:
 * - la niebla de chakra de los Heizu «no bloquea otros dōjutsus» (Aokigan): ninguno activo la sufre;
 * - Shakuton: Hi No Me (PAKU301E, Pakura) «ve en la oscuridad» y Taka No Me (INAV302E, aves)
 *   tiene «visión nocturna perfecta»: de noche no pierden visión;
 * - todos los dōjutsu ven el chakra a bastantes metros (Ivan, 18-12-2026): de noche y con niebla
 *   o humo ven como el Sharingan (la niebla del Kirigakure de Kiri tapa al que no sea Byakugan ni Aokigan).
 */
export const DOJUTSU_VEN: Record<string, Visibilidad[]> = {
  HYUG101B: ["noche", "niebla", "humo", "tormenta", "niebla_kiri", "niebla_heizu"],
  HYUG102B: ["noche", "niebla", "humo", "tormenta", "niebla_kiri", "niebla_heizu"],
  UCHI101B: ["noche", "niebla", "humo", "tormenta", "niebla_heizu"],
  UCHI102B: ["noche", "niebla", "humo", "tormenta", "niebla_heizu"],
  HEIZ101B: ["noche", "niebla", "humo", "tormenta", "niebla_kiri", "niebla_heizu"],
  HEIZ102B: ["noche", "niebla", "humo", "tormenta", "niebla_kiri", "niebla_heizu"],
  CHIN101B: ["noche", "niebla", "humo", "tormenta", "niebla_heizu"],
  MIRO101B: ["noche", "niebla", "humo", "tormenta", "niebla_heizu"],
  PAKU301E: ["noche"],
  INAV302E: ["noche"],
};
export function visionDeEscena(p: Participante): number {
  const v = p.visionEscena;
  if (!v?.length || !Array.isArray(v)) return 0;
  const ve = new Set([...(p.veEn ?? []), ...p.mantenidas.flatMap((m) => DOJUTSU_VEN[m.id.replace(/:.*$/, "")] ?? [])]);
  // Quien ve en la niebla densa ve en la clara.
  return Math.max(0, ...v.filter((x) => !ve.has(x === "niebla_clara" ? "niebla" : x)).map((x) => (x === "noche" || x === "niebla_clara" ? 5 : 10)));
}

/**
 * Técnicas y objetos que llenan el campo de niebla o humo (Ivan, 18-12-2026: se aplican
 * solas). Las mantenidas duran mientras se mantengan; las demás, los turnos de su texto
 * («Turnos con Niebla», «Dura 2 turnos») o, si no lo dice, 3 (decisión mía); el Kirigakure
 * No Jutsu de los Terumi convierte el campo en Kirigakure hasta el final del combate.
 * Kerumi No Jutsu (Iburi) ya trae su Reducción de Visión.
 */
export const NUBES: Record<string, { tipo: Nube["tipo"]; turnos?: number | null; libraBando?: boolean; estela?: true }> = {
  // Unare Kiri No Jutsu (Heizu): la estela dura sus «Turnos con Niebla» aunque se mantenga (Ivan, 18-12-2026).
  HEIZ003R: { tipo: "niebla_heizu", estela: true },
  // Taihen Kerumi No Arashi (Iburi): cúpula de humo que deja la visión a 2 m, salvo al usuario (Kemukan).
  IBUR203E: { tipo: "humo" },
  HEIZ001R: { tipo: "niebla_heizu" },
  HEIZ002R: { tipo: "niebla_heizu" },
  TERU101E: { tipo: "niebla", turnos: null, libraBando: true },
  KIRNIN: { tipo: "niebla_kiri" },
  // Con escenario, la ceniza va en ceniza.ts.
  SARU002R: { tipo: "humo", turnos: 2 },
};
/** ¿Le afecta esa nube? Las que no tienen sitio llenan el campo; las demás, a quien está dentro. */
export const enNube = (n: Nube, p: Participante): boolean =>
  n.contorno ? !!p.pos && (p.pos.z ?? 0) <= (n.alto ?? 0) + 0.05 && dentroDelContorno(p.pos, n.contorno) : !n.centro || (!!p.pos && distanciaEntre(p.pos, n.centro) <= (n.radio ?? 0) + 0.05);

export function ponerNube(c: Combate, p: Participante, nube: Omit<Nube, "de">): string[] {
  c.nubes = [...(c.nubes ?? []).filter((n) => !(n.origen === nube.origen && n.de === p.nombre && !n.centro)), { ...nube, de: p.nombre, puesta: nube.puesta ?? { turno: c.turno, segundo: Math.max(segundoDe(c, p), c.segundo ?? 0) } }];
  for (const q of c.participantes) ajustarEscena(c, q);
  const nombre = nube.tipo === "humo" ? "humo" : "niebla";
  return [`${nube.tecnica} ${nube.centro ? `cubre de ${nombre} ${nube.radio} m alrededor de (${nube.centro.x}, ${nube.centro.y})` : `llena el campo de ${nombre}`} ${nube.turnos === null ? (nube.mantenida ? "mientras la mantenga" : "hasta el final del combate") : `durante ${nube.turnos} turnos`}: ${nube.centro ? "dentro, " : ""}Reducción de Visión 10 a quien no vea a través${nube.libraBando ? " (su bando la atraviesa)" : ""}.`];
}
export function nubeDeTecnica(c: Combate | undefined, p: Participante, t: TecnicaLanzada, porTurno: boolean): string[] {
  const id = t.id.replace(/:.*$/, "");
  const n = NUBES[id];
  // Con mapa, la del Shikan Bakudan sale donde da (gases.ts).
  if (!n || !c || (esShikan(t) && c.mapa)) return [];
  const conTurnos = t.efectos.find((e) => e.valor !== null && /^de turnos con niebla$/.test(normal(e.tipo)))?.valor;
  const mantenida = porTurno && !n.estela;
  const turnos = mantenida ? null : n.turnos !== undefined ? n.turnos : conTurnos ?? 3;
  return ponerNube(c, p, { tipo: n.tipo, tecnica: t.nombre, origen: id, turnos, nivel: t.nivel, ...(mantenida ? { mantenida: true } : {}), ...(n.libraBando ? { libraBando: true } : {}) });
}
/** Final del turno: las nubes con turnos se gastan y las mantenidas se van si ya no se mantienen. */
export function nubesAlFinal(c: Combate): string[] {
  if (!c.nubes?.length) return [];
  const avisos: string[] = [];
  c.nubes = c.nubes.filter((n) => {
    const de = buscarParticipante(c, n.de);
    if (n.mantenida && !de?.mantenidas.some((m) => m.id === n.origen)) {
      avisos.push(`Se disipa la ${n.tipo === "humo" ? "humareda" : "niebla"} de ${n.tecnica}.`);
      return false;
    }
    if (n.turnos === null) return true;
    n.turnos -= 1;
    if (n.turnos > 0) return true;
    // Sumigasumi (EMAK202E): «hasta 4 turnos»; no se sigue pagando.
    if (n.mantenida && de) desactivarMantenida(de, n.origen);
    avisos.push(`Se disipa la ${n.tipo === "humo" ? "humareda" : "niebla"} de ${n.tecnica}.`);
    return false;
  });
  return avisos;
}

/**
 * Desactiva una técnica: la mantenida (con cooldown) o, si no se mantiene, lo que dejó
 * puesto hasta el final del combate (bono, manta o contraataque; Ivan, 16-12-2026).
 */
export function desactivarTecnica(p: Participante, id: string): boolean {
  if (desactivarMantenida(p, id) || quitarArmadura(p, id)) return true;
  const antes = p.efectos.length;
  for (const e of p.efectos) if (e.origen === id && e.aumento && !e.de) moverAumento(p, e.aumento, -1);
  p.efectos = p.efectos.filter((e) => !(e.origen === id && (e.bono || (e.aumento && !e.de) || e.nombre === "Manta" || e.nombre === "Contraataque")));
  return p.efectos.length < antes;
}

export function desactivarMantenida(p: Participante, id: string): boolean {
  const m = p.mantenidas.find((x) => x.id === id);
  if (!m) return false;
  moverAumento(p, m.aumento, -1);
  devolverGordura(p, id);
  if (valorDe(m.efectos ?? [], UMBRAL) > 0) quitarTorpeza(p);
  p.mantenidas = p.mantenidas.filter((x) => x.id !== id);
  acabarChoModo(p, m);
  p.cooldowns[id] = 2;
  enfriarShikyaku(p, m);
  quitarVolando(p, id);
  borrarImagenes(p, id);
  dejarDeSerGigante(p, id);
  if (id === ESFERA) delete p.esfera;
  if (id === ID_BLOQUEO) p.bloqueo = null;
  return true;
}
