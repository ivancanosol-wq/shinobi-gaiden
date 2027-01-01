/** Combate: turno (parte de combate.ts, dividido por mecánica el 19-12-2026). */
import { reinasAlFinal } from "./reina.js";
import { informar, mirarConExplorador } from "./explorador.js";
import { mirarElHumo } from "./en-el-humo.js";
import { ocultoAlFinal, textoOculto } from "./oculto.js";
import { contarAtrapados, ilusionesAlFinal } from "./ilusiones.js";
import { controladaAlFinal } from "./remedios.js";
import { ajustarNinken, pagarTurno } from "./ninken.js";
import { armadurasAlFinal, textoArmaduras } from "./armaduras.js";
import { saludAlFinal } from "./efectos-texto.js";
import { DORMIDO, desvelar, elementosDondeEsta, trasAlterar } from "./alterados.js";
import { DECAIMIENTO, PANICO, PETRIFICADO, cuerpoAjenoAlFinal } from "./cuerpo-ajeno.js";
import { CONCIENCIA, alVolverEnSi, cargasDeConciencia } from "./confusion.js";
import { salirDelSello, seresAlFinal } from "./seres.js";
import { aguaAlFinal } from "./fuentes.js";
import { enLasLlamas, terrenoAlFinal } from "./terreno.js";
import { climaAlFinal } from "./clima.js";
import { avisoDeTenrou } from "./clanes-npc.js";
import { segundosQuePierde } from "./aldea.js";
import { clonesCaidos } from "./clones.js";
import { avisoDeClones, despisteDelTurno, perderDeVista } from "./despiste.js";
import { alasAlFinal } from "./interrumpir.js";
import { girosCortados } from "./tsuga.js";
import { concentradosAlFinal, romperCadaTurno } from "./concentrado.js";
import { aturdidosDelTurno, cuervosAlFinal } from "./aturdido.js";
import { chakraDeAliado } from "./sueltas-npc.js";
import { recogerSombras, soltarPorRango, unidosPorSombra } from "./sombras.js";
import { RINKAICHU } from "../kikaichu.js";
import { rinkaichuAlFinal } from "./rinkaichu.js";
import { repetirPegados, soltarEnjambres } from "./kikaichu.js";
import { trampasAlFinal } from "./trampas.js";
import { giganteAlFinal } from "./gigante.js";
import { gorduraAlFinal } from "./gordura.js";
import { sinSuCausa } from "./sangre.js";
import { ajustarVeneno } from "./insectos-trampa.js";
import { gatosAlFinal } from "./cascabeles.js";
import { gasesAlFinal } from "./gases.js";
import { ILUSION, babasAlFinal, ilusionAlFinal, salirDeIlusion } from "./babas.js";
import { compartirConYamata, paroAlFinal } from "./sapos-serpientes.js";
import { suelosAlFinal } from "./suelos.js";
import { ahogarAlFinal, carcelesVacias } from "./agua.js";
import { arenaAntesDeCobrar, satetsuAlFinal, unidadesLibres } from "./satetsu.js";
import type { ModoArma } from "../armas.js";
import { TECNICAS_QUE_CORTAN, VARIANTE_QUE_CORTA } from "../cortes.js";
import { calcularChakra, calcularVida, modificador, type Atributos, type Cuerpo } from "../atributos.js";
import { tirarDado, type Aleatorio } from "../dados.js";
import { calcularFormula, efectosDe, type Atr, type EfectoCalculado } from "../pasivas.js";
import { agarresAlFinal, maniobrasAlFinal, soltarVacios } from "./maniobras.js";
import { reglaEspecialidad, type CondicionEsp, type ReglaEspecialidad } from "../especialidades.js";
import type { DatosInvocacion, InvocacionCalculada, FichaJefe } from "../invocaciones.js";
import { accionesLibres, accionesMaximas, enPie, sangrar } from "./acciones.js";
import { efectosAlCuerpo, estaInconsciente, perderVida, quitarEfecto, recibir } from "./ataque.js";
import { defensasAlFinal } from "./defensas.js";
import { agotadosDelTurno } from "./liberarse.js";
import { ID_BLOQUEO, ID_POSTURA, type Combate, type EfectoActivo } from "./base.js";
import { chakraRegenerado } from "./comparativas.js";
import { quienGasta, retirarInvocaciones } from "./invocaciones.js";
import { ajustarEscena, aurasAlFinal, finDePildora, recursosAlFinal } from "./medidores.js";
import { abrazoDe, atributosEnCombate, buscarParticipante, delBandoPJ, rasgoActivo } from "./preparar.js";
import { finDeTurnoSenjutsu, meditarAlFinal, textoSenjutsu } from "./senjutsu.js";
import { dejarElTsuga } from "./tsuga.js";
import { desactivarMantenida, nubesAlFinal } from "./tecnicas.js";
import { calorEnHielo, hieloAlFinal } from "./suelo-hielo.js";
import { ajustarRyoiki } from "./yuki.js";
import { hieloEnLava, lavaAlFinal } from "./lava.js";
import { aguaYFuego, vaporAlFinal } from "./vapor.js";
import { dejarLibrarse, huecosAlFinal, liquidosAlFinal, resolverCaidas, seguirCayendo, textoCayendo } from "./huecos.js";
import { aceiteAlFinal } from "./aceite-suelo.js";
import { hundirseEnBarro } from "./barro.js";
// ---------------------------------------------------------------------------
// Final del turno y del combate
// ---------------------------------------------------------------------------

