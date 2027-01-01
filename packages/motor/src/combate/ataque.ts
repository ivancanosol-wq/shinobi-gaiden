/** Combate: ataque (parte de combate.ts, dividido por mecánica el 19-12-2026). */
import { esReina, ponerReina, portadorDeReina, siguenALaReina } from "./reina.js";
import { mandarExplorador } from "./explorador.js";
import { anteEl, apuntarLineas, atarASuDueno, chocarDeFrente, frenar, menosNivelDeTsuga, yaImpactado } from "./tsuga.js";
import { curarRinkaichu, infectar } from "./rinkaichu.js";
import { defenderEnjambres, adherir, matarPegados, motivoPegados, pararConTate } from "./kikaichu.js";
import { dañoDeShuryo, guardarOlor } from "./rastro.js";
import { aCiegas, descubrir, dondeLoCree } from "./oculto.js";
import { imitaA } from "./imitar.js";
import { BAJO_CONTROL, CONTROL_FISICO, avisarInstinto, motivoContraQuienControla, motivoSoloResistir, soltarIlusiones, esIlusion } from "./ilusiones.js";
import { desestabilizar } from "./ninken.js";
import { llevaPuesta, pararConArmadura } from "./armaduras.js";
import { motivoBlanco } from "./despiste.js";
import { RYUHA_NO_CHUKEI, type ModoArma } from "../armas.js";
import { TECNICAS_QUE_CORTAN, VARIANTE_QUE_CORTA } from "../cortes.js";
import { calcularChakra, calcularVida, modificador, type Atributos, type Cuerpo } from "../atributos.js";
import { esCritico, tirarDado, type Aleatorio } from "../dados.js";
import { calcularFormula, efectosDe, type Atr, type EfectoCalculado } from "../pasivas.js";
import { reglaEspecialidad, type CondicionEsp, type ReglaEspecialidad } from "../especialidades.js";
import type { DatosInvocacion, InvocacionCalculada, FichaJefe } from "../invocaciones.js";
import { sangrar } from "./acciones.js";
import { esperaAlJugador, motivoChocado, conPendiente, pendienteDe, type Combate, type EfectoActivo, type Participante,
  type Pendiente, type TecnicaLanzada } from "./base.js";
import { ID_CHOQUE, abrirForcejeo, acabarForcejeo, chocaComoNinjutsu, dañoDeChoque, motivoNoChocan } from "./choque.js";
import { esNinjutsu, motivoNoLoVeVenir, noLoVeVenir, quitarTorpeza, reflejar } from "./comparativas.js";
import { cambiaLaLuz, darBonos, dañoDe, resistenciaDe, tieneVentajaVelocidad } from "./medidores.js";
import { delBandoPJ, NOMBRE_CUERPO, atributosEnCombate, bonoVentajaElemental, buscarParticipante, dañoSi, esDaño, valorDe, estadisticasDe, inmovilizacion, mejoraActual, motivoInmovilizado, moverAumento, nivelIntensidad, nombreEstadistica, normal, paralizadoDelTodo, tieneVentajaElemental, tipoNoDaño, type NivelIntensidad } from "./preparar.js";
import { conResistencias, cortaOClava, elementoLanzada, esBukijutsu, esElemental, modoArmaDe } from "./resistencias.js";
import { formulaDe, reduccionVision, registrarTecnica, reglasDe, tieneEfecto } from "./tecnicas.js";
import { finDeTurno } from "./turno.js";
import { caminoDeSombra } from "./camino-sombra.js";
import { METROS_CUERPO, alcanceDe } from "../alcances.js";
import { golpeDeSangre, sangra } from "./sangre.js";
import { golpeDeVeneno } from "./venenos.js";
import { contagiar } from "./virus.js";
import { confundirAlGolpear, motivoUnaVez, motivoYaSufrida } from "./confusion.js";
import { motivoKaigan } from "./kaigan.js";
import { ATURDIDO, dañoDeLaViuda, trasElGolpe, noLoSorprende } from "./aturdido.js";
import { PUERTAS, aturdir, dañoTrasLaTinta, moverPuertas } from "./sueltas-npc.js";
import { golpeDeAceite } from "./aceite.js";
import { conHadae, golpeDePactos } from "./pactos.js";
import { alTocarle, alteradoDe, despertar, esAlterado, esDeOido, masLargo, motivoInmune, trasAlterar } from "./alterados.js";
import { motivoEncerrado, moverSuelo } from "./suelos.js";
import { AGARRES, apresar, atacarPresa, objetivoPresa } from "./agarres.js";
import { COSTE_EXTRA, dejarPoza } from "./clima.js";
import { atacarMuro, chocarConMuros, marcarTerreno, moverTerreno, objetivoMuro, ponTerreno, sitioDeLlamas } from "./terreno.js";
import { contraArmas, dañoSegunMaterial } from "./materiales.js";
import { devolverGoma, esGoma, reflejoDeGoma } from "./goma.js";
import { empujeHastaFuera, evadeComoGato, marcarConTenrou } from "./clanes-npc.js";
import { toca } from "../tablas/momento.js";
import { avanzarConElRival, trasManiobra } from "./maniobras.js";
import { alBloquear, alcanceDeEsquiva, desaparecer, esquivaLoOculto, menosEmpuje, potencialMaximo, quienLoProtege, reaccionarAlSigilo, suavizar, trasBloquear } from "./defensas.js";
import { cubrirse, motivoBandana } from "./escudos.js";
import { cancelarConGolpeRapido, sigiloDelGolpe, trasGolpeFuerte } from "./golpes.js";
import { APLASTADO, PARO, aguanteContra, VAN_SOLAS, atacarSapo, atacarSerpiente, caerSapo, compartirConYamata, conCabezas, efectosDeParo, enChoque, esEmbestida, objetivoSapo, objetivoSerpiente } from "./sapos-serpientes.js";
import { desconcentrarAlGolpear } from "./concentrado.js";
import { trasInterrumpir } from "./interrumpir.js";
import { dispersarGases, esDeGases, moverGases } from "./gases.js";
import { desmayadoPorToxina, encenderBabas, moverBaba } from "./babas.js";
import { atacarMurcielago, ataqueDeBandada, chuparSangre, objetivoMurcielago } from "./murcielagos.js";
import { ajustarVeneno, cambiarDeTrampa, trasPicar } from "./insectos-trampa.js";
import { atraparConGatos, moverCascabeles, SHURYO } from "./cascabeles.js";
import { atraviesaAlFantasma } from "./oso-fantasma.js";
import { babosaPara } from "./babosas.js";
import { DAÑO_AUMENTADO, conDañoAumentado } from "./dano-aumentado.js";
import { SANPO } from "./sanpo.js";
import { relevarCuerpo } from "./copias.js";
import { esDePolvo, moverPolvo } from "./polvo.js";
import { encenderCenizas, moverCeniza } from "./ceniza.js";
import { atacarClon, conClonSolido, deshacerClon, gastarClon, golpeAlClon, objetivoClon } from "./clones.js";
import { UNOS_SEGUNDOS, PELO, alAtravesar, esPelo, resistenciaDelPelo } from "./aldea.js";
import { apuntarNexo, compartirNexos, unirCorazones } from "./nexo.js";
import { AIKOU, apuntarDolor, compartirDolor, estatuaDe, golpeEnCuerpoAjeno, motivoContraPiedra, motivoContraSuVida, motivoEspiritu, motivoSoloControl, PETRIFICADO, soltarPiedra } from "./cuerpo-ajeno.js";
import { inmuneAArrojadizas, quitarGenbusou, salirDelSello } from "./seres.js";
import { encimaDe } from "./ruta.js";
import { resolverCaidas, subidaDe } from "./huecos.js";
import { enVuelo } from "./vuelo.js";
import { atacaComoGigante } from "./gigante.js";
import { bulto, gorduraTrasChoque } from "./gordura.js";
import { atacarPlataforma, marcadoPor, marcarConArena, objetivoPlataforma, pararConArena, soltarPrisiones } from "./satetsu.js";
import { golpeConFuego } from "./aceite-suelo.js";
import { creadaPara } from "./armas-creadas.js";
import { DESARMADO, armaAvisada, chocanEnElAire, chocarEnElAire, clavarConArmaGrande, lasQueCaen, loQueSigue, noSeDesarma } from "./armas-turno.js";
import { golpeConLava } from "./lava.js";
import { MENOS_ESQUIVA, SALUD_ABSORBIDA, efectoDelTexto, menosEsquiva, golpeAereo, motivoDelTexto, robarChakra, turnosDeMasLatente } from "./efectos-texto.js";
import { esDeHielo, hieloYAgua } from "./suelo-hielo.js";
import { metrosDeSalto, saltar } from "./desplazar.js";
import { ajustarRyoiki } from "./yuki.js";
import { apagarConSuiton, apagarSobreAgua, enFuego, esDeAgua, esDeFuego, vaporAlChocar } from "./vapor.js";
import { TURNOS_FUEGO_EN_ARENA, atraviesaLaArena, enArena, esChoetsu, reaparecer } from "./arena.js";
import { resolverDragon } from "./dragones.js";
import { esOla, moverOla, resolverOla } from "./ola.js";
import { salirDelAgua, soltarCarceles } from "./agua.js";
import { descargaDe, describirAgua, electrifica, porElAgua } from "./electricidad.js";
import { quienGasta, reservaPropia } from "./invocaciones.js";
import { alcanzaAlDueño, alcanzarAlResto, esGranada, granadaRotaEn, llevarPegados, partesDeArma, pegarSellos } from "./herramientas.js";
import { apuntar, describirTrayectoria, enCono, enSuCamino, finDeTiro, cuantosProyectiles, dejarCaer, dondeSeCruzan, lineasQueLlegan, MARGEN_PROYECTIL, motivoTrayectoria, parteDelCono, puntoDeExplosion, variosProyectiles } from "./trayectoria.js";
import { avanzar, cortarFila, dondeLoEspera, fotoDeFila, loHecho, ponerDondeLePilla, yaDefendido, yaHabiaDeclarado } from "./segundos.js";
import { defenderEnPostura, enGuardia } from "./postura.js";
import { encadenar } from "./cadena.js";
import { esDefensaActiva, esquivaEnElSitio, gastarDefensa, movimientosLibres, motivoEsquivaHacia, motivoPegado, motivoSinDefensa, seguirPlan } from "./plan.js";
import { amputada } from "./manos.js";
import type { Punto } from "./posiciones.js";
import { esCuerpoACuerpo, caparazon, distanciaEntre, distanciaPlana, efectosPorPosicion, enAgua, enHielo, obstaculoEntre, empujar, miraA, mirarA, noLlega, posicionEntre, rangoDe, ventajaPorPosicion } from "./posiciones.js";
import { esRodar, resisteElEmpuje } from "./nikudan.js";
// ---------------------------------------------------------------------------
// Enfrentar un ataque con la defensa del objetivo
// ---------------------------------------------------------------------------

export type Defensa = "ninguna" | "esquiva" | "bloqueo" | "choque" | "fuera_de_alcance" | "reflejo";

export interface ResultadoAtaque {
  /** Lo que ha pasado, en una frase, para el narrador. */
  resumen: string;
  /** Daño que llega al objetivo (o al atacante, si pierde un choque). */
  daño: number;
  /** Quién recibe el daño y los efectos. */
  receptor: string | null;
  /** Efectos aplicados al receptor (solo si la técnica llega al cuerpo). */
  efectos: EfectoActivo[];
  vidaReceptor?: string;
  inconsciente?: boolean;
  /** El receptor ya estaba a 0 PV y ha recibido daño (normas 13.2). */
  muerte?: boolean;
  /** Daño que el objetivo devuelve al atacante (patrón 13). */
  contraataque?: string;
  /** Lo que ha parado su manta defensiva (Henjinshiki) o su amortiguación (Suika). */
  manta?: string;
  /** 1d20 del crítico (13.1): solo si el golpe ha llegado al cuerpo con daño. */
  dado?: number;
  /** Daño de más que ha hecho el crítico (ya sumado en `daño`). */
  critico?: number;
  /** El proyectil no pasa por donde está (trayectoria.ts). */
  falla?: true;
  /** Las fuerzas de dos ninjutsus que chocan (choque.ts). */
  fuerzas?: { a: number; d: number };
  /** El choque ha quedado en empate. */
  empate?: true;
  /** Armas que se desvían al chocar en el aire, por su Valor de Tamaño: `resolverAtaque` las deja en el suelo. */
  desviadas?: { suya: TecnicaLanzada; deAtacante: number[]; deObjetivo: number[] };
}

/** Efectos de la normas 14 que se apuntan: nombre de la estadística o del efecto. */
export const EFECTOS_INTENSIDAD = ["sangrado", "lesion", "confusion", "restriccion"];
export const EFECTOS_DIRECTOS = ["paralisis", "bloqueo", "mareo", "infeccion"];
export const MACRO: Record<string, string> = { quemadura: "Lesión", rafaga: "Sangrado", electro: "Parálisis" };

/** Técnicas cuyas Reducciones duran más de lo normal, según su texto (Yasui: «durante 3 turnos»). */
const TURNOS_DE_REDUCCION: Record<string, number> = { ICHI201E: 3 };

/** Normas 14 (Ivan, 24-12-2026): si la técnica no dice cuánto, la Parálisis dura 1 turno, como la del Raiton. */
const TURNOS_PARALISIS = 1;
/** Las que lo dicen en su texto. Namida No Umi: «los próximos turnos», los de su Daño por Turno. */
const TURNOS_DE_PARALISIS: Record<string, number> = { HYOU202E: 3 };
/** Tsuchi Nurumashi: «mientras siga atrapado» en el lodo (barro.ts). */
export const NURUMASHI = "DOTO301E";
const KUGIRI = "ICHI003R";
export const PARALISIS = "Parálisis";

/** Kugiri: paralizado del todo 1 turno, +1 o −1 por cada punto de [MINT] de diferencia (mínimo 0). */
export function conKugiri(a: Participante, o: Participante, t: TecnicaLanzada, efectos: EfectoActivo[]): EfectoActivo[] {
  if (t.id !== KUGIRI) return efectos;
  const mint = (p: Participante) => calcularFormula("MINTx1", atributosEnCombate(p)) ?? 0;
  const turnos = 1 + mint(a) - mint(o);
  return efectos.flatMap((e) => (e.nombre !== "Parálisis" ? [e] : turnos > 0 ? [{ ...e, valor: Math.max(1, o.cuerpoActual.velocidad), turnos }] : []));
}

