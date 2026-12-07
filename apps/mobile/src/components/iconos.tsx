import Svg, { G, Path } from 'react-native-svg';

/** Iconos a trazo de tinta (viewBox 24×24) para menús y cabeceras. */
const TRAZOS = {
  // Pergamino enrollado: la sesión.
  sesion: ['M6 4h11a2 2 0 0 1 0 4H6', 'M6 4a2 2 0 0 0 0 4v10a2 2 0 0 0 2 2h11', 'M19 8v10a2 2 0 0 1-2 2', 'M9 11h6M9 14h6'],
  // Brote: aprender algo nuevo.
  aprendizaje: ['M12 21v-9', 'M12 12c0-4 3-6 7-6 0 4-3 6-7 6z', 'M12 14c0-3-2-5-6-5 0 3 2 5 6 5z', 'M8 21h8'],
  // Tarjeta con retrato: la ficha.
  ficha: ['M3 6h18v12H3z', 'M8 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', 'M5 16c.6-1.6 1.7-2.2 3-2.2s2.4.6 3 2.2', 'M14 10h4M14 13h4'],
  // Pluma: la historia del personaje.
  historia: ['M5 19c3-6 7-11 14-15-1 7-6 11-12 13', 'M5 19l4-4', 'M4 21h6'],
  // Libro abierto: las normas.
  normas: ['M3 5c3-1 6-1 9 1v14c-3-2-6-2-9-1z', 'M21 5c-3-1-6-1-9 1v14c3-2 6-2 9-1z'],
  // Kunai: las técnicas.
  tecnicas: ['M14 3l7 7-6 2-3-3z', 'M12 9l-6 6', 'M6 15l-2 2a2 2 0 1 0 3 3l2-2'],
  // Bolsa de monedas: la tienda.
  tienda: ['M9 4h6l-2 3h-2z', 'M11 7C6 9 4 13 5 17c.5 2 2 3 4 3h6c2 0 3.5-1 4-3 1-4-1-8-6-10', 'M12 11v6M10 12.5c0-1 4-1 4 .5s-4 1-4 2.5 4 1 4 0'],
  // Rueda dentada: los ajustes.
  ajustes: ['M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1'],
  // Flecha: volver atrás.
  atras: ['M19 12H5', 'M11 6l-6 6 6 6'],
  candado: ['M6 11h12v9H6z', 'M8 11V8a4 4 0 0 1 8 0v3', 'M12 15v2'],
  // Categorías de técnicas.
  academia: ['M2 10l10-6 10 6', 'M4 10v9h16v-9', 'M10 19v-5h4v5'],
  generales: ['M12 2l2 8 8 2-8 2-2 8-2-8-8-2 8-2z'],
  clan: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M12 3v18', 'M12 8c3 0 5 2 5 4'],
  aldeas: ['M3 20h18', 'M5 20v-8l7-6 7 6v8', 'M3 12l9-8 9 8', 'M10 20v-5h4v5'],
  elementales: ['M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 3-6 1 2 2 3 3 3 0-3-1-5 0-8z'],
  invocaciones: ['M5 16c-2 0-3-2-1.5-3.5C3 10 5 8 7.5 9c.5-3 5-4 7-1.5 2.5-1 5 1 4.5 3.5 2 .5 2 4 0 5z', 'M8 19h8M10 22h4'],
} as const;

export type NombreIcono = keyof typeof TRAZOS;

export function Icono({ nombre, tamano = 24, color }: { nombre: NombreIcono; tamano?: number; color: string }) {
  return (
    <Svg width={tamano} height={tamano} viewBox="0 0 24 24">
      <G fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        {TRAZOS[nombre].map((d, i) => (
          <Path key={i} d={d} />
        ))}
      </G>
    </Svg>
  );
}
