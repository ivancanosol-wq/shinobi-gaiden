/**
 * Cómo lee el motor formas de escribir el Efecto propias de los pactos (Ivan, 22-12-2026),
 * sin cambiar el texto de las técnicas.
 */
import type { EfectoCalculado } from "./pasivas.js";

const clave = (t: string) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();

/** Lo que el Bubun Baika suma a otras técnicas (BONOS). */
export const BONO_BUBUN = "de Daño a Taijutsu o Resistencia a defensas";

/** El daño de estas técnicas y de sus mejoras no va en un golpe suyo, sino en los golpes o las armas que potencian. */
const LECTURAS: Record<string, [RegExp, string] | [RegExp, string][]> = {
  // Bubun Baika (Akimichi): la extremidad agrandada potencia sus otros Taijutsus y sus defensas, y llega más lejos.
  AKIM001R: [
    [/^de dano o resistencia$/, BONO_BUBUN],
    [/^de dano$/, "de Daño a golpes blancos y taijutsus"],
    [/^de rango$/, "de metros de alcance cuerpo a cuerpo"],
  ],
  // Sekiryoku: el empuje de su texto (FORMAS_DEL_TEXTO); el «choque» es contra un muro, no contra otro jutsu.
  INAV002R: [
    [/^metros de empuje$/, "de Empuje"],
    [/^de dano extra por choque$/, "de Daño al estrellarse"],
  ],
  // Kara Hasamu: el choque es contra un obstáculo o una persona, no contra otro jutsu.
  // Lo que dan estas armaduras a quien las lleva, no al rival (armaduras.ts).
  RYOT301E: [/^de dano$/, "de Daño al contraatacar"],
  HOSH001R: [/^de dano$/, "de Daño a golpes blancos y taijutsus"],
  KONJ203E: [[/^de dano$/, "de Daño a golpes blancos y taijutsus"], [/^de reduccion de velocidad$/, "de Velocidad de menos"]],
  RAKA203E: [/^de dano$/, "de Daño a golpes blancos y taijutsus"],
  // Surudoi Ha y Chishi Doku: sus mejoras (efectos-texto.ts).
  INLO002R: [[/^por turno al dano latente$/, "de Daño por Turno 3 turnos"], [/^de velocidad un turno$/, "de Reducción de Velocidad"]],
  INAR002R: [/^metros de alcance$/, "de Rango"],
  INAR003R: [/^al cck del usuario para la comparacion$/, "de Inmovilización"], // Presa firme y Presa fuerte
  TOKA002R: [/^de dano al chocar$/, "de Daño al estrellarse"],
  INMU002R: [/^de chakra( drenado)? por turno$/, "de Chakra que quita el virus"], // Gaidoku Kanshou (virus.ts)
  INTO002R: [/^de dano$/, "de Daño a golpes blancos y taijutsus"], // Tsume
  INSA003R: [/^(de dano|al dano de la tecnica)$/, "de Daño a golpes blancos y taijutsus"], // Yūdokuna Tatchi
  INMO001R: [/^de dano( del (bo|baston))?$/, "de Daño del bastón"], // Henge: Kongōnyoi
  INSA202E: [/^de dano( del arma)?$/, "de Daño del arma"], // Doku Heiki No Sakusei
  INSA203E: [/^de dano( extra)?$/, "de Daño extra"], // Enjō Nōryoku
  // Clanes de NPC (lecturas-npc.ts): también sus mejoras de Daño.
  IZUN001R: [/^de dano$/, "de Daño a golpes blancos y taijutsus"],
  IZUN201E: [/^de dano$/, "de Daño a golpes blancos y taijutsus"],
  IZUN202E: [/^de dano$/, "de Daño en genjutsu"],
  IZUN203E: [/^de dano$/, "de Daño en todos los jutsus"],
  NAGA303E: [/^de dano$/, "de Daño en genjutsu"],
  HYOT302E: [/^de dano$/, "de Daño Hyōton"],
};
export function lecturaDe(id: string | undefined, efectos: EfectoCalculado[]): EfectoCalculado[] {
  const l = id ? LECTURAS[id] : undefined;
  if (!l) return efectos;
  const pares = (l[0] instanceof RegExp ? [l] : l) as [RegExp, string][];
  return efectos.map((e) => {
    const par = e.valor === null ? undefined : pares.find(([re]) => re.test(clave(e.tipo)));
    return par ? { valor: e.valor, tipo: par[1] } : e;
  });
}

