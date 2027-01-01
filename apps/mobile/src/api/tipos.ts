/**
 * Contrato entre la app y el backend. La app solo recibe lo que el PJ puede
 * saber: nunca fichas de NPC (instrucciones del proyecto, DATOS; normas 16).
 */

/** Aldeas jugables (enum Aldea del esquema Prisma). */
export type Aldea = 'KONOHA' | 'KIRI' | 'SUNA' | 'IWA' | 'KUMO';

export type ModoChat = 'CREACION' | 'SESION' | 'APRENDIZAJE' | 'TIENDA' | 'FICHA' | 'NORMAS';

export interface MensajeChat {
  id: string;
  autor: 'JUGADOR' | 'CLAUDE' | 'SISTEMA';
  contenido: string;
  creadoEn: string;
}

/** Lo que necesita el menú y la pantalla de sesión. */
/** Rango shinobi (normas 8.3), como lo guarda el servidor. */
export type Rango = 'ACADEMIA' | 'GENIN' | 'CHUNIN' | 'TOKUBETSU_JONIN' | 'JONIN' | 'ANBU' | 'SANNIN' | 'KAGE';

export interface EstadoPartida {
  /** La app es gratis: cada jugador usa su propia clave de Anthropic. */
  tieneClave: boolean;
  tieneFicha: boolean;
  misionActiva: boolean;
  /** Normas 8.4: los 30 días de un examen abren la Tienda. */
  enPausaExamen: boolean;
  /** Normas 11 y app.md 5: lo calcula el motor con el contador. */
  puedeAprender: boolean;
  misionesParaAprender: number;
  /** La misión en curso es de aprendizaje: se sigue en su pantalla (app.md 5). */
  aprendizajeEnCurso?: boolean;
  /** Normas 15.6 y app.md 9. */
  tiendaAbierta: boolean;
  barras: {
    vida: number;
    vidaMax: number;
    chakra: number;
    chakraMax: number;
    bingo: number;
  } | null;
  avatarUrl: string | null;
  nombrePJ: string | null;
  /** Subió de nivel y no ha repartido: no puede empezar otra sesión (se sube de nivel entre sesiones). */
  puntosSinRepartir?: boolean;
  /** Aldea del PJ: decide el tema visual. Null o ausente = tema común. */
  aldea?: Aldea | null;
  /** Rango shinobi del PJ: decide los adornos del menú y del medallón (`src/rangos.ts`). */
  rango?: Rango | null;
  /** El PJ es renegado de su aldea (normas 9.3): usa el tema de renegado. */
  renegado?: boolean;
  /**
   * Recompensa off-rol: el jugador ya llevó algún personaje a nivel 10 y puede
   * elegir el tema de la app en Ajustes (se conserva aunque el PJ muera).
   */
  temaLibre?: boolean;
  /** Combate en curso (Ivan, 18-12-2026): el estado no se escribe en el chat, va en el panel. */
  combate?: PanelCombate | null;
}

/** Panel de combate (motor turnos.ts, panelCombate). */
/** De qué está hecho lo que pone un jutsu en el mapa (motor, combate/terreno.ts). */
export type AspectoMapa =
  | 'roca' | 'hielo' | 'acero' | 'goma' | 'cera' | 'papel' | 'hilos' | 'rayo' | 'baba' | 'serpientes' | 'montaña'
  | 'chakra' | 'viento' | 'agua' | 'fuego' | 'lodo' | 'aceite' | 'arena' | 'telaraña' | 'flores' | 'lava' | 'crater' | 'agujero' | 'grieta' | 'carne' | 'humo' | 'niebla' | 'tormenta' | 'aura';

/** Mapa del escenario (motor turnos.ts, MapaPanel): metros, «y» hacia el norte. */
/** Lo que se le ve encima a alguien en el mapa (motor, turnos.ts). */
export type EstadoVisible =
  | 'veneno' | 'sangrado' | 'lesion' | 'quemadura' | 'paralisis' | 'inmovil' | 'confusion' | 'asfixia' | 'cayendo'
  | 'congelado' | 'dormido' | 'sordo' | 'silencio' | 'aturdido' | 'concentrado' | 'postura'
  | 'piedra' | 'paro' | 'miedo' | 'controlado' | 'ilusion' | 'infeccion' | 'mareo' | 'vision' | 'restriccion' | 'bloqueo' | 'desarmado' | 'aceite' | 'lento' | 'debil' | 'girando' | 'vulnerable' | 'derribado';
