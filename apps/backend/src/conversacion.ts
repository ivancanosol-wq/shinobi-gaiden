/**
 * Modo conversación (decisión de Ivan, 19-12-2026; normas 1.11).
 *
 * El narrador (Opus) abre una conversación con `empezar_conversacion`: quiénes están
 * en la escena, de qué va la charla y su objetivo, que dice cuándo termina. Mientras
 * dura, contesta Sonnet con un prompt pequeño (los NPC presentes, el PJ en breve, la
 * escena, el sentido y el objetivo, y cómo se narra), sin normas de juego ni
 * herramientas de combate: cada réplica cuesta mucho menos que una del narrador.
 *
 * Termina cuando Sonnet llama a `terminar_conversacion` (objetivo cumplido o fallado,
 * despedida, o el PJ hace algo que no es hablar) o al llegar a MAX_REPLICAS. El resumen
 * se guarda como hecho de los NPC y el narrador lo recibe en su siguiente turno para
 * seguir la escena y ajustar el Vínculo si toca.
 */
import type Anthropic from '@anthropic-ai/sdk';
import { tratoPorVinculo } from '@shinobi/motor';

import { ErrorHerramienta, MODELO_CREACION, type Herramienta, type PeticionNarrador } from './claude.js';
import type { MensajeChat, PartidaCargada } from './datos.js';
import type { DatosSesion } from './datos-sesion.js';
import { seccionesDe } from './documentos.js';
import { hechosParaNarrador } from './memoria.js';

/** Modelo de las réplicas de la conversación. */
export const MODELO_CONVERSACION = MODELO_CREACION;
/** Red de seguridad: pasado este número de réplicas, la conversación se cierra sola. */
export const MAX_REPLICAS = 12;

export interface Conversacion {
  /** NPC importantes presentes (nombres exactos de sus fichas). */
  personajes: string[];
  /** Otros presentes sin ficha de NPC importante, con cómo son. */
  otros?: string;
  escena: string;
  sentido: string;
  objetivo: string;
  /** Inicio (ISO): los mensajes del chat desde aquí son la conversación. */
  inicio: string;
  replicas: number;
}

export interface ConversacionTerminada {
  motivo: MotivoFin;
  resumen: string;
  personajes: string[];
}

export const MOTIVOS = ['objetivo', 'despedida', 'accion', 'tope'] as const;
export type MotivoFin = (typeof MOTIVOS)[number];

type Estado = Awaited<ReturnType<DatosSesion['contexto']>>;

const esquema = (props: Record<string, object>, requeridos = Object.keys(props)) => ({
  type: 'object' as const,
  properties: props,
  required: requeridos,
  additionalProperties: false,
});

function texto(v: unknown, nombre: string): string {
  if (typeof v !== 'string' || !v.trim()) throw new ErrorHerramienta(`Falta «${nombre}»`);
  return v.trim();
}

export function conversacionDe(estado: Estado): Conversacion | null {
  return (estado.mision?.estado.conversacion as Conversacion | undefined) ?? null;
}

