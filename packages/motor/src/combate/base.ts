/** Combate: base (parte de combate.ts, dividido por mecánica el 19-12-2026). */
import type { Vasija } from "./vasija.js";
import type { Raza } from "../kikaichu.js";
import type { Reina } from "./reina.js";
import type { Explorador } from "./explorador.js";
import { descubrir, type Oculto } from "./oculto.js";
import type { Bola } from "./cielo.js";
import type { Armadura } from "./armaduras.js";
import type { Blanco, Delatados } from "./despiste.js";
import type { Suelo } from "./suelos.js";
import type { Baba } from "./babas.js";
import type { Gas } from "./gases.js";
import type { ElementoMapa, Mapa, Punto } from "./posiciones.js";
import type { Trampa } from "./trampas.js";
import type { PlanPJ } from "./plan.js";
import type { TurnoEnCurso } from "./parada.js";
import type { ModoArma } from "../armas.js";
import { TECNICAS_QUE_CORTAN, VARIANTE_QUE_CORTA } from "../cortes.js";
import { calcularChakra, calcularVida, modificador, type Atributos, type Cuerpo } from "../atributos.js";
import { esCritico, tirarDado, type Aleatorio } from "../dados.js";
import { calcularFormula, efectosDe, type Atr, type EfectoCalculado } from "../pasivas.js";
import { reglaEspecialidad, type CondicionEsp, type ReglaEspecialidad } from "../especialidades.js";
import type { DatosInvocacion, InvocacionCalculada, FichaJefe } from "../invocaciones.js";
import { contraataque, estaInconsciente } from "./ataque.js";
import { invocar, quienPaga } from "./invocaciones.js";
import { type NombreRecurso } from "./medidores.js";
import { cubre } from "./trayectoria.js";
import { declaraDespues, ordenAlDeclarar, porSegundos } from "./segundos.js";
import { buscarParticipante, delBandoPJ, type ClaseBono, type NivelIntensidad } from "./preparar.js";

export const ID_ESQUIVA = "DEFE001R";
export const ID_BLOQUEO = "DEFE002R";
/** Postura Defensiva (jutsu base del árbol Defensivo) y Kawarimi, que la necesita (tecnicas-academia.md). */
export const ID_POSTURA = "DEFE101B";
export const ID_KAWARIMI = "DEFE101E";

/** `en`: el obstáculo donde está clavada; si no, el suelo. */
export interface ArmaClavada {
  /** Número en el combate, para detonarla, tirar de su hilo o recogerla (herramientas.ts). */
  id: number;
  /** Turno desde el que se puede detonar: el siguiente. */
  desde: number;
  /** El golpe de una de esas armas, para cuando vuelve tirando del hilo. */
  golpe?: TecnicaLanzada;
  /** A los pies de quien recibió el golpe. */
  aLosPies?: true;
  /** Un sello explosivo suelto, colocado y no arrojado (Ivan, 25-12-2026). */
  colocado?: true;
  /** Pegado al cuerpo de alguien: va donde va él (Ivan, 26-12-2026). */
  pegado?: string;
  /** Se desvió al chocar en el aire con otra: está suelta en el suelo. */
  desviada?: true;
  /** De un rival: si el PJ ha visto su hilo. Sin verlo, ni él ni su sombra salen en el mapa. */
  hiloVisto?: boolean;
  /** Dónde ha dejado su dueño la otra punta del hilo, clavada en el suelo (soltarHilo); sin esto, la lleva en la mano. */
  suelto?: { x: number; y: number; z?: number };
  /** Kunai Granada que ya ha soltado las hojas. */
  sinHojas?: true;
  /** Lo que se le ha roto (Romper): «Sangrado» o «Todo». */
  rota?: string[];
  nombre: string;
  de: string;
  x: number;
  y: number;
  en?: string;
}

/** Lo último que ha lanzado un participante, para enfrentarlo con las defensas. */
/** La gran ola del Kaihō Suishō (ola.ts), en el turno en el que está. */
export interface OlaLanzada {
  /** De dónde nació. */
  desde: { x: number; y: number };
  /** La frontal: hacia dónde va (vector unidad) y metros de frente. Sin ellos, va en todas direcciones. */
  hacia?: { x: number; y: number };
  ancho?: number;
  /** Mizukaze Uzu: arrastra hacia su centro. */
  vortice?: true;
  turno: number;
  /** Metros que avanza cada turno y los que ya ha recorrido. */
  avance: number;
  hecho: number;
  /** Daño del primer turno. */
  daño: number;
  /** Por quiénes ha pasado ya en turnos anteriores. */
  hechos: string[];
}

/** Un dragón menor de Suiryū No Haha (dragones.ts). */
export interface Dragon {
  n: number;
  clase: "mediano" | "pequeño";
  x: number;
  y: number;
  tecnica: TecnicaLanzada;
  /** Recién creado: aún no ha atacado. */
  nuevo?: true;
}