export interface MapaPanel {
  /** suelo: lo que deja un jutsu en el suelo; aspecto: de qué está hecho (lo pinta mapa-skin.ts); resistencia: si se puede romper. */
  elementos: { nombre: string; tipo: 'obstaculo' | 'cupula' | 'agua' | 'sombra' | 'cueva' | 'suelo' | 'arena' | 'lava' | 'hielo'; /** Suelo de hielo de una parte del agua. */ contorno?: { x: number; y: number }[]; x: number; y: number; radio?: number; ancho?: number; largo?: number; altura?: number; /** Agujeros, grietas y cráteres: metros de profundidad, y el líquido que hay en el fondo. */ hondo?: number; lleno?: 'agua' | 'lava' | 'aceite'; aspecto?: AspectoMapa; resistencia?: number; rival?: boolean; /** Lo que el agua ha apagado de unas llamas. */ huecos?: { x: number; y: number; radio?: number; ancho?: number; largo?: number; puntos?: { x: number; y: number }[] }[]; /** Una cúpula tuya: entras y sales. */ tuya?: true }[];
  /** La gran ola del Kaihō Suishō: su cresta, de `ancho` m y hacia dónde va, o un anillo de `radio` m. */
  olas?: { nombre: string; x: number; y: number; hacia?: { x: number; y: number }; ancho?: number; radio?: number; rival: boolean }[];
  /** Dragones menores de Suiryū No Haha. */
  dragones?: { nombre: string; clase: 'mediano' | 'pequeño'; x: number; y: number; rival: boolean }[];
  sol?: string;
  lugar?: string;
  /** Todo el suelo es de arena (Suna y su desierto). */
  suelo?: 'arena' | 'hielo';
  /** Niebla o humo en todo el campo. */
  velo?: 'niebla' | 'humo' | 'tormenta';
  /** El velo es de niebla clara: se ve más a través. */
  veloClaro?: true;
  /** De noche: los fuegos que alumbran y cuántos metros llega su luz desde el borde de las llamas. */
  noche?: { luces: { x: number; y: number; radio?: number; ancho?: number; largo?: number; /** Si no alumbra lo mismo que un fuego (la lava). */ alcance?: number }[]; alcance: number };
  sombras: { desde: { x: number; y: number }; hasta: { x: number; y: number }; ancho: number; /** De algo rectangular: sus esquinas. */ puntos?: { x: number; y: number }[] }[];
  posiciones: { nombre: string; bando: 'pj' | 'aliado' | 'rival'; x: number; y: number; z?: number; apoyo?: string; fuera?: boolean; sumergido?: boolean; /** Se le dibujan alas. */ vuela?: true; /** Metros más ancha que es su ficha (Akimichi, Gigantes). */ crece?: number; /** Hasta dónde llega el brazo del Bubun Baika. */ brazo?: { x: number; y: number }; /** Un clon tuyo: tu avatar con los ojos en X. */ clon?: true; /** Un clon o Ninken tuyo que puedes mover, y cuánto. */ anda?: { porSegundo: number; segundos: number; salto: number; vuela?: true }; /** Clon de un rival que has distinguido: ojos en X. */ falso?: true; /** Todos, en orden: el que más importa, primero. */ chapas?: EstadoVisible[]; estados?: EstadoVisible[] }[];
  trampas: { nombre: string; x: number; y: number; radio: number; tuya: boolean; /** Lo que lleva, para dibujarlo. */ objeto?: string; hilo?: { desde: { x: number; y: number }; hasta: { x: number; y: number } } }[];
  /** Armas arrojadas clavadas donde acabaron, sin dar a nadie. */
  /** `hilo`: dónde está la otra punta; `suelto`: clavada en el suelo; `decide`: lo que puedes hacer con ella, gratis. */
  clavadas?: { id: number; nombre: string; x: number; y: number; hilo?: { x: number; y: number }; suelto?: true; decide?: 'soltar' | 'coger' }[];
  /** Técnicas de área sin resolver y zonas (Tentai Kage); puede faltar en datos antiguos. */
  /** `sombra`: la franja del Kagemane, mientras se extiende y mientras atrapa a alguien. */
  /** Radio 0: un cono o una franja (`puntos`, su contorno) o un proyectil (línea de x, y `hasta` donde llega). */
  areas?: { nombre: string; x: number; y: number; radio: number; rival: boolean; aspecto?: AspectoMapa; /** Niebla clara. */ clara?: true; /** La niebla con la forma de lo que se toca, en vez del círculo. */ contorno?: { x: number; y: number }[]; /** Esfera o cárcel de agua: se dibuja como una cúpula, pero no tapa ni frena. */ burbuja?: true; sombra?: true; puntos?: { x: number; y: number }[]; hasta?: { x: number; y: number }; /** El arma que va por el aire. */ objeto?: string }[];
  /** Dónde estás y cuánto puedes moverte este turno (Velocidad/2 por segundo); motivo si no puedes. */
  /** liberable: atrapado por otro, puede elegir a dónde irá si se libera (destino). */
  /** z: metros sobre el suelo; salto y vuela: para la ruta (motor, combate/ruta.ts). */
  tu?: { x: number; y: number; z?: number; porSegundo: number; segundos: number; salto?: number; /** Lo que correrá y saltará si lanza el Kōri Shunpō, sin mejoras; `hielo`: sale desde el hielo. */ conShunpo?: { porSegundo: number; salto: number; hielo?: true }; vuela?: boolean; /** Gigante: pasa por encima de árboles y rocas, que destruye. */ arrasa?: boolean; /** Aviso si está cayendo. */ cayendo?: string; motivo?: string; liberable?: boolean; destino?: { x: number; y: number; z?: number } };
}

