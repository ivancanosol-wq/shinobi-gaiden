import { readFile } from 'node:fs/promises';
import path from 'node:path';

import cors from '@fastify/cors';
import { ataquesContraPJ, maximoDeNinken, moverPJ, panelCombate, planearPJ, ponerTate, prepararAntes, porSegundos, SEGUNDOS, seguirPlan, soltarHilo, type LanzaPlan, type PlanPJ, nivelPorExp, tratoPorVinculo, type Combate } from '@shinobi/motor';
import Fastify from 'fastify';

import type { VerificarToken } from './auth.js';
import { abrirChat, estaConectado, iniciarAprendizaje, iniciarSesion, declararEnSegundos, turno, type ContextoTurno } from './chat.js';
import { comprobarObjetivo, entradaAprendizaje, motivoNoDisponible, opcionesApp, tirarElementoNuevo } from './aprendizaje.js';
import { MISION_PRISMA } from './herramientas/sesion.js';
import type { DatosSesion } from './datos-sesion.js';
import { cifrar, descifrar } from './cifrado.js';
import { gastoMicro } from './gasto.js';
import { leerTurno } from './leer-turno.js';
import { enLeccion, leerLeccion } from './leccion.js';
import { ErrorHerramienta, ErrorNarrador, type Narrador } from './claude.js';
import { guardandoAlFinal, jugarSegundo } from './segundo-a-segundo.js';
import { MODOS, type Datos, type DatosJugador } from './datos.js';
import { leerPrevia, previaDelTurno } from './previa.js';
import { defensaDelPlan, lanzarDelPlan, type ConPedido, loQueLleva, opcionesDeTurno, tecnicaConMejoras, type ConMejoras, type OpcionesDeTurno, type TecnicaCombate } from './tecnicas-combate.js';
import { especialidadesDelPJ } from './especialidades.js';
import { leerNinken, ninkenDeFicha } from './ninken.js';
import { calcularEstado, leerAtributos, tienePuntosSinRepartir } from './estado.js';
import { opcionesCreacion } from './creacion.js';
import { terminarCreacion, type DatosFormulario } from './creacion-final.js';
import type { Redactor } from './redactor.js';
import { fichaParaApp } from './ficha-datos.js';
import { aplicarReparto, opcionesReparto, type PedidoRepartoApp } from './reparto.js';
import { comprarEnTienda, ErrorTienda, estadoTienda } from './tienda.js';
import { textoFicha } from './ficha-texto.js';
import { catalogoTecnicas, documentoTecnicas } from './tecnicas.js';
import { comprobarBorrador, type Borrador } from './herramientas/ficha.js';
import { TurnosEnCurso } from './turnos.js';
import type { MensajeChat } from './datos.js';
import { apuntarPresencia } from './cache-viva.js';

/**
 * Servidor HTTP con el contrato app ↔ backend de CLAUDE.md.
 * Todas las rutas salvo /salud piden el JWT de Neon Auth.
 * Los errores van siempre como `{ motivo }` con su código HTTP.
 */

export interface Dependencias {
  verificarToken: VerificarToken;
  datos: Datos;
  /** Narrador que usa la clave de Anthropic que se le pasa. */
  narradorPara: (apiKey: string) => Narrador;
  /** Misión, NPC y memoria de la partida (Sesión). */
  sesion: DatosSesion;
  /** Llamada única con salida JSON (final de la creación). */
  redactorPara: (apiKey: string) => Redactor;
  /** Comprueba una clave nueva antes de guardarla. */
  comprobarClave: (apiKey: string) => Promise<'ok' | 'no_valida' | 'error'>;
  /** CLAVE_CIFRADO del .env. */
  claveMaestra: string;
  /** La clave del servidor: con saldo, o sin tope para los de CLAVE_SERVIDOR_PARA. */
  claveServidor?: { clave: string; jugadores: string[] };
  /** Ids que pueden recargar saldo (ADMINISTRADORES). */
  administradores?: string[];
  rutaDocs: string;
  registros?: boolean;
  /** Cuánto espera el servidor al narrador antes de contestar «pendiente» (turnos.ts). */
  esperaTurnoMs?: number;
}

declare module 'fastify' {
  interface FastifyRequest {
    jugadorId: string;
  }
}

/** Dónde se guarda la clave del servidor que se pone desde la app. */
const AJUSTE_CLAVE = 'clave_servidor';
/** Euros por dólar: el saldo va en euros y Anthropic cobra en dólares (Ivan, 23-12-2026). Se cambia en Administración. */
const AJUSTE_CAMBIO = 'euros_por_dolar';
/** Lo último apuntado del monedero de la API: dólares, gasto acumulado en ese momento y fecha. */
const AJUSTE_MONEDERO = 'monedero_api';
export const CAMBIO_INICIAL = 0.86;

/** Nivel del PJ que desbloquea elegir el tema de la app. */
const NIVEL_TEMA_LIBRE = 10;

/** Tope técnico para no mandar a Claude textos enormes por error. */
const LARGO_MAXIMO_MENSAJE = 4000;

/** Id de un envío de la app (para reconocer los reenvíos), o null. */
function leerId(id: unknown): string | null {
  return typeof id === 'string' && id.length > 0 && id.length <= 64 ? id : null;
}

export class ErrorConMotivo extends Error {
  constructor(
    public estado: number,
    motivo: string,
  ) {
    super(motivo);
  }
}

