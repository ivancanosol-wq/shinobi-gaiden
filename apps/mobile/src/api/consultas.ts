import { keepPreviousData, QueryClient, useIsMutating, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { api } from '@/api/cliente';
import { ErrorApi } from '@/api/error-api';
import type {
  LanzaPlan,
  LecturaTurno,
  TecnicaCombate,
  Borrador,
  CategoriaCatalogo,
  ComprobacionBorrador,
  DatosFormulario,
  DocumentoTecnicas,
  EstadoPartida,
  EstadoTurno,
  HistoriaPJ,
  OpcionesDeTurno,
  PlanTurno,
  PlanSegundo,
  SegundoJugado,
  PreviaTurno,
  EstadoTienda,
  FichaPJ,
  InfoClave,
  PanelAdmin,
  MensajeChat,
  NinkenPedido,
  ModoChat,
  OpcionesReparto,
  OpcionesAprendizaje,
  ObjetivoAprendizaje,
  PedidoReparto,
  OpcionesCreacion,
  RespuestaChat,
  RespuestaCompra,
  RespuestaPendiente,
} from '@/api/tipos';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 2, staleTime: 15_000 },
  },
});

export const claves = {
  estado: ['estado'] as const,
  mensajes: (modo: ModoChat) => ['mensajes', modo] as const,
  ficha: ['ficha'] as const,
  clave: ['clave'] as const,
  turno: (modo: ModoChat) => ['turno', modo] as const,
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
    mutationKey: claves.turno(modo),
    mutationFn: (contenido: string) => turnoNarrador(cliente, modo, `/chat/${modo}/mensajes`, { contenido }),
  });
}

// ---------------------------------------------------------------------------
// Turnos del narrador (petición de Ivan, 13-12-2026). Un turno con Opus puede
// tardar más de un minuto y Android reenviaba solo la petición si la conexión se
// quedaba colgada: el reenvío chocaba con el primero (error) y la respuesta no
// salía hasta volver a entrar. Ahora cada envío lleva su id (un reenvío es el
// mismo turno) y, si el narrador tarda, el servidor contesta «pendiente» y la app
// pregunta con GET /chat/:modo/turno hasta que acaba (backend turnos.ts).

const PAUSA_TURNO_MS = 2500;
const LIMITE_TURNO_MS = 8 * 60_000;

function nuevoId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Corte de red o del proxy: el servidor puede seguir con el turno. */
function esCorte(e: unknown): boolean {
  if (!(e instanceof ErrorApi)) return true;
  return e.estado === 502 || e.estado === 504 || (e.estado >= 520 && e.estado <= 524);
}

const pausa = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function recargarChat(cliente: QueryClient, modo: ModoChat) {
  await Promise.all([
    cliente.fetchQuery({ queryKey: claves.mensajes(modo), queryFn: () => api<MensajeChat[]>(`/chat/${modo}/mensajes`), staleTime: 0 }),
    cliente.fetchQuery({ queryKey: claves.estado, queryFn: () => api<EstadoPartida>('/partida/estado'), staleTime: 0 }),
  ]);
}

/** Espera a que el servidor acabe el turno `id`; lanza el error del narrador si lo hubo. */
async function esperarTurno(modo: ModoChat, id: string) {
  const limite = Date.now() + LIMITE_TURNO_MS;
  let fallos = 0;
  while (Date.now() < limite) {
    await pausa(PAUSA_TURNO_MS);
    let t: EstadoTurno;
    try {
      t = await api<EstadoTurno>(`/chat/${modo}/turno`);
      fallos = 0;
    } catch (e) {
      if (++fallos > 6) throw e;
      continue;
    }
    const nuestro = 'id' in t && t.id === id;
    if (t.estado === 'en_curso' && nuestro) continue;
    if (t.estado === 'terminado' && nuestro) return;
    if (t.estado === 'error' && nuestro) throw new ErrorApi(t.codigo, t.motivo);
    // El servidor no conoce este envío: no llegó (o el servidor se reinició).
    throw new ErrorApi(0, 'El mensaje no llegó al narrador. Vuelve a enviarlo.');
  }
  throw new ErrorApi(0, 'El narrador está tardando demasiado. Sal y vuelve a entrar en la Sesión dentro de un rato.');
}