/** Herramienta del narrador para abrir una conversación. */
export function herramientaEmpezarConversacion(ctx: { sesion: DatosSesion; estado: Estado }): Herramienta {
  return {
    definicion: {
      name: 'empezar_conversacion',
      description:
        'Abre una conversación de varias réplicas entre el PJ y los NPC de la escena (normas 1.11; decisión de Ivan, 19-12-2026): mientras dure, las réplicas de los NPC las da otra voz con un prompt pequeño, y tú vuelves cuando termine, con su resumen. Úsala cuando el PJ empieza a hablar con alguien y la charla va a durar (un reproche de un padre, un interrogatorio, negociar con un mercader), no para una frase suelta. Solo en misión y sin combate. personajes: nombres exactos de los NPC importantes presentes (consulta antes su ficha si no la tienes). otros: los presentes sin ficha y cómo son (opcional). escena: dónde están y qué acaba de pasar. sentido: de qué va la charla («padre e hijo; el padre sospecha de Kagemaru»). objetivo: qué quieren los NPC de la charla y cuándo termina («que Takeo le cuente lo del haori verde; termina si lo cuenta, se niega claramente o se va»). Después de llamarla, escribe solo la apertura (lo primero que dicen o hacen los NPC) y para.',
      input_schema: esquema(
        {
          personajes: { type: 'array', items: { type: 'string' } },
          otros: { type: 'string' },
          escena: { type: 'string' },
          sentido: { type: 'string' },
          objetivo: { type: 'string' },
        },
        ['personajes', 'escena', 'sentido', 'objetivo'],
      ),
    },
    async ejecutar(e) {
      const m = ctx.estado.mision;
      if (!m) throw new ErrorHerramienta('No hay misión en curso: empieza antes la misión.');
      if (m.estado.combate) throw new ErrorHerramienta('Hay un combate en curso: la conversación se abre fuera de combate.');
      if (m.estado.conversacion) throw new ErrorHerramienta('Ya hay una conversación abierta.');
      const { personajes, otros, escena, sentido, objetivo } = (e ?? {}) as Record<string, unknown>;
      const pedidos = Array.isArray(personajes) ? personajes.map((n) => String(n).trim()).filter(Boolean) : [];
      const presentes: string[] = [];
      const sinFicha: string[] = [];
      for (const n of pedidos) {
        const npc = ctx.estado.npcs.find((x) => x.nombre.toLowerCase() === n.toLowerCase());
        if (npc) {
          if (!presentes.includes(npc.nombre)) presentes.push(npc.nombre);
        } else sinFicha.push(n);
      }
      if (sinFicha.length) {
        throw new ErrorHerramienta(
          `Sin ficha de NPC importante: ${sinFicha.join(', ')}. Guárdalos con guardar_npc o descríbelos en «otros».`,
        );
      }
      const otrosTexto = typeof otros === 'string' && otros.trim() ? otros.trim() : undefined;
      if (presentes.length === 0 && !otrosTexto) throw new ErrorHerramienta('Indica al menos un NPC en «personajes» u «otros».');
      const conversacion: Conversacion = {
        personajes: presentes,
        ...(otrosTexto ? { otros: otrosTexto } : {}),
        escena: texto(escena, 'escena'),
        sentido: texto(sentido, 'sentido'),
        objetivo: texto(objetivo, 'objetivo'),
        inicio: new Date().toISOString(),
        replicas: 0,
      };
      const { conversacionTerminada: _, ...resto } = m.estado;
      m.estado = { ...resto, conversacion };
      await ctx.sesion.actualizarMision(m.id, { estado: m.estado });
      return {
        abierta: true,
        aviso: 'Escribe ahora solo la apertura (lo primero que dicen o hacen los NPC) y para. Las réplicas siguientes no las escribes tú.',
      };
    },
  };
}

/** Cierra la conversación: hecho para los NPC y nota para el narrador. */
export async function cerrarConversacion(
  sesion: DatosSesion,
  partida: PartidaCargada,
  estado: Estado,
  motivo: MotivoFin,
  resumen: string,
): Promise<ConversacionTerminada | null> {
  const m = estado.mision;
  const c = conversacionDe(estado);
  if (!m || !c) return null;
  const terminada: ConversacionTerminada = { motivo, resumen, personajes: c.personajes };
  const { conversacion: _, ...resto } = m.estado;
  m.estado = { ...resto, conversacionTerminada: terminada };
  await sesion.actualizarMision(m.id, { estado: m.estado });
  await sesion.anotarHistoria(partida.id, fechaMundo(partida), `Conversación (${c.sentido}): ${resumen}`, c.personajes);
  return terminada;
}

function fechaMundo(p: PartidaCargada): string {
  const estaciones: Record<string, string> = { PRIMAVERA: 'primavera', VERANO: 'verano', OTONO: 'otoño', INVIERNO: 'invierno' };
  return `día ${p.diaMundo} de ${estaciones[p.estacionMundo] ?? p.estacionMundo}, año ${p.anioMundo}`;
}