export function construirServidor(depsRecibidas: Dependencias) {
  const app = Fastify({ logger: depsRecibidas.registros ?? false });

  /** Euros por dólar guardados en Administración, en memoria hasta que cambien. */
  let cambioGuardado: number | null = null;
  async function cambio(): Promise<number> {
    if (cambioGuardado === null) {
      const texto = await depsRecibidas.datos.ajuste(AJUSTE_CAMBIO).catch(() => null);
      const n = Number(texto);
      cambioGuardado = texto && Number.isFinite(n) && n > 0 ? n : CAMBIO_INICIAL;
    }
    return cambioGuardado;
  }
  // El gasto se apunta en dólares (lo que cobra Anthropic) y se descuenta del saldo en euros.
  const datosBase = depsRecibidas.datos;
  const deps: Dependencias = {
    ...depsRecibidas,
    datos: { ...datosBase, sumarGasto: async (id, micro) => datosBase.sumarGasto(id, micro, Math.round(micro * (await cambio()))) },
  };

  /**
   * La clave del servidor: la que se pone en la pantalla de administración (tabla Ajuste,
   * cifrada) o, si no hay, ANTHROPIC_API_KEY de Render. Se guarda en memoria hasta que cambie.
   */
  let claveGuardada: { valor: string | null } | null = null;
  async function claveDelServidor(): Promise<{ clave: string; origen: 'app' | 'servidor' } | null> {
    if (!claveGuardada) {
      const cifrada = await deps.datos.ajuste(AJUSTE_CLAVE).catch(() => null);
      claveGuardada = { valor: cifrada ? descifrar(cifrada, deps.claveMaestra) : null };
    }
    if (claveGuardada.valor) return { clave: claveGuardada.valor, origen: 'app' };
    return deps.claveServidor ? { clave: deps.claveServidor.clave, origen: 'servidor' } : null;
  }

  /** Sin tope: marcado en la administración o en CLAVE_SERVIDOR_PARA. El administrador también tiene tope (Ivan, 23-12-2026). */
  const sinTopeDe = (jugadorId: string, j: DatosJugador | null) =>
    Boolean(j?.sinTope || sinTopeFijo(jugadorId, j));
  /** Sin tope que no se quita desde la app: CLAVE_SERVIDOR_PARA. */
  const sinTopeFijo = (jugadorId: string, _j?: unknown) => Boolean(deps.claveServidor?.jugadores.includes(jugadorId));

  /**
   * La clave con la que se llama a Claude por este jugador, o null si no puede jugar: nada si
   * está pausado; la suya; si no, la del servidor sin tope o mientras le quede saldo.
   */
  async function claveDe(jugadorId: string): Promise<string | null> {
    const j = await deps.datos.jugador(jugadorId);
    if (j?.bloqueado) return null;
    // Todos juegan con la clave del servidor (Ivan, 23-12-2026): las claves propias que
    // quedaran guardadas ya no se usan, para que nadie se atasque con una caducada.
    const servidor = await claveDelServidor();
    if (!servidor) return null;
    if (sinTopeDe(jugadorId, j)) return servidor.clave;
    if ((j?.saldoMicro ?? 0) > 0) return servidor.clave;
    return null;
  }

  /** Por qué no puede jugar: pausado, sin clave propia, o sin saldo si hay clave del servidor. */
  async function sinClave(jugadorId: string): Promise<ErrorConMotivo> {
    const j = await deps.datos.jugador(jugadorId);
    if (j?.bloqueado) return new ErrorConMotivo(403, 'Tu cuenta está en pausa. Habla con quien te invitó.');
    return new ErrorConMotivo(
      402,
      (await claveDelServidor())
        ? 'Te has quedado sin saldo para jugar. Pídele a quien lleva el juego que te lo recargue.'
        : 'El juego todavía no tiene clave de Anthropic. Avisa a quien lleva el juego.',
    );
  }

  /** Administrador: marcado en su cuenta (Jugador.administrador) o en ADMINISTRADORES de Render. Va por cuenta, no por personaje. */
  const esAdministrador = (jugadorId: string, j?: { administrador?: boolean } | null) =>
    Boolean(j?.administrador || deps.administradores?.includes(jugadorId));
  /** Código corto para que un amigo le diga a Ivan a quién recargar. */
  const codigoDe = (jugadorId: string) => jugadorId.replace(/-/g, '').slice(0, 8).toUpperCase();
  async function soloAdministrador(jugadorId: string) {
    if (!esAdministrador(jugadorId, await deps.datos.jugador(jugadorId))) throw new ErrorConMotivo(403, 'Solo para administradores.');
  }
  /** El usuario de un código (de la lista de administración). */
  async function porCodigo(codigo: unknown) {
    const c = typeof codigo === 'string' ? codigo.trim().toUpperCase() : '';
    const encontrados = (await deps.datos.listaJugadores()).filter((j) => codigoDe(j.id) === c);
    if (encontrados.length !== 1) throw new ErrorConMotivo(404, `No hay ningún jugador con el código ${c || '(vacío)'}.`);
    return encontrados[0]!;
  }

  /** Está en la lección de la academia, que va sin IA: no pide clave ni saldo (leccion.ts; Ivan, 26-12-2026). */
  const sinIA = async (partidaId: string) => enLeccion((await deps.sesion.contexto(partidaId)).mision);

  async function estadoDe(jugadorId: string) {
    const [partida, clave, jugador] = await Promise.all([
      deps.datos.partidaDe(jugadorId),
      claveDe(jugadorId),
      deps.datos.jugador(jugadorId),
    ]);
    // Recompensa off-rol (decisión de Ivan, 01-12-2026): llevar un PJ a nivel 10
    // desbloquea para siempre elegir el tema de la app, aunque el PJ muera.
    let temaLibre = jugador?.temaLibre ?? false;
    if (!temaLibre && partida.ficha && nivelPorExp(partida.ficha.exp) >= NIVEL_TEMA_LIBRE) {
      await deps.datos.desbloquearTemaLibre(jugadorId);
      temaLibre = true;
    }
    return { ...calcularEstado(partida), tieneClave: clave !== null || (!jugador?.bloqueado && Boolean(partida.misionActiva) && (await sinIA(partida.id))), temaLibre };
  }

  async function infoClave(jugadorId: string) {
    const j = await deps.datos.jugador(jugadorId);
    const servidor = await claveDelServidor();
    const sinTope = Boolean(servidor) && sinTopeDe(jugadorId, j);
    const conSaldo = Boolean(servidor) && !sinTope;
    const bloqueado = Boolean(j?.bloqueado);
    return {
      tieneClave: !bloqueado && (sinTope || (conSaldo && (j?.saldoMicro ?? 0) > 0)),
      claveFinal: null,
      gastoEuros: ((j?.gastoMicro ?? 0) * (await cambio())) / 1e6,
      saldoEuros: conSaldo ? (j?.saldoMicro ?? 0) / 1e6 : null,
      hayClaveServidor: Boolean(servidor),
      codigo: codigoDe(jugadorId),
      administrador: esAdministrador(jugadorId, j),
      bloqueado,
    };
  }

  /**
   * Monedero de la API (Ivan, 26-12-2026): Anthropic no da el saldo por la API, así que se calcula con el que
   * apunta el administrador (en dólares, como en la consola) menos lo que ha gastado el juego desde entonces.
   */
  async function monedero(gastoMicroTotal: number, eurosPorDolar: number) {
    const texto = await deps.datos.ajuste(AJUSTE_MONEDERO);
    if (!texto) return null;
    const apunte = JSON.parse(texto) as { dolares: number; gastoMicro: number; fecha: string };
    const gastado = (gastoMicroTotal - apunte.gastoMicro) / 1e6;
    const quedan = apunte.dolares - gastado;
    return {
      dolares: quedan,
      euros: quedan * eurosPorDolar,
      apuntadoDolares: apunte.dolares,
      gastadoDolares: gastado,
      fecha: apunte.fecha,
    };
  }
  const gastoTotal = (lista: { gastoMicro: number }[]) => lista.reduce((t, j) => t + j.gastoMicro, 0);

  /** Todo lo de la pantalla de administración (Ivan, 23-12-2026). */
  async function panelAdmin() {
    const servidor = await claveDelServidor();
    const eurosPorDolar = await cambio();
    const lista = await deps.datos.listaJugadores();
    const jugadores = lista.map((j) => ({
      codigo: codigoDe(j.id),
      correo: j.correo ?? null,
      nombre: j.nombre ?? null,
      alta: j.alta ?? null,
      nombrePJ: j.nombrePJ,
      nivelPJ: typeof j.expPJ === 'number' ? nivelPorExp(j.expPJ) : null,
      clavePropia: j.clavePropia,
      sinTope: Boolean(j.sinTope || sinTopeFijo(j.id, j)),
      sinTopePorServidor: sinTopeFijo(j.id, j),
      bloqueado: Boolean(j.bloqueado),
      administrador: esAdministrador(j.id, j),
      saldoEuros: j.saldoMicro / 1e6,
      gastoEuros: (j.gastoMicro * eurosPorDolar) / 1e6,
    }));
    return {
      claveServidor: servidor ? { origen: servidor.origen, final: servidor.clave.slice(-4) } : null,
      jugadores,
      eurosPorDolar,
      monedero: await monedero(gastoTotal(lista), eurosPorDolar),
      totales: {
        jugadores: jugadores.length,
        gastoEuros: jugadores.reduce((t, j) => t + j.gastoEuros, 0),
        saldoEuros: jugadores.filter((j) => !j.sinTope).reduce((t, j) => t + Math.max(0, j.saldoEuros), 0),
      },
    };
  }

  // La app nativa no necesita CORS; esto es para probar desde Expo web.
  // PUT y DELETE hacen falta para guardar o borrar la clave de Anthropic.
  app.register(cors, { origin: true, methods: ['GET', 'HEAD', 'POST', 'PUT', 'DELETE'] });

  app.decorateRequest('jugadorId', '');

  // La app manda Content-Type JSON también en DELETE sin cuerpo: se acepta vacío.
  app.addContentTypeParser('application/json', { parseAs: 'string' }, (_req, cuerpo, hecho) => {
    const texto = String(cuerpo ?? '');
    if (!texto.trim()) return hecho(null, undefined);
    try {
      hecho(null, JSON.parse(texto));
    } catch {
      hecho(Object.assign(new Error('El cuerpo no es un JSON válido'), { statusCode: 400 }), undefined);
    }
  });

  app.setErrorHandler((error: Error & { statusCode?: number }, _req, reply) => {
    if (error instanceof ErrorConMotivo) {
      return reply.code(error.estado).send({ motivo: error.message });
    }
    const estado = error.statusCode && error.statusCode < 500 ? error.statusCode : 500;
    if (estado === 500) app.log.error(error);
    return reply
      .code(estado)
      .send({ motivo: estado === 500 ? 'Error interno del servidor' : error.message });
  });

  app.setNotFoundHandler((_req, reply) => reply.code(404).send({ motivo: 'Ruta no encontrada' }));

  app.get('/salud', async () => ({ ok: true }));

  // Turnos del narrador que siguen aunque se corte la conexión (turnos.ts).
  const turnos = new TurnosEnCurso((e) => {
    if (e instanceof ErrorNarrador || e instanceof ErrorConMotivo) return { codigo: e.estado, motivo: e.message };
    app.log.error(e);
    return null;
  });
  const OCUPADO = 'El narrador todavía está contestando a tu mensaje anterior. Espera a su respuesta.';

  /** Lanza un turno del narrador: responde con los mensajes o, si tarda, con «pendiente» (202). */
  async function conTurno(
    reply: { code: (n: number) => unknown },
    jugadorId: string,
    partidaId: string,
    modo: string,
    id: string | null,
    contenido: string | null,
    crear: () => Promise<MensajeChat[]>,
  ) {
    try {
      const r = await turnos.lanzar(`${partidaId}:${modo}`, id, contenido, crear, deps.esperaTurnoMs ?? 20_000, () => new ErrorConMotivo(409, OCUPADO));
      if (!r.listo) {
        reply.code(202);
        return { pendiente: true, id, estado: await estadoDe(jugadorId) };
      }
      return { mensajes: r.valor, estado: await estadoDe(jugadorId) };
    } catch (error) {
      if (error instanceof ErrorNarrador) throw new ErrorConMotivo(error.estado, error.message);
      throw error;
    }
  }

  // Android: Neon Auth vuelve aquí tras entrar con Google (este dominio está entre
  // los de confianza de Neon Auth) y la página devuelve a la app con el verifier.
  // Chrome no siempre abre la app solo (sin toque del jugador no deja saltar a
  // otra app), así que se intenta solo y, si no, el botón grande lo hace.
  app.get('/vuelta-google', async (req, reply) => {
    const consulta = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
    const destino = `shinobigaiden://vuelta-google${consulta}`;
    const intento = `intent://vuelta-google${consulta}#Intent;scheme=shinobigaiden;end`;
    const attr = (t: string) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
    const js = (t: string) => JSON.stringify(t).replace(/</g, '\\u003c');
    return reply
      .header('cache-control', 'no-store')
      .type('text/html; charset=utf-8')
      .send(
        `<!doctype html><html lang="es"><head><meta charset="utf-8">` +
          `<meta name="viewport" content="width=device-width,initial-scale=1">` +
          `<title>Las Crónicas Shinobi</title></head>` +
          `<body style="font-family:sans-serif;text-align:center;padding:3em 1.5em;background:#E6EFFA;color:#12233F">` +
          `<h2>Ya has entrado con Google</h2><p>Pulsa el botón para volver al juego.</p>` +
          `<a href="${attr(intento)}" style="display:block;margin:2em auto;max-width:320px;padding:1em;` +
          `background:#C2500F;color:#fff;border-radius:10px;font-size:1.2em;text-decoration:none">Volver a Las Crónicas Shinobi</a>` +
          `<p><a href="${attr(destino)}" style="color:#12233F">Si no funciona, pulsa aquí</a></p>` +
          `<script>setTimeout(function(){location.href=${js(destino)}},300);</script>` +
          `</body></html>`,
      );
  });

  // Todo lo demás exige sesión de Neon Auth.
  app.register(async (privado) => {
    privado.addHook('onRequest', async (req, reply) => {
      const [tipo, token] = (req.headers.authorization ?? '').split(' ');
      if (tipo !== 'Bearer' || !token) {
        return reply.code(401).send({ motivo: 'Falta la sesión: vuelve a entrar' });
      }
      try {
        req.jugadorId = await deps.verificarToken(token);
      } catch {
        return reply.code(401).send({ motivo: 'La sesión no es válida o ha caducado' });
      }
    });

    privado.get('/partida/estado', async (req) => estadoDe(req.jugadorId));

    // La app sigue abierta (cada minuto): mantiene viva la caché del narrador
    // (cache-viva.ts) y de paso despierta a Render.
    privado.post('/presencia', async (req) => {
      apuntarPresencia(req.jugadorId);
      return { ok: true };
    });

    // La app es gratis: cada jugador usa su propia clave de Anthropic.
    privado.get('/jugador/clave', async (req) => {
      // La fila tiene que existir para que se le pueda recargar saldo por su código.
      await deps.datos.asegurarJugador(req.jugadorId);
      return infoClave(req.jugadorId);
    });

    /** Pantalla de administración (Ivan, 23-12-2026), solo para ADMINISTRADORES. */
    privado.get('/admin', async (req) => {
      await soloAdministrador(req.jugadorId);
      return panelAdmin();
    });

    privado.post<{ Body: { codigo?: unknown; euros?: unknown } | undefined }>('/admin/saldo', async (req) => {
      await soloAdministrador(req.jugadorId);
      const euros = typeof req.body?.euros === 'number' ? req.body.euros : NaN;
      if (!Number.isFinite(euros) || euros === 0 || Math.abs(euros) > 200) {
        throw new ErrorConMotivo(400, 'La recarga va en euros, distinta de 0 y como mucho 200 (en negativo, para quitar).');
      }
      const j = await porCodigo(req.body?.codigo);
      await deps.datos.recargarSaldo(j.id, Math.round(euros * 1e6));
      return panelAdmin();
    });

    /** Euros por dólar con que se descuenta el gasto del saldo. */
    privado.post<{ Body: { eurosPorDolar?: unknown } | undefined }>('/admin/cambio', async (req) => {
      await soloAdministrador(req.jugadorId);
      const n = typeof req.body?.eurosPorDolar === 'number' ? req.body.eurosPorDolar : NaN;
      if (!Number.isFinite(n) || n < 0.5 || n > 1.5) throw new ErrorConMotivo(400, 'El cambio va entre 0,5 y 1,5 euros por dólar.');
      await deps.datos.guardarAjuste(AJUSTE_CAMBIO, String(n));
      cambioGuardado = n;
      return panelAdmin();
    });

    /** Apuntar el saldo que enseña la consola de Anthropic, en dólares. */
    privado.post<{ Body: { dolares?: unknown } | undefined }>('/admin/monedero', async (req) => {
      await soloAdministrador(req.jugadorId);
      const dolares = typeof req.body?.dolares === 'number' ? req.body.dolares : NaN;
      if (!Number.isFinite(dolares) || dolares < 0 || dolares > 10_000) throw new ErrorConMotivo(400, 'El saldo va en dólares, entre 0 y 10.000.');
      const gastoMicroAhora = gastoTotal(await deps.datos.listaJugadores());
      await deps.datos.guardarAjuste(AJUSTE_MONEDERO, JSON.stringify({ dolares, gastoMicro: gastoMicroAhora, fecha: new Date().toISOString() }));
      return panelAdmin();
    });

    /** Sin tope, pausar o quitarle la clave propia a un usuario. */
    privado.post<{ Body: { codigo?: unknown; sinTope?: unknown; bloqueado?: unknown; quitarClave?: unknown } | undefined }>(
      '/admin/jugador',
      async (req) => {
        await soloAdministrador(req.jugadorId);
        const j = await porCodigo(req.body?.codigo);
        const cambios: { sinTope?: boolean; bloqueado?: boolean } = {};
        if (typeof req.body?.sinTope === 'boolean') cambios.sinTope = req.body.sinTope;
        if (typeof req.body?.bloqueado === 'boolean') {
          if (req.body.bloqueado && esAdministrador(j.id, j)) throw new ErrorConMotivo(400, 'No puedes pausar a un administrador.');
          cambios.bloqueado = req.body.bloqueado;
        }
        if (Object.keys(cambios).length) await deps.datos.cambiarJugador(j.id, cambios);
        if (req.body?.quitarClave === true) await deps.datos.borrarClave(j.id);
        return panelAdmin();
      },
    );

    /** La clave de Anthropic del servidor desde la app (cifrada); con null se vuelve a la de Render. */
    privado.put<{ Body: { clave?: unknown } | undefined }>('/admin/clave', async (req) => {
      await soloAdministrador(req.jugadorId);
      const clave = typeof req.body?.clave === 'string' ? req.body.clave.trim() : '';
      if (!/^sk-ant-[A-Za-z0-9_-]{20,}$/.test(clave)) throw new ErrorConMotivo(400, 'Eso no parece una clave de Anthropic. Empieza por «sk-ant-».');
      const prueba = await deps.comprobarClave(clave);
      if (prueba === 'no_valida') throw new ErrorConMotivo(400, 'Anthropic no reconoce esa clave. Revisa que la has copiado entera.');
      if (prueba === 'error') throw new ErrorConMotivo(502, 'No he podido comprobar la clave con Anthropic. Prueba de nuevo en un momento.');
      await deps.datos.guardarAjuste(AJUSTE_CLAVE, cifrar(clave, deps.claveMaestra));
      claveGuardada = null;
      return panelAdmin();
    });

    privado.delete('/admin/clave', async (req) => {
      await soloAdministrador(req.jugadorId);
      await deps.datos.guardarAjuste(AJUSTE_CLAVE, null);
      claveGuardada = null;
      return panelAdmin();
    });

    /**
     * Borrar personaje (decisión de Ivan, 01-12-2026): para el jugador y para
     * pruebas. La partida en curso pasa a terminada y la próxima vez se empieza
     * la creación de cero. La clave, el gasto y la recompensa de tema se quedan.
     */
    privado.delete('/partida', async (req) => {
      await deps.datos.terminarPartida(req.jugadorId);
      return estadoDe(req.jugadorId);
    });

    privado.get<{ Params: { modo: string } }>('/chat/:modo/mensajes', async (req) => {
      const modo = leerModo(req.params.modo);
      const partida = await deps.datos.partidaDe(req.jugadorId);
      // Algunos chats empiezan con un mensaje de Claude (app.md 3).
      return abrirChat({ datos: deps.datos, rutaDocs: deps.rutaDocs, partida }, modo);
    });

    /** ¿Sigue el narrador con el último turno de este chat? (turnos.ts) */
    privado.get<{ Params: { modo: string } }>('/chat/:modo/turno', async (req) => {
      const modo = leerModo(req.params.modo);
      const partida = await deps.datos.partidaDe(req.jugadorId);
      return turnos.estado(`${partida.id}:${modo}`);
    });

    privado.post<{ Params: { modo: string }; Body: { contenido?: unknown; id?: unknown } | undefined }>(
      '/chat/:modo/mensajes',
      async (req, reply) => {
        const modo = leerModo(req.params.modo);
        const contenido = req.body?.contenido;
        if (typeof contenido !== 'string' || contenido.trim() === '') {
          throw new ErrorConMotivo(400, 'El mensaje está vacío');
        }
        if (contenido.length > LARGO_MAXIMO_MENSAJE) {
          throw new ErrorConMotivo(400, `El mensaje es demasiado largo (máximo ${LARGO_MAXIMO_MENSAJE} caracteres)`);
        }
        // Paso 2 de CLAUDE.md: los chats se van conectando poco a poco.
        if (!estaConectado(modo)) {
          throw new ErrorConMotivo(503, 'Este chat todavía no está conectado');
        }
        const partida = await deps.datos.partidaDe(req.jugadorId);
        const leccion = modo === 'SESION' && (await sinIA(partida.id));
        const apiKey = await claveDe(req.jugadorId);
        if (!apiKey) {
          const motivo = await sinClave(req.jugadorId);
          // Una cuenta en pausa tampoco da la lección.
          if (!leccion || motivo.estado === 403) throw motivo;
        }
        if (['SESION', 'APRENDIZAJE'].includes(modo)) comprobarRepartido(partida);
        const ctx: ContextoTurno = {
          datos: deps.datos,
          narrador: deps.narradorPara(apiKey ?? ''),
          rutaDocs: deps.rutaDocs,
          partida,
          jugadorId: req.jugadorId,
          sesion: deps.sesion,
        };
        // Claude puede haber cambiado la partida (por ejemplo, guardar la ficha): el estado va con la respuesta.
        return conTurno(reply, req.jugadorId, partida.id, modo, leerId(req.body?.id), contenido.trim(), async () => {
          if (!leccion && (modo === 'SESION' || modo === 'APRENDIZAJE')) {
            // Con el turno a medias, primero se juegan sus segundos (segundo-a-segundo.ts).
            const e = ((await deps.sesion.contexto(partida.id)).mision?.estado as { combate?: Combate } | undefined)?.combate?.enCurso;
            if (e && !e.acabado && e.segundo < SEGUNDOS) throw new ErrorNarrador(409, 'Tienes un turno a medias: termina sus segundos en la ventana del combate.');
            await empezarPlan(deps.sesion, partida.id);
          }
          return turno(ctx, modo, contenido.trim());
        },
        );
      },
    );

    /**
     * Botón «Entrar a la sesión»: si no hay misión en curso, el narrador abre una
     * historia nueva sin que el jugador escriba nada (petición de Ivan, 01-12-2026).
     */
    privado.post<{ Body: { id?: unknown } | undefined }>('/chat/SESION/iniciar', async (req, reply) => {
      const partida = await deps.datos.partidaDe(req.jugadorId);
      comprobarRepartido(partida);
      const apiKey = await claveDe(req.jugadorId);
      if (!apiKey) {
        const motivo = await sinClave(req.jugadorId);
        // En la lección no hay escena que abrir: la sesión sigue donde estaba.
        if (motivo.estado !== 403 && partida.misionActiva && (await sinIA(partida.id))) return { mensajes: [], estado: await estadoDe(req.jugadorId) };
        throw motivo;
      }
      const ctx: ContextoTurno = {
        datos: deps.datos,
        narrador: deps.narradorPara(apiKey),
        rutaDocs: deps.rutaDocs,
        partida,
        jugadorId: req.jugadorId,
        sesion: deps.sesion,
      };
      return conTurno(reply, req.jugadorId, partida.id, 'SESION', leerId(req.body?.id), null, () => iniciarSesion(ctx));
    });

    /** Misión de aprendizaje (app.md 5; normas 10, 11 y 12): formulario y requisitos por el motor. */
    const aprendizajeDe = async (jugadorId: string) => {
      const partida = await deps.datos.partidaDe(jugadorId);
      if (!partida.ficha) throw new ErrorConMotivo(404, 'Todavía no tienes personaje');
      const { npcs } = await deps.sesion.contexto(partida.id);
      const f = partida.ficha as typeof partida.ficha & { exp: number; clan: string; aldea: string };
      const entrada = await entradaAprendizaje(f, npcs, deps.rutaDocs);
      const motivo = motivoNoDisponible({
        contadorAprendizaje: partida.contadorAprendizaje,
        misionActiva: partida.misionActiva !== null,
        puntosSinRepartir: tienePuntosSinRepartir(partida.ficha),
      });
      return { partida, entrada, motivo };
    };

    privado.get('/aprendizaje/opciones', async (req) => {
      const { entrada, motivo } = await aprendizajeDe(req.jugadorId);
      return opcionesApp(entrada, motivo);
    });

    /** Normas 12: la tirada del elemento nuevo se hace al elegir, antes de empezar la misión. */
    privado.post('/aprendizaje/tirar-elemento', async (req) => {
      const { partida, entrada, motivo } = await aprendizajeDe(req.jugadorId);
      if (motivo) throw new ErrorConMotivo(409, motivo);
      const r = tirarElementoNuevo(entrada, partida.ficha!.datos);
      if ('motivo' in r) throw new ErrorConMotivo(409, r.motivo);
      await deps.sesion.actualizarFicha(partida.id, { datos: r.datos });
      const despues = await aprendizajeDe(req.jugadorId);
      return { elemento: r.elemento, opciones: opcionesApp(despues.entrada, despues.motivo) };
    });

    privado.post<{ Body: { objetivo?: unknown } | undefined }>('/aprendizaje/empezar', async (req) => {
      const { partida, entrada, motivo } = await aprendizajeDe(req.jugadorId);
      if (motivo) throw new ErrorConMotivo(409, motivo);
      const op = comprobarObjetivo(entrada, req.body?.objetivo);
      if ('motivo' in op) throw new ErrorConMotivo(422, op.motivo);
      const rango = MISION_PRISMA[op.rango];
      if (!rango) throw new ErrorConMotivo(500, 'Rango de misión no válido');
      await deps.sesion.empezarMision(partida.id, 'APRENDIZAJE', rango, { ...op.objetivo, titulo: op.titulo, maestro: op.maestro });
      return { estado: await estadoDe(req.jugadorId) };
    });

    privado.post<{ Body: { id?: unknown } | undefined }>('/chat/APRENDIZAJE/iniciar', async (req, reply) => {
      const apiKey = await claveDe(req.jugadorId);
      if (!apiKey) throw await sinClave(req.jugadorId);
      const partida = await deps.datos.partidaDe(req.jugadorId);
      const ctx: ContextoTurno = {
        datos: deps.datos,
        narrador: deps.narradorPara(apiKey),
        rutaDocs: deps.rutaDocs,
        partida,
        jugadorId: req.jugadorId,
        sesion: deps.sesion,
      };
      return conTurno(reply, req.jugadorId, partida.id, 'APRENDIZAJE', leerId(req.body?.id), null, () => iniciarAprendizaje(ctx));
    });

    // Creación: la parte mecánica se elige en formularios, sin IA (app.md 3).
    privado.get('/creacion/opciones', async () => opcionesCreacion(deps.rutaDocs));

    /** Comprueba un borrador (completo o a medias) con el motor; no guarda nada. */
    privado.post<{ Body: Partial<Borrador> | undefined }>('/creacion/comprobar', async (req) =>
      comprobarBorrador(req.body ?? {}, deps.rutaDocs),
    );

    privado.put<{ Body: Borrador | undefined }>('/creacion/borrador', async (req) => {
      const partida = await deps.datos.partidaDe(req.jugadorId);
      if (partida.ficha) throw new ErrorConMotivo(409, 'Tu personaje ya está creado');
      const b = req.body;
      const { problemas, resumen } = await comprobarBorrador(b ?? {}, deps.rutaDocs);
      if (!b || !resumen) throw new ErrorConMotivo(400, problemas.join('. '));
      // Solo se guarda lo que el formulario manda; nada más.
      const limpio: Borrador = {
        aldea: b.aldea,
        clan: b.clan,
        virtudesDefectos: b.virtudesDefectos.map((r) => ({ nombre: r.nombre, valor: r.valor })),
        atributos: { FUE: b.atributos.FUE, DES: b.atributos.DES, CCK: b.atributos.CCK, INT: b.atributos.INT },
        cuerpo: { salud: b.cuerpo.salud, velocidad: b.cuerpo.velocidad, tenketsu: b.cuerpo.tenketsu, sigilo: b.cuerpo.sigilo },
        ramasIniciales: { ...b.ramasIniciales },
        ...(b.mejorasIniciales ? { mejorasIniciales: { ...b.mejorasIniciales } } : {}),
        ...(b.especialidadesIniciales ? { especialidadesIniciales: { ...b.especialidadesIniciales } } : {}),
        ...(b.origenes ? { origenes: { ...b.origenes } } : {}),
        ...(Array.isArray(b.eleccionElemental) ? { eleccionElemental: b.eleccionElemental.map(String) } : {}),
      };
      await deps.datos.guardarBorrador(partida.id, limpio);
      return { problemas: [], resumen };
    });

    /** Final de la creación sin chat: Claude escribe el perfil y el retrato y se guarda la ficha. */
    privado.post<{ Body: { borrador?: Borrador; datos?: DatosFormulario } | undefined }>('/creacion/terminar', async (req) => {
      const apiKey = await claveDe(req.jugadorId);
      if (!apiKey) throw await sinClave(req.jugadorId);
      const { borrador, datos } = req.body ?? {};
      if (!borrador || !datos) throw new ErrorConMotivo(400, 'Faltan los datos de la creación');
      try {
        await terminarCreacion({
          datos: deps.datos,
          redactor: deps.redactorPara(apiKey),
          rutaDocs: deps.rutaDocs,
          partida: await deps.datos.partidaDe(req.jugadorId),
          jugadorId: req.jugadorId,
          borrador,
          formulario: datos,
          sesion: deps.sesion,
        });
      } catch (error) {
        if (error instanceof ErrorNarrador) throw new ErrorConMotivo(error.estado, error.message);
        throw error;
      }
      return estadoDe(req.jugadorId);
    });

    /**
     * Pantalla «Historia» (decisión de Ivan, 04-12-2026): el diario de misiones y
     * los NPC que conoce el PJ con su trato. Sin secretos: ni notas del narrador,
     * ni ganchos, ni fichas de NPC (normas 16).
     */
    privado.get('/historia', async (req) => {
      const partida = await deps.datos.partidaDe(req.jugadorId);
      if (!partida.ficha) throw new ErrorConMotivo(404, 'Todavía no tienes personaje');
      const c = await deps.sesion.contexto(partida.id);
      return {
        diario: c.diario.map((d) => ({
          tipo: d.tipo,
          rango: d.rangoFinal === 'A_PLUS' ? 'A+' : d.rangoFinal,
          resultado: d.resultado,
          resumen: d.resumen,
          fechaMundo: d.recompensa.fechaMundo,
          exp: d.recompensa.exp,
          ryos: d.recompensa.ryos,
          ...(d.recompensa.nuevoRango ? { nuevoRango: d.recompensa.nuevoRango } : {}),
        })),
        npcs: c.npcs
          .filter((n) => n.ficha.conocido !== false)
          .map((n) => ({ nombre: n.nombre, papel: n.papel, estado: n.estado, trato: tratoPorVinculo(n.vinculo) })),
        misionEnCurso: c.mision ? { tipo: c.mision.tipo, rango: c.mision.rangoFinal === 'A_PLUS' ? 'A+' : (c.mision.rangoFinal ?? c.mision.rangoInicial) } : null,
      };
    });

    privado.get('/ficha', async (req) => {
      const partida = await deps.datos.partidaDe(req.jugadorId);
      if (!partida.ficha) throw new ErrorConMotivo(404, 'Todavía no tienes personaje');
      // Ficha con datos para la pantalla de Ficha y el texto de normas 5.3.
      return { ficha: await fichaParaApp(partida.ficha, partida, deps.rutaDocs), texto: textoFicha(partida.ficha, partida) };
    });

    // Reparto al subir de nivel (app.md 6, normas 8.1): formulario sin IA.
    privado.get('/ficha/reparto', async (req) => {
      const partida = await deps.datos.partidaDe(req.jugadorId);
      if (!partida.ficha) throw new ErrorConMotivo(404, 'Todavía no tienes personaje');
      return opcionesReparto(partida.ficha, deps.rutaDocs);
    });

    privado.post<{ Body: PedidoRepartoApp | undefined }>('/ficha/reparto', async (req) => {
      const partida = await deps.datos.partidaDe(req.jugadorId);
      if (!partida.ficha) throw new ErrorConMotivo(404, 'Todavía no tienes personaje');
      const { problemas, cambios } = await aplicarReparto(partida.ficha, req.body ?? {}, deps.rutaDocs);
      if (!cambios) throw new ErrorConMotivo(422, problemas.join('. '));
      await deps.sesion.actualizarFicha(partida.id, cambios);
      const ficha = { ...partida.ficha, ...cambios } as typeof partida.ficha;
      return { ficha: await fichaParaApp(ficha, partida, deps.rutaDocs), texto: textoFicha(ficha, partida) };
    });

    /** El nombre y el aspecto de sus Ninken (Ivan, 24-12-2026); con Ninken Ikusei, los que críe. */
    privado.put<{ Body: { ninken?: unknown } | undefined }>('/ficha/ninken', async (req) => {
      const partida = await deps.datos.partidaDe(req.jugadorId);
      if (!partida.ficha) throw new ErrorConMotivo(404, 'Todavía no tienes personaje');
      for (const modo of ['SESION', 'APRENDIZAJE']) if (turnos.estado(`${partida.id}:${modo}`).estado === 'en_curso') throw new ErrorConMotivo(409, OCUPADO);
      const { mision } = await deps.sesion.contexto(partida.id);
      if ((mision?.estado as { combate?: unknown } | undefined)?.combate) throw new ErrorConMotivo(409, 'En pleno combate no se cambia: hazlo al terminar.');
      const especialidades = await especialidadesDelPJ(partida.ficha.datos, deps.rutaDocs);
      const maximo = maximoDeNinken(leerAtributos(partida.ficha.atributos), especialidades);
      const r = leerNinken(req.body?.ninken, partida.ficha, maximo, especialidades, ninkenDeFicha(partida.ficha, Infinity));
      if ('motivo' in r) throw new ErrorConMotivo(422, r.motivo);
      const datos = { ...((partida.ficha.datos ?? {}) as Record<string, unknown>), ninken: r.ninken };
      await deps.sesion.actualizarFicha(partida.id, { datos });
      const ficha = { ...partida.ficha, datos } as typeof partida.ficha;
      return { ficha: await fichaParaApp(ficha, partida, deps.rutaDocs), texto: textoFicha(ficha, partida) };
    });

    /** El combate en curso del jugador, si el narrador no está contestando. */
    const combateDelJugador = async (jugadorId: string) => {
      const partida = await deps.datos.partidaDe(jugadorId);
      for (const modo of ['SESION', 'APRENDIZAJE']) {
        if (turnos.estado(`${partida.id}:${modo}`).estado === 'en_curso') throw new ErrorConMotivo(409, OCUPADO);
      }
      const { mision } = await deps.sesion.contexto(partida.id);
      const c = (mision?.estado as { combate?: Combate } | undefined)?.combate;
      if (!mision || !c || !Array.isArray(c.participantes)) throw new ErrorConMotivo(409, 'No estás en combate.');
      return { mision, c, ficha: partida.ficha };
    };

    /** Técnicas y herramientas que el PJ puede usar este turno, para las ventanas. */
    privado.get('/combate/opciones', async (req) => {
      const partida = await deps.datos.partidaDe(req.jugadorId);
      const c = ((await deps.sesion.contexto(partida.id)).mision?.estado as { combate?: Combate } | undefined)?.combate;
      if (!partida.ficha || !c || !Array.isArray(c.participantes)) throw new ErrorConMotivo(409, 'No estás en combate.');
      return opcionesDeTurno(partida.ficha, c, deps.rutaDocs);
    });

    /** Una técnica con las mejoras que marca el jugador en la ventana: Chakra, Rango y Radio (Ivan, 22-12-2026). */
    privado.post<{ Body: { id?: unknown; mejoras?: unknown; prestadas?: unknown } | undefined }>('/combate/opciones', async (req) => {
      const con = leerMejoras(req.body);
      if (!con) throw new ErrorConMotivo(400, 'Esa técnica no vale.');
      const { c, ficha } = await combateDelJugador(req.jugadorId);
      if (!ficha) throw new ErrorConMotivo(409, 'No estás en combate.');
      const t = await tecnicaConMejoras(ficha, c, deps.rutaDocs, con);
      if (!('id' in t)) throw new ErrorConMotivo(400, t.motivo ?? 'Esa técnica no vale.');
      return t;
    });

    /** Cómo queda el mapa en cada segundo con lo que lleva decidido en las ventanas (previa.ts; Ivan, 28-12-2026). No guarda nada. */
    privado.post<{ Body: unknown }>('/combate/previa', async (req) => {
      const { c, ficha } = await combateDelJugador(req.jugadorId);
      if (!ficha || !c.mapa) throw new ErrorConMotivo(409, 'No estás en combate.');
      return previaDelTurno(ficha, c, deps.rutaDocs, leerPrevia(req.body));
    });

    /**
     * El jugador mueve a su PJ tocando el mapa del combate (decisión de Ivan, 20-12-2026): sin IA,
     * lo comprueba y lo hace el motor (moverPJ: solo hasta donde llega este turno, trampas, quieto);
     * el narrador lo recibe hecho en el estado del combate.
     */
    privado.post<{ Body: { x?: unknown; y?: unknown; z?: unknown } | undefined }>('/combate/mover', async (req) => {
      const { x, y, z } = req.body ?? {};
      if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) throw new ErrorConMotivo(400, 'Falta el punto al que te mueves.');
      const { mision, c } = await combateDelJugador(req.jugadorId);
      if (!c.mapa) throw new ErrorConMotivo(409, 'El narrador todavía no ha puesto el escenario.');
      const r = moverPJ(c, { x, y, ...(typeof z === 'number' && Number.isFinite(z) && z > 0 ? { z } : {}) });
      if ('motivo' in r) throw new ErrorConMotivo(400, r.motivo);
      await deps.sesion.actualizarMision(mision.id, { estado: { ...mision.estado, combate: c } });
      return { resumen: r.resumen, estado: await estadoDe(req.jugadorId) };
    });

    /**
     * Ventanas del turno (decisión de Ivan, 22-12-2026; motor plan.ts): cómo reacciona el jugador a
     * cada ataque y a dónde se mueve. Se guarda y se puede cambiar hasta que envía su mensaje.
     */
    privado.post<{ Body: unknown }>('/combate/plan', async (req) => {
      const { mision, c, ficha } = await combateDelJugador(req.jugadorId);
      const plan = await leerPlan(req.body, ficha && (await opcionesDeTurno(ficha, c, deps.rutaDocs)), (con) => tecnicaConMejoras(ficha!, c, deps.rutaDocs, con));
      const r = planearPJ(c, plan);
      if ('motivo' in r) throw new ErrorConMotivo(400, r.motivo);
      await deps.sesion.actualizarMision(mision.id, { estado: { ...mision.estado, combate: c } });
      return { resumen: r.resumen, estado: await estadoDe(req.jugadorId) };
    });

    /**
     * Kōgu No Ketsugō: al empezar el combate, el jugador dice qué armas llevaba ya con herramientas
     * atadas (Ivan, 22-12-2026). Vacío: ninguna. No gasta acciones; tiene que llevarlo todo encima.
     */
    privado.post<{ Body: { armas?: unknown } | undefined }>('/combate/preparar', async (req) => {
      const { mision, c, ficha } = await combateDelJugador(req.jugadorId);
      const armas = loQueLleva(ficha && (await opcionesDeTurno(ficha, c, deps.rutaDocs)), req.body?.armas);
      if ('motivo' in armas) throw new ErrorConMotivo(400, armas.motivo);
      const r = prepararAntes(c, armas.armas);
      if ('motivo' in r) throw new ErrorConMotivo(409, r.motivo);
      await deps.sesion.actualizarMision(mision.id, { estado: { ...mision.estado, combate: c } });
      return { resumen: r.resumen, estado: await estadoDe(req.jugadorId) };
    });

    /** Soltar el hilo de un arma clavada, que queda clavado donde está el PJ, o volver a cogerlo (Ivan, 23-12-2026). No gasta nada. */
    privado.post<{ Body: { numero?: unknown; suelta?: unknown } | undefined }>('/combate/hilo', async (req) => {
      const { mision, c } = await combateDelJugador(req.jugadorId);
      const { numero, suelta } = req.body ?? {};
      const pj = c.participantes.find((p) => p.esPJ);
      if (!pj || typeof numero !== 'number' || typeof suelta !== 'boolean') throw new ErrorConMotivo(400, 'Dime qué arma y si sueltas el hilo o lo coges.');
      const r = soltarHilo(c, pj, numero, suelta);
      if ('motivo' in r) throw new ErrorConMotivo(409, r.motivo);
      await deps.sesion.actualizarMision(mision.id, { estado: { ...mision.estado, combate: c } });
      return { resumen: r.resumen, estado: await estadoDe(req.jugadorId) };
    });

    /** Kikaichū No Tate: que los insectos le protejan o no (Ivan, 27-12-2026). No gasta nada. */
    privado.post<{ Body: { activo?: unknown } | undefined }>('/combate/tate', async (req) => {
      const { mision, c } = await combateDelJugador(req.jugadorId);
      if (typeof req.body?.activo !== 'boolean') throw new ErrorConMotivo(400, 'Dime si los insectos te protegen o no.');
      const r = ponerTate(c.participantes.find((p) => p.esPJ), req.body.activo);
      if ('motivo' in r) throw new ErrorConMotivo(409, r.motivo);
      await deps.sesion.actualizarMision(mision.id, { estado: { ...mision.estado, combate: c } });
      return { resumen: r.resumen, estado: await estadoDe(req.jugadorId) };
    });

    /**
     * Declarar el turno escribiendo (Ivan, 22-12-2026): Haiku pasa el mensaje del jugador al
     * formulario del motor, del que salen las ventanitas. No guarda nada: eso lo hace /combate/plan.
     */
    privado.post<{ Body: { texto?: unknown } | undefined }>('/combate/leer', async (req) => {
      const texto = typeof req.body?.texto === 'string' ? req.body.texto.trim() : '';
      if (!texto) throw new ErrorConMotivo(400, 'Escribe lo que haces.');
      if (texto.length > LARGO_MAXIMO_MENSAJE) throw new ErrorConMotivo(400, `El mensaje es demasiado largo (máximo ${LARGO_MAXIMO_MENSAJE} caracteres)`);
      const { mision, c, ficha } = await combateDelJugador(req.jugadorId);
      if (!ficha) throw new ErrorConMotivo(409, 'No estás en combate.');
      if (enLeccion(mision)) return leerLeccion(mision, texto, await opcionesDeTurno(ficha, c, deps.rutaDocs), panelCombate(c));
      const apiKey = await claveDe(req.jugadorId);
      if (!apiKey) throw await sinClave(req.jugadorId);
      try {
        const r = await leerTurno(deps.redactorPara(apiKey), texto, await opcionesDeTurno(ficha, c, deps.rutaDocs), panelCombate(c));
        await deps.datos.sumarGasto(req.jugadorId, gastoMicro(r.modelo, r.uso));
        return { ...r.lectura, ...(porSegundos(c) && c.mapa ? { segundoASegundo: true } : {}) };
      } catch (error) {
        if (error instanceof ErrorNarrador) throw new ErrorConMotivo(error.estado, error.message);
        throw error;
      }
    });

    /**
     * El turno que se para en cada segundo (Ivan, 29-12-2026; segundo-a-segundo.ts): el jugador ya ha dicho en las
     * ventanas lo que faltaba por saber y esto lo da por declarado. Si alguien declara después que él, declara aquí.
     */
    privado.post<{ Body: { texto?: unknown; reacciones?: unknown; acciones?: unknown } | undefined }>('/combate/turno', async (req) => {
      const texto = typeof req.body?.texto === 'string' ? req.body.texto.trim() : '';
      if (!texto || texto.length > LARGO_MAXIMO_MENSAJE) throw new ErrorConMotivo(400, 'Escribe lo que haces.');
      const { mision, c, ficha } = await combateDelJugador(req.jugadorId);
      if (!ficha || enLeccion(mision)) throw new ErrorConMotivo(409, 'Este turno no va segundo a segundo.');
      const opciones = await opcionesDeTurno(ficha, c, deps.rutaDocs);
      const datos = leerDeclarado(req.body, opciones);
      const apiKey = await claveDe(req.jugadorId);
      if (!apiKey) throw await sinClave(req.jugadorId);
      const partida = await deps.datos.partidaDe(req.jugadorId);
      const modo = mision.tipo === 'APRENDIZAJE' ? 'APRENDIZAJE' : 'SESION';
      await conMotivo(() => declararEnSegundos({ datos: deps.datos, narrador: deps.narradorPara(apiKey), rutaDocs: deps.rutaDocs, partida, jugadorId: req.jugadorId, sesion: deps.sesion }, modo, { texto, ...datos }));
      return { estado: await estadoDe(req.jugadorId) };
    });

    /** Un segundo: lo que concreta el jugador en el mapa; el motor hace y resuelve lo de los dos bandos. Sin IA. */
    privado.post<{ Body: unknown }>('/combate/segundo', async (req) => {
      const { c, ficha } = await combateDelJugador(req.jugadorId);
      if (!ficha || !c.enCurso) throw new ErrorConMotivo(409, 'No has declarado este turno.');
      // La app dice cuál cree que toca: un toque repetido no juega el siguiente.
      if ((req.body as { segundo?: unknown } | null)?.segundo !== c.enCurso.segundo + 1) throw new ErrorConMotivo(409, 'Ese segundo ya se ha jugado.');
      const plan = await leerPlan(req.body, await opcionesDeTurno(ficha, c, deps.rutaDocs), (con) => tecnicaConMejoras(ficha, c, deps.rutaDocs, con));
      const partida = await deps.datos.partidaDe(req.jugadorId);
      if (JUGANDO.has(partida.id)) throw new ErrorConMotivo(409, 'Este segundo ya se está jugando.');
      JUGANDO.add(partida.id);
      try {
        const estado = await deps.sesion.contexto(partida.id);
        const jugado = await conMotivo(() => guardandoAlFinal({ sesion: deps.sesion, partida, estado, rutaDocs: deps.rutaDocs }, (ctx) => jugarSegundo(ctx, { ...plan, ...((req.body as { dejaDeGirar?: unknown }).dejaDeGirar === true ? { dejaDeGirar: true as const } : {}) })));
        return { jugado, estado: await estadoDe(req.jugadorId) };
      } finally {
        JUGANDO.delete(partida.id);
      }
    });

    // Tienda (app.md 9): las estanterías y la compra directa, sin IA (decisión del usuario, 6-12-2026).
    privado.get('/tienda', async (req) => estadoTienda(await deps.datos.partidaDe(req.jugadorId), deps.rutaDocs));
    privado.post<{ Body: { objeto?: unknown; cantidad?: unknown } | undefined }>('/tienda/comprar', async (req) => {
      const partida = await deps.datos.partidaDe(req.jugadorId);
      try {
        const compra = await comprarEnTienda(deps.sesion, partida, req.body ?? {}, deps.rutaDocs);
        const despues = await deps.datos.partidaDe(req.jugadorId);
        return { compra, tienda: await estadoTienda(despues, deps.rutaDocs), estado: await estadoDe(req.jugadorId) };
      } catch (e) {
        if (e instanceof ErrorTienda) throw new ErrorConMotivo(e.estado, e.message);
        throw e;
      }
    });

    // Lista de técnicas (app.md 8): catálogo y cada lista, leídos de los docs de técnicas.
    privado.get('/tecnicas', async () => ({ categorias: await catalogoTecnicas(deps.rutaDocs) }));

    privado.get<{ Params: { documento: string }; Querystring: { parte?: string } }>(
      '/tecnicas/:documento',
      async (req) => {
        const doc = await documentoTecnicas(deps.rutaDocs, req.params.documento, req.query.parte);
        if (!doc) throw new ErrorConMotivo(404, 'Esa lista de técnicas no existe');
        return doc;
      },
    );

    privado.get('/normas', async () => {
      // app.md 7: la app enseña normas-jugador.md, no las normas completas.
      const texto = await readFile(path.join(deps.rutaDocs, 'normas-jugador.md'), 'utf8');
      return { texto };
    });
  });

  return app;
}

