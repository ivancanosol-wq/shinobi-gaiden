import { createContext, useContext, useState, type ReactNode } from 'react';

import { reiniciarDemo } from '@/api/demo/demo';
import { WEB_REAL } from '@/api/modo';
import * as real from '@/api/sesion-real';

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

/** Demo web: cualquier correo y contraseña entran; no se envía nada a ningún sitio. */
function ProveedorDemo({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const dentro = async (email: string, nombre?: string) => {
    setUsuario({ id: 'demo', email, name: nombre ?? email.split('@')[0] });
    return null;
  };
  return (
    <Contexto.Provider
      value={{
        usuario,
        cargando: false,
        entrar: (e) => dentro(e),
        registrarse: (e, _c, n) => dentro(e, n),
        entrarConGoogle: () => dentro('demo@shinobi', 'Jugador'),
        salir: async () => {
          reiniciarDemo();
          setUsuario(null);
        },
      }}
    >
      {children}
    </Contexto.Provider>
  );
}

function useSesionDemo() {
  const c = useContext(Contexto);
  if (!c) throw new Error('useSesion fuera de ProveedorSesion');
  return c;
}

/** Web: la app de escritorio usa la sesión de verdad (sesion-real.tsx); la demo, la simulada. */
export const ProveedorSesion = WEB_REAL ? real.ProveedorSesion : ProveedorDemo;
export const useSesion: () => ContextoSesion = WEB_REAL ? real.useSesion : useSesionDemo;
