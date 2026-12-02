/**
 * MODO DEMO (solo en la versión web): imita el backend en memoria para probar
 * las pantallas sin servidor ni clave de Anthropic. Claude no responde de
 * verdad: las respuestas son de ejemplo. Al recargar se empieza de cero.
 *
 * Los datos (normas, técnicas, objetos y opciones de creación) salen de docs/
 * con el script apps/backend/scripts/datos-demo.ts, así que son los de verdad.
 * La app de Android nunca carga este archivo (solo lo importan los .web.ts).
 */
import datos from '@/api/demo/datos-demo.json';
import { ajustePrecio, comprarVarios, formatoRyos, leerCatalogo, maximoCompra, precioFinal } from '@/api/tienda-logica';
import type {
  Aldea,
  ArbolPJ,
  Borrador,
  ComprobacionBorrador,
  DatosFormulario,
  EstadoPartida,
  EstadoTienda,
  FichaPJ,
  InfoClave,
  MensajeChat,
  ModoChat,
  OpcionesCreacion,
  RasgoPJ,
} from '@/api/tipos';

type Resultado = { datos: unknown } | { codigo: number; motivo: string };

const OPCIONES = datos.opcionesCreacion as unknown as OpcionesCreacion;
const CATALOGO = leerCatalogo(datos.objetos);
const ALDEA_ID: Record<string, Aldea> = { konoha: 'KONOHA', kiri: 'KIRI', suna: 'SUNA', iwa: 'IWA', kumo: 'KUMO' };
const NOMBRE_ALDEA: Record<Aldea, string> = { KONOHA: 'Konoha', KIRI: 'Kiri', SUNA: 'Suna', IWA: 'Iwa', KUMO: 'Kumo' };
/** Jutsu base de los árboles de academia (tecnicas-academia.md). */
const BASE_ACADEMIA: Record<string, string> = {
  Taijutsu: 'Entablar Taijutsu',
  Defensivo: 'Postura Defensiva',
  Bukijutsu: 'Bukijutsu',
  Resistencia: 'Instinto De Supervivencia',
};

let id = 0;
const msg = (autor: MensajeChat['autor'], contenido: string): MensajeChat => ({
  id: `m${++id}`,
  autor,
  contenido,
  creadoEn: new Date().toISOString(),
});

// Normas 6.3 (las mismas fórmulas que packages/motor/src/atributos.ts).
const vidaDe = (c: FichaPJ['cuerpo'], a: FichaPJ['atributos']) =>
  10 * c.salud + 5 * c.velocidad + 5 * c.sigilo + 2 * a.FUE + a.DES + a.CCK + 2 * a.INT;
const chakraDe = (c: FichaPJ['cuerpo'], a: FichaPJ['atributos']) =>
  10 * c.tenketsu + 5 * c.velocidad + 5 * c.sigilo + a.FUE + 2 * a.DES + 2 * a.CCK + a.INT;

function estadoInicial() {
  return {
    clave: null as string | null,
    ficha: null as FichaPJ | null,
    borrador: null as Borrador | null,
    misionActiva: false,
    pasoSesion: 0,
    gasto: 0,
    chats: {
      CREACION: [],
      SESION: [],
      APRENDIZAJE: [],
      TIENDA: [
        msg(
          'CLAUDE',
          'Una campanilla suena al abrir la puerta. Detrás del mostrador, un hombre mayor con delantal de cuero levanta la vista de la piedra de afilar. «Pasa, pasa. Mira lo que quieras de las estanterías y dime qué te llevas.»',
        ),
      ],
      FICHA: [],
      NORMAS: [],
    } as Record<ModoChat, MensajeChat[]>,
  };
}
let s = estadoInicial();

/** Al cerrar sesión se empieza de cero. */
export function reiniciarDemo() {
  s = estadoInicial();
}

