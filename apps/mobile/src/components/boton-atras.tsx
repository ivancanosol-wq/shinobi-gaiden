import { router, usePathname } from 'expo-router';
import { type ColorValue, Pressable } from 'react-native';

import { useSesion } from '@/api/sesion';
import { Icono } from '@/components/iconos';

/** Flecha de volver para la cabecera. */
export function BotonAtras({ color, onPress }: { color?: ColorValue; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Volver atrás"
      hitSlop={12}
      style={({ pressed }) => ({ paddingHorizontal: 8, paddingVertical: 4, marginRight: 8, opacity: pressed ? 0.5 : 1 })}
    >
      <Icono nombre="atras" tamano={26} color={(color as string | undefined) ?? '#fff'} />
    </Pressable>
  );
}

/**
 * Adónde lleva la flecha cuando no hay pantalla anterior (se entró con un
 * enlace, se recargó la web o se llegó por una redirección).
 */
const DESTINO: Record<string, string> = {
  '/entrar': '/',
  '/menu': '/',
  '/tecnicas-lista': '/tecnicas',
  '/tecnicas-documento': '/tecnicas',
};

/**
 * Flecha de volver de todas las pantallas: vuelve a la anterior si la hay y,
 * si no, a la que le toca. La clave y la creación son la entrada de un jugador
 * nuevo: volver desde ellas cierra la sesión, como su botón de abajo. La
 * creación cambia la flecha para ir al paso anterior (asistente-creacion.tsx).
 */
export function AtrasCabecera({ color }: { color?: ColorValue }) {
  const ruta = usePathname();
  const { salir } = useSesion();
  const volver = () => {
    if (ruta === '/clave' || ruta === '/creacion') {
      salir().then(() => router.replace('/entrar'));
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace((DESTINO[ruta] ?? '/menu') as '/menu');
    }
  };
  return <BotonAtras color={color} onPress={volver} />;
}
