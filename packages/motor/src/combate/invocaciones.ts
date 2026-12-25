/** Combate: invocaciones (parte de combate.ts, dividido por mecánica el 19-12-2026). */
import { encimaDe } from "./ruta.js";
import type { ModoArma } from "../armas.js";
import { TECNICAS_QUE_CORTAN, VARIANTE_QUE_CORTA } from "../cortes.js";
import { calcularChakra, calcularVida, modificador, type Atributos, type Cuerpo } from "../atributos.js";
import { tirarDado, type Aleatorio } from "../dados.js";
import { calcularFormula, efectosDe, type Atr, type EfectoCalculado } from "../pasivas.js";
import { reglaEspecialidad, type CondicionEsp, type ReglaEspecialidad } from "../especialidades.js";
import type { DatosInvocacion, InvocacionCalculada, FichaJefe } from "../invocaciones.js";
import { gastarAccion } from "./acciones.js";
import { clonesCaidos, nubeDeClon } from "./clones.js";
import { presaDe } from "./agarres.js";
import { estaInconsciente, liberar } from "./ataque.js";
import { alQuitarSer, motivoGigantes, ordenarASer } from "./seres.js";
import { type Combate, type Participante } from "./base.js";
import { abrazoDe, atributosEnCombate, buscarParticipante, cambiarTamano, motivoInmovilizado, normal, nuevoParticipante } from "./preparar.js";
import { motivoCargando } from "./sapos-serpientes.js";
import { BUNRETSU, juntarCuerpos } from "./copias.js";
import { entregarNatural, pagarChakra } from "./senjutsu.js";
import { METROS_DE_GIGANTE } from "./gigante.js";
import { familiaQueVuela, ponerVolando, quitarVolando } from "./vuelo.js";
// ---------------------------------------------------------------------------
// Invocaciones (tecnicas-invocaciones.md; decisión de Ivan, 14-12-2026)
// ---------------------------------------------------------------------------

export const ID_INVOCACION = (nombre: string) => `INVOCACION:${nombre.toLowerCase()}`;

/** De quién es: el invocador si es una invocación (bando y quién la maneja). */
export function quienPaga(c: Combate, p: Participante): Participante {
  return (p.invocador && buscarParticipante(c, p.invocador)) || p;
}

/**
 * Quien gasta las acciones y el Chakra (Ivan, 21-12-2026): la invocación normal sale de una técnica
 * del usuario, así que gasta las acciones y el Chakra del usuario; el jefe tiene su ficha, su
 * Chakra, sus 3 acciones y su Vida.
 */
/** Los jefes y los guerreros de Shishi Dojo (Ivan, 23-12-2026) gastan lo suyo. */
export const reservaPropia = (p: Participante) => !!p.invocacion?.jefe || !!p.invocacion?.acciones;
export function quienGasta(c: Combate, p: Participante): Participante {
  return reservaPropia(p) ? p : quienPaga(c, p);
}

/**
 * Invoca: el invocador gasta una acción y el coste de invocación, y paga el
 * mantenimiento cada turno (como una técnica mantenida). Normales con la tabla
 * de su familia; jefes con su ficha (atributos, Vida, Chakra y acciones propios; Ivan, 21-12-2026).
 */