/** Manda un turno al narrador y deja el chat y el estado al día cuando acaba. */
async function turnoNarrador(cliente: QueryClient, modo: ModoChat, ruta: string, cuerpo: object = {}): Promise<void> {
  const id = nuevoId();
  let r: RespuestaChat | RespuestaPendiente;
  try {
    r = await api<RespuestaChat | RespuestaPendiente>(ruta, { method: 'POST', body: JSON.stringify({ ...cuerpo, id }) });
  } catch (e) {
    if (!esCorte(e)) throw e;
    r = { pendiente: true, id, estado: undefined as unknown as EstadoPartida };
  }
  if ('mensajes' in r) {
    cliente.setQueryData<MensajeChat[]>(claves.mensajes(modo), (previos = []) => [...previos, ...r.mensajes]);
    // Claude cambia el estado con herramientas: refrescamos barras y bloqueos.
    cliente.setQueryData(claves.estado, r.estado);
    return;
  }
  try {
    await esperarTurno(modo, id);
    await recargarChat(cliente, modo);
  } finally {
    cliente.setQueryData<EstadoTurno>(claves.turno(modo), { estado: 'libre' });
  }
}

/**
 * Al volver a un chat mientras el narrador sigue con un turno (se salió a mitad),
 * devuelve ese turno para enseñar «Escribiendo…» y recarga el chat cuando acaba.
 */
export function useTurnoEnCurso(modo: ModoChat): Extract<EstadoTurno, { estado: 'en_curso' }> | null {
  const cliente = useQueryClient();
  // Mientras este móvil espera su propio turno, ya pregunta él: aquí no.
  const propios = useIsMutating({ mutationKey: claves.turno(modo) });
  const q = useQuery({
    queryKey: claves.turno(modo),
    queryFn: () => api<EstadoTurno>(`/chat/${modo}/turno`),
    enabled: propios === 0,
    staleTime: 0,
    retry: false,
    refetchInterval: (consulta) => (consulta.state.data?.estado === 'en_curso' ? PAUSA_TURNO_MS : false),
  });
  const turno = propios === 0 && q.data?.estado === 'en_curso' ? q.data : null;
  const antes = useRef(false);
  useEffect(() => {
    if (antes.current && !turno) void recargarChat(cliente, modo).catch(() => {});
    antes.current = Boolean(turno);
  }, [turno, cliente, modo]);
  return turno;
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

/** Pantalla de administración: clave del servidor, usuarios y totales. */
export function useAdmin() {
  return useQuery({ queryKey: ['admin'], queryFn: () => api<PanelAdmin>('/admin') });
}

/** Cambios de la administración; cada uno devuelve el panel entero, que se guarda tal cual. */
export function useCambioAdmin() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (c:
      | { tipo: 'saldo'; codigo: string; euros: number }
      | { tipo: 'jugador'; codigo: string; sinTope?: boolean; bloqueado?: boolean; quitarClave?: boolean }
      | { tipo: 'clave'; clave: string | null }
      | { tipo: 'cambio'; eurosPorDolar: number }
      | { tipo: 'monedero'; dolares: number }) => {
      if (c.tipo === 'monedero') return api<PanelAdmin>('/admin/monedero', { method: 'POST', body: JSON.stringify({ dolares: c.dolares }) });
      if (c.tipo === 'cambio') return api<PanelAdmin>('/admin/cambio', { method: 'POST', body: JSON.stringify({ eurosPorDolar: c.eurosPorDolar }) });
      if (c.tipo === 'saldo') return api<PanelAdmin>('/admin/saldo', { method: 'POST', body: JSON.stringify({ codigo: c.codigo, euros: c.euros }) });
      if (c.tipo === 'jugador') {
        const { tipo: _, ...cuerpo } = c;
        return api<PanelAdmin>('/admin/jugador', { method: 'POST', body: JSON.stringify(cuerpo) });
      }
      return c.clave === null
        ? api<PanelAdmin>('/admin/clave', { method: 'DELETE' })
        : api<PanelAdmin>('/admin/clave', { method: 'PUT', body: JSON.stringify({ clave: c.clave }) });
    },
    onSuccess: (panel) => {
      cliente.setQueryData(['admin'], panel);
      cliente.invalidateQueries({ queryKey: claves.clave });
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

/** El nombre y el aspecto de los Ninken de un Inuzuka. */
export function useGuardarNinken() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (ninken: NinkenPedido[]) => api<{ ficha: FichaPJ; texto: string }>('/ficha/ninken', { method: 'PUT', body: JSON.stringify({ ninken }) }),
    onSuccess: (r) => cliente.setQueryData([...claves.ficha, 'datos'], r),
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
    mutationKey: claves.turno('SESION'),
    mutationFn: () => turnoNarrador(cliente, 'SESION', '/chat/SESION/iniciar'),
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

/** Mover a tu PJ tocando el mapa del combate (sin IA: lo comprueba el motor; Ivan, 20-12-2026). */
export function useMoverPJ() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (punto: { x: number; y: number; z?: number }) =>
      api<{ resumen: string; estado: EstadoPartida }>('/combate/mover', { method: 'POST', body: JSON.stringify(punto) }),
    onSuccess: (r) => cliente.setQueryData(claves.estado, r.estado),
  });
}

