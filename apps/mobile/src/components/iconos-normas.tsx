import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import type { AspectoMapa, EstadoVisible, MapaPanel } from '@/api/tipos';
import { Herramienta, HILO } from '@/components/dibujos-objetos';
import { dibujoDeEstado, Letrero, LLAMA, Suelo, Terreno } from '@/components/mapa-dibujos';
import { ALA } from '@/components/mapa-efectos';
import { DIBUJO, ESTADOS, FUEGO, skinMapa } from '@/components/mapa-skin';
import { useTema } from '@/components/tema';
import { radio } from '@/theme';

/**
 * Iconos de «Normas del juego» (Ivan, 24-12-2026). Una viñeta del documento los pide con
 * `<!-- estado: congelado -->` (la chapa del mapa) o `<!-- mapa: agua -->` (un trocito del mapa).
 * Salen de los mismos dibujos que el combate, así que cambian con ellos.
 */
export function IconoNormas({ clase, nombre }: { clase: 'estado' | 'mapa'; nombre: string }) {
  if (clase === 'estado') return nombre in ESTADOS ? <ChapaDeEstado estado={nombre as EstadoVisible} tamano={30} /> : null;
  return <TrocitoDeMapa nombre={nombre} />;
}

/** ¿Hay dibujo para ese nombre? Si no, la viñeta lleva su punto de siempre. */
export const hayIcono = (clase: 'estado' | 'mapa', nombre: string) => (clase === 'estado' ? nombre in ESTADOS : nombre in TERRENOS || MARCAS.includes(nombre));

export function ChapaDeEstado({ estado, tamano }: { estado: EstadoVisible; tamano: number }) {
  return (
    <Svg width={tamano} height={tamano} viewBox="0 0 24 24">
      <Chapa estado={estado} x={12} y={12} r={12} />
    </Svg>
  );
}

function Chapa({ estado, x, y, r }: { estado: EstadoVisible; x: number; y: number; r: number }) {
  const { fondo, dibujo } = ESTADOS[estado];
  const { d, linea, dentro } = dibujoDeEstado(estado);
  const encaje = `translate(${x - r * 0.8} ${y - r * 0.8}) scale(${(r * 1.6) / 20})`;
  return (
    <>
      <Circle cx={x} cy={y} r={r} fill={fondo} />
      <Path d={d} transform={encaje} fill={linea ? 'none' : dibujo} stroke={linea ? dibujo : 'none'} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
      {dentro ? <Path d={dentro.d} transform={encaje} fill={dentro.color} /> : null}
    </>
  );
}

type Elemento = MapaPanel['elementos'][number];
const de = (tipo: Elemento['tipo'], aspecto?: AspectoMapa, mas: Partial<Elemento> = {}): Elemento => ({ nombre: '', tipo, x: 0, y: 0, radio: 3.6, ...(aspecto ? { aspecto } : {}), ...mas });

/** El terreno, en un cuadro de 10 × 10 metros. */
const TERRENOS: Record<string, Elemento[]> = {
  arbol: [de('obstaculo', undefined, { nombre: 'Árbol', x: -1.5, y: 1.4, radio: 2.6 }), de('obstaculo', undefined, { nombre: 'Roca', x: 2.4, y: -2.4, radio: 1.8 })],
  agua: [de('agua')],
  hielo: [de('hielo')],
  arena: [de('arena')],
  barro: [de('suelo', 'lodo')],
  fuego: [de('suelo', 'fuego')],
  lava: [de('lava')],
  aceite: [de('suelo', 'aceite')],
  niebla: [de('obstaculo', undefined, { nombre: 'Árbol', radio: 2.2 }), de('suelo', 'niebla', { radio: 4.4 })],
  agujero: [de('suelo', 'agujero', { hondo: 3 })],
  muro: [de('obstaculo', 'roca', { nombre: 'Muro', radio: undefined, ancho: 7.5, largo: 1.8, resistencia: 40, y: -0.6 })],
  cupula: [de('cupula', 'roca')],
};
const TIPOS = ['arena', 'agua', 'hielo', 'lava', 'obstaculo', 'suelo', 'cupula'] as const;
const MARCAS = ['pj', 'aliado', 'rival', 'estados', 'vuela', 'altura', 'alcance', 'ataque', 'proyectil', 'area', 'clavada', 'trampa', 'hilo', 'sombra'];

const LADO = 44;

