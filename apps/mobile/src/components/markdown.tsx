import { createContext, useContext, useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { DibujoNormas } from '@/components/dibujos-normas';
import { hayIcono, IconoNormas } from '@/components/iconos-normas';
import { useTema } from '@/components/tema';
import { espacio, fuentes, radio } from '@/theme';

/**
 * Pinta el Markdown de las normas con el estilo de la app: párrafos, listas,
 * subtítulos, bloques de código y tablas. Las tablas anchas se convierten en
 * tarjetas (una por fila) para que se lean bien en el móvil.
 */

/** `icono`: el de un estado o el de algo del mapa, en vez del punto (iconos-normas.tsx). */
interface Item {
  nivel: number;
  texto: string;
  numero?: string;
  icono?: { clase: 'estado' | 'mapa'; nombre: string };
}

type Bloque =
  | { tipo: 'h3' | 'h4' | 'p'; texto: string }
  | {
      tipo: 'lista';
      items: Item[];
    }
  | { tipo: 'tabla'; cabecera: string[]; filas: string[][] }
  | { tipo: 'codigo'; texto: string }
  | { tipo: 'dibujo'; nombre: string }
  | { tipo: 'cita'; clase: 'importante' | 'ejemplo' | 'nota'; texto: string };

/**
 * Extras de la pantalla de Normas (fuera de ella no hay contexto y el texto se
 * pinta igual que antes): referencias «sección 13.6» que saltan a la sección y
 * palabras del glosario que se pueden tocar.
 */
export interface ExtrasNormas {
  /** ¿Existe esa sección? («13.6», «9»). */
  existe: (numero: string) => boolean;
  irA: (numero: string) => void;
  /** Alias del glosario → término. */
  terminos: Map<string, string>;
  verTermino: (termino: string) => void;
  /** ¿Es esta fila de tabla «lo tuyo» (tu nivel, tu rango, tus virtudes…)? */
  resaltar?: (cabecera: string[], fila: string[]) => boolean;
}
export const ContextoNormas = createContext<ExtrasNormas | null>(null);

const REF = /((?:normas,?\s+(?:secci[oó]n\s+)?|secci[oó]n(?:es)?\s+|tabla de\s+))?\b(\d{1,2}(?:\.\d{1,2})?)\b/g;

const celdas = (linea: string) =>
  linea
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());

