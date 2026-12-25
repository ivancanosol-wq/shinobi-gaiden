/**
 * Técnicas de aldea y generales (normas 10.2 y 10.3; tecnicas-aldeas.md y
 * tecnicas-generales.md): van sueltas, sin árbol ni mejoras de rama. Cada una
 * tiene una tabla de niveles (1 a 5) con su coste y su efecto, y variantes que
 * se eligen al aprender el nivel indicado y sustituyen el efecto base, al coste
 * del nivel con que se lanza.
 */
import { formasDeHueco } from "./combate/huecos.js";
import { conAlcance } from "./alcances.js";
import {
  calcularFormula,
  conRocoso,
  efectoElemental,
  costeConPasivas,
  efectosDe,
  leerCosteTecnica,
  sumarEfectos,
  type ArbolPasivas,
  type Atr,
  type CosteTecnica,
  type EfectoCalculado,
  type PasivaAplicada,
} from "./pasivas.js";

export interface NivelSuelta {
  nivel: number;
  coste: CosteTecnica;
  efecto: string;
}

export interface VarianteSuelta {
  nombre: string;
  /** Nivel desde el que se puede elegir. */
  desde: number;
  efecto: string;
}

export interface TecnicaSueltaDoc {
  id: string;
  nombre: string;
  /** «Yin» o «Yang». */
  naturaleza: string;
  /** «Ninjutsu», «Genjutsu», «Taijutsu»… */
  tipo: string;
  nivelMaximo: number;
  niveles: NivelSuelta[];
  variantes: VarianteSuelta[];
  /** Rasgo «Arrojadiza» en su cabecera: en todos los niveles. Si no, lo lleva el texto del nivel o de la variante. */
  arrojadiza?: boolean;
}

const ARROJADIZA = /\barrojadiza\b/i;

/** Lee una técnica suelta del texto de su sección («- **Rasengan** (Yang · Ninjutsu · Nivel máximo 5 · KONNIN)»). */
export function leerTecnicaSuelta(texto: string): TecnicaSueltaDoc | null {
  const cab = /^-\s+\*\*(.+?)\*\*\s*\(([^)]*)\)/m.exec(texto);
  if (!cab) return null;
  const partes = cab[2]!.split("·").map((p) => p.trim());
  const id = partes.find((p) => /^[A-Z]{4,8}$/.test(p));
  if (!id) return null;
  const nivelMaximo = Number(/Nivel máximo (\d)/i.exec(cab[2]!)?.[1]) || 5;
  const niveles: NivelSuelta[] = [];
  for (const l of texto.split(/\r?\n/)) {
    const m = /^\s*\|\s*(\d)\s*\|\s*([^|]+?)\s*\|\s*(.+?)\s*\|\s*$/.exec(l);
    if (m) niveles.push({ nivel: Number(m[1]), coste: leerCosteTecnica(m[2]!), efecto: m[3]! });
  }
  const variantes: VarianteSuelta[] = [];
  for (const l of texto.split(/\r?\n/)) {
    const m = /^\s*-\s+\*\*(.+?)\*\*\s*\(desde nivel (\d)\):\s*(.+)$/i.exec(l);
    if (m) variantes.push({ nombre: m[1]!.trim(), desde: Number(m[2]), efecto: m[3]!.trim() });
  }
  return { id, nombre: cab[1]!.trim(), naturaleza: partes[0] ?? "", tipo: partes[1] ?? "", nivelMaximo, niveles, variantes, ...(partes.some((p) => ARROJADIZA.test(p)) ? { arrojadiza: true } : {}) };
}

/** Colas tras «[X] de Daño» que solo dicen cómo o dónde pega: el daño va entero y lo demás se queda como texto. */
const COLA_NARRADA =
  /^(en (línea|toda el área|filo de \d+ m|\d+ m)|a \d+ m|repartido|al (primero|desmoronarse)|al envolver, atravesar o golpear|que atraviesa|y sangrado de \d+ turnos|, empuja)(?=[\s,.]|$)/i;

