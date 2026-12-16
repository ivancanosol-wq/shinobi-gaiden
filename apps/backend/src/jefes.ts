import { fichasDeJefes, motivoTecnicaDeInvocacion, type DatosInvocacion, type FichaJefe } from '@shinobi/motor';

import { leerDoc } from './prompts.js';
import { tecnicasPJ, type Tecnica } from './documentos.js';
import { especialidadesDelPJ } from './especialidades.js';
import { lugarDeTecnica } from './uso-tecnica.js';

/**
 * Jefes de invocación con su ficha de personajes-del-mundo.md (sección 6) y las
 * técnicas asociadas a ella (Ivan, 16-12-2026). La regla está en el motor
 * (motivoTecnicaDeInvocacion); aquí solo se leen los docs.
 */
let cache: { ruta: string; jefes: FichaJefe[] } | null = null;

export async function fichaDeJefe(rutaDocs: string, nombre: string): Promise<FichaJefe | undefined> {
  if (cache?.ruta !== rutaDocs) cache = { ruta: rutaDocs, jefes: fichasDeJefes(await leerDoc(rutaDocs, 'personajes-del-mundo.md')) };
  return cache.jefes.find((x) => nombre.startsWith(x.nombre) || x.nombre.startsWith(nombre));
}

/** Todas las técnicas que su ficha le deja lanzar (sin los jutsu base pasivos ni Entablar, que no se lanzan con tecnica_npc). */
export async function tecnicasDeJefe(rutaDocs: string, d: DatosInvocacion, jefe: FichaJefe): Promise<Tecnica[]> {
  return [...(await tecnicasPJ(rutaDocs)).values()].filter((t) => {
    if (/101B$/.test(t.id) && /Sin coste indicado|\(Pasiva/.test(t.texto.split('\n')[0] ?? '')) return false;
    const l = lugarDeTecnica(t);
    return !motivoTecnicaDeInvocacion(d, { id: t.id, nombre: t.nombre, documento: l.documento, arbol: l.arbolAcademia, rama: l.rama }, jefe);
  });
}

/** IDs de las especialidades de su ficha, para que el motor aplique las suyas. */
export function especialidadesDeJefe(rutaDocs: string, jefe: FichaJefe): Promise<string[]> {
  const deAcademia: Record<string, string> = { Taijutsu: 'Taijutsu', Bukijutsu: 'Bukijutsu', Resistencia: 'Resistencia', Defensa: 'Defensivo' };
  return especialidadesDelPJ(
    {
      arboles: jefe.detalle.map((a) => ({
        arbol: deAcademia[a.arbol] ?? a.arbol,
        documento: deAcademia[a.arbol] ? 'tecnicas-academia' : `elemento-${a.arbol.toLowerCase()}`,
        especialidades: a.especialidades,
      })),
    },
    rutaDocs,
  );
}