export interface TecnicaLanzada {
  /** Insectos de una trampa: quiénes no los han visto venir (insectos-trampa.ts). */
  noLaVen?: string[];
  /** Gatsūga: el Ninken que ataca con él (ninken.ts). */
  conNinken?: string[];
  /** Lo que añade el tercero de Garōga Kaidō yendo juntos; por líneas separadas, cada impacto es de dos. */
  delTercero?: { daño: number; sangrado: number };
  /** Tsūga: los segundos que avanza, y si ya está al final de su línea (tsuga.ts). */
  taladro?: { segundos: number; /** Garōga Kaidō: metros a cada lado de su línea. */ radio?: number; /** Metros que corre si nada lo corta. */ largo: number; llegado?: true; /** Con líneas separadas, los Ninken que van con él por la suya. */ lleva?: string[]; /** Dónde lo ha parado un arma o un jutsu. */ fin?: Punto; /** Ya ha chocado con lo que le venía de frente. */ cruzado?: true };
  /** Ya ha reaparecido con ella (desplazar.ts). */
  saltado?: true;
  /** Manzen Shotto: lo que resta a la Esquiva contra esta flecha (efectos-texto.ts). */
  zigzag?: number;
  /** Naizai Rensei: fuentes de dentro del cuerpo que ha gastado (manos.ts). */
  fuentes?: number;
  /** Un Terumi la lanza por la boca y ya lleva su Lesión (manos.ts). */
  porLaBoca?: true;
  ola?: OlaLanzada;
  /** Qué dragón de Suiryū No Haha ataca y desde dónde (dragones.ts). */
  dragon?: { n: number; desde: { x: number; y: number } };
  id: string;
  /** Daño que pierde porque a quien la lanza le han sofocado la agresividad (Fuka Kanjou; calmar). */
  calmada?: number;
  /** Contra alguien con clones: a quién va (despiste.ts). */
  blanco?: Blanco;
  /** Quiénes ya sufren sus efectos por perder la comparativa (confusion.ts). */
  sufrida?: string[];
  /** La especialidad declarada que la convierte en ilusión, o en niebla alucinógena (ilusiones.ts). */
  como?: string;
  /** La mantenida que la sostiene, si no es ella misma (Iatsu No Kao sobre el Henge). */
  sostiene?: string;
  /** Lo que suman las que se añaden a una ilusión (ilusiones.ts): a la tirada, Mareo por turno, Control Mental a la vez y ataque oculto en ella. */
  dificultad?: number;
  mareo?: number;
  doble?: true;
  yukei?: true;
  /** Técnicas de área (Ivan, 20-12-2026): sale del usuario y su Radio se cuenta desde él («a su alrededor»). */
  centroUsuario?: boolean;
  /** Cono (grados) o línea (metros de ancho) desde el usuario hacia donde apunta (alcances.ts). */
  forma?: { cono?: number; linea?: number; atras?: true };
  /** Área alrededor del usuario menos en este cono (grados) hacia donde mira, `frente` (Yadama). */
  salvoCono?: number;
  frente?: { x: number; y: number };
  /** Técnicas de área: dónde cae (lo dice el narrador con `centro`). */
  centro?: Punto;
  /** Varias áreas a la vez (Tsuba Haki): dónde cae cada una; `centro` es la primera. */
  centros?: Punto[];
  /** En línea recta: de dónde salió y a qué punto va (trayectoria.ts; Ivan, 22-12-2026). */
  tiro?: { desde: Punto; hacia: Punto; /** Se apuntó a una persona. */ aPersona?: true; /** Un arma clavada que vuelve tirando de su hilo: no sale de quien la usa. */ clavada?: true; cono?: LineaDeCono[] };
  /** Va contra un hilo o un sello explosivo, no contra alguien (cortar.ts; Ivan, 26-12-2026). `id`: el de la trampa o el arma clavada. */
  corta?: { que: "hilo" | "sello"; id: number; trampa?: true; hecho?: true };
  /** Fushichō No Hikō con la mejora «Pasajero» (vuelo.ts): puede llevar a otro. */
  pasajero?: true;
  /** Cuántos proyectiles manda a la vez, si su Efecto no lo dice (armas arrojadas, esferas, senbon…). */
  proyectiles?: number;
  /** Va con Choque (choque.ts): choca con otro ninjutsu, con el Daño de sus mejoras. */
  choque?: { daño: number };
  /** Maniobras de Taijutsu (maniobras.ts): encadenado con Rensoku, finta de Kensei, Uke Nagashi, a la cabeza (Zutsū Uchi), Agarre que da un sello e Ichi-Ni. */
  encadenado?: true;
  finta?: "dentro" | "fuera";
  uke?: true;
  cabeza?: true;
  sello?: true;
  ichiNi?: true;
  /** «Sin comparativa»: dentro del entablado se defiende, no se compara. */
  sinComparativa?: true;
  /** Ōgata No Kiryū: el jutsu va por el arma grande con la que golpea. */
  canalizada?: true;
  /** Lo que sus armas suman al Sigilo de este ataque (Tōmei Sōbi: armas x2; Boomerang, Senbon…). */
  sigiloDeMas?: number;
  /** Lo que la hace sigilosa: el motor tira el Sigilo al resolverla. */
  sigilosa?: string;
  soloContra?: string;
  /** Contra quiénes ya se ha tirado. */
  vistaPor?: string[];
  /** No es un ataque nuevo: refuerza el choque en el que está. */
  refuerzo?: true;
  /** En quién se ha parado ya el proyectil. */
  parado?: string;
  nombre: string;
  /** Naturaleza: «Katon», «Taijutsu», «Yang»… */
  naturaleza: string;
  /** Chakra que costó lanzarla (para quien la refleja pagando su coste: Gyakuten No Kagami). */
  coste?: number;
  nivel: number;
  efectos: EfectoCalculado[];
  /** Daño de la línea de Efecto de la técnica, sin mejoras (para especialidades que lo quitan o lo doblan). */
  dañoBase?: number;
  /**
   * Cuántas manda, si cada una es un golpe aparte (redes, haces, soles…; unidades.ts,
   * patrón 3). Un mismo objetivo no recibe más golpes que los que se mandan.
   */
  golpes?: number;
  /**
   * Daño que suman las mejoras de rama. Con varios golpes, solo lo lleva uno (Ivan, 18-12-2026:
   * «si la elige el jugador manda, si no elige tú»): el primero que se resuelve.
   */
  mejoraDaño?: number;
  /** Gordura Akimichi que ha invertido (gordura.ts). */
  gordura?: number;
  /** La que le presta el Chō Mōdo, sin gastarla. */
  gorduraLibre?: number;
  /** De esa, la que admite de más con Chō Bubun Baika. */
  gorduraDeMas?: number;
  /** Al volver al Baika, la Resistencia que le quedaba (nikudan.ts). */
  resistenciaBaika?: number;
  /** El Sarutobi que le ha pasado las mejoras de su ceniza (Honō No Renkei, ceniza.ts). */
  conCeniza?: string;
  /** Golpes ya resueltos contra cada objetivo. */
  golpesDados?: Record<string, number>;
  /** A quiénes ha llegado ya al cuerpo algún golpe de este lanzamiento. */
  golpeados?: string[];
  /** Kōtei No Ikari (aldea.ts): a quiénes ha atravesado y quiénes la han evitado. */
  atravesados?: string[];
  libres?: string[];
  /** Va con armas: empuñadas o arrojadas (armas.ts). */
  arma?: ModoArma;
  /** Metros de más que da el arma que empuña (el Bō, el Kanabō no Samehada). */
  alcanceArma?: number;
  /** Valor de Tamaño de cada arma que arroja (armas-turno.ts: choques en el aire). */
  tamanos?: number[];
  /** Daño de sus sellos explosivos: no cuenta para parar un ataque (Ivan, 25-12-2026). */
  dañoSello?: number;
  /** Las armas con las que va, por su nombre, y las técnicas de las que salen (armas-creadas.ts). */
  armas?: string[];
  armasDe?: string[];
  /** Con qué ataca o choca: una Chakura Tō con la ventaja de chocar contra ninjutsu (normas 15.4). */
  contraNinjutsu?: true;
  /** Las que arroja, por su nombre y con lo que lleven atado, una por unidad: donde acaben quedan clavadas (trayectoria.ts). */
  arrojadas?: string[];
  /** Cuáles de ellas se han desviado al chocar en el aire: ya están en el suelo. */
  caidas?: number[];
  /** De un rival: si el PJ ha visto el hilo que lleva atado (herramientas.ts, descubrirHilo). */
  hiloVisto?: boolean;
  /** Alguna lleva hilo metálico: +1 nivel para esquivarla (herramientas.ts). */
  hilo?: true;
  /** Lleva una bomba de humo que aún no ha estallado. */
  humo?: true;
  /** Sellos explosivos sueltos que coloca y aún no ha dejado en su sitio (Uso De Herramientas); 0, ya puestos. */
  sellos?: number;
  /** Va a pegarle a alguien estos sellos con la mano; se quita al resolverse (herramientas.ts; Ivan, 26-12-2026). */
  pega?: number;
  /** Explosión de un sello que esa persona lleva pegado: sale de donde esté y ella no la esquiva. */
  pegadoA?: string;
  /** Con un sello que estalla al llegar: de dónde salió. Va recta y explota en lo primero que encuentra hasta su centro. */
  vuelo?: Punto;
  /** Lo que suma el sello: a quien solo pilla la explosión no le da el arma. */
  explosion?: EfectoCalculado[];
  /** Alguna de sus armas se clava aunque no haga Sangrado (senbon, flechas). */
  clava?: boolean;
  /** Lleva un sello explosivo (arma convencional para Dankai-1: Ganbari). */
  explosivo?: boolean;
  /** Lo que solo hace si nada lo para (Senbons Diminutas: «Al dar limpio»). */
  limpio?: EfectoCalculado[];
  /** Abura Shotto (aceite.ts): daño de cada bola, que se pega y estalla con un Katon. */
  bolaInflamable?: number;
  /** Rasgo «Arrojadiza» de su ficha: lanza proyectiles físicos. Para las barreras contra armas es un arma arrojada, pero no cuenta como Bukijutsu. */
  proyectil?: boolean;
  /** Su elemento, si no se ve en la naturaleza («Especialidad» de Katon, «Yōton: Kagandan»…): elementoDeTecnica en el backend. */
  elemento?: string;
  /** Satetsu (satetsu.ts): Unidades dedicadas a la prisión, proyectiles o puntos que repara. */
  unidades?: number;
  /** Armas de Doku Heiki No Sakusei que usa (pactos.ts). */
  forjadas?: number;
  /** Potenciada con Enjō Nōryoku: puede cegar (pactos.ts). */
  ciega?: boolean;
  /** Enjambres Kamizuru o Aburame que manda (si pierden un choque, mueren). */
  enjambres?: number;
  /** Hachi Hebi (sapos-serpientes.ts): el daño de cada serpiente, las que hay y las que aún puede mandar este turno. */
  manada?: { cada: number; hay: number; quedan: number };
  /** Yogyuu (murcielagos.ts): intentos que quedan este turno y a quién ha mordido ya uno. */
  bandada?: { intentos: number; mordidos: string[] };
  /** Variante con la que se lanzó (el material de Dōka, materiales.ts). */
  variante?: string;
  /** Elementos contra los que tiene ventaja en un choque por su material (materiales.ts). */
  ventajaContra?: string[];
  /** Multiplica su daño al chocar contra un jutsu con armas (Dai Kaiten con Kongou). */
  choqueArmas?: number;
  /** Lo que ya se ha dejado en cada muro de jutsu que tenía en medio (terreno.ts). */
  contraMuros?: Record<string, number>;
  /** Es un muro que está en el mapa: tapa, no choca (terreno.ts). */
  enMapa?: true;
  /** Kiri Idō: la nube que mueve y dónde estaba al lanzarlo (gases.ts). */
  niebla?: { nube: Punto; desde: Punto };
  /** Su Empuje lanza hacia arriba (Aramijutsu, FUUT301E; huecos.ts). */
  arriba?: true;
  /** Ya ha dejado su cráter, su pantano o su incendio (terreno.ts). */
  marcado?: true;
  /** Ya ha dejado su estanque (Taki Nobori). */
  poza?: true;
  /** Nivel más alto que su usuario tiene en ese árbol, si su ficha lo dice (Kikou, clima.ts). */
  nivelArbol?: number;
  /** Sale de una trampa (Shuryō, cascabeles.ts): ya está encima; ni Rango ni obstáculos. */
  suelta?: true;
}

/** Una de las líneas de un cono de varios proyectiles (trayectoria.ts; Ivan, 22-12-2026). */
export interface LineaDeCono {
  hacia: Punto;
  /** En quién se ha parado. */
  parado?: string;
  /** Contra quiénes se ha resuelto ya. */
  hechos: string[];
  /** Quienes la han cruzado al moverse. */
  cruzan?: string[];
}

