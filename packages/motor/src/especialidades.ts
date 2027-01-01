/**
 * Especialidades que el motor aplica solo (petición del usuario, 13-12-2026:
 * «si la gracia de esa rama es que hace algo, que lo haga», «de todas las
 * técnicas», «pero solo las que posea ese PJ»). Cada luchador lleva en combate
 * los IDs de las especialidades que tiene (Participante.especialidades) y el
 * motor mira aquí qué cambian. Los números salen de la línea de Efecto de cada
 * especialidad en los docs, copiada tal cual; lo que es narración (trayectorias,
 * terreno, sigilo de escena, objetos únicos) lo sigue llevando el narrador.
 */

import { chakraDeTabla, comoEfecto, leerEfecto, tecnicaDeTabla } from "./tablas/lector.js";
import { conMatiz, entendida, pideEntablado, vaConDeTabla } from "./tablas/momento.js";

/** A qué técnicas afecta: por ID, por naturaleza o por un efecto que ya lleven. */
export interface CondicionEsp {
  ids?: string[];
  naturalezas?: string[];
  /** Tipo de efecto (normalizado, sin «de »): «electro», «quemadura», «rafaga», «presion»… */
  efecto?: string;
  /** Solo mientras el usuario mantiene una de estas técnicas (por ID). */
  mantiene?: string[];
  /** Solo fuera de Entablar Taijutsu. */
  fueraDeEntablado?: boolean;
  /** Solo dentro de Entablar Taijutsu. */
  enEntablado?: boolean;
}

export interface ReglaEspecialidad {
  /** Al lanzar una técnica que cumple la condición: suma efectos y notas. */
  alLanzar?: {
    cond: CondicionEsp;
    /** Efecto que se suma, con las fórmulas de los docs: «[MFUEx1] de Daño». */
    añade?: string;
    /** Solo si la técnica no lleva ya un efecto de este tipo (normalizado). */
    siFalta?: string;
    /** Repite el efecto de este tipo (una segunda aplicación). */
    duplica?: string;
    /** Suma tanto Daño como la Velocidad del usuario al impactar. */
    dañoPorVelocidad?: boolean;
  };
  /**
   * Especialidades que se declaran en cada uso (el narrador las pasa en «con»
   * de usar_tecnica o tecnica_npc). Solo cuentan si el usuario las tiene.
   */
  alDeclarar?: {
    cond: CondicionEsp;
    /** Solo con una ilusión (ilusiones.ts). */
    enIlusion?: true;
    añade?: string;
    /** Pierde el daño base del jutsu (conserva el de las mejoras). */
    sinDañoBase?: boolean;
    /** Suma otra vez el daño base del jutsu (Kaiten: [CCKx2] en vez de [CCKx1]). */
    dobleDañoBase?: boolean;
    /** El daño se reparte entre las partes que declara el narrador, hasta esta fórmula (Raikyū). */
    partesHasta?: string;
    /** Se puede repetir aunque la técnica esté en cooldown, y no la pone en cooldown (Rensoku Dageki). */
    ignoraCooldown?: boolean;
    unaVezPorCombate?: boolean;
    /** Chakra que se paga además del de la técnica (Zutsū Uchi). */
    coste?: number;
    /** El Empuje lanza hacia arriba: cae y recibe el daño de la caída (Aramijutsu). */
    arriba?: boolean;
    /** Resta metros de su caída: solo mientras cae (Kaen Suishin; huecos.ts). */
    frenaCaida?: boolean;
  };
  /** Técnicas que pasan a no costar Chakra ni tener cooldown. */
  sinCoste?: string[];
  /** Rocoso (pasiva): Resistencia de más para sus jutsus Doton que la tengan y para los de `clan`. */
  rocoso?: { formula: string; clan?: string };
  /** Efecto que recibe quien golpea al usuario cuerpo a cuerpo (Taijutsu). */
  alContacto?: string;
  /** En un choque de técnicas del usuario. */
  choque?: { reduceRival?: string; arrastraEfectos?: boolean; dañoCompletoCon?: string; mismoElemento?: boolean };
  /** Niveles de más que cuentan sus técnicas ofensivas contra la Esquiva rival. */
  nivelContraEsquiva?: number;
  /** Lo que resta al Sigilo de quien se oculta de él. */
  reduceSigilo?: string;
  /** Puede aplicar las mejoras de la rama de esta técnica a otras que cumplan la condición. */
  mejorasDe?: { tecnica: string; cond: CondicionEsp };
  /** Golpe ganado en Entablar Taijutsu con ventaja (piedra, papel o tijera o Agarre previo). */
  /** Las llamas de sus técnicas que causan Quemadura se quedan en el sitio tantos turnos (Enryūka). */
  zonaEnLlamas?: string;
  /** Senjutsu (normas 10.1). */
  senjutsu?: { maxNatural?: number; conversiones?: number; clones?: boolean };
}