/** Convierte líneas de Markdown en bloques. */
export function analizar(texto: string): Bloque[] {
  const lineas = texto.split('\n');
  const bloques: Bloque[] = [];
  let i = 0;
  while (i < lineas.length) {
    const l = lineas[i];
    if (!l.trim() || /^-{3,}\s*$/.test(l)) {
      i++;
    } else if (l.startsWith('```')) {
      const dentro: string[] = [];
      i++;
      while (i < lineas.length && !lineas[i].startsWith('```')) dentro.push(lineas[i++]);
      i++;
      bloques.push({ tipo: 'codigo', texto: dentro.join('\n') });
    } else if (l.startsWith('#### ')) {
      bloques.push({ tipo: 'h4', texto: l.slice(5) });
      i++;
    } else if (l.startsWith('### ')) {
      bloques.push({ tipo: 'h3', texto: l.slice(4) });
      i++;
    } else if (/^<!--\s*dibujo:\s*([\w-]+)\s*-->/.test(l)) {
      bloques.push({ tipo: 'dibujo', nombre: l.match(/dibujo:\s*([\w-]+)/)![1] });
      i++;
    } else if (l.startsWith('<!--')) {
      i++;
    } else if (l.startsWith('> ')) {
      const dentro: string[] = [];
      while (i < lineas.length && lineas[i].startsWith('>')) dentro.push(lineas[i++].replace(/^>\s?/, ''));
      let t = dentro.join(' ').trim();
      let clase: 'importante' | 'ejemplo' | 'nota' = 'nota';
      if (/^\*\*Importante:?\*\*/i.test(t)) clase = 'importante';
      else if (/^\*\*Ejemplo:?\*\*/i.test(t)) clase = 'ejemplo';
      if (clase !== 'nota') t = t.replace(/^\*\*[^*]+\*\*\s*/, '');
      bloques.push({ tipo: 'cita', clase, texto: t });
    } else if (l.startsWith('|')) {
      const tabla: string[] = [];
      while (i < lineas.length && lineas[i].startsWith('|')) tabla.push(lineas[i++]);
      const [cab, , ...resto] = tabla;
      bloques.push({
        tipo: 'tabla',
        cabecera: celdas(cab),
        filas: resto.map(celdas),
      });
    } else if (/^\s*([-*]|\d+\.) /.test(l)) {
      const items: Item[] = [];
      while (i < lineas.length && (/^\s*([-*]|\d+\.) /.test(lineas[i]) || /^\s{2,}\S/.test(lineas[i]))) {
        const m = lineas[i].match(/^(\s*)([-*]|\d+\.) (.*)$/);
        if (m) {
          const icono = m[3].match(/^<!--\s*(estado|mapa):\s*([\w-]+)\s*-->\s*/);
          items.push({
            nivel: Math.floor(m[1].length / 2),
            texto: icono ? m[3].slice(icono[0].length) : m[3],
            numero: /\d/.test(m[2]) ? m[2] : undefined,
            icono: icono ? { clase: icono[1] as 'estado' | 'mapa', nombre: icono[2] } : undefined,
          });
        }
        else if (items.length) items[items.length - 1].texto += ' ' + lineas[i].trim();
        i++;
      }
      bloques.push({ tipo: 'lista', items });
    } else {
      const parrafo: string[] = [];
      while (i < lineas.length && lineas[i].trim() && !/^(#|\||```|>|\s*([-*]|\d+\.) )/.test(lineas[i]))
        parrafo.push(lineas[i++].trim());
      bloques.push({ tipo: 'p', texto: parrafo.join(' ') });
    }
  }
  return bloques;
}

/** Negrita, cursiva y `código` dentro de una línea. */
export function Enlinea({ texto, estilo }: { texto: string; estilo?: object }) {
  const { paleta } = useTema();
  const partes = texto.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/g).filter(Boolean);
  return (
    <Text style={estilo}>
      {partes.map((p, k) =>
        p.startsWith('**') ? (
          <Text key={k} style={{ fontWeight: '700' }}>
            {p.slice(2, -2)}
          </Text>
        ) : p.startsWith('`') ? (
          <Text key={k} style={[styles.codigoLinea, { backgroundColor: paleta.superficieAlta }]}>
            {p.slice(1, -1)}
          </Text>
        ) : p.length > 2 && p.startsWith('*') ? (
          <Text key={k} style={{ fontStyle: 'italic' }}>
            {p.slice(1, -1)}
          </Text>
        ) : (
          <Enriquecido key={k} texto={p} antes={partes[k - 1]} />
        ),
      )}
    </Text>
  );
}

/**
 * Texto normal con referencias a secciones y términos del glosario tocables.
 * Las cifras que no son una sección existente se dejan como están.
 */
function Enriquecido({ texto, antes = '' }: { texto: string; antes?: string }): ReactNode {
  const extras = useContext(ContextoNormas);
  const { paleta } = useTema();
  if (!extras) return texto;
  // La pantalla marca con ⟦…⟧ la primera aparición de cada término en cada sección.
  const reTermino = /⟦([^⟧]+)⟧/g;

  // Trocea primero por referencias y luego por términos.
  const trozos: ReactNode[] = [];
  let ultimo = 0;
  let n = 0;
  const conTerminos = (t: string) => {
    const out: ReactNode[] = [];
    let u = 0;
    for (const m of t.matchAll(reTermino)) {
      const termino = extras.terminos.get(m[1]) ?? m[1];
      out.push(t.slice(u, m.index));
      out.push(
        <Text
          key={`t${n++}`}
          onPress={() => extras.verTermino(termino)}
          style={{ textDecorationLine: 'underline', textDecorationStyle: 'dotted', textDecorationColor: paleta.acento }}
        >
          {m[1]}
        </Text>,
      );
      u = m.index! + m[0].length;
    }
    out.push(t.slice(u));
    return out;
  };
  for (const m of texto.matchAll(REF)) {
    const numero = m[2];
    // Una cifra suelta solo es referencia si va con «sección» o es tipo 13.6.
    if (!m[1] && !numero.includes('.')) continue;
    // «personajes-del-mundo.md, sección 6» no es una sección de las normas.
    if (/\.md`?\s*$/.test(antes) && !/normas/.test(antes) && !texto.slice(0, m.index).trim().replace(/^,/, '').trim()) continue;
    // Si el subapartado no existe en esta versión (p. ej. 16.2), se va a su sección.
    const destino = extras.existe(numero) ? numero : extras.existe(numero.split('.')[0]) ? numero.split('.')[0] : null;
    if (!destino) continue;
    trozos.push(...conTerminos(texto.slice(ultimo, m.index)));
    trozos.push(
      <Text
        key={`r${n++}`}
        onPress={() => extras.irA(destino)}
        style={{ color: paleta.acentoTinta, fontWeight: '700', textDecorationLine: 'underline' }}
      >
        {m[0]}
      </Text>,
    );
    ultimo = m.index! + m[0].length;
  }
  trozos.push(...conTerminos(texto.slice(ultimo)));
  return <>{trozos}</>;
}

/** Con true, toda tabla sale en tarjetas aunque sea estrecha (Catálogo de técnicas: todas las ramas iguales). */
const ContextoTarjetas = createContext(false);

export function Markdown({ texto, tablasEnTarjetas = false }: { texto: string; tablasEnTarjetas?: boolean }) {
  return (
    <ContextoTarjetas.Provider value={tablasEnTarjetas}>
      <View style={styles.contenedor}>
        {analizar(texto).map((b, k) => (
          <PintaBloque key={k} bloque={b} />
        ))}
      </View>
    </ContextoTarjetas.Provider>
  );
}

function PintaBloque({ bloque }: { bloque: Bloque }): ReactNode {
  const { paleta, texto } = useTema();
  switch (bloque.tipo) {
    case 'h3':
      return (
        <View style={styles.h3}>
          <Text style={[styles.h3Texto, { color: paleta.sello }]}>{bloque.texto}</Text>
          <View style={[styles.h3Linea, { backgroundColor: paleta.borde }]} />
        </View>
      );
    case 'h4':
      return <Enlinea texto={bloque.texto} estilo={[styles.h4, { color: paleta.texto }]} />;
    case 'p':
      return <Enlinea texto={bloque.texto} estilo={texto.cuerpo} />;
    case 'codigo':
      return (
        <ScrollView horizontal style={[styles.codigo, { backgroundColor: paleta.fondo, borderColor: paleta.borde }]}>
          <Text style={[styles.codigoTexto, { color: paleta.texto }]}>{bloque.texto}</Text>
        </ScrollView>
      );
    case 'lista':
      return (
        <View style={styles.lista}>
          {bloque.items.map((it, k) => (
            <View key={k} style={[styles.item, { paddingLeft: it.nivel * 16 }]}>
              {it.icono && hayIcono(it.icono.clase, it.icono.nombre) ? (
                <IconoNormas {...it.icono} />
              ) : (
                <Text style={[styles.vineta, { color: paleta.acentoTinta }]}>{it.numero ?? (it.nivel ? '◦' : '•')}</Text>
              )}
              <Enlinea texto={it.texto} estilo={[texto.cuerpo, { flex: 1 }]} />
            </View>
          ))}
        </View>
      );
    case 'tabla':
      return <Tabla cabecera={bloque.cabecera} filas={bloque.filas} />;
    case 'dibujo':
      return <DibujoNormas nombre={bloque.nombre} />;
    case 'cita': {
      const color =
        bloque.clase === 'importante' ? paleta.sello : bloque.clase === 'ejemplo' ? paleta.acentoTinta : paleta.textoSuave;
      const etiqueta = bloque.clase === 'importante' ? 'IMPORTANTE' : bloque.clase === 'ejemplo' ? 'EJEMPLO' : null;
      return (
        <View
          style={[
            styles.cita,
            { borderLeftColor: color, backgroundColor: bloque.clase === 'nota' ? 'transparent' : paleta.fondo },
          ]}
        >
          {etiqueta ? <Text style={[styles.citaEtiqueta, { color }]}>{etiqueta}</Text> : null}
          <Enlinea
            texto={bloque.texto}
            estilo={[texto.cuerpo, bloque.clase === 'nota' && { fontStyle: 'italic', color: paleta.textoSuave }]}
          />
        </View>
      );
    }
  }
}

/** Valores cortos tipo «+2», «−3», «50», «Chico»: van en una placa. */
/** Valores negativos (defectos): placa con el rojo del sello. */
const negativo = (s: string) => /^[−-]\d/.test(s.trim());

/** Virtudes (+2) en verde, defectos (−3) en rojo, el resto con el color de la aldea. */
const VERDE = '#2F7A3B';
const positivo = (s: string) => /^\+\d/.test(s.trim());
const colorPlaca = (s: string, paleta: { sello: string; acentoTinta: string }) =>
  negativo(s) ? paleta.sello : positivo(s) ? VERDE : paleta.acentoTinta;

const esCorto = (s: string) => s.replace(/\*/g, '').length <= 8;

/** Más filas que esto: la tabla sale plegada y con buscador. */
const FILAS_LARGA = 10;
const FILAS_PLEGADA = 5;
const normalizar = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

function Tabla({ cabecera, filas }: { cabecera: string[]; filas: string[][] }) {
  const { paleta } = useTema();
  const extras = useContext(ContextoNormas);
  const [abierta, setAbierta] = useState(false);
  const [filtro, setFiltro] = useState('');
  if (filas.length <= FILAS_LARGA) return <TablaFilas cabecera={cabecera} filas={filas} />;
  const q = normalizar(filtro.trim());
  const visibles = q
    ? filas.filter((f) => normalizar(f.join(' ')).includes(q))
    : abierta
      ? filas
      : filas.filter((f, k) => k < FILAS_PLEGADA || extras?.resaltar?.(cabecera, f));
  return (
    <View style={styles.tablaLarga}>
      <TextInput
        value={filtro}
        onChangeText={setFiltro}
        placeholder={`Buscar en estas ${filas.length} filas…`}
        placeholderTextColor={paleta.textoSuave}
        style={[styles.filtro, { borderColor: paleta.borde, backgroundColor: paleta.fondo, color: paleta.texto }]}
      />
      {visibles.length ? (
        <TablaFilas cabecera={cabecera} filas={visibles} />
      ) : (
        <Text style={{ color: paleta.textoSuave }}>Nada coincide con «{filtro}».</Text>
      )}
      {!q ? (
        <Pressable
          onPress={() => setAbierta(!abierta)}
          style={({ pressed }) => [
            styles.verMas,
            { borderColor: paleta.acento, backgroundColor: pressed ? paleta.superficieAlta : 'transparent' },
          ]}
        >
          <Text style={[styles.verMasTexto, { color: paleta.acentoTinta }]}>
            {abierta ? 'Ver menos' : `Ver las ${filas.length} filas`}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function TablaFilas({ cabecera, filas }: { cabecera: string[]; filas: string[][] }) {
  const { paleta } = useTema();
  const extras = useContext(ContextoNormas);
  const tuya = (f: string[]) => !!extras?.resaltar?.(cabecera, f);
  const largo = Math.max(...filas.flat().map((c) => c.length), ...cabecera.map((c) => c.length));
  const sinTitulo = !cabecera[0];
  const soloTarjetas = useContext(ContextoTarjetas);

  // Tabla estrecha: rejilla de verdad.
  if (!soloTarjetas && cabecera.length <= 4 && largo <= 18) {
    return (
      <View style={[styles.rejilla, { borderColor: paleta.borde }]}>
        <View style={[styles.filaRejilla, { backgroundColor: paleta.superficieAlta }]}>
          {cabecera.map((c, k) => (
            <Enlinea key={k} texto={c} estilo={[styles.celda, styles.celdaCabecera, { color: paleta.texto }]} />
          ))}
        </View>
        {filas.map((f, n) => (
          <View
            key={n}
            style={[
              styles.filaRejilla,
              {
                borderTopColor: paleta.borde,
                borderTopWidth: StyleSheet.hairlineWidth,
              },
              tuya(f) && { backgroundColor: paleta.superficieAlta, borderLeftWidth: 4, borderLeftColor: paleta.acento },
            ]}
            accessibilityLabel={tuya(f) ? 'Tu personaje' : undefined}
          >
            {f.map((c, k) => (
              <Enlinea
                key={k}
                texto={c}
                estilo={[styles.celda, { color: paleta.texto }, (k === 0 || tuya(f)) && { fontWeight: '700' }]}
              />
            ))}
          </View>
        ))}
      </View>
    );
  }

  // Tabla ancha: una tarjeta por fila. La primera celda es el título; una
  // columna de valores cortos (Valor, Coste…) va en una placa a la derecha.
  const colPlaca =
    cabecera.length >= 3 ? cabecera.findIndex((_, k) => k > 0 && filas.every((f) => esCorto(f[k] ?? ''))) : -1;
  const resto = cabecera.map((_, k) => k).filter((k) => k > 0 && k !== colPlaca);
  return (
    <View style={styles.tarjetas}>
      {filas.map((f, n) => (
        <View
          key={n}
          style={[
            styles.tarjeta,
            {
              backgroundColor: paleta.fondo,
              borderColor: paleta.borde,
              borderLeftColor: paleta.acento,
            },
            tuya(f) && { borderColor: paleta.acento, borderWidth: 2, borderLeftWidth: 6, backgroundColor: paleta.superficieAlta },
          ]}
        >
          {tuya(f) ? <Text style={[styles.tuyaEtiqueta, { color: paleta.acentoTinta }]}>TU PERSONAJE</Text> : null}
          <View style={styles.tarjetaCabecera}>
            <Enlinea texto={f[0]} estilo={[styles.tarjetaTitulo, { color: paleta.texto }]} />
            {colPlaca > 0 && f[colPlaca] ? (
              <View style={[styles.placa, { borderColor: colorPlaca(f[colPlaca], paleta) }]}>
                <Enlinea texto={f[colPlaca]} estilo={[styles.placaTexto, { color: colorPlaca(f[colPlaca], paleta) }]} />
              </View>
            ) : null}
          </View>
          {resto.map((k) => {
            const c = f[k];
            if (!c || c === '—') return null;
            const titulo = cabecera[k];
            return (
              <Text key={k} style={[styles.tarjetaTexto, { color: paleta.texto }]}>
                {resto.length > 1 && titulo && !sinTitulo ? (
                  <Text style={{ color: paleta.textoSuave, fontWeight: '700' }}>{`${titulo}: `}</Text>
                ) : null}
                <Enlinea texto={c} />
              </Text>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const mono = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'monospace',
});

const styles = StyleSheet.create({
  contenedor: { gap: espacio.m },
  h3: { gap: 4, marginTop: espacio.s },
  h3Texto: { fontFamily: fuentes.titulo, fontSize: 16 },
  h3Linea: { height: 1 },
  h4: { fontSize: 16, fontWeight: '700' },
  codigoLinea: { fontFamily: mono, fontSize: 14 },
  codigo: { borderWidth: 1, borderRadius: radio.s, padding: espacio.m },
  codigoTexto: { fontFamily: mono, fontSize: 12, lineHeight: 18 },
  lista: { gap: 6 },
  item: { flexDirection: 'row', gap: 8 },
  vineta: { fontSize: 16, lineHeight: 23, fontWeight: '700', minWidth: 12 },
  rejilla: { borderWidth: 1, borderRadius: radio.s, overflow: 'hidden' },
  filaRejilla: { flexDirection: 'row' },
  celda: { flex: 1, paddingHorizontal: 8, paddingVertical: 6, fontSize: 14 },
  celdaCabecera: { fontWeight: '700', fontSize: 13 },
  tarjetas: { gap: espacio.s },
  tarjeta: {
    borderWidth: 1,
    borderLeftWidth: 3,
    borderRadius: radio.s,
    padding: espacio.m,
    gap: 4,
  },
  tarjetaCabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: espacio.s,
  },
  tarjetaTitulo: { fontSize: 15, fontWeight: '700', flexShrink: 1 },
  tarjetaTexto: { fontSize: 14, lineHeight: 20 },
  placa: {
    borderWidth: 1.5,
    borderRadius: radio.s,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  placaTexto: { fontSize: 14, fontWeight: '800' },
  tuyaEtiqueta: { fontSize: 11, fontWeight: '800', letterSpacing: 1.2 },
  cita: { borderLeftWidth: 4, borderRadius: radio.s, paddingVertical: espacio.s, paddingHorizontal: espacio.m, gap: 2 },
  citaEtiqueta: { fontSize: 11, fontWeight: '800', letterSpacing: 1.2 },
  tablaLarga: { gap: espacio.s },
  filtro: { borderWidth: 1, borderRadius: radio.s, paddingHorizontal: espacio.m, paddingVertical: 8, fontSize: 15 },
  verMas: { alignSelf: 'center', borderWidth: 1.5, borderRadius: radio.redondo, paddingHorizontal: 16, paddingVertical: 6 },
  verMasTexto: { fontSize: 14, fontWeight: '700' },
});