export interface EfectoActivo {
  /** «Sangrado», «Lesión», «Parálisis»… */
  nombre: string;
  valor: number;
  /** «básico», «medio», «crítico» si va por Intensidad (normas 14). */
  nivel: NivelIntensidad | null;
  /** Turnos que le quedan; null = hasta que termine el combate o se cure. */
  turnos: number | null;
  /** Píldora Akimichi: la especialidad que da mientras dura. */
  especialidad?: string;
  /** Sangrado crítico: lo que resta este turno (−1, −2, −3… normas 14). */
  acumulado?: number;
  /** Técnica que lo causó: el Daño por Turno de la misma técnica se renueva, no se suma. */
  origen?: string;
  /** Bono de Daño a otras técnicas (patrón 12): a qué técnicas suma. */
  bono?: ClaseBono;
  /** Bono o contraataque que no es de Daño: el efecto que da («de Sangrado», «de Lesión»). */
  tipo?: string;
  /** Bono que suma Resistencia a las defensas: además del Daño («tambien») o solo a ellas. */
  resiste?: "tambien" | "solo";
  /** Mejora de estadísticas que da otro (patrón 17: Presto, jalea real). */
  aumento?: Record<string, number>;
  /** Contraataque (patrón 13): contra qué golpes devuelve el daño. */
  contra?: "cuerpo a cuerpo";
  /** Bono de las próximas N ofensivas: las que le quedan. */
  usos?: number;
  /** Ataques de Gigante (gigante.ts): quiénes lo sostienen. */
  sostienen?: string[];
  /** Daño aumentado que no cuenta para la técnica que lo dejó (Ryōshi No Rakuin). */
  deOtras?: true;
  /** Nombre de la técnica que lo da (para las notas). */
  tecnica?: string;
  /** Quien la lanzó, si la mantiene: el efecto dura mientras la mantenga (normas 14). */
  de?: string;
  /** Chakra drenado: «por turno» se cobra al cerrar el turno; si no, de una vez. */
  porTurno?: boolean;
  /** Daño por Turno que es veneno (para la Resistencia al Veneno). */
  veneno?: boolean;
  /** Daño por Turno de un jutsu de fuego, y segundos sin moverse por el hielo (alterados.ts). */
  arde?: boolean;
  hielo?: boolean;
  /** Agarre del que se sale con Fuerza contra la Resistencia de lo que lo retiene (`vida`): Shinjūzanshu. */
  bruta?: boolean;
  /** Analgésicos: la estadística que tratan (remedios.ts). */
  trata?: keyof Cuerpo;
  /** Babosa de Katsuyu Bunretsu: de quién es el canal (babosas.ts). */
  canalDe?: string;
  /** Dura hasta que se cure este otro efecto («Sangrado»: Kuroyuketsu, sangre.ts). */
  mientras?: string;
  /** Hyaku-Biki No Doku Kumo (venenos.ts): Velocidad, máximo de venenos y turnos en el cuerpo. */
  escala?: { velocidad: number; maximo: number; turnos: number };
  /** Agarres (agarres.ts): atributo de quien lo retiene contra la Fuerza del atrapado. */
  compara?: "FUE" | "CCK" | "INT";
  /** Yatai Kuzushi (sapos-serpientes.ts) y agarres.ts: Vida del sapo que tiene encima y quién lo invocó. */
  vida?: number;
  lanzador?: string;
  /** Conciencia encerrada (confusion.ts): Confusión de cada carga. */
  carga?: number;
  /** Recibido este turno, que no cuenta: el paro cardíaco (Doku Outsu) o un Daño por Turno que empieza el siguiente. */
  reciente?: boolean;
  /** Mugon No Namekuji (babas.ts): la Velocidad que pierde al salir de la ilusión. */
  alSalir?: number;
  /** Solo mientras esté dentro de un gas o una ciénaga (gases.ts). */
  enGas?: true;
  /** Ilusiones (ilusiones.ts): de cuál es este efecto («ID|quien la lanzó»); se va con ella. */
  ilusion?: string;
  /** En la marca de la ilusión: dejó efectos y acaba con ellos, lo que le queda al salir, y su tirada. */
  conEfectos?: true;
  secuelas?: EfectoActivo[];
  dificultad?: { propia: number; mas: number };
  doble?: true;
  mareo?: number;
  /** Kōsoku Shime (maniobras.ts): el turno en que evitó que se soltara. */
  aguantado?: number;
  /** No se cura en toda la misión. */
  definitivo?: true;
  /** Restricción de los Aburame: cuántos enjambres lleva pegados (kikaichu.ts). */
  enjambres?: number;
  /** El turno en que se pegaron los últimos: Yūdō Mushi repite desde el siguiente. */
  pegadosEn?: number;
  /** Rinkaichū: el último turno en que el Hōi le ha hecho Lesión (rinkaichu.ts). */
  lesionEn?: number;
  /** Amputado: ni siquiera después (manos.ts). */
  amputado?: true;
  /** Bajo un control mental que no le hace obedecer: Futatsu (liberarse.ts). */
  noObedece?: true;
  /** Kioku (cuerpo-ajeno.ts): el ID de la técnica que ha olvidado. */
  olvida?: string;
  /** Armas de veneno (Doku Heiki, pactos.ts): el veneno por turno de cada una. */
  dañoPorTurno?: number;
}