/** Una técnica que vas a lanzar y hacia dónde. */
export interface LanzaPlan {
  id: string;
  nombre: string;
  variante?: string;
  /** Hay que decir en el mapa hacia dónde va. */
  apunta?: boolean;
  hacia?: { x: number; y: number; z?: number };
  /** Gatsūga con Sōretsu: hacia dónde va tu Ninken. */
  haciaNinken?: { x: number; y: number; z?: number }[];
  /** Las que le pones, por su posición en la rama; `de`: la técnica que te la presta. */
  mejoras?: { indice: number; nombre: string; de?: string }[];
  /** Un ninjutsu: para defenderte con él hay que lanzar antes Choque. */
  choca?: true;
  /** Nikudan Sensha sin estar en el Baika: 1 acción más para expandirse. */
  expande?: true;
  objetos?: string[];
  /** Con sello explosivo en lo que arrojas: estalla al llegar o se queda clavado. */
  sello?: 'al_llegar' | 'clavado';
  /** Acciones de más por atar. */
  atar?: number;
  /** Lo repites en su sombra (Kage Shuriken): 1 acción más y otra vez su Chakra y sus armas. */
  sombra?: true;
  /** Sale de tu Kit de Trampas, sin que se vea venir. */
  mecanismo?: true;
  /** Con tu Hide: al lanzarla se tira Sigilo. */
  oculta?: true;
  /** La ventaja de tu Chakura Tō, por 20 de Chakra: el efecto que sube o «ninjutsu». */
  ventaja?: string;
  /** Donde solo cabe uno (Ryūha No Chūkei, Kunai Granada): «Sangrado» o «Lesión». */
  efecto?: string;
  /** Espera a ese segundo del turno: las acciones que deja pasar se pierden. */
  segundo?: number;
  /** El clon tuyo que la lanza, con su acción. */
  clon?: string;
  /** Cuántas mandas, si cobra cada una; al concentrarte, los segundos. */
  cantidad?: number;
  /** Las especialidades de Taijutsu que van con el golpe. */
  con?: ConPlan[];
  /** A quién va el golpe cuerpo a cuerpo, si hay varios rivales. */
  contra?: string;
  /** Ya lleva hechos los sellos (Sekkō Inyō): no gasta acción. */
  gratis?: true;
}
/** `veces`: golpes de más; `defensa`: con cuál para el golpe (Uke Nagashi); `mejoras`: las de esa defensa o las del Golpe Fuerte de Ichi-Ni. */
export interface ConPlan {
  id: string;
  nombre: string;
  veces?: number;
  defensa?: 'esquiva' | 'bloqueo';
  mejoras?: { indice: number; nombre: string }[];
}
export interface FormaDeLanzar {
  /** Un golpe cuerpo a cuerpo: va a quien digas, sin apuntar. */
  cuerpo?: true;
  chakra: number;
  /** De apuntado o con herramientas: se pregunta hacia dónde. */
  apunta: boolean;
  alcance?: number;
  /** El Tsūga: lo que avanza lanzado en el segundo 1, en el 2 y en el 3. */
  alcances?: number[];
  radio?: number;
  /** Proyectil: sigue recto más allá del punto y va contra todo el que pille. */
  recta?: true;
  /** Garōga Kaidō: metros a cada lado de su línea a los que da. */
  ancho?: number;
  /** Manda siempre varios proyectiles: salen en cono hacia el punto. */
  proyectiles?: number;
  /** Gatsūga con Sōretsu: los Ninken que pueden llevar su propia trayectoria. */
  ninkens?: { nombre: string; alcance: number }[];
  /** Son más zonas para un mismo viaje (Insecto Explorador), no trayectorias. */
  zonas?: true;
  /** También pueden ir todos juntos por una sola línea. */
  juntos?: true;
  /** Lo más que puede separarse un Ninken de su dueño. */
  separa?: number;
  /** Enshō Tsūga: si lo inicia un Ninken, lo que avanza él y, en su Gatsūga con Sōretsu, los otros Ninken. */
  porClon?: Record<string, { chakra: number; alcance: number; ninkens?: { nombre: string; alcance: number }[]; juntos?: true }>;
  /** Un ninjutsu: para defenderte con él hay que lanzar antes Choque. */
  choca?: true;
  /** Nikudan Sensha sin estar en el Baika: 1 acción más para expandirse. */
  expande?: true;
  /** Cobra cada uno: eliges cuántos. */
  /** `minimo` 0: puede no poner ninguna (la Gordura de los Akimichi). */
  unidad?: { nombre: string; chakra: number; minimo?: number; maximo: number; cono: boolean; /** Pasando de `desde`, cuesta ese Chakra de más (Chō Bubun Baika). */ deMas?: { desde: number; chakra: number; nombre: string }; /** Nikudan Sensha: metros de más de alcance y a cada lado, por punto. */ porUnidad?: { alcance: number; ancho?: number } };
}
export interface MejoraCombate {
  indice: number;
  nombre: string;
  efecto: string;
  nivel: string;
  chakra: number;
  de?: string;
}
/** Una especialidad que puede ir con el golpe. `chakra`: lo que cuesta de más (en Rensoku Dageki, cada golpe sin las mejoras). */
export interface AcompananteCombate {
  id: string;
  nombre: string;
  detalle: string;
  defensa?: 'esquiva' | 'bloqueo';
  /** Golpes de más como mucho. */
  maximo?: number;
  motivo?: string;
  chakra: number;
  mejoras?: MejoraCombate[];
}
/** La Esquiva o el Bloqueo, con lo que eliges al reaccionar. */
export interface DefensaCombate {
  /** Ya la tienes puesta: ni la pagas ni le añades mejoras. */
  activa?: true;
  chakra: number;
  /** Nivel de la Esquiva o Resistencia del Bloqueo, sin mejoras. */
  valor: number;
  /** `sube`: lo que añade a ese valor. */
  mejoras: (MejoraCombate & { sube: number })[];
  /** Kawarimi No Jutsu o Uchi Mawashi. `valor`: el nivel al que llega o el daño que desvía. */
  especialidad?: { id: 'DEFE101E' | 'DEFE202E'; nombre: string; detalle: string; chakra: number; valor: number; motivo?: string };
  /** La placa de la bandana: lo que suma a un Bloqueo, una vez por combate. */
  bandana?: number;
}
export interface TecnicaCombate extends FormaDeLanzar {
  id: string;
  nombre: string;
  arbol: string;
  herramientas?: true;
  /** Las armas que valen con ella; sin esto, cualquiera. */
  valen?: string[];
  /** Cuánto Tamaño manejas con ella: con una sola arma y con varias a la vez. */
  maneja?: { una: number; varias: number; pequena?: number };
  /** Un golpe de Taijutsu: con qué puedes darlo, si quieres. */
  golpeaCon?: string[];
  /** Ōgata No Kiryū: armas grandes por las que puedes canalizarla, si quieres. */
  canaliza?: string[];
  /** Cuántas armas puedes arrojar a la vez. */
  maximoArmas?: number;
  /** Tienes Kage Shuriken: cuánto peso admite. */
  sombra?: { maximo: number; porFuerza?: true };
  /** Puede salir de tu Kit de Trampas: una vez por kit. */
  mecanismo?: true;
  variantes?: (FormaDeLanzar & { nombre: string })[];
  /** Las que tienes compradas para ella y las que te presta una especialidad. */
  mejoras?: MejoraCombate[];
  /** Las especialidades que pueden ir con el golpe. */
  con?: AcompananteCombate[];
  /** A quién puede darle, si hay más de un rival a la vista. */
  contra?: string[];
  /** Ya lleva hechos los sellos: no gasta acción. */
  gratis?: true;
  /** Va con otra cosa (Kansetsu Dageki, Kōsoku Shime): qué hace. */
  nota?: string;
  /** Los clones tuyos que pueden lanzarla. */
  clones?: string[];
  /** Tus Ninken que ahora no pueden, y por qué. */
  noPueden?: { nombre: string; motivo: string }[];
  motivo?: string;
}
/** `GET /combate/opciones`: lo que puedes usar este turno. `POST` con las mejoras que pones: esa técnica con ellas. */
export interface OpcionesDeTurno {
  tecnicas: TecnicaCombate[];
  /** Cómo puedes esquivar y bloquear. */
  defensas?: { esquiva?: DefensaCombate; bloqueo?: DefensaCombate };
  herramientas: { nombre: string; cantidad: number; arroja: boolean; arma?: true; /** Sale de tu cuerpo: no te la pueden quitar. */ cuerpo?: true; /** Valor de Tamaño al arrojarla. */ peso?: number; /** Chakura Tō: lo que puede subir. */ ventajas?: string[]; soloEmpunada?: true }[];
  /** Lo que ya llevas atado y si atar te sale gratis. */
  ata: { atadas: string[]; especialidades: string[]; /** Atacar con un arma empuñada le cuesta 1 acción más: volver a empuñarla. */ desarmado?: true };
}