/**
 * El daño de estas técnicas viene dentro de una frase; aquí se pasa a las formas que ya lee
 * el motor (patrones de pasivas.ts y combate/preparar.ts; Ivan, 22-12-2026: «mira si coincide
 * con algún patrón o pregúntame si no»). Devuelve las partes: las que llevan número y las narradas.
 */
function comoPatron(parte: string): string[] {
  // Go-Banme a nivel 2: patrón 13.
  const devuelve = /^Contraataque: devuelve (\[[^\]]+\] de Daño)$/i.exec(parte);
  if (devuelve) return [`${devuelve[1]} (Contraataque)`];
  // Patrón 12, bono a otros golpes: a un arma (Hien, Shinkūjin), al siguiente golpe (Kajūgan) o al siguiente Doton (Chōkajūgan).
  const bono = /^(.*?):?\s*\+(\[[^\]]+\] de Daño)\b(.*)$/i.exec(parte);
  if (bono) {
    const [, antes, x, cola] = bono as unknown as [string, string, string, string];
    if (/\barma\b/i.test(antes + cola)) return [`${x} a armas`, antes];
    if (/\bgolpe del usuario\b/i.test(cola)) return [`${x} al siguiente golpe`, antes];
    if (/\bjutsu Doton\b/i.test(antes)) return [`${x} al siguiente Doton`, antes];
    return [parte];
  }
  // Koukiaru Taiyou a nivel 2 (combate/aldea.ts): «Anillo de fuego: una llamarada por turno de [X] de Daño».
  const llamarada = /^(.*?):\s*(una llamarada por turno) de (\[[^\]]+\] de Daño)$/i.exec(parte);
  if (llamarada) return [llamarada[3]!, llamarada[2]!, llamarada[1]!];
  // Ketsueki Onsen (KIRKAT): «Daño por Turno: [X]»; a nivel 3, ese mismo daño y Aturdido los tres turnos (Ivan, 24-12-2026).
  const quema = /^Daño por Turno:? (\[[^\]]+\])( y desmayo posible)?$/i.exec(parte);
  if (quema) return [`${quema[1]} de Daño por Turno`, (quema[2] ?? "").replace(/^ y /, "")];
  if (/^Tres turnos seguidos: el objetivo queda Aturdido por el dolor$/i.test(parte)) return ["[CCK/2] de Daño por Turno", "Aturdido 3 turnos"];
  // Tenkkenro a nivel 2: sin moverse el turno siguiente (Ivan, 23-12-2026).
  if (/^Arena de \d+ m: Restricción o Inmovilización de 1 turno$/i.test(parte)) return ["Inmovilización de 3 segundos", parte];
  // Gōmon O Otosu (Kiri) y Sandāgoddosutoraiku a nivel 4 (Ivan, 25-12-2026); a nivel 5, Gōmon llega al cuello (ilusiones.ts).
  if (/^Aura asesina con la mirada: parálisis de cintura para abajo 4 segundos/i.test(parte)) return ["Inmovilización de 4 segundos", parte];
  if (/^Inmovilización de 1 turno si no se interrumpe$/i.test(parte)) return ["Inmovilización de 3 segundos", parte];
  // Kōtei No Ikari (combate/aldea.ts): «Pulso de 30 m: [X] al primero, mitad al segundo».
  const pulso = /^(.*?):\s*(\[[^\]]+\]) (al primero, mitad al segundo.*)$/i.exec(parte);
  if (pulso) return [`${pulso[2]} de Daño`, pulso[3]!, pulso[1]!];
  // Tsuya Akari («Destello que ciega 2 segundos a 4 m») y Futtosui («cegera de 3 segundos»): ciegan un turno (alterados.ts).
  if (/^(Destello que ciega|cegera de) \d+ segundos\b/i.test(parte)) return ["10 de Reducción de Visión (2 turnos)", parte];
  // Shinshoku (IWAFUU): «Daño [CCKx1]» a nivel 3 y «Nube de polvo mayor y [CCKx1,5] de Daño» a nivel 5 (la nube, polvo.ts).
  const alReves = /^Daño (\[[^\]]+\])$/i.exec(parte);
  if (alReves) return [`${alReves[1]} de Daño`];
  const polvo = /^(Nube de polvo mayor) y (\[[^\]]+\] de Daño)$/i.exec(parte);
  if (polvo) return [polvo[2]!, polvo[1]!];
  // Elegida la inmovilización en «Daño o Inmovilización de 2 segundos».
  const quieto = /^(.*?):\s*(Inmovilización de \d+ segundos)$/i.exec(parte);
  if (quieto) return [quieto[2]!, quieto[1]!];
  // Patrón 4, por golpe: «Hasta 5 shuriken de agua: [X] de Daño cada uno» (cuántos, golpesDe).
  const cada = /^(.*?)[:,]?\s*(\[[^\]]+\] de Daño) cada un[oa]\b/i.exec(parte);
  if (cada) return [cada[2]!, cada[1]!];
  // «Onda de agua en cono de 60°: [X] de Daño»: lo de delante describe; el efecto va detrás de los dos puntos.
  const m = /^([^[\]]+):\s+(\[.+)$/.exec(parte);
  const antes = m ? [m[1]!] : [];
  const resto = m ? m[2]! : parte;
  const d = /^(\[[^\]]+\]) de Daño(?:\s*|(?=,))(.*)$/i.exec(resto);
  if (!d) return [resto, ...antes];
  const [, x, cola] = d as unknown as [string, string, string];
  // Patrón 1, etiqueta con su descripción: «[X] de Daño (Gōenkyū): bola de 10 m».
  const etiqueta = /^\([^()]*\):\s*(.+)$/.exec(cola);
  if (etiqueta) return [`${x} de Daño`, etiqueta[1]!, ...antes];
  // «Daño y Daño por Turno (durante 2 turnos)»: el mismo valor a los dos, como «Daño y Sangrado» (patrón 5).
  const turno = /^y Daño por Turno( durante \d+ turnos)?$/i.exec(cola);
  if (turno) return [`${x} de Daño`, `${x} de Daño por Turno${turno[1] ?? ""}`, ...antes];
  // Shinkū Renpa: «y sangrado de 2 turnos», sin decir cuánto: como el del Hari Jigoku (propuesto a Ivan, 23-12-2026).
  const sangra = /^y sangrado de (\d+ turnos)$/i.exec(cola);
  if (sangra) return [`${x} de Daño`, `[MCCKx1] de Sangrado ${sangra[1]}`, ...antes];
  if (COLA_NARRADA.test(cola)) return [`${x} de Daño`, cola.replace(/^,\s*/, ""), ...antes];
  return [resto, ...antes];
}

