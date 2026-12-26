import { MEJORAS_ALFA } from '@shinobi/motor';
import { textoAmputaciones, etiquetaDeFama, expParaSiguienteNivel, modificador, nivelPorExp, expAcumuladaParaNivel } from '@shinobi/motor';

import { ninkenDeFicha, ninkenParaApp } from './ninken.js';
import { calcularEstado, leerAtributos, leerCuerpo, leerRasgos } from './estado.js';

/**
 * Texto de la ficha que ve el jugador, con la plantilla de normas 5.3.
 * La parte simple (hasta RYOS) sale de las columnas de FichaPJ. El resto sale
 * de `datos`, cuyo esquema JSON fijo es el siguiente paso 4: hasta entonces se
 * pintan solo los campos que existan.
 */

export const NOMBRE_ALDEA: Record<string, string> = {
  KONOHA: 'Konoha', KIRI: 'Kiri', SUNA: 'Suna', IWA: 'Iwa', KUMO: 'Kumo',
};
export const NOMBRE_RANGO: Record<string, string> = {
  ACADEMIA: 'Academia', GENIN: 'Genin', CHUNIN: 'Chūnin', TOKUBETSU_JONIN: 'Tokubetsu Jōnin',
  JONIN: 'Jōnin', ANBU: 'ANBU', SANNIN: 'Sannin', KAGE: 'Kage',
};
export const NOMBRE_ESTACION: Record<string, string> = {
  PRIMAVERA: 'primavera', VERANO: 'verano', OTONO: 'otoño', INVIERNO: 'invierno',
};

export interface FichaParaTexto {
  nombre: string;
  aldea: string;
  clan: string;
  rango: string;
  exp: number;
  ryos: number;
  bingo: number;
  vidaActual: number;
  chakraActual: number;
  atributos: unknown;
  cuerpo: unknown;
  datos: unknown;
}

export interface FechaMundo {
  diaMundo: number;
  estacionMundo: string;
  anioMundo: number;
}

function texto(valor: unknown): string {
  if (valor === undefined || valor === null) return '';
  if (typeof valor === 'string' || typeof valor === 'number') return String(valor);
  if (Array.isArray(valor)) return valor.map(texto).filter(Boolean).join(', ');
  if (typeof valor === 'object') {
    const o = valor as Record<string, unknown>;
    if (typeof o.nombre === 'string') {
      const nivel = typeof o.nivel === 'number' ? ` ${o.nivel}` : '';
      // Objetos del inventario: lo que les queda (cambiar_inventario).
      const quedan = typeof o.municion === 'number' && o.municion > 1 ? ` (quedan ${o.municion})` : '';
      return `${o.nombre}${nivel}${quedan}`;
    }
    return Object.entries(o).map(([k, v]) => `${k}: ${texto(v)}`).join('; ');
  }
  return String(valor);
}


/** «- Taijutsu: rama 2 (nivel 1)», una línea por árbol (normas 10). */
/** Los aprendidos; si aún no hay ninguno, el elegido al crear (normas 12). */
function textoElementos(datos: Record<string, unknown>): string {
  const lista = (v: unknown) => (Array.isArray(v) ? v.map(texto).filter(Boolean) : []);
  const aprendidos = lista(datos.elementos);
  if (aprendidos.length) return aprendidos.join(', ');
  const elegido = lista(datos.eleccionElemental)[0];
  return elegido ? `ninguno todavía (elegido para aprender primero: ${elegido})` : '';
}

function textoArboles(valor: unknown): string {
  if (!Array.isArray(valor) || valor.length === 0) return '- ';
  return valor
    .map((a) => {
      const o = (a ?? {}) as {
        arbol?: string;
        ramas?: { rama?: number; nivel?: number }[];
        especialidades?: unknown[];
        tecnicasConocidas?: number[];
      };
      const ramas = (o.ramas ?? []).map((r) => `rama ${r.rama} (nivel ${r.nivel ?? 0})`).join(', ');
      const esp = o.especialidades?.length ? `; especialidades: ${texto(o.especialidades)}` : '';
      const conocidas = o.tecnicasConocidas?.length === 3 ? ' (conoce las técnicas de sus tres ramas)' : '';
      return `- ${o.arbol ?? '?'}: ${ramas || 'sin ramas'} activa${conocidas}${esp}`;
    })
    .join('\n');
}