function estado(): EstadoPartida {
  const f = s.ficha;
  return {
    tieneClave: !!s.clave,
    tieneFicha: !!f,
    misionActiva: s.misionActiva,
    enPausaExamen: false,
    puedeAprender: false,
    misionesParaAprender: 3,
    tiendaAbierta: !s.misionActiva,
    barras: f ? { vida: f.vida, vidaMax: f.vidaMax, chakra: f.chakra, chakraMax: f.chakraMax, bingo: f.bingo } : null,
    avatarUrl: f?.avatarUrl ?? null,
    nombrePJ: f?.nombre ?? null,
    aldea: f?.aldea ?? null,
    renegado: false,
    temaLibre: true,
  };
}

const info = (): InfoClave => ({ tieneClave: !!s.clave, claveFinal: s.clave ? s.clave.slice(-4) : null, gastoDolares: s.gasto });

/* ---------------------------------------------------------------- Creación */

function rasgos(b: Borrador) {
  const fijados = new Map<string, string>();
  for (const bloque of OPCIONES.origenes) {
    const elegido = bloque.opciones.find((o) => o.nombre === b.origenes?.[bloque.bloque]);
    for (const f of elegido?.fija ?? []) fijados.set(f.nombre, elegido!.nombre);
  }
  const lista: RasgoPJ[] = b.virtudesDefectos.map((r) => ({
    nombre: r.nombre,
    valor: r.valor,
    ...(fijados.has(r.nombre) ? { porOrigen: fijados.get(r.nombre) } : {}),
  }));
  return { virtudes: lista.filter((r) => r.valor > 0), defectos: lista.filter((r) => r.valor < 0) };
}

/** Comprobación sencilla (la de verdad la hace el motor en el servidor). */
function comprobar(b: Partial<Borrador>): ComprobacionBorrador {
  const problemas: string[] = [];
  const atr = b.atributos;
  if (atr && atr.FUE + atr.DES + atr.CCK + atr.INT !== OPCIONES.puntos.atributo)
    problemas.push(`Tienes que repartir exactamente ${OPCIONES.puntos.atributo} puntos de atributo.`);
  const suma = (b.virtudesDefectos ?? []).reduce((t, r) => t + r.valor, 0);
  if (b.virtudesDefectos && suma !== 0) problemas.push(`Las virtudes y los defectos tienen que sumar 0 (ahora suman ${suma}).`);
  if (problemas.length || !b.aldea || !b.clan || !atr || !b.cuerpo) return { problemas };
  const nombres = (b.virtudesDefectos ?? []).map((r) => r.nombre);
  const ryos = 1500 + (nombres.includes('Adinerado') ? 2000 : 0) - (nombres.includes('Comprador Impulsivo') ? 2000 : 0);
  return {
    problemas,
    resumen: { clan: b.clan, ryos, bingo: 0, vida: vidaDe(b.cuerpo, atr), chakra: chakraDe(b.cuerpo, atr) },
  };
}

