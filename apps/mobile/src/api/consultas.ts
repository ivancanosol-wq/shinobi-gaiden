import { QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/api/cliente';
import type {
  Borrador,
  CategoriaCatalogo,
  ComprobacionBorrador,
  DatosFormulario,
  DocumentoTecnicas,
  EstadoPartida,
  HistoriaPJ,
  EstadoTienda,
  FichaPJ,
  InfoClave,
  MensajeChat,
  ModoChat,
  OpcionesReparto,
  OpcionesAprendizaje,
  ObjetivoAprendizaje,
  PedidoReparto,
  OpcionesCreacion,
  RespuestaChat,
  RespuestaCompra,
} from '@/api/tipos';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 2, staleTime: 15_000 },
  },
});

const claves = {
  estado: ['estado'] as const,
  mensajes: (modo: ModoChat) => ['mensajes', modo] as const,
  ficha: ['ficha'] as const,
  clave: ['clave'] as const,
};

/** Estado de la partida: menú, bloqueos y barras. */
export function useEstadoPartida() {
  return useQuery({
    queryKey: claves.estado,
    queryFn: () => api<EstadoPartida>('/partida/estado'),
  });
}

/** Historial de un chat. Al volver se retoma donde se dejó (app.md 4). */
export function useMensajes(modo: ModoChat) {
  return useQuery({
    queryKey: claves.mensajes(modo),
    queryFn: () => api<MensajeChat[]>(`/chat/${modo}/mensajes`),
  });
}

export function useEnviarMensaje(modo: ModoChat) {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (contenido: string) =>
      api<RespuestaChat>(`/chat/${modo}/mensajes`, {
        method: 'POST',
        body: JSON.stringify({ contenido }),
      }),
    onSuccess: (respuesta) => {
      cliente.setQueryData<MensajeChat[]>(claves.mensajes(modo), (previos = []) => [
        ...previos,
        ...respuesta.mensajes,
      ]);
      // Claude cambia el estado con herramientas: refrescamos barras y bloqueos.
      cliente.setQueryData(claves.estado, respuesta.estado);
    },
  });
}

/** Ficha visible del PJ (normas 5.3) ya formateada, sin datos internos de Claude. */
export function useTextoFicha() {
  return useQuery({
    queryKey: claves.ficha,
    queryFn: async () => (await api<{ texto: string }>('/ficha')).texto,
  });
}

/**
 * Ficha del PJ con datos (normas 5.3) para la pantalla de Ficha. El backend la
 * saca de estado-partida.md; si aún no sabe darla con datos, manda solo el texto.
 */
export function useFicha() {
  return useQuery({
    queryKey: [...claves.ficha, 'datos'],
    queryFn: () => api<{ ficha: FichaPJ | null; texto: string }>('/ficha'),
  });
}

/** normas-jugador.md (app.md 7). Cambia poco: se guarda una hora. */
export function useNormas() {
  return useQuery({
    queryKey: ['normas'],
    queryFn: async () => (await api<{ texto: string }>('/normas')).texto,
    staleTime: 60 * 60 * 1000,
  });
}

/** Clave de Anthropic del jugador y lo que lleva gastado (Ajustes). */
export function useClave() {
  return useQuery({ queryKey: claves.clave, queryFn: () => api<InfoClave>('/jugador/clave') });
}

/** Guarda (o borra, con null) la clave. El backend la comprueba con Anthropic y la cifra. */
export function useGuardarClave() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (clave: string | null) =>
      clave === null
        ? api<InfoClave>('/jugador/clave', { method: 'DELETE' })
        : api<InfoClave>('/jugador/clave', { method: 'PUT', body: JSON.stringify({ clave }) }),
    onSuccess: (info) => {
      cliente.setQueryData(claves.clave, info);
      // Se espera al estado nuevo antes de volver al menú (si no, el menú ve
      // aún «sin clave» y vuelve a mandar a /clave).
      return cliente.fetchQuery({
        queryKey: claves.estado,
        queryFn: () => api<EstadoPartida>('/partida/estado'),
        staleTime: 0,
      });
    },
  });
}

/** Opciones de los formularios de la creación (aldeas, clanes, rasgos, ramas). Cambian poco. */
export function useOpcionesCreacion() {
  return useQuery({
    queryKey: ['opcionesCreacion'],
    queryFn: () => api<OpcionesCreacion>('/creacion/opciones'),
    staleTime: 60 * 60 * 1000,
  });
}

/** Comprueba el borrador con el motor sin guardarlo. */
export function useComprobarBorrador() {
  return useMutation({
    mutationFn: (borrador: Borrador) =>
      api<ComprobacionBorrador>('/creacion/comprobar', { method: 'POST', body: JSON.stringify(borrador) }),
  });
}

/** Guarda el borrador; después el chat de Creación empieza con Claude. */
export function useGuardarBorrador() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (borrador: Borrador) =>
      api<ComprobacionBorrador>('/creacion/borrador', { method: 'PUT', body: JSON.stringify(borrador) }),
    onSuccess: () => {
      cliente.invalidateQueries({ queryKey: claves.mensajes('CREACION') });
      cliente.invalidateQueries({ queryKey: claves.estado });
    },
  });
}

/** Crea la ficha: Claude escribe el perfil y el retrato en una sola llamada. */
export function useTerminarCreacion() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (v: { borrador: Borrador; datos: DatosFormulario }) =>
      api<EstadoPartida>('/creacion/terminar', { method: 'POST', body: JSON.stringify(v) }),
    onSuccess: (estado) => {
      cliente.setQueryData(claves.estado, estado);
      cliente.invalidateQueries({ queryKey: claves.ficha });
    },
  });
}