const NUMEROS: Record<string, number> = { dos: 2, ambas: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6 };

/** Golpes de «Hasta 5 shuriken…: [X] de Daño cada uno»: el número que va antes del daño. «Desde ambas manos», uno por mano. */
export function golpesDe(efecto: string): number | null {
  const antes = /^(.*?)\[[^\]]+\] de Daño cada un[oa]\b/i.exec(efecto)?.[1];
  const cifra = antes?.match(/\d+(?! m\b)/g)?.at(-1);
  if (cifra) return Number(cifra);
  const palabra = antes?.toLowerCase().match(/\b(ambas|dos|tres|cuatro|cinco|seis)\b/)?.[0];
  return palabra ? NUMEROS[palabra]! : null;
}

/** «[X] de Daño o Inmovilización de 2 segundos»: se elige uno al lanzarla (patrón 6). */
const DAÑO_O = /(\[[^\]]+\] de Daño) o (Inmovilización de \d+ segundos)/i;

/** Efectos de una frase de la tabla («[CCK/2] de Daño; lanza al objetivo 10 m»), con los números del usuario. */
export function efectosSuelta(efecto: string, atr: Atr, nivel: number): EfectoCalculado[] {
  return sumarEfectos(
    efecto
      // «[X] de Daño; Lesión grave» es lo mismo que «[X] de Daño y Lesión grave» (patrón 5).
      .replace(/(\] de Daño); (Lesión grave|sangrado|Daño por Turno)(?=\s*(;|\.?$))/gi, "$1 y $2")
      // Fūjin No Ibuki: «se revela como ilusión al tercer turno»: dura tres.
      .replace(/(de Reducción de Velocidad)(?=; se revela como ilusión al tercer turno)/i, "$1 (3 turnos)")
      // Las reducciones, como las lee el motor: «(2 turnos)», y «al rival» sobra.
      .replace(/(de Reducción de \p{L}+)(?: (\d+ turnos?)(?=\s*(?:;|\.?$))| al rival)/giu, (_, r: string, n?: string) => (n ? `${r} (${n})` : r))
      .split(/;\s*/)
      .map((p) => p.trim().replace(/\.$/, ""))
      .filter(Boolean)
      .flatMap(comoPatron)
      .filter(Boolean)
      .map((p) => {
        // Un número ya hecho: «10 de Reducción de Visión (2 turnos)».
        const fijo = /^(\d+) (de Reducción de .+)$/i.exec(p);
        return fijo ? [{ valor: Number(fijo[1]), tipo: fijo[2]! }] : p.includes("[") ? efectosDe(p, atr, nivel) : [{ valor: null, tipo: p }];
      }),
  );
}