/** Lo que el jugador elige en las ventanas del turno (motor combate/plan.ts; Ivan, 22-12-2026). */
export interface PlanTurno {
  reacciones: { ataque: number; defensa: 'esquiva' | 'bloqueo' | 'tecnica' | 'ninguna'; hacia?: { x: number; y: number; z?: number }; lanza?: LanzaPlan; /** Con las que activas la Esquiva o el Bloqueo. */ mejoras?: { indice: number; nombre: string }[]; /** Kawarimi No Jutsu o Uchi Mawashi. */ especialidad?: 'DEFE101E' | 'DEFE202E'; /** Con la placa de la bandana, una vez por combate. */ bandana?: true }[];
  /** Lo que lanzas este turno, en orden. */
  acciones?: LanzaPlan[];
  mover?: { x: number; y: number; z?: number };
  cuando?: 'antes' | 'despues';
  /** Un destino por segundo, tuyo o de un clon, en vez de `mover`: en los combates por segundos (`PanelCombate.orden`). */
  pasos?: { segundo: number; hacia: { x: number; y: number; z?: number }; clon?: string }[];
}

/** Una técnica que no está clara o no puedes usar; `parecidas`: ids de las que podrían ser. */
export interface DudaTecnica {
  duda: string;
  parecidas: string[];
  /** Se lo mandabas a él. */
  clon?: string;
}
/** `POST /combate/previa`: cómo queda el mapa en cada segundo, tras lanzar lo de ese segundo y antes de moverse en él. `sitios`: a quién lleva su propia técnica (el Tsūga) y dónde acaba. */
export interface PreviaTurno {
  segundos: (Pick<MapaPanel, 'elementos' | 'sombras'> & { sitios: Record<string, { x: number; y: number; z?: number }> })[];
}
/** `POST /combate/leer`: lo que Haiku ha entendido de tu mensaje y lo que hay que preguntarte. */
export interface LecturaTurno {
  reacciones: PlanTurno['reacciones'];
  /** Sin `duda`: no has dicho cómo te defiendes y recibes el golpe. */
  sinReaccion: { ataque: number; duda?: string; parecidas: string[]; clon?: string }[];
  /** En el orden en que las escribes. */
  acciones: (LanzaPlan | DudaTecnica)[];
  cuando?: 'antes' | 'despues';
  /** Querías moverte y no puedes. */
  sinMover?: string;
  /** En qué orden lo escribes: `ataque7`, `accion0`, `mover`. */
  orden: string[];
  /** No es lo que ha pedido Claude sensei en la lección de la academia: va al chat sin ventanas, y él contesta. */
  directo?: true;
  /** El turno se para en cada segundo: después de esto se declara (`/combate/turno`) y se juega de uno en uno. */
  segundoASegundo?: true;
}

/** Lo que concretas de un segundo: `POST /combate/segundo`. */
export interface PlanSegundo extends PlanTurno {
  segundo: number;
  /** Deshaces el Tsūga: al acabar este segundo ya no giras. */
  dejaDeGirar?: true;
}
/** Cómo ha ido un segundo. `enElAire`: el mapa con todos ya movidos y lo lanzado por el aire, antes de resolverse. */
export interface SegundoJugado {
  segundo: number;
  enElAire?: MapaPanel;
  sucesos: string[];
  /** No quedan más segundos por decidir: el turno pasa al narrador. */
  acabado: boolean;
}

