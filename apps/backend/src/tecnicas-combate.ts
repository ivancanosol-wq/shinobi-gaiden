import {
  atributosEnCombate,
  esOfensiva,
  ID_BLOQUEO,
  ID_ESQUIVA,
  ID_KAWARIMI,
  motivoCooldown,
  nivelMaxTecnica,
  nivelPorExp,
  usoDeTecnica,
  usoTecnicaSuelta,
  rectaSiApunta,
  variantesDe,
  type Combate,
  type LanzaPlan,
  type TecnicaLanzada,
} from '@shinobi/motor';

import { leerAtributos } from './estado.js';
import { inventarioDe } from './ficha-datos.js';
import { conVariante, lanzada, lanzadaSuelta } from './herramientas/sesion.js';
import { normalizar, tecnicasPJ } from './documentos.js';
import { sueltaEnFicha, tecnicasSueltas } from './tecnicas-sueltas.js';
import { arbolesParaPasivas, comprobarEnFicha, segunSexo, sexoDe, tecnicaParaUso, type TecnicaParaUso } from './uso-tecnica.js';

/**
 * Lo que el PJ puede lanzar en combate, para las ventanas del turno (Ivan, 22-12-2026): sus
 * técnicas con su Chakra, y si hay que preguntar en el mapa hacia dónde van. Se pregunta si es de
 * apuntado (llega a distancia y no sale a su alrededor) o si usa herramientas. Los efectos los
 * calcula el motor al lanzarla de verdad (usar_tecnica).
 */
export interface FormaDeLanzar {
  chakra: number;
  /** Hay que decir hacia dónde. */
  apunta: boolean;
  /** Metros a los que llega y Radio del área, sin mejoras. */
  alcance?: number;
  radio?: number;
  /** Proyectil: va en línea recta y sigue más allá del punto. */
  recta?: true;
}
export interface TecnicaCombate extends FormaDeLanzar {
  id: string;
  nombre: string;
  arbol: string;
  /** Usa armas o herramientas (Bukijutsu): se eligen cuáles. */
  herramientas?: true;
  /** Si tiene variantes, la forma de cada una. */
  variantes?: (FormaDeLanzar & { nombre: string })[];
  /** Por qué no puede ahora (cooldown). */
  motivo?: string;
}
export interface OpcionesDeTurno {
  tecnicas: TecnicaCombate[];
  /** Armas y herramientas que lleva encima. */
  herramientas: string[];
}
type FichaCombate = { exp: number; atributos: unknown; datos: unknown };

const DE_DISTANCIA = /^de (rango|alcance)( maximo)?$/;
const DE_RADIO = /^de radio( central| al impactar| de area|\/rango)?$/;
/** Se eligen en las ventanas aparte (Esquiva, Bloqueo) o no se lanzan solas (Choque: es la técnica con la que se choca). */
const APARTE = [ID_ESQUIVA, ID_BLOQUEO, 'DEFE003R'];

function comoVa(t: TecnicaLanzada, chakra: number, herramientas: boolean): FormaDeLanzar {
  const metros = (re: RegExp) => Math.max(0, ...t.efectos.filter((e) => re.test(normalizar(e.tipo))).map((e) => e.valor ?? 0));
  const alcance = metros(DE_DISTANCIA);
  const radio = metros(DE_RADIO);
  // Un golpe cuerpo a cuerpo va a quien se tiene delante: no se apunta.
  const cuerpo = (alcance > 0 && alcance <= 3) || (!alcance && /taijutsu/i.test(t.naturaleza));
  const deLejos = !cuerpo && (alcance > 0 || radio > 0 || !!t.forma || esOfensiva(t));
  return {
    chakra,
    apunta: herramientas || (!t.centroUsuario && deLejos),
    ...(alcance ? { alcance } : {}),
    ...(radio ? { radio } : {}),
    ...(rectaSiApunta(t) || (herramientas && !radio && !cuerpo) ? { recta: true as const } : {}),
  };
}