/** Con qué nombre busca su alcance una técnica suelta (alcances.ts): su variante o su nivel. */
export const formaDeSuelta = (variante: string | null | undefined, nivel: number): string => variante ?? `nivel ${nivel}`;

/** «6 balas…: [CCK/2] de Daño total» (Shinkūgyoku), «Daño repartido» (Suiryū Rendan): es el daño de todas; entre varios blancos se divide (patrón 2). */
export const esDañoTotal = (t: TecnicaSueltaDoc, nivel: number, variante: string | null): boolean =>
  /\] de Daño (total|repartido)\b/i.test((variante ? t.variantes.find((v) => v.nombre === variante)?.efecto : t.niveles.find((n) => n.nivel === nivel)?.efecto) ?? "");

export interface UsoSuelta {
  chakra: number;
  sinPasivas: number;
  pasivas: PasivaAplicada[];
  nivel: number;
  efectos: EfectoCalculado[];
  /** Coste por turno si se mantiene (la variante puede traer el suyo). */
  porTurno: number | null;
  variante: string | null;
  /** Lanza proyectiles físicos: las barreras contra armas lo paran como un arma arrojada. */
  arrojadiza?: boolean;
  /** «Cada uno»: cuántos golpes manda, cada uno con su defensa (patrón 4). */
  golpes?: number;
}

/**
 * Usar una técnica suelta (normas 10.2 y 10.3): el usuario la lanza al nivel
 * que quiera hasta el que tiene, sin pasar del tope por su nivel (normas 10).
 * Con una variante elegida, su efecto sustituye al del nivel, al mismo coste.
 * Las pasivas de Yin y Yang descuentan como en el resto de técnicas.
 */