/** Técnicas y herramientas que puedes usar en este turno del combate (clave: el turno). */
export function useOpcionesDeTurno(clave: string) {
  return useQuery({ queryKey: ['combate', 'opciones', clave], queryFn: () => api<OpcionesDeTurno>('/combate/opciones') });
}

/** Lo que manda la app de las mejoras elegidas: las suyas y las prestadas, por su posición. */
const posiciones = (mejoras: LanzaPlan['mejoras']) => ({
  mejoras: (mejoras ?? []).filter((m) => !m.de).map((m) => m.indice),
  prestadas: (mejoras ?? []).filter((m) => m.de).map((m) => m.indice),
});

/** Una técnica con las mejoras que le pones: cambia su Chakra, su Rango y su Radio (Ivan, 22-12-2026). */
export function useTecnicaConMejoras(clave: string, id: string, mejoras: LanzaPlan['mejoras']) {
  const con = posiciones(mejoras);
  return useQuery({
    queryKey: ['combate', 'opciones', clave, id, con],
    queryFn: () => api<TecnicaCombate>('/combate/opciones', { method: 'POST', body: JSON.stringify({ id, ...con }) }),
    enabled: !!mejoras?.length,
    placeholderData: keepPreviousData,
    retry: false,
  });
}

/** Lo que no cambia el mapa: golpes, defensas básicas, armas y lo que no es una técnica. */
const NO_CAMBIA_EL_MAPA = /^(TAIJ|DEFE|BUKI|CLAVADA|REMEDIO|CONCENTRARSE|OCULTARSE|OLFATEAR|MARCAR|TOQUE|LIBERARSE)/;
/**
 * Cómo queda el mapa en cada segundo con lo que ya has decidido (Ivan, 28-12-2026): el muro que levantas en el 1 ya está
 * al elegir lo del 2, y el Tsūga te lleva. Lo calcula el motor, sin guardar nada; si falla, se sigue con el mapa de ahora.
 */
export function usePrevia(clave: string, acciones: { t: LanzaPlan; segundo: number }[], pasos: NonNullable<PlanTurno['pasos']>, activa: boolean) {
  const suyas = acciones.filter(({ t }) => !NO_CAMBIA_EL_MAPA.test(t.id) && (!t.apunta || t.hacia));
  const cuerpo = {
    acciones: suyas.map(({ t, segundo }) => ({ id: t.id, segundo, variante: t.variante, mejoras: posiciones(t.mejoras).mejoras, clon: t.clon, hacia: t.hacia, haciaNinken: t.haciaNinken })),
    pasos,
  };
  const hace = activa && suyas.length > 0;
  const { data, isLoading } = useQuery({
    queryKey: ['combate', 'previa', clave, cuerpo],
    queryFn: () => api<PreviaTurno>('/combate/previa', { method: 'POST', body: JSON.stringify(cuerpo) }),
    enabled: hace,
    retry: false,
    staleTime: Infinity,
  });
  return { segundos: hace ? (data?.segundos ?? []) : [], calculando: hace && isLoading };
}

