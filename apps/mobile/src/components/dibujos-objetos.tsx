import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import type { CategoriaTienda } from '@/api/tipos';

/**
 * Dibujos sencillos de los objetos de la Tienda, a tinta. Cada objeto busca
 * su dibujo por nombre; si no tiene, usa el de su categoría.
 */
type Forma = 'kunai' | 'shuriken' | 'senbon' | 'espada' | 'baston' | 'arco' | 'bomba' | 'pergamino' | 'caja' | 'hilo' | 'manta' | 'puas' | 'aro';

const POR_NOMBRE: [RegExp, Forma][] = [
  [/granada/i, 'bomba'],
  [/kunai/i, 'kunai'],
  [/shuriken/i, 'shuriken'],
  [/senbon/i, 'senbon'],
  [/chakram|boomerang/i, 'aro'],
  [/katana|tant|hoz|kanab/i, 'espada'],
  [/^b[oō]$/i, 'baston'],
  [/arco/i, 'arco'],
  [/humo/i, 'bomba'],
  [/sello/i, 'pergamino'],
  [/botiqu|analg|trampas/i, 'caja'],
  [/hilo/i, 'hilo'],
  [/manta/i, 'manta'],
  [/tetsubishi/i, 'puas'],
];

const POR_CATEGORIA: Record<CategoriaTienda, Forma> = {
  arrojadizas: 'kunai',
  empunadas: 'espada',
  herramientas: 'caja',
};

export function formaDe(nombre: string, categoria: CategoriaTienda): Forma {
  return POR_NOMBRE.find(([r]) => r.test(nombre))?.[1] ?? POR_CATEGORIA[categoria];
}

export function DibujoObjeto({
  nombre,
  categoria,
  tamano = 40,
  color,
  relleno,
}: {
  nombre: string;
  categoria: CategoriaTienda;
  tamano?: number;
  color: string;
  relleno: string;
}) {
  const t = { stroke: color, strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const forma = formaDe(nombre, categoria);
  return (
    <Svg width={tamano} height={tamano} viewBox="0 0 40 40">
      {forma === 'kunai' && (
        <>
          <Path d="M20 3 L25 17 L20 21 L15 17 Z" fill={relleno} {...t} />
          <Line x1="20" y1="21" x2="20" y2="31" {...t} strokeWidth={3} />
          <Circle cx="20" cy="34.5" r="3" fill="none" {...t} />
        </>
      )}
      {forma === 'shuriken' && (
        <>
          <Path d="M20 3 L23 17 L37 20 L23 23 L20 37 L17 23 L3 20 L17 17 Z" fill={relleno} {...t} />
          <Circle cx="20" cy="20" r="2.5" fill="none" {...t} />
        </>
      )}
      {forma === 'senbon' && (
        <>
          <Line x1="10" y1="34" x2="18" y2="5" {...t} />
          <Line x1="17" y1="35" x2="24" y2="6" {...t} />
          <Line x1="24" y1="35" x2="31" y2="7" {...t} />
        </>
      )}
      {forma === 'aro' && (
        <>
          <Circle cx="20" cy="20" r="14" fill="none" {...t} strokeWidth={3} />
          <Circle cx="20" cy="20" r="9" fill="none" {...t} strokeWidth={1.2} />
        </>
      )}
      {forma === 'espada' && (
        <>
          <Path d="M27 4 L30 7 L15 26 L12 23 Z" fill={relleno} {...t} />
          <Line x1="9" y1="21" x2="17" y2="29" {...t} strokeWidth={3} />
          <Line x1="13" y1="25" x2="6" y2="34" {...t} strokeWidth={3.5} />
        </>
      )}
      {forma === 'baston' && (
        <>
          <Line x1="8" y1="34" x2="32" y2="6" {...t} strokeWidth={4} />
          <Line x1="12" y1="26" x2="16" y2="30" {...t} strokeWidth={1.5} />
          <Line x1="24" y1="10" x2="28" y2="14" {...t} strokeWidth={1.5} />
        </>
      )}
      {forma === 'arco' && (
        <>
          <Path d="M12 4 Q34 20 12 36" fill="none" {...t} strokeWidth={3} />
          <Line x1="12" y1="4" x2="12" y2="36" {...t} strokeWidth={1.2} />
          <Line x1="6" y1="20" x2="30" y2="20" {...t} />
          <Path d="M30 20 L26 17 M30 20 L26 23" {...t} />
        </>
      )}
      {forma === 'bomba' && (
        <>
          <Circle cx="18" cy="24" r="11" fill={relleno} {...t} />
          <Path d="M25 15 Q29 9 33 8" fill="none" {...t} />
          <Path d="M33 4 L34 8 L37 7" fill="none" {...t} strokeWidth={1.5} />
        </>
      )}
      {forma === 'pergamino' && (
        <>
          <Rect x="11" y="5" width="18" height="30" fill={relleno} {...t} />
          <Line x1="8" y1="5" x2="32" y2="5" {...t} strokeWidth={3} />
          <Line x1="8" y1="35" x2="32" y2="35" {...t} strokeWidth={3} />
          <Path d="M16 13 L24 13 M20 13 L20 27 M16 20 L24 20" {...t} strokeWidth={1.6} />
        </>
      )}
      {forma === 'caja' && (
        <>
          <Rect x="6" y="12" width="28" height="22" rx="2" fill={relleno} {...t} />
          <Path d="M15 12 L15 8 L25 8 L25 12" fill="none" {...t} />
          <Path d="M20 17 L20 29 M14 23 L26 23" {...t} strokeWidth={3} />
        </>
      )}
      {forma === 'hilo' && (
        <>
          <Circle cx="20" cy="20" r="13" fill="none" {...t} />
          <Circle cx="20" cy="20" r="8.5" fill="none" {...t} />
          <Circle cx="20" cy="20" r="4" fill={relleno} {...t} />
          <Path d="M33 20 Q37 30 30 36" fill="none" {...t} strokeWidth={1.5} />
        </>
      )}
      {forma === 'manta' && (
        <>
          <Path d="M6 10 Q20 4 34 10 L32 32 Q20 26 8 32 Z" fill={relleno} {...t} />
          <Path d="M12 16 Q18 14 22 18 M18 24 Q24 22 28 25" fill="none" {...t} strokeWidth={1.4} />
        </>
      )}
      {forma === 'puas' && (
        <>
          <Path d="M8 30 L12 20 L16 30 Z M17 30 L21 18 L25 30 Z M26 30 L30 21 L34 30 Z" fill={relleno} {...t} />
          <Line x1="5" y1="31" x2="36" y2="31" {...t} />
        </>
      )}
    </Svg>
  );
}