/**
 * Fushichō No Hikō (INAV003R) y Alas doradas: «vuelo y +[X] de Velocidad y Destreza en altura» y
 * «Las alas brillan doradas: +[Y] de Velocidad y Destreza a cualquier altura…» son un aumento al volar (vuelo.ts).
 */
export const aumentoAlVolar = (id: string | undefined, efecto: string): string =>
  id === "INAV003R" ? efecto.replace(/^.*?\+(\[[^\[\]]+\] de Velocidad y Destreza (?:en|a cualquier) altura).*$/, "$1") : efecto;

/**
 * Formas que la línea de Efecto no nombra pero el texto sí: sin ellas no se podrían elegir.
 * Koujin (DOKA103E): con Gomu devuelve el 50 % del Taijutsu (goma.ts); Kami, Moku y Sekkai solo huyen.
 */
export const FORMAS_DEL_TEXTO: Record<string, string> = {
  // Sekiryoku: «alejándolo hasta [MCCKx4] metros».
  INAV002R: "[MCCKx4] de Empuje",
  DOKA103E: "Evasión (Kami) - Bajo tierra (Moku) - Cortina de polvo (Sekkai) - 50 de Taijutsu reflejado (Gomu)",
};

/**
 * Las formas de los Jiki, cada una con su nombre para elegirla (combate/satetsu.ts; Ivan, 23-12-2026):
 * los números son los de su línea de Efecto.
 */