/**
 * La EXP solo llega al terminar una misión, así que se sube de nivel entre
 * sesiones: no se empieza otra sin repartir antes lo ganado en la Ficha
 * (decisión del usuario, 2-12-2026). Una misión a medias sí se puede seguir.
 */
function comprobarRepartido(partida: { misionActiva: unknown; ficha: { pendientes?: unknown; datos: unknown } | null }): void {
  if (partida.misionActiva === null && tienePuntosSinRepartir(partida.ficha)) {
    throw new ErrorConMotivo(409, 'Has subido de nivel: reparte antes tus puntos en la Ficha de personaje');
  }
}

function leerModo(valor: string): (typeof MODOS)[number] {
  const modo = valor.toUpperCase();
  if (!(MODOS as readonly string[]).includes(modo)) {
    throw new ErrorConMotivo(404, `No existe el chat «${valor}»`);
  }
  return modo as (typeof MODOS)[number];
}

/** Técnica y posiciones de las mejoras que pide la app, o null si no tiene forma de eso. */
function leerMejoras(cuerpo: unknown): ConMejoras | null {
  const { id, mejoras, prestadas } = (cuerpo ?? {}) as { id?: unknown; mejoras?: unknown; prestadas?: unknown };
  const numeros = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is number => Number.isInteger(x)).slice(0, 6) : []);
  return typeof id === 'string' ? { id, mejoras: numeros(mejoras), prestadas: numeros(prestadas) } : null;
}

