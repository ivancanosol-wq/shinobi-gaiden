/**
 * MODO DEMO (solo en la versión web): imita el backend en memoria para probar
 * las pantallas sin servidor ni clave de Anthropic. Claude no responde de
 * verdad: las respuestas son de ejemplo. Al recargar se empieza de cero.
 *
 * Los datos (normas, técnicas, objetos y opciones de creación) salen de docs/
 * con el script apps/backend/scripts/datos-demo.ts, así que son los de verdad.
 * La app de Android nunca carga este archivo (solo lo importan los .web.ts).
 */
import { asentar, avanzarFecha, conLoAtado, DIAS_APRENDIZAJE, encimaDe, ID_KOGU, finalDeRuta, nombreConClan, rutaEntre, type FechaMundo, type Punto } from '@shinobi/motor';

import datos from '@/api/demo/datos-demo.json';
import {
  aplicarAprendizaje,
  calcularEfecto,
  maximoDeNinken,
  nivelesDeArbol,
  numerosDeNinken,
  resumenPasiva,
  unidadesDeFicha,
  comprobarPedido,
  especialidadesAlSubirRama,
  especialidadesIniciales,
  especialidadesLibres,
  mejorasAlSubirRama,
  motivoNoSubirRama,
  NIVEL_MAX_RAMA,
  NIVEL_RAMA_ACADEMIA,
  NIVEL_RAMA_NUEVA,
  quedaPorRepartir,
  opcionesAprendizaje,
  afinidadDeClan,
  elementosPrincipales,
  elementosSinTirada,
  puedeTirarElemento,
  recompensaAprendizaje,
  textoObjetivo,
  tirarElemento,
  type ArbolDoc,
  type ObjetivoAprendizaje as ObjetivoMotor,
  type SituacionAprendizaje,
  ATRIBUTO_BASE,
} from '@shinobi/motor';
import { ajustePrecio, buscarObjeto, comprarVarios, fraseVenta, leerCatalogo, maximoCompra, precioFinal } from '@/api/tienda-logica';
import type {
  PanelCombate,
  LecturaTurno,
  OpcionesDeTurno,
  PlanTurno,
  Aldea,
  ArbolPJ,
  Borrador,
  ComprobacionBorrador,
  DatosFormulario,
  EstadoPartida,
  EstadoTienda,
  FichaPJ,
  HistoriaPJ,
  InfoClave,
  MensajeChat,
  ModoChat,
  OpcionesCreacion,
  OpcionesReparto,
  OpcionesAprendizaje,
  PedidoReparto,
  RasgoPJ,
} from '@/api/tipos';

type Resultado = { datos: unknown } | { codigo: number; motivo: string };

const OPCIONES = datos.opcionesCreacion as unknown as OpcionesCreacion;
type DetalleRama = { nombre: string; mejoras: { indice: number; nombre: string; nivel: string; coste: string; efecto: string }[]; especialidades: { nombre: string; descripcion: string; rama: number }[]; camino?: string };
const RAMAS = datos.ramas as unknown as Record<string, DetalleRama>;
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
    /** Mapa de combate de la demo: dónde está el PJ y los segundos que ya se ha movido. */
    posDemo: { x: 0, y: 0 } as Punto,
    /** Dónde ha soltado el hilo del kunai clavado; null, lo lleva encima. */
    hiloDemo: null as Punto | null,
    /** Armas con herramientas ya atadas; null: aún no lo ha dicho. */
    preparadas: null as string[] | null,
    segundosDemo: 0,
    planDemo: null as PlanTurno | null,
    /** Normas 11: misiones normales desde la última de aprendizaje (la demo deja probarla tras la academia). */
    contador: 0,
    aprendizaje: null as { objetivo: ObjetivoMotor; titulo: string; rango: string; paso: number; abierta?: boolean } | null,
    elementoPendiente: null as string | null,
    eleccionElemental: [] as string[],
    /** Fecha del mundo (normas 4.3); cada aprendizaje consume 30 días (normas 11). */
    fecha: { dia: 12, estacion: 'PRIMAVERA', anio: 100 } as FechaMundo,
    comprasArbol: {} as Record<string, number>,
    /** Árboles con número de rama y mejoras por posición, para el reparto (la ficha de la app solo lleva nombres). */
    arboles: [] as ArbolDemo[],
    gasto: 0,
    compras: 0,
    chats: {
      CREACION: [],
      SESION: [],
      APRENDIZAJE: [],
      TIENDA: [],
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
    tieneClave: true,
    tieneFicha: !!f,
    misionActiva: s.misionActiva,
    enPausaExamen: false,
    puedeAprender: !!f && !s.misionActiva && !s.aprendizaje && s.contador >= 3,
    misionesParaAprender: Math.max(0, 3 - s.contador),
    aprendizajeEnCurso: !!s.aprendizaje,
    tiendaAbierta: !s.misionActiva,
    barras: f ? { vida: f.vida, vidaMax: f.vidaMax, chakra: f.chakra, chakraMax: f.chakraMax, bingo: f.bingo } : null,
    avatarUrl: f?.avatarUrl ?? null,
    nombrePJ: f?.nombre ?? null,
    aldea: f?.aldea ?? null,
    rango: f ? 'ACADEMIA' : null,
    renegado: false,
    temaLibre: true,
    // Demo: entre el kunai y el jutsu de viento hay un combate con el rival: se ve el panel.
    combate: f && s.misionActiva && s.pasoSesion === 2 ? combateDemo(f) : null,
    puntosSinRepartir: !!f &&
      quedaPorRepartir(
        { atributo: f.pendientes.atributos, cuerpo: f.pendientes.cuerpo, ramaGratis: f.pendientes.nivelesRama },
        s.arboles.flatMap((a) => a.ramas.map((r) => ({ nivel: r.nivel }))),
      ),
  };
}

/** Kōgu No Ketsugō: al empezar el combate se pregunta qué herramientas llevaba preparadas. */
const tieneKogu = (f: FichaPJ | null) => /k[oō]gu no ketsug/i.test(JSON.stringify(f ?? ''));

const hiloDemo = () => {
  const suelto = s.hiloDemo;
  if (!suelto) return { hilo: { ...s.posDemo }, decide: 'soltar' as const };
  const cerca = Math.hypot(suelto.x - s.posDemo.x, suelto.y - s.posDemo.y) <= 2;
  return { hilo: suelto, suelto: true as const, ...(cerca ? { decide: 'coger' as const } : {}) };
};