function TrocitoDeMapa({ nombre }: { nombre: string }) {
  const { paleta } = useTema();
  const skin = skinMapa(paleta);
  const ficha = (x: number, y: number, r: number, bando: 'pj' | 'aliado' | 'rival') => (
    <>
      <Circle cx={x} cy={y} r={r} fill={bando === 'pj' ? paleta.acento : skin.ficha[bando]} stroke={skin.bordeFicha} strokeWidth={r * 0.18} />
      <SvgText x={x} y={y + r * 0.38} fontSize={r * 1.05} fontWeight="bold" textAnchor="middle" fill={bando === 'pj' ? paleta.acentoTexto : skin.bordeFicha}>
        {bando === 'pj' ? 'Tú' : bando === 'aliado' ? 'A' : 'R'}
      </SvgText>
    </>
  );
  const marca = () => {
    switch (nombre) {
      case 'pj':
      case 'aliado':
      case 'rival':
        return ficha(0, 0, 3.2, nombre);
      case 'estados':
        return (
          <>
            {ficha(-0.8, -0.8, 3, 'rival')}
            <Chapa estado="sangrado" x={1.6} y={2.2} r={1.35} />
            <Chapa estado="congelado" x={3.6} y={0.6} r={1.35} />
          </>
        );
      case 'vuela':
        return (
          <>
            {[1, -1].map((s) => (
              <Path key={s} d={ALA.d} transform={`scale(${s * 0.24} 0.24) translate(1 -14)`} fill={DIBUJO.brillo} stroke={DIBUJO.sombra} strokeWidth={1.6} strokeLinejoin="round" />
            ))}
            {ficha(0, 0.6, 2.2, 'aliado')}
          </>
        );
      case 'altura':
        return (
          <>
            {ficha(0, 1.2, 2.6, 'rival')}
            <Letrero x={0} y={-2.3} tamano={2.3} color={skin.letra} centrado>
              (6 m)
            </Letrero>
          </>
        );
      case 'alcance':
        return (
          <>
            <Circle r={4.2} fill={skin.alcance.color} fillOpacity={0.2} stroke={skin.alcance.color} strokeWidth={0.35} />
            {ficha(0, 0, 1.7, 'pj')}
          </>
        );
      case 'ataque':
        return (
          <>
            <Line x1={-3} y1={3} x2={3} y2={-3} stroke={skin.ataque} strokeWidth={0.6} strokeDasharray="1.2 0.7" />
            {ficha(-3, 3, 1.6, 'pj')}
            {ficha(3, -3, 1.6, 'rival')}
          </>
        );
      case 'proyectil':
        return (
          <>
            <Line x1={-4.4} y1={4.4} x2={4.4} y2={-4.4} stroke={skin.area(true).color} strokeWidth={0.4} />
            <Herramienta nombre="Kunai" x={0} y={0} persona={9} giro={45} vuela />
          </>
        );
      case 'area':
        return <Circle r={4} fill={skin.area(true).color} fillOpacity={0.25} stroke={skin.area(true).color} strokeWidth={0.35} />;
      case 'clavada':
        return (
          <>
            <Herramienta nombre="Kunai" x={-0.8} y={0.4} persona={10} giro={205} />
            <Letrero x={1.2} y={-0.6} tamano={3} color={skin.letra}>
              1
            </Letrero>
          </>
        );
      case 'trampa':
        return (
          <>
            <Circle r={4} fill="none" stroke={skin.trampa(true)} strokeWidth={0.45} strokeDasharray="1.3 0.9" />
            <Herramienta nombre="Sello explosivo" x={0} y={0} persona={8} giro={20} />
          </>
        );
      case 'hilo':
        return (
          <>
            <Line x1={-4} y1={2.6} x2={4} y2={-2.6} stroke={HILO.base} strokeWidth={0.45} strokeLinecap="round" />
            <Line x1={-4} y1={2.6} x2={4} y2={-2.6} stroke={HILO.brillo} strokeWidth={0.2} strokeLinecap="round" />
            {[-1, 1].map((s) => (
              <Circle key={s} cx={s * 4} cy={s * -2.6} r={0.6} fill={skin.trampa(true)} stroke={skin.bordeFicha} strokeWidth={0.2} />
            ))}
          </>
        );
      case 'sombra':
        return (
          <>
            <Line x1={2} y1={0} x2={-3.4} y2={0} stroke={skin.sombra.color} strokeOpacity={skin.sombra.opacidad} strokeWidth={3.4} strokeLinecap="round" />
            <Terreno elementos={[de('obstaculo', undefined, { nombre: 'Árbol', x: 2, radio: 2.3 })]} tipos={['obstaculo']} g={0.2} />
          </>
        );
      default:
        return null;
    }
  };
  const terreno = TERRENOS[nombre];
  const aguanta = terreno?.find((e) => e.resistencia !== undefined);
  return (
    <View style={[styles.cuadro, { borderColor: paleta.borde }]}>
      <Svg width={LADO} height={LADO} viewBox="-5 -5 10 10">
        <Rect x={-5} y={-5} width={10} height={10} fill={skin.fondo} />
        <Suelo x={-5} y={-5} lado={10} alto={10} />
        {terreno ? <Terreno elementos={terreno} tipos={TIPOS} g={0.2} /> : marca()}
        {/* En el mapa las llamas van en su propia capa, que se mueve (mapa-efectos.tsx). */}
        {nombre === 'fuego'
          ? [[-1.5, -0.4], [1.5, -0.2], [0, 1.3]].map(([x, y]) => (
              <G key={x} transform={`translate(${x - 1.9} ${y - 2.4}) scale(0.19)`}>
                <Path d={LLAMA.fuera} fill={FUEGO.fuera} />
                <Path d={LLAMA.dentro} fill={FUEGO.dentro} />
              </G>
            ))
          : null}
        {aguanta ? (
          <Letrero x={0} y={-1.4} tamano={2.8} color={skin.letra} centrado>
            {String(aguanta.resistencia)}
          </Letrero>
        ) : null}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  cuadro: { width: LADO + 2, height: LADO + 2, borderWidth: 1, borderRadius: radio.s, overflow: 'hidden' },
});