/** Declarar el turno escribiendo (Ivan, 22-12-2026): Haiku rellena el formulario; no guarda nada. */
export function useLeerTurno() {
  return useMutation({
    mutationFn: (texto: string) => api<LecturaTurno>('/combate/leer', { method: 'POST', body: JSON.stringify({ texto }) }),
  });
}

/** Ventanas del turno: guarda lo que eliges; se puede cambiar hasta enviar el mensaje. */
export function usePlanTurno() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (plan: PlanTurno) => api<{ resumen: string; estado: EstadoPartida }>('/combate/plan', { method: 'POST', body: JSON.stringify(plan) }),
    onSuccess: (r) => cliente.setQueryData(claves.estado, r.estado),
  });
}

/** Declarar un turno que se para en cada segundo (Ivan, 29-12-2026): si algún rival declara después que tú, declara ahora. */
export function useDeclararTurno(alDeclarar: () => void) {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (turno: { texto: string } & Pick<PlanTurno, 'reacciones' | 'acciones'>) => api<{ estado: EstadoPartida }>('/combate/turno', { method: 'POST', body: JSON.stringify(turno) }),
    // Aquí y no en el `mutate`: al llegar el estado, la ventana que lo pidió ya no está.
    onSuccess: (r) => {
      alDeclarar();
      cliente.setQueryData(claves.estado, r.estado);
    },
  });
}

/** Jugar un segundo: el motor hace lo de los dos bandos y devuelve cómo queda el mapa. Sin IA. */
export function useJugarSegundo(alJugar: (jugado: SegundoJugado) => void) {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (plan: PlanSegundo) => api<{ jugado: SegundoJugado; estado: EstadoPartida }>('/combate/segundo', { method: 'POST', body: JSON.stringify(plan) }),
    onSuccess: (r) => {
      alJugar(r.jugado);
      cliente.setQueryData(claves.estado, r.estado);
    },
  });
}

/** Kōgu No Ketsugō: las armas que ya llevabas con herramientas atadas al empezar el combate; vacío, ninguna. */
export function usePrepararArmas() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (armas: { arma: string; lleva: string[] }[]) => api<{ resumen: string; estado: EstadoPartida }>('/combate/preparar', { method: 'POST', body: JSON.stringify({ armas }) }),
    onSuccess: (r) => {
      cliente.setQueryData(claves.estado, r.estado);
      return cliente.invalidateQueries({ queryKey: ['combate', 'opciones'] });
    },
  });
}

/** El hilo de un arma tuya clavada: soltarlo donde estás o volver a cogerlo. No gasta nada. */
export function useSoltarHilo() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (hilo: { numero: number; suelta: boolean }) => api<{ resumen: string; estado: EstadoPartida }>('/combate/hilo', { method: 'POST', body: JSON.stringify(hilo) }),
    onSuccess: (r) => {
      cliente.setQueryData(claves.estado, r.estado);
      return cliente.invalidateQueries({ queryKey: ['combate', 'opciones'] });
    },
  });
}

/** Kikaichū No Tate: encender o apagar los insectos que te protegen. No gasta nada. */
export function usePonerTate() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (activo: boolean) => api<{ resumen: string; estado: EstadoPartida }>('/combate/tate', { method: 'POST', body: JSON.stringify({ activo }) }),
    onSuccess: (r) => cliente.setQueryData(claves.estado, r.estado),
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
    mutationKey: claves.turno('APRENDIZAJE'),
    mutationFn: () => turnoNarrador(cliente, 'APRENDIZAJE', '/chat/APRENDIZAJE/iniciar'),
  });
}