/** Lo que el narrador lee en su turno siguiente al cierre (no se guarda en el historial). */
export function notaParaNarrador(t: ConversacionTerminada): string {
  const porque: Record<MotivoFin, string> = {
    objetivo: 'se cumplió o se falló su objetivo',
    despedida: 'el PJ se despidió',
    accion: 'el PJ hizo algo que no es hablar: su último mensaje es tuyo',
    tope: 'llegó al tope de réplicas',
  };
  return `<conversacion_terminada>\nAcaba de terminar la conversación (${porque[t.motivo]}). Resumen: ${t.resumen}\nLas réplicas están en el historial. Sigue tú la escena desde ahí y, si lo hablado lo merece, ajusta el Vínculo de ${t.personajes.join(', ') || 'los NPC'} con la marca <vinculo>.\n</conversacion_terminada>`;
}

const ROL_CONVERSACION = `Das voz a los NPC presentes en una conversación de una partida de rol de ninjas (Las Crónicas Shinobi), en la app. El jugador lleva a su PJ; tú, solo a los NPC.

- Cada respuesta: lo que dicen y hacen los NPC presentes, con su gesto, como reacción a lo último del PJ. Para en cuanto uno se dirige al PJ o espera su respuesta. De uno a tres párrafos cortos.
- Nunca escribas lo que el PJ dice, hace, piensa o siente, ni repitas o reescribas lo que escribió el jugador: sigue desde ahí.
- Cada NPC habla según su ficha, su Vínculo con el PJ (cómo le trata) y lo que sabe. No sueltan sus secretos sin motivo.
- Sin listas de opciones ni preguntas al jugador fuera del rol. Texto plano, sin Markdown; segunda persona para el PJ y el entorno, tercera para los NPC.
- Solo conversación: no hay tiradas, técnicas ni combate. No inventes resultados de juego (daño, objetos, recompensas).
- Cuando se cumpla o se falle claramente el objetivo, o el PJ se despida, escribe la última réplica y llama a terminar_conversacion con un resumen de lo hablado (qué se dijo de importante y cómo quedan).
- Si el jugador hace algo que no es hablar (atacar, usar una técnica, irse a otro sitio, robar, moverse en secreto), llama a terminar_conversacion con motivo «accion» y no escribas nada: lo narra el narrador.`;

/** Herramienta de Sonnet para cerrar la conversación. */
function herramientaTerminar(sesion: DatosSesion, partida: PartidaCargada, estado: Estado): Herramienta {
  return {
    definicion: {
      name: 'terminar_conversacion',
      description:
        'Cierra la conversación. motivo: «objetivo» (se cumplió o se falló), «despedida» (el PJ se despide o la charla se acaba sola) o «accion» (el PJ hace algo que no es hablar; entonces no escribas nada). resumen: qué se dijo de importante y cómo quedan (dos o tres frases, en tercera persona).',
      input_schema: esquema({ motivo: { type: 'string', enum: ['objetivo', 'despedida', 'accion'] }, resumen: { type: 'string' } }),
    },
    async ejecutar(e) {
      const { motivo, resumen } = (e ?? {}) as Record<string, unknown>;
      if (motivo !== 'objetivo' && motivo !== 'despedida' && motivo !== 'accion') {
        throw new ErrorHerramienta('«motivo» debe ser objetivo, despedida o accion');
      }
      const t = await cerrarConversacion(sesion, partida, estado, motivo, texto(resumen, 'resumen'));
      if (!t) throw new ErrorHerramienta('No hay ninguna conversación abierta.');
      return motivo === 'accion' ? { cerrada: true, aviso: 'No escribas nada más: lo narra el narrador.' } : { cerrada: true };
    },
  };
}