/** De los efectos de una técnica, los que se aplican al cuerpo (normas 14), sumando los de la ofensiva. */
export function efectosAlCuerpo(efectos: EfectoCalculado[], origen?: string, mantenidaDe?: string): EfectoActivo[] {
  const amputados: EfectoActivo[] = [];
  const suma = new Map<string, { nombre: string; valor: number; turnos: number | null; porTurno?: boolean; veneno?: boolean; reciente?: boolean; usos?: number }>();
  // Normas 14: lo que dura «mientras dure la técnica» va ligado a quien la mantiene;
  // si es instantánea, la Reducción dura hasta el final del turno siguiente.
  const ligada = mantenidaDe ? null : (TURNOS_DE_REDUCCION[origen ?? ""] ?? 2);
  const masLentos = efectos.reduce((s, e) => s + Number(/^\+(\d+) turnos? de ralentizacion$/.exec(normal(e.tipo).trim())?.[1] ?? 0), 0);
  const latente = turnosDeMasLatente(efectos);
  for (const e of efectos) {
    const t = normal(e.tipo).replace(/^de\s+(nivel de\s+)?/, "");
    // Quemadura (Doku Mizumi): «+1 turno de ralentización» alarga su Reducción de Velocidad.
    // Desarme: el arma empuñada sale volando; dura hasta que gasta 1 acción en volver a empuñar (Ivan, 25-12-2026).
    if (t === "desarme") {
      suma.set(DESARMADO, { nombre: DESARMADO, valor: 1, turnos: null });
      continue;
    }
    // «Inmovilización de 2 segundos» (aldea.ts): los pierde de su movimiento en el turno siguiente.
    const seg = e.valor === null ? /^inmovilizacion de (\d+) segundos$/.exec(t.trim()) : null;
    if (seg) suma.set(UNOS_SEGUNDOS, { nombre: UNOS_SEGUNDOS, valor: Number(seg[1]), turnos: null });
    const aturde = e.valor === null ? /^aturdido (\d+) turnos?$/.exec(t.trim()) : null;
    if (aturde) suma.set(ATURDIDO, { nombre: ATURDIDO, valor: 1, turnos: Number(aturde[1]) + 1 });
    // Congelación, sordera, silencio y espuma (alterados.ts).
    const delTexto = efectoDelTexto(t, e.valor, efectos, !!mantenidaDe);
    if (delTexto) {
      suma.set(delTexto.nombre + (delTexto.porTurno ? " por turno" : ""), delTexto);
      continue;
    }
    const presa = /pierde [−-](\d+) de velocidad un turno$/.exec(t.trim());
    if (e.valor === null && presa) {
      suma.set("Reducción de Velocidad", { nombre: "Reducción de Velocidad", valor: Number(presa[1]), turnos: 2 });
      continue;
    }
    // Juuteki Gokou: levantarse cuesta 1 segundo de su movimiento (efectos-texto.ts).
    if (e.valor === null && t.trim() === "derriba") {
      suma.set(UNOS_SEGUNDOS, { nombre: UNOS_SEGUNDOS, valor: 1, turnos: null });
      continue;
    }
    const alterado = alteradoDe(t, e.valor);
    if (alterado) {
      suma.set(alterado.nombre, alterado);
      continue;
    }
    if (e.valor === null) continue;
    // Normas 14: Daño por Turno, al final de cada turno durante 3 turnos (o los que diga la técnica).
    // El que daña al propio usuario no se aplica al rival.
    // «[X] de Veneno» y «de veneno por turno» son Daño por Turno (normas 14: veneno, corrosión, llamas…).
    // Fushoku-Sei: el mismo daño, una vez más, al acabar el turno siguiente (babas.ts).
    if (t === "corrosion el turno siguiente") {
      suma.set("Daño por Turno", { nombre: "Daño por Turno", valor: e.valor, turnos: 1, reciente: true });
      continue;
    }
    if (/^dano por turno\b/.test(t) || /^veneno( por turno( desde el turno siguiente)?)?$/.test(t)) {
      if (/\busuario\b/.test(t)) continue;
      const n = t.match(/(\d+)\s*turnos?/);
      const previo = suma.get("Daño por Turno");
      suma.set("Daño por Turno", {
        nombre: "Daño por Turno",
        valor: (previo?.valor ?? 0) + e.valor,
        turnos: previo?.turnos ?? (n ? Number(n[1]) : 3) + latente,
        ...(previo?.veneno || /veneno/.test(t) ? { veneno: true } : {}),
        ...(/desde el turno siguiente$/.test(t) ? { reciente: true } : {}),
      });
      continue;
    }
    // Yatai Kuzushi: bajo el sapo, sin moverse ni actuar los turnos siguientes enteros.
    if (t === "turnos inmovilizado") {
      suma.set(APLASTADO, { nombre: APLASTADO, valor: e.valor, turnos: e.valor + 1 });
      continue;
    }
    // Bonos y contraataques de Sangrado o Lesión: no van en este golpe (darBonos, prepararContraataques).
    if (tipoNoDaño(`de ${t}`)) continue;
    // Fuka Kanjou (MIRO301E): sus próximas N ofensivas hacen menos daño (amansar, turnos.ts).
    const calma = /^reduccion de dano en (\d+) ofensivas$/.exec(t);
    if (calma) {
      suma.set(CALMADO, { nombre: CALMADO, valor: e.valor, turnos: null, usos: Number(calma[1]) });
      continue;
    }
    // Reducción de una estadística o atributo [X] (normas 14), con sus turnos si los dice: «(2 turnos)».
    const red = /^reduccion de (.+?)(?: \((\d+) turnos?\))?$/.exec(t);
    if (red) {
      // Reducción de Visión (Ivan, 16-12-2026): resta a su potencial de Esquiva y al Sigilo con el que busca (reduccionVision).
      // La Percepción es la Visión (Ivan, 20-12-2026). «Reducción de Daño» (Yasui): resta a cada golpe que da.
      const poner = (nombre: string) => {
        const previo = suma.get(nombre);
        suma.set(nombre, { nombre, valor: (previo?.valor ?? 0) + e.valor!, turnos: red[2] ? Number(red[2]) + (nombre === "Reducción de Velocidad" ? masLentos : 0) : ligada });
      };
      const partes = /\so\s/.test(` ${red[1]} `) ? [red[1]!] : red[1]!.split(/,\s*|\s+y\s+/).map((x) => x.trim());
      // Si alguna parte no la conoce el motor (Resistencia, «mitad de Chakra máximo»…), la lleva Claude entera.
      const conocida = (x: string) => x === "vision" || x === "percepcion" || x === "dano" || x === "esquiva" || !!estadisticasDe(x);
      if (!partes.every(conocida)) continue;
      for (const parte of partes) {
        if (parte === "vision" || parte === "percepcion") poner("Reducción de Visión");
        else if (parte === "dano") poner("Reducción de Daño");
        else if (parte === "esquiva") poner(MENOS_ESQUIVA);
        else for (const k of estadisticasDe(parte) ?? []) poner(`Reducción de ${nombreEstadistica(k)}`);
      }
      continue;
    }
    // Chakra drenado [X] (de una vez) o por turno.
    const dren = /^chakra drenado( por turno)?$/.exec(t);
    if (dren) {
      const nombre = dren[1] ? "Chakra drenado por turno" : "Chakra drenado";
      const previo = suma.get(nombre);
      suma.set(nombre, { nombre: "Chakra drenado", valor: (previo?.valor ?? 0) + e.valor, turnos: dren[1] ? (mantenidaDe ? null : 3) : 0, porTurno: !!dren[1] });
      continue;
    }
    // Coste de Chakra [X] (Shinkirou Doku, Chakra No Seiyaku; clima.ts): el turno siguiente, o mientras lo mantengan.
    if (t === "coste de chakra") {
      suma.set(COSTE_EXTRA, { nombre: COSTE_EXTRA, valor: e.valor, turnos: mantenidaDe ? null : 2 });
      continue;
    }
    // Abrazo (Hebi Hime): queda agarrado; si no se libera en 2 turnos, cae inconsciente por asfixia.
    if (t === "abrazo") {
      suma.set("Abrazo", { nombre: "Abrazo", valor: 2, turnos: null });
      continue;
    }
    // Daño aumentado [X] %: 2 turnos, además de este, o los que diga (dano-aumentado.ts).
    const aumentado = /^dano aumentado(?: \((\d+) turnos?\))?$/.exec(t);
    if (aumentado) {
      suma.set(DAÑO_AUMENTADO, { nombre: DAÑO_AUMENTADO, valor: (suma.get(DAÑO_AUMENTADO)?.valor ?? 0) + e.valor, turnos: Number(aumentado[1] ?? 2) + 1 });
      continue;
    }
    // Con «2 turnos» se suelta solo al acabar esos turnos enteros (Kamu, Iwazaru; seres.ts).
    const inmo = /^inmovilizacion(?: (\d+) turnos?)?$/.exec(t);
    if (inmo) {
      const previo = suma.get("Inmovilización");
      suma.set("Inmovilización", { nombre: "Inmovilización", valor: (previo?.valor ?? 0) + e.valor, turnos: inmo[1] ? Number(inmo[1]) + 1 : null });
      continue;
    }
    // Aikou Ishi y Hebikimo (cuerpo-ajeno.ts).
    if (t === "petrificacion") {
      suma.set(PETRIFICADO, { nombre: PETRIFICADO, valor: 1, turnos: null, reciente: true });
      continue;
    }
    const miembro = /^(brazo incapacitado|pierna incapacitada)( \d turnos?| amputada)?$/.exec(t);
    if (miembro) {
      const nombre = `${t[0]!.toUpperCase()}${miembro[1]!.slice(1)}`;
      if (miembro[2] === " amputada") amputados.push(amputada(nombre));
      else suma.set(nombre, { nombre, valor: e.valor, turnos: miembro[2] ? parseInt(miembro[2]) + 1 : 3 });
      continue;
    }
    const [primera = "", ...resto] = t.split(/\s+/);
    let nombre: string | null = null;
    let turnos: number | null = null;
    if (EFECTOS_INTENSIDAD.includes(primera) || EFECTOS_DIRECTOS.includes(primera)) {
      // «Sangrado o Lesión» es a elegir: no se aplica solo.
      if (resto[0] === "o") continue;
      nombre = { sangrado: "Sangrado", lesion: "Lesión", confusion: "Confusión", restriccion: "Restricción", paralisis: "Parálisis", bloqueo: "Bloqueo", mareo: "Mareo", infeccion: "Infección" }[primera]!;
      const macro = Object.keys(MACRO).find((m) => resto.includes(m));
      if (macro === "electro") turnos = 1; // normas 14: Electro, Parálisis 1 turno
      // Mientras se mantiene la técnica, lo que dure ella.
      else if (nombre === "Parálisis") turnos = mantenidaDe ? null : (TURNOS_DE_PARALISIS[origen ?? ""] ?? TURNOS_PARALISIS);
      // «de Sangrado 5 turnos», «de Parálisis (2 turnos)»: lo que diga su texto.
      const dura = /[ (](\d+) turnos?\)?$/.exec(t);
      if (dura) turnos = Number(dura[1]);
    }
    if (!nombre) continue;
    const previo = suma.get(nombre);
    suma.set(nombre, { nombre, valor: (previo?.valor ?? 0) + e.valor, turnos: previo?.turnos ?? turnos });
  }
  const res: EfectoActivo[] = [...amputados];
  for (const { nombre, valor, turnos, porTurno, veneno, reciente, usos } of suma.values()) {
    const porIntensidad = ["Sangrado", "Lesión", "Confusión", "Restricción"].includes(nombre);
    const nivel = porIntensidad ? nivelIntensidad(valor) : null;
    if (porIntensidad && !nivel) continue; // normas 14: 0 o menos no se aplica
    // Nagai Ude y Kubire: apresan aunque no sumen nada a quien retiene (agarres.ts).
    if (!porIntensidad && valor <= 0 && !(nombre === "Inmovilización" && AGARRES[origen ?? ""])) continue;
    const ligar = mantenidaDe && ((nombre.startsWith("Reducción") && turnos === null) || nombre === "Inmovilización" || (nombre === "Parálisis" && turnos === null) || nombre === COSTE_EXTRA || nombre === SALUD_ABSORBIDA || porTurno);
    res.push({
      nombre,
      valor,
      nivel,
      turnos,
      ...((nombre === "Daño por Turno" || nombre === "Reducción de Visión" || nombre === APLASTADO || esAlterado(nombre) || esDeOido(origen) || (nombre === "Parálisis" && origen === NURUMASHI) || ligar) && origen ? { origen } : {}),
      ...(ligar ? { de: mantenidaDe } : {}),
      ...(nombre === "Abrazo" && origen ? { origen, tecnica: origen.replace(/^ABRAZO:/, "") } : {}),
      ...(porTurno ? { porTurno } : {}),
      ...(veneno ? { veneno } : {}),
      ...(reciente ? { reciente } : {}),
      ...(usos ? { usos, ...(origen ? { origen } : {}) } : {}),
    });
  }
  return res;
}

/** Normas 14: Empuje [X] metros (también «por Presión» o «por Ráfaga»). El daño de caer, en huecos.ts. */
export function empujeDe(efectos: EfectoCalculado[]): number {
  return efectos
    .filter((e) => e.valor !== null && /^(de )?empuje( por (presion|rafaga))?$/.test(normal(e.tipo)))
    .reduce((s, e) => s + e.valor!, 0);
}

export const RESTA_LESION: Record<NivelIntensidad, number> = { básico: 1, medio: 3, crítico: 5 };
export const RESTA_CONFUSION: Record<NivelIntensidad, number> = { básico: 5, medio: 7, crítico: 10 };

/** Fuka Kanjou: menos daño en sus próximas ofensivas. */
export const CALMADO = "Agresividad sofocada";
/** Gasta una de esas ofensivas al lanzarla: su daño baja contra todos a los que alcance (dañoDe). */
export function calmar(p: Participante, t: TecnicaLanzada): void {
  const e = p.efectos.find((x) => x.nombre === CALMADO);
  if (!e || !dañoDe(t)) return;
  t.calmada = e.valor;
  e.usos = (e.usos ?? 1) - 1;
  if (e.usos <= 0) p.efectos = p.efectos.filter((x) => x !== e);
}

/** Aplica al cuerpo lo que restan los efectos al recibirlos (normas 14). */
export function aplicarEfecto(p: Participante, e: EfectoActivo, otroGolpe = false): void {
  if (esAlterado(e.nombre) && !masLargo(p, e)) return;
  const c = p.cuerpoActual;
  switch (e.nombre) {
    case "Sangrado":
      // Normas 14.1 (Ivan, 26-12-2026): al recibirlo, 1 de Salud y 1 más por cada Sangrado que siga abierto.
      // El medio y el crítico, además, por turno (finDeTurno).
      sangrar(p, 1 + p.efectos.filter((x) => x.nombre === "Sangrado").length);
      break;
    case "Infección": {
      // Normas 14: los puntos de Infección se suman en uno solo.
      const previa = p.efectos.find((x) => x.nombre === "Infección");
      if (previa) {
        previa.valor += e.valor;
        return;
      }
      break;
    }
    case DESARMADO:
      if (noSeDesarma(p) || p.efectos.some((x) => x.nombre === DESARMADO)) return;
      break;
    case PARO:
      // Doku Outsu: otro disparo no alarga ni acorta la cuenta.
      if (p.efectos.some((x) => x.nombre === PARO)) return;
      break;
    case PETRIFICADO:
      // Otra onda no lo vuelve a empezar.
      if (p.efectos.some((x) => x.nombre === PETRIFICADO)) return;
      break;
    case ATURDIDO: {
      // Otro no se suma: vale el que más dure (aturdido.ts).
      const ya = p.efectos.find((x) => x.nombre === ATURDIDO);
      if (ya && (ya.turnos ?? 0) >= (e.turnos ?? 0)) return;
      p.efectos = p.efectos.filter((x) => x !== ya);
      break;
    }
    case APLASTADO:
      p.efectos = p.efectos.filter((x) => x.nombre !== APLASTADO);
      break;
    case CALMADO:
      // Otra vez no se suma: vuelve a contar.
      p.efectos = p.efectos.filter((x) => x.nombre !== CALMADO);
      break;
    case "Lesión":
      c.velocidad -= RESTA_LESION[e.nivel!];
      break;
    case "Confusión":
      c.sigilo -= RESTA_CONFUSION[e.nivel!];
      break;
    case "Parálisis":
      // La de una técnica que se mantiene, o la del lodo: se renueva, no se suma.
      if (e.origen) {
        for (const previa of p.efectos.filter((x) => x.nombre === e.nombre && x.origen === e.origen)) quitarEfecto(p, previa);
        p.efectos = p.efectos.filter((x) => !(x.nombre === e.nombre && x.origen === e.origen));
      }
      // El barro solo frena: siempre le queda 1 de Velocidad para salir andando (barro.ts).
      if (e.origen === NURUMASHI) e = { ...e, valor: Math.min(e.valor, Math.max(0, c.velocidad - 1)) };
      c.velocidad -= e.valor;
      break;
    case "Bloqueo":
      c.tenketsu -= e.valor;
      break;
    case "Mareo":
      c.sigilo -= e.valor;
      break;
    case "Chakra drenado":
      if (!e.porTurno) {
        p.chakra = Math.max(0, p.chakra - e.valor);
        return;
      }
      break;
    default:
      if (e.nombre.startsWith("Reducción de ")) {
        const k = Object.entries(NOMBRE_CUERPO).find(([, n]) => e.nombre === `Reducción de ${n}`)?.[0] as keyof Cuerpo | undefined;
        if (k) c[k] -= e.valor;
        // Reducción de la misma técnica: se renueva, no se suma. Salvo entre los golpes de un mismo
        // lanzamiento: cada sol del Kajosatsu que impacta resta lo suyo (Ivan, 17-12-2026).
        const previas = otroGolpe ? [] : p.efectos.filter((x) => x.nombre === e.nombre && x.origen && x.origen === e.origen);
        for (const previa of previas) quitarEfecto(p, previa);
        if (previas.length) p.efectos = p.efectos.filter((x) => !previas.includes(x));
      }
      if (e.nombre === "Inmovilización") p.atrapado = 0;
  }
  for (const k of Object.keys(c) as (keyof Cuerpo)[]) c[k] = Math.max(0, c[k]);
  // Daño por Turno de la misma técnica: se renueva (valor y turnos), no se acumula.
  // Si ya lo tenía de un turno anterior, sigue cobrándose sin esperar al siguiente.
  if (e.nombre === "Daño por Turno" && e.origen && p.efectos.some((x) => x.nombre === e.nombre && x.origen === e.origen && !x.reciente)) delete e.reciente;
  if (e.nombre === "Daño por Turno" && e.origen) p.efectos = p.efectos.filter((x) => !(x.nombre === e.nombre && x.origen === e.origen));
  p.efectos.push(e);
}

/** Devuelve al cuerpo lo que restaba un efecto que se acaba (Parálisis, Reducción). */
export function quitarEfecto(p: Participante, e: EfectoActivo): void {
  if (e.nombre === "Parálisis") p.cuerpoActual.velocidad = Math.min(p.cuerpo.velocidad, p.cuerpoActual.velocidad + e.valor);
  const k = Object.entries(NOMBRE_CUERPO).find(([, n]) => e.nombre === `Reducción de ${n}`)?.[0] as keyof Cuerpo | undefined;
  if (k) p.cuerpoActual[k] = Math.min(p.cuerpo[k] + mejoraActual(p, k), p.cuerpoActual[k] + e.valor);
  if (e.aumento) moverAumento(p, e.aumento, -1);
  quitarGenbusou(p, e.nombre, e.valor);
  // Kuroyuketsu (sangre.ts): el Chakra máximo vuelve; el Chakra, no.
  if (e.nombre === "Chakra máximo sellado") p.chakraMax += e.valor;
}

/** Normas 13.8: quien se libera deja de estar inmovilizado. */
export function liberar(p: Participante): boolean {
  quitarTorpeza(p);
  salirDelAgua(p);
  const antes = p.efectos.length;
  delete p.enSombraDe;
  delete p.rangoDeSombra;
  p.efectos = p.efectos.filter((e) => e.nombre !== "Inmovilización" && e.nombre !== "Abrazo" && e.origen !== SHURYO);
  p.efectos = p.efectos.filter((e) => e.nombre !== CONTROL_FISICO && e.nombre !== BAJO_CONTROL);
  p.atrapado = 0;
  // Lo que duraba mientras siguiera atrapado (agarres.ts).
  for (const e of p.efectos.filter((x) => x.mientras === "Inmovilización")) quitarEfecto(p, e);
  p.efectos = p.efectos.filter((x) => x.mientras !== "Inmovilización");
  return p.efectos.length < antes;
}

const masNivelContraEsquiva = (atq: Participante, t: TecnicaLanzada) => (dañoDe(t) > 0 ? reglasDe(atq).reduce((s, r) => s + (r.regla.nivelContraEsquiva ?? 0), 0) : 0);
/** Nivel que tiene que alcanzar la Esquiva para evitarla. */
export const nivelContraEsquiva = (c: Combate, atq: Participante, obj: Participante, t: TecnicaLanzada): number =>
  Math.min(5, t.nivel + masNivelContraEsquiva(atq, t) + (t.hilo ? 1 : 0)) - menosNivelDeTsuga(c, atq, obj, t);

/** Normas 13.2 y 6.2: PV, Chakra o una estadística de cuerpo a 0 → inconsciente. */
export function estaInconsciente(p: Participante): boolean {
  const c = p.cuerpoActual;
  // Las invocaciones no tienen Chakra propio (usan el del invocador).
  if (p.efectos.some((e) => e.nombre === "Asfixia" || e.nombre === "Inconsciencia") || desmayadoPorToxina(p)) return true;
  return p.vida <= 0 || (p.chakra <= 0 && (!p.invocador || reservaPropia(p))) || c.salud <= 0 || (c.velocidad <= 0 && !paralizadoDelTodo(p)) || c.tenketsu <= 0 || c.sigilo <= 0;
}

/** Resta Vida. Con la Bendición de Miko Okage no baja de 1 (Ivan, 17-12-2026), salvo que ya estuviera a 0. */
export function perderVida(p: Participante, cantidad: number): void {
  const suelo = p.vida > 0 && p.efectos.some((e) => e.nombre === "Bendición") ? 1 : 0;
  const antes = p.vida;
  // Las bestias y el dragón Kujaku aguantan choques, no puntos de Vida (seres.ts).
  if (p.invocacion?.porGolpes && cantidad > 0) cantidad = 1;
  p.vida = Math.max(suelo, p.vida - Math.max(0, cantidad));
  // Youkai: recibe el daño como pérdida de Chakra.
  if (p.chakraEsVida) p.chakra = Math.min(p.chakra, p.vida);
  // Kai Denpa: lo que pierde lo siente su víctima (cuerpo-ajeno.ts).
  apuntarDolor(p, antes - p.vida);
  apuntarNexo(p, antes - p.vida);
  if (p.vida < antes) despertar(p);
}

