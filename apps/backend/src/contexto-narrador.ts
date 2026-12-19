/**
 * Contexto del narrador por cambios (decisión de Ivan, 19-12-2026).
 *
 * La ficha, la misión, los NPC, el diario… se mandan enteros una vez y se quedan en
 * la conversación (en caché, como un mensaje de sistema delante de la respuesta de
 * Claude de ese turno). En los turnos siguientes solo se añade lo que ha cambiado
 * (las líneas nuevas o distintas); si no cambia nada, no se añade nada.
 * El estado del combate va aparte: cada turno el último, al final y sin guardarse.
 * En combate la ficha se queda quieta (la Vida y el Chakra al día van en el combate).
 *
 * Lo que Claude «ya sabe» se calcula solo con los turnos que van en la ventana de
 * historial: si el turno con la ficha entera se queda fuera, se vuelve a mandar entera.
 * Los números de verdad siempre están en la base de datos; esto es solo lo que lee Claude.
 */

/** Orden y etiqueta de cada parte. */
export const PARTES = [
  ['fecha', 'fecha_del_mundo'],
  ['ficha', 'ficha_del_pj'],
  ['origenes', 'origenes'],
  ['mision', 'mision'],
  ['npcs', 'npcs'],
  ['escena', 'npcs_en_escena'],
  ['diario', 'diario'],
  ['historia', 'historia'],
  ['guia', 'guia_del_momento'],
] as const;
export type Parte = (typeof PARTES)[number][0];
export type Partes = Partial<Record<Parte, string>>;

/** Lo que se guarda con la respuesta de Claude: el texto que leyó y cómo quedó cada parte. */
export interface Enviado {
  texto: string;
  /** Texto entero de cada parte tras este turno; `completo`: se mandó entera, no solo sus cambios. */
  partes: Partial<Record<Parte, { texto: string; completo: boolean }>>;
}

/**
 * Lo que Claude tiene ya en la conversación, turno a turno. Unos cambios solo valen
 * si la parte entera va antes en la misma conversación.
 */
export function loQueSabe(enviados: Enviado[]): Partes {
  const sabe: Partes = {};
  for (const e of enviados) {
    for (const [k, p] of Object.entries(e.partes) as [Parte, { texto: string; completo: boolean }][]) {
      if (p.completo || k in sabe) sabe[k] = p.texto;
    }
  }
  return sabe;
}

/** Clave de una línea para saber si es la misma con otro valor («PV: …», «- Hayate (…»). */
function claveDe(linea: string): string {
  const i = linea.indexOf(':');
  return (i > 0 && i < 40 ? linea.slice(0, i) : linea.slice(0, 20)).trim();
}

/** Líneas nuevas o cambiadas, y las que ya no están; null si sale más corto mandarla entera. */
export function cambiosDeTexto(antes: string, ahora: string): string | null {
  const viejas = antes.split('\n');
  const nuevas = ahora.split('\n');
  const setViejas = new Set(viejas);
  const setNuevas = new Set(nuevas);
  const añadidas = nuevas.filter((l) => l.trim() && !setViejas.has(l));
  const clavesNuevas = new Set(añadidas.map(claveDe));
  const quitadas = viejas.filter((l) => l.trim() && !setNuevas.has(l) && !clavesNuevas.has(claveDe(l)));
  const lineas = [...añadidas, ...quitadas.map((l) => `Ya no: ${l.replace(/^- /, '')}`)];
  const texto = lineas.join('\n');
  return texto.length > ahora.length * 0.6 ? null : texto;
}

/**
 * Lo que hay que añadir este turno: cada parte que ha cambiado, entera la primera vez
 * (o si los cambios ocupan casi lo mismo) y si no solo sus cambios. `quietas`: partes
 * que no se tocan este turno (la ficha en combate).
 */
export function contextoNuevo(actual: Partes, sabe: Partes, quietas: Parte[] = []): Enviado | null {
  const bloques: string[] = [];
  const partes: Enviado['partes'] = {};
  for (const [k, etiqueta] of PARTES) {
    if (quietas.includes(k)) continue;
    const ahora = actual[k] ?? '';
    const antes = sabe[k];
    if (antes === ahora || (antes === undefined && !ahora)) continue;
    if (!ahora) {
      bloques.push(`<${etiqueta}>\nYa no aplica: lo que había aquí antes ya no vale.\n</${etiqueta}>`);
      partes[k] = { texto: '', completo: true };
      continue;
    }
    const cambios = antes ? cambiosDeTexto(antes, ahora) : null;
    if (cambios) {
      bloques.push(`<${etiqueta} solo_cambios="sí">\nCambios desde la última vez (el resto sigue como estaba):\n${cambios}\n</${etiqueta}>`);
      partes[k] = { texto: ahora, completo: false };
    } else {
      bloques.push(`<${etiqueta}>\n${ahora}\n</${etiqueta}>`);
      partes[k] = { texto: ahora, completo: true };
    }
  }
  return bloques.length ? { texto: bloques.join('\n\n'), partes } : null;
}