function crearFicha(b: Borrador, d: DatosFormulario): FichaPJ {
  const aldeaOp = OPCIONES.aldeas.find((a) => a.id === b.aldea);
  const aldea = ALDEA_ID[b.aldea] ?? 'KONOHA';
  const clanOp = aldeaOp?.clanes.find((c) => c.nombre === b.clan);
  const academia: ArbolPJ[] = OPCIONES.arbolesAcademia.map((a) => {
    const rama = a.ramas.find((r) => r.rama === b.ramasIniciales[a.arbol]) ?? a.ramas[0];
    const indices = b.mejorasIniciales?.[a.arbol] ?? [];
    return {
      nombre: a.arbol,
      tipo: 'ACADEMIA',
      base: BASE_ACADEMIA[a.arbol] ?? a.arbol,
      ramas: rama
        ? [{ nombre: rama.nombre, nivel: 1, mejoras: indices.map((i) => rama.mejoras?.find((m) => m.indice === i)?.nombre ?? '').filter(Boolean) }]
        : [],
      especialidades: [],
    };
  });
  const ramaClan = clanOp?.ramas.find((r) => r.rama === b.ramasIniciales.Clan) ?? clanOp?.ramas[0];
  const clan: ArbolPJ = {
    nombre: b.clan,
    tipo: 'CLAN',
    base: clanOp?.jutsuBase.nombre ?? '',
    ramas: ramaClan ? [{ nombre: ramaClan.nombre, nivel: 0, mejoras: [] }] : [],
    especialidades: [],
  };
  const resumen = comprobar(b).resumen!;
  const imagen = d.imagen ? `data:${d.imagen.tipo};base64,${d.imagen.base64}` : null;
  return {
    nombre: d.nombre,
    apodo: d.apodo || null,
    avatarUrl: imagen,
    edad: d.edad,
    estacionCumpleanos: d.estacionCumple as FichaPJ['estacionCumpleanos'],
    sexo: d.sexoGenero,
    estatura: d.estatura,
    peso: d.peso,
    aldea,
    clan: b.clan,
    renegado: false,
    rango: 'Academia',
    nivel: 1,
    exp: 0,
    expSiguiente: 50,
    fechaMundo: '12 de Primavera del año 100',
    atributos: b.atributos,
    cuerpo: b.cuerpo,
    cuerpoRango: { salud: 0, velocidad: 0, tenketsu: 0, sigilo: 0 },
    vida: resumen.vida,
    vidaMax: resumen.vida,
    chakra: resumen.chakra,
    chakraMax: resumen.chakra,
    bingo: 0,
    ryos: resumen.ryos,
    pendientes: { atributos: 0, cuerpo: 0, nivelesRama: 0 },
    origenes: OPCIONES.origenes.map((bl) => {
      const o = bl.opciones.find((x) => x.nombre === b.origenes?.[bl.bloque]);
      return { bloque: bl.bloque, nombre: o?.nombre ?? 'Normal', significado: o?.significado ?? '' };
    }),
    ...rasgos(b),
    arboles: [...academia, clan],
    elementos: b.eleccionElemental ?? [],
    tecnicasAldea: [],
    tecnicasGenerales: [],
    invocacion: null,
    inventario: { arrojadizas: [], empunadas: [], herramientas: [] },
    capacidad: 5,
    perfil: {
      psicologia: d.personalidad,
      apariencia: d.apariencia,
      historia: '[Demo] En la app de verdad, Claude escribe aquí la historia del personaje a partir de sus orígenes.',
    },
    extras: [],
  };
}

function textoFicha(f: FichaPJ) {
  return `FICHA DE PERSONAJE  (demo)\nNombre: ${f.nombre}    Clan: ${f.clan}    Rango: ${f.rango}    Nivel: ${f.nivel}`;
}

/* ------------------------------------------------------------------ Sesión */

const APERTURA =
  'La niebla de la mañana aún cubre los tejados cuando el instructor de la academia te llama a su despacho. «Hoy es tu examen final», dice sin levantar la vista. «Una misión real. Si vuelves con el pergamino, saldrás de aquí como genin.»\n\nSobre la mesa hay un mapa del bosque al norte de la aldea. ¿Qué haces?';
const PASOS_SESION = [
  'Extiendes el mapa y marcas el claro donde, según el instructor, se esconde el pergamino. Al salir por la puerta norte, el guardia te mira de arriba abajo y sonríe. «Suerte, chaval.»\n\n[Demo: Claude tiraría aquí un dado de Sigilo.]',
  'Entre los árboles oyes un crujido. Una sombra salta de rama en rama y un kunai se clava a un palmo de tu pie. Pierdes el equilibrio al esquivarlo y te raspas el brazo (−15 PV).',
  'Haces los sellos y el viento corta las hojas a tu alrededor. La sombra cae al suelo: es tu rival de la academia, que también busca el pergamino (−20 Chakra).',
  'Coges el pergamino y vuelves a la aldea. El instructor lo desenrolla, asiente y te tiende una bandana. «Enhorabuena, genin.»\n\n(Misión terminada: +250 Ryos. Ya eres Genin.)\n\n[Demo: aquí acaba la historia de ejemplo. En la app de verdad Claude sigue narrando con tu clave.]',
];