export function recibir(p: Participante, daño: number, efectos: EfectoActivo[], t?: TecnicaLanzada, espalda = false, golpe = !!t, /** Se había defendido (Bloqueo o choque) y esto es lo que pasa. */ defendido = false): Pick<ResultadoAtaque, "vidaReceptor" | "inconsciente" | "muerte" | "efectos" | "manta" | "dado" | "critico"> {
  const yaA0 = p.vida <= 0;
  // Hadae (INTO003R): inmune a lo que corta o clava; el resto del daño baja un porcentaje (pactos.ts).
  const hadae = t ? conHadae(p, t, daño) : null;
  if (hadae) {
    daño = hadae.daño;
    if (hadae.inmune) efectos = [];
  }
  // Kuma Kutsemono (INOS102E): a un espíritu no le afectan (oso-fantasma.ts).
  const fantasma = !!t && atraviesaAlFantasma(p, t);
  if (fantasma) {
    daño = 0;
    efectos = [];
  }
  // La bestia Kujaku (seres.ts).
  const arroja = !!t && inmuneAArrojadizas(p, t);
  // Choetsu (arena.ts).
  const transito = !!t && atraviesaLaArena(p, t);
  if (arroja || transito) {
    daño = 0;
    efectos = [];
  }
  // Dōka (DOKA101B): el material aguanta mejor unas cosas y peor otras (materiales.ts).
  if (t) daño = dañoSegunMaterial(p, t, daño);
  const aumentado = t ? conDañoAumentado(p, t, daño) : undefined;
  if (aumentado) daño = aumentado.daño;
  // Koujin, Gomu (DOKA103E): la mitad del Taijutsu vuelve a quien golpea (goma.ts).
  const goma = reflejoDeGoma(p, t, daño);
  if (goma) {
    daño -= goma;
    p.reflejado = goma;
  }
  // Voluntad de Fuego (SARU101B): resta a cada golpe que recibe (medidores.ts).
  if (t && daño > 0 && p.voluntad) daño = Math.max(0, daño - p.voluntad);
  // Hari Bunshin (clones.ts).
  if (t && daño > 0) daño = golpeAlClon(p, t, daño);
  const haceDaño = daño > 0;
  let manta: string | undefined;
  let amortiguado: string | undefined;
  // Resistencia a Katon (Pakura; Ivan, 16-12-2026): pasiva, resta a cada golpe de Katon.
  if (t && p.resistencias?.katon && elementoLanzada(t).includes("katon")) daño = Math.max(0, daño - p.resistencias.katon);
  if (t && daño > 0) {
    // Resistencia a Bukijutsu (Tajuken) y a Cortes y Clavadas (Konjiki): pasivas, restan a cada golpe de los suyos.
    if (p.resistencias?.bukijutsu && esBukijutsu(t)) daño = Math.max(0, daño - p.resistencias.bukijutsu);
    if (p.resistencias?.taijutsu && /taijutsu/.test(normal(t.naturaleza))) daño = Math.max(0, daño - p.resistencias.taijutsu);
    if (p.resistencias?.cortes && cortaOClava(t)) daño = Math.max(0, daño - p.resistencias.cortes);
  }
  // Dankai-1: Ganbari (INOS003R; Ivan, 21-12-2026): mientras la mantiene, resta a cada golpe de arma
  // empuñada o arrojada (y de sello explosivo); no a los jutsus, aunque lancen proyectiles. Los efectos entran.
  if (t && daño > 0 && (t.arma || t.explosivo || (modoArmaDe(t) && !t.proyectil))) daño = Math.max(0, daño - pielDe(p));
  // Barreras contra armas: paran su daño y, mientras aguanten, cualquier efecto del arma (Ivan, 17-12-2026).
  if (t && p.escudoArmas) {
    for (const b of p.escudoArmas) {
      if (!modoArmaDe(t) || (b.soloArrojadizas && modoArmaDe(t) !== "arrojadiza")) continue;
      if (b.nivel !== undefined && t.proyectil && t.nivel > b.nivel) continue;
      const para = Math.min(b.valor, daño);
      b.valor -= para;
      daño -= para;
      efectos = [];
      if (!daño) break;
    }
    p.escudoArmas = p.escudoArmas.filter((b) => b.valor > 0);
  }
  // Suika No Jutsu: amortigua un golpe físico directo con Hidratación; los efectos entran igual.
  if (t && p.amortigua && daño > 0 && (modoArmaDe(t) || /taijutsu/.test(normal(t.naturaleza)))) {
    const h = p.recursos?.Hidratación;
    const para = Math.min(p.amortigua.valor, daño, h ? h.valor * p.amortigua.cada : 0);
    if (para > 0 && h) {
      h.valor -= Math.ceil(para / p.amortigua.cada);
      daño -= para;
      amortiguado = `${p.nombre} amortigua ${para} de daño con Hidratación (le quedan ${h.valor})`;
    }
    delete p.amortigua;
  }
  // Resistencia contra ninjutsu elemental: para ese daño antes que la Vida (Ivan, 14-12-2026).
  if (t && esElemental(t) && p.escudoElemental && daño > 0) {
    const para = Math.min(p.escudoElemental, daño);
    p.escudoElemental -= para;
    daño -= para;
  }
  // Henjinshiki: la manta para el golpe; si aguanta, no toca el cuerpo y no hay efectos.
  const rompe = t && golpe ? dañoSi(t, "defensa") : 0;
  const m = t && daño > 0 ? mantaDe(p) : undefined;
  if (m) {
    const para = Math.min(m.valor, daño);
    // El daño de más «a defensas» la gasta, sin quitar más Vida.
    m.valor = Math.max(0, m.valor - para - rompe);
    daño -= para;
    if (daño === 0) efectos = [];
    manta = `${m.tecnica} para ${para} de daño${m.valor > 0 ? ` (le quedan ${m.valor} de Resistencia)` : " y se rompe"}${daño ? `; pasan ${daño}` : ": no llega al cuerpo"}`;
  }
  // Sabaku No Yoroi: la armadura de arena, igual (satetsu.ts).
  const arena = t ? pararConArena(p, daño, rompe) : null;
  if (arena) {
    daño = arena.daño;
    if (daño === 0) efectos = [];
  }
  // Las armaduras mantenidas (armaduras.ts): también las gasta el daño «a defensas» o «a armaduras».
  const puesta = t ? pararConArmadura(p, t, daño, rompe, { espalda, sorpresa: !!p.sorpresa }) : null;
  if (puesta) {
    if (puesta.inmune || (daño > 0 && puesta.daño === 0)) efectos = [];
    daño = puesta.daño;
  }
  // Kikaichū No Tate: los insectos de la piel paran el daño y todos los efectos (kikaichu.ts).
  const tate = t && golpe && !defendido ? pararConTate(p, t, daño, efectos.length > 0) : null;
  if (tate) {
    daño = tate.daño;
    efectos = [];
  }
  // Katsuyu Bunretsu: la babosa que lleva para el daño antes que la Vida (babosas.ts).
  let babosa: string | undefined;
  if (t && daño > 0) {
    const b = babosaPara(p, daño);
    daño = b.daño;
    babosa = b.frase;
    if (!daño) efectos = [];
  }
  // Normas 14: el Escudo del Gigante y cualquier Resistencia que pare el daño antes que la Vida.
  if (p.escudo && daño > 0) {
    const para = Math.min(p.escudo, daño);
    p.escudo -= para;
    daño -= para;
    if (t && !daño) efectos = [];
  }
  // La armadura que resta siempre va detrás de las que se gastan, y solo cuenta la mayor (Ivan, 30-12-2026).
  let resta: string | undefined;
  if (t && daño > 0) {
    const a = armaduraQueResta(p, espalda);
    if (a.valor > 0) {
      const para = Math.min(a.valor, daño);
      daño -= para;
      resta = `${a.tecnica} resta ${para} de daño${daño ? "" : ": no llega al cuerpo"}`;
      if (!daño) efectos = [];
    }
  }
  // Bendición (Miko Okage): una ofensiva de daño necesita superarla para aplicar sus efectos.
  const bendicion = Math.max(0, ...p.efectos.filter((e) => e.nombre === "Bendición").map((e) => e.valor));
  if (t && haceDaño && bendicion && daño <= bendicion) efectos = [];
  if (t) efectos = conResistencias(p, efectos, t);
  // Ōkami No Mamori (INLO303E; Ivan, 21-12-2026): mientras la mantiene, el lobo resta su valor al
  // primer golpe de cada turno que le llega; lo que sobra se pierde y los efectos entran igual.
  let lobo: string | undefined;
  if (t && daño > 0 && !p.guardiaUsada) {
    const g = guardiaDe(p);
    if (g) {
      const para = Math.min(g.valor, daño);
      daño -= para;
      p.guardiaUsada = true;
      lobo = `${g.tecnica}: el lobo absorbe ${para} de daño`;
    }
  }
  // Yamata: la mitad se la lleva la serpiente (sapos-serpientes.ts).
  let yamata: string | undefined;
  if (daño > 0) {
    const y = compartirConYamata(p, daño);
    daño = y.daño;
    yamata = y.frase;
  }
  // Crítico (13.1; Ivan, 22-12-2026): cada golpe que llega al cuerpo con daño tira 1d20, sea del PJ o de
  // un NPC; con un 20, +50 % del daño que entra (ya sin lo que paran defensas y resistencias).
  const dado = golpe && daño > 0 ? tirarDado(20) : undefined;
  const critico = dado !== undefined && esCritico(dado) ? Math.floor(daño / 2) : 0;
  daño += critico;
  perderVida(p, daño);
  if (t) desestabilizar(p, daño);
  const otroGolpe = !!t?.golpeados?.includes(p.nombre);
  if (t?.golpes && efectos.length && !otroGolpe) t.golpeados = [...(t.golpeados ?? []), p.nombre];
  // El fuego descongela; el hielo y el agua apagan (alterados.ts).
  const elemento = t && golpe && !fantasma && !transito && !arroja && (daño > 0 || efectos.length) ? alTocarle(p, efectos, t) : null;
  for (const e of efectos) aplicarEfecto(p, e, otroGolpe);
  return {
    efectos,
    vidaReceptor: `${p.vida} / ${p.vidaMax}`,
    ...(estaInconsciente(p) ? { inconsciente: true } : {}),
    ...(yaA0 && daño > 0 ? { muerte: true } : {}),
    ...(dado !== undefined ? { dado } : {}),
    ...(critico ? { critico } : {}),
    ...(transito || manta || arena || puesta || tate || amortiguado || babosa || lobo || resta || aumentado?.frase || yamata || fantasma || arroja || elemento || hadae?.frase ? { manta: [elemento ?? "", transito ? `${t!.nombre} atraviesa a ${p.nombre}, deshecho en arena: no le hace nada` : "", arroja ? `A ${p.nombre} no le hacen nada las armas arrojadizas sin chakra` : "", fantasma ? `${t!.nombre} atraviesa a ${p.nombre}, que es fantasmal: no le hace nada` : "", hadae?.frase, aumentado?.frase, amortiguado, manta, arena?.frase, puesta?.frase, tate?.frase, babosa, resta, lobo, yamata].filter(Boolean).join("; ") } : {}),
  };
}

/**
 * Manta defensiva (Henjinshiki, YANG201E; Ivan, 16-12-2026): una técnica con
 * Resistencia y Sangrado o Lesión «al atacante cuerpo a cuerpo». Sin mantenimiento, cubre el
 * cuerpo hasta que se rompe su Resistencia, la desactiva o acaba el combate; quien la golpea cuerpo a
 * cuerpo recibe ese efecto (contraataque, patrón 13), aunque no la atraviese.
 */
export function ponerManta(p: Participante, t: TecnicaLanzada): string[] {
  const valor = resistenciaDe(t);
  if (valor <= 0 || !t.efectos.some((e) => / al atacante cuerpo a cuerpo$/i.test(e.tipo) && tipoNoDaño(e.tipo))) return [];
  p.efectos = [...p.efectos.filter((x) => x.nombre !== "Manta"), { nombre: "Manta", valor, nivel: null, turnos: null, origen: t.id, tecnica: t.nombre }];
  return [`${t.nombre}: manta con ${valor} de Resistencia hasta que se rompa, la desactive o acabe el combate`];
}
/** «−[X] (extra) de Daño de armas convencionales» de sus mantenidas, sumado (Dankai-1: Ganbari y sus mejoras). */
const PIEL = /^[−-](\d+) (?:extra )?de dano de armas convencionales$/;
export function pielDe(p: Participante): number {
  let total = 0;
  for (const m of p.mantenidas) for (const e of m.efectos ?? []) total += Number(PIEL.exec(normal(e.tipo).trim())?.[1] ?? 0);
  return total;
}
/**
 * La Armadura (la que resta siempre lo mismo a cada golpe y no se gasta): «[X] de Daño recibido menos» de sus
 * mantenidas (Rakanken, Shachihoko, Senninka Completo, los materiales de Dōka) y el caparazón de Kame Koukaku
 * (posiciones.ts). Con varias, solo la mayor (Ivan, 30-12-2026).
 */
export function armaduraQueResta(p: Participante, espalda: boolean): { valor: number; tecnica: string } {
  const todas = p.mantenidas.map((m) => ({ valor: valorDe(m.efectos ?? [], /^de dano recibido menos$/), tecnica: m.nombre }));
  todas.push({ valor: caparazon(p, espalda), tecnica: "Kame Koukaku" });
  return todas.reduce((a, b) => (b.valor > a.valor ? b : a));
}
/**
 * Nekomata Mode (IZUN303E; Ivan, 22-12-2026: «perfecto»): mientras lo mantiene, cada golpe suyo que
 * hace daño le da [CCK/2] de Vida y 25 de Chakra; ese Chakra lo pierde el rival (no más del que tiene).
 */
export function drenar(atq: Participante, obj: Participante, r: ResultadoAtaque, perdida: number): string | null {
  if (r.receptor !== obj.nombre || perdida <= 0) return null;
  const de = (re: RegExp) => atq.mantenidas.reduce((s, m) => s + valorDe(m.efectos ?? [], re), 0);
  const vida = de(/^de vida drenada por golpe$/);
  if (!vida) return null;
  const chakra = Math.min(obj.chakra, de(/^de chakra drenado por golpe$/));
  obj.chakra -= chakra;
  atq.chakra = Math.min(atq.chakraMax, atq.chakra + chakra);
  atq.vida = Math.min(atq.vidaMax, atq.vida + vida);
  return `${atq.nombre} drena a ${obj.nombre}: +${vida} de Vida (${atq.vida} / ${atq.vidaMax} PV) y ${chakra} de Chakra, que ${obj.nombre} pierde (${obj.chakra} / ${obj.chakraMax}).`;
}
/** «Absorbe [X] del daño al usuario por golpe, una vez por turno» de una mantenida (Ōkami No Mamori). */
const GUARDIA = /^absorbe (\d+) del dano al usuario por golpe, una vez por turno/;
export function guardiaDe(p: Participante): { valor: number; tecnica: string } | null {
  for (const m of p.mantenidas)
    for (const e of m.efectos ?? []) {
      const g = GUARDIA.exec(normal(e.tipo).trim());
      if (g) return { valor: Number(g[1]), tecnica: m.nombre };
    }
  return null;
}
export const mantaDe = (p: Participante) => p.efectos.find((e) => e.nombre === "Manta" && e.valor > 0);

/** La manta rota se va con su contraataque, después de devolver el último golpe. */
export function quitarMantaRota(p: Participante | undefined): void {
  const rota = p?.efectos.find((e) => e.nombre === "Manta" && e.valor <= 0);
  if (p && rota) p.efectos = p.efectos.filter((e) => e !== rota && !(e.nombre === "Contraataque" && e.origen === rota.origen));
}

/**
 * Enfrenta la última técnica del atacante con la defensa del objetivo
 * (normas 13.1, 13.4, 13.7, 13.8). Para «choque», el objetivo tiene que haber
 * lanzado ya su técnica de choque (registrarTecnica). Cambia el combate.
 */
/**
 * Quien se defiende de un ataque con una técnica no lo esquiva después (Ivan, 22-12-2026): ya la
 * ha enfrentado a él o, si es el PJ, la eligió en las ventanas y ya la ha lanzado.
 */
const defendidoConTecnica = (c: Combate, p: Pendiente, o: Participante): boolean =>
  !!p.conTecnica?.includes(o.nombre) || (!!o.esPJ && !!c.planPJ?.reacciones.some((r) => r.ataque === p.id && r.defensa === "tecnica" && r.lanza?.lanzada));

/** Un ataque contra alguien, con su reacción, en su segundo, y lo que ese golpe corta de lo que viene detrás (segundos.ts; Ivan, 25-12-2026). */
export function resolverAtaque(
  c: Combate,
  nombreAtacante: string,
  nombreObjetivo: string,
  defensa: Defensa,
  opciones: Parameters<typeof resolverSinCortar>[4] = {},
): ResultadoAtaque | { motivo: string } {
  const a = buscarParticipante(c, nombreAtacante);
  // Lo que aún espera al jugador no se resuelve: el turno no avanza (lo rechaza conPendiente).
  const espera = a && pendienteDe(c, a, opciones.tecnica);
  if (espera && esperaAlJugador(c, espera, opciones.respuesta)) return resolverSinCortar(c, nombreAtacante, nombreObjetivo, defensa, opciones);
  avanzar(c);
  const o = buscarParticipante(c, conClonSolido(c, nombreObjetivo));
  const x = a ? pendienteDe(c, a, opciones.tecnica) : undefined;
  const foto = fotoDeFila(c, x);
  const deFrente = chocarDeFrente(c);
  if (deFrente.length) c.hecho = [...(c.hecho ?? []), ...deFrente];
  const gastado = motivoChocado(x);
  if (gastado) return { motivo: [...loHecho(c), gastado].join(" ") };
  // Avisó al arrojar la suya de que desviaría esta (Ivan, 26-12-2026).
  const avisada = a && o && a !== o && x && defensa !== "fuera_de_alcance" ? armaAvisada(c, x, o) : undefined;
  if (avisada) defensa = "choque";
  const cruce = a && o && x && defensa === "choque" ? conLoQueYaLanzo(c, x, (avisada ? undefined : quienLoProtege(c, a, o)) ?? o, avisada) : null;
  if (cruce && "motivo" in cruce) return cruce;
  llevarPegados(c);
  const aSuSitio = ponerDondeLePilla(x, o);
  const salen = [a?.pos, o?.pos].map((q) => q && { ...q });
  const dado = resolverSinCortar(c, nombreAtacante, nombreObjetivo, defensa, opciones);
  const r = "motivo" in dado || !dado.desviadas ? dado : alSuelo(c, a!, o!, x?.tecnica ?? a!.ultima!, dado, dado.desviadas, salen);
  cruce?.acabar(!("motivo" in r), a!);
  aSuSitio("receptor" in r && r.receptor === o?.nombre);
  if ("motivo" in r) return r;
  if (a && o && x?.tecnica.pega) r.resumen += ` ${pegarSellos(c, a, o, x.tecnica, r.receptor === o.nombre)}`;
  if (a && x?.tecnica.pegadoA) r.resumen = [r.resumen, alcanzaAlDueño(c, a, x)].filter(Boolean).join(" ");
  // Lo ha alcanzado o ha tenido que defenderse: ya saben dónde está (oculto.ts).
  if (a && o && a !== o && !r.falla && (r.receptor === o.nombre || ["esquiva", "bloqueo", "choque"].includes(defensa)) && descubrir(o)) r.resumen += ` Ya se ve dónde está ${o.nombre}.`;
  const cortado = cortarFila(c, foto);
  // Lo que sigue: hasta el siguiente ataque, moviéndose quien lo hubiera declarado.
  const antes = loHecho(c);
  avanzar(c);
  const mas = [...cortado, ...loHecho(c)].join(" ");
  return antes.length || mas ? { ...r, resumen: [...antes, r.resumen, mas].filter(Boolean).join(" ") } : r;
}

/** Las armas que se desvían al chocar caen donde se cruzan y se pueden recoger (Ivan, 25-12-2026). */
function alSuelo(c: Combate, a: Participante, o: Participante, t: TecnicaLanzada, { desviadas: _d, ...r }: ResultadoAtaque, d: NonNullable<ResultadoAtaque["desviadas"]>, [deA, deO]: (Punto | undefined)[]): ResultadoAtaque {
  const desde = t.tiro?.desde ?? deA;
  const suyo = d.suya.tiro?.desde ?? deO;
  if (!desde || !suyo) return r;
  const sitio = dondeSeCruzan(desde, t.tiro?.hacia ?? suyo, suyo, d.suya.tiro?.hacia ?? desde);
  const caen = [...dejarCaer(c, a, t, d.deAtacante, sitio), ...dejarCaer(c, o, d.suya, d.deObjetivo, sitio)];
  return caen.length ? { ...r, resumen: `${r.resumen} ${caen.join(". ")}.` } : r;
}

/**
 * Choca con algo que había lanzado como ataque, no como reacción: tiene que ir en el mismo segundo, y
 * al chocar se gasta (lo que sigue de él ya lo cuenta el choque). null si no es el caso.
 */
