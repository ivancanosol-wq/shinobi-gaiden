/**
 * Turnos del narrador que siguen aunque se corte la conexión (petición de Ivan,
 * 13-12-2026). Un turno con Opus puede tardar más de un minuto; Android reenvía
 * solo la petición si la conexión se queda colgada y el segundo envío chocaba con
 * el primero. Ahora el servidor espera un rato: si el narrador acaba, contesta
 * como siempre; si no, contesta «pendiente» y la app pregunta con
 * GET /chat/:modo/turno hasta que acaba. Cada envío lleva su id: un reenvío con
 * el mismo id es el mismo turno, no otro.
 */

export type EstadoTurno =
  | { estado: 'libre' }
  | { estado: 'en_curso'; id: string | null; contenido: string | null }
  | { estado: 'terminado'; id: string | null }
  | { estado: 'error'; id: string | null; codigo: number; motivo: string };

interface Registro {
  id: string | null;
  contenido: string | null;
  terminado: boolean;
  error?: { codigo: number; motivo: string };
  hasta: number;
}

export type ResultadoTurno<T> = { listo: true; valor: T } | { listo: false };

/** Lo que se recuerda de un turno acabado, para quien pregunta tarde. */
const RECUERDO_MS = 30 * 60 * 1000;

export class TurnosEnCurso {
  private registros = new Map<string, Registro>();

  constructor(private leerError: (e: unknown) => { codigo: number; motivo: string } | null) {}

  estado(clave: string): EstadoTurno {
    const r = this.registros.get(clave);
    if (!r || (r.terminado && r.hasta < Date.now())) return { estado: 'libre' };
    if (!r.terminado) return { estado: 'en_curso', id: r.id, contenido: r.contenido };
    if (r.error) return { estado: 'error', id: r.id, ...r.error };
    return { estado: 'terminado', id: r.id };
  }

  /**
   * Lanza el turno y espera hasta `esperaMs`. Si ya hay uno en curso con el mismo
   * id, no lanza otro: devuelve «pendiente». Con otro id, `ocupado` decide el error.
   * Los errores que llegan antes de `esperaMs` se lanzan aquí mismo.
   */
  async lanzar<T>(
    clave: string,
    id: string | null,
    contenido: string | null,
    crear: () => Promise<T>,
    esperaMs: number,
    ocupado: () => Error,
  ): Promise<ResultadoTurno<T>> {
    const previo = this.registros.get(clave);
    if (previo && !previo.terminado) {
      if (id && previo.id === id) return { listo: false };
      throw ocupado();
    }
    // Reenvío de un turno ya acabado: no se repite; la app pregunta y recoge lo guardado.
    if (id && previo?.id === id && previo.hasta >= Date.now()) return { listo: false };
    const registro: Registro = { id, contenido, terminado: false, hasta: Infinity };
    this.registros.set(clave, registro);
    const promesa = crear();
    promesa.then(
      () => {
        registro.terminado = true;
        registro.hasta = Date.now() + RECUERDO_MS;
      },
      (e: unknown) => {
        registro.terminado = true;
        registro.hasta = Date.now() + RECUERDO_MS;
        registro.error = this.leerError(e) ?? { codigo: 500, motivo: 'El narrador no pudo contestar. Inténtalo otra vez.' };
      },
    );
    let temporizador: ReturnType<typeof setTimeout> | undefined;
    const espera = new Promise<'espera'>((r) => {
      temporizador = setTimeout(() => r('espera'), esperaMs);
    });
    try {
      const primero = await Promise.race([promesa, espera]);
      if (primero === 'espera') return { listo: false };
      return { listo: true, valor: primero as T };
    } finally {
      clearTimeout(temporizador);
    }
  }
}