const TAIJUTSU = { naturalezas: ["Taijutsu"] };

/**
 * Una especialidad de Taijutsu que se declara con un golpe: cuál, si pide estar entablado, su Chakra y lo que suma, de
 * su tabla. `despues`: con el golpe que entabla aún no se sabe, y se mira al resolverlo. `parte`: el número que va con él.
 */
function deTaijutsu(id: string, { despues, parte }: { despues?: true; parte?: string } = {}): ReglaEspecialidad {
  return {
    get alDeclarar() {
      const pide = despues ? null : pideEntablado(id);
      const repite = tecnicaDeTabla(id)!.efectos.find((f) => f["¿Qué efecto?"].startsWith("Encadenar Golpe Rápido") && conMatiz(f, "Solo mejoras"));
      const f = parte ? tecnicaDeTabla(id)!.efectos.find((x) => leerEfecto(x["¿Qué efecto?"]).que === parte && /^Al (dar|dar limpio|defenderse)$/.test(x["¿Cuándo?"])) : undefined;
      const coste = chakraDeTabla(id);
      return {
        cond: { ids: [vaConDeTabla(id)!.id], ...(pide === true ? { enEntablado: true } : pide === false ? { fueraDeEntablado: true } : {}) },
        ...(repite ? { sinDañoBase: true, ignoraCooldown: true } : {}),
        ...(f ? { añade: comoEfecto(entendida(tecnicaDeTabla(id)!, f))! } : {}),
        ...(coste ? { coste } : {}),
      };
    },
  };
}