function conLoQueYaLanzo(c: Combate, x: Pendiente, choca: Participante, avisada?: Pendiente): { motivo: string } | { acabar: (hecho: boolean, atq: Participante) => void } | null {
  if (choca.reaccion || x.forcejeo) return null;
  const suyos = (c.pendientes ?? []).filter((y) => y !== x && y.atacante === choca.nombre && !y.pasado && !y.resueltoContra.length && !y.forcejeo && !y.sola);
  const ultimo = avisada ?? suyos.find((y) => y.tecnica === choca.ultima || (y.tecnica.id === choca.ultima?.id && y === suyos.at(-1)));
  if (!ultimo) return null;
  const y = ultimo.segundo === x.segundo ? ultimo : suyos.find((z) => z.segundo === x.segundo);
  if (!y) return { motivo: `${ultimo.tecnica.nombre} de ${choca.nombre} sale en el segundo ${ultimo.segundo} y ${x.tecnica.nombre} llega en el ${x.segundo}: no se cruzan (normas 13.1).` };
  const antes = choca.ultima;
  choca.ultima = y.tecnica;
  return {
    acabar: (hecho, atq) => {
      if (choca.ultima === y.tecnica) choca.ultima = antes;
      // El Tsūga que gana sigue por su línea.
      if (!hecho || (y.tecnica.taladro && !y.tecnica.parado)) return;
      // Se queda ahí hasta que acabe el turno, por si llevaba algo atado (finDeTrayectorias).
      y.chocado = atq.nombre;
      y.resueltoContra.push(atq.nombre);
      y.tocaAgua = [];
      if (y.tecnica.tiro) y.tecnica.parado = atq.nombre;
      for (const l of y.tecnica.tiro?.cono ?? []) l.parado ??= atq.nombre;
    },
  };
}

/** Defenderse gasta 1 acción de movimiento (plan.ts; Ivan, 22-12-2026). */
function resolverSinCortar(
  c: Combate,
  nombreAtacante: string,
  nombreObjetivo: string,
  defensa: Defensa,
  /** forma: cuántas serpientes (Hachi Hebi) o con qué ataque (Yamata). */
  opciones: { tecnica?: string; respuesta?: string; forma?: string; hacia?: Punto; /** Bloquea con la placa de la bandana (escudos.ts). */ bandana?: boolean; /** Quienes no tienen mejoras con las que reforzar un choque. */ sinRefuerzo?: string[] } = {},
): ResultadoAtaque | { motivo: string } {
  nombreObjetivo = conClonSolido(c, nombreObjetivo);
  const a = buscarParticipante(c, nombreAtacante);
  const o = buscarParticipante(c, nombreObjetivo);
  if (!a || !o || a === o) {
    const otro = a && !o ? motivoBlanco(c, a, nombreObjetivo, pendienteDe(c, a, opciones.tecnica)) : null;
    if (otro) return { motivo: otro };
    const r = resolverConReaccion(c, nombreAtacante, nombreObjetivo, defensa, opciones);
    // Quien estuviera subido al muro que se rompe.
    const caidas = "motivo" in r ? "" : resolverCaidas(c).join(" ");
    return "motivo" in r || !caidas ? r : { ...r, resumen: `${r.resumen} ${caidas}` };
  }
  const p = pendienteDe(c, a, opciones.tecnica);
  const otro = motivoBlanco(c, a, o.nombre, p, defensa);
  if (otro) return { motivo: otro };
  if (!p && a.ultima?.finta) return { motivo: `El Golpe Rápido de ${a.nombre} era una finta (Kensei No Mōi): no hay nada que resolver.` };
  if (p?.forcejeo) return acabarForcejeo(c, p, o, defensa, opciones.respuesta, () => resolverAtaque(c, a.nombre, o.nombre, "choque", { ...opciones, tecnica: p.tecnica.id }));
  const protege = defensa === "choque" ? quienLoProtege(c, a, o) : undefined;
  const pulso = defensa === "choque" && p && !protege ? abrirForcejeo(c, a, o, p, opciones) : null;
  if (pulso) return pulso;
  const t = p?.tecnica ?? a.ultima;
  const nada = (defensa === "fuera_de_alcance" ? null : motivoSoloResistir(t, o)) ?? motivoContraQuienControla(a, o);
  if (nada) return { motivo: nada };
  // Declaró antes que el ataque: solo tiene la Postura Defensiva (segundos.ts y postura.ts).
  const tarde = !!p && yaHabiaDeclarado(c, p, protege ?? o) && !(defensa === "choque" && (o.choque || armaAvisada(c, p, o)));
  const guardia = !!p && enGuardia(c, o, p) && !esIlusion(p.tecnica) && (defensa === "ninguna" || (esDefensaActiva(defensa) && (tarde || (!o.kawarimi && !(defensa === "esquiva" ? o.esquiva : o.bloqueo)))));
  if (tarde && !guardia && defensa !== "ninguna" && defensa !== "fuera_de_alcance") {
    return { motivo: `${(protege ?? o).nombre} declaró antes que ${a.nombre}: no puede reaccionar a ${p!.tecnica.nombre} (normas 13.1). Solo se defiende si está en Postura Defensiva, y entonces lo hace sola; resuélvelo con «ninguna».` };
  }
  const ciego = !guardia && p && noLoVeVenir(o, p) && (defensa === "bloqueo" || (defensa === "choque" && !protege && !(c.mapa && (o.reaccion ?? o.ultima)?.enMapa)));
  if (ciego) return { motivo: `${motivoNoLoVeVenir(o, p)} Resuélvelo con «ninguna».` };
  if (guardia) defensa = "ninguna";
  const activa = esDefensaActiva(defensa) && !p?.defendidoPor?.includes(o.nombre) && !yaDefendido(c, p, o, defensa) ? defensa : null;
  if (defensa === "esquiva" && p && defendidoConTecnica(c, p, o)) {
    return { motivo: `${o.nombre} ya se ha defendido de ${p.tecnica.nombre} con una técnica: ese ataque no lo puede esquivar después (normas 13.1). Si su técnica lo intercepta, «choque»; si no, «ninguna».` };
  }
  const no = activa ? motivoSinDefensa(o, activa, t, quienGasta(c, o), p?.segundo) : null;
  if (no) return { motivo: no };
  const mal = activa === "esquiva" && (!o.esPJ || p?.imita !== undefined) && opciones.hacia ? motivoEsquivaHacia(c, o, p, opciones.hacia) : null;
  if (mal) return { motivo: mal };
  // Un Golpe Rápido, o una técnica que interrumpe, como respuesta a un jutsu lo cancela (golpes.ts).
  const cancelado = defensa === "choque" && p ? cancelarConGolpeRapido(c, a, o, p, opciones) : null;
  if (cancelado && ("motivo" in cancelado || !cancelado.falla)) {
    if ("motivo" in cancelado) return cancelado;
    const despues = [...resolverCaidas(c), o.esPJ ? seguirPlan(c) : null].filter(Boolean).join(" ");
    return despues ? { ...cancelado, resumen: `${cancelado.resumen} ${despues}` } : cancelado;
  }
  if (cancelado) defensa = "ninguna";
  // Parar un ninjutsu con un arma creada cuenta como bloquear: 1 de movimiento, además de la acción del golpe.
  const conArma = defensa === "choque" && !!t && bloqueaConArma(o.reaccion ?? o.ultima, t) && !p?.defendidoPor?.includes(o.nombre);
  if (conArma && movimientosLibres(o) < 1) return { motivo: `A ${o.nombre} no le quedan acciones de movimiento: parar un ninjutsu con un arma creada cuenta como bloquear (normas 15.1). Se resuelve con «ninguna».` };
  const estaba = o.pos && { ...o.pos };
  const sola = guardia ? defenderEnPostura(c, o, p!, (d) => resolverConReaccion(c, nombreAtacante, nombreObjetivo, d, opciones)) : null;
  if (sola && !sola.falla) defensa = p!.defensas![o.nombre]!;
  const sinVerlo = guardia && !sola && noLoVeVenir(o, p!) ? motivoNoLoVeVenir(o, p!) : "";
  if (opciones.bandana && defensa === "bloqueo" && o.esPJ) {
    const sinPlaca = motivoBandana(o);
    if (sinPlaca) return { motivo: sinPlaca };
    o.conBandana = true;
  }
  const r = sola ?? resolverConReaccion(c, nombreAtacante, nombreObjetivo, defensa, opciones);
  delete o.conBandana;
  if ("motivo" in r) return r;
  if (sinVerlo) r.resumen = `${sinVerlo} ${r.resumen}`;
  if (r.receptor === o.nombre) avisarInstinto(o, a.nombre, t);
  if (protege) {
    // Ese ninjutsu ya ha chocado: no protege a nadie más.
    protege.reaccion = null;
    r.resumen = `${protege.nombre} se cruza para proteger a ${o.nombre}. ${r.resumen}`;
  }
  if (cancelado) r.resumen = `${cancelado.resumen} ${r.resumen}`;
  // Raiton, Katon y Suiton: dónde han tocado el agua o el fuego queda fijado en cuanto dan a alguien o los paran.
  if (p && !p.tocaAgua && !p.tocaFuego && (electrifica(p.tecnica) || esDeFuego(p.tecnica) || esDeAgua(p.tecnica) || esDeHielo(p.tecnica)) && !p.tecnica.forma && !radioDeArea(p.tecnica) && !p.tecnica.tiro?.cono) {
    const parada = defensa === "choque" || defensa === "reflejo" || defensa === "ninguna" ? r.receptor !== o.nombre : defensa === "fuera_de_alcance" || !!(a.pos && estaba && obstaculoEntre(c, p.tecnica.tiro?.desde ?? a.pos, estaba));
    const toca = esDeAgua(p.tecnica) ? "tocaFuego" : "tocaAgua";
    const enElHielo = esDeFuego(p.tecnica) && !parada && !r.falla && !!estaba && enHielo(c, estaba);
    if (parada && !r.falla) p[toca] = [];
    else if (estaba && !r.falla && (!p.tecnica.tiro || p.tecnica.parado)) p[toca] = (toca === "tocaFuego" ? enFuego(c, estaba) : enAgua(c, estaba)) ? [estaba] : [];
    if (p[toca] && esDeFuego(p.tecnica)) p.tocaHielo = enElHielo ? [estaba!] : [];
  }
  if (p && (defensa === "choque" || defensa === "reflejo") && !p.conTecnica?.includes(o.nombre)) p.conTecnica = [...(p.conTecnica ?? []), o.nombre];
  let movido: string | null = null;
  // Bloquear algo que al final no pasa por donde está no gasta nada.
  if (activa && !(activa === "bloqueo" && r.falla)) {
    movido = gastarDefensa(c, o, activa, p, t, quienGasta(c, o), opciones.hacia);
    if (p) {
      p.defendidoPor = [...(p.defendidoPor ?? []), o.nombre];
      p.defensas = { ...p.defensas, [o.nombre]: activa };
    }
  }
  // Kawamawari: su contraataque del mismo instante es sigiloso (golpes.ts).
  if (p && defensa === "esquiva" && !r.falla && r.receptor !== o.nombre && esquivaEnElSitio(o, p.tecnica)) p.evadidoEnElSitio = [...(p.evadidoEnElSitio ?? []), o.nombre];
  if (conArma && !r.falla) {
    o.defendidos = (o.defendidos ?? 0) + 1;
    if (p) p.defendidoPor = [...(p.defendidoPor ?? []), o.nombre];
  }
  // Sansei Ame: un Katon que toque la nube la enciende.
  const fuego = [dispersarGases(c, a, o, t, defensa !== "fuera_de_alcance"), dispersarGases(c, o, a, defensa === "choque" ? (o.reaccion ?? o.ultima) : null, true), encenderBabas(c, a, o, t, defensa), encenderCenizas(c, a, o, t, defensa === "choque", defensa !== "fuera_de_alcance", opciones.respuesta)].filter(Boolean).join(" ");
  const sigue = o.esPJ ? seguirPlan(c) : null;
  const kawarimi = defensa === "esquiva" && o.kawarimi && r.receptor === null && !r.falla ? desaparecer(c, o, a) : null;
  // Kai Denpa, y la piedra de Aikou Ishi si acaba de caer quien la hizo.
  const caidas = resolverCaidas(c).join(" ");
  const agua = p ? [describirAgua(c, p), apagarConSuiton(c, p), hieloYAgua(c, p)].filter(Boolean).join(" ") : "";
  const ryoiki = ajustarRyoiki(c).join(" ");
  const ajeno = [...compartirNexos(c), ...compartirDolor(c), ...soltarPiedra(c), ...soltarCarceles(c), ...soltarPrisiones(c), ...salirDelSello(c), ...soltarIlusiones(c)].join(" ");
  const extra = [fuego, caidas, movido, sigue, kawarimi, agua, ajeno, ryoiki].filter(Boolean).join(" ");
  return extra ? { ...r, resumen: `${r.resumen} ${extra}` } : r;
}

function resolverConReaccion(
  c: Combate,
  nombreAtacante: string,
  nombreObjetivo: string,
  defensa: Defensa,
  /** forma: cuántas serpientes (Hachi Hebi) o con qué ataque (Yamata). */
  opciones: { tecnica?: string; respuesta?: string; forma?: string } = {},
): ResultadoAtaque | { motivo: string } {
  // Atacar a un clon ilusorio (clones.ts): objetivo «clon de X».
  const dueño = objetivoClon(nombreObjetivo);
  if (dueño && !buscarParticipante(c, nombreObjetivo)) return atacarClon(c, nombreAtacante, dueño, opciones);
  // El sapo de Yatai Kuzushi: objetivo «sapo de X».
  const sapo = objetivoSapo(c, nombreObjetivo);
  if (sapo) return atacarSapo(c, nombreAtacante, sapo, opciones);
  // Lo que retiene a alguien (Kubire, Supotto Denki, Yukinadare): objetivo «presa de X».
  const presa = objetivoPresa(c, nombreObjetivo);
  if (presa) return atacarPresa(c, nombreAtacante, presa, opciones);
  // La plataforma de Sabaku Fuyū: objetivo «plataforma de X».
  const plataforma = objetivoPlataforma(c, nombreObjetivo);
  if (plataforma) return atacarPlataforma(c, nombreAtacante, plataforma, opciones);
  // Las serpientes de Hachi Hebi: objetivo «serpiente de X».
  const serpiente = objetivoSerpiente(c, nombreObjetivo);
  if (serpiente) return atacarSerpiente(c, nombreAtacante, serpiente, opciones);
  // Los murciélagos de Yogyuu: objetivo «murciélago de X».
  const murcielago = objetivoMurcielago(c, nombreObjetivo);
  if (murcielago) return atacarMurcielago(c, nombreAtacante, murcielago, opciones);
  // Un muro de jutsu en pie: por su nombre o «muro de X» (terreno.ts).
  const muro = objetivoMuro(c, nombreObjetivo);
  if (muro) return atacarMuro(c, nombreAtacante, muro, opciones);
  const a = buscarParticipante(c, nombreAtacante);
  const o = buscarParticipante(c, nombreObjetivo);
  if (!a || !o) return resolverUltima(c, nombreAtacante, nombreObjetivo, defensa);
  // Encerrado en la carne de Gamaguchi Shibari: solo puede atacar la carne.
  const encerrado = a !== o ? motivoEncerrado(a) : null;
  if (encerrado) return { motivo: encerrado };
  // Senpō: Hakkei (SPGT303E; Ivan, 20-12-2026): «Mitad de Daño a los Lados». Tras el objetivo,
  // quienes estén a 3 m o menos de él reciben, cada uno como golpe aparte, la mitad del Daño y nada más.
  const p = pendienteDe(c, a, opciones.tecnica);
  if (p?.tecnica.taladro && p.resueltoContra.includes(o.nombre)) return { motivo: `${p.tecnica.nombre} golpea a cada uno una sola vez por turno, y a ${o.nombre} ya lo ha golpeado.` };
  // Un Tsūga sin punto, con varios rivales: va hacia el primero contra el que se resuelve.
  if (p?.tecnica.taladro && !p.tecnica.tiro && o.pos) {
    apuntar(a, p.tecnica, o.pos, true);
    if (p.aLaVez === undefined) atarASuDueno(c, a, p.tecnica);
  }
  // Bajo control, de piedra o sellado (cuerpo-ajeno.ts).
  const lanzo = p?.tecnica ?? a.ultima;
  // Lo que aún se carga (Doku Outsu, Koshi Tandan) no golpea hasta el turno siguiente.
  if (a.carga && a.carga.id === a.ultima?.id) return { motivo: `${a.nombre} todavía prepara ${a.carga.nombre}: sale al empezar el turno siguiente.` };
  const noVale = motivoContraSuVida(a, o) ?? motivoContraPiedra(o, lanzo, defensa) ?? (defensa === "ninguna" ? (motivoSoloControl(lanzo ?? undefined) ?? motivoYaSufrida(o, lanzo)) : null) ?? (a !== o && defensa !== "fuera_de_alcance" ? motivoEspiritu(a, lanzo) : null);
  if (noVale) return { motivo: noVale };
  const piedra = defensa !== "fuera_de_alcance" ? estatuaDe(o) : undefined;
  if (piedra) return atacarPresa(c, nombreAtacante, { dentro: o, presa: piedra }, opciones);
  // Raiton en el agua (electricidad.ts; Ivan, 23-12-2026): quien está en ella recibe el ataque aparte.
  if (p && defensa !== "fuera_de_alcance" && porElAgua(c, p).includes(o)) {
    const antes = enSuCamino(c, p)[0];
    if (antes) return { motivo: `${p.tecnica.nombre} llega antes a ${antes.nombre}: resuélvelo primero contra ${antes.nombre}, con su reacción; después, lo que corra por el agua.` };
    const entera = p.tecnica;
    const llega = entera.tiro?.cono ? parteDelCono(entera, 1) : entera;
    p.tecnica = descargaDe(llega);
    try {
      return conPendiente(c, a, o, opciones, () => {
        const r = resolverUltima(c, nombreAtacante, nombreObjetivo, defensa);
        return "motivo" in r ? r : { ...r, resumen: `La descarga le llega a ${o.nombre} por el agua. ${r.resumen}` };
      });
    } finally {
      p.tecnica = entera;
    }
  }
  // Ratto Rendan: quien está entre el salto y la caída, fuera del impacto, recibe los golpes aéreos (efectos-texto.ts).
  const aereo = p && defensa !== "fuera_de_alcance" ? golpeAereo(a, o, p.tecnica) : null;
  if (p && aereo) {
    const entera = p.tecnica;
    p.tecnica = aereo;
    try {
      return conPendiente(c, a, o, opciones, () => resolverUltima(c, nombreAtacante, nombreObjetivo, defensa));
    } finally {
      entera.golpesDados = aereo.golpesDados;
      p.tecnica = entera;
    }
  }
  // Técnicas de área (Ivan, 20-12-2026: «que el motor sepa de dónde sale y adónde va»): solo
  // alcanzan a quien esté dentro de su Radio, desde el usuario («a su alrededor»), desde el
  // centro que dijo el narrador o, si no lo dijo, desde el primer objetivo.
  // Contra quien no ha descubierto (oculto.ts; Ivan, 26-12-2026).
  const ciegas = defensa === "fuera_de_alcance" ? null : aCiegas(c, a, o, p?.tecnica ?? a.ultima, p);
  if (ciegas) return conPendiente<ResultadoAtaque>(c, a, o, opciones, () => ({ resumen: ciegas, daño: 0, receptor: null, efectos: [], falla: true }));
  const fuera = fueraDelArea(c, a, o, p?.tecnica ?? a.ultima, p?.resueltoContra ?? []);
  // Si se han ido todos, «fuera_de_alcance» lo cierra; si queda alguien dentro, se resuelve contra él.
  const vacia = defensa === "fuera_de_alcance" && !!p && !c.participantes.some((x) => x !== a && x.pos && !x.escapado && !estaInconsciente(x) && !fueraDelArea(c, a, x, p.tecnica, p.resueltoContra));
  if (fuera && !vacia) return { motivo: fuera };
  // Quien atraviesa la zona de un área en línea recta recibe su daño (Ivan, 22-12-2026).
  if (p?.tecnica.forma && p.cruzan?.includes(o.nombre) && defensa === "esquiva") return { motivo: `${o.nombre} ha atravesado la zona de ${p.tecnica.nombre}: recibe su daño, no puede esquivarlo.` };
  // Ha copiado la esquiva en el sitio del Nara que lo tiene en su sombra (imitar.ts).
  if (p?.libra?.includes(o.nombre)) return conPendiente<ResultadoAtaque>(c, a, o, opciones, () => ({ resumen: `${o.nombre} copia el giro con el que esquiva ${imitaA(o) ?? "el Nara"}: ${p.tecnica.nombre} no le da.`, daño: 0, receptor: null, efectos: [], falla: true }));
  // Proyectiles (trayectoria.ts; Ivan, 22-12-2026): van a un punto y dan a quien esté en la línea.
  // Un choque lo intercepta también quien no está en ella (13.7).
  if (p && vaEnRecta(p.tecnica) && !siguenALaReina(c, a, o, p.tecnica) && defensa !== "choque" && defensa !== "fuera_de_alcance") {
    const t = p.tecnica;
    if (!t.tiro && (enCono(t) || (!variosProyectiles(t) && t.arma !== "arrojadiza")) && o.pos && !p.resueltoContra.length) apuntar(a, t, o.pos, true);
    const x = motivoTrayectoria(c, p, o);
    if (x && "motivo" in x) return x;
    if (x) return conPendiente<ResultadoAtaque>(c, a, o, opciones, () => ({ resumen: x.falla, daño: 0, receptor: null, efectos: [], falla: true }));
  }
  if (p && p.resueltoContra.length && !p.resueltoContra.includes(o.nombre) && A_LOS_LADOS.test(p.tecnica.efectos.map((e) => normal(e.tipo)).join("|"))) {
    const primero = buscarParticipante(c, p.resueltoContra[0]!);
    if (o === a) return { motivo: `${p.tecnica.nombre} no alcanza a quien la lanza.` };
    if (primero?.pos && o.pos && distanciaEntre(primero.pos, o.pos) > LADOS_HAKKEI + 0.05) {
      return { motivo: `${o.nombre} está a ${Math.round(distanciaEntre(primero.pos, o.pos) * 10) / 10} m de ${primero.nombre}: la onda de ${p.tecnica.nombre} solo llega a ${LADOS_HAKKEI} m.` };
    }
    const entera = p.tecnica;
    p.tecnica = { ...entera, efectos: entera.efectos.filter((e) => e.valor !== null && esDaño(e.tipo)).map((e) => ({ ...e, valor: Math.floor(e.valor! / 2) })) };
    try {
      return conPendiente(c, a, o, opciones, () => resolverUltima(c, nombreAtacante, nombreObjetivo, defensa));
    } finally {
      entera.golpesDados = p.tecnica.golpesDados;
      p.tecnica = entera;
    }
  }
  // Un sello que estalla al llegar (herramientas.ts): el arma solo da al que está donde estalla; a los demás, la explosión.
  if (p?.tecnica.explosion && p.tecnica.centro && o.pos) {
    const entera = p.tecnica;
    const punto = centroDelArea(c, a, entera, [])!;
    const leDa = distanciaEntre(o.pos, punto) < MARGEN_PROYECTIL;
    const { arma: _a, clava: _c, hilo: _h, ...sinArma } = entera;
    const explosion = { ...sinArma, nombre: `Explosión de ${entera.nombre}`, efectos: entera.explosion! };
    p.tecnica = leDa ? entera : explosion;
    const r = (() => {
      try {
        return conPendiente(c, a, o, opciones, () => resolverUltima(c, nombreAtacante, nombreObjetivo, defensa));
      } finally {
        p.tecnica = entera;
      }
    })();
    if (!("motivo" in r)) {
      const estalla = !!entera.vuelo;
      entera.centro = punto;
      delete entera.vuelo;
      // Si la paran por el camino, no llega a estallar contra nadie más.
      if (estalla && !["choque", "reflejo"].includes(defensa) && entera.arrojadas?.some((n) => esGranada(partesDeArma(n).arma))) granadaRotaEn(c, a, punto);
      if (estalla && !["choque", "reflejo"].includes(defensa)) return { ...r, resumen: [r.resumen + alcanzarAlResto(c, a, p, explosion), encadenar(c, a, { sitio: punto, radio: entera.explosion!.find((e) => e.tipo === "de Radio")?.valor ?? 0 }, p, opciones.respuesta)].filter(Boolean).join(" ") };
    }
    return r;
  }
  // Hachi Hebi y Yamata: cuántas serpientes, o con qué ataque, van a este.
  if (p && (p.tecnica.manada || p.tecnica.id === "INSE203E")) return conCabezas(p, a, o, opciones.forma, defensa, () => conPendiente(c, a, o, opciones, () => resolverUltima(c, nombreAtacante, nombreObjetivo, defensa)));
  // Yogyuu: los murciélagos lo intentan hasta que uno muerde.
  if (p?.tecnica.bandada) return conPendiente(c, a, o, opciones, () => ataqueDeBandada(c, a, o, p.tecnica, opciones.forma, defensa, (d) => resolverUltima(c, nombreAtacante, nombreObjetivo, d)));
  // La gran ola del Kaihō Suishō (ola.ts).
  if (p?.tecnica.dragon) return resolverDragon(c, a, o, p, defensa, opciones, () => resolverUltima(c, nombreAtacante, nombreObjetivo, defensa));
  if (p?.tecnica.ola) return resolverOla(c, a, o, p, defensa, opciones, () => resolverUltima(c, nombreAtacante, nombreObjetivo, defensa));
  if (p?.tecnica.tiro?.cono && defensa !== "fuera_de_alcance") return resolverCono(c, a, o, p, defensa, opciones);
  const r = conPendiente(c, a, o, opciones, () => resolverUltima(c, nombreAtacante, nombreObjetivo, defensa));
  // El Tsūga que no rompe un muro de jutsu se queda ante él.
  const enPie = p?.tecnica.taladro && !("motivo" in r) ? c.mapa?.elementos.find((e) => p.tecnica.contraMuros?.[e.nombre] !== undefined) : undefined;
  if (enPie) p!.tecnica.parado = enPie.nombre;
  // Las dos líneas de un Gatsūga (tsuga.ts): un solo impacto a cada uno.
  if (p?.aLaVez !== undefined && !("motivo" in r) && (r.receptor === o.nombre || ["bloqueo", "choque", "reflejo"].includes(defensa))) yaImpactado(c, p, o);
  // Se para en quien le da o lo para; si lo esquivan, sigue su trayectoria.
  if (p?.tecnica.tiro && !p.tecnica.taladro && !variosProyectiles(p.tecnica) && !("motivo" in r) && (r.receptor === o.nombre || ["bloqueo", "choque", "reflejo"].includes(defensa))) p.tecnica.parado = o.nombre;
  return r;
}
/**
 * Varios proyectiles en cono (Ivan, 22-12-2026): contra cada uno va lo que llevan los que pasan
 * por él. Los que son un golpe cada uno, uno a uno; los que reparten el efecto, los que le llegan
 * a la vez, como un solo ataque con su parte. Cada proyectil se queda en el primero al que
 * alcanza; si lo esquiva, sigue.
 */