export const EFECTO_CON_FORMAS: Record<string, string> = {
  // Barreras y cúpulas (combate/terreno.ts) y gases con sitio (combate/gases.ts; Ivan, 24-12-2026).
  ARAS002R: "[CCKx1] de Resistencia (Kouten) - [CCKx1] de Resistencia (Reizāmaku, barrera) - [CCKx1] de Resistencia (Reizāmaku, cubo)",
  SPBA303E: "[CCKx2] de Resistencia (Barrera) - Repara la barrera (Reparar)",
  SPMO303E: "[CCKx2] de Resistencia de la Prisión (Kongō Rōheki) - [MDESx3] de Inmovilización con [MCCKx2] de Control de Chakra (Enyō Fūsatsu)",
  KODO001R: "[MDESx2] de Radio",
  SPSA302E: "[MCCKx1] de Gas por turno - 5 de Radio - [MDESx2] de Niebla en el gas - 50 de Rango",
  SPSA303E: "[MCCKx1] de Daño por Turno (Dokubutsu Kyūnyū) - [CCKx1] de Gas por turno (Doku Kikan No Gisei)",
  // Seres (combate/seres.ts).
  // Tsūga, él solo, o Gatsūga, con el Ninken (combate/ninken.ts).
  INUZ003R: "[MFUEx2] de Velocidad (Tsūga) - [MFUEx2] de Velocidad (Gatsūga)",
  KUSA203E: "[CCKx1] de Daño del ser - [CCKx2] de Vida del ser - [MDESx1] de Reducción de Velocidad del ser",
  INGT001R: "[CCKx1] de Daño del ser - [MCCKx2] de Vida del ser",
  INMU001R: "[MFUEx2] de Daño del ser (Dos medianos) - [MFUEx3] de Daño del ser (Quiróptero Mayor)",
  INLO102E: "[CCK/4] de Daño del ser - [MDESx2] de Reducción de Velocidad y Destreza del ser",
  // Lo que no se leía (Ivan, 24-12-2026: «Si» a los doce grupos del repaso). Los números son los de su texto.
  RYOT102E: "[CCKx2] de Daño y Lesión grave",
  // El nido, en gases.ts; la flecha, con lo que suma cada par de brazos (`brazos`).
  KIDO303E: "[MCCKx10] de Radio - [MDESx3] de Telaraña por turno (Okufukai Nesuto) - [CCKx2] de Daño y Lesión grave - [MCCKx1] de más por Par de Brazos (Akuma Ryoushi Kinya)",
  CHIN101E: "[CCK/2] de Daño (Lanza) - [CCK/2] de Daño (Chorros) - [CCK/2] de Resistencia (Escudo)",
  INAR202E: "[CCKx1] de Daño - 20 de porcentaje de Chakra de más",
  INOS001R: "[CCKx1] de Daño - Derriba",
  TAJU303E: "[CCKx2] de Daño (Chou-No-Yō-Ni-Mae) - [CCKx2] de Daño - Lesión grave - [MDESx1] de Reducción de Visión (Densetsu Rendan)",
  TAJU203E: "[CCKx1] de Daño - [MCCKx5] de Radio - [CCK/2] de golpes durante el salto",
  ARAS302E: "[CCK/2] de Daño (Cinco rayos) - [CCKx2] de Daño y Lesión (Rayo Único)",
  // Quemadura: Lesión por Quemadura (normas 14), con sus turnos si los dice.
  TENR001R: "[CCK/2] de Daño - [MCCKx1] de Lesión por Quemadura",
  TENR101E: "[CCK/2] de Daño - [MCCKx1] de Lesión por Quemadura (Kaken) - [CCK/2] de Resistencia - [MCCKx1] de Lesión al atacante cuerpo a cuerpo (Kadate)",
  HIGA202E: "[CCKx1] de Daño - [MCCKx1] de Lesión por Quemadura (2 turnos)",
  TENB202E: "[CCKx1] de Daño - [MCCKx1] de Lesión por Quemadura (3 turnos)",
  KUSA102E: "[CCKx1] de Resistencia de las Cadenas (Katamaru) - [MCCKx1] de Lesión en golpes de cadena (Rensa Nenshou)",
  // Armaduras y mejoras de Esquiva (armaduras.ts, efectos-texto.ts).
  HOSH001R: "[MFUEx2] de Daño - [MFUEx2] de Resistencia",
  INSA301E: "[MDESx1] de Esquiva - [MDESx1] de Resistencia",
  INMO301E: "[MDESx2] de Esquiva - [MDESx2] de Sigilo",
  INMO303E: "[MCCKx2] de Fuerza y Resistencia (Ozaru) - [MCCKx2] de Fuerza y Resistencia - [MDESx2] de Esquiva - [MDESx2] de Sigilo (Gōruden Ozaru)",
  SPMO003R: "[MCCKx1] de Daño a golpes blancos y taijutsus (Daño) - [CCK/2] de Resistencia (Resistencia)",
  // Penalizaciones al rival.
  INTO102E: "[MDESx1] de Reducción de Velocidad - [MDESx1] de Reducción de Esquiva",
  INMO203E: "[MDESx1] de Reducción de Velocidad - [MDESx1] de Reducción de Esquiva - [MDESx1] de Reducción de Sigilo",
  INMU301E: "[MDESx1] de Reducción de Velocidad y Destreza",
  INGT201E: "[MDESx1] de Reducción de Sigilo - 2 de turnos sin poder salir",
  INSA102E: "[MDESx1] de freno en la ciénaga",
  KONJ003R: "[MDESx1] de Reducción de Velocidad",
  YOIC202E: "[MCCKx3] de Daño aumentado a otras técnicas",
  HIGA302E: "[MCCKx2] de Daño por Turno - [MCCKx3] de Daño aumentado (3 turnos)",
  // Lo que viene después.
  INAR002R: "[CCKx1] de Daño - [CCK/4] de Vida al turno siguiente - [CCK/4] de Chakra al turno siguiente",
  INLO202E: "[CCKx1] de Daño - 20 de porcentaje de Chakra de más",
  INLO002R: "[CCKx1] de Daño - [MCCKx1] de Daño por Turno 3 turnos",
  INAR203E: "[CCK/2] de Chakra Drenado por Turno - [MCCKx2] de Resistencia de la tela",
  KUJA103E: "[MCCKx2] de Chakra que absorbe",
  TENB302E: "[CCK/2] de Resistencia de la aguja - [MCCKx2] de Salud que absorbe por turno",
  SPLO301E: "[CCK/2] de Daño - [MCCKx1] de Chakra que roba (Dorobō No Hitto) - [MCCKx2] de Daño a golpes blancos - [MDESx1] de Velocidad (Rōgafūfūken)",
  // Estados que solo dice el texto (combate/alterados.ts; Ivan, 24-12-2026). Cegar es 10 de Reducción de Visión.
  ICHI303E: "[CCKx2] de Daño - 2 de Turnos de congelación (Shimei No Banpan) - [CCKx2] de Daño - 1 de Turnos de congelación (Shimei No Banpan: apodo) - [CCKx1] de Daño + [CCK/2] por cada punto de [MINT] de Ventaja, hasta [CCKx2] (Shi)",
  PAKU302E: "[MCCKx1] de Radio - 10 de Reducción de Visión (2 turnos)",
  SPSE303E: "[MDESx3] de Inmovilización 2 turnos - [MCCKx10] de Radio - [CCKx1] de Resistencia del Orbe - 10 de Reducción de Visión (3 turnos) - 2 de Turnos de sordera",
  INGT202E: "[MDESx1] de Reducción de Sigilo (5 turnos) - 4 de Turnos de sordera",
  // Interrumpen o paralizan una zona (combate/interrumpir.ts; Ivan, 25-12-2026).
  MAKI202E: "[CCK/2] de Chakra Drenado por Turno - 0 de Inmovilización",
  HIGA102E: "[CCK/2] de Daño (Katon) - [CCK/2] de Daño - 10 de Empuje (Suiton) - [CCK/2] de Daño (Fuuton) - [CCK/2] de Daño (Doton)",
  INBA302E: "1 de Brazo incapacitado 3 turnos (Brazo) - 1 de Pierna incapacitada 3 turnos (Pierna)",
  ARAS102E: "[CCK/2] de Daño - 1 de Brazo incapacitado 1 turno (Brazo) - [CCK/2] de Daño - 1 de Pierna incapacitada 1 turno (Pierna)",
  INTO103E: "3 de Turnos de espuma",
  // Kara Hasamu: «puede sostener la presa […] o lanzarla una decena de metros» (Ivan, 24-12-2026).
  TOKA002R: "[CCK/2] de Daño - 10 de Empuje - [MCCKx1] de Daño al Chocar (Lanzar) - [CCK/2] de Daño - 0 de Inmovilización (Presa)",
  JIKI002R: "[CCKx1] de Resistencia (Armadura) - [CCKx1] de Resistencia (Escudo) - [CCKx1] de Resistencia (Cúpula) - 0 de Reparación (Reparar)",
  JIKI003R: "[CCK/2] de Daño (Arma de arena) - [CCK/2] de Daño - [MCCKx1] de Proyectiles (Proyectiles de arena) - [MCCKx5] de Rango",
  JIKI301E: "[MCCKx2] de Resistencia de la Prisión - 0 de Inmovilización (Sabaku Kyū) - [MCCKx1] de Lesión (Sabaku Sōsō)",
  JIKI302E: "[CCKx1] de Daño - 0 de Inmovilización (Ryūsa Bakuryū) - [MCCKx2] de Lesión (Sabaku Taisō)",
};

