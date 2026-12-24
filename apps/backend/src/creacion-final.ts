import type Anthropic from '@anthropic-ai/sdk';
import { nombreConClan } from '@shinobi/motor';

import { ErrorNarrador } from './claude.js';
import { opcionesCreacion, textoBorrador } from './creacion.js';
import type { Datos, PartidaCargada } from './datos.js';
import { buscarSeccion, seccionesDe } from './documentos.js';
import { gastoMicro } from './gasto.js';
import { comprobarBorrador, comprobarFicha, problemasPersonales, type Borrador } from './herramientas/ficha.js';
import type { DatosSesion } from './datos-sesion.js';
import { esInuzuka, leerNinken, ninkenDeFicha, type Ninken } from './ninken.js';
import { proponerNpcsIniciales } from './npcs-iniciales.js';
import type { Redactor } from './redactor.js';

/**
 * Final de la creación sin chat (decisión de Ivan, 19-11-2026): el jugador
 * pone en un formulario el nombre, los datos básicos, un par de rasgos de su
 * personalidad y, si quiere, su propia imagen. Claude hace una sola llamada
 * que escribe el perfil (psicología, apariencia, historia, extras) y el
 * retrato SVG si no hay imagen; el backend lo comprueba todo y guarda la ficha.
 */

export interface DatosFormulario {
  nombre: string;
  apodo: string;
  edad: number;
  estacionCumple: string;
  sexoGenero: string;
  estatura: string;
  peso: string;
  /** Un par de rasgos de su personalidad, con sus palabras. */
  personalidad: string;
  /** Opcional: cómo es por fuera, si el jugador quiere decirlo. */
  apariencia: string;
  /** Solo un Inuzuka: el nombre y el aspecto de su Ninken. */
  ninken?: Ninken | null;
  /** Opcional: su propia imagen (referencia visual, normas 5.1). */
  imagen?: { tipo: 'image/jpeg' | 'image/png' | 'image/webp'; base64: string } | null;
}

const TIPOS_IMAGEN = ['image/jpeg', 'image/png', 'image/webp'];
/** Unos 400 KB: basta para un retrato y no llena la base de datos. */
const MAX_BASE64 = 550_000;

const ROL_PERFIL = `Eres el Staff del juego de rol Las Crónicas Shinobi. El jugador acaba de crear su personaje (PJ) con formularios y te pasa sus datos. Escribe su perfil (normas 5.1) en una sola respuesta, en español y en texto plano (sin Markdown):

- psicologia: 2 a 4 frases a partir de los rasgos que da el jugador, coherentes con sus virtudes y defectos.
- apariencia: 2 o 3 frases. Si hay imagen, descríbela; si no, usa lo que diga el jugador y complétalo con rasgos propios de su clan (por ejemplo, los ojos blancos de un Hyūga).
- historia: un párrafo de 5 a 8 frases, alineado con el lore de su aldea y su clan, que una sus cinco orígenes en un solo pasado coherente y explique de forma natural sus virtudes y defectos (normas 5.4). Si dos orígenes parecen chocar, búscales una explicación. Siembra los ganchos sin revelarlos ni resolverlos: el jugador no conoce los ganchos. Es un estudiante de la academia (rango Academia, 14 años o más) a punto de su misión de academia. No uses personajes con nombre del mundo. Solo domina el elemento y las técnicas de su ficha (normas 12: los demás elementos se consiguen después, con misiones de aprendizaje); si la ficha dice que no tiene elementos, no domina ninguno.
- extras: los datos que piden sus virtudes y defectos (por ejemplo, el sentido de Capacidad Sensorial, la sustancia de una alergia o el objeto de Herencia Familiar), elegidos con coherencia; vacío si no hace falta ninguno.
- avatarSvg: si hay imagen, cadena vacía. Si no, un retrato sencillo de busto en SVG: viewBox="0 0 200 200", formas planas y colores coherentes con la apariencia, sin texto, sin scripts ni enlaces, menos de 6.000 caracteres.

No inventes reglas ni cambies nada de lo que el jugador eligió en los formularios.`;

