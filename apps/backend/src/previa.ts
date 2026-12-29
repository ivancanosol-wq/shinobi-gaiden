/**
 * Cómo queda el mapa en cada segundo del turno con lo que el jugador lleva decidido en las ventanas (Ivan, 28-12-2026):
 * el muro que levanta en el 1 ya está cuando elige lo del 2, y el Tsūga lo deja al final de su línea.
 *
 * Lo hace el motor sobre una copia del combate, y no guarda nada. Solo cuenta lo suyo y lo que él ve: ni trampas, ni lo
 * que han declarado los demás, ni si algo para su Tsūga antes.
 */
import {
  anotarDeclaracion,
  buscarParticipante,
  atributosEnCombate,
  fijarCentro,
  llegarConTsuga,
  mapaPanel,
  nivelMaxTecnica,
  nivelPorExp,
  registrarTecnica,
  SEGUNDOS,
  usoDeTecnica,
  usoTecnicaSuelta,
  vaFundido,
  type Combate,
  type MapaPanel,
  type TecnicaLanzada,
} from '@shinobi/motor';

import { especialidadesDelPJ } from './especialidades.js';
import { conVariante, lanzada, lanzadaSuelta } from './herramientas/sesion.js';
import type { FichaCombate } from './tecnicas-combate.js';
import { sueltaEnFicha, tecnicasSueltas } from './tecnicas-sueltas.js';
import { arbolesParaPasivas, comprobarEnFicha, mejorasPedidas, segunSexo, sexoDe, tecnicaParaUso } from './uso-tecnica.js';

type Punto = { x: number; y: number; z?: number };
type Luchador = Combate['participantes'][number];
interface AccionPrevia {
  id: string;
  segundo: number;
  variante?: string;
  mejoras: number[];
  clon?: string;
  hacia?: Punto;
  haciaNinken: Punto[];
}
export interface PedidoPrevia {
  acciones: AccionPrevia[];
  /** Lo que anda, o esquiva, cada uno. */
  pasos: { segundo: number; hacia: Punto; clon?: string }[];
}
/** Tras lanzar lo de cada segundo y antes de moverse en él. `sitios`: a quién ha llevado su propia técnica, y dónde acaba. */
export type Previa = { segundos: (Pick<MapaPanel, 'elementos' | 'sombras'> & { sitios: Record<string, Punto> })[] };

const punto = (v: unknown): Punto | undefined => {
  const { x, y, z } = (v ?? {}) as Record<string, unknown>;
  if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) return undefined;
  return { x, y, ...(typeof z === 'number' && Number.isFinite(z) && z > 0 ? { z } : {}) };
};
const lista = (v: unknown, max: number): Record<string, unknown>[] => (Array.isArray(v) ? v.slice(0, max).filter((x): x is Record<string, unknown> => !!x && typeof x === 'object') : []);
const segundo = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) ? Math.min(SEGUNDOS, Math.max(1, v)) : 1);
const texto = (v: unknown) => (typeof v === 'string' && v ? v : undefined);

export function leerPrevia(cuerpo: unknown): PedidoPrevia {
  const d = (cuerpo ?? {}) as { acciones?: unknown; pasos?: unknown };
  return {
    acciones: lista(d.acciones, 10).flatMap((x) => {
      const id = texto(x.id);
      return id ? [{ id, segundo: segundo(x.segundo), variante: texto(x.variante), clon: texto(x.clon), hacia: punto(x.hacia), haciaNinken: lista(x.haciaNinken, 8).flatMap((q) => punto(q) ?? []), mejoras: (Array.isArray(x.mejoras) ? x.mejoras : []).filter((n): n is number => Number.isInteger(n)).slice(0, 6) }] : [];
    }),
    pasos: lista(d.pasos, 60).flatMap((x) => {
      const hacia = punto(x.hacia);
      return hacia ? [{ segundo: segundo(x.segundo), hacia, clon: texto(x.clon) }] : [];
    }),
  };
}

