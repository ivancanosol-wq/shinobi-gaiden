import { useQuery } from '@tanstack/react-query';
import { usePathname } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { almacen } from '@/components/almacen';
import { api } from '@/api/cliente';
import type { Aldea, EstadoPartida, Rango } from '@/api/tipos';
import { useSesion } from '@/api/sesion';
import { Paisaje } from '@/aldeas';
import { Ambiente } from '@/components/ambiente';
import { Cenefa } from '@/components/cenefa';
import { estilosTexto, paletas, paletasRenegado, type IdTema, type Paleta } from '@/theme';

/** Lo que se elige en Ajustes: el original de la app, el de la aldea del PJ o el de una aldea concreta. */
export type TemaElegido = IdTema | 'ALDEA';

interface ValorTema {
  tema: IdTema;
  paleta: Paleta;
  texto: ReturnType<typeof estilosTexto>;
  /** Aldea del PJ según el backend (null si aún no tiene). */
  aldea: Aldea | null;
  /**
   * Símbolo que identifica al PJ (avatar, cabecera, tarjeta del menú): siempre
   * el de su aldea, aunque haya elegido otro tema. El tema solo cambia colores
   * y paisaje. Null en las pantallas comunes.
   */
  simbolo: Aldea | null;
  /** El PJ es renegado: tema de ceniza y símbolo tachado. */
  renegado: boolean;
  /** Rango shinobi del PJ: adornos del medallón y del menú (src/rangos.ts). */
  rango: Rango | null;
  /** Recompensa de nivel 10: puede elegir también los temas de las otras aldeas. */
  temaLibre: boolean;
  /** Tema elegido por el jugador; de serie, el de la aldea de su PJ (ALDEA). */
  elegido: TemaElegido;
  setElegido: (t: TemaElegido) => void;
  /** Solo para probar los temas en desarrollo (pantalla /temas). */
  prueba: IdTema | null;
  setPrueba: (t: IdTema | null) => void;
  setPruebaRenegado: (r: boolean) => void;
  setPruebaRango: (r: Rango) => void;
}

const Contexto = createContext<ValorTema | null>(null);

/** El tema elegido se guarda en el teléfono, uno por cuenta. */
const claveElegido = (usuarioId: string) => `tema-elegido-${usuarioId}`;
const TEMAS_VALIDOS = new Set<string>(['COMUN', 'ALDEA', 'KONOHA', 'KIRI', 'SUNA', 'IWA', 'KUMO']);

/** El inicio y el login siempre usan el estilo común (pergamino). */
const RUTAS_COMUNES = new Set(['/', '/entrar']);

/**
 * Decide el tema activo (Ivan, 24-12-2026): el de la aldea del PJ, salvo que el jugador elija otro en Ajustes.
 * El original de la app (COMUN) está siempre disponible; los de las demás aldeas, con la recompensa de nivel 10.
 */
export function ProveedorTema({ children }: { children: ReactNode }) {
  const ruta = usePathname();
  const { usuario } = useSesion();
  // Lee el estado que ya carga el menú (misma clave y misma petición que
  // api/consultas.ts). No lo pide por su cuenta (enabled: false), pero lleva
  // la petición por si React Query la usa al refrescar.
  const { data: estado } = useQuery<EstadoPartida>({
    queryKey: ['estado'],
    queryFn: () => api<EstadoPartida>('/partida/estado'),
    enabled: false,
  });
  const [prueba, setPrueba] = useState<IdTema | null>(null);
  const [pruebaRenegado, setPruebaRenegado] = useState<boolean | null>(null);
  const [pruebaRango, setPruebaRango] = useState<Rango | null>(null);
  // Tema elegido, guardado junto a la cuenta a la que pertenece: al cambiar de
  // cuenta deja de valer sin tener que borrarlo.
  const [guardado, setGuardado] = useState<{ cuenta: string; tema: TemaElegido } | null>(null);
  const elegido = usuario && guardado?.cuenta === usuario.id ? guardado.tema : 'ALDEA';

  // Carga el tema elegido de esta cuenta.
  useEffect(() => {
    if (!usuario) return;
    const cuenta = usuario.id;
    almacen.leer(claveElegido(cuenta))
      .then((v) => setGuardado({ cuenta, tema: v && TEMAS_VALIDOS.has(v) ? (v as TemaElegido) : 'ALDEA' }))
      .catch(() => {});
  }, [usuario]);

  const setElegido = useCallback(
    (t: TemaElegido) => {
      if (!usuario) return;
      setGuardado({ cuenta: usuario.id, tema: t });
      almacen.guardar(claveElegido(usuario.id), t).catch(() => {});
    },
    [usuario],
  );

  const aldea = usuario ? (estado?.aldea ?? null) : null;
  const temaLibre = usuario ? (estado?.temaLibre ?? false) : false;
  const rutaComun = RUTAS_COMUNES.has(ruta);
  const delJugador: IdTema = elegido !== 'ALDEA' && (elegido === 'COMUN' || temaLibre) ? elegido : (aldea ?? 'COMUN');
  const tema: IdTema = rutaComun ? 'COMUN' : (prueba ?? delJugador);

  // También con el tema original, que no tiene versión de ceniza: el símbolo de la aldea sale tachado.
  const renegado = !rutaComun && (pruebaRenegado ?? (usuario ? (estado?.renegado ?? false) : false));

  const rango = rutaComun ? null : (pruebaRango ?? (usuario ? (estado?.rango ?? null) : null));

  const valor = useMemo<ValorTema>(() => {
    const paleta = tema !== 'COMUN' && renegado ? paletasRenegado[tema] : paletas[tema];
    return {
      tema,
      paleta,
      texto: estilosTexto(paleta),
      aldea,
      simbolo: rutaComun ? null : (aldea ?? (tema === 'COMUN' ? null : tema)),
      renegado,
      rango,
      temaLibre,
      elegido,
      setElegido,
      prueba,
      setPrueba,
      setPruebaRenegado,
      setPruebaRango,
    };
  }, [tema, rutaComun, aldea, renegado, rango, temaLibre, elegido, setElegido, prueba]);

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useTema(): ValorTema {
  const valor = useContext(Contexto);
  if (!valor) {
    const paleta = paletas.COMUN;
    return {
      tema: 'COMUN',
      paleta,
      texto: estilosTexto(paleta),
      aldea: null,
      simbolo: null,
      renegado: false,
      rango: null,
      temaLibre: false,
      elegido: 'ALDEA',
      setElegido: () => {},
      prueba: null,
      setPrueba: () => {},
      setPruebaRenegado: () => {},
      setPruebaRango: () => {},
    };
  }
  return valor;
}

/** Envuelve cada pantalla con el papel y el paisaje del tema activo. */
export function FondoTema({ children }: { children: ReactNode }) {
  const { tema, paleta, renegado } = useTema();
  // El inicio no tiene cabecera y apenas lleva texto: enseña el paisaje a todo color.
  const inicio = usePathname() === '/';
  return (
    <View style={{ flex: 1, backgroundColor: paleta.fondo }}>
      <Paisaje tema={tema} paleta={paleta} renegado={renegado} vivo={inicio} />
      <Ambiente tema={tema} renegado={renegado} />
      {inicio ? null : <Cenefa />}
      {children}
    </View>
  );
}