/**
 * Final del turno (normas 13.1 y 14): permite volver a regenerar Chakra, suma
 * el Chakra que las mantenidas regeneran por turno, baja los cooldowns (al acabar el de la
 * Esquiva o el Bloqueo se recupera su potencial o su resistencia), cobra las
 * mantenidas (si no llega, se desactivan), cobra el Daño por Turno, aplica Sangrado medio y crítico,
 * Confusión que se recupera y efectos con duración.
 */
export function finDeTurno(c: Combate, enLlamas?: string[]): string[] {
  const avisos: string[] = [...girosCortados(c), ...concentradosAlFinal(c), ...alasAlFinal(c)];
  // Enryūka: quien sigue dentro de una zona en llamas recibe solo la Quemadura (Lesión por Quemadura).
  // Sin lista, los que el motor tiene dentro de cada zona.
  // La lava, la del lugar y la de los jutsus, y el hielo que la toca (lava.ts).
  avisos.push(...hieloAlFinal(c));
  avisos.push(...seguirCayendo(c), ...huecosAlFinal(c));
  hieloEnLava(c);
  avisos.push(...calorEnHielo(c));
  // El aceite del suelo que toca fuego o lava se prende (aceite-suelo.ts), y el agua apaga lo que toca (vapor.ts).
  avisos.push(...elementosDondeEsta(c));
  avisos.push(...aceiteAlFinal(c), ...aguaYFuego(c), ...lavaAlFinal(c), ...liquidosAlFinal(c));
  if (c.zonas?.length) {
    const llamas = c.zonas.filter((z) => !z.lava);
    const porZona = enLlamas && llamas.length ? [{ z: llamas[llamas.length - 1]!, dentro: enLlamas }] : llamas.map((z) => ({ z, dentro: enLasLlamas(c, z) }));
    for (const { z, dentro } of porZona)
      for (const nombre of dentro) {
        const p = buscarParticipante(c, nombre);
        if (!p || p.escapado) continue;
        recibir(p, 0, efectosAlCuerpo([{ valor: z.quemadura, tipo: "de Lesión por Quemadura" }], "zona en llamas"));
        avisos.push(`${p.nombre} sigue en las llamas de ${z.tecnica}: ${z.quemadura} de Lesión por Quemadura.`);
      }
    for (const z of c.zonas) if (z.lava && z.turnos <= 1) avisos.push(`La lava de ${z.tecnica} se endurece.`);
    c.zonas = c.zonas.map((z) => ({ ...z, turnos: z.turnos - 1 })).filter((z) => z.turnos > 0);
  }
  // Tetsubishi: uno más a quien siga en su zona y la Lesión de los clavados (trampas.ts).
  avisos.push(...trampasAlFinal(c));
  // Sansei Ame y Jūyōna Kenshutsu: quien respira el gas queda envenenado (babas.ts).
  avisos.push(...babasAlFinal(c));
  // Gases, ciénagas y nidos con sitio (gases.ts).
  avisos.push(...gasesAlFinal(c));
  if (c.campo?.length) {
    for (const b of c.campo) if (b.turnos !== null) b.turnos -= 1;
    c.campo = c.campo.filter((b) => b.turnos === null || b.turnos > 0);
  }
  // Abrazo de Hebi Hime: se suelta si ella ya no está o cae; si no, cuenta hasta la asfixia.
  for (const p of c.participantes) {
    const ab = abrazoDe(p);
    if (!ab) continue;
    const quien = buscarParticipante(c, ab.tecnica ?? "");
    if (!quien || estaInconsciente(quien)) {
      p.efectos = p.efectos.filter((e) => e !== ab);
      p.atrapado = 0;
      continue;
    }
    ab.valor -= 1;
    if (ab.valor <= 0) {
      p.efectos = p.efectos.filter((e) => e !== ab);
      p.efectos.push({ nombre: "Asfixia", valor: 1, nivel: null, turnos: null, origen: ab.origen, tecnica: ab.tecnica });
      p.atrapado = 0;
      avisos.push(`${p.nombre} no se ha liberado del Abrazo de ${ab.tecnica} en 2 turnos: cae inconsciente por asfixia.`);
    } else avisos.push(`${p.nombre} sigue atrapado en el Abrazo de ${ab.tecnica}: ${ab.valor} turno para liberarse antes de asfixiarse.`);
  }
  // La sombra del Kagemane suelta a quien tenía si el Nara ya no la mantiene.
  const unidos = new Set(unidosPorSombra(c).map((u) => u.obj));
  for (const p of c.participantes) if (p.enSombraDe && !unidos.has(p)) {
    delete p.enSombraDe;
    delete p.rangoDeSombra;
  }
  avisos.push(...soltarPorRango(c), ...recogerSombras(c));
  avisos.push(...gatosAlFinal(c));
  // Suirō: la burbuja que ya no sostiene nadie o no tiene a nadie dentro (agua.ts).
  avisos.push(...carcelesVacias(c));
  avisos.push(...soltarVacios(c));
  // Satetsu: la prisión vacía y lo que cuesta cada forma del Yoroi (satetsu.ts).
  avisos.push(...arenaAntesDeCobrar(c));
  delete c.movidoPJ;
  delete c.segundo;
  delete c.movimientos;
  delete c.destinoPJ;
  delete c.planPJ;
  delete c.enCurso;
  avisos.push(...dejarElTsuga(c, Infinity));
  for (const p of c.participantes) {
    p.regenerado = false;
    delete p.comioLleno;
    delete p.regeneraEn;
    delete p.saltados;
    delete p.enElSegundo;
    // Solo dura el turno en que se activa (Ivan, 25-12-2026).
    p.mantenidas = p.mantenidas.filter((m) => m.id !== ID_POSTURA);
    p.reaccion = null;
    delete p.choque; // Choque solo prepara un ninjutsu de este turno
    delete p.escudoArmas; // las barreras contra armas duran 1 turno
    delete p.amortigua; // Suika No Jutsu: solo el turno en que reacciona
    p.acciones = 0;
    // Crítico de iniciativa: solo su primer turno.
    if (p.accionExtra && c.turno >= (p.accionExtraHasta ?? 0)) {
      delete p.accionExtra;
      delete p.accionExtraHasta;
    }
    p.hides = 0;
    delete p.armasUsadas;
    delete p.empunado;
    delete p.haLanzado;
    ocultoAlFinal(c, p);
    p.segundosMovidos = 0;
    const quieto = segundosQuePierde(p);
    if (quieto) avisos.push(quieto);
    delete p.defendidos;
    delete p.bloqueados;
    delete p.metrosMovidos;
    delete p.shunpo;
    delete p.saltoDeHielo;
    delete p.quieto;
    delete p.guardiaUsada;
    delete p.enTransito;
    delete p.trampaDisparada;
    avisos.push(...finDeTurnoSenjutsu(p));
    avisos.push(...recursosAlFinal(p));
    avisos.push(...gorduraAlFinal(p));
    avisos.push(...giganteAlFinal(c, p));
    if (p.tamano === "gigante") {
      const g = atributosEnCombate(p);
      delete p.escudoComida;
      p.escudo = g.FUE + g.CCK; // normas 14: el Escudo se regenera cada turno
    }
    // Técnicas mantenidas con «Chakra Regenerado por Turno»: se recupera solo.
    const solo = p.mantenidas.reduce((s, m) => s + chakraRegenerado(m.efectos ?? []).porTurno, 0) + chakraDeAliado(p);
    if (solo > 0 && !estaInconsciente(p)) p.chakra = Math.min(p.chakraMax, p.chakra + solo);
    defensasAlFinal(p);
    for (const m of [...p.mantenidas]) {
      if (m.gratis) m.gratis -= 1;
      else if (!pagarTurno(c, p, quienGasta(c, p), m)) { // lo de una invocación normal, su dueño
        desactivarMantenida(p, m.id);
        avisos.push(`${p.nombre} no puede pagar ${m.nombre} (${m.porTurno} de Chakra): se desactiva.`);
      }
    }
    // Detrás de lo que no ha podido pagar: también eso espera 1 turno, no 2 (normas 13.1; Ivan, 27-12-2026).
    for (const [id, n] of Object.entries(p.cooldowns)) {
      if (n <= 1) {
        delete p.cooldowns[id];
        if (id === ID_BLOQUEO) p.bloqueo = null;
      } else p.cooldowns[id] = n - 1;
    }
    avisos.push(...avisoDeTenrou(p));
    for (const e of p.efectos) {
      // Empieza a contar el turno siguiente (Yamata, Fushoku-Sei).
      if ((e.nombre === "Daño por Turno" || (e.nombre === "Chakra drenado" && e.porTurno)) && e.reciente) {
        delete e.reciente;
        continue;
      }
      if (e.nombre === "Daño por Turno") {
        // Normas 14 y 13.2: resta Vida al final del turno; si ya estaba a 0 PV, muere.
        if (p.vida <= 0) avisos.push(`${p.nombre} estaba a 0 PV y recibe ${e.valor} de Daño por Turno: muere (normas 13.2${p.esPJ ? "; muerte_del_pj" : ""}).`);
        const y = compartirConYamata(p, e.valor);
        perderVida(p, y.daño);
        avisos.push(`${p.nombre} recibe ${y.daño} de Daño por Turno (${p.vida} / ${p.vidaMax} PV)${y.frase ? `; ${y.frase}` : ""}.`);
      }
      if (e.nombre === "Sangrado" && e.nivel === "medio") sangrar(p, 1);
      if (e.nombre === "Sangrado" && e.nivel === "crítico") {
        e.acumulado = (e.acumulado ?? 0) + 1; // −1 por turno acumulativo (+1 cada turno)
        sangrar(p, e.acumulado);
      }
      if (e.nombre === "Confusión" && p.cuerpoActual.sigilo < p.cuerpo.sigilo) p.cuerpoActual.sigilo += 1;
      if (e.nombre === "Chakra drenado" && e.porTurno) {
        p.chakra = Math.max(0, p.chakra - e.valor);
        avisos.push(`${p.nombre} pierde ${e.valor} de Chakra drenado (${p.chakra} / ${p.chakraMax}).`);
      }
      if (e.turnos !== null) e.turnos -= 1;
    }
    // Doku Outsu: la cuenta atrás del paro cardíaco.
    avisos.push(...paroAlFinal(p));
    avisos.push(...ilusionAlFinal(p));
    // Infección (decisión de Ivan, 13-12-2026): resta tantos PV como puntos al final del turno y sube 1.
    const inf = p.efectos.find((x) => x.nombre === "Infección");
    if (inf && inf.valor > 0) {
      if (p.vida <= 0) avisos.push(`${p.nombre} estaba a 0 PV y la Infección le sigue dañando: muere (normas 13.2${p.esPJ ? "; muerte_del_pj" : ""}).`);
      perderVida(p, inf.valor);
      avisos.push(`${p.nombre} pierde ${inf.valor} PV por la Infección (${p.vida} / ${p.vidaMax} PV).`);
      inf.valor += 1;
    }
    ajustarVeneno(p);
    // Analgésicos: su Infección controlada resta Vida igual, pero baja 1 cada turno (remedios.ts).
    const controlada = controladaAlFinal(p);
    if (controlada) {
      if (p.vida <= 0) avisos.push(`${p.nombre} estaba a 0 PV y la Infección le sigue dañando: muere (normas 13.2${p.esPJ ? "; muerte_del_pj" : ""}).`);
      perderVida(p, controlada.pierde);
      avisos.push(`${p.nombre} pierde ${controlada.pierde} PV por la Infección controlada de los analgésicos (${p.vida} / ${p.vidaMax} PV)${controlada.sigue ? "" : ", que se le pasa"}.`);
    }
    // Respiración (13.1; decisión de Ivan, 13-12-2026): aguanta 3 turnos; desde el 4.º pierde el 10 % de su Vida máxima por turno.
    if (p.sinAire !== undefined && p.sinAire !== null) {
      p.sinAire += 1;
      if (p.sinAire > 3) {
        const pierde = Math.max(1, Math.floor(p.vidaMax / 10));
        if (p.vida <= 0) avisos.push(`${p.nombre} estaba a 0 PV y sigue sin aire: muere (normas 13.2${p.esPJ ? "; muerte_del_pj" : ""}).`);
        perderVida(p, pierde);
        avisos.push(`${p.nombre} lleva ${p.sinAire} turnos sin respirar: pierde ${pierde} PV (${p.vida} / ${p.vidaMax}).`);
      } else avisos.push(`${p.nombre} lleva ${p.sinAire} de 3 turnos sin respirar.`);
    }
    // Huida (13.10): si sigue más rápido que todos sus perseguidores al acabar el turno, escapa.
    if (p.huyendo) {
      const persiguen = c.participantes.filter((x) => delBandoPJ(c, x) !== delBandoPJ(c, p) && !estaInconsciente(x));
      if (estaInconsciente(p) || p.efectos.some((x) => x.nombre === "Parálisis" && p.cuerpoActual.velocidad <= 0)) {
        p.huyendo = false;
        avisos.push(`${p.nombre} no puede seguir huyendo.`);
      } else if (!p.efectos.some((x) => x.nombre === PANICO) && persiguen.every((x) => p.cuerpoActual.velocidad > x.cuerpoActual.velocidad)) {
        p.escapado = true;
        p.huyendo = false;
        avisos.push(`${p.nombre} supera en Velocidad a sus perseguidores durante el turno completo: escapa (normas 13.10). ${p.esPJ ? "El combate termina." : "Ya no está en la escena."}`);
      } else {
        p.huyendo = false;
        avisos.push(`${p.nombre} no consigue dejar atrás a sus perseguidores.`);
      }
    }
  }
  meditarAlFinal(c);
  // Gamaguchi Shibari: daño, Velocidad y encierro a quien sigue en la carne (suelos.ts).
  avisos.push(...suelosAlFinal(c));
  // Suirō: el atrapado se ahoga.
  avisos.push(...ahogarAlFinal(c));
  avisos.push(...satetsuAlFinal(c));
  // Kai Denpa y la piedra de Nitari y Aikou Ishi (cuerpo-ajeno.ts).
  avisos.push(...cuerpoAjenoAlFinal(c), ...saludAlFinal(c), ...armadurasAlFinal(c));
  // La tirada de cada turno contra las ilusiones (ilusiones.ts; Ivan, 25-12-2026).
  avisos.push(...ilusionesAlFinal(c));
  // Los enjambres pegados del Hōi, ya cobrado lo que se mantiene (kikaichu.ts).
  avisos.push(...soltarEnjambres(c), ...repetirPegados(c), ...rinkaichuAlFinal(c));
  for (const p of c.participantes) {
    cargasDeConciencia(p);
    const seHunde = hundirseEnBarro(c, p);
    if (seHunde) avisos.push(seHunde);
    // Lo ligado a una técnica mantenida acaba cuando su usuario deja de mantenerla (normas 14).
    const acaba = (x: EfectoActivo) =>
      (x.turnos !== null && x.turnos <= 0) || x.usos === 0 || sinSuCausa(p, x) || (!!x.de && x.origen !== RINKAICHU && !buscarParticipante(c, x.de)?.mantenidas.some((m) => m.id === x.origen));
    for (const e of p.efectos.filter(acaba)) {
      if (e.nombre === "Píldora") avisos.push(...finDePildora(p, e));
      quitarEfecto(p, e);
      if (e.nombre === CONCIENCIA) {
        const vuelve = alVolverEnSi(p, e);
        if (vuelve) avisos.push(vuelve);
        continue;
      }
      if (["Inmovilización", PETRIFICADO, PANICO, DECAIMIENTO].includes(e.nombre)) p.atrapado = 0;
      if (e.nombre === DORMIDO) {
        desvelar(p, 3);
        avisos.push(`${p.nombre} se despierta.`);
        continue;
      }
      if (e.nombre === ILUSION) {
        const sale = salirDeIlusion(p, true);
        if (sale) avisos.push(sale);
        continue;
      }
      if (e.aumento) avisos.push(`${p.nombre} pierde la mejora de ${e.tecnica}.`);
      else if (e.nombre === "Bendición") avisos.push(`${p.nombre} pierde la Bendición de ${e.tecnica}.`);
      else if (e.de) avisos.push(`${p.nombre} se libra de ${e.nombre} (${e.de} ya no mantiene la técnica).`);
    }
    p.efectos = p.efectos.filter((x) => !acaba(x));
    for (const k of Object.keys(p.cuerpoActual) as (keyof Cuerpo)[]) p.cuerpoActual[k] = Math.max(0, p.cuerpoActual[k]);
    if (estaInconsciente(p)) avisos.push(`${p.nombre} está inconsciente (normas 13.2).`);
  }
  avisos.push(...agarresAlFinal(c));
  maniobrasAlFinal(c);
  contarAtrapados(c);
  for (const p of c.participantes) avisos.push(...trasAlterar(c, p));
  avisos.push(...climaAlFinal(c));
  avisos.push(...terrenoAlFinal(c), ...aguaAlFinal(c), ...ajustarRyoiki(c), ...resolverCaidas(c));
  avisos.push(...seresAlFinal(c));
  avisos.push(...ajustarNinken(c), ...retirarInvocaciones(c));
  avisos.push(...salirDelSello(c));
  avisos.push(...informar(c));
  mirarConExplorador(c);
  avisos.push(...informar(c));
  avisos.push(...reinasAlFinal(c));
  c.turno += 1;
  avisos.push(...agotadosDelTurno(c));
  dejarLibrarse(c);
  avisos.push(...cuervosAlFinal(c), ...romperCadaTurno(c), ...aturdidosDelTurno(c), ...clonesCaidos(c), ...perderDeVista(c, true), ...despisteDelTurno(c));
  for (const p of c.participantes) if (!p.cayendo) delete p.aterriza;
  for (const p of c.participantes) delete p.sorpresa;
  // Bonos de escena: nieblas y humos, la Velocidad bajo el agua y Hinoiri (Ivan, 18-12-2026).
  avisos.push(...nubesAlFinal(c), ...vaporAlFinal(c));
  avisos.push(...aurasAlFinal(c));
  for (const p of c.participantes) avisos.push(...ajustarEscena(c, p));
  avisos.push(...mirarElHumo(c));
  return avisos;
}

