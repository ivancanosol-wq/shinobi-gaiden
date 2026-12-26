import { COLORES_PILDORA, motivoPildora, type Participante } from '@shinobi/motor';

import { normalizar, tecnicasPJ } from './documentos.js';

/**
 * Sanshoku No Ganyaku, las píldoras Akimichi (AKIM301E; Ivan, 18 y 27-12-2026): cuál toca y qué especialidad da.
 * La especialidad es del clan, de las ramas 1 y 2, y una que no tenga. En las ventanas se elige todo en la
 * variante, «Verde · Chō Mōdo»; el narrador puede pasar también el color en «variante» y el ID en «con».
 */
const PILDORAS = 'AKIM301E';
export const esPildora = (id: string): boolean => id === PILDORAS;
/** Dan lo suyo: las mejoras de la rama son para comer. */
export const SIN_MEJORAS = 'Las píldoras no llevan mejoras: las de esa rama son del Shokuji No Jutsu.';
const ENTRE = ' · ';

async function lasQueDa(p: Participante, rutaDocs: string): Promise<{ id: string; nombre: string }[]> {
  return [...(await tecnicasPJ(rutaDocs)).values()].filter((t) => /^AKIM[12]\d{2}E$/.test(t.id) && !p.especialidades?.includes(t.id)).map((t) => ({ id: t.id, nombre: t.nombre }));
}

/** Las formas de tomar la que le toca. Ninguna si ya ha tomado las tres. */
export async function formasDePildora(p: Participante, rutaDocs: string): Promise<string[]> {
  const color = COLORES_PILDORA[p.pildoras ?? 0];
  if (!color || !p.recursos?.Gordura) return [];
  const nombre = color[0]!.toUpperCase() + color.slice(1);
  const da = await lasQueDa(p, rutaDocs);
  return da.length ? da.map((t) => `${nombre}${ENTRE}${t.nombre}`) : [nombre];
}

/** La píldora que declara, ya comprobada. */
export async function leerPildora(p: Participante, variante: unknown, con: string[], rutaDocs: string): Promise<{ color: string; especialidad?: string } | { motivo: string }> {
  const [color = '', deVariante] = (typeof variante === 'string' ? variante : '').split(ENTRE.trim()).map((x) => x.trim());
  const mal = motivoPildora(p, color);
  if (mal) return { motivo: mal };
  if (con.length > 1) return { motivo: 'Cada píldora da una sola especialidad: pásala sola en «con».' };
  const pedida = con[0]?.trim() || deVariante;
  const da = await lasQueDa(p, rutaDocs);
  const cuales = da.map((t) => `${t.nombre} (${t.id})`).join(', ');
  if (!pedida) return da.length ? { motivo: `Di en «con» qué especialidad le da la píldora: ${cuales}.` } : { color };
  const esa = da.find((t) => t.id === pedida.toUpperCase() || normalizar(t.nombre) === normalizar(pedida));
  if (!esa) return { motivo: `La píldora no puede darle «${pedida}»: tiene que ser una especialidad Akimichi que no tenga y que no sea de la rama del Shokuji No Jutsu.${da.length ? ` Puede ser: ${cuales}.` : ''}` };
  return { color, especialidad: esa.id };
}