function pasoSesion(): string {
  const f = s.ficha!;
  const r = PASOS_SESION[Math.min(s.pasoSesion, PASOS_SESION.length - 1)];
  if (s.pasoSesion === 1) f.vida = Math.max(0, f.vida - 15);
  if (s.pasoSesion === 2) f.chakra = Math.max(0, f.chakra - 20);
  if (s.pasoSesion === 3) {
    f.ryos += 250;
    f.rango = 'Genin';
    s.misionActiva = false;
  }
  s.pasoSesion++;
  return r;
}

/* ------------------------------------------------------------------ Tienda */

function tienda(): EstadoTienda {
  const f = s.ficha;
  const ajuste = f ? ajustePrecio(f) : { porcentaje: 0, motivo: null };
  return {
    abierta: !s.misionActiva,
    motivoCerrada: s.misionActiva ? 'La tienda está cerrada mientras tengas una misión a medias.' : null,
    lugar: f ? NOMBRE_ALDEA[f.aldea] : 'De camino',
    ryos: f?.ryos ?? 0,
    ajuste,
    inventario: f?.inventario ?? { arrojadizas: [], empunadas: [], herramientas: [] },
    capacidad: f?.capacidad ?? 5,
    bienOrganizado: !!f?.virtudes.some((v) => v.nombre === 'Bien Organizado'),
    objetos: CATALOGO.map((o) => ({ ...o, precio: precioFinal(o.precio, ajuste.porcentaje), maximo: f ? maximoCompra(f, o) : 1 })),
  };
}

const FRASES_VENTA = [
  'Buena elección. Cuídalo, que no hago devoluciones.',
  'Aquí tienes. Que te traiga suerte en la próxima misión.',
  'Hecho. Vuelve cuando quieras, shinobi.',
];

/** En la app de verdad esto lo hace Claude con una herramienta que usa tienda-logica. */
function venta(texto: string): string {
  const t = texto.toLowerCase();
  const objeto = [...CATALOGO].sort((a, b) => b.nombre.length - a.nombre.length).find((o) => t.includes(o.nombre.toLowerCase()));
  const f = s.ficha;
  if (!objeto || !f) {
    if (/compr|quiero|dame|vend/.test(t)) return 'El vendedor se rasca la barba. «Eso no lo tengo. Mira las estanterías, todo lo que vendo está ahí.»';
    return 'El vendedor apoya los codos en el mostrador. «Aquí se viene a comprar, shinobi. Dime qué te llevas.»\n\n[Demo: en la app de verdad el vendedor es Claude y contesta a lo que le digas.]';
  }
  const num = t.match(/(\d+)/);
  const cantidad = num ? Math.min(10, Number(num[1])) : 1;
  try {
    const r = comprarVarios(f, objeto, cantidad);
    s.ficha = r.ficha;
    const frase = FRASES_VENTA[Math.floor(Math.random() * FRASES_VENTA.length)];
    const que = cantidad > 1 ? `${cantidad} de ${objeto.nombre.toLowerCase()}` : objeto.nombre.toLowerCase();
    return `El vendedor saca ${que} de la estantería y lo deja sobre el mostrador. «Son ${formatoRyos(r.precio)} Ryos. ${frase}»\n\n(−${formatoRyos(r.precio)} Ryos · ${cantidad > 1 ? `${cantidad} × ` : ''}${objeto.nombre} al inventario)`;
  } catch (e) {
    return `El vendedor niega con la cabeza. «No puede ser.» (${(e as Error).message})`;
  }
}