/** Borrar personaje: la partida termina y se vuelve a la creación. */
export function useBorrarPersonaje() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: () => api<EstadoPartida>('/partida', { method: 'DELETE' }),
    onSuccess: (estado) => {
      cliente.setQueryData(claves.estado, estado);
      // Fuera todo lo de la partida anterior.
      cliente.removeQueries({ queryKey: claves.ficha });
      cliente.removeQueries({ queryKey: ['mensajes'] });
    },
  });
}

/**
 * «Entrar a la sesión»: si no hay misión en curso, el narrador abre la escena
 * sin que el jugador escriba nada. Con una misión a medias no hace nada.
 */
export function useIniciarSesion() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: () => api<RespuestaChat>('/chat/SESION/iniciar', { method: 'POST' }),
    onSuccess: (respuesta) => {
      cliente.setQueryData<MensajeChat[]>(claves.mensajes('SESION'), (previos = []) => [...previos, ...respuesta.mensajes]);
      cliente.setQueryData(claves.estado, respuesta.estado);
    },
  });
}

/** Lista de técnicas (app.md 8): categorías y botones. Sale de los docs; cambia poco. */
export function useCatalogoTecnicas() {
  return useQuery({
    queryKey: ['tecnicas'],
    queryFn: async () => (await api<{ categorias: CategoriaCatalogo[] }>('/tecnicas')).categorias,
    staleTime: 60 * 60 * 1000,
  });
}

/** Un documento de técnicas (o una parte, como un árbol de academia) ya troceado. */
export function useDocumentoTecnicas(documento: string, parte?: string) {
  return useQuery({
    queryKey: ['tecnicas', documento, parte ?? ''],
    queryFn: () =>
      api<DocumentoTecnicas>(
        `/tecnicas/${encodeURIComponent(documento)}${parte ? `?parte=${encodeURIComponent(parte)}` : ''}`,
      ),
    staleTime: 60 * 60 * 1000,
    enabled: !!documento,
  });
}

/** Tienda (app.md 9): lo que se ve en las estanterías, con precios ya ajustados al PJ, Ryos e inventario. */
export function useTienda() {
  return useQuery({
    queryKey: ['tienda'],
    queryFn: () => api<EstadoTienda>('/tienda'),
  });
}

/** Compra directa en la Tienda, sin IA: el backend la comprueba con el motor (normas 15). */
export function useComprar() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (pedido: { objeto: string; cantidad: number }) =>
      api<RespuestaCompra>('/tienda/comprar', { method: 'POST', body: JSON.stringify(pedido) }),
    onSuccess: (r) => {
      cliente.setQueryData(['tienda'], r.tienda);
      cliente.setQueryData(claves.estado, r.estado);
      cliente.invalidateQueries({ queryKey: claves.ficha });
    },
  });
}

/** Lo que se puede repartir al subir de nivel (app.md 6, normas 8.1). */
export function useOpcionesReparto() {
  return useQuery({
    queryKey: [...claves.ficha, 'reparto'],
    queryFn: () => api<OpcionesReparto>('/ficha/reparto'),
  });
}

/** Guarda el reparto; el backend lo comprueba con las normas. */
export function useRepartir() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (pedido: PedidoReparto) =>
      api<{ ficha: FichaPJ; texto: string }>('/ficha/reparto', { method: 'POST', body: JSON.stringify(pedido) }),
    onSuccess: (r) => {
      cliente.setQueryData([...claves.ficha, 'datos'], r);
      cliente.invalidateQueries({ queryKey: [...claves.ficha, 'reparto'] });
      // Vida y Chakra máximos cambian: barras del menú y de la sesión.
      cliente.invalidateQueries({ queryKey: claves.estado });
    },
  });
}

/** Diario de misiones y NPC conocidos (pantalla «Historia»). */
export function useHistoria() {
  return useQuery({ queryKey: ['historia'], queryFn: () => api<HistoriaPJ>('/historia') });
}

/** Misión de aprendizaje (app.md 5): lo que el PJ puede aprender, con rango y motivo de bloqueo del motor. */
export function useOpcionesAprendizaje() {
  return useQuery({
    queryKey: ['aprendizaje'],
    queryFn: () => api<OpcionesAprendizaje>('/aprendizaje/opciones'),
  });
}

/** Normas 12: tirada del elemento nuevo (se guarda hasta aprenderlo). */
export function useTirarElemento() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: () => api<{ elemento: string; opciones: OpcionesAprendizaje }>('/aprendizaje/tirar-elemento', { method: 'POST' }),
    onSuccess: (r) => cliente.setQueryData(['aprendizaje'], r.opciones),
  });
}

/** Empieza la misión con lo elegido; el backend lo comprueba con el motor. */
export function useEmpezarAprendizaje() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (objetivo: ObjetivoAprendizaje) =>
      api<{ estado: EstadoPartida }>('/aprendizaje/empezar', { method: 'POST', body: JSON.stringify({ objetivo }) }),
    onSuccess: (r) => {
      cliente.setQueryData(claves.estado, r.estado);
      cliente.invalidateQueries({ queryKey: ['aprendizaje'] });
    },
  });
}

/** El narrador abre la escena de la misión de aprendizaje (una vez por misión). */
export function useIniciarAprendizaje() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: () => api<RespuestaChat>('/chat/APRENDIZAJE/iniciar', { method: 'POST' }),
    onSuccess: (respuesta) => {
      cliente.setQueryData<MensajeChat[]>(claves.mensajes('APRENDIZAJE'), (previos = []) => [...previos, ...respuesta.mensajes]);
      cliente.setQueryData(claves.estado, respuesta.estado);
    },
  });
}