/**
 * Yochu No Jutsu (KAMI102E): el veneno del aguijón «dura 2 turnos» y no dice cuánto; el
 * [MCCKx1] por turno de los demás venenos (decisión de Claude).
 */
export const EFECTO_POR_SEXO: Record<string, Record<string, string>> = {
  KAMI102E: {
    masculino: "[CCKx1] de Daño - [MCCKx1] de Daño por Turno (veneno) 2 turnos - 2 de Rango",
    femenino: "[CCK/2] de Chakra Drenado por Turno - [MCCKx5] de Radio",
  },
};

/** Mantenidas cuya línea «Daño:» también se lee: el motor sabe qué hacer con ella cada turno. */
export const DAÑO_DE_MANTENIDA = ["INSE201E", "INSE203E", "INSE303E", "INBA301E"];

/**
 * Línea «Daño:» de las técnicas de invocación, como efecto que lee el motor, o "":
 * - «[CCKx1]»: ese Daño.
 * - «[CCKx2] + [CCK/2] de daño extra» (Kame Tsufu): un solo golpe con los dos.
 * - «[CCK/2] · inmoviliza la parte mordida 1 turno» (Kame Hasami): el Daño y no puede moverse.
 * - «[CCKx1]. Inmoviliza al objetivo **2 turnos**» (Yatai Kuzushi): el Daño y queda inmovilizado.
 * - «[CCK/2] por proyectil» (Tsuba Haki): el de cada una.
 * - «embestida [CCKx1], mordisco [CCK/2]. La embestida…» (Sanhebi): dos variantes.
 * - «[CCKx1]. Si impacta en herida abierta, paraliza…» (Doku Outsu): el Daño y el paro cardíaco.
 * - «[CCK/2] por mordisco + veneno [MCCKx1] por turno» (Sen'Eijashu): el de cada mordisco.
 * - Serpientes y babosas (Ivan, 22-12-2026): Hachi Hebi, Yamata, Iryo Kage Bushin, Sansei Ame, Jūyōna
 *   Kenshutsu, Fushoku-Sei y Mugon No Namekuji (sapos-serpientes.ts y babas.ts).
 * - Murciélagos, gatos, lobos y oso (Ivan, 22-12-2026): Yogyuu, Kyūketsu Kōmori, Ninpō: Shuryō, Magen:
 *   Jinrō y Kuma Kutsemono (murcielagos.ts, cascabeles.ts, babas.ts y oso-fantasma.ts).
 * Si su texto dice que vale la mitad en un choque, se añade. Lo aplica sapos-serpientes.ts.
 * Las demás (varios ataques, veneno, condiciones) no se leen: hay que decidirlas una a una.
 */