export function invocar(
  c: Combate,
  nombreInvocador: string,
  nombre: string,
  datos: { normal: InvocacionCalculada } | { jefe: FichaJefe; familia: string; coste: number; porTurno: number; golpe?: EfectoCalculado[]; especialidades?: string[] },
  opciones: { sinAccion?: boolean } = {},
): { resumen: string; invocacion: Participante } | { motivo: string } {
  const inv = buscarParticipante(c, nombreInvocador);
  if (!inv) return { motivo: `«${nombreInvocador}» no está en el combate.` };
  const gigantes = motivoGigantes(c, inv);
  if (gigantes) return { motivo: gigantes };
  if (inv.invocador) return { motivo: "Una invocación no invoca." };
  if (buscarParticipante(c, nombre)) return { motivo: `Ya hay alguien llamado «${nombre}» en el combate.` };
  const inm = motivoInmovilizado(inv) ?? motivoCargando(inv);
  if (inm) return { motivo: inm };
  if (!opciones.sinAccion) {
    const m = gastarAccion(inv);
    if (m) return { motivo: m };
  }
  let p: Participante;
  let coste: number;
  let porTurno: number;
  if ("normal" in datos) {
    const n = datos.normal;
    p = nuevoParticipante({ nombre, atributos: inv.atributos, cuerpo: n.cuerpo });
    p.vidaMax = n.vidaMax;
    p.vida = n.vidaMax;
    if (n.resistencia > 0) p.escudo = n.resistencia;
    p.invocacion = n.datos;
    coste = n.coste;
    porTurno = n.porTurno;
  } else {
    p = nuevoParticipante({ nombre, atributos: datos.jefe.atributos, cuerpo: datos.jefe.cuerpo, ...(datos.especialidades ? { especialidades: datos.especialidades } : {}) });
    p.invocacion = { familia: datos.familia, tamano: null, jefe: datos.jefe.nombre, arboles: datos.jefe.arboles, ...(datos.golpe?.length ? { golpe: datos.golpe } : {}), ...(/\bAbrazo\b/.test(datos.jefe.propias) ? { abrazo: true } : {}) };
    coste = datos.coste;
    porTurno = datos.porTurno;
  }
  // La normal usa el Chakra del invocador; el jefe tiene el suyo, el de su ficha (Ivan, 21-12-2026).
  if (!p.invocacion.jefe) {
    p.chakra = 0;
    p.chakraMax = 0;
  }
  p.invocador = inv.nombre;
  if ("jefe" in datos && (datos.jefe.altura ?? 0) >= METROS_DE_GIGANTE) {
    cambiarTamano(p, "gigante");
    p.altura = datos.jefe.altura!;
  }
  if (familiaQueVuela(p.invocacion.familia)) {
    p.invocacion.vuela = true;
    // «El grande puede llevar al invocador».
    if (p.invocacion.tamano === "grande") ponerVolando(inv, { origen: ID_INVOCACION(nombre), tecnica: nombre, dueño: inv.nombre });
  }
  // Aparece junto a quien la invoca (a 1 m); el narrador la recoloca con escenario si hace falta.
  if (inv.pos) p.pos = encimaDe(c.mapa?.elementos ?? [], { x: inv.pos.x + 1, y: inv.pos.y });
  pagarChakra(inv, coste);
  inv.mantenidas.push({ id: ID_INVOCACION(nombre), nombre: `Invocación: ${nombre}`, porTurno });
  c.participantes.push(p);
  const tam = p.invocacion.jefe ? "jefe, con su ficha" : p.invocacion.tamano;
  return {
    invocacion: p,
    resumen: `${inv.nombre} invoca a ${nombre} (${p.invocacion.familia}, ${tam}): ${p.vida} PV${p.tamano === "gigante" ? ", Gigante" : ""}${p.escudo ? `, Resistencia ${p.escudo}` : ""}, Velocidad ${p.cuerpoActual.velocidad}, Sigilo ${p.cuerpoActual.sigilo}. Cuesta ${coste} de Chakra y ${porTurno} por turno (${inv.chakra} / ${inv.chakraMax}).`,
  };
}

/**
 * La invocación normal ataca con el golpe de su tamaño (tabla de su familia):
 * gasta una acción del invocador y queda lista para resolver_ataque. No es un
 * jutsu: sin cooldown ni Chakra.
 */
export function golpeDeInvocacion(c: Combate, nombre: string, ataque: "golpe" | "mordisco" = "golpe"): { resumen: string } | { motivo: string } {
  const p = buscarParticipante(c, nombre);
  if (!p?.invocacion) return { motivo: `«${nombre}» no es una invocación del combate.` };
  if (p.invocacion.ser) return ordenarASer(c, nombre);
  const golpe = p.invocacion[ataque];
  if (ataque === "mordisco" && !golpe) return { motivo: `${p.nombre} no tiene un mordisco aparte: usa «atacar».` };
  if (!golpe?.length) return { motivo: `${p.nombre} lucha con su ficha: sus ataques son sus técnicas (tecnica_npc).` };
  const inm = motivoInmovilizado(p);
  if (inm) return { motivo: inm };
  const m = gastarAccion(quienGasta(c, p));
  if (m) return { motivo: m };
  p.ultima = { id: `GOLPE:${p.invocacion.familia}`, nombre: `${ataque === "mordisco" ? "Mordisco" : "Golpe"} de ${p.nombre}`, naturaleza: "Taijutsu", nivel: 1, efectos: golpe.map((e) => ({ ...e })) };
  const txt = golpe.map((e) => `${e.valor} ${e.tipo}`).join(", ");
  return { resumen: `${p.nombre} ataca: ${txt}. Resuélvelo con resolver_ataque.` };
}

/** Tortugas: la acción Caparazón suma su Resistencia (tabla y «Caparazón grueso»). */
export function caparazonDeInvocacion(c: Combate, nombre: string): { resumen: string } | { motivo: string } {
  const p = buscarParticipante(c, nombre);
  if (!p?.invocacion?.caparazon) return { motivo: `«${nombre}» no tiene caparazón.` };
  const m = gastarAccion(quienGasta(c, p));
  if (m) return { motivo: m };
  p.escudo = (p.escudo ?? 0) + p.invocacion.caparazon;
  return { resumen: `${p.nombre} se mete en su caparazón: Resistencia ${p.escudo}.` };
}

