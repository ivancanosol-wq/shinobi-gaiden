import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createLocalJWKSet, exportJWK, generateKeyPair, jwtVerify, SignJWT } from 'jose';
import { beforeAll, describe, expect, it } from 'vitest';
import { empezarCombate, prepararEscenario } from '@shinobi/motor';

import { historialParaClaude, ventanaDeHistorial } from './chat.js';
import type { Enviado } from './contexto-narrador.js';
import { RECORDATORIO_RITMO } from './prompts.js';
import { ErrorNarrador, type Narrador, type PeticionNarrador, type RespuestaNarrador } from './claude.js';
import type { Datos, DatosJugador, FichaNueva, MensajeChat, PartidaCargada } from './datos.js';
import type { PeticionRedactor } from './redactor.js';
import type { ContextoSesion } from './datos-sesion.js';
import { calcularEstado } from './estado.js';
import { textoFicha } from './ficha-texto.js';
import { construirServidor } from './servidor.js';

const rutaDocs = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'docs');

/** Ficha de nivel 1 recién creada: 15 puntos en atributos y cuerpo base 9 (normas 5.3). */
const fichaBase = {
  nombre: 'Kenta',
  aldea: 'KONOHA',
  clan: 'Nara',
  rango: 'ACADEMIA',
  exp: 0,
  ryos: 1500,
  bingo: 0,
  vidaActual: 200,
  chakraActual: 190,
  atributos: { FUE: 5, DES: 0, CCK: 10, INT: 0 },
  cuerpo: { salud: 9, velocidad: 9, tenketsu: 9, sigilo: 9 },
  datos: { virtudesDefectos: [{ nombre: 'Ninja Prodigio', valor: 4 }, { nombre: 'Adicción', valor: -3 }, { nombre: 'Vicio', valor: -1 }] },
};

function partida(cambios: Partial<PartidaCargada> = {}): PartidaCargada {
  return {
    id: 'p1',
    contadorAprendizaje: 0,
    diaMundo: 1,
    estacionMundo: 'PRIMAVERA',
    anioMundo: 100,
    ficha: null,
    misionActiva: null,
    borradorCreacion: null,
    ...cambios,
  };
}

describe('calcularEstado', () => {
  it('sin ficha: todo cerrado y sin barras (app.md 1)', () => {
    const e = calcularEstado(partida());
    expect(e).toMatchObject({ tieneFicha: false, barras: null, tiendaAbierta: false, puedeAprender: false });
    expect(e.misionesParaAprender).toBe(3);
  });

  it('máximos de Vida y Chakra con la fórmula de normas 6.3', () => {
    const e = calcularEstado(partida({ ficha: fichaBase }));
    // Vida = 90+45+45 + 2·5 + 0 + 10 + 0 = 200 ; Chakra = 90+45+45 + 5 + 0 + 20 + 0 = 205
    expect(e.barras).toEqual({ vida: 200, vidaMax: 200, chakra: 190, chakraMax: 205, bingo: 0 });
    expect(e.nombrePJ).toBe('Kenta');
  });

  it('manda el rango shinobi para los adornos del menú (normas 8.3)', () => {
    expect(calcularEstado(partida()).rango).toBeNull();
    expect(calcularEstado(partida({ ficha: fichaBase })).rango).toBe('ACADEMIA');
    expect(calcularEstado(partida({ ficha: { ...fichaBase, rango: 'TOKUBETSU_JONIN' } })).rango).toBe('TOKUBETSU_JONIN');
  });

  it('aprendizaje tras 3 misiones normales, también con Ninja Prodigio (normas 11; Ivan, 8-12-2026)', () => {
    expect(calcularEstado(partida({ ficha: fichaBase, contadorAprendizaje: 2 }))).toMatchObject({
      puedeAprender: false,
      misionesParaAprender: 1,
    });
    expect(calcularEstado(partida({ ficha: fichaBase, contadorAprendizaje: 3 }))).toMatchObject({
      puedeAprender: true,
      misionesParaAprender: 0,
    });
  });

  it('misión a medias: Tienda y aprendizaje cerrados (normas 15.6)', () => {
    const e = calcularEstado(
      partida({ ficha: fichaBase, contadorAprendizaje: 5, misionActiva: { enPausaExamen: false } }),
    );
    expect(e).toMatchObject({ misionActiva: true, tiendaAbierta: false, puedeAprender: false });
  });

  it('30 días de examen: Tienda y aprendizaje abiertos (normas 8.4, app.md 4 y 9)', () => {
    const e = calcularEstado(
      partida({ ficha: fichaBase, contadorAprendizaje: 5, misionActiva: { enPausaExamen: true } }),
    );
    expect(e).toMatchObject({ enPausaExamen: true, tiendaAbierta: true, puedeAprender: true });
  });

  it('solo acepta avatar con https', () => {
    const conAvatar = { ...fichaBase, datos: { perfil: { avatarUrl: 'https://ejemplo.com/a.png' } } };
    const malo = { ...fichaBase, datos: { perfil: { avatarUrl: 'javascript:alert(1)' } } };
    expect(calcularEstado(partida({ ficha: conAvatar })).avatarUrl).toBe('https://ejemplo.com/a.png');
    expect(calcularEstado(partida({ ficha: malo })).avatarUrl).toBeNull();
  });
});

describe('textoFicha', () => {
  it('sigue la plantilla de normas 5.3', () => {
    const t = textoFicha(fichaBase, partida());
    expect(t).toContain('FICHA DE PERSONAJE');
    expect(t).toContain('Aldea: Konoha    Clan: Nara');
    expect(t).toContain('Nivel: 1    EXP: 0 / 50');
    expect(t).toContain('FUE: 5 (MFUE 1)');
    expect(t).toContain('PV: 200 / 200    Chakra: 190 / 205');
    expect(t).toContain('Bingo: 0 (Desconocido)');
    expect(t).toContain('RYOS: 1500');
    expect(t).toContain('- Ninja Prodigio (+4)');
    expect(t).toContain('- Adicción (-3)');
    expect(t).toContain('día 1 de primavera, año 100');
  });
});