export interface PanelCombate {
  /** El turno que se para en cada segundo: el último jugado (0, ninguno), lo que escribiste y en qué segundo cae cada cosa. */
  enCurso?: { segundo: number; texto: string; reacciones: PlanTurno['reacciones']; acciones: { lanza: LanzaPlan; desde: number; cae: number }[]; sucesos: string[]; acabado?: true };
  /** Ataques contra ti con su número (los mismos que contraTi). enElSitio: Kawamawari; area: hay que salir de ella; conChoque: ya hay un Choque lanzado y un ninjutsu tuyo choca sin lanzar otro; noChoca: por qué no puedes chocar. */
  ataques?: { id: number; de: string; tecnica: string; /** El que tiene que alcanzar tu Esquiva. */ nivel?: number; conChoque?: true; noChoca?: string; enElSitio?: true; area?: { x: number; y: number; radio: number }; sinEsquiva: string | null; /** Un genjutsu: solo se resiste. */ ilusion?: true; /** En qué segundo del turno llega: los del mismo se paran con una sola defensa. */ segundo?: number; /** Lo ha lanzado alguien que declara después que tú: solo te defiende la Postura Defensiva. */ tarde?: true }[];
  /** Quienes luchan, en el orden en que declaran: de menos a más iniciativa. */
  orden?: string[];
  /** Rivales que declaran después que tú: contra lo suyo solo te defiende la Postura Defensiva. */
  despuesDeTi?: string[];
  /** Ataques que has visto lanzar y no van contra ti, con su segundo. */
  enMarcha?: string[];
  /** Los choques que siguen: cómo va cada uno. */
  choques?: string[];
  /** Quién declara primero. */
  empieza?: string;
  /** Por qué no puedes bloquear (null: puedes). */
  defensa?: { bloqueo: string | null };
  /** Lo que ya has elegido este turno. */
  plan?: PlanTurno;
  /** Al empezar, con Kōgu No Ketsugō: falta decir qué herramientas llevabas ya preparadas. */
  preparar?: true;
  /** Tus armas con herramientas ya atadas: «Kunai con Hilo metálico». */
  preparadas?: string[];
  /** Kikaichū No Tate: si te protege y con cuántos enjambres. */
  tate?: { activo: boolean; enjambres: number };
  /** Sigues en el Tsūga o en el Gatsūga hasta que lo deshagas. */
  giro?: { nombre: string; chakra: number };
  turno: number;
  mapa?: MapaPanel;
  luchadores: LuchadorPanel[];
  /** Lo que pasó al cerrar el turno anterior. */
  avisos: string[];
  /** Ataques que esperan tu reacción. */
  contraTi: string[];
}

export interface LuchadorPanel {
  nombre: string;
  bando: 'pj' | 'aliado' | 'rival';
  /** Con clones que no distingues de él: cuántos hay a la vista, él incluido. */
  iguales?: number;
  /** Un clon tuyo, de un aliado o de un rival que ya se ha delatado. */
  clon?: true;
  /** De tu bando, los números; de los rivales, en tanto por ciento (max 100). */
  vida?: { actual: number; max: number };
  chakra?: { actual: number; max: number };
  aspecto: string;
  /** extra: acciones de más en el primer turno por el crítico de iniciativa (ya sumadas en max). */
  acciones?: { usadas: number; max: number; extra?: number };
  /** Acciones de movimiento: moverse, esquivar y bloquear (Ivan, 22-12-2026). */
  /** paraMoverse: las que quedan para moverse o esquivar, si una inmovilización breve las limita. */
  movimiento?: { usadas: number; max: number; paraMoverse?: number };
  defensas: string[];
  mantenidas: string[];
  cooldowns: { nombre: string; turnos: number }[];
  efectos: string[];
  fuera?: string;
}

/** Clave de Anthropic del jugador (nunca vuelve entera) y lo gastado. */
export interface InfoClave {
  tieneClave: boolean;
  /** Últimos 4 caracteres, para reconocerla. */
  claveFinal: string | null;
  /** Estimación según los tokens usados. */
  gastoEuros: number;
  /** Saldo para jugar con la clave del servidor (null si usa la suya o no tiene tope). */
  saldoEuros: number | null;
  /** El servidor tiene clave propia: se puede jugar con saldo sin sacarse una. */
  hayClaveServidor: boolean;
  /** Código corto para pedir que te recarguen el saldo. */
  codigo: string;
  /** Puede abrir la pantalla de administración. */
  administrador: boolean;
  /** Un administrador ha puesto su cuenta en pausa. */
  bloqueado: boolean;
}

/** Un usuario en la pantalla de administración. */
export interface JugadorAdmin {
  codigo: string;
  correo: string | null;
  nombre: string | null;
  /** Alta (ISO). */
  alta: string | null;
  nombrePJ: string | null;
  nivelPJ: number | null;
  clavePropia: boolean;
  sinTope: boolean;
  /** Sin tope por CLAVE_SERVIDOR_PARA de Render (no se quita desde la app). */
  sinTopePorServidor: boolean;
  bloqueado: boolean;
  administrador: boolean;
  saldoEuros: number;
  gastoEuros: number;
}

/** Pantalla de administración (GET /admin). */
export interface PanelAdmin {
  /** La clave del servidor: puesta desde la app o en Render (ANTHROPIC_API_KEY). */
  claveServidor: { origen: 'app' | 'servidor'; final: string } | null;
  jugadores: JugadorAdmin[];
  /** Euros por dólar: Anthropic cobra en dólares y el saldo va en euros. */
  eurosPorDolar: number;
  /** Lo que queda en el monedero de la API: lo último apuntado menos lo gastado desde entonces (null: sin apuntar). */
  monedero: { dolares: number; euros: number; apuntadoDolares: number; gastadoDolares: number; fecha: string } | null;
  totales: { jugadores: number; gastoEuros: number; saldoEuros: number };
}

export interface RespuestaChat {
  mensajes: MensajeChat[];
  estado: EstadoPartida;
}

/** Si el narrador tarda, el servidor contesta «pendiente» (202) y sigue con el turno. */
export interface RespuestaPendiente {
  pendiente: true;
  id: string | null;
  estado: EstadoPartida;
}

/** GET /chat/:modo/turno: cómo va el último turno del narrador en ese chat. */
export type EstadoTurno =
  | { estado: 'libre' }
  | { estado: 'en_curso'; id: string | null; contenido: string | null }
  | { estado: 'terminado'; id: string | null }
  | { estado: 'error'; id: string | null; codigo: number; motivo: string };

// ---------------------------------------------------------------------------
// Creación por formularios (la parte mecánica, sin IA)
// ---------------------------------------------------------------------------

