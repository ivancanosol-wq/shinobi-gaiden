/**
 * Postura Defensiva (DEFE101B; Ivan, 25-12-2026): gasta 1 acción (Ivan, 26-12-2026) y dura el turno en que se activa,
 * desde el segundo en que se activa (Ivan, 1-1-2027: «En el orden que escribo»). Contra cada ataque usa sola la Esquiva básica, sin mejoras; si no puede
 * esquivarlo o ya no le queda potencial, activa el Bloqueo. De lo que no ha visto venir no defiende. No gasta acciones ni movimiento, así que
 * quien declara el primero también puede reaccionar.
 *
 * Decisiones de Claude: la Esquiva y el Bloqueo cuestan su Chakra normal, y no se activan si dejarían
 * sin Chakra a quien se defiende; el motor elige dónde aparta a quien esquiva; inmovilizado, no
 * defiende; tampoco en el segundo en que regenera Chakra; un genjutsu se resiste, como siempre.
 */
import { esquivarConLosSuyos } from "./imitar.js";
import type { Defensa, ResultadoAtaque } from "./ataque.js";
import { estaInconsciente } from "./ataque.js";
import { ID_BLOQUEO, ID_ESQUIVA, ID_POSTURA, type Combate, type Participante, type Pendiente } from "./base.js";
import { noLoVeVenir } from "./comparativas.js";
import { motivoConcentrado } from "./concentrado.js";
import { ponerEsquiva, quitarEsquiva } from "./defensas.js";
import { motivoTamanoDeNinken } from "./ninken.js";
import { esquivaEnElSitio, movimientosMaximos, noSale, regenerando, segundosHasta } from "./plan.js";
import { distanciaEntre, metrosPorSegundo, motivoNoSeMueve, mover } from "./posiciones.js";
import { atributosEnCombate, buscarParticipante, motivoInmovilizado, posturaVale, resistenciaBloqueo } from "./preparar.js";
import type { Punto } from "./ruta.js";

// Función: al cargar el módulo aún no están las constantes de los que se importan entre sí.
const chakraDe = (id: typeof ID_ESQUIVA | typeof ID_BLOQUEO): number => (id === ID_ESQUIVA ? 20 : 25);

/** Está en Postura y puede defenderse. */
export const enGuardia = (c: Combate, p: Participante, /** El ataque: antes de activarla no protege. */ x?: Pendiente): boolean => posturaVale(p, c.turno) && (x?.segundo ?? 3) >= (p.mantenidas.find((m) => m.id === ID_POSTURA)?.segundo ?? 1) && !estaInconsciente(p) && movimientosMaximos(p) > 0 && !motivoInmovilizado(p) && !motivoConcentrado(p);

/** El sitio más cercano que lo saca de ese ataque, en un segundo. */
export function dondeSeAparta(c: Combate, p: Participante, x: Pendiente): Punto | null {
  if (!p.pos) return null;
  const max = metrosPorSegundo(p, c);
  const a = buscarParticipante(c, x.atacante)?.pos ?? p.pos;
  for (let r = 1; r <= max + 0.01; r += 0.5) {
    const sitios = Array.from({ length: 16 }, (_, i): Punto => {
      const g = (i * Math.PI) / 8;
      const q = { x: Math.round((p.pos!.x + r * 1.02 * Math.cos(g)) * 10) / 10, y: Math.round((p.pos!.y + r * 1.02 * Math.sin(g)) * 10) / 10 };
      return p.pos!.z ? { ...q, z: p.pos!.z } : q;
    })
      .filter((q) => segundosHasta(c, p, p.pos!, q) === 1 && !noSale(c, x, p.pos!, q))
      .sort((m, n) => distanciaEntre(a, n) - distanciaEntre(a, m));
    if (sitios.length) return sitios[0]!;
  }
  return null;
}

type R = ResultadoAtaque | { motivo: string };

/** Se defiende solo: primero esquiva y, si no, bloquea. Null si no puede de ninguna de las dos formas. */
export function defenderEnPostura(c: Combate, o: Participante, x: Pendiente, resolver: (d: Defensa) => R): ResultadoAtaque | null {
  if (regenerando(o, x.segundo)) return null;
  const intenta = (id: typeof ID_ESQUIVA | typeof ID_BLOQUEO): ResultadoAtaque | null => {
    const esquiva = id === ID_ESQUIVA;
    const activa = esquiva ? o.esquiva : o.bloqueo;
    if (!activa && (o.cooldowns[id] || o.chakra <= chakraDe(id))) return null;
    if (!esquiva && activa && o.bloqueo!.resistencia <= 0) return null;
    if (!esquiva && (noLoVeVenir(o, x) || motivoTamanoDeNinken(o, ID_BLOQUEO))) return null;
    const quieto = esquiva && !esquivaEnElSitio(o, x.tecnica);
    if (quieto && (motivoNoSeMueve(o) || o.segundosPerdidos)) return null;
    const sitio = quieto && o.pos ? dondeSeAparta(c, o, x) : null;
    if (quieto && o.pos && !sitio) return null;
    if (!activa) {
      if (esquiva) ponerEsquiva(o, { id, nombre: "Esquiva", naturaleza: "Taijutsu", nivel: 1, efectos: [] });
      else o.bloqueo = { resistencia: resistenciaBloqueo(atributosEnCombate(o)) };
    }
    const r = resolver(esquiva ? "esquiva" : "bloqueo");
    if ("motivo" in r || r.falla) {
      if (!activa && esquiva) quitarEsquiva(o);
      else if (!activa) o.bloqueo = null;
      // Lo que ni pasa por donde está no gasta nada.
      return "motivo" in r ? null : r;
    }
    if (!activa) {
      o.chakra -= chakraDe(id);
      o.cooldowns[id] = 2;
    }
    x.defensas = { ...x.defensas, [o.nombre]: esquiva ? "esquiva" : "bloqueo" };
    const seVa = sitio ? apartar(c, o, sitio) : "";
    return { ...r, resumen: `${o.nombre}, en Postura Defensiva, ${esquiva ? "esquiva" : "bloquea"} solo. ${r.resumen}${seVa ? ` ${seVa}` : ""}` };
  };
  return intenta(ID_ESQUIVA) ?? intenta(ID_BLOQUEO);
}

/** Se aparta sin gastar movimiento. */
function apartar(c: Combate, p: Participante, sitio: Punto): string {
  const antes = { segundosMovidos: p.segundosMovidos, defendidos: p.defendidos };
  Object.assign(p, { segundosMovidos: 0, defendidos: 0 });
  const r = esquivarConLosSuyos(c, p, () => mover(c, p.nombre, { punto: sitio, segundos: 1 }));
  Object.assign(p, antes);
  return "resumen" in r ? r.resumen : "";
}
