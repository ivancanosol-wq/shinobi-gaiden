/**
 * Comprueba la entrada de una herramienta contra su `input_schema` (el subconjunto
 * de JSON Schema que usan nuestras herramientas: object, array, string, number,
 * integer, boolean, enum, required, additionalProperties). Las herramientas sin
 * `strict` no tienen la garantía de la API, así que esto hace de red: si falla,
 * el motivo vuelve a Claude como error y corrige la llamada.
 *
 * Devuelve el primer problema encontrado o null si la entrada vale.
 */
export function problemaDeEntrada(esquema: unknown, valor: unknown, ruta = 'entrada'): string | null {
  const s = (esquema ?? {}) as {
    type?: string | string[];
    enum?: unknown[];
    properties?: Record<string, unknown>;
    required?: string[];
    additionalProperties?: boolean;
    items?: unknown;
    anyOf?: unknown[];
  };
  if (s.anyOf) {
    return s.anyOf.some((op) => problemaDeEntrada(op, valor, ruta) === null) ? null : `${ruta} no tiene un formato válido`;
  }
  const tipos = s.type === undefined ? [] : Array.isArray(s.type) ? s.type : [s.type];
  if (tipos.length && !tipos.some((t) => esDelTipo(t, valor))) return `${ruta} debe ser ${tipos.join(' o ')}`;
  if (s.enum && !s.enum.some((e) => e === valor)) return `${ruta} debe ser uno de: ${s.enum.map((e) => JSON.stringify(e)).join(', ')}`;
  if (valor && typeof valor === 'object' && !Array.isArray(valor) && (s.properties || s.required)) {
    const obj = valor as Record<string, unknown>;
    for (const r of s.required ?? []) if (obj[r] === undefined) return `falta ${ruta}.${r}`;
    for (const [k, v] of Object.entries(obj)) {
      const sub = s.properties?.[k];
      if (sub === undefined) {
        if (s.additionalProperties === false) return `${ruta}.${k} no existe en esta herramienta`;
        continue;
      }
      const p = problemaDeEntrada(sub, v, `${ruta}.${k}`);
      if (p) return p;
    }
  }
  if (Array.isArray(valor) && s.items) {
    for (let i = 0; i < valor.length; i++) {
      const p = problemaDeEntrada(s.items, valor[i], `${ruta}[${i}]`);
      if (p) return p;
    }
  }
  return null;
}

function esDelTipo(tipo: string, v: unknown): boolean {
  switch (tipo) {
    case 'object':
      return !!v && typeof v === 'object' && !Array.isArray(v);
    case 'array':
      return Array.isArray(v);
    case 'string':
      return typeof v === 'string';
    case 'number':
      return typeof v === 'number' && Number.isFinite(v);
    case 'integer':
      return Number.isInteger(v);
    case 'boolean':
      return typeof v === 'boolean';
    case 'null':
      return v === null;
    default:
      return true;
  }
}