export function usoTecnicaSuelta(
  t: TecnicaSueltaDoc,
  pedido: { nivel: number; variante?: string | null },
  tiene: { nivel: number; variantes?: string[] } | null,
  atr: Atr,
  arboles: ArbolPasivas[] = [],
  tope = 5,
): UsoSuelta | { motivo: string } {
  const nivel = pedido.nivel;
  if (!Number.isInteger(nivel) || nivel < 1 || nivel > t.nivelMaximo) return { motivo: `«${t.nombre}» va del nivel 1 al ${t.nivelMaximo}.` };
  if (tiene && nivel > tiene.nivel) return { motivo: `Tiene «${t.nombre}» a nivel ${tiene.nivel}: no puede lanzarla a nivel ${nivel} (normas 10.2).` };
  if (nivel > tope) return { motivo: `A su nivel una técnica llega como mucho a nivel ${tope} (normas 10).` };
  const fila = t.niveles.find((n) => n.nivel === nivel);
  if (!fila) return { motivo: `No encuentro el nivel ${nivel} de «${t.nombre}» en los documentos.` };
  let efecto = fila.efecto;
  let porTurno = fila.coste.porTurno;
  let variante: string | null = null;
  // «Daño o Inmovilización»: «Inmovilización» sola o detrás de la variante, «Chakra No Hari (Inmovilización)». Si no lo dice, Daño.
  const eleccion = /^(.*?)\s*\(?(Daño|Inmovilización)\)?$/i.exec(pedido.variante?.trim() ?? "");
  const pedida = eleccion ? eleccion[1]! : pedido.variante;
  // Chidōkaku (Kajūgan a nivel 5): elevación, agujero o grieta (combate/huecos.ts).
  const formas = formasDeHueco(t.id, [], nivel);
  const forma = formas.find((x) => x.toLowerCase() === (pedida ?? formas[0]!).toLowerCase());
  if (forma) variante = forma;
  else if (pedida) {
    const v = t.variantes.find((x) => x.nombre.toLowerCase() === pedida.toLowerCase());
    if (!v) return { motivo: `«${t.nombre}» no tiene la variante «${pedida}». Tiene: ${t.variantes.map((x) => x.nombre).join(', ') || 'ninguna'}.` };
    if (tiene && !(tiene.variantes ?? []).some((x) => x.toLowerCase() === v.nombre.toLowerCase())) {
      return { motivo: `No ha aprendido la variante «${v.nombre}» (se elige al aprender el nivel ${v.desde}).` };
    }
    if (nivel < v.desde) return { motivo: `La variante «${v.nombre}» es desde nivel ${v.desde}.` };
    efecto = v.efecto;
    variante = v.nombre;
    const pt = /\((\d+) de Chakra por turno\)/i.exec(v.efecto);
    if (pt) porTurno = Number(pt[1]);
  }
  if (eleccion && !DAÑO_O.test(efecto)) return { motivo: `«${t.nombre}» no da a elegir entre Daño e Inmovilización así lanzada.` };
  efecto = efecto.replace(DAÑO_O, /^i/i.test(eleccion?.[2] ?? "") ? "$2" : "$1");
  // Ketsueki Onsen: los niveles 4 y 5 siguen aturdiendo como el 3 (decisión de Claude).
  if (t.id === "KIRKAT" && nivel > 3 && !variante) efecto = `${efecto.replace(/\.$/, "")}; Aturdido 3 turnos`;
  const golpes = golpesDe(efecto);
  const coste = costeConPasivas({ naturaleza: t.naturaleza, coste: fila.coste }, "activar", arboles);
  if ("motivo" in coste) return coste;
  const deTabla = efectosSuelta(efecto, atr, nivel);
  const propios = conAlcance(t.id, formaDeSuelta(variante, nivel), deTabla, deTabla, (f) => calcularFormula(f, atr));
  // Normas 12: el macro-efecto de su elemento, como cualquier jutsu de esa naturaleza.
  return { ...coste, nivel, efectos: [...conRocoso(t.naturaleza, propios, atr), ...efectoElemental(t.naturaleza, propios, atr)], porTurno, variante, ...(golpes ? { golpes } : {}), ...(t.arrojadiza || ARROJADIZA.test(efecto) ? { arrojadiza: true } : {}) };
}
