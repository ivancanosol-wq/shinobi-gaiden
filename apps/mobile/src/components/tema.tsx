import { useQuery } from '@tanstack/react-query';
import { usePathname } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { almacen } from '@/components/almacen';
import { api } from '@/api/cliente';
import type { Aldea, EstadoPartida } from '@/api/tipos';
import { useSesion } from '@/api/sesion';
import { Paisaje } from '@/aldeas';
import { Ambiente } from '@/components/ambiente';
import { Cenefa } from '@/components/cenefa';
import { estilosTexto, paletas, paletasRenegado, type IdTema, type Paleta } from '@/theme';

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
  /** Recompensa de nivel 10: puede elegir el tema en Ajustes. */
  temaLibre: boolean;
  /** Tema elegido por el jugador (null = el de su aldea). */
  elegido: IdTema | null;
  setElegido: (t: IdTema | null) => void;
  /** Solo para probar los temas en desarrollo (pantalla /temas). */
  prueba: IdTema | null;
  setPrueba: (t: IdTema | null) => void;
  setPruebaRenegado: (r: boolean) => void;
}

const Contexto = createContext<ValorTema | null>(null);

/** El tema elegido se guarda en el teléfono, uno por cuenta. */
const claveElegido = (usuarioId: string) => `tema-elegido-${usuarioId}`;
const TEMAS_VALIDOS = new Set<string>(['KONOHA', 'KIRI', 'SUNA', 'IWA', 'KUMO']);

/** El inicio y el login siempre usan el estilo común (pergamino). */
const RUTAS_COMUNES = new Set(['/', '/entrar']);

/**
 * Decide el tema activo: común en inicio y login; en el resto, el elegido en
 * Ajustes si ya tiene la recompensa de nivel 10, y si no el de la aldea del PJ.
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
  // Tema elegido, guardado junto a la cuenta a la que pertenece: al cambiar de
  // cuenta deja de valer sin tener que borrarlo.
  const [guardado, setGuardado] = useState<{ cuenta: string; tema: IdTema | null } | null>(null);
  const elegido = usuario && guardado?.cuenta === usuario.id ? guardado.tema : null;

  // Carga el tema elegido de esta cuenta.
  useEffect(() => {
    if (!usuario) return;
    const cuenta = usuario.id;
    almacen.leer(claveElegido(cuenta))
      .then((v) => setGuardado({ cuenta, tema: v && TEMAS_VALIDOS.has(v) ? (v as IdTema) : null }))
      .catch(() => {});
  }, [usuario]);

  const setElegido = useCallback(
    (t: IdTema | null) => {
      if (!usuario) return;
      setGuardado({ cuenta: usuario.id, tema: t });
      const clave = claveElegido(usuario.id);
      (t ? almacen.guardar(clave, t) : almacen.borrar(clave)).catch(() => {});
    },
    [usuario],
  );

  const aldea = usuario ? (estado?.aldea ?? null) : null;
  const temaLibre = usuario ? (estado?.temaLibre ?? false) : false;
  const tema: IdTema = RUTAS_COMUNES.has(ruta)
    ? 'COMUN'
    : (prueba ?? (temaLibre && elegido ? elegido : null) ?? aldea ?? 'COMUN');

  const renegado =
    tema !== 'COMUN' && (pruebaRenegado ?? (usuario ? (estado?.renegado ?? false) : false));

  const valor = useMemo<ValorTema>(() => {
    const paleta = tema !== 'COMUN' && renegado ? paletasRenegado[tema] : paletas[tema];
    return {
      tema,
      paleta,
      texto: estilosTexto(paleta),
      aldea,
      simbolo: tema === 'COMUN' ? null : (aldea ?? tema),
      renegado,
      temaLibre,
      elegido,
      setElegido,
      prueba,
      setPrueba,
      setPruebaRenegado,
    };
  }, [tema, aldea, renegado, temaLibre, elegido, setElegido, prueba]);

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
      temaLibre: false,
      elegido: null,
      setElegido: () => {},
      prueba: null,
      setPrueba: () => {},
      setPruebaRenegado: () => {},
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