/** Partidas con un segundo jugándose: dos toques seguidos no lo juegan dos veces. */
const JUGANDO = new Set<string>();

/** Lo que rechaza el motor o Claude, como error con su motivo. */
async function conMotivo<T>(hacer: () => Promise<T>): Promise<T> {
  try {
    return await hacer();
  } catch (e) {
    if (e instanceof ErrorHerramienta) throw new ErrorConMotivo(400, e.message);
    if (e instanceof ErrorNarrador) throw new ErrorConMotivo(e.estado, e.message);
    throw e;
  }
}

/**
 * Lo declarado al empezar el turno. Con qué variante, con qué mejoras y hacia dónde se elige en su segundo, así que aquí solo
 * se comprueba que tiene esas técnicas; el resto lo mira el motor entonces (leerPlan).
 */
function leerDeclarado(cuerpo: unknown, o: OpcionesDeTurno): { reacciones: PlanPJ['reacciones']; acciones: LanzaPlan[] } {
  const d = (cuerpo ?? {}) as { reacciones?: unknown; acciones?: unknown };
  const lanza = (v: unknown): LanzaPlan => {
    const x = (v ?? {}) as Record<string, unknown>;
    const t = o.tecnicas.find((y) => y.id === x.id);
    if (!t) throw new ErrorConMotivo(400, 'No tienes esa técnica.');
    const con = leerMejoras(v)!;
    const objetos = Array.isArray(x.objetos) ? x.objetos.filter((y): y is string => typeof y === 'string').slice(0, 10) : [];
    const clon = typeof x.clon === 'string' && x.clon ? x.clon : undefined;
    const entera = lanzarDelPlan(o, {
      ...con,
      ...(typeof x.variante === 'string' ? { variante: x.variante } : {}),
      ...(objetos.length ? { objetos } : {}),
      ...(typeof x.sello === 'string' ? { sello: x.sello } : {}),
      ...(x.sombra === true ? { sombra: true as const } : {}),
      ...(x.mecanismo === true ? { mecanismo: true as const } : {}),
      ...(typeof x.ventaja === 'string' && x.ventaja ? { ventaja: x.ventaja } : {}),
      ...(typeof x.efecto === 'string' && x.efecto ? { efecto: x.efecto } : {}),
      ...(typeof x.cantidad === 'number' ? { cantidad: x.cantidad } : {}),
      ...(clon ? { clon } : {}),
      ...leerCon(x),
      ...(typeof x.segundo === 'number' ? { segundo: x.segundo } : {}),
    });
    const oculta = x.oculta === true ? { oculta: true as const } : {};
    if (!('motivo' in entera)) return { ...entera, ...oculta };
    // Le falta algo por elegir: se elige en su segundo.
    const segundo = typeof x.segundo === 'number' && Number.isInteger(x.segundo) && x.segundo >= 1 && x.segundo <= SEGUNDOS ? { segundo: x.segundo } : {};
    const cantidad = typeof x.cantidad === 'number' && Number.isInteger(x.cantidad) && x.cantidad >= 0 && x.cantidad < 100 ? { cantidad: x.cantidad } : {};
    return { id: t.id, nombre: t.nombre, apunta: t.apunta, ...(t.choca ? { choca: true as const } : {}), ...(objetos.length ? { objetos } : {}), ...(clon ? { clon } : {}), ...(t.gratis && !clon ? { gratis: true as const } : {}), ...segundo, ...cantidad, ...oculta };
  };
  const reacciones = (Array.isArray(d.reacciones) ? d.reacciones.slice(0, 50) : []).map((v) => {
    const r = (v ?? {}) as { ataque?: unknown; defensa?: unknown; lanza?: unknown; con?: unknown };
    const defensa = (['esquiva', 'bloqueo', 'tecnica', 'ninguna'] as const).find((x) => x === r.defensa);
    if (typeof r.ataque !== 'number' || !defensa) throw new ErrorConMotivo(400, 'Esa reacción no vale.');
    return { ataque: r.ataque, defensa, ...(defensa === 'tecnica' ? { lanza: lanza(r.lanza) } : {}), ...(defensa === 'esquiva' || defensa === 'bloqueo' ? leerDefensa(o, defensa, v) : {}), ...(typeof r.con === 'number' ? { con: r.con } : {}) };
  });
  return { reacciones, acciones: soloUnaGratis((Array.isArray(d.acciones) ? d.acciones.slice(0, 10) : []).map(lanza)) };
}

