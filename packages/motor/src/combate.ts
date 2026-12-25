/**
 * Combate: impacto, esquiva, bloqueo, choque, comparativas, efectos y turnos.
 * Referencia: normas-juego-shinobi.md, secciones 12 (ventaja elemental), 13 y 14;
 * Esquiva, Bloqueo y Choque de `tecnicas-academia.md` (DEFE001R-003R).
 *
 * Decisión del usuario (8-12-2026): la IA decide lo que hacen los NPC, sin saber
 * lo que hará el PJ, y narra; el motor enfrenta las acciones con los números de
 * las técnicas y las normas. El estado del combate se guarda en la misión.
 */

export { ID_BLOQUEO, ID_ESQUIVA, ID_KAWARIMI, ID_POSTURA, conPendiente, controlaJugador, pendienteDe, tirarIniciativa } from "./combate/base.js";
export type { Combate, EfectoActivo, Escena, EstadoSenjutsu, Iniciativa, ModoSennin, MomentoEscena, Nube, Participante, Pendiente, TamanoCombate, TecnicaLanzada, Visibilidad } from "./combate/base.js";
export { DAÑO, abrazoDe, aplicarPasivasPermanentes, atributosEnCombate, aumentoDeMantenida, bonoVentajaElemental, bonosDeFicha, buscarParticipante, cambiarTamano, dañoSi, delBandoPJ, empezarCombate, ganaComparativa, inmovilizacion, motivoInmovilizado, motivoKawarimi, motivoSoloDefensa, nivelIntensidad, nuevoParticipante, posturaVale, potencialEsquiva, rasgoActivo, reduccionDeteccion, resistenciaBloqueo, tieneVentajaElemental } from "./combate/preparar.js";
export type { ClaseBono, DatosLuchador, NivelIntensidad } from "./combate/preparar.js";
export { COLORES_PILDORA, PASIVAS_DE_ESCENA, LIMITE_KEISHO, ajustarEscena, ajustarVoluntad, cambiarEscena, dañoDe, gastarRecurso, motivoPildora, prepararEscena, prepararRecursos, vecesHiNoIshi, recuperarRecurso, resistenciaDe, tieneVentajaVelocidad, tomarPildora, aurasSobre, delatadoPorAstros, TENTAI_KAGE } from "./combate/medidores.js";
export type { NombreRecurso } from "./combate/medidores.js";
export { cumpleCondicion, declaradaIgnoraCooldown, desactivarMantenida, desactivarTecnica, gratisPorEspecialidad, motivoCooldown, motivoDeclaradas, ponerNube, reduccionVision, reforzarPorEspecialidades, registrarTecnica, reglasDe, visionDeEscena } from "./combate/tecnicas.js";
export { ANCHO_SOMBRA, extiendeSombra, franjasDeSombra, sombraExtendiendose, unirSombra, unidosPorSombra } from "./combate/sombras.js";
export { atacarEnjambres, calmar, contraataquesDeFicha, curar, efectosAlCuerpo, empujeDe, estaInconsciente, liberar, resolverAtaque, CENTRO_USUARIO, centroDelArea, fijarCentro, fueraDelArea, dibujoDe, rectaSiApunta, objetivoDe, radioDeArea, RADIO_DE_AREA } from "./combate/ataque.js";
export type { Defensa, ResultadoAtaque } from "./combate/ataque.js";
export { busquedaExtra, chakraRegenerado, marcarSorpresa, pasaInadvertido, puntosDeVision, motivoReflejo, reflejarGenjutsu, regenerarChakra, resistir, tiradaSigilo, totalSigilo, umbralUgoki } from "./combate/comparativas.js";
export type { ResultadoRegenerar, TipoResistencia } from "./combate/comparativas.js";
export { apuntarAlDeclarar, CONO_DE_PROYECTILES, cruzar, cuantosProyectiles, cubre, enCono, describirTrayectoria, enLinea, lineasDeCono, sinCono, enTrayectoria, faltanEnCamino, finDeTrayectorias, finesDeCono , apuntar } from "./combate/trayectoria.js";
export { CLONES_CONCENTRADOS, CONCENTRARSE, GOLPE_QUE_DESCONCENTRA, chakraPorSegundo, concentrarse, motivoConcentrado, motivoSinConcentracion, romperConcentracion, romperSiNoPuede, salirDeConcentracion } from "./combate/concentrado.js";
export { accionesDeLanza, clonesDeLanza, trasConcentrarse, idDeClavada, idDeRemedio, loQueNoLlega, motivoEsquivaHacia, puntoDelPlan, selloDelPlan, ventajaDelPlan, ataquesContraPJ, esquivaEnElSitio, ID_KAWAMAWARI, describirPlan, MOVIMIENTOS, movimientosMaximos, motivoSinDefensa, movimientosLibres, movimientosSinGastar, planearPJ, seguirPlan } from "./combate/plan.js";
export type { DefensaActiva, GastoDeclarado, LanzaPlan, PlanPJ, ReaccionPlan } from "./combate/plan.js";
export { ID_CHOQUE, describirForcejeo, necesitaChoque, motivoReaccion, motivoRefuerzo, refuerzaCon } from "./combate/choque.js";
export { estadoCombate, finDeTurno } from "./combate/turno.js";
export { entablarTaijutsu, romperEntablado } from "./combate/entablar.js";
export { CURA_TRATAMIENTO, aplicarCuracion, aplicarHeridasNPC, aplicarSecuelas, cambiarRecursos, curacionDe, curarSecuelas, heridasDeRivales, nocheParaNPC, quienAplica, secuelasDelCombate, textoSecuelas, tieneCuracion, tratarSecuelas } from "./combate/despues.js";
export type { Curacion, HeridasNPC, Secuelas, Tratamiento } from "./combate/despues.js";
export { MAX_CHAKRA_NATURAL, accionSenjutsu, chakraDisponible, maxNatural, pagarChakra, textoSenjutsu } from "./combate/senjutsu.js";
export type { AccionSenjutsu } from "./combate/senjutsu.js";
export { ACCIONES, accionesLibres, accionesMaximas, cambiarRespiracion, castigoRestriccion, enPie, expulsarInfeccion, gastarAccion, gastarHide, intentarHuir, topeRestriccion } from "./combate/acciones.js";
export { abrazoDeInvocacion, caparazonDeInvocacion, desinvocar, golpeDeInvocacion, invocar, quienGasta, quienPaga, reservaPropia, retirarInvocaciones } from "./combate/invocaciones.js";
export { ENCERRADO, GAMAGUCHI, crearSuelo, motivoEncerrado, romperEncierro, suelosAlFinal } from "./combate/suelos.js";
export type { Suelo } from "./combate/suelos.js";
export { BABOSA, IRYO_SURAGGU, KATSUYU_BUNRETSU, curaPorCanal, repartirBabosas } from "./combate/babosas.js";
export { ABURA_SHOTTO, ACEITE, cargarBolas, golpeDeAceite, motivoAbura, pagarConInvocacion } from "./combate/aceite.js";
export { ARMAS_FORJADAS, DOKU_HEIKI, ES_FORJABLE, SIN_MOVERSE, armasForjadas, golpeDePactos } from "./combate/pactos.js";
export { APLASTADO, PARALIZADO, PARO, SERPIENTE_YAMATA, VAN_SOLAS, dispararCargas, motivoCargando, serpientesDelTurno } from "./combate/sapos-serpientes.js";
export { VENENO_QUE_ESCALA, cubrirDeVeneno, golpeDeVeneno, otrosVenenos } from "./combate/venenos.js";
export { aLaVista, igualesALaVista, blancoAlDeclarar, blancoDelCentro, clonDescubierto, despista, despisteDelTurno, distinguir, enganaAlPJ, motivoBlanco, nombreALaVista, originalDe, seHaDespistado, sinDelatar, textoALaVista, textoBlanco, type Blanco, type Delatados } from "./combate/despiste.js";
export { atacarClon, CLON_CORROSIVO, clonesCaidos, clonesDe, clonesLibres, concentrarClones, crearClones, motivoTecnicaDeClon, objetivoClon, sacaClones, motivoZanzo, SOLIDOS, TOQUE_DE_CLON, ZANZO } from "./combate/clones.js";
export { BUNRETSU, juntarTodos, motivoCopias } from "./combate/copias.js";
export { conoceMonosEnFicha, costeDeSanpo, motivoSanpo } from "./combate/sanpo.js";
export { SELLO_DE_SANGRE, esSelloDeSangre, golpeDeSangre, motivoSelloDeSangre, sangra } from "./combate/sangre.js";
export { conResistencias, cortaOClava, elementoLanzada, esBukijutsu, esElemental, modoArmaDe, resistenciaA, resistenciasDeFicha } from "./combate/resistencias.js";
export { ALCANCE_CUERPO, ALTURA_CUERPO, apuntarKorin, bajoElAguaDe, caparazon, describirEscenario, distanciaEntre, distanciaPlana, fraseApoyo, rutaDe, saltoDe, efectosPorPosicion, empujar, enAgua, enCueva, enVuelo, metrosPorSegundo, mirarA, momentoDe, motivoNoSeMueve, motivoQuieto, motivoRequisito, mover, moverPJ, alLiberarse, puedeLiberarse, sigiloPorPosicion, palabraIchigi, noLlega, obstaculoEntre, posicionEntre, prepararEscenario, rangoDe, sombraEn, sombrasDelSol, velocidadEnVuelo, ventajaPorPosicion, cargarTaiAtari, motivoTaiAtari, SPRINT_TAI_ATARI, TAI_ATARI } from "./combate/posiciones.js";
export type { Colocacion, DireccionSol, ElementoMapa, Mapa, Posicion, Punto, TipoElemento } from "./combate/posiciones.js";
export { alcanceDeSombra, caminoDeSombra, manoDelHilo, sombrasDeHilos } from "./combate/camino-sombra.js";
export { ID_SENRYAKU, accionesParaTrampa, activarTrampa, colocarTrampa, pisarTrampas, quitarTetsubishi, sigiloDeTrampa, trampaDescubierta, trampasAlFinal, tirarEmboscada } from "./combate/trampas.js";
export { accionesDeAtar, ALCANCE_RECOGER, atar, conLoAtado, ID_KOGU, ID_SHUNKAN, costeDeAtar, descubrirHilo, detonarClavada, esBombaDeHumo, esGranada, esHilo, esSello, humoAlLanzar, motivoAtar, pagarAtado, partesDeArma, prepararAntes, puedePreparar, sinHilo, recogerClavada, repartirAtado, seAta, sigiloDelHumo, tirarDelHilo, armasAlGanar, opcionDelHilo, soltarHilo, usosDeClavada } from "./combate/herramientas.js";
export type { ActivacionTrampa, CargaTrampa, Salto, Trampa } from "./combate/trampas.js";
export { FUJIN, HONO, cenizasPrendidas, efectoDeCeniza, formasDeCeniza, motivoHono, chasquido, estallarPrendidas, puedeChasquear, tapadoPorCeniza } from "./combate/ceniza.js";
export { ATURDIDO, dejarAturdido, ventajaAlDescubrir } from "./combate/aturdido.js";
export { TURNOS_LLAMARADA, UNOS_SEGUNDOS, llamaradasDelTurno } from "./combate/aldea.js";
export { ILUSION, caerEnIlusion, esOfensivaDeBabosa, limpiarBaba, nombreDeBaba, salirDeIlusion, type Baba } from "./combate/babas.js";
export { CONGELADO, DORMIDO, ESPUMA, MORPHEO, SHINKAN, SILENCIO, SORDO, cansar, motivoAlterado, motivoInmune, motivoSinVoz, trasAlterar } from "./combate/alterados.js";
export { estadosDe as estadosDelMapa } from "./combate/estados.js";
export { ABSORTO, BAJO_CONTROL, CONTROL_FISICO, EN_ILUSION, caerEnLaIlusion, conDados, esGenjutsu, esIlusion, gastarKai, intentarSalir, marcaDe, menosPorInstinto, mentalPendiente, motivoCampo, motivoSinIlusion, motivoSoloResistir, motivoSumar, ponerControl, quitarIlusiones, soltarIlusiones } from "./combate/ilusiones.js";
export { motivoLiberarse, presaDe } from "./combate/agarres.js";
export { CLIMAS, costeEnCombate, describirClima, metrosQueVe, motivoClima, motivoHuracan, motivoNoLoVe } from "./combate/clima.js";
export { materialDe, motivoTerreno } from "./combate/materiales.js";
export { AIKOU, KIOKU, KOSHI_TANDAN, PETRIFICADO, caerBajoControl, comparaInteligencia, esControl, fueraPorSello, motivoControl, motivoNoAtaca, motivoControlado, motivoEspiritu, motivoOlvidada, sinComparar, soltarDe, soloTecnicas } from "./combate/cuerpo-ajeno.js";
export { aguaElectrica, describirAgua, porElAgua } from "./combate/electricidad.js";
export { estaInundado, motivoAgua, tamanoDelAgua } from "./combate/fuentes.js";
export { HAHA, SUIRYUDAN, leerDragones, motivoDragones, repartosDeDragones } from "./combate/dragones.js";
export { AGUJERO, ELEVACION, GRIETA, MURO, esFormaDeHueco, formasDeHueco, medidasDeHueco, subidaDe } from "./combate/huecos.js";
export { ALTO_OLA, CHORRO, KAIHO, OLA_CIRCULAR, OLA_FRONTAL, alcanceDeVortice, enLaOla, esOla, formasDeOla, motivoOla } from "./combate/ola.js";
export { motivoSuiro, trasDesactivar } from "./combate/agua.js";
export { costeDeReparar, esReparar, esTaiso, motivoSatetsu, puedeTaiso, unidadesLibres } from "./combate/satetsu.js";
export { motivoVirus } from "./combate/virus.js";
export { atacaComoGigante, motivoGigante } from "./combate/gigante.js";
export { creaSeres, esOrdenDeEscudo, motivoSer, ordenarASer } from "./combate/seres.js";
export { confundeAlGolpear, motivoUnaVez } from "./combate/confusion.js";
export { motivoPiton } from "./combate/armaduras.js";
export { motivoIdo } from "./combate/gases.js";
export { atacarMuro, colocarEnMontaña, columnasAlFinal, motivoReparar, objetivoMuro, type Aspecto } from "./combate/terreno.js";
export { motivoKaigan } from "./combate/kaigan.js";
export { PASIVA_RAKAN, POSTURA_GATO, cierraGraves, motivoCuraSaibou, motivoNiji, motivoTensei, COSTE_TENSEI, vidaTrasTensei } from "./combate/clanes-npc.js";
export { nieblaDelLugar } from "./combate/medidores.js";
export { fuegoSinDar } from "./combate/aceite-suelo.js";
export { BONO_LAVA, NIVEL_KINOBORI, enLava, entraEnLava, lavaSinDar } from "./combate/lava.js";
export { ESTRUCTURAS_RYOIKI, SHUNPO, ajustarRyoiki, alcanceConShunpo, enSuperficieDeHielo, estructurasDeHielo } from "./combate/yuki.js";
export { barroEn, frenoDeBarro } from "./combate/barro.js";
export { NINKEN, esNinken, luchaConLoDeSuDueno, maximoDeNinken, motivoNinken, motivoTecnicaDeNinken, ninkenDe, ninkenLibres, numerosDeNinken, sacarNinken } from "./combate/ninken.js";
export { armaCreada, armasCreadasAhora, moldear, motivoCantidadCreada, type ArmaCreada } from "./combate/armas-creadas.js";
export { DESARMADO, accionDeEmpunar, apuntarLanzamiento, motivoArmas, motivoDesarmado, motivoKageShuriken, motivoSombra, recuperarMunicion, segundoLanzamiento, sombraDe, usarArmas, volverAEmpunar, type ArmaEnMano, type Sombra, type UsoEnTurno } from "./combate/armas-turno.js";
export { ANALGESICOS, BOTIQUIN, USOS_DE_REMEDIO, costeDeRemedio, motivoRemedio, motivoSinEfecto, objetoDeRemedio, usarRemedio, type Remedio } from "./combate/remedios.js";
export { HIRU_TO_YORU, momentoEn } from "./combate/cielo.js";
export { metrosDeSalto } from "./combate/desplazar.js";
export { BONO_ARENA, esChoetsu, amainar, enArena, frenoDeArena, hayTormenta, motivoTormenta } from "./combate/arena.js";
export { BONO_NIEVE, motivoNieve, terrenoHumedo } from "./combate/hielo.js";
export { YOGYUU, murcielagosDelTurno } from "./combate/murcielagos.js";
export { SHURYO, presaDeGatos } from "./combate/cascabeles.js";
export { atraviesaAlFantasma } from "./combate/oso-fantasma.js";
export { aOscuras, esHoguera, iluminado, LUZ_FUEGO, lucesDe, type Luz } from "./combate/luz.js";
export { COSTE_POR_CIENTO, MENOS_ESQUIVA, SALUD_ABSORBIDA } from "./combate/efectos-texto.js";