/** Un Ataque Arrojadizo, para repetirlo oculto en su sombra (Kage Shuriken, armas-turno.ts). */
export interface LanzamientoPrevio {
  turno: number;
  objetos: string[];
  peso: number;
  coste: number;
  tecnica: TecnicaLanzada;
  /** Ya ha hecho el segundo. */
  repetido?: true;
}
export interface Participante {
  nombre: string;
  esPJ: boolean;
  /** Compañero NPC en el bando del PJ (Ivan, 16-12-2026). */
  aliado?: boolean;
  /** Su aldea: la arena no frena a los de Suna y la niebla natural no estorba a los de Kiri (arena.ts; Ivan, 23-12-2026). */
  aldea?: string;
  atributos: Atributos;
  /** Cuerpo al empezar (normas 13.1: stats fijos) y el actual con los efectos. */
  cuerpo: Cuerpo;
  cuerpoActual: Cuerpo;
  vida: number;
  vidaMax: number;
  chakra: number;
  chakraMax: number;
  /** Esquiva activa: nivel y potencial que le queda (DEFE001R). */
  /** `segundo`: el segundo turno de Mugen Hanshoku (defensas.ts). */
  esquiva: { nivel: number; potencial: number; segundo?: true } | null;
  /** Bloqueo activo: resistencia que le queda (DEFE002R). */
  /** `renovable`: la Postura Defensiva deja lanzarlo otra vez entero. */
  bloqueo: { resistencia: number; renovable?: true } | null;
  /** ID de técnica → turnos de cooldown que quedan (normas 13.1: 1 turno). */
  cooldowns: Record<string, number>;
  /** Técnicas mantenidas: se pagan al final de cada turno. */
  mantenidas: { id: string; nombre: string; porTurno: number; /** Gordura Akimichi apartada en ella (gordura.ts). */ gordura?: number; /** La que le presta el Chō Mōdo, sin gastarla. */ gorduraLibre?: number; /** Turnos que lleva el Chō Mōdo. */ turnosChoModo?: number; /** De esa, la del Chō Bubun Baika: no se pierde si lo superan. */ gorduraDeMas?: number; /** Chakra pagado al lanzarla y al cambiarla de forma (Bubun Sōsa). */ pagado?: number; efectos?: EfectoCalculado[]; aumento?: Record<string, number>; desde?: number; /** Postura Defensiva: el segundo en que se activó; antes no protege (Ivan, 1-1-2027). */ segundo?: number; nivel?: number; /** Variante con la que la mantiene (materiales.ts). */ forma?: string; /** Nikudan Sensha: la Resistencia que le queda para cuando vuelva al Baika (nikudan.ts). */ resistencia?: number; /** Tsūga y Nikudan Sensha: cómo se lanzó, para las embestidas de los turnos siguientes (tsuga.ts). */ lanzada?: Pick<TecnicaLanzada, "efectos" | "nivel" | "mejoraDaño">; /** Gatsūga: los Ninken que pagan su parte de cada turno (ninken.ts). */ medias?: string[]; /** Es un genjutsu (Sousai No Ne lo anula). */ genjutsu?: true; /** Lanzada como ilusión (ilusiones.ts). */ como?: string; /** Turnos que aún no paga (Yūdokuna Tatchi, «Duradero»). */ gratis?: number; /** Sabaku No Yoroi: lo que cuesta cada forma (satetsu.ts). */ porForma?: number; /** Kagemane: ya ha atrapado a alguien, y el turno en que se soltó el último con Kageshibari (sombras.ts). */ atrapo?: true; suelta?: number; /** Suiki Sōsei: las armas que ya ha moldeado (armas-creadas.ts). */ moldeadas?: { nombre: string; tamano: number }[] }[];
  /** Técnica que lo deja quieto lo que queda de turno (posiciones.ts, `QUIETO_AL_USARLA`); se borra al cerrar el turno. */
  quieto?: string;
  /** Mordeduras de murciélagos con el virus estimulado (virus.ts). */
  mordeduras?: { pequeñas: number; grandes: number };
  /** Daño del sello de Tenrou que falta por contar (clanes-npc.ts). */
  selloTenrou?: number;
  /** Ōkami No Mamori (INLO303E): ya ha absorbido un golpe este turno; se borra al cerrar el turno. */
  guardiaUsada?: boolean;
  efectos: EfectoActivo[];
  ultima: TecnicaLanzada | null;
  /** Técnica que acaba de lanzar como choque (reacción, 13.7): la que intercepta en resolver_ataque. Se borra al cerrar el turno. */
  reaccion?: TecnicaLanzada | null;
  /** Ha lanzado Choque (choque.ts): el Daño de sus mejoras, para el siguiente ninjutsu de este turno. */
  choque?: { daño: number };
  /** Está en un choque que sigue; `refuerza`: va perdiendo y puede volver a lanzar ese jutsu para reforzarlo. */
  forcejea?: { refuerza?: string };
  /** Escapó del combate (13.10): ya no está en la escena. */
  escapado?: boolean;
  /** Turnos enteros que lleva retenido (normas 13.8: +10 por turno al liberarse); los de una ilusión van en su marca (ilusiones.ts). */
  atrapado: number;
  /** Ha visto venir un ataque de verdad (Instinto De Supervivencia) y lo que suma el Hoshi Kai a su próxima tirada (ilusiones.ts). */
  alerta?: boolean;
  kai?: number;
  /** Nara cuya sombra lo tiene atrapado (sombras.ts): el mapa la enseña mientras mantenga el Kagemane. */
  enSombraDe?: string;
  /** Hasta dónde llega esa sombra: el Rango con el que lo atrapó, con sus mejoras, y el Kōrin de entonces. */
  rangoDeSombra?: { rango: number; korin: number };
  /** Está copiando ese ataque del Nara (imitar.ts), solo mientras se declara. */
  imitando?: number;
  /** El segundo en el que se defiende con esa técnica, solo mientras se declara: si lo dejó pasar esperando, usa esa acción. */
  reaccionaEn?: number;
  /** Ya ha regenerado Chakra por Tenketsu este turno (normas 14: una vez por turno). */
  regenerado?: boolean;
  /** Ha comido con la Gordura al máximo: este turno regenera el doble de Chakra (shokuji.ts). */
  comioLleno?: true;
  /** De su `escudo`, lo que puso la última comida (shokuji.ts): al volver a comer se renueva, no se suma. */
  escudoComida?: number;
  /** Virtudes y defectos que cambian números en combate (normas 7). */
  rasgos?: string[];
  /** Especialidades con efecto en el motor (especialidades.ts). */
  especialidades?: string[];
  /** Su primer elemento (normas 10.2 y 12), para Ippan No Chikara (DEFE302E). */
  primerElemento?: string;
  /** Tiene el elemento Katon: enciende su ceniza con un chasquido (ceniza.ts). */
  conKaton?: true;
  /** Tiene el elemento Fuuton: su ceniza lleva también Ráfaga (Fūjin No Jutsu, ceniza.ts). */
  conFuuton?: true;
  /** Especialidades de un uso por combate ya gastadas (Kaiten). */
  gastadas?: string[];
  /** Normas 14: Gigante o Diminuto, mientras dure la técnica que lo da. */
  tamano?: TamanoCombate | null;
  /** Técnica que lo hace Gigante, los puntos que le quedan y su altura de antes (gigante.ts). */
  gigante?: { por: string; puntos?: number; antes?: number | null };
  /** Escudo del Gigante [FUE+CCK]: para el daño antes que la Vida y se rellena cada turno. */
  escudo?: number;
  /** Kirisaku No Inuzuka: el turno en que cambió de postura (ninken.ts). */
  cambioDePostura?: number;
  /** Normas 13.5: con quién tiene entablado el Taijutsu. */
  entablado?: string | null;
  /** Ganó con Agarre: ventaja en la siguiente maniobra (+[MFUEx1]). */
  ventajaEntablado?: boolean;
  /** Lo tiene agarrado ese rival: no puede romper el entablado. */
  agarradoPor?: string | null;
  /** Hasta qué turno: el siguiente al Agarre. */
  agarradoHasta?: number;
  /** Maniobras de Taijutsu (maniobras.ts): golpes encadenados tras un Golpe Rápido, a quién acaba de dar uno en el entablado,
   * sellos reunidos con Sekkō Inyō y si el Agarre lesiona al cerrar el turno. */
  cadena?: number;
  trasRapido?: string;
  sellos?: number;
  sellosHasta?: number;
  torsion?: string;
  /** Su acción siguiente es sigilosa (Kensei No Mōi, Kawarimi), hasta ese turno. */
  siguienteSigilosa?: { como: string; hasta: number; /** Solo un Taijutsu contra este (Kōgeki No Kōtai). */ contra?: string };
  /** Defensas (defensas.ts): esquiva con Kawarimi, daño que desvía Uchi Mawashi y potencial de Esquiva perdido con Mugen Hanshoku. */
  kawarimi?: { nivel: number };
  desvia?: number;
  potencialPerdido?: number;
  /** Se ha liberado con esta técnica: el turno siguiente, agotado (liberarse.ts). */
  agotara?: string;
  /** Normas 10.1: Senjutsu, solo si lo tiene. */
  senjutsu?: EstadoSenjutsu;
  /** Normas 13.9: grupo de NPC olvidables iguales (miembros al empezar). */
  miembros?: number;
  /** Turnos que lleva sin respirar (13.1); undefined si respira. */
  sinAire?: number | null;
  /** Intenta huir este turno (13.10). */
  huyendo?: boolean;
  /** Acciones (13.1) y Hide (13.6) que lleva este turno. */
  acciones?: number;
  /** Acciones de más este turno: 1 por un crítico en la iniciativa, solo su primer turno (Ivan, 22-12-2026). */
  /** Deja el Tsūga al acabar ese segundo del turno (tsuga.ts; Ivan, 29-12-2026). */
  dejaDeGirar?: number;
  accionExtra?: number;
  /** Último turno en que vale: el rival que no empieza declara lo suyo en el turno 2 (turnos.ts). */
  /** En qué segundo va lo que está declarando, si no lo dicen sus acciones: un grupo, o quien tiene menos de 3. */
  enElSegundo?: number;
  /** Segundos de este turno cuya acción dejó pasar al esperar: aún puede gastarla en bloquear o en una técnica con la que se defienda (13.1). */
  saltados?: number[];
  /** El segundo en el que regenera Chakra: en él no esquiva ni bloquea (14). */
  regeneraEn?: number;
  accionExtraHasta?: number;
  hides?: number;
  /**
   * Lo que este rival ha hecho con un Hide y el PJ no ha visto (13.6; Ivan, 22-12-2026): lo único
   * que ni se narra ni sale en la app. Hasta que se cierra el turno.
   */
  inadvertido?: { posicion?: true; tecnicas?: string[] };
  /** Invocación (tecnicas-invocaciones.md): quién la invocó y cómo es. Actúa con las acciones del invocador y gasta su Chakra. */
  invocador?: string;
  invocacion?: DatosInvocacion;
  /** Técnicas de una vez por combate que ya le afectaron (confusion.ts). */
  yaConfundido?: string[];
  /** Kaigan de los Tenrō (kaigan.ts): inmune a las técnicas de miedo y emociones. */
  kaigan?: boolean;
  /** Resistencias que da su ficha (pasivas): restan al efecto al recibirlo (Ivan, 14-12-2026). */
  resistencias?: { /** Pasiva Rakan (clanes-npc.ts). */ taijutsu?: number; veneno?: number; sangrado?: number; katon?: number; bukijutsu?: number; cortes?: number };
  /**
   * Barreras contra armas (Ivan, 17-12-2026): «Resistencia a Armas» (Butsuri Yohishi) para lo
   * empuñado y lo arrojado; «a Proyectiles» (Henkyaku, Kinuzu), solo lo arrojado. Hasta el final del turno. Mientras
   * aguanta no pasa ningún efecto del arma, aunque sí el daño que sobre. «nivel»: Kinuzu solo para
   * técnicas de proyectiles de su nivel o menos.
   */
  escudoArmas?: { valor: number; soloArrojadizas: boolean; tecnica: string; nivel?: number }[];
  /** Resistencia contra ninjutsu elemental: para ese daño antes que la Vida. */
  escudoElemental?: number;
  /** Medidores de clan (decisión de Ivan, 16-12-2026): Gordura (Akimichi), Hidratación (Hōzuki), Furor (Shijin). Las fuentes de agua de Mimesis, en manos.ts. */
  recursos?: Partial<Record<NombreRecurso, { valor: number; max: number; /** Enjambres de los Aburame: cuántos manda a la vez, y los que tiene pegados a alguien (kikaichu.ts). */ aLaVez?: number; fuera?: number }>>;
  /** Kikaichū No Tate apagado a voluntad (kikaichu.ts). */
  tateApagado?: true;
  /** Fukumimizu No Tsubo: lo que queda en la vasija, la raza que lleva en el cuerpo (sin ella, la normal) y si los está cambiando este turno (vasija.ts). */
  vasija?: Vasija;
  razaKikaichu?: Raza;
  cambiaEnjambres?: true;
  /** Lleva los Rinkaichū en vez de los insectos normales, todo el combate (rinkaichu.ts). */
  rinkaichu?: true;
  /** El jutsu que mantiene con Mimesis: al terminar pierde sus fuentes de agua (manos.ts). */
  mimesis?: string;
  /** Daño de Taijutsu que su cuerpo de goma va a devolver tras el golpe (goma.ts). */
  reflejado?: number;
  /** Pasivas de su jutsu base que dependen de la escena (Hoshigaki, Shoku, Yukigakure), con sus números. */
  deEscena?: { id: string; efectos: EfectoCalculado[] }[];
  /** Lo que la escena le quita de visión (noche, niebla o humo), sin contar su dōjutsu. */
  visionEscena?: Visibilidad[];
  /** Un golpe sigiloso que no ha visto venir: no puede defenderse de él (Ivan, 25-12-2026). `valor`: la diferencia de las tiradas. */
  sorpresa?: { de: string; valor: number; /** Cuál de sus ataques es (Pendiente.id); sin él, el siguiente. */ ataque?: number };
  /** Dio un Golpe Fuerte: su siguiente ataque contra ese rival es sigiloso (golpes.ts). */
  trasGolpeFuerte?: { /** Sin él, contra cualquiera. */ contra?: string; hasta: number };
  /** Concentrado (concentrado.ts): segundos por cobrar; `espera`: el PJ, hasta recibir los ataques del turno siguiente. */
  concentrado?: { segundos: number; espera?: true };
  /** De quién se ha ocultado y dónde lo vio cada uno por última vez (oculto.ts). */
  ocultoDe?: Record<string, Oculto>;
  /** Ha atacado estando oculto: lo ven al resolverse o al cerrar el turno (oculto.ts). */
  seRevela?: true;
  /** Está dentro de un humo o una niebla densa con sitio, y ya ha tirado Sigilo al entrar; «otra»: se ha movido dentro en otro turno y tira de nuevo (en-el-humo.ts). */
  enHumo?: true | "otra";
  /** Acaba de entrar andando, por este punto: tira Sigilo en el segundo siguiente (en-el-humo.ts). */
  entraEnHumo?: { x: number; y: number; z?: number };
  /** Los clones de cada uno que ya ha descubierto (despiste.ts). */
  despiste?: Record<string, Delatados>;
  /** Clones ilusorios del Bunshin No Jutsu: solo cuántos quedan. Los sólidos son participantes (clones.ts). */
  clones?: { tecnica: string; cantidad: number; confusion?: number; /** Zanzo Bunshin y Gōsuto Daibu, que tienen su propia regla. */ id?: string };
  /** Bunretsu: lo que tenía antes de dividirse (copias.ts). */
  partido?: { vidaMax: number; chakraMax: number; menos: Cuerpo };
  /** Técnicas que ha lanzado en este combate: las que conserva una copia de Mizukagami a nivel 5. */
  mostrados?: string[];
  /** Le han enseñado el pacto de los monos, sin ser su titular (sanpo.ts). */
  conoceMonos?: true;
  /** Dragones menores de Suiryū No Haha (dragones.ts). */
  dragones?: Dragon[];
  /** Unidades de arena metálica de los Jiki (satetsu.ts): las que ha ganado con Sabakuha y en qué usa cada una. */
  satetsu?: { extra: number; usos: { clave: string; n: number; turno: number }[]; /** Turno en que ha comprimido la arena. */ comprimio?: number };
  /** Sabaku No Yoroi: la armadura de arena, lo que le queda y lo que tenía entera. */
  coraza?: { valor: number; entera: number };
  /** Las armaduras que lleva puestas y lo que les queda (armaduras.ts). */
  armaduras?: Armadura[];
  /** Kinobori No Waza a nivel 3 o más: la lava solo le deja la Quemadura (lava.ts). */
  pisaLava?: true;
  /** Último turno en que se quemó en la lava: una vez por turno. */
  quemadoEnLava?: number;
  /** Choetsu (arena.ts): este turno es arena para las armas y los golpes blancos. */
  enTransito?: true;
  /** Sabaku Fuyū: Resistencia que le queda a su plataforma. */
  plataforma?: number;
  /** Yogyuu: los murciélagos que le quedan y sus turnos (murcielagos.ts). */
  bandada?: { tecnica: TecnicaLanzada; hay: number; turnos: number };
  /** Turno en que ha lanzado un Suiton o un Fuuton (limpian la baba corrosiva, babas.ts). */
  limpia?: number;
  /** Puntos de visión del Byakugan gastados en búsquedas adicionales este turno. */
  busquedasExtra?: { turno: number; usadas: number };
  /** Lo que su jutsu base le deja ver sin dōjutsu (Iburi, Kemukan: el humo). */
  veEn?: Visibilidad[];
  /** Ryotenbin (RYOT101B): en el aire tienen ventaja de Velocidad (posiciones.ts). */
  flota?: boolean;
  /** Cae pegado a una pared: de dónde, los metros que lleva, a dónde llega y el turno que se pasa cayendo (huecos.ts). */
  cayendo?: { de?: string; metros: number; suelo: { x: number; y: number; z?: number }; pared?: true; /** Está en su turno entero cayendo: 1 acción y 0 de movimiento. */ entero?: true; /** Ya ha pasado ese turno y cae junto a una pared: puede agarrarse. */ puede?: true };
  /** Cayendo (Ivan, 24-12-2026): hasta que pase su turno entero en el aire, sin movimiento y con estas acciones como mucho (huecos.ts). */
  enCaida?: { acciones: number };
  /** Aturdido este turno: 1 acción y 1 de movimiento (aturdido.ts; Ivan, 24-12-2026). */
  aturdido?: true;
  /** Shijin (SHIJ101B): su oído le ayuda a descubrir un ataque oculto (aturdido.ts). */
  gakki?: true;
  /** Sanzengarasu No Jutsu: hasta qué turno, a cuántos metros y lo que resta (aturdido.ts). */
  cuervos?: { hasta: number; radio: number; valor: number };
  /** Lo que lo protege de una caída hasta que se cierre el turno (Shichishou, Caída suave…; huecos.ts). */
  aterriza?: {
    por: string;
    metros: number;
    mitad?: true;
    todo?: true;
    /** Lo carga otro (Arrastre): también vale inconsciente. */
    llevado?: true;
    /** Pisada silenciosa: Sigilo de más al llegar al suelo. */
    sigilo?: number;
    /** Shichishou: puede cambiar una vez dónde cae; con Giro en el aire, esa Esquiva de más. */
    recoloca?: { esquiva: number };
  };
  /** Dónde está en el plano del escenario, en metros (posiciones.ts). */
  pos?: Punto;
  /** Altura del cuerpo en metros para su sombra (1,7 si no se dice). */
  altura?: number;
  /** Hacia dónde mira (para los golpes por la espalda). */
  mira?: Punto;
  /** Se ha sumergido en el agua del escenario. */
  sumergido?: boolean;
  /** Suiatsu No Ori (agua.ts): metros de radio de la esfera de agua que va con él. */
  esfera?: number;
  /** Suigen Kyōka: Suiton mantenidos que dejarán agua al terminar (fuentes.ts). */
  charcos?: string[];
  /** Segundos que se ha movido este turno (como mucho 3). */
  segundosMovidos?: number;
  /** Segundos en los que este turno no puede moverse ni esquivar, por una inmovilización breve (aldea.ts). */
  segundosPerdidos?: number;
  /** Esos segundos son de hielo (alterados.ts). */
  segundosDeHielo?: boolean;
  /** Lo ha despertado un daño: falta contarlo (alterados.ts). */
  desperto?: boolean;
  /** Suikōsen (terreno.ts): desde qué turno lo echa y si hace un lago (Suijin No Mizuumi). */
  chorro?: { desde: number; lago?: true };
  /** Koukiaru Taiyou: la llamarada que repite cada turno y cuántas le quedan (aldea.ts). */
  llamaradas?: { tecnica: TecnicaLanzada; quedan: number };
  /** Doku Outsu: el disparo que está cargando para el turno siguiente (sapos-serpientes.ts). */
  carga?: TecnicaLanzada;
  /** Sen'Eijashu, Hachi Hebi y Yamata: las serpientes que muerden cada turno mientras se mantengan (sapos-serpientes.ts). */
  serpientes?: TecnicaLanzada;
  /** Acciones de movimiento gastadas este turno en esquivar, bloquear o chocar (plan.ts; Ivan, 22-12-2026). */
  defendidos?: number;
  /** De esas, las de bloquear: una inmovilización breve no las limita (Ivan, 22-12-2026). */
  bloqueados?: number;
  /** Metros que ha recorrido este turno (Tai Atari, JINS002R: sprint previo de 15 m). */
  metrosMovidos?: number;
  /** Kōri Shunpō lanzado este turno: la Velocidad que suma al salir desde el hielo (yuki.ts). */
  shunpo?: number;
  /** Shunshin No Kōri: ha saltado de hielo a hielo fuera de la vista; su siguiente «moverse oculto» no gasta acción. */
  saltoDeHielo?: true;
  /** Lo que ha atacado este turno con cada arma que empuña: cada una, una vez (armas-turno.ts). */
  armasUsadas?: Record<string, number>;
  /** Si ya ha hecho un Ataque Empuñado este turno, y si fue con varias armas a la vez. */
  empunado?: "una" | "varias";
  /** Un NPC: unidades que le quedan de lo que ha sacado y cuántos paquetes lleva de cada cosa (armas-turno.ts). */
  municion?: Record<string, { quedan: number; paquetes: number; puntos: number; categoria: string }>;
  /** Armas creadas que no se mantienen: hasta qué turno valen; null, todo el combate (armas-creadas.ts). */
  armasCreadas?: Record<string, number | null>;
  /** Último turno en que Kiri Buki ha puesto su Bloqueo en un ataque con armas. */
  kiriBuki?: number;
  /** Con qué armas ha hecho el Ataque Arrojadizo de este turno (Kage Shuriken). */
  haLanzado?: LanzamientoPrevio;
  /** Armas con una herramienta ya atada, listas para lanzar: «Kunai con Hilo metálico» (herramientas.ts). */
  atadas?: string[];
  /** Armas suyas rotas hasta que acabe el combate, una por unidad, y qué han perdido: «Todo», «Sangrado» (armas-turno.ts). */
  rotas?: { nombre: string; que: string[] }[];
  /** Lo que lleva y le ayuda al bloquear: el Kareriroru Tate y la Bandana Ninja (escudos.ts). */
  protege?: string[];
  bandanaUsada?: true;
  /** Está quieto bajo la Manta de Camuflaje (manta.ts). */
  manta?: true;
  /** Ya ha gastado el golpe de su Kit de Trampas: el kit no le suma Sigilo (manta.ts). */
  kitSinSigilo?: true;
  /** El jugador ha elegido gastar la bandana en el golpe que se resuelve ahora. */
  conBandana?: true;
  /** Ha saltado una trampa suya: lo que lleva lo lanza sin gastar acción (trampas.ts). */
  trampaDisparada?: number;
  /** Kogeki Mushi: los insectos que siguen atacando cada turno, y a quién (insectos-trampa.ts). */
  picadores?: { tecnica: TecnicaLanzada; sobre: string[] };
  /** El Insecto Explorador que ha mandado y aún no ha vuelto (explorador.ts). */
  explorador?: Explorador;
  /** Kōsatsu No Hime: lo lleva dentro del cuerpo. */
  exploradorDentro?: true;
  /** El Insecto Reina que tiene fuera, y si ya se le ha muerto en esta misión (reina.ts). */
  reina?: Reina;
  sinReina?: true;
  /** Kōrin lanzado: su Rango se suma al Kagemane de ese turno si empieza en una sombra. */
  korin?: { rango: number; turno: number };
  /** Voluntad de Fuego: lo que suma a su Daño y resta a cada golpe que recibe (medidores.ts). */
  voluntad?: number;
  /** Último que le atacó (para el Keishō tras la muerte del Sarutobi). */
  golpeadoPor?: string;
  /** Rango shinobi (genin, chunin, jonin, tokubetsu, anbu, kage): límite del Keishō. */
  rango?: string;
  /** Suika No Jutsu (Hōzuki): amortigua el siguiente golpe físico de este turno con Hidratación. */
  amortigua?: { valor: number; cada: number };
  /** Píldoras Akimichi tomadas en este combate (verde, amarilla, roja; Sanshoku No Ganyaku). */
  pildoras?: number;
  /** Ha lanzado un Senritsu este turno (si no, pierde el Furor). */
  senritsu?: boolean;
  /** Ryōshi No Rakuin (YOIC202E): marca que deja la siguiente técnica que impacte. */
  marca?: { valor: number; tecnica: string };
  /** Familia de su pacto de invocación, si tiene (para la herramienta de invocar). */
  pacto?: string;
  /** Ha dado su vida (Tenrou Tensei, clanes-npc.ts): ninguna cura lo levanta. */
  muerto?: true;
  /** Ya le ha tocado un jutsu Kujaku (Shihai No Enshuu, cuerpo-ajeno.ts). */
  kujaku?: true;
  /** Kai Denpa: lo que ha perdido y aún no han sentido sus víctimas (cuerpo-ajeno.ts). */
  dolor?: number;
  /** Būdo Ūsureddo: lo que ha perdido y aún no ha pasado al otro (nexo.ts). */
  dolorDeNexo?: number;
  /** Youkai (seres.ts): el Chakra que tiene sellado para cuando caiga. */
  sello?: { valor: number; tecnica: string };
  /** El ente del sello: el Chakra es su Vida y solo tiene técnicas de este árbol. */
  chakraEsVida?: true;
  soloArbol?: string;
}