function responder(modo: ModoChat, texto: string): MensajeChat[] {
  s.gasto += 0.004;
  if (modo === 'TIENDA') return [msg('CLAUDE', venta(texto))];
  if (modo === 'SESION' && s.ficha) return [msg('CLAUDE', pasoSesion())];
  return [
    msg('CLAUDE', '[Demo] En la versión de prueba Claude no responde en este chat. En la app de verdad contestará con tu propia clave de Anthropic.'),
  ];
}

/* ------------------------------------------------------------------- Rutas */

export function respuestaDemo(metodo: string, ruta: string, cuerpo?: any): Resultado {
  if (ruta === '/partida/estado') return { datos: estado() };
  if (ruta === '/partida' && metodo === 'DELETE') {
    const clave = s.clave;
    s = estadoInicial();
    s.clave = clave;
    return { datos: estado() };
  }
  if (ruta === '/jugador/clave') {
    if (metodo === 'PUT') {
      const c = String(cuerpo?.clave ?? '').trim();
      if (c.length < 8) return { codigo: 400, motivo: 'Esa clave es demasiado corta. En la demo vale cualquier texto de 8 letras o más.' };
      s.clave = c;
    } else if (metodo === 'DELETE') s.clave = null;
    return { datos: info() };
  }
  if (ruta === '/creacion/opciones') return { datos: OPCIONES };
  if (ruta === '/creacion/comprobar') return { datos: comprobar(cuerpo ?? {}) };
  if (ruta === '/creacion/borrador') {
    s.borrador = cuerpo;
    return { datos: comprobar(cuerpo ?? {}) };
  }
  if (ruta === '/creacion/terminar') {
    const b = cuerpo?.borrador as Borrador | undefined;
    const d = cuerpo?.datos as DatosFormulario | undefined;
    if (!b || !d) return { codigo: 400, motivo: 'Faltan datos.' };
    const c = comprobar(b);
    if (c.problemas.length) return { codigo: 400, motivo: c.problemas.join(' ') };
    s.ficha = crearFicha(b, d);
    return { datos: estado() };
  }
  if (ruta === '/ficha') {
    if (!s.ficha) return { datos: { ficha: null, texto: 'Aún no tienes ficha.' } };
    return { datos: { ficha: s.ficha, texto: textoFicha(s.ficha) } };
  }
  if (ruta === '/normas') return { datos: { texto: datos.normas } };
  if (ruta === '/tecnicas') return { datos: { categorias: datos.tecnicas.categorias } };
  const doc = ruta.match(/^\/tecnicas\/([^?]+)(?:\?parte=(.+))?$/);
  if (doc) {
    const clave = `${decodeURIComponent(doc[1])}|${doc[2] ? decodeURIComponent(doc[2]) : ''}`;
    const d = (datos.tecnicas.documentos as Record<string, unknown>)[clave];
    return d ? { datos: d } : { codigo: 404, motivo: 'Esa lista de técnicas no existe' };
  }
  if (ruta === '/tienda') return { datos: tienda() };
  if (ruta === '/chat/SESION/iniciar') {
    if (!s.ficha) return { codigo: 409, motivo: 'Aún no tienes ficha.' };
    if (s.misionActiva || s.pasoSesion > 0) return { datos: { mensajes: [], estado: estado() } };
    s.misionActiva = true;
    const m = msg('CLAUDE', APERTURA);
    s.chats.SESION.push(m);
    return { datos: { mensajes: [m], estado: estado() } };
  }
  const m = ruta.match(/^\/chat\/([A-Z]+)\/mensajes$/);
  if (m) {
    const modo = m[1] as ModoChat;
    if (metodo === 'GET') return { datos: [...s.chats[modo]] };
    const jugador = msg('JUGADOR', String(cuerpo?.contenido ?? ''));
    const nuevos = [jugador, ...responder(modo, jugador.contenido)];
    s.chats[modo].push(...nuevos);
    return { datos: { mensajes: nuevos, estado: estado() } };
  }
  return { codigo: 404, motivo: `Ruta no simulada: ${ruta}` };
}