/** Técnica tal como se enseña en los formularios de la creación. */
export interface OpcionTecnica {
  nombre: string;
  /** Tipo, nivel y coste: «Taijutsu · Nivel 1 · 15 de Chakra». */
  meta: string;
  descripcion: string;
  efecto: string;
}

export interface OpcionRama extends OpcionTecnica {
  rama: number;
  /** Solo en academia: las 6 mejoras de la rama; al crear se eligen 2 (normas 10). */
  mejoras?: { indice: number; nombre: string; nivel: string; coste: string; efecto: string }[];
  /** Solo en academia: las 3 especialidades de la rama; al crear se regala una (normas 10, Ivan 8-12-2026). */
  especialidades?: OpcionTecnica[];
  /** Camino elemental de la rama: solo se puede elegir con ese elemento (Hyouji). */
  camino?: string;
}

export interface OpcionClan {
  nombre: string;
  afinidad: string;
  /** Elemento que se elige al crear la ficha (normas 12); los Hyouji, 2 caminos. */
  eleccionAfinidad: { cuantos: number; opciones: string[]; texto: string };
  jutsuBase: OpcionTecnica;
  ramas: OpcionRama[];
}

export interface OpcionRasgo {
  nombre: string;
  valor: number;
  tipo: 'virtud' | 'defecto';
  efecto: string;
  incompatibles: string[];
  /** Clanes que no pueden tenerlo, sin acentos y en minúsculas. */
  clanesIncompatibles: string[];
}

/** Normas 5.4: opciones de cada bloque de orígenes (sin el gancho, que es de Claude). */
export interface OpcionOrigen {
  nombre: string;
  significado: string;
  /** Virtudes o defectos que trae fijados. */
  fija: { nombre: string; valor: number }[];
}

export interface OpcionesCreacion {
  origenes: { bloque: BloqueOrigen; opciones: OpcionOrigen[] }[];
  aldeas: { id: string; nombre: string; pais: string; clanes: OpcionClan[] }[];
  rasgos: OpcionRasgo[];
  arbolesAcademia: { arbol: 'Taijutsu' | 'Defensivo' | 'Bukijutsu' | 'Resistencia'; ramas: OpcionRama[] }[];
  /** Árbol de cada elemento básico: el PJ empieza con el que elija (normas 10 y 12). */
  arbolesElementales: { elemento: string; jutsuBase: OpcionTecnica; ramas: OpcionRama[] }[];
  puntos: { atributo: number; cuerpo: number; cuerpoBase: number; cuerpoMax: number };
}

export interface Atributos {
  FUE: number;
  DES: number;
  CCK: number;
  INT: number;
}

export interface Cuerpo {
  salud: number;
  velocidad: number;
  tenketsu: number;
  sigilo: number;
}

export interface Borrador {
  aldea: string;
  clan: string;
  virtudesDefectos: { nombre: string; valor: number }[];
  atributos: Atributos;
  cuerpo: Cuerpo;
  /** «Elemento»: rama del árbol del primer elemento; falta con Incompatibilidad Elemental. */
  ramasIniciales: { Taijutsu: number; Defensivo: number; Bukijutsu: number; Resistencia: number; Clan: number; Elemento?: number };
  /** Normas 10: en academia, las 2 mejoras (posición 0 a 5) del nivel 1 de la rama elegida. */
  mejorasIniciales?: Partial<Record<'Taijutsu' | 'Defensivo' | 'Bukijutsu' | 'Resistencia', number[]>>;
  /** Normas 10: especialidad gratis de academia (dos, en árboles distintos, con Ninja Prodigio). */
  especialidadesIniciales?: Partial<Record<'Taijutsu' | 'Defensivo' | 'Bukijutsu' | 'Resistencia', string>>;
  /** Primer elemento, elegido al crear (2 en los Hyouji); sin él con Incompatibilidad Elemental. */
  eleccionElemental?: string[];
  /** Normas 5.4: un origen de cada bloque. */
  origenes?: Partial<Record<BloqueOrigen, string>>;
}

export interface ComprobacionBorrador {
  problemas: string[];
  resumen?: { clan: string; ryos: number; bingo: number; vida: number; chakra: number; especialidades?: { arbol: string; nombre: string }[] };
}

/** Datos básicos, personalidad y retrato del PJ (normas 5.1). */
export interface DatosFormulario {
  nombre: string;
  apodo: string;
  edad: number;
  estacionCumple: string;
  sexoGenero: string;
  estatura: string;
  peso: string;
  personalidad: string;
  apariencia: string;
  /** Solo un Inuzuka: su Ninken. */
  ninken?: NinkenPedido;
  imagen: { tipo: 'image/jpeg' | 'image/png' | 'image/webp'; base64: string } | null;
}

/* ------------------------------------------------------------------------ */
/* Ficha del PJ (normas 5.3): lo que ve el jugador en la pantalla de Ficha.  */
/* ------------------------------------------------------------------------ */

export type Estacion = 'Primavera' | 'Verano' | 'Otoño' | 'Invierno';

/** Los cinco bloques de orígenes (normas 5.4). */
export type BloqueOrigen = 'Familia' | 'Infancia' | 'Academia' | 'Marca del pasado' | 'Vínculo';

export interface OrigenPJ {
  bloque: BloqueOrigen;
  nombre: string;
  /** «Qué significa» de la tabla. El gancho es secreto de Claude y no llega. */
  significado: string;
}

/** Virtud o defecto, ya sin grados (normas 7). */
export interface RasgoPJ {
  nombre: string;
  /** Positivo en virtudes, negativo en defectos. */
  valor: number;
  /** Dato que obligan algunos: fobia, alergia, sentido, vicio… */
  detalle?: string;
  /** Origen que lo fija (no se puede quitar ni cambiar). */
  porOrigen?: string;
}

export interface RamaPJ {
  nombre: string;
  /** 0 = activa sin mejoras; 1 a 3 = niveles comprados (normas 10). */
  nivel: number;
  /** Mejoras elegidas (2 por nivel). */
  mejoras: string[];
}