const deLista = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is { indice: number } => typeof (x as { indice?: unknown } | null)?.indice === 'number').map((x) => x.indice) : []);
/** Las especialidades que van con el golpe y contra quién va (Ivan, 29-12-2026). */
function leerCon(v: Record<string, unknown>): { con?: ConPedido[]; contra?: string } {
  const con = (Array.isArray(v.con) ? v.con.slice(0, 6) : []).flatMap((q): ConPedido[] => {
    const x = (q ?? {}) as Record<string, unknown>;
    return typeof x.id === 'string' ? [{ id: x.id, ...(typeof x.veces === 'number' ? { veces: x.veces } : {}), ...(typeof x.defensa === 'string' ? { defensa: x.defensa } : {}), mejoras: deLista(x.mejoras) }] : [];
  });
  return { ...(con.length ? { con } : {}), ...(typeof v.contra === 'string' && v.contra ? { contra: v.contra } : {}) };
}
/** Las mejoras y la especialidad de la Esquiva o el Bloqueo. */
function leerDefensa(o: OpcionesDeTurno | null, defensa: 'esquiva' | 'bloqueo', v: unknown): ReturnType<typeof defensaDelPlan> & { bandana?: true } {
  const r = (v ?? {}) as { mejoras?: unknown; especialidad?: unknown; bandana?: unknown };
  // Si aún le queda, lo comprueba el motor.
  const placa = defensa === 'bloqueo' && r.bandana === true ? { bandana: true as const } : {};
  const mejoras = deLista(r.mejoras);
  const especialidad = typeof r.especialidad === 'string' && r.especialidad ? r.especialidad : undefined;
  if (!o || (!mejoras.length && !especialidad)) return placa;
  const d = defensaDelPlan(o, defensa, mejoras, especialidad);
  if ('motivo' in d) throw new ErrorConMotivo(400, d.motivo);
  return { ...d, ...placa };
}
/** Los sellos de Sekkō Inyō solo le ahorran la acción a la primera. */
const soloUnaGratis = (acciones: LanzaPlan[]): LanzaPlan[] => {
  const primera = acciones.find((t) => t.gratis);
  return acciones.map((t) => (t.gratis && t !== primera ? { ...t, gratis: undefined } : t));
};