export async function opcionesDeTurno(f: FichaCombate, c: Combate, rutaDocs: string): Promise<OpcionesDeTurno> {
  const yo = c.participantes.find((p) => p.esPJ);
  const atr = yo ? atributosEnCombate(yo) : leerAtributos(f.atributos);
  const tope = nivelMaxTecnica(nivelPorExp(f.exp));
  const datos = (f.datos ?? {}) as { arboles?: unknown; inventario?: unknown; basicos?: { sexoGenero?: unknown } };
  const suyos = new Set((Array.isArray(datos.arboles) ? datos.arboles : []).map((a) => `${(a as { documento?: string } | null)?.documento}.md`));
  const tecnicas: TecnicaCombate[] = [];
  const cooldown = (id: string) => {
    const m = yo ? motivoCooldown(yo, id) : null;
    return m ? { motivo: 'En cooldown.' } : {};
  };
  for (const doc of (await tecnicasPJ(rutaDocs)).values()) {
    if (!suyos.has(doc.documento) || APARTE.includes(doc.id)) continue;
    const t0 = await tecnicaParaUso(rutaDocs, doc.id);
    if ('motivo' in t0) continue;
    // Sin coste indicado: es una pasiva o se declara con otra técnica (el Kawarimi sí se lanza).
    if (t0.datos.coste.activacion === null && doc.id !== ID_KAWARIMI) continue;
    const enFicha = comprobarEnFicha(f.datos, t0, []);
    const t = segunSexo(t0, sexoDe(datos.basicos?.sexoGenero));
    if ('motivo' in enFicha || 'motivo' in t) continue;
    const herramientas = /bukijutsu/i.test(t.datos.naturaleza);
    const forma = (x: TecnicaParaUso): FormaDeLanzar | null => {
      const uso = usoDeTecnica(x, [], 'activar', atr, enFicha.arboles, 0, tope);
      return 'motivo' in uso ? null : comoVa(lanzada(x, uso), uso.chakra, herramientas);
    };
    const variantes = variantesDe(t.efecto).flatMap((nombre) => {
      const x = forma(conVariante(t, nombre));
      return x ? [{ nombre, ...x }] : [];
    });
    const base = variantes[0] ?? forma(t);
    if (!base) continue;
    tecnicas.push({
      id: doc.id,
      nombre: doc.nombre,
      arbol: t.arbolAcademia ?? doc.lugar.split('›')[0]!.trim(),
      chakra: base.chakra,
      apunta: base.apunta,
      ...(base.alcance ? { alcance: base.alcance } : {}),
      ...(base.radio ? { radio: base.radio } : {}),
      ...(base.recta ? { recta: true as const } : {}),
      ...(herramientas ? { herramientas: true as const } : {}),
      ...(variantes.length ? { variantes } : {}),
      ...cooldown(doc.id),
    });
  }
  // Técnicas de aldea y generales (normas 10.2 y 10.3), al nivel que tiene.
  for (const t of (await tecnicasSueltas(rutaDocs)).values()) {
    const tiene = sueltaEnFicha(f.datos, t);
    if (!tiene) continue;
    const forma = (variante: string | null) => {
      const uso = usoTecnicaSuelta(t, { nivel: tiene.nivel, variante }, tiene, atr, arbolesParaPasivas(f.datos), tope);
      return 'motivo' in uso ? null : comoVa(lanzadaSuelta(t, uso), uso.chakra, false);
    };
    const variantes = tiene.variantes.flatMap((nombre) => {
      const x = forma(nombre);
      return x ? [{ nombre, ...x }] : [];
    });
    const base = variantes[0] ?? forma(null);
    if (!base) continue;
    tecnicas.push({ id: t.id, arbol: t.clase === 'aldea' ? (t.aldea ?? 'Aldea') : 'Generales', ...base, nombre: t.nombre, ...(variantes.length ? { variantes } : {}), ...cooldown(t.id) });
  }
  const { inventario } = await inventarioDe(datos.inventario, rutaDocs);
  return { tecnicas, herramientas: [...new Set(Object.values(inventario).flat().map((o) => o.nombre))] };
}

/** Lo que pide la app, comprobado con lo que tiene el PJ; el alcance y el nombre los pone el servidor. */
export function lanzarDelPlan(o: OpcionesDeTurno, v: { id: string; variante?: string; hacia?: LanzaPlan['hacia']; objetos?: string[] }): LanzaPlan | { motivo: string } {
  const t = o.tecnicas.find((x) => x.id === v.id);
  if (!t) return { motivo: 'No tienes esa técnica.' };
  if (t.motivo) return { motivo: `${t.nombre}: ${t.motivo}` };
  const variante = t.variantes?.find((x) => x.nombre === v.variante);
  if (t.variantes && !variante) return { motivo: `Elige cómo usas ${t.nombre}: ${t.variantes.map((x) => x.nombre).join(', ')}.` };
  const falta = (v.objetos ?? []).find((n) => !o.herramientas.includes(n));
  if (falta) return { motivo: `No llevas «${falta}».` };
  const f = variante ?? t;
  return {
    id: t.id,
    nombre: t.nombre,
    apunta: f.apunta,
    ...(variante ? { variante: variante.nombre } : {}),
    ...(f.alcance ? { alcance: f.alcance } : {}),
    ...(f.apunta && v.hacia ? { hacia: v.hacia } : {}),
    ...(t.herramientas && v.objetos?.length ? { objetos: v.objetos } : {}),
  };
}