export type ModoSennin = "inicial" | "imperfecto" | "perfecto";
export interface EstadoSenjutsu {
  /** Puntos de chakra natural (máximo 10; con más, estatua). */
  puntos: number;
  modo: ModoSennin | null;
  /** Reserva extra de chakra del modo (100, 200 o 300). */
  reserva: number;
  /** Ya ha convertido Chakra en chakra natural este turno. */
  convertido?: boolean;
  /** Conversiones hechas este turno (Chakura Kōkan permite 2). */
  conversiones?: number;
  /** Ha superado 10 puntos: estatua de su pacto. */
  estatua?: boolean;
}

export type TamanoCombate = "gigante" | "diminuto";

/** Un segundo de movimiento declarado: lo hace el motor cuando llega ese segundo. */
export interface MovimientoDeclarado {
  quien: string;
  segundo: number;
  hacia?: string;
  alejarse_de?: string;
  punto?: Punto;
  metros?: number;
  sumergirse?: boolean;
}

export interface Combate {
  turno: number;
  participantes: Participante[];
  /** Lo que ha sacado cada uno en la iniciativa: declaran de menos a más (segundos.ts; Ivan, 25-12-2026). */
  iniciativas?: Record<string, number>;
  /** Una emboscada: quienes declaran antes que nadie en el primer turno. */
  abren?: string[];
  /** Segundo del turno que se está resolviendo; sin él, todavía se está declarando. */
  segundo?: number;
  /** Lo que se va a mover cada uno, segundo a segundo. */
  movimientos?: MovimientoDeclarado[];
  /** Lo que ha pasado al avanzar los segundos y aún no se ha contado. */
  hecho?: string[];
  /** El jugador ya ha dicho qué herramientas llevaba preparadas antes del combate (herramientas.ts). */
  preparadoPJ?: true;
  /** Bonos de Daño del campo (Shakufu, PAKU003R): suman a las técnicas de todos los que luchan. */
  campo?: EfectoActivo[];
  /** Zonas en llamas (Enryūka, KATO202E): Quemadura por turno a quien siga dentro. */
  /** Suelos que atrapan (Gamaguchi Shibari, suelos.ts). */
  suelos?: Suelo[];
  /** Nubes y charcos de baba (Sansei Ame y Jūyōna Kenshutsu, babas.ts). */
  babas?: Baba[];
  /** Gases venenosos, ciénagas y nidos de telaraña (gases.ts). */
  gases?: Gas[];
  zonas?: { de: string; tecnica: string; quemadura: number; turnos: number; /** Aceite ardiendo (aceite-suelo.ts). */ aceite?: true; /** Lava de un jutsu (lava.ts), y el turno en que cayó. */ lava?: true; turno?: number; dentro?: string[]; /** Dónde arde, si hay escenario: manda sobre `dentro` (terreno.ts). */ sitios?: SitioEnLlamas[] }[];
  /** Quién empieza (decisión de Ivan, 13-12-2026). */
  iniciativa?: Iniciativa;
  /**
   * Ataques declarados que esperan a que el defensor reaccione (Ivan, 18-12-2026):
   * los del PJ se resuelven en la misma respuesta del narrador; los de los NPC contra
   * el PJ, en la siguiente, cuando el jugador ya ha dicho cómo reacciona (turnos.ts).
   */
  pendientes?: Pendiente[];
  /** Lo que pasó al cerrar el último turno (lo ve el narrador y el panel de combate). */
  ultimoCierre?: { turno: number; avisos: string[] };
  /** Dónde y cuándo se lucha: lo marca el narrador (Ivan, 18-12-2026). */
  /** El campo está mojado por un Suiton o por la lluvia o la nieve que ya ha parado (hielo.ts). */
  mojado?: true;
  /** Metros de agua que cubren el campo (Diluvio, clima.ts). Desde 1 m, todo el campo es agua. */
  inundado?: number;
  escena?: Escena;
  /** Clima de un Otenki (Kikou, clima.ts; Ivan, 22-12-2026). */
  clima?: ClimaOtenki;
  /** Nieblas y humos que han puesto técnicas u objetos en el campo. */
  nubes?: Nube[];
  /** Quienes se han quedado sin apoyo y los metros que han caído, sin contar aún su daño (huecos.ts). */
  caen?: { nombre: string; metros: number }[];
  /** Dónde se han tocado este turno hielo y lava (lava.ts). */
  vapor?: { x: number; y: number; de: string; /** Contorno de lo que se toca, si es más que un punto. */ zona?: Punto[]; /** De agua y fuego: niebla clara. */ clara?: true }[];
  /** Zonas que van con quien las lanza (Tentai Kage, SHOK203E; Ivan, 20-12-2026). */
  auras?: Aura[];
  /** Hiru To Yoru (cielo.ts): dónde es de noche siendo de día, o al revés. */
  bolas?: Bola[];
  /** El escenario: terreno y sol (posiciones.ts, Ivan 19-12-2026). */
  mapa?: Mapa;
  /** Muros de jutsu ya declarados que aún no están: salen al llegar su segundo (terreno.ts; Ivan, 29-12-2026). */
  porLevantar?: { segundo: number; elemento: ElementoMapa }[];
  /** Lo que el jugador ha movido a su PJ desde el mapa este turno (el narrador lo recibe hecho). */
  movidoPJ?: string[];
  /** A dónde quiere ir el PJ si se libera este turno (lo elige en el mapa estando atrapado; Ivan, 20-12-2026). */
  destinoPJ?: Punto;
  /** Lo que el jugador ha elegido en las ventanas del turno (plan.ts; Ivan, 22-12-2026). */
  planPJ?: PlanPJ;
  /** El turno que se para en cada segundo para que el jugador vea cómo va (parada.ts; Ivan, 29-12-2026). */
  enCurso?: TurnoEnCurso;
  /** Último número de ataque dado. */
  ultimoAtaque?: number;
  /** Trampas puestas en el escenario (trampas.ts). */
  trampas?: Trampa[];
  /** Armas arrojadas que no han dado a nadie, clavadas donde acabaron (trayectoria.ts; Ivan, 22-12-2026). */
  clavadas?: ArmaClavada[];
  /** Las que han vuelto a la mano del PJ sin dar a nadie (Boomerang de Madera): el servidor las devuelve a su inventario. */
  vuelven?: string[];
  /** Último número de arma clavada dado. */
  ultimaClavada?: number;
}