/** PJ en breve, para que los NPC sepan con quién hablan. */
function pjEnBreve(f: NonNullable<PartidaCargada['ficha']>): string {
  const datos = (f.datos ?? {}) as Record<string, unknown>;
  const basicos = (datos.basicos ?? {}) as Record<string, unknown>;
  const perfil = (datos.perfil ?? {}) as Record<string, unknown>;
  const s = (v: unknown) => (typeof v === 'string' || typeof v === 'number' ? String(v) : '');
  return [
    `${f.nombre}${s(basicos.apodo) ? ` («${s(basicos.apodo)}»)` : ''}, ${s(basicos.edad) ? `${s(basicos.edad)} años, ` : ''}clan ${f.clan}, rango ${f.rango.toLowerCase()}.`,
    s(basicos.sexoGenero) && `Sexo / género: ${s(basicos.sexoGenero)}.`,
    s(perfil.apariencia) && `Apariencia: ${s(perfil.apariencia)}`,
    s(perfil.psicologia) && `Psicología: ${s(perfil.psicologia)}`,
  ]
    .filter(Boolean)
    .join('\n');
}

/** Petición de una réplica de la conversación. */
export async function peticionConversacion(ctx: {
  sesion: DatosSesion;
  partida: PartidaCargada;
  estado: Estado;
  rutaDocs: string;
  previos: MensajeChat[];
  contenido: string;
  conversacion: Conversacion;
  historial: (previos: MensajeChat[], nuevo: string) => Anthropic.MessageParam[];
}): Promise<PeticionNarrador> {
  const c = ctx.conversacion;
  const f = ctx.partida.ficha!;
  const presentes = ctx.estado.npcs.filter((n) => c.personajes.includes(n.nombre));
  const hechos = await ctx.sesion.hechosDe(ctx.partida.id, c.personajes);
  const fichas = presentes.map((n) =>
    JSON.stringify({
      nombre: n.nombre,
      papel: n.papel,
      rango: n.rango,
      estado: n.estado,
      vinculo: n.vinculo,
      trato: tratoPorVinculo(n.vinculo),
      ...n.ficha,
      hechos: hechosParaNarrador(hechos.filter((h) => h.personajes.includes(n.nombre))),
    }),
  );
  const secciones = await seccionesDe(ctx.rutaDocs, 'normas-juego-shinobi.md');
  const comoNarrar = ['1.10', '1.11'].map((id) => secciones.find((s) => s.id === id)?.texto ?? '').join('\n\n');
  const sistema = [
    ROL_CONVERSACION,
    `<como_narrar>\n${comoNarrar}\n</como_narrar>`,
    `<pj>\n${pjEnBreve(f)}\n</pj>`,
    `<personajes>\n${fichas.join('\n') || 'Ninguno con ficha.'}\n</personajes>`,
    ...(c.otros ? [`<otros_presentes>\n${c.otros}\n</otros_presentes>`] : []),
    `<escena>\n${c.escena}\n</escena>`,
    `<sentido>\n${c.sentido}\n</sentido>`,
    `<objetivo>\n${c.objetivo}\n</objetivo>`,
  ].join('\n\n');
  // El contador va detrás del último mensaje, no en el sistema: si cambiara el sistema en cada
  // réplica, la caché no serviría y se escribiría entera cada vez (medido en la partida del 27-12-2026).
  const contador = `Réplica ${c.replicas + 1} de ${MAX_REPLICAS} como mucho: si se acerca el tope, encamina la charla a su final.`;
  // La conversación empieza en la apertura del narrador.
  const desde = new Date(c.inicio).getTime();
  const charla = ctx.previos.filter((m) => new Date(m.creadoEn).getTime() >= desde);
  return {
    sistema: [{ type: 'text', text: sistema }],
    contexto: contador,
    mensajes: ctx.historial(charla, ctx.contenido) as Anthropic.Beta.BetaMessageParam[],
    modelo: MODELO_CONVERSACION,
    esfuerzo: 'low',
    herramientas: [herramientaTerminar(ctx.sesion, ctx.partida, ctx.estado)],
    conversacion: true,
  };
}
