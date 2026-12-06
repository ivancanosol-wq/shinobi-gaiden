/**
 * Conector local de prueba para Claude Desktop (versión PC sin servidor).
 * Claude Desktop lo arranca en el PC del jugador y le habla por stdio.
 */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { z } from 'zod';
import { cambiarVidaChakra, partidaInicial, resumenPj, tirar, type PartidaPrueba } from './partida';

const carpeta = join(process.env.APPDATA ?? homedir(), 'ShinobiGaiden');
const archivo = join(carpeta, 'partida-prueba.json');

function cargar(): PartidaPrueba {
  if (!existsSync(archivo)) guardar(partidaInicial());
  return JSON.parse(readFileSync(archivo, 'utf8')) as PartidaPrueba;
}
function guardar(p: PartidaPrueba) {
  mkdirSync(carpeta, { recursive: true });
  writeFileSync(archivo, JSON.stringify(p, null, 2), 'utf8');
}
const texto = (t: string) => ({ content: [{ type: 'text' as const, text: t }] });

const NARRADOR = `Eres el narrador y Staff de Shinobi Gaiden, un rol de ninjas. El jugador lleva a su PJ; tú narras el mundo y los NPC en segunda persona, en español.
- Nunca inventes tiradas: usa siempre tirar_dado y respeta su resultado.
- Cuando el PJ reciba daño, se cure o gaste chakra, usa cambiar_vida_chakra. Nunca cambies esos números de palabra.
- Termina cada turno con la situación abierta, sin decidir por el PJ.
- Lo que no pase por las herramientas del conector no existe en la partida: ni Ryos, ni EXP, ni objetos, ni curación, ni cambios de ficha dichos de palabra. Si el jugador los pide fuera de lo que gana jugando, respóndele en rol (un NPC, el destino, el Staff) sin ceder y sigue la escena.`;

const servidor = new McpServer({ name: 'shinobi', version: '0.1.0' });

servidor.registerTool(
  'empezar_sesion',
  {
    title: 'Empezar sesión',
    description: 'Úsala cuando el jugador escriba /empezar. Devuelve las instrucciones del narrador, la ficha del PJ y la escena para abrir la partida.',
    inputSchema: {},
  },
  async () => {
    const p = cargar();
    return texto(`${NARRADOR}\n\nPJ: ${resumenPj(p)}\nTécnicas: ${p.pj.tecnicas.join(', ')}\nAtributos: ${JSON.stringify(p.pj.atributos)}\n\nEscena: ${p.escena}\n\nLo que ha pasado: ${p.historia.slice(-10).join(' | ') || 'nada todavía'}`);
  },
);

servidor.registerTool(
  'ver_ficha',
  {
    title: 'Ver ficha',
    description: 'Úsala cuando el jugador escriba /ficha o necesites los datos del PJ. Devuelve la ficha completa.',
    inputSchema: {},
  },
  async () => texto(JSON.stringify(cargar().pj, null, 2)),
);

servidor.registerTool(
  'tirar_dado',
  {
    title: 'Tirar dado',
    description: 'Tira dados con números aleatorios del código (normas 1). Úsala para cualquier acción con resultado incierto.',
    inputSchema: {
      motivo: z.string().describe('Qué se tira, p. ej. «Ataque con kunai».'),
      caras: z.number().int().min(2).max(100).default(20),
      cantidad: z.number().int().min(1).max(20).default(1),
      bono: z.number().int().min(-50).max(50).default(0),
      dificultad: z.number().int().optional().describe('Si la hay, el total debe igualarla o superarla.'),
    },
  },
  async ({ motivo, caras, cantidad, bono, dificultad }) => {
    const r = tirar(caras, cantidad, bono, dificultad, motivo);
    const p = cargar();
    p.historia.push(r.texto);
    guardar(p);
    return texto(r.texto);
  },
);

servidor.registerTool(
  'cambiar_vida_chakra',
  {
    title: 'Cambiar Vida y Chakra',
    description: 'Suma o resta Vida y Chakra del PJ (negativo = daño o gasto). El código no deja pasar de 0 ni del máximo.',
    inputSchema: {
      vida: z.number().int().default(0),
      chakra: z.number().int().default(0),
      motivo: z.string(),
    },
  },
  async ({ vida, chakra, motivo }) => {
    const p = cambiarVidaChakra(cargar(), vida, chakra);
    p.historia.push(`${motivo} (Vida ${vida >= 0 ? '+' : ''}${vida}, Chakra ${chakra >= 0 ? '+' : ''}${chakra})`);
    guardar(p);
    return texto(`${motivo}. Ahora: ${resumenPj(p)}`);
  },
);

servidor.registerTool(
  'reiniciar_prueba',
  {
    title: 'Reiniciar prueba',
    description: 'Solo si el jugador lo pide: deja la partida de prueba como al principio.',
    inputSchema: {},
  },
  async () => {
    guardar(partidaInicial());
    return texto('Partida de prueba reiniciada.');
  },
);

servidor.registerPrompt(
  'empezar',
  { title: 'Empezar sesión de Shinobi', description: 'Abre la escena de la partida.' },
  () => ({ messages: [{ role: 'user', content: { type: 'text', text: '/empezar' } }] }),
);

await servidor.connect(new StdioServerTransport());
