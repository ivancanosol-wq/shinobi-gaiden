import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useMemo, type ReactNode } from 'react';

import { api } from '@/api/cliente';
import { useSesion } from '@/api/sesion';
import { ContextoNormas, type ExtrasNormas } from '@/components/markdown';

/**
 * Hace que en cualquier pantalla (Lista de técnicas, ficha…) las referencias a
 * las normas («sección 13.7», «normas 11», «10.1») abran «Normas del juego» en
 * esa sección. La pantalla de Normas pone su propio contexto encima.
 */
export function ProveedorEnlacesNormas({ children }: { children: ReactNode }) {
  // Mismo dato que useNormas, pero solo con la sesión iniciada.
  const { usuario } = useSesion();
  const { data } = useQuery({
    queryKey: ['normas'],
    queryFn: async () => (await api<{ texto: string }>('/normas')).texto,
    staleTime: 60 * 60 * 1000,
    enabled: !!usuario,
  });
  const router = useRouter();
  const valor = useMemo<ExtrasNormas | null>(() => {
    if (!data) return null;
    const numeros = new Set([
      ...[...data.matchAll(/^## (\d+)\./gm)].map((m) => m[1]),
      ...[...data.matchAll(/^### (\d+\.\d+) /gm)].map((m) => m[1]),
    ]);
    return {
      existe: (n) => numeros.has(n),
      irA: (n) => router.push({ pathname: '/normas', params: { seccion: n } }),
      terminos: new Map(),
      verTermino: () => {},
    };
  }, [data, router]);
  return <ContextoNormas.Provider value={valor}>{children}</ContextoNormas.Provider>;
}