function resolverCono(c: Combate, a: Participante, o: Participante, p: Pendiente, defensa: Defensa, opciones: { tecnica?: string; respuesta?: string }): ResultadoAtaque | { motivo: string } {
  const cono = p.tecnica.tiro!.cono!;
  const cadaUno = (p.tecnica.golpes ?? 1) > 1;
  const llegan = lineasQueLlegan(c, p, o);
  // Un choque desde fuera de sus líneas (13.7) se enfrenta a todos los que siguen en el aire.
  const todas = llegan.length || defensa !== "choque" ? llegan : cono.filter((l) => !l.parado);
  const van = cadaUno ? todas.slice(0, 1) : todas;
  const entera = p.tecnica;
  if (!cadaUno && van.length) p.tecnica = parteDelCono(entera, van.length);
  let r: ResultadoAtaque | { motivo: string };
  try {
    r = conPendiente(c, a, o, opciones, () => resolverUltima(c, a.nombre, o.nombre, defensa));
  } finally {
    p.tecnica = entera;
  }
  if ("motivo" in r) return r;
  const para = r.receptor === o.nombre || ["bloqueo", "choque", "reflejo"].includes(defensa);
  for (const l of van) {
    l.hechos.push(o.nombre);
    if (para) l.parado = o.nombre;
  }
  const quedan = cadaUno ? lineasQueLlegan(c, p, o).length : 0;
  const cuantos = van.length && cono.length > 1 ? `A ${o.nombre} le llega${van.length > 1 ? "n" : ""} ${van.length} de ${cono.length} proyectiles${quedan ? `, y ${quedan} más: resuélvelo${quedan > 1 ? "s" : ""} aparte` : ""}. ` : "";
  return cuantos ? { ...r, resumen: cuantos + r.resumen } : r;
}
const A_LOS_LADOS = /mitad de dano a los lados/;

/** Radio de un área de ataque (no los de detección o vigilancia): «de Radio», «Central», «al Impactar», «de Área», «Radio/Rango». */
export const RADIO_DE_AREA = /^de radio( central| al impactar| de area|\/rango)?$/;

/**
 * Radio del área de una técnica. Enkaku Enshū No Jin (NARA103E; Ivan, 19-12-2026: «el alcance es
 * importante»): desde el usuario, su «Radio Central»; desde el extremo de una sombra ya extendida
 * (el narrador da el centro), su «Radio a Distancia», la mitad.
 */
export function radioDeArea(t: TecnicaLanzada): number {
  if (t.id === "NARA103E" && t.centro && !t.centroUsuario) return valorDe(t.efectos, /^de radio a distancia$/);
  return t.forma ? 0 : valorDe(t.efectos, RADIO_DE_AREA);
}

/** Áreas que salen del usuario: lo dice su texto (Ivan, 20-12-2026). */
export const CENTRO_USUARIO = /(a su alrededor|alrededor del usuario|alrededor de s[ií] mismo|con [ée]l (como centro|siempre de epicentro|de epicentro)|se centra en el usuario|en todas direcciones)/i;

/** Centro del área de una técnica: el usuario, el punto que dijo el narrador o el primer objetivo. */
export function centroDelArea(c: Combate, a: Participante, t: TecnicaLanzada, resueltos: string[]): { x: number; y: number } | null {
  if (t.centroUsuario) return a.pos ?? null;
  if (t.vuelo) return puntoDeExplosion(c, a, t);
  if (t.centro) return t.centro;
  return resueltos.length ? (buscarParticipante(c, resueltos[0]!)?.pos ?? null) : null;
}
/** Metros hacia delante hasta alguien, en la dirección en la que se apunta: conos y líneas se cortan en recto. */
export function metrosDelante(desde: { x: number; y: number }, a: { x: number; y: number }, hacia: { x: number; y: number } | null | undefined): number {
  const l = hacia ? distanciaPlana(desde, hacia) : 0;
  if (!hacia || l < 0.1) return distanciaEntre(desde, a);
  return Math.round((((a.x - desde.x) * (hacia.x - desde.x) + (a.y - desde.y) * (hacia.y - desde.y)) / l) * 10) / 10;
}

/** Cono o línea: desde el usuario hacia el centro que dio el narrador o el primer objetivo. */
function fueraDeLaForma(c: Combate, a: Participante, o: Participante, t: TecnicaLanzada, resueltos: string[]): string | null {
  if (!a.pos || !o.pos) return null;
  const d = distanciaEntre(a.pos, o.pos);
  // El largo es su Rango, que mira noLlega; si solo tiene Radio, el largo es ese Radio.
  const largo = rangoDe(t) > 0 ? 0 : valorDe(t.efectos, RADIO_DE_AREA);
  if (largo > 0 && metrosDelante(a.pos, o.pos, t.centro ?? (resueltos.length ? buscarParticipante(c, resueltos[0]!)?.pos : null)) > largo + 0.05) return `${o.nombre} está a ${Math.round(d * 10) / 10} m y ${t.nombre} llega a ${largo} m.`;
  const hacia = t.centro ?? (resueltos.length ? buscarParticipante(c, resueltos[0]!)?.pos : null);
  if (!hacia || d < 0.5) return null;
  const l = distanciaPlana(a.pos, hacia);
  if (l < 0.1) return null;
  const u = { x: (hacia.x - a.pos.x) / l, y: (hacia.y - a.pos.y) / l };
  const v = { x: o.pos.x - a.pos.x, y: o.pos.y - a.pos.y };
  const delante = u.x * v.x + u.y * v.y;
  const aparte = Math.abs(u.x * v.y - u.y * v.x);
  if (t.forma!.linea) {
    if ((delante > 0 || t.forma!.atras) && aparte <= t.forma!.linea / 2 + 0.05) return null;
    return `${o.nombre} no está en la línea de ${t.nombre} (${t.forma!.linea} m de ancho).`;
  }
  const grados = (Math.atan2(aparte, delante) * 180) / Math.PI;
  return grados <= t.forma!.cono! / 2 + 0.5 ? null : `${o.nombre} está fuera del cono de ${t.nombre} (${t.forma!.cono}°).`;
}

/** Hacia dónde va lo que aún no se ha resuelto: su centro, su primer objetivo o el único rival posible. */
function destinoDe(c: Combate, a: Participante, t: TecnicaLanzada, resueltos: string[]): { x: number; y: number } | null {
  return t.centro ?? objetivoDe(c, a, resueltos)?.pos ?? null;
}

/** A quién va: su primer objetivo o, sin resolver, el único rival posible. */
export function objetivoDe(c: Combate, a: Participante, resueltos: string[]): Participante | null {
  if (resueltos.length) return buscarParticipante(c, resueltos[0]!) ?? null;
  const rivales = c.participantes.filter((p) => p.pos && !p.escapado && !estaInconsciente(p) && delBandoPJ(c, p) !== delBandoPJ(c, a));
  return rivales.length === 1 ? rivales[0]! : null;
}

/** Si se apunta a un punto, también va en recta un jutsu de daño que no dice sus metros. */
export const rectaSiApunta = (t: TecnicaLanzada): boolean => vaEnRecta(t) || (dañoDe(t) > 0 && rangoDe(t) === 0 && vaEnRecta({ ...t, proyectil: true }));
/** Proyectiles y lo que se lanza en recta contra alguien: ni áreas, ni golpes de cerca, ni ilusiones o sombras (Yin). */
export function vaEnRecta(t: TecnicaLanzada): boolean {
  if (t.tiro || t.taladro) return true;
  if (esOla(t)) return false;
  // Sanpō Fūin estalla bajo los pies del objetivo.
  if (VAN_SOLAS.includes(t.id) || t.id === SANPO) return false;
  if (t.forma || radioDeArea(t) > 0 || /taijutsu|genjutsu|yin|dojutsu/.test(normal(t.naturaleza)) || t.arma === "empuñada" || alcanceDe(t.id)?.cuerpo) return false;
  return !!t.proyectil || cuantosProyectiles(t) > 0 || t.arma === "arrojadiza" || (dañoDe(t) > 0 && rangoDe(t) > METROS_CUERPO + 1);
}

/**
 * Lo que se dibuja en el mapa de una técnica que no es un círculo (Ivan, 22-12-2026): el cono,
 * cortado en recto; el área en línea recta, como una franja con su ancho (las dos, `puntos`); y un
 * proyectil, como una línea `hasta` donde llega (toda su trayectoria, desde donde salió).
 */
export function dibujoDe(c: Combate, a: Participante, t: TecnicaLanzada, resueltos: string[]): { puntos: { x: number; y: number }[] } | { hasta: { x: number; y: number }; x?: number; y?: number } | null {
  if (t.salvoCono) return sinFrente(c, a, t);
  if (t.tiro && t.taladro?.radio) {
    // Garōga Kaidō: una franja con su ancho.
    const { desde } = t.tiro;
    const fin = finDeTiro(c, t);
    const l = distanciaPlana(desde, fin) || 1;
    const [ux, uy, m] = [(fin.x - desde.x) / l, (fin.y - desde.y) / l, t.taladro.radio];
    const r = (n: number) => Math.round(n * 10) / 10 + 0;
    return { puntos: [[desde, m], [fin, m], [fin, -m], [desde, -m]].map(([q, k]) => ({ x: r((q as Punto).x - uy * (k as number)), y: r((q as Punto).y + ux * (k as number)) })) };
  }
  if (t.tiro) return { x: t.tiro.desde.x, y: t.tiro.desde.y, hasta: finDeTiro(c, t) };
  const hacia = a.pos ? destinoDe(c, a, t, resueltos) : null;
  if (!a.pos || !hacia || distanciaPlana(a.pos, hacia) < 0.1) return null;
  if (!t.forma) return vaEnRecta(t) ? { hasta: { x: hacia.x, y: hacia.y } } : null;
  const largo = rangoDe(t) || valorDe(t.efectos, RADIO_DE_AREA);
  if (largo <= 0) return null;
  const l = distanciaPlana(a.pos, hacia);
  const u = { x: (hacia.x - a.pos.x) / l, y: (hacia.y - a.pos.y) / l };
  /** Un punto a `d` metros hacia delante y `m` hacia un lado. + 0: sin «-0». */
  const punto = (d: number, m: number) => ({ x: Math.round((a.pos!.x + u.x * d - u.y * m) * 10) / 10 + 0, y: Math.round((a.pos!.y + u.y * d + u.x * m) * 10) / 10 + 0 });
  if (t.forma.linea) {
    const m = t.forma.linea / 2;
    const desde = t.forma.atras ? -largo : 0;
    return { puntos: [punto(desde, m), punto(largo, m), punto(largo, -m), punto(desde, -m)] };
  }
  const m = largo * Math.tan((t.forma.cono! * Math.PI) / 360);
  return { puntos: [punto(0, 0), punto(largo, m), punto(largo, -m)] };
}

/** Hacia dónde mira quien lanza un área «menos hacia delante» (Yadama): se fija al empezar a resolverla. */
const frenteDe = (c: Combate, a: Participante, t: TecnicaLanzada) => (t.frente ??= miraA(c, a) ?? undefined);

/** El círculo de un área sin el cono de delante, como contorno para el mapa. */
function sinFrente(c: Combate, a: Participante, t: TecnicaLanzada): { puntos: { x: number; y: number }[] } | null {
  const f = t.frente ?? miraA(c, a);
  const r = radioDeArea(t);
  if (!a.pos || !f || r <= 0) return null;
  const frente = (Math.atan2(f.y, f.x) * 180) / Math.PI;
  const pasos = Math.ceil((360 - t.salvoCono!) / 10);
  const arco = Array.from({ length: pasos + 1 }, (_, i) => ((frente + t.salvoCono! / 2 + ((360 - t.salvoCono!) * i) / pasos) * Math.PI) / 180);
  const m = (v: number) => Math.round(v * 10) / 10 + 0;
  return { puntos: [{ x: a.pos.x, y: a.pos.y }, ...arco.map((g) => ({ x: m(a.pos!.x + r * Math.cos(g)), y: m(a.pos!.y + r * Math.sin(g)) }))] };
}

export function fueraDelArea(c: Combate, a: Participante, o: Participante, t: TecnicaLanzada | null | undefined, resueltos: string[]): string | null {
  if (!t || !o.pos || resueltos.includes(o.nombre)) return null;
  if ((c.pendientes ?? []).some((x) => x.tecnica === t && x.cruzan?.includes(o.nombre))) return null;
  if (t.forma) return fueraDeLaForma(c, a, o, t, resueltos);
  const radio = radioDeArea(t);
  if (radio <= 0) return null;
  const centro = centroDelArea(c, a, t, resueltos);
  if (!centro) return null;
  const d = Math.min(...(t.centros ?? [centro]).map((q) => distanciaEntre(q, o.pos!)));
  const f = t.salvoCono && a.pos ? frenteDe(c, a, t) : null;
  if (f && d >= 0.5) {
    const v = { x: o.pos.x - a.pos!.x, y: o.pos.y - a.pos!.y };
    const grados = (Math.acos(Math.max(-1, Math.min(1, (f.x * v.x + f.y * v.y) / (Math.hypot(f.x, f.y) * Math.hypot(v.x, v.y))))) * 180) / Math.PI;
    if (grados < t.salvoCono! / 2) return `${o.nombre} está delante de ${a.nombre} y ${t.nombre} no sale hacia delante (cono de ${t.salvoCono}°). Con «centro» se dice hacia dónde mira ${a.nombre}.`;
  }
  if (d - bulto(o) <= radio + 0.05) return null;
  if (t.centros) return `${o.nombre} está fuera de las áreas de ${t.nombre}: a ${Math.round(d * 10) / 10} m de la más cercana, y su Radio es ${radio} m.`;
  const desde = t.centroUsuario ? a.nombre : t.centro ? `(${centro.x}, ${centro.y})` : resueltos[0]!;
  return `${o.nombre} está fuera del área de ${t.nombre}: a ${Math.round(d * 10) / 10} m de su centro (${desde}), y su Radio es ${radio} m.`;
}

