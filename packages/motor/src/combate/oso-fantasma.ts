/**
 * Combate: Kuchiyose: Kuma Kutsemono (INOS102E; Ivan, 22-12-2026). El espíritu de un Oso Negro Sabio
 * lucha como una invocación normal: gasta las acciones de quien lo invoca. Su texto no da números de
 * Vida ni de cuerpo: los del oso mediano de su tabla, que mide 2 m y ataca con zarpazo y mordisco
 * (decisión de Claude). Sin mantenimiento: sigue hasta caer, hasta que lo desinvoquen o hasta el final.
 * Fantasmal: no le afectan genjutsus, Taijutsu ni armas, salvo las que llevan chakra (con elemento o
 * con sello explosivo); el ninjutsu, sí.
 */
import type { Combate, Participante, TecnicaLanzada } from "./base.js";
import { ID_INVOCACION, quitarInvocacion } from "./invocaciones.js";
import { normal, nuevoParticipante, valorDe } from "./preparar.js";
import { elementoLanzada, esBukijutsu } from "./resistencias.js";
import { encimaDe } from "./ruta.js";

const KUTSEMONO = "INOS102E";
/** Oso mediano de tecnicas-invocaciones.md: 40 % de la Vida del invocador, −1 de Velocidad y −1 de Sigilo. */
const MEDIANO = { vida: 0.4, velocidad: -1, sigilo: -1 };
const TURNOS_DESGARRO = 5;

export function invocarOsoFantasma(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  if (!c || t.id !== KUTSEMONO) return [];
  const previo = c.participantes.find((x) => x.invocacion?.fantasma && x.invocador === p.nombre);
  if (previo) quitarInvocacion(c, previo);
  const libre = !c.participantes.some((x) => x.nombre === "Oso Fantasma");
  const nombre = libre ? "Oso Fantasma" : `Oso Fantasma (${p.nombre})`;
  const oso = nuevoParticipante({
    nombre,
    atributos: p.atributos,
    cuerpo: { ...p.cuerpo, velocidad: Math.max(1, p.cuerpo.velocidad + MEDIANO.velocidad), sigilo: Math.max(1, p.cuerpo.sigilo + MEDIANO.sigilo) },
  });
  oso.vida = oso.vidaMax = Math.floor(p.vidaMax * MEDIANO.vida);
  oso.chakra = oso.chakraMax = 0;
  oso.invocador = p.nombre;
  const extra = valorDe(t.efectos, /^de dano$/);
  t.efectos = t.efectos.filter((e) => !/^de da[nñ]o$/i.test(e.tipo.trim()));
  const zarpazo = valorDe(t.efectos, /^de zarpazo$/) + extra;
  const desgarro = valorDe(t.efectos, /^de desgarro por turno$/);
  const mordisco = valorDe(t.efectos, /^de mordisco$/) + extra;
  oso.invocacion = {
    familia: "Osos",
    tamano: null,
    fantasma: true,
    golpe: [{ valor: zarpazo, tipo: "de Daño" }, { valor: desgarro, tipo: `de Daño por Turno (${TURNOS_DESGARRO} turnos)` }],
    mordisco: [{ valor: mordisco, tipo: "de Daño" }],
    arboles: [],
  };
  if (p.pos) oso.pos = encimaDe(c.mapa?.elementos ?? [], { x: p.pos.x + 1, y: p.pos.y });
  p.mantenidas.push({ id: ID_INVOCACION(nombre), nombre: `Invocación: ${nombre}`, porTurno: 0 });
  c.participantes.push(oso);
  return [`${nombre} entra en el combate en el bando de ${p.nombre}: ${oso.vida} PV. Con invocacion, «atacar» es el zarpazo (${zarpazo} y ${desgarro} por turno ${TURNOS_DESGARRO} turnos) y «mordisco», ${mordisco}; gasta una acción de ${p.nombre}. No le afectan genjutsus, Taijutsu ni armas sin chakra`];
}

/** Lo que no le hace nada a un espíritu. */
export function atraviesaAlFantasma(p: Participante, t: TecnicaLanzada): boolean {
  if (!p.invocacion?.fantasma) return false;
  const n = normal(t.naturaleza);
  if (/genjutsu/.test(n)) return true;
  return (/taijutsu/.test(n) || esBukijutsu(t)) && !elementoLanzada(t) && !t.explosivo;
}