/** Lo que quita visión: la noche, la niebla, el humo y la niebla de Kiri que tapa el Sharingan. */
/** «niebla_heizu»: la niebla de chakra de los Heizu, que no tapa a ningún dōjutsu activo (Aokigan). */
/** «niebla_extrema»: la de Kageki Kishou, que no atraviesa ningún dōjutsu (clima.ts). «tormenta»: de arena (arena.ts). */
/** «niebla_clara»: la natural de Kiri y la del agua con el fuego (vapor.ts); quita la mitad (Ivan, 24-12-2026). */
export type Visibilidad = "noche" | "niebla" | "niebla_clara" | "humo" | "niebla_kiri" | "niebla_heizu" | "niebla_extrema" | "tormenta";
/**
 * Tentai Kage (SHOK203E): zona de [MCCKx1] m alrededor de quien la lanza, que se mueve con él,
 * 3 turnos. Dentro no cuenta la niebla natural; de día («hiru») tampoco las nieblas y humos de
 * técnicas de nivel 2 o menor, y lo Hiru que hace daño suma «hiru»; de noche («yoru») los
 * rivales bajo el cielo brillan y no se pueden ocultar.
 */
export interface Aura {
  de: string;
  tecnica: string;
  origen: string;
  radio: number;
  turnos: number;
  hiru: number;
  yoru: boolean;
}