export type TipoArbol = 'ACADEMIA' | 'CLAN' | 'ELEMENTO' | 'YIN_YANG' | 'INVOCACION' | 'SENJUTSU' | 'OTRO';

export interface ArbolPJ {
  nombre: string;
  tipo: TipoArbol;
  /** Jutsu base del árbol. */
  base: string;
  ramas: RamaPJ[];
  especialidades: string[];
}

export interface TecnicaNivelPJ {
  nombre: string;
  nivel: number;
}

export interface ObjetoPJ {
  nombre: string;
  /** 1 pequeño, 2 mediano, 3 grande (normas 15.1). */
  tamano: 1 | 2 | 3;
  municion?: number;
}

/** Ōkami No Alfa: el efecto sale de una lista; el nombre y la descripción los pone el jugador (Ivan, 26-12-2026). */
export type MejoraAlfa = 'velocidad' | 'sangrado' | 'rastreo' | 'mandibula' | 'aguante';
export interface NinkenPedido {
  nombre: string;
  aspecto: string;
  alfa?: { mejora: MejoraAlfa; nombre: string; descripcion: string };
}
/** El Ninken de un Inuzuka: sus números salen de los del PJ y suben con él (Ivan, 24-12-2026). */
export interface NinkenPJ extends NinkenPedido {
  atributos: { FUE: number; DES: number; CCK: number; INT: number };
  cuerpo: { salud: number; velocidad: number; tenketsu: number; sigilo: number };
  vidaMax: number;
  chakraMax: number;
  /** Según tu Destreza (objetos.md). Los servidores de antes no lo mandan. */
  tamano?: 'pequeño' | 'mediano' | 'grande';
}

export interface FichaPJ {
  nombre: string;
  apodo: string | null;
  avatarUrl: string | null;
  edad: number;
  estacionCumpleanos: Estacion;
  sexo: string;
  estatura: string;
  peso: string;
  aldea: Aldea;
  clan: string;
  renegado: boolean;
  rango: string;
  nivel: number;
  exp: number;
  /** EXP acumulada para el siguiente nivel (normas 8.1); null en el 20. */
  expSiguiente: number | null;
  fechaMundo: string;
  atributos: { FUE: number; DES: number; CCK: number; INT: number };
  /** Ya con las mejoras de rango sumadas (normas 8.3). */
  cuerpo: { salud: number; velocidad: number; tenketsu: number; sigilo: number };
  /** Parte de `cuerpo` que viene de los rangos (pasa del tope de 20). */
  cuerpoRango: { salud: number; velocidad: number; tenketsu: number; sigilo: number };
  vida: number;
  vidaMax: number;
  chakra: number;
  chakraMax: number;
  bingo: number;
  ryos: number;
  /** Lo que queda por repartir en el chat de la Ficha (app.md 4). */
  pendientes: { atributos: number; cuerpo: number; nivelesRama: number };
  /** Solo los Inuzuka; `maximo`, cuántos puede llevar. */
  ninken?: { maximo: number; lista: NinkenPJ[]; /** Con Ōkami No Alfa: las mejoras que puede tener su Alfa. */ alfas?: { mejora: MejoraAlfa; nombre: string; efecto: string }[] };
  origenes: OrigenPJ[];
  virtudes: RasgoPJ[];
  defectos: RasgoPJ[];
  /** «Le falta un brazo»: amputaciones, para siempre. */
  amputaciones?: string;
  arboles: ArbolPJ[];
  /** Pasivas de sus árboles con los números ya calculados por el motor (backend pasivas.ts). */
  pasivas?: { arbol: string; nombre: string; id: string; efecto: string; descripcion: string; resumen?: string }[];
  elementos: string[];
  /** Elegido al crear la ficha y aún sin aprender (normas 12). */
  elementoElegido?: string | null;
  tecnicasAldea: TecnicaNivelPJ[];
  tecnicasGenerales: TecnicaNivelPJ[];
  invocacion: string | null;
  inventario: { arrojadizas: ObjetoPJ[]; empunadas: ObjetoPJ[]; herramientas: ObjetoPJ[] };
  /** Normas 15.2: equipo por rango (bandana, porta-kunais…). Solo estético: no ocupa espacio. */
  equipo?: string[];
  /** Puntos por categoría: 5 (normas 15.1). */
  capacidad: number;
  perfil: { psicologia: string; apariencia: string; historia: string };
  extras: string[];
}

/* ------------------------------------------------------------------------ */
/* Lista de técnicas (app.md 8): sale de los documentos de técnicas.         */
/* ------------------------------------------------------------------------ */

export type IdCategoriaTecnicas = 'academia' | 'generales' | 'clan' | 'aldeas' | 'elementales' | 'invocaciones';

/** Un botón del catálogo: un documento entero o una parte «##» de él. */
export interface EntradaCatalogo {
  documento: string;
  parte?: string;
  titulo: string;
  subtitulo?: string;
}

export interface CategoriaCatalogo {
  id: IdCategoriaTecnicas;
  titulo: string;
  grupos: { titulo?: string; entradas: EntradaCatalogo[] }[];
}

export interface TecnicaCatalogo {
  tipo: 'tecnica';
  nombre: string;
  /** Lo que va entre paréntesis: «Yin», «Nivel 1», «40 de Chakra»… */
  datos: string[];
  id: string | null;
  /** Descripción, efecto, niveles y variantes, en Markdown. */
  cuerpo: string;
}

export type BloqueDocumento = TecnicaCatalogo | { tipo: 'texto'; texto: string };

export interface SeccionDocumento {
  titulo: string;
  /** 2 = encabezado de grupo; 3 = sección plegable («Rama 1»…). */
  nivel: 2 | 3;
  bloques: BloqueDocumento[];
}

export interface DocumentoTecnicas {
  titulo: string;
  intro: string;
  secciones: SeccionDocumento[];
}

