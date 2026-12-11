import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

import { authClient, URL_AUTH } from '@/api/auth-real';

const URL_API = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';
/** Adonde vuelve el navegador al terminar con Google en Android (abre la app). */
const VUELTA_APP = 'shinobigaiden://vuelta-google';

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
    // /vuelta-google del servidor local (escritorio/servidor.js).
    if (Platform.OS === 'web') {
      const callbackURL = `${window.location.origin}/vuelta-google`;
      return intentar(() => authClient.signIn.social({ provider: 'google', callbackURL }));
    }
    return entrarConGoogleAndroid();
  };

  // Android: Neon Auth no sabe redirigir fuera del navegador. Se pide la URL de
  // Google, se abre en una pestaña del navegador y Neon vuelve a /vuelta-google
  // del backend (dominio de confianza en Neon Auth), que reenvía a la app con el
  // «verifier». Ese verifier, junto con la cookie que guardó la primera petición,
  // se canjea por la sesión.
  const entrarConGoogleAndroid = async () => {
    try {
      const r = await authClient.signIn.social({
        provider: 'google',
        callbackURL: `${URL_API}/vuelta-google`,
        disableRedirect: true,
      });
      if (r.error) return traducirError(r.error.message);
      const url = (r.data as { url?: string } | null)?.url;
      if (!url) return traducirError(undefined);
      const vuelta = await WebBrowser.openAuthSessionAsync(url, VUELTA_APP);
      if (vuelta.type !== 'success') return 'No has terminado de entrar con Google.';
      const verifier = /[?&]neon_auth_session_verifier=([^&#]+)/.exec(vuelta.url)?.[1];
      if (!verifier) return 'Google no ha devuelto la sesión. Prueba otra vez.';
      await fetch(`${URL_AUTH}/get-session?neon_auth_session_verifier=${verifier}`, { credentials: 'include' });
      await refrescar();
      const sesion = await authClient.getSession();
      return sesion.data?.user ? null : 'Google no ha devuelto la sesión. Prueba otra vez.';
    } catch (e) {
      return traducirError(e instanceof Error ? e.message : undefined);
    }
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