/** Panel de combate de ejemplo (en la app de verdad lo calcula el motor). */
function combateDemo(f: NonNullable<typeof s.ficha>): PanelCombate {
  const preparar = tieneKogu(f);
  return {
    turno: preparar ? 1 : 2,
    ...(preparar && !s.preparadas ? { preparar: true as const } : {}),
    ...(s.preparadas?.length ? { preparadas: s.preparadas } : {}),
    mapa: {
      sol: 'este',
      elementos: [
        { nombre: 'Roble', tipo: 'obstaculo', x: -4, y: 6, radio: 1, altura: 6 },
        { nombre: 'Roca', tipo: 'obstaculo', x: 5, y: 3, ancho: 3, largo: 2, altura: 2 },
        { nombre: 'Arroyo', tipo: 'agua', x: 0, y: 12, ancho: 30, largo: 3 },
      ],
      sombras: [
        { desde: { x: -4, y: 6 }, hasta: { x: -10, y: 6 }, ancho: 2 },
        { desde: { x: 0, y: 0 }, hasta: { x: -1.7, y: 0 }, ancho: 0.3 },
      ],
      posiciones: [
        { nombre: f.nombre, bando: 'pj', ...s.posDemo },
        { nombre: 'Rival de la academia', bando: 'rival', x: 2, y: 9 },
      ],
      trampas: [{ nombre: 'Tetsubishi', x: 1, y: 4, radio: 2, tuya: true }, { nombre: 'Trampa de Sello explosivo', x: -4, y: 6, radio: 1, tuya: true, hilo: { desde: { x: -8, y: 6 }, hasta: { x: 0, y: 6 } } }],
      clavadas: [{ id: 1, nombre: 'Kunai con Hilo metálico', x: 5, y: -3, ...hiloDemo() }],
      tu: { ...s.posDemo, salto: 2.25, porSegundo: 4.5, segundos: 3 - s.segundosDemo },
    },
    contraTi: ['Rival de la academia: Ataque Arrojadizo'],
    ataques: [{ id: 1, de: 'Rival de la academia', tecnica: 'Ataque Arrojadizo', nivel: 2, sinEsquiva: null, segundo: 1 }],
    empieza: 'Rival de la academia',
    orden: ['Rival de la academia', f.nombre],
    defensa: { bloqueo: null },
    ...(s.planDemo ? { plan: s.planDemo } : {}),
    avisos: ['Rival de la academia recibe 1 de Sangrado.'],
    luchadores: [
      {
        nombre: f.nombre,
        bando: 'pj',
        vida: { actual: f.vida, max: f.vidaMax },
        chakra: { actual: f.chakra, max: f.chakraMax },
        aspecto: f.vida < f.vidaMax ? 'con rasguños' : 'ileso',
        acciones: { usadas: 0, max: 3 },
        movimiento: { usadas: s.segundosDemo, max: 3 },
        defensas: ['Esquiva nivel 1 (2 de potencial)'],
        mantenidas: [],
        cooldowns: [{ nombre: 'Esquiva', turnos: 1 }],
        efectos: [],
      },
      { nombre: 'Rival de la academia', bando: 'rival', aspecto: 'herido', vida: { actual: 55, max: 100 }, chakra: { actual: 80, max: 100 }, defensas: [], mantenidas: [], cooldowns: [], efectos: ['Sangrado básico'] },
    ],
  };
}

const info = (): InfoClave => ({
  tieneClave: true,
  claveFinal: s.clave ? s.clave.slice(-4) : null,
  gastoEuros: s.gasto,
  saldoEuros: null,
  hayClaveServidor: false,
  codigo: 'DEMO0000',
  administrador: false,
  bloqueado: false,
});

type ArbolDemo = { nombre: string; ramas: { rama: number; nivel: number; mejoras: number[] }[]; especialidades: string[] };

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
  // Lo que no se reparte al crear queda pendiente para la Ficha (Ivan, 4-12-2026).
  // Normas 6.1: cada atributo empieza en 1; solo cuenta lo que pasa de ahí.
  if (atr && atr.FUE + atr.DES + atr.CCK + atr.INT - 4 * ATRIBUTO_BASE > OPCIONES.puntos.atributo)
    problemas.push(`Solo hay ${OPCIONES.puntos.atributo} puntos de atributo.`);
  const suma = (b.virtudesDefectos ?? []).reduce((t, r) => t + r.valor, 0);
  if (b.virtudesDefectos && suma !== 0) problemas.push(`Las virtudes y los defectos tienen que sumar 0 (ahora suman ${suma}).`);
  // Normas 10 y 7 (Ivan, 8-12-2026): 1 especialidad de academia gratis; 2 con Ninja Prodigio.
  const cuantas = especialidadesIniciales((b.virtudesDefectos ?? []).some((r) => r.nombre === 'Ninja Prodigio'));
  if (Object.keys(b.especialidadesIniciales ?? {}).length !== cuantas)
    problemas.push(cuantas === 2 ? 'Con Ninja Prodigio elige 2 especialidades de academia, en árboles distintos.' : 'Elige 1 especialidad de academia.');
  if (b.eleccionElemental?.length && !b.ramasIniciales?.Elemento) problemas.push(`Elige la rama inicial del árbol de ${b.eleccionElemental[0]}.`);
  if (problemas.length || !b.aldea || !b.clan || !atr || !b.cuerpo) return { problemas };
  const nombres = (b.virtudesDefectos ?? []).map((r) => r.nombre);
  const ryos = 1500 + (nombres.includes('Adinerado') ? 2000 : 0) - (nombres.includes('Comprador Impulsivo') ? 2000 : 0);
  return {
    problemas,
    resumen: {
      clan: b.clan,
      ryos,
      bingo: 0,
      vida: vidaDe(b.cuerpo, atr),
      chakra: chakraDe(b.cuerpo, atr),
      especialidades: Object.entries(b.especialidadesIniciales ?? {}).map(([arbol, nombre]) => ({ arbol, nombre: nombre! })),
    },
  };
}

/** Pasiva del jutsu base del clan con los números calculados por el motor (como pasivas.ts del backend). */
function conPasivas(f: FichaPJ): FichaPJ {
  const base = OPCIONES.aldeas.flatMap((a) => a.clanes).find((c) => c.nombre === f.clan)?.jutsuBase;
  const niveles = nivelesDeArbol(f.arboles.find((a) => a.nombre === f.clan || a.nombre === `Clan ${f.clan}`)?.ramas ?? []);
  const pasivas =
    base && /^Pasiva\b/.test(base.meta)
      ? [{ arbol: f.clan, nombre: base.nombre, id: base.nombre, efecto: [calcularEfecto(base.efecto, f.atributos), unidadesDeFicha(base.descripcion, niveles)].filter(Boolean).join(' - '), descripcion: base.descripcion, resumen: resumenPasiva(base.nombre) }]
      : [];
  // El Ninken de un Inuzuka sube con él (Ivan, 24-12-2026).
  if (!f.ninken) return { ...f, pasivas };
  const maximo = maximoDeNinken(f.atributos, f.arboles.flatMap((a) => a.especialidades));
  return { ...f, pasivas, ninken: { maximo, lista: f.ninken.lista.map((n) => ({ ...n, ...numerosDeNinken(f) })) } };
}