export async function previaDelTurno(f: FichaCombate, real: Combate, rutaDocs: string, pide: PedidoPrevia): Promise<Previa> {
  const c = structuredClone(real);
  // Nada de lo que el mapa no le enseña.
  delete c.trampas;
  delete c.movimientos;
  const yo = c.participantes.find((p) => p.esPJ);
  if (!yo || !c.mapa) return { segundos: [] };
  const especialidades = await especialidadesDelPJ(f.datos, rutaDocs);
  const sueltas = await tecnicasSueltas(rutaDocs);
  const tope = nivelMaxTecnica(nivelPorExp(f.exp));
  const sexo = sexoDe((f.datos as { basicos?: { sexoGenero?: unknown } } | null)?.basicos?.sexoGenero);

  const preparar = async (a: AccionPrevia, p: Luchador): Promise<{ t: TecnicaLanzada; porTurno: number | null } | null> => {
    const atr = atributosEnCombate(p);
    const suelta = sueltas.get(a.id);
    if (suelta) {
      const tiene = sueltaEnFicha(f.datos, suelta);
      const uso = tiene && usoTecnicaSuelta(suelta, { nivel: tiene.nivel, variante: a.variante ?? null }, tiene, atr, arbolesParaPasivas(f.datos), tope);
      return uso && !('motivo' in uso) ? { t: lanzadaSuelta(suelta, uso), porTurno: uso.porTurno ?? null } : null;
    }
    const t0 = await tecnicaParaUso(rutaDocs, a.id);
    // Las armas no cambian el terreno ni lo mueven.
    if ('motivo' in t0 || /bukijutsu/i.test(t0.datos.naturaleza)) return null;
    const t1 = segunSexo(t0, sexo);
    if ('motivo' in t1) return null;
    const t = conVariante(t1, a.variante, especialidades, vaFundido(c, yo));
    const enFicha = comprobarEnFicha(f.datos, t, a.mejoras);
    const mejoras = mejorasPedidas(t, a.mejoras);
    if ('motivo' in enFicha || 'motivo' in mejoras) return null;
    const uso = usoDeTecnica(t, mejoras, 'activar', atr, enFicha.arboles, 0, tope);
    return 'motivo' in uso ? null : { t: lanzada(t, { ...uso, mejoras }, atr), porTurno: t.datos.coste.porTurno };
  };

  const segundos: Previa['segundos'] = [];
  /** Quien va con el Tsūga ya no anda lo que queda de turno. */
  const llevados: Record<string, Punto> = {};
  for (let s = 1; s <= SEGUNDOS; s++) {
    for (const a of pide.acciones.filter((x) => x.segundo === s)) {
      const p = a.clon ? buscarParticipante(c, a.clon) : yo;
      if (!p?.pos) continue;
      try {
        const lanza = await preparar(a, p);
        if (!lanza) continue;
        Object.assign(p, { enElSegundo: s, segundosMovidos: Math.max(p.segundosMovidos ?? 0, s - 1) });
        registrarTecnica(p, lanza.t, { porTurno: lanza.porTurno, combate: c });
        anotarDeclaracion(c, p);
        if (a.hacia) fijarCentro(c, p, [a.hacia, ...a.haciaNinken].map((q) => `${q.x}, ${q.y}`).join('; '));
        const lineas = (c.pendientes ?? []).filter((x) => x.tecnica.taladro && !x.tecnica.taladro.llegado);
        for (const x of lineas) {
          llegarConTsuga(c, x);
          for (const n of [x.atacante, ...(x.tecnica.conNinken ?? [])]) {
            const q = buscarParticipante(c, n);
            if (q?.pos) llevados[q.nombre] = { ...q.pos };
          }
        }
      } catch {
        // Lo que no se pueda lanzar lo dirá el plan (planearPJ): el mapa sigue sin ello.
      }
    }
    const { elementos, sombras } = mapaPanel(c);
    segundos.push({ elementos: structuredClone(elementos), sombras, sitios: { ...llevados } });
    for (const x of pide.pasos.filter((y) => y.segundo === s)) {
      const p = x.clon ? buscarParticipante(c, x.clon) : yo;
      if (p?.pos && !llevados[p.nombre]) p.pos = x.hacia;
    }
  }
  return { segundos };
}