export function textoFicha(ficha: FichaParaTexto, fecha: FechaMundo): string {
  const datos = (ficha.datos ?? {}) as Record<string, unknown>;
  const basicos = (datos.basicos ?? {}) as Record<string, unknown>;
  const perfil = (datos.perfil ?? {}) as Record<string, unknown>;
  const atr = leerAtributos(ficha.atributos);
  const cuerpo = leerCuerpo(ficha.cuerpo);
  const nivel = nivelPorExp(ficha.exp);
  const falta = expParaSiguienteNivel(ficha.exp);
  const siguiente = falta === null ? 'máx.' : String(expAcumuladaParaNivel(nivel + 1));
  const { barras } = calcularEstado({
    contadorAprendizaje: 0,
    misionActiva: null,
    ficha,
  });
  const rasgos = leerRasgos(datos)
    .map((r) => `- ${r.nombre} (${r.valor > 0 ? '+' : ''}${r.valor})`)
    .join('\n');

  return [
    'FICHA DE PERSONAJE',
    `Nombre: ${ficha.nombre}`,
    `Apodo: ${texto(basicos.apodo)}`,
    `Edad: ${texto(basicos.edad)}        Estación de cumpleaños: ${texto(basicos.estacionCumple)}`,
    `Sexo / género: ${texto(basicos.sexoGenero)}`,
    `Estatura / peso: ${texto(basicos.estaturaPeso)}`,
    `Aldea: ${NOMBRE_ALDEA[ficha.aldea] ?? ficha.aldea}    Clan: ${ficha.clan}`,
    `Rango shinobi: ${NOMBRE_RANGO[ficha.rango] ?? ficha.rango}`,
    `Nivel: ${nivel}    EXP: ${ficha.exp} / ${siguiente}`,
    `Fecha del mundo: día ${fecha.diaMundo} de ${NOMBRE_ESTACION[fecha.estacionMundo] ?? fecha.estacionMundo}, año ${fecha.anioMundo}`,
    '',
    'ATRIBUTOS',
    `FUE: ${atr.FUE} (MFUE ${modificador(atr.FUE)})   DES: ${atr.DES} (MDES ${modificador(atr.DES)})   ` +
      `CCK: ${atr.CCK} (MCCK ${modificador(atr.CCK)})   INT: ${atr.INT} (MINT ${modificador(atr.INT)})`,
    '',
    'ESTADÍSTICAS DE CUERPO',
    `Salud: ${cuerpo.salud}   Velocidad: ${cuerpo.velocidad}   Tenketsu: ${cuerpo.tenketsu}   Sigilo: ${cuerpo.sigilo}`,
    '',
    `PV: ${ficha.vidaActual} / ${barras!.vidaMax}    Chakra: ${ficha.chakraActual} / ${barras!.chakraMax}`,
    `Bingo: ${ficha.bingo} (${etiquetaDeFama(ficha.bingo)})`,
    '',
    `RYOS: ${ficha.ryos}`,
    '',
    'VIRTUDES / DEFECTOS',
    rasgos || '- ',
    ...(textoAmputaciones(datos.amputaciones) ? [`${textoAmputaciones(datos.amputaciones)} para siempre (amputación).`] : []),
    '',
    'ÁRBOLES DE HABILIDAD',
    textoArboles(datos.arboles),
    '',
    `ELEMENTOS: ${textoElementos(datos)}`,
    `TÉCNICAS DE ALDEA: ${texto(datos.tecnicasAldea)}`,
    `TÉCNICAS GENERALES: ${texto(datos.tecnicasGenerales)}`,
    `INVENTARIO: ${texto(datos.inventario)}`,
    'PERFIL',
    // El retrato SVG se ve en la app como avatar, no como texto.
    `- Psicología: ${texto(perfil.psicologia)}`,
    `- Apariencia: ${texto(perfil.apariencia)}`,
    `- Historia: ${texto(perfil.historia)}`,
    `EXTRAS: ${texto(datos.extras)}`,
    // Ninken de un Inuzuka: su ficha sale de la del PJ (motor: ninken.ts).
    ...(ninkenParaApp(ficha, [])?.lista ?? []).slice(0, 1).flatMap(({ atributos: a, cuerpo: c, vidaMax, chakraMax, tamano }) => [
      '',
      `NINKEN: ${ninkenDeFicha(ficha, Infinity).map((n) => `${n.nombre}${n.aspecto ? ` (${n.aspecto})` : ''}${n.alfa ? `, Alfa: «${n.alfa.nombre}» (${MEJORAS_ALFA[n.alfa.mejora].nombre})${n.alfa.descripcion ? `, ${n.alfa.descripcion}` : ''}` : ''}`).join('; ')}`,
      `Tamaño ${tamano}; FUE ${a.FUE}, DES ${a.DES}, CCK ${a.CCK}, INT ${a.INT}; Salud ${c.salud}, Velocidad ${c.velocidad}, Tenketsu ${c.tenketsu}, Sigilo ${c.sigilo}; ${vidaMax} PV y ${chakraMax} de Chakra. En combate entra solo, con su acción.`,
    ]),
  ].join('\n');
}