const ESQUEMA = {
  type: 'object',
  properties: {
    psicologia: { type: 'string' },
    apariencia: { type: 'string' },
    historia: { type: 'string' },
    extras: { type: 'string' },
    avatarSvg: { type: 'string' },
  },
  required: ['psicologia', 'apariencia', 'historia', 'extras', 'avatarSvg'],
  additionalProperties: false,
};

interface Perfil {
  psicologia: string;
  apariencia: string;
  historia: string;
  extras: string;
  avatarSvg: string;
}

/** Problemas de lo que pone el jugador en el formulario (antes de gastar tokens). */
export function problemasFormulario(d: Partial<DatosFormulario>): string[] {
  const relleno = { psicologia: 'x', apariencia: 'x', historia: 'x' };
  const p = problemasPersonales({ ...d, inventario: [], extras: '', avatarSvg: '', perfil: relleno } as never);
  if (typeof d.personalidad !== 'string' || d.personalidad.trim().length < 3) p.push('Escribe un par de rasgos de su personalidad');
  if (d.imagen) {
    if (!TIPOS_IMAGEN.includes(d.imagen.tipo)) p.push('La imagen tiene que ser JPG, PNG o WebP');
    if (typeof d.imagen.base64 !== 'string' || !/^[A-Za-z0-9+/=]+$/.test(d.imagen.base64)) p.push('La imagen no se ha podido leer');
    else if (d.imagen.base64.length > MAX_BASE64) p.push('La imagen es demasiado grande');
  }
  return p;
}