/** Lo que el agua ha apagado de unas llamas (vapor.ts; Ivan, 24-12-2026): un círculo, un rectángulo o un contorno. */
export interface Hueco {
  x: number;
  y: number;
  radio?: number;
  ancho?: number;
  largo?: number;
  puntos?: { x: number; y: number }[];
}
export interface SitioEnLlamas {
  x: number;
  y: number;
  radio: number;
  huecos?: Hueco[];
}

export interface Nube {
  /** Si no llena el campo (bomba de humo; Ivan, 22-12-2026): dónde está y cuántos metros cubre. */
  centro?: Punto;
  radio?: number;
  /** Con la forma de lo que se ha tocado (vapor.ts; Ivan, 24-12-2026), en vez del círculo, y hasta qué altura. */
  contorno?: Punto[];
  alto?: number;
  tipo: "niebla" | "niebla_clara" | "humo" | "niebla_kiri" | "niebla_heizu";
  tecnica: string;
  origen: string;
  de: string;
  /** Turnos que le quedan; null = mientras se mantenga o hasta el final del combate. */
  turnos: number | null;
  mantenida?: boolean;
  /** En qué segundo de qué turno se ha lanzado: tapa desde el siguiente (en-el-humo.ts). */
  puesta?: { turno: number; segundo: number };
  /** Su bando la atraviesa (Kirigakure No Jutsu de los Terumi: guía a los suyos). */
  libraBando?: boolean;
  /** Nivel de la técnica que la puso (Tentai Kage disipa las de nivel 2 o menor). */
  nivel?: number;
  /** Ceniza de los Sarutobi (ceniza.ts): lo que hace al explotar y lo que suma al Sigilo de quien tapa. */
  carga?: { nivel: number; efectos: EfectoCalculado[]; sigilo: number };
}

export type MomentoEscena = "dia" | "noche" | "amanecer" | "anochecer" | "sin_cielo";
/** El clima que ha puesto un Otenki: cuál, quién, los turnos que le quedan (null, todo el combate) y los que lleva. */
export interface ClimaOtenki {
  /** La Tempestad ya ha rebajado las defensas que había en pie. */
  tempestad?: true;
  nombre: string;
  de: string;
  turnos: number | null;
  lleva: number;
}
export interface Escena {
  momento?: MomentoEscena;
  bajoElAgua?: boolean;
  /** Niebla o humo denso en el campo, o la niebla clara de los lugares de Kiri. */
  niebla?: "niebla" | "niebla_clara" | "humo" | null;
  /** Llueve o nieva: el terreno está húmedo (hielo.ts; Ivan, 22-12-2026). */
  clima?: "lluvia" | "nieve" | "tormenta de arena" | null;
  /** Voluntad de Fuego (SARU101B, Ivan 20-12-2026): quiénes luchan en defensa de Konoha o en una misión de guerra por Konoha. */
  konoha?: string[];
  /** Quiénes, además, protegen algo (el Hi No Ishi se aplica otra vez). */
  protegen?: string[];
  /** Hi No Ishi No Keishō (SARU202E): aliados a los que un Sarutobi extiende su Voluntad de Fuego. */
  keisho?: string[];
}

/** Un ataque lanzado contra alguien que todavía no se ha enfrentado con su reacción. */
export interface Pendiente {
  /** Número del ataque en el combate, para reaccionar a él desde la app (plan.ts). */
  id?: number;
  /** Quién ha gastado ya movimiento en defenderse de él (varios golpes, una sola vez). */
  defendidoPor?: string[];
  /** Con qué ha gastado cada uno: vale también para los que llegan en el mismo segundo (segundos.ts). */
  defensas?: Record<string, "esquiva" | "bloqueo">;
  /** Quién lo ha evadido sin moverse del sitio: lo que le lance a su atacante en ese mismo segundo es sigiloso (Kawamawari). */
  evadidoEnElSitio?: string[];
  /** Quién se ha defendido ya de él con una técnica: no lo esquiva después (Ivan, 22-12-2026). */
  conTecnica?: string[];
  /** Una detonación: el arma clavada o el sello que estalla, por si lo anulan antes (cortar.ts). */
  detona?: ArmaClavada;
  /** Ya ha encendido los sellos que tenía al alcance (cadena.ts). */
  encadenado?: true;
  /** Avisó al arrojarla de que con ella desvía el arma que le lancen en ese segundo (armas-turno.ts; Ivan, 26-12-2026). */
  desvia?: true;
  /** En qué segundo del turno sale y llega (segundos.ts; Ivan, 25-12-2026). */
  segundo?: number;
  /** Dónde estaban quienes se movían en ese segundo: ahí les pilla. */
  estaban?: Record<string, Punto>;
  /** Su segundo ya ha pasado: no puede dar a nadie más. */
  pasado?: true;
  /** Sale aunque quien lo lanzó haya caído: iba en el mismo segundo que el golpe que lo tumbó. */
  sale?: true;
  /** Sōretsu Gatsūga: número del ataque de su dueño; las líneas que lo comparten son un solo Gatsūga (tsuga.ts). */
  aLaVez?: number;
  /** Gatsūga con varias líneas: a quién ha dado ya esta. */
  impactos?: string[];
  /** Copia ese ataque (su número) del Nara que lo tiene en su sombra (imitar.ts). */
  imita?: number;
  /** A quiénes ya no les da: han copiado una esquiva en el sitio (imitar.ts). */
  libra?: string[];
  /** Lo declara el motor, sin acción (serpientes, llamaradas…): ya estaba en marcha. */
  sola?: true;
  atacante: string;
  tecnica: TecnicaLanzada;
  /** Respuesta del narrador en la que se declaró. */
  respuesta?: string;
  /** Lanzado con un Hide que ha pasado inadvertido: la app no lo enseña hasta que se resuelve. */
  oculto?: true;
  /** Contra quién lo lanza, si no va a un punto: el golpe cuerpo a cuerpo con varios cerca (parada.ts). */
  contra?: string;
  /** Contra quién se ha resuelto ya (una técnica de área, contra varios). */
  resueltoContra: string[];
  /** Puede no usarse: no hace falta resolverlo para cerrar el turno (lo que el jugador puede no mandar). */
  opcional?: true;
  /** Una explosión: a quiénes pilla (herramientas.ts). Hay que resolverla contra cada uno. En una ola (ola.ts), vacío: pilla a quien esté donde pasa. */
  alcanza?: string[];
  /** Raiton que ya ha dado (electricidad.ts): por dónde ha tocado el agua; vacío si no la tocó. */
  tocaAgua?: Punto[];
  /** Se gastó al chocar con el ataque de ese rival: ya no llega a nadie. */
  chocado?: string;
  /** Lo mismo con un Suiton y las llamas (vapor.ts); un Katon guarda en `tocaAgua` el agua. */
  tocaFuego?: Punto[];
  /** Un Katon: por dónde ha tocado el suelo de hielo; y si un Hyōton o un Katon ya lo ha congelado o derretido (suelo-hielo.ts). */
  tocaHielo?: Punto[];
  tocoHielo?: true;
  /** Choca con otro ninjutsu y quien va perdiendo puede reforzar (choque.ts). `respuesta`: la última en la que cambió. */
  forcejeo?: { con: string; suya: TecnicaLanzada; pierde: string; diferencia: number; respuesta?: string; sinRefuerzo?: string[] };
  /** El forcejeo ya ha acabado: se resuelve sin abrir otro. */
  forcejeado?: true;
  /** Quienes han cruzado su línea o su zona al moverse (trayectoria.ts): también va contra ellos. */
  cruzan?: string[];
}