export const REGLAS_ESPECIALIDAD: Record<string, ReglaEspecialidad> = {
  // --- Academia ---
  // Los números de Taijutsu salen de su tabla (tablas/lector.ts; Ivan, 31-12-2026).
  // Kansetsu Uchi, pasiva: la aplica entablar.ts, con su tabla.
  TAIJ203E: {},
  // Genjutsus (ilusiones.ts; Ivan, 25-12-2026)
  YIN101E: { alDeclarar: { cond: { ids: ["YIN001R"] }, añade: "[MCCKx5] de Rango" } },
  YIN103E: { alDeclarar: { cond: { ids: ["YIN001R"] } } },
  YIN201E: { alDeclarar: { cond: { ids: ["YIN002R"] }, añade: "[MINTx1] de Confusión" } },
  YIN302E: { alDeclarar: { cond: {}, enIlusion: true } },
  KODO101E: { alDeclarar: { cond: { ids: ["KODO001R"] } } },
  RESI303E: { alDeclarar: { cond: { ids: ["RESI003R"] } } },
  // Las maniobras de Taijutsu, en combate/maniobras.ts. Uke Nagashi: para la ofensiva y contraataca con ventaja.
  // Se declara también con el golpe con el que entabla: hasta resolverlo no se sabe, y sin entablado no hace nada.
  TAIJ101E: deTaijutsu("TAIJ101E", { despues: true, parte: "a su comparativa" }),
  // Rensoku Dageki: Golpes Rápidos encadenados fuera del entablado, sin daño base, con Empuje.
  TAIJ103E: deTaijutsu("TAIJ103E", { parte: "Empuje" }),
  // Kensei No Mōi, Ichi-Ni y Sekkō Inyō: finta, golpe que sigue a otro y sellos en los Agarres.
  TAIJ102E: deTaijutsu("TAIJ102E"),
  TAIJ202E: deTaijutsu("TAIJ202E"),
  TAIJ301E: deTaijutsu("TAIJ301E", { despues: true }),
  // Zutsū Uchi: el Golpe Fuerte a la cabeza, pagando los dos costes.
  TAIJ201E: deTaijutsu("TAIJ201E", { parte: "Mareo" }),
  // Kōgeki Sakidori: Choque también contra Taijutsu y armas (combate/choque.ts).
  DEFE301E: {},
  // Ippan No Chikara: en su primer elemento, ventaja también contra ese mismo elemento.
  DEFE302E: { choque: { mismoElemento: true } },
  // Utsushi No Kage: al ganar un choque suma los efectos del jutsu vencido.
  DEFE303E: { choque: { arrastraEfectos: true } },

  // Mimesis: Lesión extrema, por la boca (Dominio, 5 de Chakra; combate/manos.ts).
  // Chō Bubun Baika: Gordura de más en el Bubun Baika; el motor la pone sola (combate/gordura.ts).
  AKIM102E: { alDeclarar: { cond: { ids: ["AKIM001R"] }, coste: 10 } },
  TERU302E: { alDeclarar: { cond: { naturalezas: ["Suiton"] }, coste: 5 } },
  // Dominio De La Forma Del Agua: el jutsu por la boca (`motivoBoca` en combate/manos.ts dice cuáles).
  TERU003R: { alDeclarar: { cond: {}, coste: 5 } },

  // Naizai Rensei: fuentes de Chakra de dentro del cuerpo, «TERU301E:N» (combate/manos.ts).
  TERU301E: { alDeclarar: { cond: { naturalezas: ["Katon", "Fuuton", "Raiton", "Doton", "Suiton", "Yōton", "Futton"] } } },

  // --- Elementos ---
  // Enkei Keisei: la muralla del Doryūheki sale en forma de cúpula (combate/terreno.ts).
  DOTO101E: { alDeclarar: { cond: { ids: ["DOTO001R"] } } },
  // Kōzō Sōzō: el doble de ancho, a distancia y hacia abajo (combate/terreno.ts y huecos.ts).
  DOTO103E: {},
  // Tsuchi No Oka: en vez de la columna, una colina sin daño ni Resistencia (combate/terreno.ts).
  DOTO202E: { alDeclarar: { cond: { ids: ["DOTO002R"] }, sinDañoBase: true } },
  // Shinjūzanshu: al atrapar a alguien con el Moguragakure lo deja enterrado (combate/agarres.ts).
  DOTO303E: { alDeclarar: { cond: { ids: ["DOTO003R"] }, añade: "0 de Inmovilización" } },
  // Sawarabi No Mai: los jutsus Kaguya son Rocosos, y suma a todos los que lo son.
  KAGU103E: { rocoso: { formula: "MFUEx1", clan: "KAGU" } },
  // Doton: Tsuchi No Bō: «de forma pasiva, el efecto Rocoso aumenta la resistencia de todos los jutsus del usuario que lo usen».
  SARU303E: { rocoso: { formula: "MCCKx1" } },
  // Kinzoku Raijutsu No Gokui: mejoras del Inazuma Te en todo jutsu Raiton.
  RAIT301E: { mejorasDe: { tecnica: "RAIT003R", cond: { naturalezas: ["Raiton"] } } },
  // Kindengekiryū No Gokui: mientras controla el Inazuma Te, sus Taijutsus aplican Electro.
  RAIT302E: { alLanzar: { cond: { ...TAIJUTSU, mantiene: ["RAIT003R"] }, añade: "[MCCKx1] de Parálisis por Electro", siFalta: "electro" } },
  // Nisen: el Inazuma Te aplica Electro dos veces.
  RAIT303E: { alLanzar: { cond: { ids: ["RAIT003R"] }, duplica: "electro" } },
  // Zanka (decisión de Ivan, 13-12-2026): un jutsu con Electro que gana un choque sigue con todo su daño, no solo la diferencia.
  RAIT101E: { choque: { dañoCompletoCon: "electro" } },
  // Enryūka: las llamas se quedan [MINTx1] turnos; quien sigue dentro (lo dice el narrador) recibe la Quemadura.
  KATO202E: { zonaEnLlamas: "[MINTx1]" },
  // Gōka Fūyō: mejoras del Gōka Dan en cualquier técnica que cause Quemadura.
  // Kaen Suishin: el impulso del Enshōka frena una caída.
  KATO203E: { alDeclarar: { cond: { ids: ["KATO002R"] }, frenaCaida: true } },
  KATO302E: { mejorasDe: { tecnica: "KATO003R", cond: { efecto: "quemadura" } } },
  // Aramijutsu: mejoras del Tatsumaki en cualquier jutsu con Ráfaga; declarada, su Empuje va hacia arriba (huecos.ts).
  FUUT301E: { alDeclarar: { cond: { efecto: "rafaga" }, arriba: true }, mejorasDe: { tecnica: "FUUT003R", cond: { efecto: "rafaga" } } },
  // Suijin No Mizuumi: el Suikōsen sin daño hace un lago mientras se mantiene (combate/terreno.ts).
  SUIT101E: { alDeclarar: { cond: { ids: ["SUIT001R"] }, sinDañoBase: true } },
  // Suiatsu Renkei: mejoras del Suikōsen en cualquier jutsu con Presión.
  SUIT102E: { mejorasDe: { tecnica: "SUIT001R", cond: { efecto: "presion" } } },
  // Suichū Suioku: el Kaihō Suishō empuja más.
  SUIT202E: { alLanzar: { cond: { ids: ["SUIT002R"] }, añade: "[MDESx1] de Empuje por Presión" } },

  // --- Senjutsu ---
  SENJ202E: { senjutsu: { maxNatural: 12 } },
  SENJ203E: { senjutsu: { conversiones: 2 } },

  // --- Kiri ---
  // Atsuryoku No Kōgeki: Taijutsu reforzado por el Samehada No Hifu, más daño.
  HOSH101E: { alLanzar: { cond: { ...TAIJUTSU, mantiene: ["HOSH001R"] }, añade: "[MFUEx1] de Daño" } },
  // Kiba No Hifu: todo contacto físico directo con el usuario causa Sangrado, en los dos sentidos.
  HOSH103E: { alLanzar: { cond: TAIJUTSU, añade: "[MFUEx1] de Sangrado" }, alContacto: "[MFUEx1] de Sangrado" },
  // Kyoukaku No Geki: las embestidas de los tiburones causan Lesión y Sangrado.
  HOSH202E: { alLanzar: { cond: { ids: ["HOSH002R"] }, añade: "[MCCKx1] de Lesión - [MCCKx1] de Sangrado" } },
  // Teshi Sawarabi No Mai: el Teshi Sendan gana Ráfaga.
  KAGU203E: { alLanzar: { cond: { ids: ["KAGU002R"] }, añade: "[MDESx1] de Sangrado por Ráfaga" } },
  // Jiritsu Suiryū: la Presión de sus Suiton gana un empuje mínimo aunque no lo tuviera.
  TERU202E: { alLanzar: { cond: { naturalezas: ["Suiton"], efecto: "presion" }, añade: "[MCCKx1] de Empuje por Presión", siFalta: "empuje" } },
  // Hyōton: Kōri No Kyōka: cada Taijutsu que conecta reduce 1 la Velocidad.
  YUKI203E: { alLanzar: { cond: TAIJUTSU, añade: "1 de Reducción de Velocidad" } },

  // --- Konoha ---
  // Kikaichū No Gekido: daño por cada enjambre que ataca (combate/kikaichu.ts).
  ABUR101E: {},
  // Chō Nikudan Sensha: +1 de daño por punto de Velocidad y [MFUEx1] de Lesión (Ivan, 26-12-2026).
  AKIM202E: { alLanzar: { cond: { ids: ["AKIM002R"], efecto: "dano" }, añade: "[MFUEx1] de Lesión", dañoPorVelocidad: true } },
  // Garōga Kaidō: el Tsūga suma la Fuerza del usuario.
  INUZ302E: { alLanzar: { cond: { ids: ["INUZ003R"] }, añade: "[FUE/2] de Daño" } },
  // Hien No Tsubame: su Ráfaga gana Empuje.
  SARU101E: { alLanzar: { cond: { efecto: "rafaga" }, añade: "[MCCKx1] de Empuje por Ráfaga" } },
  // Fūjin No Jutsu y Honō No Renkei: otra forma del Haisekishō (combate/ceniza.ts).
  // El Ninken (ninken.ts): copia, criar más, y lejos de su dueño.
  INUZ102E: {},
  INUZ202E: {},
  INUZ301E: {},
  SARU201E: {},
  SARU203E: {},
  // Senju, Gōgeki/Chisui/Onmyō: el sello pasa a ser pasivo, sin coste ni cooldown.
  SNJU101E: { sinCoste: ["SNJU001R"] },
  SNJU201E: { sinCoste: ["SNJU002R"] },
  SNJU301E: { sinCoste: ["SNJU003R"] },
  // Raikyū: el daño del Denkō Tama se reparte entre varias esferas (hasta [MDESx1]); cada una lleva el Electro entero.
  RAIT102E: { alDeclarar: { cond: { ids: ["RAIT001R"] }, partesHasta: "[MDESx1]" } },
  // Jūkenpō Ichigekishin: sus golpes chocan con ninjutsus sin lanzar Choque (combate/choque.ts).
  HYUG301E: {},
  // Jūkenhō Ōgi: Kaiten: Hakke Kūshō a dos palmas, daño base doble, una vez por combate.
  HYUG201E: { alDeclarar: { cond: { ids: ["HYUG002R"] }, dobleDañoBase: true, unaVezPorCombate: true } },
  // Bunshin Meisō: hasta 3 Kage Bunshin que meditan y entregan su chakra natural.
  SENJ201E: { senjutsu: { clones: true } },
  // Meikō No Shinsō: reduce aún más el Sigilo de lo que ve.
  UCHI301E: { reduceSigilo: "[MINTx1]" },
  // Yokushi Gainen: +1 nivel a sus jutsus ofensivos contra la Esquiva.
  UCHI302E: { nivelContraEsquiva: 1 },
  // Taimetsu Bunseki: el jutsu que choca contra uno suyo pierde daño.
  UCHI303E: { choque: { reduceRival: "[MINTx5]" } },
};

export const reglaEspecialidad = (id: string): ReglaEspecialidad | undefined => REGLAS_ESPECIALIDAD[id];
