import { readdir } from 'node:fs/promises';

import { ErrorHerramienta, type Herramienta } from '../claude.js';
import { buscarSeccion, indice, seccionesDe, tecnicasPJ } from '../documentos.js';
import { leerDoc } from '../prompts.js';
import { tecnicasSueltas } from '../tecnicas-sueltas.js';

/**
 * Herramientas para que Claude lea solo el trozo de los documentos que necesita
 * (normas, resúmenes, árboles y técnicas), en vez de llevarlos enteros en el prompt.
 */

function texto(valor: unknown, nombre: string): string {
  if (typeof valor !== 'string' || !valor.trim()) throw new ErrorHerramienta(`Falta «${nombre}»`);
  return valor.trim();
}

/** Lee secciones de unas normas. Creación y Normas usan las del jugador. */
export function leerNorma(rutaDocs: string, documento = 'normas-jugador.md'): Herramienta {
  return {
    definicion: {
      name: 'leer_norma',
      description:
        'Devuelve el texto completo de una o varias secciones de las normas, por su número (por ejemplo «8.1» o «13») o su título. Úsala siempre que necesites una regla que no tengas delante; no la recuerdes de memoria.',
      input_schema: {
        type: 'object',
        properties: { secciones: { type: 'array', items: { type: 'string' } } },
        required: ['secciones'],
        additionalProperties: false,
      },
      strict: true,
    },
    async ejecutar(entrada) {
      const lista = (entrada as { secciones?: unknown })?.secciones;
      if (!Array.isArray(lista) || lista.length === 0) throw new ErrorHerramienta('Indica al menos una sección');
      const secciones = await seccionesDe(rutaDocs, documento);
      const partes: string[] = [];
      for (const s of lista.slice(0, 6)) {
        const encontrada = buscarSeccion(secciones, texto(s, 'sección'));
        partes.push(encontrada ? encontrada.texto : `No existe la sección «${s}». Índice:\n${indice(secciones)}`);
      }
      return partes.join('\n\n---\n\n');
    },
  };
}

/** Documentos de consulta que puede leer cada modo, además de las normas. */
const CONSULTABLES = /^(resumen-clanes|tecnicas-(academia|aldeas|generales|invocaciones|senjutsu)|elemento-[a-z]+|clan-[a-z]+-[a-z]+)$/;

/** Solo para el narrador de la Sesión (decisión de Ivan, 19-11-2026): nunca en Creación ni en Normas. */
const DEL_NARRADOR = /^(personajes-del-mundo|tecnicas-npc|lore|fichas-npc|reglas-motor)$/;

export function leerDocumento(rutaDocs: string, opciones: { narrador?: boolean } = {}): Herramienta {
  return {
    definicion: {
      name: 'leer_documento',
      description:
        'Lee una sección de un documento de consulta: «resumen-clanes» (secciones por aldea o por clan, por ejemplo «Konoha» o «Hyūga»), «tecnicas-academia» (por árbol: «Taijutsu», «Defensivo», «Bukijutsu», «Resistencia»), «tecnicas-aldeas», «tecnicas-generales», «elemento-katon»… y «clan-<aldea>-<clan>» (por ejemplo «clan-konoha-hyuga»). El narrador también: «personajes-del-mundo», «tecnicas-npc», «lore», «fichas-npc» (cómo crear la ficha de un NPC, entero) y «reglas-motor» (las mecánicas de combate con todo su detalle, con los números de la sección 13: «13.6»; y lo propio de cada técnica o clan, por su nombre: «Ninken», «Clones», «Akimichi»). Sin sección, devuelve el índice del documento.',
      input_schema: {
        type: 'object',
        properties: { documento: { type: 'string' }, seccion: { type: 'string' } },
        required: ['documento', 'seccion'],
        additionalProperties: false,
      },
      strict: true,
    },
    async ejecutar(entrada) {
      const e = (entrada ?? {}) as { documento?: unknown; seccion?: unknown };
      const nombre = texto(e.documento, 'documento').replace(/\.md$/, '').toLowerCase();
      if (!CONSULTABLES.test(nombre) && !(opciones.narrador && DEL_NARRADOR.test(nombre))) {
        throw new ErrorHerramienta(`No puedes leer «${nombre}». Documentos: resumen-clanes, tecnicas-academia, tecnicas-aldeas, tecnicas-generales, tecnicas-invocaciones, tecnicas-senjutsu, elemento-<nombre>, clan-<aldea>-<clan>`);
      }
      const archivo = `${nombre}.md`;
      if (!(await readdir(rutaDocs)).includes(archivo)) throw new ErrorHerramienta(`No existe el documento «${nombre}»`);
      // Los archivos de clan y de elemento son un solo árbol: se devuelven enteros.
      if (/^(clan|elemento)-|^fichas-npc$/.test(nombre)) return leerDoc(rutaDocs, archivo);
      const secciones = await seccionesDe(rutaDocs, archivo);
      const consulta = typeof e.seccion === 'string' ? e.seccion.trim() : '';
      if (!consulta) return `Índice de ${nombre}:\n${indice(secciones)}`;
      const s = buscarSeccion(secciones, consulta);
      if (!s) throw new ErrorHerramienta(`No hay sección «${consulta}» en ${nombre}. Índice:\n${indice(secciones)}`);
      return s.texto;
    },
  };
}

export function leerTecnica(rutaDocs: string): Herramienta {
  return {
    definicion: {
      name: 'leer_tecnica',
      description:
        'Devuelve una o varias técnicas por su ID (por ejemplo «HYUG001R», «INGA101B» o, de aldea y generales, «KONNIN»), con su árbol y rama.',
      input_schema: {
        type: 'object',
        properties: { ids: { type: 'array', items: { type: 'string' } } },
        required: ['ids'],
        additionalProperties: false,
      },
      strict: true,
    },
    async ejecutar(entrada) {
      const ids = (entrada as { ids?: unknown })?.ids;
      if (!Array.isArray(ids) || ids.length === 0) throw new ErrorHerramienta('Indica al menos un ID');
      const tecnicas = await tecnicasPJ(rutaDocs);
      const sueltas = await tecnicasSueltas(rutaDocs);
      return ids
        .slice(0, 20)
        .map((id) => {
          const clave = String(id).trim().toUpperCase();
          const t = tecnicas.get(clave);
          if (t) return `${t.lugar} (${t.documento})\n${t.texto}`;
          const s = sueltas.get(clave);
          return s ? `${s.clase === 'aldea' ? `Técnica de aldea (${s.aldea})` : 'Técnica general'}\n${s.texto}` : `No existe la técnica «${id}».`;
        })
        .join('\n\n');
    },
  };
}
