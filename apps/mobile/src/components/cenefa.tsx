import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Defs, Path, Pattern, Rect } from 'react-native-svg';

import { useTema } from '@/components/tema';
import type { IdTema } from '@/theme';

/** Motivo que se repite en la cenefa de cada tema (24×10). */
const MOTIVOS: Record<IdTema, string> = {
  // Olas de fuego y agua.
  COMUN: 'M0 8 C5 8 5 2 10 2 C14 2 14 7 11 7 M12 8 C17 8 17 2 22 2 C26 2 26 7 23 7',
  // Hojas.
  KONOHA: 'M2 8 C2 3 7 2 11 2 C11 7 7 8 2 8 Z M2 8 L8 4 M14 2 C14 7 19 8 23 8 C23 3 19 2 14 2 Z M14 2 L20 6',
  // Escamas de ola.
  KIRI: 'M0 9 A6 6 0 0 1 12 9 A6 6 0 0 1 24 9 M3 9 A3 3 0 0 1 9 9 M15 9 A3 3 0 0 1 21 9',
  // Dunas.
  SUNA: 'M0 7 Q6 0 12 7 T24 7 M0 9.5 Q6 3.5 12 9.5',
  // Picos de roca.
  IWA: 'M0 9 L5 2 L9 9 L15 4 L18 9 L21 6 L24 9',
  // Rayos en greca.
  KUMO: 'M0 8 L6 8 L9 2 L12 8 L18 8 L21 2 L24 8',
};

/** Cinta bajo la cabecera, con el motivo de la aldea en su color. */
export function Cenefa() {
  const { tema, paleta } = useTema();
  const id = `cenefa${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <View style={{ height: 13, backgroundColor: paleta.cabecera, borderBottomWidth: 2, borderBottomColor: paleta.acento }} pointerEvents="none">
      <Svg width="100%" height={11}>
        <Defs>
          <Pattern id={id} width={24} height={10} patternUnits="userSpaceOnUse">
            <Path d={MOTIVOS[tema]} stroke={paleta.cabeceraTexto} strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.6} />
          </Pattern>
        </Defs>
        <Rect width="100%" height={10} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}