describe('servidor', () => {
  let token: string;
  let tokenAjeno: string;
  let servidor: ReturnType<typeof construirServidor>;
  let depsBase: Parameters<typeof construirServidor>[0];
  let firmarComo: (sub: string) => Promise<string>;
  const partidas = new Map<string, PartidaCargada>();

  const guardados = new Map<string, MensajeChat[]>();
  const peticiones: PeticionNarrador[] = [];
  const jugadores = new Map<string, DatosJugador>();
  const ajustes = new Map<string, string>();
  const clavesUsadas: string[] = [];
  const CLAVE_BUENA = 'sk-ant-api03-' + 'a'.repeat(40);
  const fichasGuardadas: { partidaId: string; ficha: FichaNueva }[] = [];
  const peticionesRedactor: PeticionRedactor[] = [];
  const npcsGuardados: { nombre: string; rango: string; ficha: Record<string, unknown> }[] = [];
  let contextoFalso: ContextoSesion = { mision: null, npcs: [], diario: [], historia: [], marcaBingo: 0, antecedentes: null };
  let fallo: ErrorNarrador | null = null;
  const enviadosGuardados = new Map<string, Enviado>();

  const datos: Datos = {
    async partidaDe(jugadorId) {
      if (!partidas.has(jugadorId)) partidas.set(jugadorId, partida({ id: `p-${jugadorId}` }));
      return partidas.get(jugadorId)!;
    },
    async mensajes(partidaId, modo) {
      return [...(guardados.get(`${partidaId}/${modo}`) ?? [])];
    },
    async enviados(partidaId, modo) {
      const pre = `${partidaId}/${modo}/`;
      return Object.fromEntries([...enviadosGuardados].filter(([k]) => k.startsWith(pre)).map(([k, v]) => [k.slice(pre.length), v]));
    },
    async jugador(id) {
      return jugadores.get(id) ?? null;
    },
    async guardarClave(id, claveCifrada, claveFinal) {
      jugadores.set(id, { gastoMicro: 0, temaLibre: false, saldoMicro: 0, ...jugadores.get(id), claveCifrada, claveFinal });
    },
    async borrarClave(id) {
      const j = jugadores.get(id);
      if (j) jugadores.set(id, { ...j, claveCifrada: null, claveFinal: null });
    },
    async terminarPartida(jugadorId) {
      partidas.delete(jugadorId);
    },
    async desbloquearTemaLibre(id) {
      const j = jugadores.get(id) ?? { claveCifrada: null, claveFinal: null, gastoMicro: 0, temaLibre: false, saldoMicro: 0 };
      jugadores.set(id, { ...j, temaLibre: true });
    },
    async sumarGasto(id, micro, saldo = micro) {
      const j = jugadores.get(id) ?? { claveCifrada: null, claveFinal: null, gastoMicro: 0, temaLibre: false, saldoMicro: 0 };
      jugadores.set(id, { ...j, gastoMicro: j.gastoMicro + micro, saldoMicro: j.sinTope ? j.saldoMicro : j.saldoMicro - saldo });
    },
    async asegurarJugador(id) {
      if (!jugadores.has(id)) jugadores.set(id, { claveCifrada: null, claveFinal: null, gastoMicro: 0, temaLibre: false, saldoMicro: 0 });
    },
    async listaJugadores() {
      return [...jugadores].map(([id, j]) => ({ id, clavePropia: Boolean(j.claveCifrada), gastoMicro: j.gastoMicro, saldoMicro: j.saldoMicro, nombrePJ: partidas.get(id)?.ficha?.nombre ?? null }));
    },
    async cambiarJugador(id, cambios) {
      const j = jugadores.get(id) ?? { claveCifrada: null, claveFinal: null, gastoMicro: 0, temaLibre: false, saldoMicro: 0 };
      jugadores.set(id, { ...j, ...cambios });
    },
    async ajuste(clave) {
      return ajustes.get(clave) ?? null;
    },
    async guardarAjuste(clave, valor) {
      if (valor === null) ajustes.delete(clave);
      else ajustes.set(clave, valor);
    },
    async recargarSaldo(id, micro) {
      const j = jugadores.get(id)!;
      jugadores.set(id, { ...j, saldoMicro: j.saldoMicro + micro });
      return j.saldoMicro + micro;
    },
    async guardarBorrador(partidaId, borrador) {
      [...partidas.values()].find((x) => x.id === partidaId)!.borradorCreacion = borrador;
    },
    async guardarFicha(partidaId, ficha) {
      fichasGuardadas.push({ partidaId, ficha });
      const p = [...partidas.values()].find((x) => x.id === partidaId)!;
      p.ficha = { ...ficha, rango: 'ACADEMIA', exp: 0 };
    },
    async guardarMensajes(partidaId, modo, nuevos) {
      const lista = guardados.get(`${partidaId}/${modo}`) ?? [];
      nuevos.forEach((m, i) => {
        const e = (m.interno as { enviado?: Enviado } | undefined)?.enviado;
        if (e) enviadosGuardados.set(`${partidaId}/${modo}/m${lista.length + i}`, e);
      });
      const creados = nuevos.map((m, i) => ({
        id: `m${lista.length + i}`,
        autor: m.autor,
        contenido: m.contenido,
        creadoEn: new Date().toISOString(),
      }));
      guardados.set(`${partidaId}/${modo}`, [...lista, ...creados]);
      return creados;
    },
  };

  /** El narrador no contesta hasta que se cumpla: sin relojes, para que no dependa de lo cargado que vaya el ordenador. */
  let frenado: Promise<void> | null = null;
  /** Respuestas preparadas, en orden; si no hay, la de prueba. */
  const guion: ((p: PeticionNarrador) => Promise<RespuestaNarrador>)[] = [];
  const narrador: Narrador = async (p) => {
    peticiones.push(p);
    if (frenado) await frenado;
    if (fallo) throw fallo;
    const preparada = guion.shift();
    if (preparada) return preparada(p);
    return { texto: 'Respuesta de prueba', uso: { entrada: 1, salida: 1, cacheEscrita: 0, cacheLeida: 0 } };
  };

  beforeAll(async () => {
    // JWKS local con el mismo algoritmo que Neon Auth (EdDSA); el de fuera firma con otra clave.
    const { publicKey, privateKey } = await generateKeyPair('EdDSA', { crv: 'Ed25519' });
    const ajeno = await generateKeyPair('EdDSA', { crv: 'Ed25519' });
    const jwks = createLocalJWKSet({ keys: [{ ...(await exportJWK(publicKey)), alg: 'EdDSA' }] });
    const firmar = (clave: CryptoKey, sub: string) =>
      new SignJWT({}).setProtectedHeader({ alg: 'EdDSA' }).setSubject(sub).setExpirationTime('5m').sign(clave);
    firmarComo = (sub: string) => firmar(privateKey, sub);
    token = await firmar(privateKey, 'jugador-1');
    tokenAjeno = await firmar(ajeno.privateKey, 'intruso');

    depsBase = {
      rutaDocs,
      datos,
      // Corta solo con el narrador frenado: si no, un ordenador cargado contestaría «pendiente» a un turno normal.
      get esperaTurnoMs() {
        return frenado ? 30 : 4_000;
      },
      narradorPara: (clave) => {
        clavesUsadas.push(clave);
        return narrador;
      },
      sesion: {
        contexto: async () => contextoFalso,
        empezarMision: async () => {
          throw new Error('no se usa');
        },
        actualizarMision: async () => {},
        terminarMision: async () => {},
        actualizarFicha: async () => {},
        actualizarPartida: async () => {},
        guardarNpc: async (_partida, npc) => {
          npcsGuardados.push(npc);
          return { id: `n${npcsGuardados.length}`, ...npc };
        },
        actualizarNpc: async () => {},
        anotarHistoria: async () => {},
        hechosDe: async () => [],
        guardarAntecedentes: async () => {},
      },
      redactorPara: () => async (p) => {
        peticionesRedactor.push(p);
        if ('acciones' in ((p.esquema as { properties?: object }).properties ?? {})) {
          return {
            modelo: 'claude-haiku-5-5',
            uso: { entrada: 2000, salida: 100, cacheEscrita: 0, cacheLeida: 0 },
            datos: { reacciones: [], acciones: [{ codigo: 'BUKI002R', orden: 2, texto: '', parecidas: [], variante: '', mejoras: [], objetos: [{ nombre: 'Kunai', cuantos: 1 }], cantidad: 0, hacia: 'Ren' }], mover: 'antes', orden_mover: 1 },
          };
        }
        if ('npcs' in ((p.esquema as { properties?: object }).properties ?? {})) {
          const combate = { FUE: 15, DES: 1, CCK: 1, INT: 1, salud: 10, velocidad: 9, tenketsu: 9, sigilo: 9 };
          const jonin = { FUE: 100, DES: 60, CCK: 60, INT: 5, salud: 15, velocidad: 15, tenketsu: 15, sigilo: 10 };
          const npc = (i: number, papel: string, rango = 'ACADEMIA') => ({
            nombre: `Npc ${i}`,
            papel,
            rango,
            nivel: rango === 'ACADEMIA' ? 1 : 15,
            descripcion: 'x',
            notas: 'y',
            conocido: true,
            combate: rango === 'ACADEMIA' ? combate : jonin,
          });
          const npcs = [
            npc(1, 'companero_equipo'),
            npc(2, 'companero_equipo'),
            npc(3, 'maestro_equipo', 'JONIN'),
            ...Array.from({ length: 16 }, (_, i) => (i % 4 === 3 ? npc(4 + i, 'otro', 'JONIN') : npc(4 + i, 'otro'))),
            npc(20, 'maestro_clan', 'JONIN'),
          ];
          return {
            modelo: 'claude-sonnet-5-5',
            uso: { entrada: 100, salida: 50, cacheEscrita: 0, cacheLeida: 0 },
            datos: { npcs, sannin: { nombre: 'Tetsuya Akimichi', descripcion: 'Sannin de su aldea', notas: 'Le vigila' } },
          };
        }
        return {
          modelo: 'claude-sonnet-5-5',
          uso: { entrada: 100, salida: 50, cacheEscrita: 0, cacheLeida: 0 },
          datos: {
            psicologia: 'Seria y tenaz.',
            apariencia: 'Pelo negro largo, ojos blancos.',
            historia: 'Rama secundaria del clan.',
            extras: '',
            avatarSvg: '<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="80"/></svg>',
          },
        };
      },
      comprobarClave: async (clave) => (clave === CLAVE_BUENA ? 'ok' : 'no_valida'),
      // Todos juegan con la clave del servidor (Ivan, 23-12-2026); jugador-1, sin tope.
      claveServidor: { clave: CLAVE_BUENA, jugadores: ['jugador-1'] },
      claveMaestra: Buffer.alloc(32, 7).toString('base64'),
      verificarToken: async (t) => (await jwtVerify(t, jwks)).payload.sub!,
    };
    servidor = construirServidor(depsBase);
  });

  const pedir = (url: string, t?: string, metodo: 'GET' | 'POST' | 'PUT' | 'DELETE' = 'GET', cuerpo?: object) =>
    servidor.inject({
      method: metodo,
      url,
      headers: t ? { authorization: `Bearer ${t}` } : {},
      ...(cuerpo ? { payload: cuerpo } : {}),
    });

  it('el navegador puede mandar PUT y DELETE (clave del servidor desde Administración)', async () => {
    const r = await servidor.inject({
      method: 'OPTIONS',
      url: '/admin/clave',
      headers: { origin: 'http://localhost:8081', 'access-control-request-method': 'PUT' },
    });
    expect(r.statusCode).toBe(204);
    expect(String(r.headers['access-control-allow-methods'])).toContain('PUT');
    expect(String(r.headers['access-control-allow-methods'])).toContain('DELETE');
  });

  it('/salud no pide sesión', async () => {
    expect((await pedir('/salud')).statusCode).toBe(200);
  });

  it('reenvía la vuelta de Google a la app con el verifier', async () => {
    const r = await pedir('/vuelta-google?neon_auth_session_verifier=abc');
    expect(r.statusCode).toBe(200);
    expect(r.body).toContain('intent://vuelta-google?neon_auth_session_verifier=abc#Intent;scheme=shinobigaiden;end');
    expect(r.body).toContain('shinobigaiden://vuelta-google?neon_auth_session_verifier=abc');
  });

  it('sin token: 401 con motivo', async () => {
    const r = await pedir('/partida/estado');
    expect(r.statusCode).toBe(401);
    expect(r.json()).toHaveProperty('motivo');
  });

  it('token firmado con otra clave: 401', async () => {
    expect((await pedir('/partida/estado', tokenAjeno)).statusCode).toBe(401);
  });

  it('GET /partida/estado con sesión', async () => {
    const r = await pedir('/partida/estado', token);
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({ tieneFicha: false, misionesParaAprender: 3 });
  });

  it('GET /chat/:modo/mensajes usa la partida del jugador del token', async () => {
    guardados.set('p-jugador-1/SESION', [
      { id: 's1', autor: 'CLAUDE', contenido: 'El sensei os mira.', creadoEn: '2026-11-18T00:00:00.000Z' },
    ]);
    const r = await pedir('/chat/sesion/mensajes', token);
    expect(r.statusCode).toBe(200);
    expect(r.json()[0].contenido).toBe('El sensei os mira.');
  });

  it('modo desconocido: 404', async () => {
    const r = await pedir('/chat/combate/mensajes', token);
    expect(r.statusCode).toBe(404);
    expect(r.json().motivo).toContain('combate');
  });

  it('sin clave del servidor no se puede hablar con Claude (402) y el estado lo dice', async () => {
    const sinClave = construirServidor({ ...depsBase, claveServidor: undefined });
    const ir = (url: string, metodo: 'GET' | 'POST' = 'GET', cuerpo?: object) =>
      sinClave.inject({ method: metodo, url, headers: { authorization: `Bearer ${token}` }, ...(cuerpo ? { payload: cuerpo } : {}) });
    expect((await ir('/partida/estado')).json().tieneClave).toBe(false);
    const r = await ir('/chat/NORMAS/mensajes', 'POST', { contenido: 'Hola' });
    expect(r.statusCode).toBe(402);
    expect(r.json().motivo).toContain('todavía no tiene clave');
  });

  it('la lección de la academia no pide saldo ni clave, salvo con la cuenta en pausa (Ivan, 26-12-2026)', async () => {
    const sinSaldo = construirServidor({ ...depsBase, claveServidor: { clave: 'sk-ant-servidor', jugadores: [] } });
    const t = await firmarComo('novato');
    const ir = (url: string, metodo: 'GET' | 'POST' = 'GET', cuerpo?: object) =>
      sinSaldo.inject({ method: metodo, url, headers: { authorization: `Bearer ${t}` }, ...(cuerpo ? { payload: cuerpo } : {}) });
    const antes = contextoFalso;
    const c = empezarCombate(
      { nombre: 'Kenta', vida: 200, vidaMax: 200, chakra: 200, chakraMax: 200, atributos: { FUE: 5, DES: 5, CCK: 5, INT: 1 }, cuerpo: { salud: 9, velocidad: 9, tenketsu: 9, sigilo: 9 } } as never,
      [{ nombre: 'Muñeco de paja', vida: 200, vidaMax: 200, chakra: 200, chakraMax: 200, atributos: { FUE: 1, DES: 5, CCK: 5, INT: 1 }, cuerpo: { salud: 20, velocidad: 20, tenketsu: 9, sigilo: 9 } }] as never,
    );
    partidas.set('novato', partida({ id: 'p-novato', ficha: fichaBase, misionActiva: { enPausaExamen: false } as never }));
    contextoFalso = { ...antes, mision: { id: 'm1', tipo: 'ACADEMIA', rangoInicial: 'E', rangoFinal: 'E', estado: { academia: { fase: 'leccion', paso: 1 }, combate: c } } as never };
    try {
      clavesUsadas.length = 0;
      peticiones.length = 0;
      expect((await ir('/partida/estado')).json().tieneClave).toBe(true);
      expect((await ir('/chat/SESION/iniciar', 'POST')).json().mensajes).toEqual([]);
      const r = await ir('/chat/SESION/mensajes', 'POST', { contenido: 'Le doy los buenos días' });
      expect(r.statusCode).toBe(200);
      expect(r.json().mensajes[1].contenido).toMatch(/^Claude sensei: /);
      expect(peticiones).toHaveLength(0);
      // En el examen vuelve a narrar la IA: sin saldo no se sigue.
      contextoFalso.mision!.estado.academia = { fase: 'examen' };
      expect((await ir('/partida/estado')).json().tieneClave).toBe(false);
      expect((await ir('/chat/SESION/mensajes', 'POST', { contenido: 'Corro' })).statusCode).toBe(402);
      contextoFalso.mision!.estado.academia = { fase: 'leccion', paso: 1 };
      await datos.cambiarJugador('novato', { bloqueado: true });
      expect((await ir('/partida/estado')).json().tieneClave).toBe(false);
      expect((await ir('/chat/SESION/mensajes', 'POST', { contenido: 'Lanzo un kunai' })).statusCode).toBe(403);
    } finally {
      contextoFalso = antes;
    }
  });

  it('saldo por jugador con la clave del servidor (Ivan, 23-12-2026)', async () => {
    const conSaldo = construirServidor({ ...depsBase, claveServidor: { clave: 'sk-ant-servidor', jugadores: [] }, administradores: ['admin-1'] });
    const ir = (url: string, t: string, metodo: 'GET' | 'POST' = 'GET', cuerpo?: object) =>
      conSaldo.inject({ method: metodo, url, headers: { authorization: `Bearer ${t}` }, ...(cuerpo ? { payload: cuerpo } : {}) });
    const amigo = await firmarComo('amigo-9f3a2b1c');
    const admin = await firmarComo('admin-1');
    // Sin saldo: no juega, y el mensaje habla del saldo.
    const info = (await ir('/jugador/clave', amigo)).json();
    expect(info).toMatchObject({ tieneClave: false, saldoEuros: 0, hayClaveServidor: true, codigo: 'AMIGO9F3', administrador: false });
    const sin = await ir('/chat/NORMAS/mensajes', amigo, 'POST', { contenido: 'Hola' });
    expect(sin.statusCode).toBe(402);
    expect(sin.json().motivo).toContain('saldo');
    // Solo un administrador recarga.
    expect((await ir('/admin', amigo)).statusCode).toBe(403);
    expect((await ir('/admin/saldo', amigo, 'POST', { codigo: 'AMIGO9F3', euros: 5 })).statusCode).toBe(403);
    expect((await ir('/admin/saldo', admin, 'POST', { codigo: 'NOEXISTE', euros: 5 })).statusCode).toBe(404);
    expect((await ir('/admin/saldo', admin, 'POST', { codigo: 'amigo9f3', euros: 0 })).statusCode).toBe(400);
    expect((await ir('/admin/saldo', admin, 'POST', { codigo: 'amigo9f3', euros: 5 })).json().jugadores).toContainEqual(
      expect.objectContaining({ codigo: 'AMIGO9F3', saldoEuros: 5 }),
    );
    // Con saldo juega con la clave del servidor, y el gasto se descuenta.
    expect((await ir('/jugador/clave', amigo)).json()).toMatchObject({ tieneClave: true, saldoEuros: 5 });
    clavesUsadas.length = 0;
    expect((await ir('/chat/NORMAS/mensajes', amigo, 'POST', { contenido: 'Hola' })).statusCode).toBe(200);
    expect(clavesUsadas).toContain('sk-ant-servidor');
    expect(jugadores.get('amigo-9f3a2b1c')!.saldoMicro).toBeLessThan(5e6);
    // El saldo va en euros: se descuenta el gasto en dólares por el cambio (Ivan, 23-12-2026).
    const j = jugadores.get('amigo-9f3a2b1c')!;
    expect(5e6 - j.saldoMicro).toBe(Math.round(j.gastoMicro * 0.86));
    expect((await ir('/admin/cambio', amigo, 'POST', { eurosPorDolar: 0.9 })).statusCode).toBe(403);
    expect((await ir('/admin/cambio', admin, 'POST', { eurosPorDolar: 3 })).statusCode).toBe(400);
    expect((await ir('/admin/cambio', admin, 'POST', { eurosPorDolar: 0.9 })).json().eurosPorDolar).toBe(0.9);
    const antes = jugadores.get('amigo-9f3a2b1c')!;
    await ir('/chat/NORMAS/mensajes', amigo, 'POST', { contenido: 'Otra' });
    const despues = jugadores.get('amigo-9f3a2b1c')!;
    expect(antes.saldoMicro - despues.saldoMicro).toBe(Math.round((despues.gastoMicro - antes.gastoMicro) * 0.9));
    // Monedero de la API (Ivan, 26-12-2026): lo apuntado menos lo que gasta el juego desde entonces.
    expect((await ir('/admin', admin)).json().monedero).toBeNull();
    expect((await ir('/admin/monedero', amigo, 'POST', { dolares: 20 })).statusCode).toBe(403);
    expect((await ir('/admin/monedero', admin, 'POST', { dolares: -1 })).statusCode).toBe(400);
    expect((await ir('/admin/monedero', admin, 'POST', { dolares: 20 })).json().monedero).toMatchObject({ dolares: 20, euros: 20 * 0.9, gastadoDolares: 0 });
    const gastoAntes = jugadores.get('amigo-9f3a2b1c')!.gastoMicro;
    await ir('/chat/NORMAS/mensajes', amigo, 'POST', { contenido: 'Y otra' });
    const gastado = (jugadores.get('amigo-9f3a2b1c')!.gastoMicro - gastoAntes) / 1e6;
    expect(gastado).toBeGreaterThan(0);
    expect((await ir('/admin', admin)).json().monedero.dolares).toBeCloseTo(20 - gastado, 6);
    ajustes.delete('monedero_api');
    ajustes.delete('euros_por_dolar');
    // El administrador también tiene tope (Ivan, 23-12-2026): sin saldo no juega.
    expect((await ir('/jugador/clave', admin)).json()).toMatchObject({ tieneClave: false, saldoEuros: 0 });
    expect((await ir('/chat/NORMAS/mensajes', admin, 'POST', { contenido: 'Hola' })).statusCode).toBe(402);
  });

  it('administración: clave del servidor desde la app, sin tope, pausar y quitar clave', async () => {
    const srv = construirServidor({ ...depsBase, claveServidor: undefined, administradores: ['admin-2'] });
    const ir = (url: string, t: string, metodo: 'GET' | 'POST' | 'PUT' | 'DELETE' = 'GET', cuerpo?: object) =>
      srv.inject({ method: metodo, url, headers: { authorization: `Bearer ${t}` }, ...(cuerpo ? { payload: cuerpo } : {}) });
    const admin = await firmarComo('admin-2');
    const otro = await firmarComo('otro-7c1d0e2f');
    await ir('/jugador/clave', otro);
    // Sin clave del servidor, nadie juega sin la suya.
    expect((await ir('/admin', admin)).json().claveServidor).toBeNull();
    expect((await ir('/jugador/clave', otro)).json()).toMatchObject({ hayClaveServidor: false, tieneClave: false });
    // La clave se pone desde la app, se comprueba y se guarda cifrada.
    expect((await ir('/admin/clave', admin, 'PUT', { clave: 'hola' })).statusCode).toBe(400);
    const puesta = await ir('/admin/clave', admin, 'PUT', { clave: CLAVE_BUENA });
    expect(puesta.json().claveServidor).toEqual({ origen: 'app', final: 'aaaa' });
    expect([...ajustes.values()][0]).not.toContain('sk-ant');
    // Sin tope: juega con la del servidor sin gastar saldo.
    await ir('/admin/jugador', admin, 'POST', { codigo: 'OTRO7C1D', sinTope: true });
    expect((await ir('/jugador/clave', otro)).json()).toMatchObject({ tieneClave: true, saldoEuros: null });
    clavesUsadas.length = 0;
    expect((await ir('/chat/NORMAS/mensajes', otro, 'POST', { contenido: 'Hola' })).statusCode).toBe(200);
    expect(clavesUsadas).toEqual([CLAVE_BUENA]);
    expect(jugadores.get('otro-7c1d0e2f')!.saldoMicro).toBe(0);
    // En pausa no juega, ni con tope ni con clave propia; a un administrador no se le pausa.
    await ir('/admin/jugador', admin, 'POST', { codigo: 'OTRO7C1D', bloqueado: true });
    const pausado = await ir('/chat/NORMAS/mensajes', otro, 'POST', { contenido: 'Hola' });
    expect(pausado.statusCode).toBe(403);
    expect((await ir('/jugador/clave', otro)).json()).toMatchObject({ tieneClave: false, bloqueado: true });
    expect((await ir('/admin/jugador', admin, 'POST', { codigo: (await ir('/jugador/clave', admin)).json().codigo, bloqueado: true })).statusCode).toBe(400);
    await ir('/admin/jugador', admin, 'POST', { codigo: 'OTRO7C1D', bloqueado: false, sinTope: false });
    const lista = (await ir('/admin', admin)).json();
    expect(lista.jugadores).toContainEqual(expect.objectContaining({ codigo: 'OTRO7C1D', sinTope: false, bloqueado: false }));
    expect(lista.totales.jugadores).toBeGreaterThan(0);
    // Administrador marcado en su cuenta (sin ADMINISTRADORES): sigue siéndolo aunque cambie de PJ.
    jugadores.set('otro-7c1d0e2f', { ...jugadores.get('otro-7c1d0e2f')!, administrador: true });
    expect((await ir('/admin', otro)).statusCode).toBe(200);
    expect((await ir('/jugador/clave', otro)).json().administrador).toBe(true);
    // Quitar la clave del servidor de la app.
    expect((await ir('/admin/clave', admin, 'DELETE')).json().claveServidor).toBeNull();
  });

  it('las claves propias ya no se usan: no se pueden poner y la que quedara guardada se ignora (Ivan, 23-12-2026)', async () => {
    expect((await pedir('/jugador/clave', token, 'PUT', { clave: CLAVE_BUENA })).statusCode).toBe(404);
    await datos.guardarClave('jugador-1', 'cifrada-vieja-caducada', 'zzzz');
    expect((await pedir('/jugador/clave', token)).json()).toMatchObject({ tieneClave: true, claveFinal: null, saldoEuros: null });
    clavesUsadas.length = 0;
    expect((await pedir('/chat/NORMAS/mensajes', token, 'POST', { contenido: 'Hola' })).statusCode).toBe(200);
    expect(clavesUsadas).toEqual([CLAVE_BUENA]);
    await datos.borrarClave('jugador-1');
    guardados.delete('p-jugador-1/NORMAS');
  });

  it('POST vacío: 400; chats aún sin conectar: 503', async () => {
    expect((await pedir('/chat/SESION/mensajes', token, 'POST', { contenido: '  ' })).statusCode).toBe(400);
    const r = await pedir('/chat/TIENDA/mensajes', token, 'POST', { contenido: 'Hola' });
    expect(r.statusCode).toBe(503);
    expect(r.json()).toHaveProperty('motivo');
  });

  it('POST /chat/NORMAS: llama a Claude y guarda pregunta y respuesta', async () => {
    const r = await pedir('/chat/NORMAS/mensajes', token, 'POST', { contenido: '¿Cuánta EXP da una misión D?' });
    expect(r.statusCode).toBe(200);
    const cuerpo = r.json();
    expect(cuerpo.mensajes.map((m: MensajeChat) => m.autor)).toEqual(['JUGADOR', 'CLAUDE']);
    expect(cuerpo.mensajes[1].contenido).toBe('Respuesta de prueba');
    // Usa la clave del servidor y apunta el gasto.
    expect(clavesUsadas.at(-1)).toBe(CLAVE_BUENA);
    expect(jugadores.get('jugador-1')!.gastoMicro).toBeGreaterThan(0);
    expect(cuerpo.estado).toHaveProperty('tieneFicha');

    const p = peticiones.at(-1)!;
    // Bloque fijo con caché (rol + normas del jugador) y bloque variable después.
    expect(p.sistema[0]!.cache_control).toEqual({ type: 'ephemeral' });
    expect(p.sistema[0]!.text).toContain('off-rol');
    expect(p.sistema[0]!.text).toContain('<normas_del_jugador>');
    expect(p.sistema[1]!.cache_control).toBeUndefined();
    expect(p.sistema[1]!.text).toContain('El sensei os mira.');
    expect(p.mensajes).toEqual([{ role: 'user', content: '¿Cuánta EXP da una misión D?' }]);
    expect(p.modelo).toBe('claude-haiku-5-5');

    // El segundo turno lleva el historial.
    await pedir('/chat/NORMAS/mensajes', token, 'POST', { contenido: '¿Y una C?' });
    expect(peticiones.at(-1)!.mensajes.map((m) => m.role)).toEqual(['user', 'assistant', 'user']);
  });

  it('si Claude falla no se guarda nada y llega el motivo', async () => {
    const antes = guardados.get('p-jugador-1/NORMAS')!.length;
    fallo = new ErrorNarrador(503, 'Claude está saturado.');
    const r = await pedir('/chat/NORMAS/mensajes', token, 'POST', { contenido: 'Hola' });
    fallo = null;
    expect(r.statusCode).toBe(503);
    expect(r.json().motivo).toBe('Claude está saturado.');
    expect(guardados.get('p-jugador-1/NORMAS')!.length).toBe(antes);
  });

  it('si el narrador tarda: 202 pendiente, el reenvío no repite el turno y se pregunta con /turno', async () => {
    const antes = peticiones.length;
    let soltar = () => {};
    frenado = new Promise((r) => (soltar = r));
    const r = await pedir('/chat/NORMAS/mensajes', token, 'POST', { contenido: 'Pregunta lenta', id: 'envio-1' });
    expect(r.statusCode).toBe(202);
    expect(r.json()).toMatchObject({ pendiente: true, id: 'envio-1' });
    // Android reenvía la misma petición: es el mismo turno.
    expect((await pedir('/chat/NORMAS/mensajes', token, 'POST', { contenido: 'Pregunta lenta', id: 'envio-1' })).statusCode).toBe(202);
    // Otro mensaje mientras tanto: 409.
    expect((await pedir('/chat/NORMAS/mensajes', token, 'POST', { contenido: 'Otra', id: 'envio-2' })).statusCode).toBe(409);
    expect((await pedir('/chat/NORMAS/turno', token)).json()).toMatchObject({ estado: 'en_curso', id: 'envio-1' });
    frenado = null;
    soltar();
    await expect.poll(async () => (await pedir('/chat/NORMAS/turno', token)).json()).toEqual({ estado: 'terminado', id: 'envio-1' });
    expect(peticiones.length).toBe(antes + 1);
    expect(guardados.get('p-jugador-1/NORMAS')!.at(-1)!.contenido).toBe('Respuesta de prueba');
  });

  const borradorValido = {
    aldea: 'Konoha',
    clan: 'Hyuga',
    virtudesDefectos: [
      { nombre: 'Adinerado', valor: 2 },
      { nombre: 'Sinceridad', valor: -2 },
    ],
    atributos: { FUE: 1, DES: 5, CCK: 10, INT: 2 },
    cuerpo: { salud: 9, velocidad: 9, tenketsu: 10, sigilo: 9 },
    eleccionElemental: ['Katon'],
    ramasIniciales: { Taijutsu: 1, Defensivo: 1, Bukijutsu: 1, Resistencia: 1, Clan: 3, Elemento: 1 },
    mejorasIniciales: { Taijutsu: [0, 3], Defensivo: [0, 1], Bukijutsu: [1, 4], Resistencia: [0, 3] },
    especialidadesIniciales: { Taijutsu: 'Uke Nagashi' },
    origenes: { Familia: 'Normal', Infancia: 'Normal', Academia: 'Normal', 'Marca del pasado': 'Normal', Vínculo: 'Normal' },
  };

  it('Creación: opciones de los formularios sacadas de los documentos', async () => {
    const o = (await pedir('/creacion/opciones', token)).json();
    expect(o.aldeas).toHaveLength(5);
    expect(o.aldeas[0].clanes).toHaveLength(9);
    expect(o.rasgos).toHaveLength(61);
    expect(o.arbolesAcademia[0].ramas.map((r: { nombre: string }) => r.nombre)).toEqual(['Golpe Rápido', 'Golpe Fuerte', 'Agarre']);
    expect(o.puntos).toEqual({ atributo: 14, cuerpo: 1, cuerpoBase: 9, cuerpoMax: 20 });
  });

  it('Creación: sin borrador el chat está vacío y no se puede hablar con Claude', async () => {
    expect((await pedir('/chat/creacion/mensajes', token)).json()).toEqual([]);
    expect((await pedir('/chat/CREACION/mensajes', token, 'POST', { contenido: 'Hola' })).statusCode).toBe(409);
  });

  it('Creación: comprobar y guardar el borrador con el motor', async () => {
    const malo = await pedir('/creacion/comprobar', token, 'POST', { ...borradorValido, atributos: { FUE: 20, DES: 0, CCK: 0, INT: 0 } });
    expect(malo.json().problemas[0]).toMatch(/19 puntos de atributo repartidos/);
    expect((await pedir('/creacion/borrador', token, 'PUT', { ...borradorValido, clan: 'Yuki' })).statusCode).toBe(400);
    const r = await pedir('/creacion/borrador', token, 'PUT', borradorValido);
    expect(r.statusCode).toBe(200);
    expect(r.json().resumen).toMatchObject({ clan: 'Hyūga', ryos: 3500, vida: 201, chakra: 223 });
    // El tema de la app ya sigue a la aldea elegida.
    expect((await pedir('/partida/estado', token)).json().aldea).toBe('KONOHA');
  });

  it('Creación: con borrador, Claude empieza resumiéndolo y pide los datos básicos', async () => {
    const lista = (await pedir('/chat/creacion/mensajes', token)).json() as MensajeChat[];
    expect(lista).toHaveLength(1);
    expect(lista[0]!.autor).toBe('CLAUDE');
    expect(lista[0]!.contenido).toContain('Clan: Hyūga');
    expect(lista[0]!.contenido).toContain('Ryos 3500');
    expect((await pedir('/chat/creacion/mensajes', token)).json()).toHaveLength(1);
  });

  it('Creación: el turno final va con Sonnet, prompt corto y guardar_ficha', async () => {
    const r = await pedir('/chat/CREACION/mensajes', token, 'POST', { contenido: 'Se llama Hinoka' });
    expect(r.statusCode).toBe(200);
    const p = peticiones.at(-1)!;
    expect(p.modelo).toBe('claude-sonnet-5-5');
    expect(p.herramientas!.map((h) => h.definicion.name)).toEqual(['leer_norma', 'leer_documento', 'guardar_ficha']);
    expect(p.sistema[0]!.cache_control).toEqual({ type: 'ephemeral' });
    expect(p.sistema[0]!.text).toContain('5.3 Plantilla de ficha');
    expect(p.sistema[0]!.text).not.toContain('### 13.1');
    expect(p.sistema[1]!.text).toContain('<borrador>');
    expect(p.sistema[1]!.text).toContain('Byakugan');
    expect(p.mensajes.map((m) => m.role)).toEqual(['user', 'assistant', 'user']);
  });

  it('Creación: hay que elegir al menos una virtud y un defecto', async () => {
    const r = await pedir('/creacion/comprobar', token, 'POST', { ...borradorValido, virtudesDefectos: [] });
    expect(r.json().problemas).toContain('Elige al menos una virtud y un defecto');
  });

  it('Creación: terminar sin chat; una llamada escribe el perfil y se guarda la ficha', async () => {
    const datos = {
      nombre: 'Hinoka Hyūga',
      apodo: '',
      edad: 15,
      estacionCumple: 'Otoño',
      sexoGenero: 'Mujer',
      estatura: '1,60 m',
      peso: '50 kg',
      personalidad: 'Seria, tenaz, no sabe mentir',
      apariencia: '',
      imagen: null,
    };
    expect((await pedir('/creacion/terminar', token, 'POST', { borrador: borradorValido, datos: { ...datos, edad: 12 } })).statusCode).toBe(400);
    expect(peticionesRedactor).toHaveLength(0); // No gasta tokens si el formulario está mal.
    const r = await pedir('/creacion/terminar', token, 'POST', { borrador: borradorValido, datos });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({ tieneFicha: true, nombrePJ: 'Hinoka Hyūga' });
    expect(r.json().avatarUrl).toMatch(/^data:image\/svg\+xml/);
    // Una llamada para el perfil y otra, a la vez, para los NPC importantes iniciales (normas 16).
    expect(peticionesRedactor).toHaveLength(2);
    expect(JSON.stringify(peticionesRedactor[0]!.contenido)).toContain('Seria, tenaz');
    expect(npcsGuardados).toHaveLength(21);
    expect(npcsGuardados.at(-1)).toMatchObject({ nombre: 'Tetsuya Akimichi', rango: 'SANNIN' });
    expect(npcsGuardados.at(-1)!.ficha.combate).toMatchObject({ FUE: 93, CCK: 100, salud: 20 });
    expect(fichasGuardadas.at(-1)!.ficha).toMatchObject({ clan: 'Hyūga', ryos: 3500 });
    // Ya no se puede volver a crear.
    expect((await pedir('/creacion/terminar', token, 'POST', { borrador: borradorValido, datos })).statusCode).toBe(409);
  });

  it('Creación de un Inuzuka: con su ficha se crea la de su Ninken, y se le cambia el nombre en la Ficha', async () => {
    const datos = {
      nombre: 'Hana',
      apodo: '',
      edad: 15,
      estacionCumple: 'Otoño',
      sexoGenero: 'Mujer',
      estatura: '1,60 m',
      peso: '50 kg',
      personalidad: 'Leal',
      apariencia: '',
      imagen: null,
      ninken: { nombre: 'Kuro', aspecto: 'Negro y grande' },
    };
    partidas.get('jugador-1')!.ficha = null;
    const r = await pedir('/creacion/terminar', token, 'POST', { borrador: { ...borradorValido, clan: 'Inuzuka', ramasIniciales: { ...borradorValido.ramasIniciales, Clan: 1 } }, datos });
    expect(r.json()).toMatchObject({ tieneFicha: true });
    expect(JSON.stringify(peticionesRedactor.at(-2)!.contenido)).toContain('Su Ninken: Kuro, Negro y grande');
    const guardada = fichasGuardadas.at(-1)!.ficha as { datos: Record<string, unknown> };
    expect(guardada.datos.ninken).toEqual([{ nombre: 'Kuro', aspecto: 'Negro y grande' }]);
    const p = partidas.get('jugador-1')!;
    p.ficha = { ...fichaBase, nombre: 'Hana Inuzuka', clan: 'Inuzuka', datos: guardada.datos } as typeof p.ficha;
    const f = (await pedir('/ficha', token)).json();
    expect(f.ficha.ninken).toMatchObject({ maximo: 1, lista: [{ nombre: 'Kuro' }] });
    expect(f.ficha.ninken.lista[0].vidaMax).toBe(Math.floor(f.ficha.vidaMax / 2));
    expect(f.texto).toContain('NINKEN: Kuro (Negro y grande)');
    const otro = await pedir('/ficha/ninken', token, 'PUT', { ninken: [{ nombre: 'Shiro', aspecto: '' }] });
    expect(otro.json().ficha.ninken.lista[0].nombre).toBe('Shiro');
    expect((await pedir('/ficha/ninken', token, 'PUT', { ninken: [{ nombre: 'Shiro' }, { nombre: 'Kuro' }] })).statusCode).toBe(422);
  });

  it('mensaje demasiado largo: 400', async () => {
    const r = await pedir('/chat/NORMAS/mensajes', token, 'POST', { contenido: 'a'.repeat(4001) });
    expect(r.statusCode).toBe(400);
  });

  it('GET /ficha sin personaje: 404', async () => {
    partidas.get('jugador-1')!.ficha = null;
    expect((await pedir('/ficha', token)).statusCode).toBe(404);
  });

  it('renegado (normas 9.3) y tema libre al llegar a nivel 10, que se queda aunque el PJ muera', async () => {
    const p = partidas.get('jugador-1')!;
    p.ficha = { ...fichaBase, exp: 0, datos: { renegado: true } };
    let e = (await pedir('/partida/estado', token)).json();
    expect(e).toMatchObject({ renegado: true, temaLibre: false });
    p.ficha = { ...fichaBase, exp: 2250 }; // nivel 10 (normas 8.1)
    e = (await pedir('/partida/estado', token)).json();
    expect(e).toMatchObject({ renegado: false, temaLibre: true });
    p.ficha = null; // el PJ muere: la recompensa sigue
    expect((await pedir('/partida/estado', token)).json().temaLibre).toBe(true);
  });

  it('DELETE /partida: borrar personaje y empezar de cero; el jugador sigue pudiendo jugar', async () => {
    partidas.get('jugador-1')!.ficha = fichaBase;
    const r = await servidor.inject({
      method: 'DELETE',
      url: '/partida',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({ tieneFicha: false, tieneClave: true });
    expect((await pedir('/ficha', token)).statusCode).toBe(404);
  });

  it('POST /combate/plan: guarda lo que elige el jugador, lo ve el panel y rechaza lo que no vale (Ivan, 22-12-2026)', async () => {
    const atributos = { FUE: 14, DES: 14, CON: 12, INT: 14, SAB: 12, CCK: 14 };
    const cuerpo = { velocidad: 10, sigilo: 10, reflejos: 10, vision: 10, salud: 10, tenketsu: 10 };
    const c = empezarCombate({ nombre: 'Kenta', atributos, cuerpo }, [{ nombre: 'Ren', atributos, cuerpo }]);
    prepararEscenario(c, { posiciones: [{ nombre: 'Kenta', x: 0, y: 0 }, { nombre: 'Ren', x: 0, y: 10 }], elementos: [] });
    const antes = contextoFalso;
    contextoFalso = { ...antes, mision: { id: 'mision-plan', estado: { combate: c } } as never };
    const enviar = (payload: object) =>
      servidor.inject({ method: 'POST', url: '/combate/plan', headers: { authorization: `Bearer ${token}` }, payload });
    expect((await enviar({ reacciones: [{ ataque: 'uno', defensa: 'esquiva' }] })).statusCode).toBe(400);
    const lejos = await enviar({ reacciones: [], mover: { x: 40, y: 0 } });
    expect(lejos.statusCode).toBe(400);
    expect(lejos.json().motivo).toMatch(/movimiento/);
    const bien = await enviar({ reacciones: [], mover: { x: 8, y: 0 }, cuando: 'despues' });
    expect(bien.statusCode).toBe(200);
    expect(c.planPJ).toMatchObject({ mover: { x: 8, y: 0 }, cuando: 'despues' });
    // Un destino por segundo (Ivan, 26-12-2026).
    c.iniciativas = { Kenta: 10, Ren: 20 };
    expect((await enviar({ reacciones: [], pasos: [{ segundo: 1 }] })).statusCode).toBe(400);
    expect((await enviar({ reacciones: [], pasos: [{ segundo: 1, hacia: { x: 4, y: 0 } }, { segundo: 3, hacia: { x: 4, y: 4 } }] })).statusCode).toBe(200);
    expect(c.planPJ).toMatchObject({ pasos: [{ segundo: 1, hacia: { x: 4, y: 0 } }, { segundo: 3, hacia: { x: 4, y: 4 } }] });
    delete c.iniciativas;
    delete c.movimientos;
    // Técnicas: solo las suyas, y hacia un punto.
    partidas.get('jugador-1')!.ficha = { ...fichaBase, datos: { ...(fichaBase.datos as object), arboles: [{ arbol: 'Bukijutsu', documento: 'tecnicas-academia', ramas: [] }], inventario: ['Kunai'] } } as never;
    const op = await pedir('/combate/opciones', token);
    expect(op.json().tecnicas.map((t: { id: string }) => t.id)).toContain('BUKI002R');
    expect((await enviar({ reacciones: [], acciones: [{ id: 'KATO001R' }] })).json().motivo).toMatch(/No tienes/);
    expect((await enviar({ reacciones: [], acciones: [{ id: 'BUKI002R', objetos: ['Kunai'] }] })).json().motivo).toMatch(/hacia dónde/);
    expect((await enviar({ reacciones: [], acciones: [{ id: 'BUKI002R', objetos: ['Kunai'], hacia: { x: 1, y: 4 } }] })).json().motivo).toBeUndefined();
    expect(c.planPJ?.acciones).toMatchObject([{ id: 'BUKI002R', objetos: ['Kunai'], hacia: { x: 1, y: 4 } }]);
    // Kōgu No Ketsugō: lo que llevaba preparado, una sola vez y al empezar.
    const preparar = (armas: unknown) => pedir('/combate/preparar', token, 'POST', { armas });
    expect((await preparar([])).statusCode).toBe(409);
    c.participantes[0]!.especialidades = ['BUKI303E'];
    expect((await preparar([{ arma: 'Kunai', lleva: ['Sello explosivo'] }])).json().motivo).toMatch(/No llevas/);
    expect((await preparar([])).statusCode).toBe(200);
    expect(c.preparadoPJ).toBe(true);
    // Escribiendo: Haiku rellena el formulario, sin guardar nada, y su gasto se apunta al jugador.
    const gastado = jugadores.get('jugador-1')!.gastoMicro;
    const leido = await pedir('/combate/leer', token, 'POST', { texto: 'Me acerco y le tiro un kunai a Ren' });
    expect(leido.json()).toMatchObject({ reacciones: [], acciones: [{ id: 'BUKI002R', objetos: ['Kunai'], hacia: { x: 0, y: 10 } }], cuando: 'antes', sinReaccion: [], orden: ['mover', 'accion0'] });
    expect(peticionesRedactor.at(-1)).toMatchObject({ modelo: 'claude-haiku-5-5', esfuerzo: 'low' });
    expect(jugadores.get('jugador-1')!.gastoMicro).toBe(gastado + 250);
    expect(c.planPJ?.mover).toBeUndefined();
    expect((await pedir('/combate/leer', token, 'POST', { texto: '  ' })).statusCode).toBe(400);
    contextoFalso = antes;
    expect((await enviar({ reacciones: [] })).statusCode).toBe(409);
    expect((await pedir('/combate/leer', token, 'POST', { texto: 'Le ataco' })).statusCode).toBe(409);
  });

  it('Sesión: «Entrar a la sesión» abre la escena sin que el jugador escriba', async () => {
    const p = partidas.get('jugador-1')!;
    p.ficha = { ...fichaBase, rango: 'ACADEMIA', exp: 0 } as never;
    p.misionActiva = null;
    guardados.delete('p-jugador-1/SESION');
    const r = await pedir('/chat/SESION/iniciar', token, 'POST');
    expect(r.statusCode).toBe(200);
    // Solo se guarda lo que narra Claude, no la orden de inicio.
    expect(r.json().mensajes.map((m: MensajeChat) => m.autor)).toEqual(['CLAUDE']);
    const pet = peticiones.at(-1)!;
    expect(pet.modelo).toBe('claude-opus-5-5');
    expect(pet.mensajes.at(-1)!.content).toContain('Empieza una historia nueva');
    expect(pet.herramientas!.map((h) => h.definicion.name)).toEqual(
      expect.arrayContaining(['tirar_dado', 'empezar_mision', 'terminar_mision', 'guardar_npc', 'muerte_del_pj', 'leer_norma']),
    );
    expect(pet.sistema[0]!.text).toContain('<normas_basicas_del_narrador>');
    expect(pet.sistema).toHaveLength(1);
    expect(pet.contexto).toContain('<ficha_del_pj>');
    // El turno siguiente no repite la ficha: ya va en la conversación, delante de la respuesta.
    expect((await pedir('/chat/SESION/mensajes', token, 'POST', { contenido: 'Miro alrededor' })).statusCode).toBe(200);
    const pet2 = peticiones.at(-1)!;
    const enHistorial = pet2.mensajes.filter((m) => m.role === 'system').map((m) => String(m.content));
    expect(enHistorial).toHaveLength(1);
    // El recordatorio de ritmo va al final de cada turno, pero no se guarda en el historial.
    expect(pet.contexto!.endsWith(RECORDATORIO_RITMO)).toBe(true);
    expect(enHistorial[0]).toBe(pet.contexto!.slice(0, -RECORDATORIO_RITMO.length).trimEnd());
    expect(pet2.mensajes.map((m) => m.role)).toEqual(['user', 'system', 'assistant', 'user']);
    expect(pet2.contexto ?? '').not.toContain('<ficha_del_pj>');
    // Si cambia el Chakra, solo va esa línea.
    (p.ficha as unknown as { chakraActual: number }).chakraActual -= 3;
    await pedir('/chat/SESION/mensajes', token, 'POST', { contenido: 'Sigo' });
    const pet3 = peticiones.at(-1)!;
    expect(pet3.contexto).toContain('<ficha_del_pj solo_cambios="sí">');
    expect(pet3.contexto).toMatch(/Chakra: \d+ \/ \d+/);
    expect(pet3.contexto).not.toContain('ATRIBUTOS');
    // Con una misión a medias no se abre otra: se sigue donde se dejó.
    p.misionActiva = { enPausaExamen: false };
    const antes = peticiones.length;
    expect((await pedir('/chat/SESION/iniciar', token, 'POST')).json().mensajes).toEqual([]);
    expect(peticiones.length).toBe(antes);
    p.misionActiva = null;
  });

  it('Modo conversación: contesta Sonnet con los NPC de la escena y, si el PJ actúa, vuelve el narrador', async () => {
    const p = partidas.get('jugador-1')!;
    p.ficha = fichaBase;
    const mision = { id: 'mc', tipo: 'NORMAL', rangoInicial: 'D', rangoFinal: null, estado: {} as Record<string, unknown> };
    contextoFalso = {
      mision: mision as unknown as ContextoSesion['mision'],
      marcaBingo: 0,
      historia: [],
      diario: [],
      antecedentes: null,
      npcs: [
        { id: 'a', nombre: 'Shikaro Nara', papel: 'otro', rango: 'JONIN', vinculo: 10, estado: 'VIVO', ficha: { descripcion: 'Padre del PJ, líder del clan' } },
        { id: 'b', nombre: 'Kagemaru Nara', papel: 'villano', rango: 'JONIN', vinculo: 5, estado: 'VIVO', ficha: { descripcion: 'Tío del PJ' } },
      ],
    };
    // 1. El narrador abre la conversación.
    guion.push(async (pet) => {
      const h = pet.herramientas!.find((x) => x.definicion.name === 'empezar_conversacion')!;
      expect(h.definicion.strict).toBe(false);
      await expect(h.ejecutar({ personajes: ['Nadie'], escena: 'e', sentido: 's', objetivo: 'o' })).rejects.toThrow(/Sin ficha/);
      await h.ejecutar({
        personajes: ['Shikaro Nara', 'kagemaru nara'],
        escena: 'Porche de la casa Nara, de noche.',
        sentido: 'Padre e hijo; el padre sospecha de Kagemaru.',
        objetivo: 'Que Takeo le cuente lo del haori verde; termina si lo cuenta, se niega o se va.',
      });
      return { texto: '—¿Juegas? —dice tu padre.', uso: { entrada: 1, salida: 1, cacheEscrita: 0, cacheLeida: 0 } };
    });
    expect((await pedir('/chat/SESION/mensajes', token, 'POST', { contenido: 'Me siento con mi padre' })).statusCode).toBe(200);
    expect(mision.estado.conversacion).toEqual(expect.objectContaining({ personajes: ['Shikaro Nara', 'Kagemaru Nara'], replicas: 0 }));
    // 2. La réplica la da Sonnet, con un prompt pequeño y sin herramientas de juego.
    expect((await pedir('/chat/SESION/mensajes', token, 'POST', { contenido: 'Muevo la torre.' })).statusCode).toBe(200);
    const charla = peticiones.at(-1)!;
    expect(charla.modelo).toBe('claude-sonnet-5-5');
    expect(charla.esfuerzo).toBe('low');
    expect(charla.herramientas!.map((h) => h.definicion.name)).toEqual(['terminar_conversacion']);
    const sistema = charla.sistema.map((b) => b.text).join('\n');
    for (const t of ['Shikaro Nara', 'Kagemaru Nara', 'haori verde', 'Porche', '### 1.11']) expect(sistema).toContain(t);
    expect(sistema).not.toContain('<normas_basicas_del_narrador>');
    // La charla empieza en el turno que la abrió: el mensaje del jugador y la apertura del narrador.
    expect(charla.mensajes.map((m) => m.role)).toEqual(['user', 'assistant', 'user']);
    // 3. El PJ hace algo que no es hablar: se cierra y el mismo mensaje lo contesta el narrador.
    guion.push(async (pet) => {
      const h = pet.herramientas!.find((x) => x.definicion.name === 'terminar_conversacion')!;
      const entrada = { motivo: 'accion', resumen: 'Takeo esquivó las preguntas sobre Kagemaru.' };
      const resultado = await h.ejecutar(entrada);
      return { texto: '', uso: { entrada: 1, salida: 1, cacheEscrita: 0, cacheLeida: 0 }, llamadas: [{ nombre: 'terminar_conversacion', entrada, resultado, error: false }] };
    });
    const antes = (await pedir('/chat/SESION/mensajes', token)).json().length;
    const r = await pedir('/chat/SESION/mensajes', token, 'POST', { contenido: 'Me levanto y me voy a espiar la sala.' });
    expect(r.statusCode).toBe(200);
    expect(r.json().mensajes.map((m: MensajeChat) => m.autor)).toEqual(['JUGADOR', 'CLAUDE']);
    expect((await pedir('/chat/SESION/mensajes', token)).json().length).toBe(antes + 2);
    const vuelta = peticiones.at(-1)!;
    expect(vuelta.modelo).toBe('claude-opus-5-5');
    expect(vuelta.contexto).toContain('<conversacion_terminada>');
    expect(vuelta.contexto).toContain('esquivó las preguntas');
    expect(mision.estado.conversacion).toBeUndefined();
    contextoFalso = { mision: null, npcs: [], diario: [], historia: [], marcaBingo: 0, antecedentes: null };
  });

  it('GET /historia: diario y NPC conocidos, sin secretos', async () => {
    partidas.get('jugador-1')!.ficha = fichaBase;
    contextoFalso = {
      mision: null,
      marcaBingo: 0,
      historia: [],
      diario: [
        {
          tipo: 'ACADEMIA',
          rangoFinal: 'E',
          resultado: 'EXITO',
          resumen: 'Se graduó como Genin.',
          notasSecretas: 'La carta esconde la verdad sobre su madre.',
          recompensa: { exp: 50, ryos: 450, fechaMundo: 'día 3 de primavera, año 100', nuevoRango: 'Genin' },
          terminadaEn: '2026-12-04T00:00:00.000Z',
        },
      ],
      npcs: [
        { id: 'a', nombre: 'Ren', papel: 'companero_equipo', rango: 'GENIN', vinculo: 15, estado: 'VIVO', ficha: { descripcion: 'Rival', notas: 'Le tiene envidia', conocido: true } },
        { id: 'b', nombre: 'Sombra', papel: 'villano', rango: 'JONIN', vinculo: -10, estado: 'VIVO', ficha: { descripcion: 'Villano', notas: 'Plan', conocido: false } },
      ],
    };
    const r = await pedir('/historia', token);
    expect(r.statusCode).toBe(200);
    const h = r.json();
    expect(h.diario).toEqual([expect.objectContaining({ resumen: 'Se graduó como Genin.', exp: 50, nuevoRango: 'Genin', rango: 'E' })]);
    expect(h.npcs).toEqual([{ nombre: 'Ren', papel: 'companero_equipo', estado: 'VIVO', trato: 'Aprecio' }]);
    const texto = JSON.stringify(h);
    for (const secreto of ['carta esconde', 'envidia', 'Sombra', 'Plan']) expect(texto).not.toContain(secreto);
    contextoFalso = { mision: null, npcs: [], diario: [], historia: [], marcaBingo: 0, antecedentes: null };
  });

  it('GET /ficha con personaje', async () => {
    partidas.get('jugador-1')!.ficha = fichaBase;
    const r = await pedir('/ficha', token);
    expect(r.statusCode).toBe(200);
    expect(r.json().texto).toContain('RYOS: 1500');
  });

  it('Ficha: reparto al subir de nivel con formulario (normas 8.1)', async () => {
    partidas.get('jugador-1')!.ficha = { ...fichaBase, exp: 50, pendientes: { atributo: 15, cuerpo: 1, ramaGratis: 0 } } as typeof fichaBase;
    const o = (await pedir('/ficha/reparto', token)).json();
    expect(o.pendientes).toEqual({ atributos: 15, cuerpo: 1, nivelesRama: 0 });
    const mal = await pedir('/ficha/reparto', token, 'POST', { atributos: { FUE: 16 } });
    expect(mal.statusCode).toBe(422);
    expect(mal.json().motivo).toMatch(/solo tienes 15/);
    // Se sube de nivel entre sesiones: sin repartir no se empieza otra (decisión del usuario, 2-12-2026).
    const bloqueada = await pedir('/chat/SESION/iniciar', token, 'POST');
    expect(bloqueada.statusCode).toBe(409);
    expect((await pedir('/partida/estado', token)).json().puntosSinRepartir).toBe(true);
    const bien = await pedir('/ficha/reparto', token, 'POST', { atributos: { FUE: 15 }, cuerpo: { salud: 1 } });
    expect(bien.statusCode).toBe(200);
    expect(bien.json().ficha.pendientes).toEqual({ atributos: 0, cuerpo: 0, nivelesRama: 0 });
  });

  it('Tienda automática sin IA: estanterías y compra directa (decisión del usuario, 6-12-2026)', async () => {
    partidas.get('jugador-1')!.ficha = { ...fichaBase, rango: 'GENIN', pendientes: {} } as typeof fichaBase;
    const t = (await pedir('/tienda', token)).json();
    expect(t.abierta).toBe(true);
    expect(t.objetos.some((o: { nombre: string }) => o.nombre === 'Kunai')).toBe(true);
    const antes = peticiones.length;
    const r = await pedir('/tienda/comprar', token, 'POST', { objeto: 'Kunai', cantidad: 2 });
    expect(r.statusCode).toBe(200);
    expect(r.json().compra).toMatchObject({ objeto: 'Kunai', cantidad: 2 });
    expect(r.json().compra.mensaje).toContain('2 de Kunai');
    // Sin llamar a Claude.
    expect(peticiones.length).toBe(antes);
    // El chat de la Tienda ya no existe.
    expect((await pedir('/chat/TIENDA/mensajes', token, 'POST', { contenido: 'Hola' })).statusCode).toBe(503);
    expect((await pedir('/tienda/comprar', token, 'POST', { objeto: 'Rasengan' })).statusCode).toBe(404);
    // Con una misión a medias, cerrada (normas 15.6).
    partidas.get('jugador-1')!.misionActiva = { enPausaExamen: false };
    expect((await pedir('/tienda/comprar', token, 'POST', { objeto: 'Kunai' })).statusCode).toBe(409);
    partidas.get('jugador-1')!.misionActiva = null;
  });

  it('Ficha: chat «Preguntar» con Haiku, solo para explicar (decisión de Ivan, 4-12-2026)', async () => {
    partidas.get('jugador-1')!.ficha = { ...fichaBase, pendientes: { atributo: 15, cuerpo: 1, ramaGratis: 0 } } as typeof fichaBase;
    const r = await pedir('/chat/FICHA/mensajes', token, 'POST', { contenido: '¿Qué técnicas puedo aprender?' });
    expect(r.statusCode).toBe(200);
    const p = peticiones.at(-1)!;
    expect(p.modelo).toBe('claude-haiku-5-5');
    expect(p.herramientas!.map((h) => h.definicion.name)).toEqual(['leer_norma', 'leer_documento', 'leer_tecnica']);
    expect(p.sistema[0]!.cache_control).toBeTruthy();
    expect(p.sistema[1]!.text).toContain('FICHA DE PERSONAJE');
    expect(p.sistema[1]!.text).toContain('15 de atributos');
    partidas.get('jugador-1')!.ficha = null;
    expect((await pedir('/chat/FICHA/mensajes', token, 'POST', { contenido: 'Hola' })).statusCode).toBe(409);
  });

  it('GET /normas devuelve normas-jugador.md', async () => {
    const r = await pedir('/normas', token);
    expect(r.statusCode).toBe(200);
    expect(r.json().texto.length).toBeGreaterThan(1000);
  });

  it('ruta inexistente: 404 con motivo', async () => {
    const r = await pedir('/nada', token);
    expect(r.statusCode).toBe(404);
    expect(r.json()).toHaveProperty('motivo');
  });
});

describe('historialParaClaude', () => {
  const m = (autor: MensajeChat['autor'], contenido: string): MensajeChat => ({ id: contenido, autor, contenido, creadoEn: '' });

  it('alterna turnos, salta SISTEMA y empieza por el jugador', () => {
    const h = historialParaClaude(
      [m('CLAUDE', 'bienvenida'), m('JUGADOR', 'a'), m('SISTEMA', 'aviso'), m('JUGADOR', 'b'), m('CLAUDE', 'c')],
      'd',
    );
    expect(h).toEqual([
      { role: 'user', content: '(El jugador abre este chat.)' },
      { role: 'assistant', content: 'bienvenida' },
      { role: 'user', content: 'a\n\nb' },
      { role: 'assistant', content: 'c' },
      { role: 'user', content: 'd' },
    ]);
  });
});

describe('ventanaDeHistorial', () => {
  const lista = (n: number) => Array.from({ length: n }, (_, i) => i);

  it('recorta por bloques de 10 y deja entre 15 y 24 mensajes', () => {
    expect(ventanaDeHistorial(lista(10))).toEqual(lista(10));
    expect(ventanaDeHistorial(lista(24))).toEqual(lista(24));
    expect(ventanaDeHistorial(lista(25))[0]).toBe(10);
    expect(ventanaDeHistorial(lista(25))).toHaveLength(15);
    expect(ventanaDeHistorial(lista(34))[0]).toBe(10);
    expect(ventanaDeHistorial(lista(35))[0]).toBe(20);
  });

  it('el principio no cambia de un turno al siguiente dentro del mismo bloque', () => {
    const primeros = [25, 26, 27, 28, 29, 30, 31, 32, 33, 34].map((n) => ventanaDeHistorial(lista(n))[0]);
    expect(new Set(primeros).size).toBe(1);
  });
});

describe('gasto', () => {
  it('cuenta la lectura de caché de Opus a 0,20 $ por millón', async () => {
    const { gastoMicro } = await import('./gasto.js');
    expect(gastoMicro('claude-opus-5-5', { entrada: 0, salida: 0, cacheEscrita: 0, cacheLeida: 1_000_000 })).toBe(200_000);
    expect(gastoMicro('claude-opus-5-5', { entrada: 0, salida: 0, cacheEscrita: 1_000_000, cacheLeida: 0 })).toBe(5_000_000);
  });
});

describe('cifrado de claves', () => {
  it('cifra y descifra; con otra clave maestra falla', async () => {
    const { cifrar, descifrar } = await import('./cifrado.js');
    const maestra = Buffer.alloc(32, 1).toString('base64');
    const c = cifrar('sk-ant-secreta', maestra);
    expect(c).not.toContain('secreta');
    expect(descifrar(c, maestra)).toBe('sk-ant-secreta');
    expect(() => descifrar(c, Buffer.alloc(32, 2).toString('base64'))).toThrow();
  });
});