/** Un personaje del combate, donde está ahora, o un punto «x, y». */
export function puntoPedido(c: Combate, texto: string): { punto?: Punto; persona?: Participante } {
  const m = /^\s*\(?\s*(-?\d+(?:[.,]\d+)?)\s*[,;]\s*(-?\d+(?:[.,]\d+)?)\s*\)?\s*$/.exec(texto);
  if (m) return { punto: encimaDe(c.mapa?.elementos ?? [], { x: Number(m[1]!.replace(",", ".")), y: Number(m[2]!.replace(",", ".")) }) };
  const persona = buscarParticipante(c, texto.trim());
  return persona ? { persona, ...(persona.pos ? { punto: persona.pos } : {}) } : {};
}

/**
 * El narrador dice dónde cae una técnica de área (`centro`: un personaje o «x, y»). Tiene que
 * estar a su alcance si la técnica tiene Rango o Alcance; las que salen del usuario no lo necesitan.
 */
export const fijarCentro = (c: Combate, p: Participante, centro: string): { resumen: string } | { motivo: string } =>
  apuntarLineas(c, p, centro, (de, punto) => fijarUno(c, de, punto)) ?? fijarUno(c, p, centro);
function fijarUno(c: Combate, p: Participante, centro: string): { resumen: string } | { motivo: string } {
  const t = p.ultima;
  if (!t) return { motivo: `${p.nombre} no ha lanzado ninguna técnica.` };
  if (esDeGases(c, p, t)) {
    const puntos: Punto[] = [];
    for (const x of centro.split(";").map((y) => y.trim()).filter(Boolean)) {
      const m = /^\(?\s*(-?\d+(?:[.,]\d+)?)\s*,\s*(-?\d+(?:[.,]\d+)?)\s*\)?$/.exec(x);
      const q = m ? encimaDe(c.mapa?.elementos ?? [], { x: Number(m[1]!.replace(",", ".")), y: Number(m[2]!.replace(",", ".")) }) : buscarParticipante(c, x)?.pos;
      if (!q) return { motivo: `No sé dónde está «${x}»: di un personaje del combate o un punto «x, y».` };
      puntos.push(q);
    }
    const gas = puntos.length ? moverGases(c, p, t, puntos) : null;
    if (gas) return gas;
  }
  const explora = mandarExplorador(p, t, centro, (x) => {
    const { persona, punto } = puntoPedido(c, x);
    return persona ? dondeLoCree(p, persona) : punto;
  });
  if (explora) return explora;
  // Varias a la vez (Tsuba Haki): un punto para cada una, separados por «;»; las que falten, al último.
  delete t.centros;
  if (centro.includes(";") && (t.golpes ?? 1) > 1 && radioDeArea(t) > 0) {
    const partes = centro.split(";").map((x) => x.trim()).filter(Boolean);
    if (partes.length > t.golpes!) return { motivo: `${t.nombre}: ${partes.length} puntos para ${t.golpes}.` };
    const centros: Punto[] = [];
    const textos: string[] = [];
    for (const x of partes) {
      const f = fijarUno(c, p, x);
      if ("motivo" in f) return f;
      centros.push({ ...t.centro! });
      textos.push(f.resumen);
    }
    while (centros.length < t.golpes!) centros.push({ ...centros[centros.length - 1]! });
    t.centros = centros;
    t.centro = { ...centros[0]! };
    return { resumen: textos.join(" ") };
  }
  // Gamaguchi Shibari (suelos.ts): la carne también se pone con centro.
  const suelo = (c.suelos ?? []).find((x) => x.de === p.nombre && x.origen === t.id);
  // Enkaku Enshū No Jin: el centro en el extremo de la sombra del Kagemane, dentro de su Rango.
  if (t.id === "NARA103E") return centroEnkaku(c, p, t, centro);
  const radio = valorDe(t.efectos, RADIO_DE_AREA) || (suelo?.radio ?? 0);
  const recta = rectaSiApunta(t);
  const puertas = t.id === PUERTAS;
  const terreno = ponTerreno(c, p, t);
  if (radio <= 0 && !t.forma && !recta && !puertas && !terreno && !t.ola && !esChoetsu(t) && !metrosDeSalto(t) && !esDePolvo(t) && !esReina(t) && !t.enjambres) return { motivo: `${t.nombre} no es de área (no tiene Radio).` };
  // «Usuario o delante» (BUKI102E): si apunta a un lado, el círculo se abre ante él, hasta donde llega.
  if (t.id === RYUHA_NO_CHUKEI && p.pos) {
    const { punto: pide, persona } = puntoPedido(c, centro);
    const a = persona ? dondeLoCree(p, persona) : pide;
    const d = a ? distanciaEntre(p.pos, a) : 0;
    if (a && d >= 0.5) {
      const aDecimas = (x: number) => Math.round(x * 10) / 10 + 0;
      const k = Math.min(1, radio / d);
      t.centroUsuario = false;
      t.centro = { x: aDecimas(p.pos.x + (a.x - p.pos.x) * k), y: aDecimas(p.pos.y + (a.y - p.pos.y) * k) };
      return { resumen: `${t.nombre} va delante de ${p.nombre}: ${radio} m alrededor de (${t.centro.x}, ${t.centro.y}).` };
    }
  }
  if (t.centroUsuario && !t.salvoCono && !t.ola) return { resumen: `${t.nombre} sale de ${p.nombre}: su área (${radio} m) va a su alrededor.` };
  const pedido = puntoPedido(c, centro);
  const q = pedido.persona;
  let punto = q ? dondeLoCree(p, q) : pedido.punto;
  if (!punto) return { motivo: `No sé dónde está «${centro}»: di un personaje del combate o un punto «x, y».` };
  const conInsectos = cambiarDeTrampa(c, p, t, punto);
  if (conInsectos) return conInsectos;
  const reina = ponerReina(c, p, t, punto);
  if (reina) return reina;
  if (t.ola) return moverOla(c, p, t, punto);
  if (esChoetsu(t)) return reaparecer(c, p, punto);
  if (metrosDeSalto(t)) return saltar(c, p, t, punto);
  if (puertas) return { resumen: moverPuertas(c, p, t, punto) };
  const deTerreno = terreno ? moverTerreno(c, p, t, punto) : null;
  if (deTerreno) return deTerreno;
  const polvo = moverPolvo(c, p, t, punto);
  if (polvo && !recta) return polvo;
  const ceniza = moverCeniza(c, p, t, punto);
  if (ceniza) return ceniza;
  // Los enjambres van detrás de su Reina, no a un punto (reina.ts).
  const portador = portadorDeReina(c, p, t, punto);
  if (portador) {
    delete t.tiro;
    return { resumen: `${t.nombre}: los enjambres van detrás del Insecto Reina que lleva ${portador.nombre}, se mueva a donde se mueva.` };
  }
  // Contra alguien que corre, donde ve que va a estar cuando le llegue (segundos.ts).
  const segundo = (c.pendientes ?? []).find((x) => x.tecnica === t)?.segundo;
  const donde = (x: Participante) => (segundo ? dondeLoEspera(c, p, x, segundo) : dondeLoCree(p, x));
  if (q) punto = donde(q) ?? punto;
  if (recta) {
    apuntar(p, t, punto, !!q);
    const x = (c.pendientes ?? []).find((q) => q.tecnica === t);
    const corto = x?.aLaVez === undefined ? atarASuDueno(c, p, t) : "";
    return { resumen: `${t.nombre} va hacia (${punto.x}, ${punto.y})${x ? describirTrayectoria(c, x).replace(/^ hacia \([^)]*\)/, "") : ""}.${corto}` };
  }
  if (t.salvoCono && p.pos) {
    if (distanciaEntre(p.pos, punto) < 0.1) return { motivo: `Con ${t.nombre}, «centro» es hacia dónde mira ${p.nombre}: di otro punto.` };
    mirarA(p, punto);
    t.frente = p.mira;
    return { resumen: `${p.nombre} mira hacia (${punto.x}, ${punto.y}): ${t.nombre} sale a su alrededor (${radio} m), menos en un cono de ${t.salvoCono}° hacia allí.` };
  }
  if (t.forma) {
    t.centro = { ...punto };
    return { resumen: `${t.nombre} va en ${t.forma.linea ? "línea" : "cono"} hacia (${punto.x}, ${punto.y}).` };
  }
  const alcance = valorDe(t.efectos, /^de (rango|alcance)$/);
  if (alcance > 0 && p.pos && distanciaEntre(p.pos, punto) > alcance + 0.05) {
    return { motivo: `${t.nombre} llega a ${alcance} m y ese centro está a ${Math.round(distanciaEntre(p.pos, punto) * 10) / 10} m de ${p.nombre}.` };
  }
  t.centro = { ...punto };
  if (suelo) moverSuelo(c, p, t, punto);
  moverBaba(c, p, t, punto);
  moverCascabeles(c, p, t, punto);
  const dentro = c.participantes.filter((x) => x !== p && x.pos && !x.escapado && distanciaEntre(punto, donde(x)!) <= radio + 0.05).map((x) => x.nombre);
  return { resumen: `${t.nombre} cae en (${punto.x}, ${punto.y}), ${radio} m de Radio: dentro ${dentro.length ? dentro.join(", ") : "nadie"}.` };
}
export const LADOS_HAKKEI = 3;

/** Enkaku Enshū No Jin desde el extremo de la sombra: hace falta el Kagemane activo y el punto, dentro de su Rango. */
function centroEnkaku(c: Combate, p: Participante, t: TecnicaLanzada, centro: string): { resumen: string } | { motivo: string } {
  const kage = p.mantenidas.find((m) => m.id === "NARA101B");
  if (!kage) return { motivo: `${t.nombre} solo sale del extremo de una sombra ya extendida: ${p.nombre} no tiene el Kagemane activo. Sin centro, sale de ${p.nombre} con su Radio Central.` };
  const { punto, persona: q } = puntoPedido(c, centro);
  if (!punto) return { motivo: `No sé dónde está «${centro}»: di un personaje del combate o un punto «x, y».` };
  const rango = valorDe(kage.efectos ?? [], /^de (rango|alcance)$/);
  // Por las sombras del mapa avanza sin gastar Rango (camino-sombra.ts).
  const lejos = caminoDeSombra(c, p, punto)?.metros ?? 0;
  if (rango > 0 && lejos > rango + 0.05) return { motivo: `La sombra del Kagemane de ${p.nombre} llega a ${rango} m y ese punto está a ${lejos} m.` };
  t.centroUsuario = false;
  t.centro = { ...punto };
  const radio = radioDeArea(t);
  const dentro = c.participantes.filter((x) => x !== p && x.pos && !x.escapado && distanciaEntre(punto, x.pos) <= radio + 0.05).map((x) => x.nombre);
  return { resumen: `${t.nombre} se extiende desde el extremo de la sombra, en (${punto.x}, ${punto.y}), con ${radio} m de Radio a Distancia: dentro ${dentro.length ? dentro.join(", ") : "nadie"}.` };
}

export function resolverUltima(c: Combate, nombreAtacante: string, nombreObjetivo: string, defensa: Defensa): ResultadoAtaque | { motivo: string } {
  const atq = buscarParticipante(c, nombreAtacante);
  const obj = buscarParticipante(c, nombreObjetivo);
  const t = atq?.ultima;
  const dados = (obj && t?.golpesDados?.[obj.nombre]) ?? 0;
  // Con varias áreas, a cada uno le llegan las que le pillan dentro.
  const llegan = obj && t?.centros && obj.pos ? t.centros.filter((q) => distanciaEntre(q, obj.pos!) <= radioDeArea(t) + 0.05).length : null;
  if (llegan !== null && llegan < t!.golpes! && dados >= llegan) return { motivo: `${t!.nombre}: a ${obj!.nombre} ${llegan === 1 ? "solo le llega 1, ya resuelta" : `solo le llegan ${llegan}, ya resueltas`}.` };
  if (obj && t?.golpes && dados >= t.golpes) {
    return { motivo: `${t.nombre}: ya se ha${t.golpes > 1 ? `n resuelto los ${t.golpes} golpes` : " resuelto su golpe"} contra ${obj.nombre}.` };
  }
  // Mejoras de Daño en una técnica de varios golpes: solo en el primero que se resuelve (Ivan, 18-12-2026).
  // En un área, ese golpe es el mismo para todos los que pilla la primera.
  const enLaPrimera = !!t && !!obj?.pos && radioDeArea(t) > 0 && dados === 0 && (!t.centros || distanciaEntre(t.centros[0]!, obj.pos) <= radioDeArea(t) + 0.05);
  const sinMejora = !!t?.golpes && t.golpes > 1 && !!t.mejoraDaño && !enLaPrimera && (Object.values(t.golpesDados ?? {}).some((n) => n > 0) || !!t.centros);
  const daño = sinMejora ? t!.efectos.find((e) => e.valor !== null && /^de dano$/.test(normal(e.tipo).trim())) : undefined;
  const quita = daño ? Math.min(daño.valor!, t!.mejoraDaño!) : 0;
  if (daño) daño.valor! -= quita;
  try {
    return alAtravesar<ResultadoAtaque>(
      c,
      atq,
      obj,
      () => resolverGolpe(c, nombreAtacante, nombreObjetivo, defensa, dados),
      (resumen) => ({ resumen, daño: 0, receptor: null, efectos: [] }),
    );
  } finally {
    if (daño) daño.valor! += quita;
  }
}

function resolverGolpe(c: Combate, nombreAtacante: string, nombreObjetivo: string, defensa: Defensa, dados: number): ResultadoAtaque | { motivo: string } {
  // La sorpresa de otro ataque suyo espera a que llegue ese.
  const o = buscarParticipante(c, nombreObjetivo);
  const a = buscarParticipante(c, nombreAtacante);
  const x = a && c.pendientes?.find((y) => y.tecnica === a.ultima);
  const otra = o?.sorpresa;
  if (!o || !x || otra?.de !== a.nombre || otra.ataque === undefined || otra.ataque === x.id) return resolverElGolpe(c, nombreAtacante, nombreObjetivo, defensa, dados);
  delete o.sorpresa;
  const r = resolverElGolpe(c, nombreAtacante, nombreObjetivo, defensa, dados);
  o.sorpresa ??= otra;
  return r;
}

function resolverElGolpe(c: Combate, nombreAtacante: string, nombreObjetivo: string, defensa: Defensa, dados: number): ResultadoAtaque | { motivo: string } {
  const atq = buscarParticipante(c, nombreAtacante);
  const obj = buscarParticipante(c, nombreObjetivo);
  const t = atq?.ultima;
  if (defensa === "reflejo") return reflejar(c, atq, obj, t ?? undefined, dados);
  if (t && obj?.sorpresa?.de === nombreAtacante && noLoSorprende(obj, t)) delete obj.sorpresa;
  const trasFuerte = t && atq && obj ? sigiloDelGolpe(c, atq, obj, t, defensa) : null;
  // Lo que va oculto sin un Hide (Kage Shuriken, tras un Golpe Fuerte…) tira su Sigilo aquí.
  const responde = !!obj && !!atq && (defensa === "bloqueo" || (defensa === "choque" && !obj.reaccion?.enMapa && !quienLoProtege(c, atq, obj)));
  if (trasFuerte && responde && t && obj.sorpresa?.de === atq.nombre) {
    return { motivo: `${trasFuerte} ${motivoNoLoVeVenir(obj, { atacante: atq.nombre, tecnica: t })} Resuélvelo con «ninguna».` };
  }
  const sangraba = !!obj && sangra(obj);
  const vida = obj?.vida ?? 0;
  // Los muros de jutsu que tenga en medio (terreno.ts): si los rompe, sigue con lo que le sobra.
  const muros = atq && obj && t && defensa !== "fuera_de_alcance" ? chocarConMuros(c, atq, obj, t) : null;
  const donde = obj?.pos ? { ...obj.pos } : undefined;
  const conQue = obj?.reaccion ?? obj?.ultima ?? null;
  const cae = !!atq && !!obj && !!t && defensa !== "fuera_de_alcance" && !noLlega(c, atq, obj, t, posicionEntre(c, atq, obj));
  const agotada = cae && !!muros && muros.gastado >= dañoDe(t);
  const r = agotada
    ? { resumen: `${t.nombre} se queda ahí y no llega a ${obj.nombre}.`, daño: 0, receptor: null, efectos: [] }
    : enfrentarAtaque(c, nombreAtacante, nombreObjetivo, defensa, muros?.gastado);
  if ("motivo" in r) muros?.deshacer();
  if ("motivo" in r) return trasFuerte ? { motivo: `${trasFuerte} ${r.motivo}` } : r;
  if (!atq || !obj || !t) return r;
  if (trasFuerte) r.resumen = `${trasFuerte} ${r.resumen}`;
  if (muros?.frase) r.resumen = `${muros.frase}${muros.tocar()} ${r.resumen}`;
  const perdida = vida - obj.vida;
  const oculto = obj.sorpresa?.de === atq.nombre;
  // La sorpresa vale para un golpe.
  if (obj.sorpresa?.de === atq.nombre) delete obj.sorpresa;
  if (t.golpes) t.golpesDados = { ...t.golpesDados, [obj.nombre]: dados + 1 };
  // Hari Jizou: tocar el pelo ya daña, aunque lo pare (y solo a quien lo toca).
  const pelo = defensa === "choque" && obj.efectos.some((e) => e.nombre === "Contraataque" && e.origen === PELO) && esCuerpoACuerpo(t);
  const contra = r.receptor === obj.nombre || pelo ? contraatacar(atq, obj, t) : null;
  const goma = devolverGoma(atq, obj);
  quitarMantaRota(atq);
  quitarMantaRota(obj);
  const muertos = enjambresMuertos(atq, t, obj, defensa, r);
  const mata = matarPegados(c, obj, t, r.receptor === obj.nombre);
  const pega = r.receptor === obj.nombre ? adherir(c, atq, obj, t, r.efectos) : null;
  // Rinkaichū: los suyos lo hieren y mueren, o entran con el golpe.
  const rinkaichu = [curarRinkaichu(c, atq, obj, r), r.receptor === obj.nombre ? infectar(c, atq, obj, t, r.daño) : null].filter(Boolean).join(" ");
  const gordura = defensa !== "choque" || !/ gana el choque a /.test(r.resumen) ? null : r.receptor === obj.nombre ? gorduraTrasChoque(obj, conQue) : gorduraTrasChoque(atq, t);
  // Chi No Meiyaku y Kuroyuketsu (SPMU302E): lo que hace la sangre tras el golpe.
  guardarOlor(atq, obj, r.daño);
  const sangre = golpeDeSangre(c, atq, obj, r, sangraba);
  // Hyaku-Biki No Doku Kumo (INAR201E): el veneno de las armas escala con los otros venenos.
  const veneno = golpeDeVeneno(c, atq, obj, t, r);
  // Abura Shotto (INSA001R): la bola se pega; un Katon las hace estallar.
  const aceite = golpeDeAceite(c, obj, t, r);
  // Doku Heiki, Enjō Nōryoku, Tsume y Kame Hasami (pactos.ts).
  const pactos = golpeDePactos(atq, obj, t, r, perdida);
  // Gaidoku Kanshou: las mordeduras de sus murciélagos infectan.
  const virus = contagiar(c, atq, obj, t, r, perdida);
  const aturde = [aturdir(obj, t, r, perdida), trasElGolpe(c, atq, obj, t, r, defensa === "choque" ? conQue : null)].filter(Boolean).join(" ");
  const confunde = confundirAlGolpear(atq, obj, t, r, perdida, oculto, atq !== obj && !!posicionEntre(c, atq, obj).espalda);
  // Yatai Kuzushi: el sapo se queda encima.
  const sapo = caerSapo(atq, obj, r);
  // Agarres de los clanes de NPC y lo que chupa el Nekomata.
  const presa = apresar(atq, obj, t, r) ?? clavarConArmaGrande(atq, obj, t, r);
  // Aikou Ishi, y los golpes que rompen Nitari Ishi o echan a Sunekosuri.
  const ajeno = [golpeEnCuerpoAjeno(atq, obj, t, r, perdida), unirCorazones(atq, obj, t, r.receptor === obj.nombre)].filter(Boolean).join(" ");
  const tenrou = marcarConTenrou(obj, t, r);
  const marcado = marcarConArena(atq, obj, t, r);
  const roba = robarChakra(c, atq, obj, t, r);
  const fuerte = r.receptor === obj.nombre ? trasGolpeFuerte(c, atq, obj, t, defensa, perdida) : null;
  const maniobra = trasManiobra(c, atq, obj, t, r);
  const nekomata = drenar(atq, obj, r, perdida);
  // Iryo Kage Bushin: el clon que toca se deshace.
  gastarClon(atq, obj, t, defensa, r);
  // Kyūketsu Kōmori y Ninpō: Shuryō.
  const chupa = chuparSangre(c, atq, obj, t, r, perdida);
  const poza = dejarPoza(c, obj, t);
  if (poza) r.resumen = `${r.resumen} ${poza}`;
  const marca = cae ? marcarTerreno(c, atq, t, donde, obj) : null;
  if (marca) r.resumen = `${r.resumen} ${marca}`;
  const lava = cae && !agotada ? golpeConLava(c, atq, t, donde, defensa === "choque" ? conQue : null) : null;
  if (lava) r.resumen = `${r.resumen} ${lava}`;
  if (cae && !agotada && defensa === "choque") vaporAlChocar(c, t, conQue, donde, atq.nombre);
  // El lago de Goemon y el aceite del suelo que prende un Katon.
  const arde = cae && !agotada ? golpeConFuego(c, atq, t, donde) : null;
  if (arde) r.resumen = `${r.resumen} ${arde}`;
  const gatos = atraparConGatos(atq, obj, t, defensa, r);
  const pican = trasPicar(atq, obj, t, defensa, r);
  ajustarVeneno(obj);
  // Lo último: ya se sabe si lo han dejado apresado o de piedra.
  const interrumpido = trasInterrumpir(c, atq, obj, t, r, perdida);
  const desconcentra = desconcentrarAlGolpear(c, atq, obj, t, r, perdida);
  const clon = [...relevarCuerpo(c), deshacerClon(c, obj, { a: atq, t }), deshacerClon(c, atq)].filter(Boolean).join(" ");
  const alterado = [...trasAlterar(c, obj), ...(atq === obj ? [] : trasAlterar(c, atq))].join(" ");
  const extra = [fuerte, maniobra, muertos, mata, pega, rinkaichu, gordura, sangre, veneno, aceite, pactos, virus, aturde, interrumpido, desconcentra, confunde, sapo, presa, ajeno, tenrou, marcado, roba, nekomata, clon, chupa, gatos, pican, goma, alterado].filter(Boolean).join(" ");
  const res = extra ? { ...r, resumen: `${r.resumen} ${extra}` } : r;
  return contra ? { ...res, contraataque: contra } : res;
}

