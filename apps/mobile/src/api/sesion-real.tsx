import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { authClient } from '@/api/auth-real';

interface Usuario {
  id: string;
  email: string;
  name?: string | null;
}

interface ContextoSesion {
  usuario: Usuario | null;
  cargando: boolean;
  entrar: (email: string, clave: string) => Promise<string | null>;
  registrarse: (email: string, clave: string, nombre: string) => Promise<string | null>;
  entrarConGoogle: () => Promise<string | null>;
  salir: () => Promise<void>;
}

const Contexto = createContext<ContextoSesion | null>(null);

/** Sesión del jugador con Neon Auth. Devuelve el mensaje de error o null. */
export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(true);

  const refrescar = useCallback(async () => {
    const r = await authClient.getSession();
    setUsuario((r.data?.user as Usuario | undefined) ?? null);
  }, []);

  useEffect(() => {
    refrescar().finally(() => setCargando(false));
  }, [refrescar]);

  // Neon Auth a veces devuelve { error } y a veces lanza una excepción (por
  // ejemplo, con la contraseña mal): las dos acaban en un mensaje para el jugador.
  const intentar = async (accion: () => Promise<{ error?: { message?: string } | null }>) => {
    try {
      const r = await accion();
      if (r.error) return traducirError(r.error.message);
      await refrescar();
      return null;
    } catch (e) {
      return traducirError(e instanceof Error ? e.message : undefined);
    }
  };

  const entrar = (email: string, clave: string) => intentar(() => authClient.signIn.email({ email, password: clave }));

  const registrarse = (email: string, clave: string, nombre: string) =>
    intentar(() => authClient.signUp.email({ email, password: clave, name: nombre }));

  const entrarConGoogle = async () => {
    // En el PC (app de escritorio) Google se abre en el navegador y vuelve a
    // /vuelta-google del servidor local (escritorio/servidor.js); en Android,
    // por el esquema de la app.
    const callbackURL = Platform.OS === 'web' ? `${window.location.origin}/vuelta-google` : 'shinobigaiden://';
    return intentar(() => authClient.signIn.social({ provider: 'google', callbackURL }));
  };

  const salir = async () => {
    await authClient.signOut().catch(() => {});
    setUsuario(null);
  };

  return (
    <Contexto.Provider value={{ usuario, cargando, entrar, registrarse, entrarConGoogle, salir }}>
      {children}
    </Contexto.Provider>
  );
}

export function useSesion() {
  const c = useContext(Contexto);
  if (!c) throw new Error('useSesion fuera de ProveedorSesion');
  return c;
}

function traducirError(mensaje?: string): string {
  if (!mensaje) return 'No se pudo completar. Inténtalo otra vez.';
  const m = mensaje.toLowerCase();
  if (m.includes('invalid') && (m.includes('password') || m.includes('email')))
    return 'Correo o contraseña incorrectos.';
  if (m.includes('already') || m.includes('exists')) return 'Ya hay una cuenta con ese correo.';
  if (m.includes('password') && (m.includes('short') || m.includes('length')))
    return 'La contraseña es demasiado corta.';
  return mensaje;
}