/** Lo maneja el jugador: el PJ y sus invocaciones (el resto lo decide el narrador). */
export function controlaJugador(c: Combate, p: Participante): boolean {
  return p.esPJ || (!!p.invocador && quienPaga(c, p).esPJ);
}

/**
 * Ataque pendiente de un atacante: el que se pide por ID, o el primero sin resolver,
 * o el último (una técnica de área que sigue contra otro objetivo). Lo que cubre un sitio vacío, después.
 */
export function pendienteDe(c: Combate, atq: Participante, id?: string): Pendiente | undefined {
  const mias = (c.pendientes ?? []).filter((p) => p.atacante === atq.nombre && (!id || p.tecnica.id === id.trim().toUpperCase()));
  // Lo opcional (los clones), solo si se pide por su ID o no hay otra cosa.
  const sin = mias.filter((p) => !p.resueltoContra.length && (!p.opcional || !!id));
  // Un choque que sigue, después: se acaba con su ID o cuando no queda otra cosa.
  return sin.find((p) => !cubre(c, p) && !p.forcejeo) ?? sin[0] ?? mias.filter((p) => !p.opcional || p.resueltoContra.length).at(-1) ?? mias.at(-1);
}

/**
 * Resuelve algo contra el ataque pendiente del atacante (resolver_ataque, resistir_control):
 * mientras dura, su «última técnica» es la pendiente. Un NPC no puede resolver el ataque que
 * acaba de declarar: el jugador todavía no ha dicho cómo reacciona ni qué hace. Si declara después que el jugador, sí (segundos.ts).
 */
export function conPendiente<T extends object>(
  c: Combate,
  atq: Participante,
  obj: Participante,
  opciones: { tecnica?: string; respuesta?: string; liberandose?: boolean },
  resolver: () => T | { motivo: string },
): T | { motivo: string } {
  let p = pendienteDe(c, atq, opciones.tecnica);
  if (opciones.tecnica && !p && atq.ultima?.id !== opciones.tecnica.trim().toUpperCase()) {
    return { motivo: `${atq.nombre} no tiene ningún ataque pendiente con ${opciones.tecnica}.` };
  }
  const gastado = motivoChocado(p);
  if (gastado) return { motivo: gastado };
  // Ivan, 25-12-2026: tampoco contra otro NPC. Quien se libera de alguien no enfrenta lo que ese acaba de lanzar.
  if (p && esperaAlJugador(c, p, opciones.respuesta) && (controlaJugador(c, obj) || !opciones.liberandose)) {
    return {
      motivo: controlaJugador(c, obj)
        ? `${p.tecnica.nombre} de ${atq.nombre} se acaba de declarar: ${obj.nombre} todavía no ha reaccionado. Cuéntale al jugador lo que le viene encima y termina tu respuesta; lo resuelves en la siguiente con la reacción que declare.`
        : `${p.tecnica.nombre} de ${atq.nombre} se acaba de declarar y va de camino: se resuelve en tu próxima respuesta, cuando el jugador haya dicho lo que hace (puede sumarse, esperar o adelantarse). Cuenta que lo lanza, no cómo acaba.`,
    };
  }
  // Liberarse no gasta ni espera a lo que tenga lanzado quien lo retiene.
  if (opciones.liberandose) p = undefined;
  // Las cosas pasan en el orden en que se narran (Ivan, 19-12-2026): quien reacciona lo hace
  // a cada ataque en ese orden, así que no se resuelve uno mientras quede otro anterior.
  if (p && !p.resueltoContra.length) {
    const lista = c.pendientes ?? [];
    const antes = lista.slice(0, lista.indexOf(p)).find((q) => {
      if (q.resueltoContra.length || q.opcional || q.forcejeo || cubre(c, q)) return false;
      const a = buscarParticipante(c, q.atacante);
      if (!a || a.escapado || (estaInconsciente(a) && !q.sale)) return false;
      return !esperaAlJugador(c, q, opciones.respuesta);
    });
    if (antes) {
      return {
        motivo: `${porSegundos(c) ? `El turno se resuelve segundo a segundo: antes va ${antes.tecnica.nombre} (${antes.tecnica.id}) de ${antes.atacante}, en el segundo ${antes.segundo ?? 1}` : `Las cosas pasan en el orden en que se narran: antes va ${antes.tecnica.nombre} (${antes.tecnica.id}) de ${antes.atacante}`}. Resuélvelo primero contra su objetivo (atacante ${antes.atacante}, tecnica «${antes.tecnica.id}»): cada defensor reacciona a los ataques en ese mismo orden.`,
      };
    }
  }
  const previa = atq.ultima;
  if (p) atq.ultima = p.tecnica;
  try {
    const r = resolver();
    // Atacar delata a quien estaba oculto (oculto.ts).
    if (p && atq.seRevela && !("motivo" in r)) descubrir(atq);
    if (p && !("motivo" in r) && !p.resueltoContra.includes(obj.nombre)) p.resueltoContra.push(obj.nombre);
    return r;
  } finally {
    if (p) atq.ultima = previa;
  }
}

/** Se gastó en un choque: ya no llega a nadie. */
export const motivoChocado = (p: Pendiente | undefined): string | null =>
  p?.chocado ? `${p.tecnica.nombre} de ${p.atacante} ya ha chocado con el ataque de ${p.chocado}: no llega a nadie más. Lo que quedaba está en el resultado del choque.` : null;

/** Lo acaba de declarar un NPC y el jugador aún tiene que hablar; lo de quien declara después que él se resuelve ya. */
export function esperaAlJugador(c: Combate, x: Pendiente, respuesta: string | undefined): boolean {
  const a = buscarParticipante(c, x.atacante);
  const pj = c.participantes.find((p) => p.esPJ);
  // Lo que copia de un Nara va a la vez que lo de este (imitar.ts).
  if (x.imita !== undefined || !respuesta || x.respuesta !== respuesta || !a || controlaJugador(c, a)) return false;
  return !!x.sola || !pj || !declaraDespues(c, a, pj);
}

export interface TiradaDeIniciativa {
  nombre: string;
  tirada: number;
  velocidad: number;
  total: number;
}
export interface Iniciativa {
  /** En el orden en que declaran: de menos a más. */
  tiradas: TiradaDeIniciativa[];
  /** Quienes han sacado un crítico: una acción más en el primer turno. */
  criticos: string[];
  /** Quien declara primero. */
  empieza: string;
  empiezaPJ: boolean;
}

/**
 * Iniciativa (Ivan, 25-12-2026; antes, 13-12-2026): 1d20 + Velocidad cada uno. Quien menos saca
 * declara primero y quien más, el último, que ve lo que han declarado los demás. En empate declara
 * después quien tenga más Velocidad y, si también empatan, el PJ. Un crítico da una acción más en el
 * primer turno (Ivan, 22-12-2026). Las invocaciones, los clones y el Ninken van con su dueño.
 */
export function tirarIniciativa(c: Combate, rng?: Aleatorio): Iniciativa {
  const criticos: string[] = [];
  const tiradas = c.participantes
    .filter((p) => !p.invocador)
    .map((p): TiradaDeIniciativa => {
      const tirada = tirarDado(20, rng);
      const velocidad = p.cuerpoActual.velocidad;
      if (esCritico(tirada)) {
        p.accionExtra = 1;
        p.accionExtraHasta = c.turno;
        criticos.push(p.nombre);
      }
      return { nombre: p.nombre, tirada, velocidad, total: tirada + velocidad };
    });
  c.iniciativas = Object.fromEntries(tiradas.map((t) => [t.nombre, t.total]));
  const orden = ordenAlDeclarar(c);
  const ini: Iniciativa = {
    tiradas: orden.flatMap((p) => tiradas.filter((t) => t.nombre === p.nombre)),
    criticos,
    empieza: orden[0]!.nombre,
    empiezaPJ: orden[0]!.esPJ,
  };
  c.iniciativa = ini;
  return ini;
}