/**
 * Un ataque contra los enjambres Kamizuru de alguien (Ivan, 17-12-2026: mueren «si se usa
 * un ataque sobre ellos»): mueren los que alcanza (cuántos lo dice el narrador; uno si no).
 * No hace daño a su dueño.
 */
export function atacarEnjambres(c: Combate, nombreAtacante: string, nombreObjetivo: string, cuantos = 1): { resumen: string } | { motivo: string } {
  const atq = buscarParticipante(c, nombreAtacante);
  const obj = buscarParticipante(c, nombreObjetivo);
  if (!atq || !obj) return { motivo: `No está en el combate: ${!atq ? nombreAtacante : nombreObjetivo}.` };
  if (!atq.ultima) return { motivo: `${atq.nombre} no ha lanzado ninguna técnica con la que atacar: primero úsala.` };
  const pegados = motivoPegados(obj);
  if (pegados) return { motivo: pegados };
  const vivos = obj.recursos?.Enjambres;
  if (obj.rinkaichu) return { motivo: `Los Rinkaichū de ${obj.nombre} no salen de los cuerpos: no se los puede atacar.` };
  if (!vivos || vivos.valor <= 0) return { motivo: `${obj.nombre} no tiene enjambres en el combate.` };
  const salva = defenderEnjambres(obj, atq.ultima);
  if (salva) return { resumen: salva };
  const n = Math.min(Math.max(1, cuantos), vivos.valor);
  vivos.valor -= n;
  return { resumen: `${atq.ultima.nombre} acaba con ${n === 1 ? "1 enjambre" : `${n} enjambres`} de ${obj.nombre} (le quedan ${vivos.valor}/${vivos.max}).` };
}

/**
 * Enjambres Kamizuru (Ivan, 17-12-2026): mueren los que pierden un choque, ataquen
 * o defiendan; si empatan, impactan, los bloquean o los esquivan, vuelven con su dueño. Un ataque contra ellos: atacarEnjambres.
 */
export function enjambresMuertos(atq: Participante, t: TecnicaLanzada, obj: Participante, defensa: Defensa, r: Pick<ResultadoAtaque, "receptor" | "empate">): string | null {
  if (defensa !== "choque" || r.empate) return null;
  const [pierde, suya] = r.receptor === obj.nombre ? [obj, obj.ultima] : [atq, t];
  const vivos = pierde.recursos?.Enjambres;
  if (!suya?.enjambres || !vivos) return null;
  const salva = defenderEnjambres(pierde, pierde === obj ? t : (obj.reaccion ?? obj.ultima)!);
  if (salva) return salva;
  const n = Math.min(suya.enjambres, vivos.valor);
  vivos.valor -= n;
  suya.enjambres = 0;
  return `Mueren ${n === 1 ? "1 enjambre" : `${n} enjambres`} de ${pierde.nombre} (le quedan ${vivos.valor}/${vivos.max}).`;
}

/**
 * Patrón 13: contraataques y daño al agresor (Ivan, 14-12-2026: «ve creando patrones»).
 * Quien recibe un golpe cuerpo a cuerpo (Taijutsu o Bukijutsu) que le llega devuelve
 * ese daño a quien le golpea: «Daño (Contraataque)» (de reacción, ese golpe),
 * «Daño al Contraatacar» (mientras la mantiene), «Daño al Atacante Cuerpo a Cuerpo»
 * (jutsu base de los Origami, todo el combate) y «Daño por Veneno al Agresor»
 * (Bōgyoshirei: Daño por Turno de veneno, una vez).
 */
export const CONTRAATAQUES: { re: RegExp; usos?: number; turnos?: number; veneno?: boolean; siempre?: boolean }[] = [
  { re: /^de dano \(contraataque\)$/, usos: 1, turnos: 1 },
  { re: /^de dano al contraatacar$/ },
  { re: /^de dano al atacante cuerpo a cuerpo$/, siempre: true },
  // Hari Jizou (GENHAR) a nivel 1: a todo el que toque el pelo, este turno.
  { re: /^de dano por contacto$/, turnos: 1 },
  { re: /^de dano por veneno al agresor$/, usos: 1, veneno: true },
  // Henjinshiki: Sangrado o Lesión a quien golpea la manta, mientras dure.
  { re: /^de (sangrado|lesion) al atacante cuerpo a cuerpo$/ },
];

/** Contraataques de su ficha (jutsu base de los Origami), para todo el combate. */
export function contraataquesDeFicha(bases: { id: string; nombre: string; efectos: EfectoCalculado[] }[]): EfectoActivo[] {
  return bases.flatMap((x) => x.efectos.flatMap((e) => (CONTRAATAQUES.find((k) => k.siempre && e.valor && k.re.test(normal(e.tipo).trim())) ? [contraataque(x, e, false)] : [])));
}

export function contraataque(t: { id: string; nombre: string }, e: EfectoCalculado, mantiene: boolean, de?: string): EfectoActivo {
  const k = CONTRAATAQUES.find((x) => x.re.test(normal(e.tipo).trim()))!;
  return {
    nombre: "Contraataque",
    valor: e.valor!,
    nivel: null,
    turnos: mantiene || k.siempre ? null : k.turnos ?? null,
    origen: t.id,
    tecnica: t.nombre,
    contra: "cuerpo a cuerpo",
    ...(tipoNoDaño(e.tipo) ? { tipo: tipoNoDaño(e.tipo) } : {}),
    ...(mantiene && de ? { de } : {}),
    ...(k.usos && !mantiene ? { usos: k.usos } : {}),
    ...(k.veneno ? { veneno: true } : {}),
  };
}

/** Apunta los contraataques de una técnica recién lanzada. */
export function prepararContraataques(p: Participante, t: TecnicaLanzada, mantiene: boolean): string[] {
  const notas: string[] = [];
  for (const e of t.efectos) {
    if (!e.valor || !CONTRAATAQUES.some((k) => k.re.test(normal(e.tipo).trim()))) continue;
    p.efectos = [...p.efectos.filter((x) => !(x.nombre === "Contraataque" && x.origen === t.id)), contraataque(t, e, mantiene, p.nombre)];
    notas.push(`${t.nombre}: quien le golpee cuerpo a cuerpo recibe ${e.valor} de ${/veneno/i.test(e.tipo) ? "Daño por Turno (veneno)" : tipoNoDaño(e.tipo)?.slice(3) ?? "Daño"}`);
  }
  return notas;
}

export function contraatacar(atq: Participante, obj: Participante, t: TecnicaLanzada): string | null {
  if (!/taijutsu|bukijutsu/.test(normal(t.naturaleza))) return null;
  const partes: string[] = [];
  for (const e of obj.efectos) {
    if (e.nombre !== "Contraataque" || e.usos === 0) continue;
    if (e.veneno) recibir(atq, 0, [{ nombre: "Daño por Turno", valor: e.valor, nivel: null, turnos: 3, origen: e.origen, veneno: true }]);
    else if (e.tipo) recibir(atq, 0, efectosAlCuerpo([{ valor: e.valor, tipo: e.tipo }], e.origen));
    else recibir(atq, e.valor, []);
    if (e.usos !== undefined) e.usos -= 1;
    partes.push(`${e.tecnica}: ${e.valor} de ${e.veneno ? "Daño por Turno (veneno)" : e.tipo?.slice(3) ?? "Daño"} a ${atq.nombre}`);
  }
  if (!partes.length) return null;
  obj.efectos = obj.efectos.filter((x) => x.usos !== 0);
  return `${partes.join("; ")} (${atq.vida} / ${atq.vidaMax} PV)`;
}

/** `gastado`: el daño que se ha dejado en los muros de antes (terreno.ts). */
export function enfrentarAtaque(c: Combate, nombreAtacante: string, nombreObjetivo: string, defensa: Defensa, gastado = 0): ResultadoAtaque | { motivo: string } {
  const r = enfrentar(c, nombreAtacante, nombreObjetivo, defensa, gastado);
  return "motivo" in r ? r : conCritico(r);
}

/** Cuenta el crítico en el resumen y lo suma al daño del resultado. */
export function conCritico<R extends ResultadoAtaque>(r: R): R {
  if (!r.critico) return r;
  return { ...r, daño: r.daño + r.critico, resumen: `${r.resumen} ¡Crítico! (20 en 1d20): ${r.critico} de daño más a ${r.receptor}.` };
}