/* ------------------------------------------------------------------------ */
/* Tienda (app.md 9; normas 15): automática, sin IA (6-12-2026).             */
/* ------------------------------------------------------------------------ */

export type CategoriaTienda = 'arrojadizas' | 'empunadas' | 'herramientas';

/** Un objeto del catálogo de objetos.md que se puede comprar. */
export interface ObjetoTienda {
  nombre: string;
  categoria: CategoriaTienda;
  tamano: 1 | 2 | 3;
  /** Unidades o usos por compra. */
  municion: number;
  /** Se puede comprar varias veces de golpe (arrojadizas y herramientas con munición > 1). */
  acumulable: boolean;
  /** Cuántos se pueden comprar ahora (Ryos y espacio), hasta 10; 1 si no es acumulable. */
  maximo: number;
  /** Precio de objetos.md, sin dividir. */
  precioCatalogo: number;
  /** Precio en la Tienda (entre 4, normas 15.5), sin Adinerado ni Comprador. */
  precio: number;
  descripcion: string;
  efectos: string[];
  /** Solo las armas: si se empuña, se arroja o las dos cosas. */
  uso?: string;
}

/** GET /tienda: lo que se ve en las estanterías. Se compra con POST /tienda/comprar. */
export interface EstadoTienda {
  abierta: boolean;
  motivoCerrada: string | null;
  /** Dónde está el PJ al terminar su última misión (normas 15.6). */
  lugar: string;
  ryos: number;
  /** Adinerado −10 %, Comprador Impulsivo +20 % (normas 7). */
  ajuste: { porcentaje: number; motivo: string | null };
  inventario: FichaPJ['inventario'];
  capacidad: number;
  bienOrganizado: boolean;
  objetos: ObjetoTienda[];
}


/* ------------------------------------------------------------------------ */
/* Reparto al subir de nivel (app.md 6; normas 6.2, 8.1 y 10): formulario.     */
/* ------------------------------------------------------------------------ */

export interface MejoraRama {
  indice: number;
  nombre: string;
  nivel: string;
  coste: string;
  efecto: string;
  tomada: boolean;
}

export interface RamaReparto {
  /** «posición del árbol:número de rama», para mandarlo de vuelta. */
  id: string;
  arbol: string;
  rama: number;
  nombre: string;
  nivel: number;
  nivelMax: number;
  mejoras: MejoraRama[];
  /** Al subirla de nivel: cuántas mejoras se eligen y entre qué especialidades se elige 1 (vacío si no toca). */
  mejorasAlSubir: number;
  especialidades: { nombre: string; descripcion: string }[];
  motivoBloqueo: string | null;
}

/** GET /ficha/reparto */
export interface OpcionesReparto {
  nivel: number;
  pendientes: FichaPJ['pendientes'];
  atributos: FichaPJ['atributos'];
  /** Cuerpo base, sin las mejoras de rango. */
  cuerpo: FichaPJ['cuerpo'];
  cuerpoMax: number;
  ramas: RamaReparto[];
}

/** POST /ficha/reparto → { ficha, texto } */
export interface PedidoReparto {
  atributos?: Partial<FichaPJ['atributos']>;
  cuerpo?: Partial<FichaPJ['cuerpo']>;
  rama?: { id: string; mejoras: number[]; especialidad?: string | null };
}

/** POST /tienda/comprar `{ objeto, cantidad }`: compra directa validada por el motor. */
export interface RespuestaCompra {
  compra: { objeto: string; cantidad: number; precio: number; ryos: number; mensaje: string };
  tienda: EstadoTienda;
  estado: EstadoPartida;
}

/** Pantalla «Historia»: diario de misiones y NPC que conoce el PJ (sin secretos). */
export interface HistoriaPJ {
  diario: {
    tipo: 'ACADEMIA' | 'NORMAL' | 'EXAMEN' | 'APRENDIZAJE';
    rango: string;
    resultado: 'EXITO' | 'FRACASO' | 'ABANDONO';
    resumen: string;
    fechaMundo: string;
    exp: number;
    ryos: number;
    nuevoRango?: string;
  }[];
  npcs: { nombre: string; papel: string; estado: string; trato: string }[];
  misionEnCurso: { tipo: string; rango: string } | null;
}

/* -------------------------------------------------------------------------- */
/* Misión de aprendizaje (app.md 5; normas 10, 11 y 12): formulario + motor.   */
/* -------------------------------------------------------------------------- */

export type ObjetivoAprendizaje =
  | { tipo: 'arbol'; documento: string; nombre: string; arbolTipo: string; rama: number }
  | { tipo: 'rama'; documento: string; arbol: string; rama: number }
  | { tipo: 'nivel'; documento: string; arbol: string; rama: number; mejoras: number[]; especialidad?: string | null }
  | { tipo: 'especialidad'; documento: string; arbol: string; especialidad: string }
  | { tipo: 'tecnica'; clase: 'aldea' | 'general'; nombre: string; nivel: number; variante?: string | null };

export interface OpcionAprendizaje {
  objetivo: ObjetivoAprendizaje;
  grupo: string;
  titulo: string;
  rango: string;
  maestro: { papel: string; nombre: string | null } | null;
  bloqueo: string | null;
  mejorasLibres?: { indice: number; nombre: string }[];
  /** Nivel de rama: cuántas mejoras se eligen y entre qué especialidades se elige 1 (vacío si no toca). */
  mejorasQueElige?: number;
  especialidadesLibres?: string[];
  /** Variantes que se pueden aprender junto a este nivel (técnicas de aldea y generales). */
  variantes?: string[];
}

/** GET /aprendizaje/opciones */
export interface OpcionesAprendizaje {
  disponible: boolean;
  motivo: string | null;
  puedeTirarElemento: boolean;
  elementoPendiente: string | null;
  opciones: OpcionAprendizaje[];
}