export function efectoDeLineaDeDaño(textoTecnica: string): string {
  const linea = /\*\*Daño:\*\*\s*(.+?)\.?\s*$/m.exec(textoTecnica)?.[1];
  if (!linea) return "";
  const F = "(\\[[^\\[\\]]+\\])";
  const aplasta = new RegExp(`^${F}\\. Inmoviliza al objetivo \\*\\*(\\d+) turnos\\*\\*$`, "i").exec(linea);
  if (aplasta) return `${aplasta[1]} de Daño - ${aplasta[2]} de turnos inmovilizado`;
  const embiste = new RegExp(`^embestida ${F}, mordisco ${F}\\. La embestida ignora jutsus no físicos y hace el \\*\\*doble a estructuras\\*\\*`, "i").exec(linea);
  if (embiste) return `${embiste[1]} de Daño - doble a defensas físicas (Embestida) - ${embiste[2]} de Daño (Mordisco)`;
  const ilusion = new RegExp(`^${F} por turno · \\*\\*Reducción:\\*\\* ${F} de Velocidad al salir$`, "i").exec(linea);
  if (ilusion) return `${ilusion[1]} de Daño ilusorio por turno - ${ilusion[2]} de Velocidad perdida al salir`;
  if (linea.includes("**")) return "";
  const ocho = new RegExp(`^mordisco ${F} \\+ veneno ${F} por turno\\. En choque de jutsus cuenta como la mitad$`, "i").exec(linea);
  if (ocho) return `${ocho[1]} de Daño - ${ocho[2]} de veneno por turno - mitad en choque`;
  const yamata = new RegExp(`^embestida ${F}, mordisco (${F}), veneno ${F} por turno desde el turno siguiente$`, "i").exec(linea);
  if (yamata && yamata[1] === yamata[2]) return `${yamata[1]} de Daño - ${yamata[4]} de veneno por turno desde el turno siguiente`;
  const contacto = new RegExp(`^${F} por contacto$`, "i").exec(linea);
  if (contacto) return `${contacto[1]} de Daño`;
  const arde = new RegExp(`^${F} si se enciende \\(con cualquier Katon\\)$`, "i").exec(linea);
  if (arde) return `${arde[1]} de Daño a todos si se enciende`;
  const corroe = new RegExp(`^${F} por turno, hasta 2 turnos$`, "i").exec(linea);
  if (corroe && /corroe/.test(textoTecnica)) return `${corroe[1]} de Daño - ${corroe[1]} de corrosión el turno siguiente`;
  const gas = new RegExp(`^${F} por turno$`, "i").exec(linea);
  if (gas && /quien la respire debe extraer la toxina/i.test(textoTecnica)) return `${gas[1]} de toxina por turno a quien la respire`;
  const bocado = new RegExp(`^${F} por mordisco$`, "i").exec(linea);
  if (bocado) return `${bocado[1]} de Daño`;
  const chupa = new RegExp(`^${F} · cura al invocador la mitad del daño causado$`, "i").exec(linea);
  if (chupa) return `${chupa[1]} de Daño - la mitad cura al invocador`;
  const cepo = new RegExp(`^${F} \\+ ${F} por turno\\. Se libera con FUE ≥ el CCK del usuario −10; cada turno atrapado \\+10 al usuario$`, "i").exec(linea);
  if (cepo) return `${cepo[1]} de dentellada al pisar - ${cepo[2]} de ponzoña por turno al pisar`;
  const pesadilla = new RegExp(`^${F} de Vida y ${F} de Chakra$`, "i").exec(linea);
  if (pesadilla) return `${pesadilla[1]} de Vida perdida en la ilusión - ${pesadilla[2]} de Chakra perdido en la ilusión`;
  const oso = new RegExp(`^zarpazo ${F} \\+ ${F} por turno durante 5 turnos · mordisco ${F}$`, "i").exec(linea);
  if (oso) return `${oso[1]} de zarpazo - ${oso[2]} de desgarro por turno - ${oso[3]} de mordisco`;
  const cada = new RegExp(`^${F} por proyectil$`, "i").exec(linea);
  if (cada) return `${cada[1]} de Daño`;
  const paro = new RegExp(`^${F}\\. Si impacta en herida abierta, paraliza al objetivo .* muere por paro cardíaco al tercer turno$`, "i").exec(linea);
  if (paro) return `${paro[1]} de Daño - paro cardíaco si sangraba`;
  const venenosa = new RegExp(`^${F} por mordisco \\+ veneno ${F} por turno$`, "i").exec(linea);
  if (venenosa) return `${venenosa[1]} de Daño - ${venenosa[2]} de veneno por turno${/valen la mitad en choque de jutsus/i.test(textoTecnica) ? " - mitad en choque" : ""}`;
  if (/^\[[^\[\]]+\]$/.test(linea)) return `${linea} de Daño`;
  const extra = /^(\[[^\[\]]+\]) \+ (\[[^\[\]]+\]) de daño extra$/i.exec(linea);
  if (extra) return `${extra[1]} de Daño - ${extra[2]} de Daño`;
  const muerde = /^(\[[^\[\]]+\]) · inmoviliza la parte mordida (\d+) turnos?$/i.exec(linea);
  return muerde ? `${muerde[1]} de Daño - ${muerde[2]} de turnos sin moverse` : "";
}