function enfrentar(c: Combate, nombreAtacante: string, nombreObjetivo: string, defensa: Defensa, gastado: number): ResultadoAtaque | { motivo: string } {
  const atq = buscarParticipante(c, nombreAtacante);
  const obj = buscarParticipante(c, nombreObjetivo);
  if (!atq) return { motivo: `«${nombreAtacante}» no está en el combate.` };
  if (!obj) return { motivo: `«${nombreObjetivo}» no está en el combate.` };
  const t = atq.ultima;
  if (!t) return { motivo: `${atq.nombre} no ha lanzado ninguna técnica: primero usar_tecnica o tecnica_npc.` };
  // Posiciones (Ivan, 19-12-2026): distancia y espalda salen del escenario; lo que no llega, no llega.
  const pos = atq === obj ? {} : posicionEntre(c, atq, obj);
  const lejos = atq === obj ? null : noLlega(c, atq, obj, t, pos);
  if (lejos) return { resumen: lejos, daño: 0, receptor: null, efectos: [] };
  if (atq !== obj) {
    mirarA(atq, obj.pos);
    obj.golpeadoPor = atq.nombre;
  }
  const gato = atq !== obj && defensa !== "fuera_de_alcance" ? evadeComoGato(c, obj, t) : null;
  if (gato) return { resumen: gato, daño: 0, receptor: null, efectos: [] };
  const frio = defensa === "fuera_de_alcance" ? null : (motivoKaigan(obj, t) ?? motivoInmune(obj, t) ?? motivoUnaVez(obj, t) ?? motivoDelTexto(atq, obj, t));
  if (frio) return { resumen: frio, daño: 0, receptor: null, efectos: [] };
  const espalda = !!pos.espalda;
  // Patrón 10: daño extra contra quien ya sangra o tiene una Lesión.
  const herido = obj.efectos.some((e) => /^(sangrado|lesion)/.test(normal(e.nombre)));
  // Reducción de Daño (Yasui, ICHI201E): quien la sufre hace menos daño con cada golpe.
  const amansado = atq.efectos.filter((e) => e.nombre === "Reducción de Daño").reduce((s, e) => s + e.valor, 0);
  const bruto = Math.max(0, dañoDe(t) + (herido ? dañoSi(t, "heridos") : 0) + (dañoDe(t) > 0 ? dañoTrasLaTinta(atq, obj) + dañoDeLaViuda(atq, obj) + dañoDeShuryo(c, atq, obj, t) : 0) - (dañoDe(t) > 0 ? amansado : 0) - gastado);
  // Normas 14: el daño de un Diminuto se calcula al 50 %.
  const daño = atq.tamano === "diminuto" ? Math.floor(bruto / 2) : bruto;
  // Zutsū Uchi: con cualquier defensa por medio, el golpe no llega limpio a la cabeza.
  const suyosT = t.cabeza && !toca("TAIJ201E", "Mareo", { momento: defensa === "ninguna" ? ["Al dar", "Al dar limpio"] : "Al dar", entablado: false, golpe: { id: t.id } }) ? t.efectos.filter((e) => !/mareo/i.test(e.tipo)) : t.efectos;
  const efectos = conKugiri(atq, obj, t, efectosAlCuerpo([...suyosT, ...(defensa === "ninguna" ? (t.limpio ?? []) : []), ...efectosPorPosicion(t, pos, daño)], t.id, atq.mantenidas.some((m) => m.id === t.id) ? atq.nombre : undefined));
  efectos.push(...efectosDeParo(t, sangra(obj)));
  if (atq.marca) {
    // La marca va con esta técnica: solo queda si llega al cuerpo, y se gasta igual si falla.
    efectos.push({ nombre: DAÑO_AUMENTADO, valor: atq.marca.valor, nivel: null, turnos: 3, origen: t.id, deOtras: true, tecnica: atq.marca.tecnica });
    delete atq.marca;
  }

  if (defensa === "fuera_de_alcance") {
    return { resumen: `${t.nombre} no alcanza a ${obj.nombre}.`, daño: 0, receptor: null, efectos: [] };
  }

  if (defensa === "esquiva") {
    if (!obj.esquiva) return { motivo: `${obj.nombre} no tiene la Esquiva activa: primero tiene que usarla (DEFE001R).` };
    const inm = motivoInmovilizado(obj);
    if (inm) return { motivo: inm };
    if (t.pegadoA === obj.nombre) return { motivo: motivoPegado(obj) };
    if (obj.tamano === "gigante" && !atacaComoGigante(c, atq, t)) return { motivo: `${obj.nombre} es Gigante: no puede esquivar ofensivas de quien no lo es (normas 14).` };
    // Yokushi Gainen (UCHI302E): sus jutsus ofensivos cuentan más nivel contra la Esquiva, sin pasar de 5.
    const masNivel = masNivelContraEsquiva(atq, t);
    const nivelT = nivelContraEsquiva(c, atq, obj, t);
    const alcance = alcanceDeEsquiva(obj, t.nivel === 0 ? 0 : nivelT);
    if (nivelT > alcance.nivel) {
      return { motivo: `${obj.kawarimi ? "El Kawarimi" : "La Esquiva"} de ${obj.nombre} es de nivel ${alcance.nivel} y ${t.nombre} es de nivel ${nivelT}${masNivel ? " (Yokushi Gainen)" : t.hilo ? " (+1 por el hilo metálico)" : ""}: no puede esquivarla (normas 13.4).` };
    }
    // DEFE001R: cuesta el nivel actual de la Esquiva; un jutsu de nivel 0 cuesta 1. Normas 13.8: +1 con ventaja.
    const costeNormal = alcance.coste + (tieneVentajaVelocidad(t) || ventajaPorPosicion(atq, t, pos) || marcadoPor(atq, obj, t) ? 1 : 0);
    // La onda de Aikou Ishi va más lenta: «velocidad −[MCCKx1]» (cuerpo-ajeno.ts).
    const coste = t.id === AIKOU ? Math.max(1, costeNormal - 1) : costeNormal;
    // Lo que no ha visto venir no se esquiva (Ivan, 25-12-2026: «Sin esquiva»; sustituye a la resta del 18-12),
    // salvo con Mugen Hanshoku: si no le llega el potencial con la diferencia de las tiradas de menos, la paga.
    const sorpresa = obj.sorpresa?.de === atq.nombre ? obj.sorpresa.valor : 0;
    if ((sorpresa || t.noLaVen?.includes(obj.nombre)) && !esquivaLoOculto(obj)) return { motivo: `${motivoNoLoVeVenir(obj, { atacante: atq.nombre, tecnica: t })} Resuélvelo con «ninguna».` };
    const menos = menosEsquiva(obj, t);
    const mugen = sorpresa && obj.esquiva.potencial - menos >= coste && obj.esquiva.potencial - sorpresa - menos < coste ? reaccionarAlSigilo(obj, sorpresa) : null;
    if (!mugen && obj.esquiva.potencial - sorpresa - menos < coste) {
      return { motivo: `A ${obj.nombre} le quedan ${obj.esquiva.potencial} puntos de potencial de Esquiva${sorpresa ? `, ${sorpresa} menos porque no lo ve venir (Sigilo),` : ""}${menos ? `, ${menos} menos por la Reducción de Esquiva,` : ""} y hacen falta ${coste}: no puede esquivar.` };
    }
    obj.esquiva.potencial -= coste;
    if (mugen) obj.esquiva.potencial = Math.min(obj.esquiva.potencial, potencialMaximo(obj));
    return {
      resumen: `${mugen ? `${mugen} ` : ""}${obj.nombre} esquiva ${t.nombre}${obj.kawarimi ? " con el Kawarimi" : ""} (gasta ${coste} de potencial; le quedan ${obj.esquiva.potencial}).`,
      daño: 0,
      receptor: null,
      efectos: [],
    };
  }

  if (defensa === "bloqueo") {
    if (!obj.bloqueo) return { motivo: `${obj.nombre} no tiene el Bloqueo activo: primero tiene que usarlo (DEFE002R).` };
    if (obj.tamano === "diminuto" && atq.tamano !== "diminuto") return { motivo: `${obj.nombre} es Diminuto: no puede bloquear el daño de quien no lo es (normas 14).` };
    // La embestida de Sanhebi: una defensa física le aguanta la mitad.
    const suyo = aguanteContra(t, null, obj.bloqueo.resistencia);
    // Patrón 9: el daño «a escudos / a defensas / contra barreras» cuenta contra el Bloqueo.
    const { desviado, directo } = alBloquear(obj, t, daño);
    const contraDefensa = daño - desviado - directo + dañoSi(t, "defensa");
    // El Kareriroru Tate y la bandana paran antes que el Bloqueo (escudos.ts).
    const cubre = cubrirse(obj, t, contraDefensa - suyo);
    const aguanta = suyo + cubre.resistencia;
    obj.bloqueo.resistencia = Math.min(suyo, Math.max(0, aguanta - contraDefensa)) * (esEmbestida(t) ? 2 : 1);
    const roto = Math.max(0, contraDefensa - aguanta);
    const excedente = roto + directo;
    frenar(t, aguanta, `el Bloqueo de ${obj.nombre}`, anteEl(t, obj), contraDefensa);
    // DEFE002R: el excedente pasa al usuario; los efectos, si el ataque toca su cuerpo.
    const alCuerpo = roto > 0 && !cubre.sinEfectos ? suavizar(obj, efectos) : [];
    const golpe = {
      resumen:
        roto > 0
          ? `${obj.nombre} bloquea ${t.nombre}, pero el Bloqueo se rompe y le llegan ${excedente} de daño.${cubre.nota}`
          : `${obj.nombre} bloquea ${t.nombre} entero (al Bloqueo le quedan ${obj.bloqueo.resistencia} de resistencia)${directo ? `; ${directo} de daño le llegan directos, sin gastarlo (Kōgeki No Kōtai)` : ""}.${cubre.nota}`,
      daño: excedente,
      receptor: obj.nombre,
      ...recibir(obj, excedente, alCuerpo, t, espalda, true, true),
    };
    // Si el Bloqueo se rompe, el golpe llega y empuja.
    if (roto > 0) Object.assign(golpe, conEmpuje(c, atq, obj, t, golpe, menosEmpuje(obj)));
    // Nikudan Sensha: «quien intente detener el giro debe bloquear el daño y aun así recibe un segundo impacto», la mitad (Ivan).
    if (esRodar(atq, t)) {
      const mitad = Math.floor(daño / 2);
      Object.assign(golpe, { resumen: `${golpe.resumen} Aun así recibe el segundo impacto del giro: ${mitad} de daño.`, daño: golpe.daño + mitad, ...recibir(obj, mitad, roto > 0 ? [] : efectos, t, espalda, true, true) });
      if (roto <= 0) {
        if (resisteElEmpuje(atq, obj)) golpe.resumen += ` Resiste el empuje con su Velocidad (${obj.cuerpoActual.velocidad} contra ${atq.cuerpoActual.velocidad}).`;
        else Object.assign(golpe, conEmpuje(c, atq, obj, t, golpe, menosEmpuje(obj)));
      }
    }
    const contactoB = [roto > 0 ? alContacto(atq, obj, t) : null, trasBloquear(c, obj, atq, t, desviado, roto <= 0)].filter(Boolean).join(" ");
    return contactoB ? { ...golpe, resumen: `${golpe.resumen} ${contactoB}` } : golpe;
  }

  // Un muro en el mapa tapa, no choca (Ivan, 23-12-2026): lo que lo rompe o no pasa por él llega sin otra defensa.
  // Quien ha lanzado Choque para proteger a otro choca por él; lo que sobra sigue hacia el otro (normas 13.7).
  const choca = (defensa === "choque" && quienLoProtege(c, atq, obj)) || obj;
  if (defensa === "choque" && c.mapa && (choca.reaccion ?? choca.ultima)?.enMapa) defensa = "ninguna";

  // Ponerse la manta (Henjinshiki) como reacción no es un choque: el golpe da en ella (recibir).
  const suyaChoque = choca.reaccion ?? choca.ultima;
  if (defensa === "choque" && suyaChoque && (mantaDe(obj)?.origen === suyaChoque.id || llevaPuesta(obj, suyaChoque) || esGoma(suyaChoque))) defensa = "ninguna";

  if (defensa === "choque") {
    const suya = suyaChoque;
    if (!suya || suya === t) return { motivo: `${obj.nombre} no ha lanzado ninguna técnica con la que chocar: primero úsala.` };
    // Dos lanzamientos de armas (BUKI002R): cuenta su Valor de Tamaño, no el daño.
    if (chocanEnElAire(t, suya)) return enElAire(c, atq, obj, t, suya, espalda);
    if (suya.id === ID_CHOQUE) return { motivo: `${obj.nombre} ha lanzado Choque, pero no el ninjutsu que tiene que chocar: tiene que lanzarlo antes (normas 13.7).` };
    // Un arma no para un ninjutsu, salvo una Chakura Tō con esa ventaja (normas 15.4) o un arma creada de su tipo.
    // Dos ninjutsus no chocan si nadie ha lanzado Choque, ni un golpe con un ninjutsu sin Kōgeki Sakidori (choque.ts).
    const sinParar = noPara(suya, t) ?? motivoNoChocan(atq, t, choca, suya);
    if (sinParar) {
      const llega = enfrentar(c, nombreAtacante, nombreObjetivo, "ninguna", gastado);
      return "motivo" in llega ? llega : { ...llega, resumen: `${sinParar} ${llega.resumen}` };
    }
    const resiste = resistenciaDelPelo(suya, t) ?? resistenciaDe(suya);
    const defensiva = dañoDe(suya) === 0 && (resiste > 0 || esPelo(suya));
    const comoBloqueo = bloqueaConArma(suya, t);
    // Patrón 8: el daño que solo cuenta al chocar.
    // Patrón 9 (Ivan, 20-12-2026): las técnicas que crean una defensa física o de chakra
    // (muros, barreras, escudos) también son defensas para el daño «a defensas».
    // Sen'Eijashu vale la mitad; la embestida de Sanhebi ignora lo no físico y rompe el doble.
    let a = enChoque(t, daño) * contraArmas(t, suya) + dañoSi(t, "choque") + (defensiva ? dañoSi(t, "defensa") : dañoDeChoque(t, suya));
    let d = defensiva ? aguanteContra(t, suya, resiste) : enChoque(suya, choca.tamano === "diminuto" ? Math.floor(sinSello(suya) / 2) : sinSello(suya)) * contraArmas(suya, t) + dañoSi(suya, "choque") + dañoDeChoque(suya, t);
    // Normas 12: ventaja elemental en un choque directo, [MCCKx10] de quien la tiene.
    // Ippan No Chikara (DEFE302E): en su primer elemento, también contra ese mismo elemento.
    const [elT, elSuya] = [elementoLanzada(t), elementoLanzada(suya)];
    const mismo = (p: Participante) =>
      elT !== "" && normal(elT) === normal(elSuya) && normal(p.primerElemento ?? "") === normal(elT) && reglasDe(p).some((r) => r.regla.choque?.mismoElemento);
    if (tieneVentajaElemental(elT, elSuya) || t.ventajaContra?.includes(elSuya) || mismo(atq)) a += bonoVentajaElemental(atributosEnCombate(atq));
    if (tieneVentajaElemental(elSuya, elT) || suya.ventajaContra?.includes(elT) || mismo(choca)) d += bonoVentajaElemental(atributosEnCombate(choca));
    // Taimetsu Bunseki (UCHI303E): el jutsu que choca contra uno suyo pierde daño.
    const reduce = (p: Participante) => reglasDe(p).reduce((s, r) => s + (r.regla.choque?.reduceRival ? formulaDe(p, r.regla.choque.reduceRival) : 0), 0);
    if (!defensiva) a = Math.max(0, a - reduce(choca));
    d = Math.max(0, d - reduce(atq));
    // Utsushi No Kage (DEFE303E): quien gana el choque arrastra los efectos del jutsu vencido.
    const arrastra = (p: Participante) => reglasDe(p).some((r) => r.regla.choque?.arrastraEfectos);
    const fuerzas = !defensiva && chocaComoNinjutsu(t) && chocaComoNinjutsu(suya) ? { fuerzas: { a, d } } : {};
    frenar(t, d, suya.nombre, anteEl(t, choca), a);
    if (suya.taladro) {
      frenar(suya, a, t.nombre, anteEl(suya, atq), d);
      if (d > a) return { resumen: `${suya.nombre} (${d}) gana el choque a ${t.nombre} (${a}) y sigue por su línea con ${dañoDe(suya)} de Daño.`, daño: 0, receptor: null, efectos: [] };
    }
    if (a === d) {
      return { resumen: `${t.nombre} y ${suya.nombre} chocan con la misma fuerza (${a}) y se anulan.`, daño: 0, receptor: null, efectos: [], empate: true, ...fuerzas };
    }
    if (a > d) {
      const zanka = reglasDe(atq).find((r) => r.regla.choque?.dañoCompletoCon && tieneEfecto(t.efectos, r.regla.choque.dañoCompletoCon));
      const resto = zanka ? a : a - d;
      const conArrastre = arrastra(atq) ? [...efectos, ...efectosAlCuerpo(suya.efectos, suya.id)] : efectos;
      return conEmpuje(c, atq, obj, t, {
        resumen: `${t.nombre} (${a}) gana el choque a ${suya.nombre} (${d}) y sigue con ${resto} de daño${zanka ? " (Zanka: todo su daño)" : ""} contra ${obj.nombre}${conArrastre !== efectos ? `, con los efectos de ${suya.nombre} (Utsushi No Kage)` : ""}.`,
        daño: resto,
        receptor: obj.nombre,
        ...fuerzas,
        ...recibir(obj, resto, conArrastre, t, espalda, true, true),
      });
    }
    const resto = d - a;
    // Un arma creada para el ninjutsu como un Bloqueo: no devuelve nada (Ivan, 25-12-2026).
    if (defensiva || comoBloqueo) {
      return { resumen: `${suya.nombre} (${d}) aguanta ${t.nombre} (${a}).`, daño: 0, receptor: null, efectos: [] };
    }
    const suyos = [...efectosAlCuerpo(suya.efectos, suya.id), ...(arrastra(choca) ? efectos : [])];
    return conEmpuje(c, choca, atq, suya, {
      resumen: `${suya.nombre} (${d}) gana el choque a ${t.nombre} (${a}) y sigue con ${resto} de daño contra ${atq.nombre}${arrastra(choca) ? `, con los efectos de ${t.nombre} (Utsushi No Kage)` : ""}.`,
      daño: resto,
      receptor: atq.nombre,
      ...fuerzas,
      ...recibir(atq, resto, suyos, suya, false, true, true),
    });
  }

  // Sin defensa: normas 13.1, impacta siempre.
  const res = conEmpuje(c, atq, obj, t, {
    resumen: `${t.nombre} impacta a ${obj.nombre}${daño ? ` con ${daño} de daño` : ""}.`,
    daño,
    receptor: obj.nombre,
    ...recibir(obj, daño, efectos, t, espalda),
  });
  const contacto = alContacto(atq, obj, t);
  const llamas = dejarEnLlamas(c, atq, t, obj);
  const extra = [contacto, llamas].filter(Boolean).join(" ");
  return extra ? { ...res, resumen: `${res.resumen} ${extra}` } : res;
}

/** Lo que hace sin sus sellos explosivos, que no paran nada (Ivan, 25-12-2026). */
const sinSello = (t: TecnicaLanzada) => Math.max(0, dañoDe(t) - (t.dañoSello ?? 0));

/** Un golpe de Bukijutsu contra un ninjutsu. */
const armaContraNinjutsu = (suya: TecnicaLanzada, t: TecnicaLanzada) => !!suya.arma && suya.id.startsWith("BUKI") && resistenciaDe(suya) === 0 && esNinjutsu(t);
const bloqueaConArma = (suya: TecnicaLanzada | null | undefined, t: TecnicaLanzada) => !!suya && armaContraNinjutsu(suya, t) && !suya.contraNinjutsu && creadaPara(suya, t);

/** Por qué no puede parar ese ataque, o null (Ivan, 25-12-2026). */
function noPara(suya: TecnicaLanzada, t: TecnicaLanzada): string | null {
  if (suya.id === "BUKI003R" && (suya.explosivo || suya.sellos !== undefined) && !suya.arma) return "Un sello explosivo no para ningún ataque (normas 15.1).";
  if (!armaContraNinjutsu(suya, t) || suya.contraNinjutsu || creadaPara(suya, t)) return null;
  return suya.armasDe?.length
    ? `El arma creada por una técnica solo para ninjutsus de su tipo o de aquel al que gana (normas 15.1).`
    : `${suya.nombre} no puede chocar contra un ninjutsu sin una Chakura Tō con esa ventaja (normas 15.4).`;
}

/** Armas contra armas en el aire (armas-turno.ts): lo que no se desvía sigue hacia quien iba. */
function enElAire(c: Combate, atq: Participante, obj: Participante, t: TecnicaLanzada, suya: TecnicaLanzada, espalda: boolean): ResultadoAtaque {
  const { a, b } = chocarEnElAire(t.tamanos!, suya.tamanos!);
  const desviadas = { suya, deAtacante: lasQueCaen(t.tamanos!, a), deObjetivo: lasQueCaen(suya.tamanos!, b) };
  const choque = `Las armas de ${atq.nombre} (tamaño ${t.tamanos!.join(" + ")}) y las de ${obj.nombre} (${suya.tamanos!.join(" + ")}) chocan en el aire`;
  if (!a.length && !b.length) return { resumen: `${choque} y se desvían todas.`, daño: 0, receptor: null, efectos: [], empate: true, desviadas };
  const [de, contra, va] = a.length ? [atq, obj, loQueSigue(t, a)] : [obj, atq, loQueSigue(suya, b)];
  const daño = de.tamano === "diminuto" ? Math.floor(dañoDe(va) / 2) : dañoDe(va);
  const siguen = va.tamanos!.length;
  return conEmpuje(c, de, contra, va, {
    resumen: `${choque}: ${siguen === 1 ? "sigue 1" : `siguen ${siguen}`} de ${de.nombre} y ${contra.nombre} recibe ${daño} de daño.`,
    daño,
    receptor: contra.nombre,
    desviadas,
    ...recibir(contra, daño, efectosAlCuerpo(va.efectos, va.id), va, de === atq && espalda, true, true),
  });
}

/**
 * Normas 14: el Empuje de un golpe que llega al cuerpo (sin defensa, tras romper el Bloqueo o
 * ganando el choque). Contra algo sólido se para y recibe de daño los metros que faltaban (Ivan, 21-12-2026).
 */
function conEmpuje<R extends ResultadoAtaque>(c: Combate, de: Participante, a: Participante, t: TecnicaLanzada, r: R, menos = 0): R {
  const sube = subidaDe(de, t);
  const metros = sube?.sinEmpuje ? 0 : Math.max(0, empujeDe(t.efectos) - menos) + (sube?.lejos ?? 0) + empujeHastaFuera(de, a, t.efectos);
  const antes = a.pos && { ...a.pos };
  const lleva = metros ? empujar(c, de, a, metros, t.arriba) : null;
  avanzarConElRival(c, de, a, t, antes);
  // Las que además lo levantan del suelo: cae desde ahí (huecos.ts).
  const alza = sube && !a.cayendo && !enVuelo(a) ? empujar(c, de, a, sube.alto, true) : null;
  const e = lleva && alza ? { ...lleva, frase: `${lleva.frase} y ${alza.frase}` } : (lleva ?? alza);
  if (!e) return r;
  // Sekiryoku: «si choca contra algo, recibe daño extra».
  const extra = e.contra ? valorDe(t.efectos, /^de dano al estrellarse$/) : 0;
  if (e.daño + extra) perderVida(a, e.daño + extra);
  const fin = r.resumen.replace(/\.$/, "");
  return {
    ...r,
    resumen: `${fin}, y ${e.frase}${extra ? `, con ${extra} de Daño extra por el choque` : ""}.`,
    daño: r.daño + e.daño + extra,
    vidaReceptor: `${a.vida} / ${a.vidaMax}`,
    ...(estaInconsciente(a) ? { inconsciente: true } : {}),
  };
}

/**
 * Kiba No Hifu (HOSH103E) y parecidas: quien golpea cuerpo a cuerpo (Taijutsu)
 * a alguien con esa especialidad recibe su efecto. Devuelve la frase o null.
 */
export function alContacto(atq: Participante, obj: Participante, t: TecnicaLanzada): string | null {
  if (normal(t.naturaleza) !== "taijutsu") return null;
  const atrObj = atributosEnCombate(obj);
  const efectos = reglasDe(obj).flatMap((r) => (r.regla.alContacto ? efectosDe(r.regla.alContacto, atrObj, 0) : []));
  if (!efectos.length) return null;
  const alCuerpo = efectosAlCuerpo(efectos, "contacto");
  recibir(atq, 0, alCuerpo);
  return `Al tocar a ${obj.nombre}, ${atq.nombre} recibe ${efectos.map((e) => `${e.valor} ${e.tipo}`).join(", ")}.`;
}

/** Enryūka (KATO202E): una técnica que quema deja la zona en llamas unos turnos. */
export function dejarEnLlamas(c: Combate, atq: Participante, t: TecnicaLanzada, obj?: Participante): string | null {
  const r = reglasDe(atq).find((x) => x.regla.zonaEnLlamas);
  if (!r) return null;
  const quemadura = t.efectos.filter((e) => e.valor !== null && /\bquemadura\b/.test(normal(e.tipo))).reduce((s, e) => s + e.valor!, 0);
  if (!quemadura) return null;
  // Quién queda dentro lo guarda el motor: a quien alcanza; sale con huir_o_respirar «sale_de_llamas» (Ivan, 18-12-2026).
  const previa = (c.zonas ?? []).find((z) => z.de === atq.nombre && z.tecnica === t.nombre);
  const dentro = [...new Set([...(previa?.dentro ?? []), ...(obj ? [obj.nombre] : [])])];
  const sitio = c.mapa ? sitioDeLlamas(t, atq, obj) : null;
  const turnos = enArena(c, sitio ?? undefined) ? TURNOS_FUEGO_EN_ARENA : Math.max(1, formulaDe(atq, r.regla.zonaEnLlamas!));
  const sitios = [...(previa?.sitios ?? []).filter((s) => s.x !== sitio?.x || s.y !== sitio?.y), ...(sitio ? [sitio] : [])];
  c.zonas = (c.zonas ?? []).filter((z) => z !== previa).concat({ de: atq.nombre, tecnica: t.nombre, quemadura, turnos, dentro, ...(sitios.length ? { sitios } : {}) });
  cambiaLaLuz(c);
  const agua = apagarSobreAgua(c);
  if (agua && sitios.length && !c.zonas.some((z) => z.de === atq.nombre && z.tecnica === t.nombre)) return `Las llamas de ${t.nombre} se apagan en el agua.`;
  return `${agua ? `${agua} ` : ""}Las llamas de ${t.nombre} se quedan ${turnos} turno${turnos > 1 ? "s" : ""} (Enryūka): quien sigue dentro al cerrar el turno recibe la Quemadura; ${sitios.length ? "quien se mueve fuera, no" : "quien sale, huir_o_respirar «sale_de_llamas»"}.`;
}

/** Curación de una técnica (normas 14: PV recuperados), sin pasar del máximo. */
export function curar(p: Participante, cantidad: number): number {
  const antes = p.vida;
  p.vida = Math.min(p.vidaMax, p.vida + Math.max(0, cantidad));
  return p.vida - antes;
}