/** El plan que manda la app: se comprueba la forma; si cabe en el turno, lo dice el motor. */
async function leerPlan(cuerpo: unknown, opciones: OpcionesDeTurno | null, conMejoras: (con: ConMejoras) => Promise<TecnicaCombate | { motivo: string }>): Promise<PlanPJ> {
  const d = (cuerpo ?? {}) as { reacciones?: unknown; mover?: unknown; cuando?: unknown; pasos?: unknown; acciones?: unknown };
  const punto = (v: unknown) => {
    if (v === undefined || v === null) return undefined;
    const { x, y, z } = v as { x?: unknown; y?: unknown; z?: unknown };
    if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) throw new ErrorConMotivo(400, 'Ese punto del mapa no vale.');
    return { x, y, ...(typeof z === 'number' && Number.isFinite(z) && z > 0 ? { z } : {}) };
  };
  const lanza = async (v: unknown) => {
    const t = (v ?? {}) as { id?: unknown; variante?: unknown; hacia?: unknown; objetos?: unknown; cantidad?: unknown; sello?: unknown; clon?: unknown; sombra?: unknown; mecanismo?: unknown; ventaja?: unknown; efecto?: unknown; segundo?: unknown };
    if (typeof t.id !== 'string' || !opciones) throw new ErrorConMotivo(400, 'Esa técnica no vale.');
    const hacia = punto(t.hacia);
    const deEllos = (t as { haciaNinken?: unknown }).haciaNinken;
    const haciaNinken = Array.isArray(deEllos) ? deEllos.slice(0, 8).flatMap((q) => punto(q) ?? []) : [];
    const con = leerMejoras(v)!;
    let suyas = opciones;
    if (con.mejoras.length || con.prestadas.length) {
      const x = await conMejoras(con);
      if (!('id' in x)) throw new ErrorConMotivo(400, x.motivo);
      suyas = { ...opciones, tecnicas: [x] };
    }
    const l = lanzarDelPlan(suyas, {
      ...con,
      ...(typeof t.variante === 'string' ? { variante: t.variante } : {}),
      ...(hacia ? { hacia } : {}),
      ...(haciaNinken.length ? { haciaNinken } : {}),
      ...(typeof t.sello === 'string' ? { sello: t.sello } : {}),
      ...(t.sombra === true ? { sombra: true as const } : {}),
      ...(t.mecanismo === true ? { mecanismo: true as const } : {}),
      ...(typeof t.ventaja === 'string' && t.ventaja ? { ventaja: t.ventaja } : {}),
      ...(typeof t.efecto === 'string' && t.efecto ? { efecto: t.efecto } : {}),
      ...(typeof t.cantidad === 'number' ? { cantidad: t.cantidad } : {}),
      ...(typeof t.clon === 'string' && t.clon ? { clon: t.clon } : {}),
      ...(typeof t.segundo === 'number' ? { segundo: t.segundo } : {}),
      ...leerCon(v as Record<string, unknown>),
      ...(Array.isArray(t.objetos) ? { objetos: t.objetos.filter((x): x is string => typeof x === 'string').slice(0, 10) } : {}),
    });
    if ('motivo' in l) throw new ErrorConMotivo(400, l.motivo);
    return l;
  };
  const lista = Array.isArray(d.reacciones) ? d.reacciones.slice(0, 50) : [];
  const reacciones = await Promise.all(lista.map(async (v) => {
    const r = (v ?? {}) as { ataque?: unknown; defensa?: unknown; hacia?: unknown; lanza?: unknown };
    const defensa = (['esquiva', 'bloqueo', 'tecnica', 'ninguna'] as const).find((x) => x === r.defensa);
    if (typeof r.ataque !== 'number' || !defensa) throw new ErrorConMotivo(400, 'Esa reacción no vale.');
    if (defensa === 'tecnica') return { ataque: r.ataque, defensa, lanza: await lanza(r.lanza) };
    const hacia = punto(r.hacia);
    return { ataque: r.ataque, defensa, ...(hacia ? { hacia } : {}), ...(defensa === 'ninguna' ? {} : leerDefensa(opciones, defensa, v)) };
  }));
  const mover = punto(d.mover);
  const pasos = (Array.isArray(d.pasos) ? d.pasos.slice(0, 60) : []).map((v) => {
    const x = (v ?? {}) as { segundo?: unknown; hacia?: unknown; clon?: unknown };
    const hacia = punto(x.hacia);
    if (typeof x.segundo !== 'number' || !hacia) throw new ErrorConMotivo(400, 'Ese movimiento no vale.');
    return { segundo: x.segundo, hacia, ...(typeof x.clon === 'string' && x.clon ? { clon: x.clon } : {}) };
  });
  const acciones = soloUnaGratis(await Promise.all((Array.isArray(d.acciones) ? d.acciones.slice(0, 10) : []).map(lanza)));
  return { reacciones, ...(acciones.length ? { acciones } : {}), ...(pasos.length ? { pasos } : {}), ...(mover ? { mover, cuando: d.cuando === 'despues' ? ('despues' as const) : ('antes' as const) } : {}) };
}

/** Al enviar el mensaje, si no hay ataques a los que reaccionar, el PJ se mueve ya a donde eligió. */
async function empezarPlan(sesion: Dependencias['sesion'], partidaId: string): Promise<void> {
  const { mision } = await sesion.contexto(partidaId);
  const c = (mision?.estado as { combate?: Combate } | undefined)?.combate;
  if (!mision || !c?.planPJ || ataquesContraPJ(c).length || !seguirPlan(c)) return;
  await sesion.actualizarMision(mision.id, { estado: { ...mision.estado, combate: c } });
}