export async function terminarCreacion(ctx: {
  datos: Datos;
  redactor: Redactor;
  rutaDocs: string;
  partida: PartidaCargada;
  jugadorId: string;
  borrador: Borrador;
  formulario: DatosFormulario;
  /** Para guardar los NPC importantes iniciales (normas 16); sin él no se preparan. */
  sesion?: DatosSesion;
}): Promise<void> {
  const { borrador, formulario: f } = ctx;
  if (ctx.partida.ficha) throw new ErrorNarrador(409, 'Tu personaje ya está creado');
  const { problemas, resumen } = await comprobarBorrador(borrador, ctx.rutaDocs);
  const delFormulario = problemasFormulario(f);
  if (!resumen || delFormulario.length) throw new ErrorNarrador(400, [...problemas, ...delFormulario].join('. '));

  // Normas 5.1: el apellido es el del clan; el jugador solo escribe el nombre de pila.
  const nombre = nombreConClan(f.nombre, resumen.clan);
  // Ivan, 24-12-2026: con la ficha de un Inuzuka se crea la de su Ninken.
  const ninken = !esInuzuka(resumen.clan) ? null : f.ninken?.nombre?.trim() ? leerNinken([f.ninken], { nombre, clan: resumen.clan }) : { ninken: ninkenDeFicha({ nombre, clan: resumen.clan }) };
  if (ninken && 'motivo' in ninken) throw new ErrorNarrador(400, ninken.motivo);
  const borradorTexto = textoBorrador(borrador, resumen, await opcionesCreacion(ctx.rutaDocs));
  const clan = buscarSeccion(await seccionesDe(ctx.rutaDocs, 'resumen-clanes.md'), resumen.clan)?.texto ?? resumen.clan;
  const sistema: Anthropic.TextBlockParam[] = [
    { type: 'text', text: ROL_PERFIL },
    {
      type: 'text',
      text:
        `<borrador>\n${borradorTexto}\n</borrador>\n\n<su_clan>\n${clan}\n</su_clan>\n\n` +
        `<origenes>\n${resumen.origenes.map((o) => `- ${o.bloque}: ${o.nombre}. ${o.significado} Gancho secreto: ${o.gancho}`).join('\n')}\n</origenes>`,
    },
  ];
  const datosTexto = [
    `Nombre: ${nombre}${f.apodo?.trim() ? ` (apodo: ${f.apodo.trim()})` : ''}`,
    `Edad: ${f.edad}. Estación de cumpleaños: ${f.estacionCumple}. Sexo o identidad de género: ${f.sexoGenero}. Estatura: ${f.estatura}. Peso: ${f.peso}.`,
    `Personalidad, en palabras del jugador: ${f.personalidad.trim()}`,
    f.apariencia?.trim() ? `Apariencia, en palabras del jugador: ${f.apariencia.trim()}` : 'El jugador no describe su apariencia.',
    ...(ninken ? [`Su Ninken: ${ninken.ninken[0]!.nombre}${ninken.ninken[0]!.aspecto ? `, ${ninken.ninken[0]!.aspecto}` : ''}. Nómbralo en su historia.`] : []),
    f.imagen ? 'Te adjunta su propia imagen como referencia visual.' : 'No hay imagen: haz tú el retrato.',
  ].join('\n');
  const contenido: Anthropic.Beta.BetaContentBlockParam[] = [
    ...(f.imagen ? [{ type: 'image' as const, source: { type: 'base64' as const, media_type: f.imagen.tipo, data: f.imagen.base64 } }] : []),
    { type: 'text', text: datosTexto },
  ];

  // Normas 16 (decisión de Ivan, 10-12-2026): a la vez que el perfil, Claude prepara
  // los unos 20 NPC importantes iniciales. Si falla, la creación sigue y el
  // narrador los crea sobre la marcha.
  const npcs = ctx.sesion
    ? proponerNpcsIniciales({
        datos: ctx.datos,
        redactor: ctx.redactor,
        rutaDocs: ctx.rutaDocs,
        jugadorId: ctx.jugadorId,
        pj: datosTexto,
        resumen,
      }).catch((error: unknown) => {
        console.error('No se han podido preparar los NPC iniciales:', error);
        return [];
      })
    : Promise.resolve([]);

  // Una llamada; si lo que devuelve no pasa la comprobación, una segunda con los motivos.
  let ultimo: string[] = [];
  for (let intento = 0; intento < 2; intento++) {
    const extra: Anthropic.Beta.BetaContentBlockParam[] = ultimo.length
      ? [{ type: 'text', text: `Tu respuesta anterior no pasó la comprobación del juego:\n- ${ultimo.join('\n- ')}\nCorrígelo.` }]
      : [];
    const r = await ctx.redactor({ sistema, contenido: [...contenido, ...extra], esquema: ESQUEMA });
    await ctx.datos.sumarGasto(ctx.jugadorId, gastoMicro(r.modelo, r.uso));
    const perfil = r.datos as Perfil;
    const { problemas: finales, ficha } = await comprobarFicha(
      {
        ...borrador,
        nombre,
        apodo: f.apodo ?? '',
        edad: f.edad,
        estacionCumple: f.estacionCumple,
        sexoGenero: f.sexoGenero,
        estatura: f.estatura,
        peso: f.peso,
        inventario: [],
        perfil: { psicologia: perfil.psicologia, apariencia: perfil.apariencia, historia: perfil.historia },
        extras: perfil.extras,
        avatarSvg: f.imagen ? '' : perfil.avatarSvg,
      },
      ctx.rutaDocs,
    );
    if (ficha) {
      if (ninken) (ficha.datos as Record<string, unknown>).ninken = ninken.ninken;
      if (f.imagen) {
        (ficha.datos.perfil as Record<string, unknown>).avatarImagen = `data:${f.imagen.tipo};base64,${f.imagen.base64}`;
      }
      await ctx.datos.guardarFicha(ctx.partida.id, ficha);
      for (const n of await npcs) await ctx.sesion!.guardarNpc(ctx.partida.id, n).catch((e: unknown) => console.error('NPC inicial no guardado:', n.nombre, e));
      return;
    }
    ultimo = finales;
  }
  throw new ErrorNarrador(502, `Claude no ha conseguido un perfil válido: ${ultimo.join('. ')}. Prueba de nuevo.`);
}