/** Normas 13.1: estado breve del combate al final de cada turno. */
export function estadoCombate(c: Combate, verRivales = true): string {
  const luchadores = c.participantes
    .map((p) => {
      const partes = [`${p.nombre}${p.esPJ ? " (PJ)" : ""}: ${p.vida}/${p.vidaMax} PV`];
      if (p.invocacion?.ser) partes.push(`ser de ${p.invocador}${p.invocacion.ordenes ? `, órdenes: ${p.invocacion.ordenes.join(", ")}` : ""}${p.invocacion.turnos ? `, le quedan ${p.invocacion.turnos} turnos` : ""}`);
      else if (p.invocacion?.clon) partes.push(`clon de ${p.invocador} (${p.invocacion.familia})`, ...(p.invocacion.clon.medita ? [`medita, ${p.invocacion.clon.medita.puntos} de chakra natural reunidos`] : []), `${p.chakra}/${p.chakraMax} de Chakra`, `${accionesLibres(p)} de 1 acción`);
      else if (p.invocacion?.ninken) partes.push(`Ninken${p.invocacion.ninken.tamano ? ` ${p.invocacion.ninken.tamano}` : ""} de ${p.invocador}`);
      else if (p.invocador) partes.push(`invocación de ${p.invocador}${p.escudo ? `, Resistencia ${p.escudo}` : ""}`);
      else if (p.esPJ || verRivales) partes.push(`${p.chakra}/${p.chakraMax} de Chakra`);
      if (p.esquiva) partes.push(`Esquiva nivel ${p.esquiva.nivel} (${p.esquiva.potencial} de potencial)`);
      if (p.bloqueo) partes.push(`Bloqueo ${p.bloqueo.resistencia}`);
      if (p.miembros) partes.push(`grupo: ${enPie(p)} de ${p.miembros} en pie (${accionesMaximas(p)} acciones por turno)`);
      if (p.accionExtra) partes.push(`${accionesMaximas(p)} acciones este turno (crítico de iniciativa)`);
      for (const b of p.escudoArmas ?? []) partes.push(`${b.tecnica}: ${b.valor} contra armas${b.soloArrojadizas ? " arrojadas" : ""} y técnicas arrojadizas`);
      if (p.tamano) partes.push(p.tamano === "gigante" ? `Gigante (Escudo ${p.escudo ?? 0})` : "Diminuto");
      if (p.concentrado) partes.push("concentrado: sin técnicas ni movimiento");
      if (p.clones) partes.push(`${p.clones.cantidad} clon${p.clones.cantidad > 1 ? "es" : ""} de ${p.clones.tecnica}`);
      const cae = textoCayendo(p);
      if (cae) partes.push(`${cae}: ${p.cayendo!.puede ? "gasta 1 de movimiento para agarrarse a la pared (mover), o una técnica que lo libre" : "que use esa acción en una técnica que lo libre (volar, amortiguar, levantar algo sólido debajo) si la tiene, o en lo que quiera"}; si llega abajo, 1 de Daño por metro`);
      const sj = (p.esPJ || verRivales) && textoSenjutsu(p);
      if (sj) partes.push(sj);
      const r = rasgoActivo(p);
      if (r) partes.push(`${r} activo: solo acciones defensivas o evasivas`);
      if (p.entablado) partes.push(`entablado con ${p.entablado}${p.agarradoPor ? " (agarrado)" : ""}`);
      if (p.mantenidas.length) partes.push(`mantiene ${p.mantenidas.map((m) => (m.forma ? `${m.nombre} (${m.forma})` : m.nombre)).join(", ")}`);
      if (p.atadas?.length) partes.push(`lleva preparado: ${p.atadas.join(", ")}`);
      const arena = p.esPJ || verRivales ? unidadesLibres(c, p) : null;
      if (arena) partes.push(`Satetsu ${arena.libres}/${arena.total} Unidades libres`);
      if (p.coraza) partes.push(`armadura de arena ${p.coraza.valor}`);
      partes.push(...textoArmaduras(p));
      if (p.recursos && (p.esPJ || verRivales))
        for (const [n, r] of Object.entries(p.recursos)) partes.push(n === "Furor" ? `Furor ${r!.valor}` : `${n} ${r!.valor}/${r!.max}`);
      if (p.vasija && (p.esPJ || verRivales)) partes.push(`${p.razaKikaichu ? `insectos ${p.razaKikaichu.toLowerCase()} en el cuerpo, ` : ""}vasija con ${p.vasija.valor} ${p.vasija.raza ? p.vasija.raza.toLowerCase() : "normales"}`);
      const cd = Object.keys(p.cooldowns);
      if (cd.length) partes.push(`en cooldown: ${cd.join(", ")}`);
      if (p.efectos.length) partes.push(`efectos: ${p.efectos.map((e) => `${e.nombre} ${e.nivel ?? e.valor}`).join(", ")}`);
      const c0 = p.cuerpoActual;
      partes.push(`cuerpo S${c0.salud} V${c0.velocidad} T${c0.tenketsu} Si${c0.sigilo}`);
      const oculto = [...(p.inadvertido?.posicion ? ["dónde está"] : []), ...(p.inadvertido?.tecnicas ?? [])];
      const escondido = verRivales ? textoOculto(p) : null;
      if (escondido) partes.push(escondido);
      if (oculto.length && verRivales) partes.push(`el PJ no ha visto (no lo cuentes hasta que se resuelva): ${oculto.join(", ")}`);
      if (estaInconsciente(p)) partes.push("INCONSCIENTE");
      return `- ${partes.join(" · ")}`;
    });
  return [...luchadores, ...avisoDeClones(c)].join("\n");
}