/**
 * Abrazo de Hebi Hime (su ficha, personajes-del-mundo.md; tecnicas-invocaciones.md INSE103E;
 * Ivan, 16-12-2026: al motor): agarra a un objetivo a menos de 2 m y lo muerde con [CCKx1]
 * (una vez). Se resuelve con resolver_ataque: si llega, queda atrapado; cada intento de
 * liberarse es su Fuerza (+10 por turno) contra el Control de Chakra de ella, y si no se
 * libera en 2 turnos cae inconsciente por asfixia.
 */
export function abrazoDeInvocacion(c: Combate, nombre: string): { resumen: string } | { motivo: string } {
  const p = buscarParticipante(c, nombre);
  if (!p?.invocacion?.abrazo) return { motivo: `«${nombre}» no tiene el Abrazo en su ficha.` };
  const inm = motivoInmovilizado(p);
  if (inm) return { motivo: inm };
  if (c.participantes.some((x) => abrazoDe(x)?.tecnica === p.nombre)) return { motivo: `${p.nombre} ya tiene a alguien atrapado en su Abrazo.` };
  const m = gastarAccion(quienGasta(c, p));
  if (m) return { motivo: m };
  const mordisco = atributosEnCombate(p).CCK;
  p.ultima = { id: `ABRAZO:${p.nombre}`, nombre: `Abrazo de ${p.nombre}`, naturaleza: "Taijutsu", nivel: 1, efectos: [{ valor: mordisco, tipo: "de Daño" }, { valor: 1, tipo: "de Abrazo" }] };
  return { resumen: `${p.nombre} abraza y muerde: ${mordisco} de Daño y queda atrapado si le llega. Resuélvelo con resolver_ataque (objetivo a menos de 2 m).` };
}

/** Desinvoca por decisión del invocador. */
export function desinvocar(c: Combate, nombre: string): { resumen: string } | { motivo: string } {
  const p = buscarParticipante(c, nombre);
  if (!p?.invocador) return { motivo: `«${nombre}» no es una invocación del combate.` };
  if (p.invocacion?.ninken) return { motivo: `${p.nombre} es un Ninken, no una invocación: no se desinvoca.` };
  const deja = quitarInvocacion(c, p);
  return { resumen: p.invocacion?.clon ? (p.invocacion.clon.id === BUNRETSU ? deja! : [`${p.nombre} se deshace.`, deja].filter(Boolean).join(" ")) : `${p.nombre} se desinvoca y vuelve con los suyos.` };
}

/** Devuelve lo que gana su dueño al irse, si gana algo. */
export function quitarInvocacion(c: Combate, p: Participante): string | null {
  c.participantes = c.participantes.filter((x) => x !== p);
  nubeDeClon(c, p);
  const inv = p.invocador ? buscarParticipante(c, p.invocador) : undefined;
  if (inv) {
    inv.mantenidas = inv.mantenidas.filter((m) => m.id !== ID_INVOCACION(p.nombre));
    quitarVolando(inv, ID_INVOCACION(p.nombre));
  }
  // A quien tuviera agarrado (agarres.ts), lo suelta.
  for (const x of c.participantes) if (presaDe(x)?.lanzador === p.nombre) liberar(x);
  alQuitarSer(c, p, inv);
  return juntarCuerpos(p, inv) ?? entregarNatural(p, inv);
}

/** Se desinvocan a 0 de Vida o cuando el invocador ya no las mantiene (sin Chakra, inconsciente o fuera). */
export function retirarInvocaciones(c: Combate): string[] {
  const avisos: string[] = clonesCaidos(c);
  // El Ninken no es una invocación: ni desaparece al caer ni cuando cae su dueño (ninken.ts).
  for (const p of c.participantes.filter((x) => x.invocador && !x.invocacion?.ninken)) {
    const inv = buscarParticipante(c, p.invocador!);
    const mantenida = inv?.mantenidas.some((m) => m.id === ID_INVOCACION(p.nombre));
    if (p.vida <= 0) avisos.push(`${p.nombre} ${p.invocacion?.ser ? "se deshace" : "llega a 0 de Vida y se desinvoca"}.`);
    else if (!inv || !mantenida || estaInconsciente(inv)) avisos.push(`${p.nombre} ${p.invocacion?.clon ? "se deshace" : "se desinvoca"}: ${p.invocador} ya no puede mantener${p.invocacion?.clon ? "lo" : "la"}.`);
    else continue;
    const deja = quitarInvocacion(c, p);
    if (deja) avisos.push(deja);
  }
  return avisos;
}