function crearFicha(b: Borrador, d: DatosFormulario): FichaPJ {
  // El formulario manda el nombre de la aldea («Konoha»).
  const aldeaOp = OPCIONES.aldeas.find((a) => a.id === b.aldea || a.nombre === b.aldea);
  const aldea = ALDEA_ID[(aldeaOp?.id ?? b.aldea).toLowerCase()] ?? 'KONOHA';
  const clanOp = aldeaOp?.clanes.find((c) => c.nombre === b.clan);
  const academia: ArbolPJ[] = OPCIONES.arbolesAcademia.map((a) => {
    const rama = a.ramas.find((r) => r.rama === b.ramasIniciales[a.arbol]) ?? a.ramas[0];
    const indices = b.mejorasIniciales?.[a.arbol] ?? [];
    return {
      nombre: a.arbol,
      tipo: 'ACADEMIA',
      base: BASE_ACADEMIA[a.arbol] ?? a.arbol,
      ramas: rama
        ? [{ nombre: rama.nombre, nivel: NIVEL_RAMA_ACADEMIA, mejoras: indices.map((i) => rama.mejoras?.find((m) => m.indice === i)?.nombre ?? '').filter(Boolean) }]
        : [],
      especialidades: b.especialidadesIniciales?.[a.arbol] ? [b.especialidadesIniciales[a.arbol]!] : [],
    };
  });
  const ramaClan = clanOp?.ramas.find((r) => r.rama === b.ramasIniciales.Clan) ?? clanOp?.ramas[0];
  const clan: ArbolPJ = {
    nombre: b.clan,
    tipo: 'CLAN',
    base: clanOp?.jutsuBase.nombre ?? '',
    ramas: ramaClan ? [{ nombre: ramaClan.nombre, nivel: NIVEL_RAMA_NUEVA, mejoras: [] }] : [],
    especialidades: [],
  };
  // Normas 10 y 12: empieza con el árbol del elemento elegido, con una rama a nivel 1.
  const elemental = OPCIONES.arbolesElementales.find((a) => a.elemento === b.eleccionElemental?.[0]);
  const ramaElemental = elemental?.ramas.find((r) => r.rama === b.ramasIniciales.Elemento);
  const elemento: ArbolPJ[] = elemental
    ? [{ nombre: elemental.elemento, tipo: 'ELEMENTO', base: elemental.jutsuBase.nombre, ramas: ramaElemental ? [{ nombre: ramaElemental.nombre, nivel: NIVEL_RAMA_NUEVA, mejoras: [] }] : [], especialidades: [] }]
    : [];
  const resumen = comprobar(b).resumen!;
  const imagen = d.imagen ? `data:${d.imagen.tipo};base64,${d.imagen.base64}` : null;
  const numerosNinken = () => numerosDeNinken({ atributos: b.atributos, cuerpo: b.cuerpo, vidaMax: resumen.vida, chakraMax: resumen.chakra });
  return {
    nombre: nombreConClan(d.nombre, b.clan),
    ...(/inuzuka/i.test(b.clan)
      ? { ninken: { maximo: 1, lista: [{ nombre: d.ninken?.nombre.trim() || `Ninken de ${d.nombre}`, aspecto: d.ninken?.aspecto.trim() ?? '', ...numerosNinken() }] } }
      : {}),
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
    fechaMundo: textoFecha(s.fecha),
    atributos: b.atributos,
    cuerpo: b.cuerpo,
    cuerpoRango: { salud: 0, velocidad: 0, tenketsu: 0, sigilo: 0 },
    vida: resumen.vida,
    vidaMax: resumen.vida,
    chakra: resumen.chakra,
    chakraMax: resumen.chakra,
    bingo: 0,
    ryos: resumen.ryos,
    // Normas 8.1: los puntos del nivel 1 se reparten en la Ficha al terminar la creación.
    pendientes: {
      atributos: OPCIONES.puntos.atributo - (b.atributos.FUE + b.atributos.DES + b.atributos.CCK + b.atributos.INT - 4 * ATRIBUTO_BASE),
      cuerpo:
        OPCIONES.puntos.cuerpo -
        (b.cuerpo.salud + b.cuerpo.velocidad + b.cuerpo.tenketsu + b.cuerpo.sigilo - 4 * OPCIONES.puntos.cuerpoBase),
      nivelesRama: 0,
    },
    origenes: OPCIONES.origenes.map((bl) => {
      const o = bl.opciones.find((x) => x.nombre === b.origenes?.[bl.bloque]);
      return { bloque: bl.bloque, nombre: o?.nombre ?? 'Normal', significado: o?.significado ?? '' };
    }),
    ...rasgos(b),
    arboles: [...academia, clan, ...elemento],
    elementos: elemento.map((a) => a.nombre),
    elementoElegido: null,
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
  'Coges el pergamino y vuelves a la aldea. El instructor lo desenrolla, asiente y te tiende una bandana. «Enhorabuena, genin.»\n\n(Misión terminada: +450 Ryos y +50 EXP. Recuperas toda la Vida y el Chakra. Ya eres Genin y subes a nivel 2: antes de la próxima sesión, reparte tus puntos en la Ficha.)\n\n[Demo: aquí acaba la historia de ejemplo. En la app de verdad Claude sigue narrando con tu clave.]',
];

function pasoSesion(): string {
  const f = s.ficha!;
  const r = PASOS_SESION[Math.min(s.pasoSesion, PASOS_SESION.length - 1)];
  if (s.pasoSesion === 1) f.vida = Math.max(0, f.vida - 15);
  if (s.pasoSesion === 2) f.chakra = Math.max(0, f.chakra - 20);
  if (s.pasoSesion === 3) {
    // Normas 4.1 y 4.2: la misión de academia da lo de una de rango E; 50 EXP es el nivel 2 (normas 8.1).
    f.ryos += 450;
    f.rango = 'Genin';
    f.exp += 50;
    f.nivel = 2;
    f.expSiguiente = 150;
    f.pendientes = { atributos: 15, cuerpo: 1, nivelesRama: 1 };
    // Normas 4.1 y 15.2: al superar la academia recibe su equipo de Genin.
    f.equipo = ['Bandana Ninja', 'Porta-Kunais', 'Porta-Utilidades Ninja'];
    // Normas 13.10: al terminar la misión se recuperan todos los PV y el Chakra.
    f.vida = f.vidaMax;
    f.chakra = f.chakraMax;
    s.misionActiva = false;
    // Demo: deja probar la misión de aprendizaje justo después de la academia.
    s.contador = 3;
  }
  s.pasoSesion++;
  return r;
}

/* ----------------------------------------------------------------- Reparto */

const sinAcentos = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const detalle = (arbol: string, rama: number): DetalleRama =>
  RAMAS[`${arbol}|${rama}`] ??
  Object.entries(RAMAS).find(([k]) => sinAcentos(k) === sinAcentos(`${arbol}|${rama}`))?.[1] ?? { nombre: `Rama ${rama}`, mejoras: [], especialidades: [] };
const cuerpoBase = (f: FichaPJ) =>
  Object.fromEntries((Object.keys(f.cuerpo) as (keyof FichaPJ['cuerpo'])[]).map((k) => [k, f.cuerpo[k] - f.cuerpoRango[k]])) as FichaPJ['cuerpo'];

function opcionesReparto(f: FichaPJ): OpcionesReparto {
  return {
    nivel: f.nivel,
    pendientes: f.pendientes,
    atributos: f.atributos,
    cuerpo: cuerpoBase(f),
    cuerpoMax: 20,
    ramas: s.arboles.flatMap((a, i) =>
      a.ramas.map((r) => {
        const d = detalle(a.nombre, r.rama);
        const deLaRama = d.especialidades.map((e) => e.nombre);
        const libres = especialidadesAlSubirRama(a, deLaRama, r.nivel + 1) ? especialidadesLibres(a, deLaRama) : [];
        return {
          id: `${i}:${r.rama}`,
          arbol: a.nombre.replace(/^Clan /, ''),
          rama: r.rama,
          nombre: d.nombre,
          nivel: r.nivel,
          nivelMax: NIVEL_MAX_RAMA,
          mejoras: d.mejoras.map((m) => ({ ...m, tomada: r.mejoras.includes(m.indice) })),
          mejorasAlSubir: mejorasAlSubirRama(r.mejoras.length, d.mejoras.length),
          especialidades: d.especialidades.filter((e) => libres.includes(e.nombre)).map((e) => ({ nombre: e.nombre, descripcion: e.descripcion })),
          motivoBloqueo: motivoNoSubirRama(r),
        };
      }),
    ),
  };
}

function repartirDemo(f: FichaPJ, p: PedidoReparto): string | null {
  const op = opcionesReparto(f);
  const sumar = (o?: Record<string, number | undefined>) => Object.values(o ?? {}).reduce<number>((t, v) => t + (v ?? 0), 0);
  if (sumar(p.atributos) > f.pendientes.atributos) return `Solo tienes ${f.pendientes.atributos} puntos de atributo (normas 8.1)`;
  if (sumar(p.cuerpo) > f.pendientes.cuerpo) return `Solo tienes ${f.pendientes.cuerpo} puntos de cuerpo (normas 8.1)`;
  const base = cuerpoBase(f);
  for (const k of Object.keys(p.cuerpo ?? {}) as (keyof FichaPJ['cuerpo'])[])
    if (base[k] + (p.cuerpo![k] ?? 0) > 20) return 'El cuerpo llega como mucho a 20 (normas 6.2)';
  const rama = p.rama ? op.ramas.find((r) => r.id === p.rama!.id) : undefined;
  if (p.rama) {
    if (!rama || f.pendientes.nivelesRama < 1) return 'No puedes subir esa rama';
    if (rama.motivoBloqueo) return rama.motivoBloqueo;
    const m = [...new Set(p.rama.mejoras)];
    const toca = rama.mejorasAlSubir;
    if (m.length !== toca || m.some((i) => rama.mejoras[i]?.tomada !== false)) return `Elige ${toca} mejoras nuevas de la rama (normas 10)`;
    if (rama.especialidades.length && !rama.especialidades.some((e) => e.nombre === p.rama!.especialidad)) return 'Elige 1 especialidad de la rama (normas 10)';
  }
  const antesV = vidaDe(f.cuerpo, f.atributos);
  const antesC = chakraDe(f.cuerpo, f.atributos);
  for (const k of Object.keys(p.atributos ?? {}) as (keyof FichaPJ['atributos'])[]) f.atributos[k] += p.atributos![k] ?? 0;
  for (const k of Object.keys(p.cuerpo ?? {}) as (keyof FichaPJ['cuerpo'])[]) f.cuerpo[k] += p.cuerpo![k] ?? 0;
  f.vidaMax = vidaDe(f.cuerpo, f.atributos);
  f.chakraMax = chakraDe(f.cuerpo, f.atributos);
  f.vida += f.vidaMax - antesV;
  f.chakra += f.chakraMax - antesC;
  f.pendientes = {
    atributos: f.pendientes.atributos - sumar(p.atributos),
    cuerpo: f.pendientes.cuerpo - sumar(p.cuerpo),
    nivelesRama: f.pendientes.nivelesRama - (rama ? 1 : 0),
  };
  if (rama && p.rama) {
    const [pos] = rama.id.split(':').map(Number);
    const a = s.arboles[pos];
    const r = a.ramas.find((x) => x.rama === rama.rama)!;
    r.nivel += 1;
    r.mejoras.push(...p.rama.mejoras);
    if (p.rama.especialidad) a.especialidades.push(p.rama.especialidad);
    // La ficha de la app: el árbol en la misma posición.
    const enFicha = f.arboles[pos];
    const rf = enFicha?.ramas.find((x) => x.nombre === rama.nombre) ?? enFicha?.ramas[0];
    if (enFicha && rf) {
      rf.nivel = r.nivel;
      enFicha.especialidades = [...a.especialidades];
      rf.mejoras = [...rf.mejoras, ...p.rama.mejoras.map((i) => rama.mejoras[i].nombre)];
    }
  }
  return null;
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

/** POST /tienda/comprar: las mismas reglas del motor que el servidor, sin IA. */
function comprarDemo(cuerpo: { objeto?: unknown; cantidad?: unknown } | undefined): Resultado {
  const f = s.ficha;
  if (!f) return { codigo: 409, motivo: 'Primero crea tu personaje.' };
  if (s.misionActiva) return { codigo: 409, motivo: 'La tienda está cerrada mientras tengas una misión a medias.' };
  const o = typeof cuerpo?.objeto === 'string' ? buscarObjeto(CATALOGO, cuerpo.objeto) : undefined;
  if (!o) return { codigo: 404, motivo: 'Ese objeto no está en el catálogo de la tienda.' };
  const n = cuerpo?.cantidad === undefined ? 1 : Number(cuerpo.cantidad);
  try {
    const r = comprarVarios(f, o, n);
    s.ficha = r.ficha;
    s.compras++;
    const ryos = r.ficha.ryos;
    return {
      datos: {
        compra: { objeto: o.nombre, cantidad: n, precio: r.precio, ryos, mensaje: fraseVenta(o.nombre, n, r.precio, ryos, s.compras) },
        tienda: tienda(),
        estado: estado(),
      },
    };
  } catch (e) {
    return { codigo: 422, motivo: (e as Error).message };
  }
}

function responder(modo: ModoChat, texto: string): MensajeChat[] {
  s.gasto += 0.004;
  if (modo === 'SESION' && s.ficha) return [msg('CLAUDE', pasoSesion())];
  if (modo === 'APRENDIZAJE' && s.aprendizaje) return [msg('CLAUDE', pasoAprendizaje())];
  if (modo === 'FICHA' || modo === 'NORMAS') {
    return [
      msg('CLAUDE', `[Demo] Buena pregunta. En la app de verdad te la contesto leyendo ${modo === 'FICHA' ? 'tu ficha y tus árboles de técnicas' : 'las normas'}, con tu propia clave de Anthropic. Aquí, en la prueba, solo puedo saludarte.`),
    ];
  }
  return [
    msg('CLAUDE', '[Demo] En la versión de prueba Claude no responde en este chat. En la app de verdad contestará con tu propia clave de Anthropic.'),
  ];
}

/* ------------------------------------------------------------ Aprendizaje */

const ELEMENTOS_DEMO = ['Katon', 'Suiton', 'Doton', 'Fuuton', 'Raiton'];
const docArbol = (nombre: string, documento: string, tipo: ArbolDoc['tipo']): ArbolDoc => ({
  nombre,
  documento,
  tipo,
  ramas: [1, 2, 3].map((rama) => {
    const d = detalle(nombre, rama);
    return { rama, nombre: d.nombre, mejoras: d.mejoras.map((m) => m.nombre), especialidades: d.especialidades.map((e) => e.nombre), camino: d.camino };
  }),
});
const documentoDe = (nombre: string) =>
  ['Taijutsu', 'Defensivo', 'Bukijutsu', 'Resistencia'].includes(nombre)
    ? 'tecnicas-academia'
    : nombre.startsWith('Clan ')
      ? `clan-${sinAcentos(nombre.slice(5))}`
      : `elemento-${nombre.toLowerCase()}`;
const tipoDe = (nombre: string): ArbolDoc['tipo'] =>
  ['Taijutsu', 'Defensivo', 'Bukijutsu', 'Resistencia'].includes(nombre)
    ? 'ACADEMIA'
    : nombre.startsWith('Clan ')
      ? 'CLAN'
      : nombre === 'Yin' || nombre === 'Yang'
        ? 'YIN_YANG'
        : 'ELEMENTO';

function entradaDemo(f: FichaPJ) {
  const apr = datos.aprendizaje as { pactos: string[]; aldeas: Record<string, { nombre: string; elemento: string | null }[]>; generales: { nombre: string; elemento: null }[] };
  const afinidad = OPCIONES.aldeas.flatMap((a) => a.clanes).find((c) => c.nombre === f.clan)?.afinidad ?? 'Ninguno';
  const situacion: SituacionAprendizaje = {
    nivelPJ: f.nivel,
    clan: f.clan,
    elementos: f.elementos,
    principales: elementosPrincipales({ afinidad, eleccion: s.eleccionElemental }),
    afinidad: afinidadDeClan(afinidad).elementos,
    vetados: afinidadDeClan(afinidad).vetados,
    eleccion: s.eleccionElemental,
    elementoPendiente: s.elementoPendiente,
    eligeElemento: elementosSinTirada({ clan: f.clan, afinidad, elementos: f.elementos, eleccion: s.eleccionElemental, pendiente: s.elementoPendiente }),
    arboles: s.arboles.map((a) => ({
      nombre: a.nombre,
      documento: documentoDe(a.nombre),
      tipo: tipoDe(a.nombre),
      estado: { ramas: a.ramas, especialidades: a.especialidades },
      compras: s.comprasArbol[a.nombre] ?? 0,
    })),
    defectos: f.defectos.map((d) => d.nombre),
    tecnicasAldea: f.tecnicasAldea,
    tecnicasGenerales: f.tecnicasGenerales,
    // Demo: no hay NPC guardados, así que el clan pedirá maestro.
    npcs: [],
  };
  const catalogo = {
    arboles: [
      ...s.arboles.map((a) => docArbol(a.nombre, documentoDe(a.nombre), tipoDe(a.nombre))),
      ...['Yin', 'Yang', ...ELEMENTOS_DEMO].filter((e) => !s.arboles.some((a) => a.nombre === e)).map((e) => docArbol(e, `elemento-${e.toLowerCase()}`, tipoDe(e))),
      // Normas 11: los pactos (en la demo, bloqueados: no hay titular guardado).
      ...apr.pactos.map((p) => docArbol(p, 'tecnicas-invocaciones', 'INVOCACION')),
    ],
    tecnicasAldea: apr.aldeas[sinAcentos(String(f.aldea)).toUpperCase()] ?? [],
    tecnicasGenerales: apr.generales,
  };
  return { situacion, catalogo };
}

function opcionesAprendizajeDemo(): OpcionesAprendizaje {
  const f = s.ficha!;
  const e = entradaDemo(f);
  const motivo = s.misionActiva || s.aprendizaje
    ? 'Tienes una misión a medias: termínala antes (normas 4.2).'
    : estado().puntosSinRepartir
      ? 'Reparte antes en la Ficha lo que ganaste al subir de nivel.'
      : s.contador < 3
        ? 'Necesitas 3 misiones normales terminadas desde la última de aprendizaje (normas 11). En la demo, termina la misión de academia.'
        : null;
  return {
    disponible: motivo === null,
    motivo,
    puedeTirarElemento: puedeTirarElemento(e.situacion),
    elementoPendiente: s.elementoPendiente,
    opciones: opcionesAprendizaje(e.situacion, e.catalogo) as OpcionesAprendizaje['opciones'],
  };
}

const PASOS_APRENDIZAJE = [
  'Te alejas de la aldea con los primeros rayos de sol. Durante días repites los movimientos hasta que te arden los brazos.\n\n[Demo: Claude narraría aquí el entrenamiento con la dificultad de su rango.]',
  'Una tarde, por fin, el chakra responde como querías. Lo repites diez veces seguidas sin fallar.\n\n(Misión de aprendizaje superada. El motor apunta en tu ficha lo aprendido; da la mitad de la EXP de su rango y ningún Ryo.)\n\n[Demo: en la app de verdad Claude sigue narrando con tu clave.]',
];

function pasoAprendizaje(): string {
  const a = s.aprendizaje!;
  const r = PASOS_APRENDIZAJE[Math.min(a.paso, PASOS_APRENDIZAJE.length - 1)];
  a.paso++;
  if (a.paso === PASOS_APRENDIZAJE.length) terminarAprendizajeDemo();
  return r;
}

/** Al aprobar, lo mismo que hace el backend: el motor lo apunta en la ficha (normas 11). */
function terminarAprendizajeDemo() {
  const f = s.ficha!;
  const a = s.aprendizaje!;
  const o = a.objetivo;
  const guardados = s.arboles.map((x) => ({
    arbol: x.nombre,
    documento: documentoDe(x.nombre),
    ramas: x.ramas.map((r) => ({ ...r, mejoras: r.mejoras.map((indice) => ({ indice, nombre: '' })) })),
    especialidades: x.especialidades,
    compras: s.comprasArbol[x.nombre] ?? 0,
  }));
  const r = aplicarAprendizaje(
    { arboles: guardados, elementos: f.elementos, tecnicasAldea: f.tecnicasAldea, tecnicasGenerales: f.tecnicasGenerales, elementoPendiente: s.elementoPendiente },
    o,
    o.tipo === 'nivel' ? detalle(o.arbol, o.rama).mejoras.map((m) => m.nombre) : [],
  );
  s.arboles = r.arboles.map((x) => {
    s.comprasArbol[x.arbol] = x.compras ?? 0;
    return { nombre: x.arbol, ramas: x.ramas.map((rr) => ({ rama: rr.rama, nivel: rr.nivel, mejoras: rr.mejoras.map((m) => m.indice) })), especialidades: x.especialidades };
  });
  f.elementos = r.elementos;
  if (f.elementos.length) f.elementoElegido = null;
  f.tecnicasAldea = r.tecnicasAldea;
  f.tecnicasGenerales = r.tecnicasGenerales;
  s.elementoPendiente = r.elementoPendiente ?? null;
  // La ficha de la app: árboles nuevos y ramas nuevas, con nombre.
  f.arboles = s.arboles.map((x) => {
    const previo = f.arboles.find((y) => y.nombre === x.nombre);
    return previo
      ? { ...previo, ramas: x.ramas.map((rr) => ({ ...(previo.ramas.find((p) => p.nombre === detalle(x.nombre, rr.rama).nombre) ?? previo.ramas[0]), nombre: detalle(x.nombre, rr.rama).nombre, nivel: rr.nivel, mejoras: rr.mejoras.map((i) => detalle(x.nombre, rr.rama).mejoras[i]?.nombre ?? '') })), especialidades: x.especialidades.map((n) => ({ nombre: n, descripcion: '' })) as never }
      : ({ nombre: x.nombre, tipo: tipoDe(x.nombre), jutsuBase: null, ramas: x.ramas.map((rr) => ({ nombre: detalle(x.nombre, rr.rama).nombre, nivel: rr.nivel, mejoras: [] })), especialidades: [] } as never);
  });
  const { exp } = recompensaAprendizaje(a.rango as never, 'exito');
  f.exp += exp;
  f.vida = f.vidaMax;
  f.chakra = f.chakraMax;
  s.contador = 0;
  s.aprendizaje = null;
  s.fecha = avanzarFecha(s.fecha, DIAS_APRENDIZAJE).fecha;
  f.fechaMundo = textoFecha(s.fecha);
}

const NOMBRE_ESTACION: Record<string, string> = { PRIMAVERA: 'Primavera', VERANO: 'Verano', OTONO: 'Otoño', INVIERNO: 'Invierno' };
function textoFecha(f: FechaMundo): string {
  return `${f.dia} de ${NOMBRE_ESTACION[f.estacion]} del año ${f.anio}`;
}

/* ------------------------------------------------------------------- Rutas */

export function respuestaDemo(metodo: string, ruta: string, cuerpo?: any): Resultado {
  if (ruta === '/partida/estado') return { datos: estado() };
  if (ruta === '/combate/mover' && metodo === 'POST') {
    // En la app de verdad lo hace el motor (moverPJ); aquí, lo mismo en pequeño.
    const elementos = estado().combate!.mapa!.elementos;
    const destino = cuerpo.z ? asentar(elementos, cuerpo) : encimaDe(elementos, { x: cuerpo.x, y: cuerpo.y });
    const ruta = rutaEntre(elementos, s.posDemo, destino, { salto: 2.25 });
    const d = ruta.metros;
    const seg = Math.ceil(d / 4.5 - 1e-9);
    if (seg > 3 - s.segundosDemo) return { codigo: 400, motivo: `Este turno llegas a ${(3 - s.segundosDemo) * 4.5} m como mucho.` };
    s.posDemo = finalDeRuta(elementos, ruta);
    s.segundosDemo += seg;
    return { datos: { resumen: `Te mueves ${Math.round(d * 10) / 10} m en ${seg} s.`, estado: estado() } };
  }
  if (ruta === '/combate/opciones') {
    // En la app de verdad salen de tu ficha (servidor, tecnicas-combate.ts).
    const datos: OpcionesDeTurno = {
      tecnicas: [
        {
          id: 'TAIJ001R', nombre: 'Golpe Rápido', arbol: 'Taijutsu', chakra: 5, apunta: false, cuerpo: true,
          con: [
            { id: 'TAIJ103E', nombre: 'Rensoku Dageki', detalle: 'Encadena más golpes en la misma acción, si no entabláis. Cada uno paga su Chakra', maximo: 3, chakra: 5 },
            { id: 'TAIJ101E', nombre: 'Uke Nagashi con Bloqueo', detalle: 'Si entabláis, bloqueas su golpe y contraatacas con este', defensa: 'bloqueo', chakra: 25, mejoras: [{ indice: 0, nombre: '[MFUEx1] Resistencia', efecto: '4 de Resistencia', nivel: 'CERO', chakra: 10 }] },
            { id: 'TAIJ102E', nombre: 'Kensei No Mōi', detalle: 'Es una finta: no hace daño, y tu siguiente acción de este turno es sigilosa', chakra: 0 },
          ],
        },
        { id: 'TAIJ002R', nombre: 'Golpe Fuerte', arbol: 'Taijutsu', chakra: 15, apunta: false },
        { id: 'BUKI001R', nombre: 'Ataque Empuñado', arbol: 'Bukijutsu', chakra: 0, apunta: true, herramientas: true },
        { id: 'BUKI002R', nombre: 'Ataque Arrojadizo', arbol: 'Bukijutsu', chakra: 0, apunta: true, alcance: 15, recta: true, herramientas: true, maximoArmas: 5, sombra: { maximo: 5 }, mejoras: [{ indice: 0, nombre: 'Lanzamiento Largo', efecto: '5 metros de Rango', nivel: 'CERO', chakra: 10 }, { indice: 1, nombre: 'Puntería', efecto: '4 de Daño', nivel: 'CERO', chakra: 10 }] },
        { id: 'CLAVADA:tirar_hilo:1', nombre: 'Tirar del hilo de Kunai con Hilo metálico (n.º 1)', arbol: 'Armas clavadas', chakra: 0, apunta: false },
      ],
      herramientas: [
        { nombre: 'Kunai', cantidad: 3, arroja: true, arma: true, peso: 1 },
        { nombre: 'Chakura Tō: Tantō', cantidad: 1, arroja: false, arma: true, peso: 1, ventajas: ['Daño', 'Sangrado', 'Lesión'] },
        { nombre: 'Shuriken', cantidad: 5, arroja: true, arma: true, peso: 1 },
        { nombre: 'Hilo metálico', cantidad: 5, arroja: false },
        { nombre: 'Sello explosivo', cantidad: 3, arroja: false },
      ],
      defensas: {
        esquiva: {
          chakra: 20, valor: 1,
          mejoras: [{ indice: 0, nombre: '[+1] Nivel', efecto: '+1 de Nivel', nivel: '1', chakra: 15, sube: 1 }, { indice: 1, nombre: '[MDESx1] Velocidad', efecto: '4 de Velocidad', nivel: '1', chakra: 15, sube: 0 }],
          especialidad: { id: 'DEFE101E', nombre: 'Kawarimi No Jutsu', detalle: 'Te cambias por un objeto: no pagas la Esquiva ni gasta acción, y si dejan de verte tu siguiente acción es sigilosa. Pide la Postura Defensiva este turno', chakra: 30, valor: 4, motivo: 'Pide la Postura Defensiva este turno.' },
        },
        bloqueo: { chakra: 25, valor: 24, mejoras: [{ indice: 0, nombre: '[MFUEx1] Resistencia', efecto: '4 de Resistencia', nivel: 'CERO', chakra: 10, sube: 4 }] },
      },
      ata: { atadas: s.preparadas ?? [], especialidades: tieneKogu(s.ficha) ? [ID_KOGU] : [] },
    };
    if (metodo === 'POST') {
      // Con mejoras: el servidor lo calcula con el motor; aquí, las dos del ejemplo.
      const t = datos.tecnicas.find((x) => x.id === cuerpo.id)!;
      const suyas = cuerpo.mejoras as number[];
      return { datos: { ...t, chakra: t.chakra + 10 * suyas.length, alcance: (t.alcance ?? 0) + (suyas.includes(0) ? 5 : 0), maximoArmas: 1 } };
    }
    return { datos };
  }
  if (ruta === '/combate/leer' && metodo === 'POST') {
    // En la app de verdad lo lee Haiku (servidor, leer-turno.ts); la demo solo busca unas palabras.
    const dice = String(cuerpo.texto).toLowerCase();
    const ataques = estado().combate?.ataques ?? [];
    const defensa = /esquiv/.test(dice) ? 'esquiva' : /bloque/.test(dice) ? 'bloqueo' : null;
    const arma = ['Kunai', 'Shuriken'].find((n) => dice.includes(n.toLowerCase()));
    const atar = Number(/sello/.test(dice)) + Number(/hilo/.test(dice));
    const lectura: LecturaTurno = {
      reacciones: defensa ? ataques.map((a) => ({ ataque: a.id, defensa })) : [],
      acciones: arma ? [{ id: 'BUKI002R', nombre: 'Ataque Arrojadizo', apunta: true, objetos: [arma, ...(/sello/.test(dice) ? ['Sello explosivo'] : []), ...(/hilo/.test(dice) ? ['Hilo metálico'] : [])], ...(atar ? { atar } : {}) }] : /golpe/.test(dice) ? [{ duda: 'No tengo claro qué técnica es «golpe».', parecidas: ['TAIJ001R', 'TAIJ002R'] }] : [],
      ...(/me acerco|me muevo|corro/.test(dice) ? { cuando: 'antes' as const } : {}),
      orden: [...ataques.map((a) => `ataque${a.id}`), 'accion0', 'accion1', 'accion2', 'accion3', 'mover'],
      sinReaccion: defensa ? [] : ataques.map((a) => ({ ataque: a.id, parecidas: [] })),
    };
    return { datos: lectura };
  }
  // En la app de verdad lo calcula el motor (servidor, previa.ts).
  if (ruta === '/combate/previa' && metodo === 'POST') return { datos: { segundos: [] } };
  if (ruta === '/combate/preparar' && metodo === 'POST') {
    // En la app de verdad lo comprueba el motor (prepararAntes).
    s.preparadas = (cuerpo.armas as { arma: string; lleva: string[] }[]).map((x) => conLoAtado(x.arma, x.lleva));
    return { datos: { resumen: 'Guardado.', estado: estado() } };
  }
  if (ruta === '/combate/hilo' && metodo === 'POST') {
    // En la app de verdad lo comprueba el motor (soltarHilo).
    s.hiloDemo = cuerpo.suelta ? { ...s.posDemo } : null;
    return { datos: { resumen: 'Guardado.', estado: estado() } };
  }
  if (ruta === '/combate/tate' && metodo === 'POST') return { datos: { resumen: 'Guardado.', estado: estado() } };
  if (ruta === '/combate/plan' && metodo === 'POST') {
    // En la app de verdad lo comprueba el motor (planearPJ) y se cumple al enviar el mensaje.
    s.planDemo = cuerpo as PlanTurno;
    return { datos: { resumen: 'Guardado.', estado: estado() } };
  }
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
    s.eleccionElemental = b.eleccionElemental ?? [];
    s.elementoPendiente = null;
    s.arboles = [
      ...OPCIONES.arbolesAcademia.map((a) => ({
        nombre: a.arbol,
        ramas: [{ rama: b.ramasIniciales[a.arbol] ?? 1, nivel: NIVEL_RAMA_ACADEMIA, mejoras: b.mejorasIniciales?.[a.arbol] ?? [] }],
        especialidades: b.especialidadesIniciales?.[a.arbol] ? [b.especialidadesIniciales[a.arbol]!] : [],
      })),
      { nombre: `Clan ${b.clan}`, ramas: [{ rama: b.ramasIniciales.Clan ?? 1, nivel: NIVEL_RAMA_NUEVA, mejoras: [] }], especialidades: [] },
      ...(b.eleccionElemental?.[0] ? [{ nombre: b.eleccionElemental[0], ramas: [{ rama: b.ramasIniciales.Elemento ?? 1, nivel: NIVEL_RAMA_NUEVA, mejoras: [] }], especialidades: [] }] : []),
    ];
    return { datos: estado() };
  }
  if (ruta === '/ficha/reparto') {
    if (!s.ficha) return { codigo: 404, motivo: 'Todavía no tienes personaje' };
    if (metodo === 'GET') return { datos: opcionesReparto(s.ficha) };
    const f = structuredClone(s.ficha);
    const arboles = structuredClone(s.arboles);
    const motivo = repartirDemo(f, cuerpo ?? {});
    if (motivo) {
      s.arboles = arboles;
      return { codigo: 422, motivo };
    }
    s.ficha = f;
    return { datos: { ficha: conPasivas(f), texto: textoFicha(f) } };
  }
  if (ruta === '/ficha/ninken') {
    if (!s.ficha?.ninken) return { codigo: 422, motivo: 'Solo los Inuzuka tienen un Ninken.' };
    const pedido = (cuerpo?.ninken ?? []) as { nombre: string; aspecto: string }[];
    const { maximo } = conPasivas(s.ficha).ninken!;
    if (!pedido.length || pedido.length > maximo) return { codigo: 422, motivo: `Puedes llevar ${maximo} Ninken como mucho.` };
    s.ficha = { ...s.ficha, ninken: { maximo, lista: pedido.map((n) => ({ ...n, ...numerosDeNinken(s.ficha!) })) } };
    return { datos: { ficha: conPasivas(s.ficha), texto: textoFicha(s.ficha) } };
  }
  if (ruta === '/ficha') {
    if (!s.ficha) return { datos: { ficha: null, texto: 'Aún no tienes ficha.' } };
    return { datos: { ficha: conPasivas(s.ficha), texto: textoFicha(s.ficha) } };
  }
  if (ruta === '/historia') {
    // Historia de ejemplo: sale lo que va pasando en la sesión de la demo.
    const datos: HistoriaPJ = {
      diario:
        s.pasoSesion > 3
          ? [
              {
                tipo: 'ACADEMIA',
                rango: 'E',
                resultado: 'EXITO',
                resumen:
                  'Examen final de la academia: recuperó el pergamino del bosque del norte tras un encontronazo con su rival, que también lo buscaba. El instructor le entregó la bandana.',
                fechaMundo: 'Día 1',
                exp: 50,
                ryos: 450,
                nuevoRango: 'Genin',
              },
            ]
          : [],
      npcs: [
        ...(s.pasoSesion > 0 ? [{ nombre: 'Instructor de la academia', papel: 'otro', estado: 'VIVO', trato: 'Neutral' }] : []),
        ...(s.pasoSesion > 2 ? [{ nombre: 'Rival de la academia', papel: 'companero_equipo', estado: 'VIVO', trato: 'Neutral' }] : []),
      ],
      misionEnCurso: s.misionActiva ? { tipo: 'ACADEMIA', rango: 'E' } : null,
    };
    return { datos };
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
  if (ruta === '/tienda/comprar' && metodo === 'POST') return comprarDemo(cuerpo);
  if (ruta === '/aprendizaje/opciones') {
    if (!s.ficha) return { codigo: 404, motivo: 'Todavía no tienes personaje' };
    return { datos: opcionesAprendizajeDemo() };
  }
  if (ruta === '/aprendizaje/tirar-elemento' && metodo === 'POST') {
    const e = entradaDemo(s.ficha!);
    if (!puedeTirarElemento(e.situacion)) return { codigo: 409, motivo: 'Ahora no puedes tirar por un elemento nuevo (normas 12).' };
    s.elementoPendiente = tirarElemento(e.situacion.elementos, e.situacion.afinidad, undefined, e.situacion.vetados);
    return { datos: { elemento: s.elementoPendiente, opciones: opcionesAprendizajeDemo() } };
  }
  if (ruta === '/aprendizaje/empezar' && metodo === 'POST') {
    const op = opcionesAprendizajeDemo();
    if (!op.disponible) return { codigo: 409, motivo: op.motivo ?? 'No disponible' };
    const r = comprobarPedido(op.opciones as never, cuerpo?.objetivo);
    if ('motivo' in r) return { codigo: 422, motivo: r.motivo };
    s.aprendizaje = { objetivo: r.objetivo, titulo: r.titulo, rango: r.rango, paso: 0 };
    return { datos: { estado: estado() } };
  }
  if (ruta === '/chat/APRENDIZAJE/iniciar') {
    if (!s.aprendizaje) return { codigo: 409, motivo: 'Primero elige qué quieres aprender.' };
    if (s.aprendizaje.abierta) return { datos: { mensajes: [], estado: estado() } };
    s.aprendizaje.abierta = true;
    const m = msg('CLAUDE', `Empiezas tu misión de aprendizaje (rango ${s.aprendizaje.rango}): ${textoObjetivo(s.aprendizaje.objetivo)}. Buscas un claro tranquilo en el bosque y te preparas para entrenar. ¿Cómo empiezas?`);
    s.chats.APRENDIZAJE.push(m);
    return { datos: { mensajes: [m], estado: estado() } };
  }
  if (ruta === '/chat/SESION/iniciar') {
    if (!s.ficha) return { codigo: 409, motivo: 'Aún no tienes ficha.' };
    if (!s.misionActiva && estado().puntosSinRepartir)
      return { codigo: 409, motivo: 'Has subido de nivel: reparte antes tus puntos en la Ficha de personaje' };
    if (s.misionActiva || s.pasoSesion > 0) return { datos: { mensajes: [], estado: estado() } };
    s.misionActiva = true;
    const m = msg('CLAUDE', APERTURA);
    s.chats.SESION.push(m);
    return { datos: { mensajes: [m], estado: estado() } };
  }
  // La demo no tiene caché que mantener.
  if (ruta === '/presencia') return { datos: { ok: true } };
  // La demo contesta al momento: nunca deja un turno del narrador a medias.
  if (/^\/chat\/[A-Z]+\/turno$/.test(ruta)) return { datos: { estado: 'libre' } };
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
