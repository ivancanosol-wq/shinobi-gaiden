import type { ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useTema } from '@/components/tema';
import { espacio, fuentes, radio } from '@/theme';

/**
 * Pinta el Markdown de las normas con el estilo de la app: párrafos, listas,
 * subtítulos, bloques de código y tablas. Las tablas anchas se convierten en
 * tarjetas (una por fila) para que se lean bien en el móvil.
 */

type Bloque =
  | { tipo: 'h3' | 'h4' | 'p'; texto: string }
  | {
      tipo: 'lista';
      items: { nivel: number; texto: string; numero?: string }[];
    }
  | { tipo: 'tabla'; cabecera: string[]; filas: string[][] }
  | { tipo: 'codigo'; texto: string };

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
      const items: { nivel: number; texto: string; numero?: string }[] = [];
      while (i < lineas.length && (/^\s*([-*]|\d+\.) /.test(lineas[i]) || /^\s{2,}\S/.test(lineas[i]))) {
        const m = lineas[i].match(/^(\s*)([-*]|\d+\.) (.*)$/);
        if (m)
          items.push({
            nivel: Math.floor(m[1].length / 2),
            texto: m[3],
            numero: /\d/.test(m[2]) ? m[2] : undefined,
          });
        else if (items.length) items[items.length - 1].texto += ' ' + lineas[i].trim();
        i++;
      }
      bloques.push({ tipo: 'lista', items });
    } else {
      const parrafo: string[] = [];
      while (i < lineas.length && lineas[i].trim() && !/^(#|\||```|\s*([-*]|\d+\.) )/.test(lineas[i]))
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
          p
        ),
      )}
    </Text>
  );
}

export function Markdown({ texto }: { texto: string }) {
  return (
    <View style={styles.contenedor}>
      {analizar(texto).map((b, k) => (
        <PintaBloque key={k} bloque={b} />
      ))}
    </View>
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
              <Text style={[styles.vineta, { color: paleta.acento }]}>{it.numero ?? (it.nivel ? '◦' : '•')}</Text>
              <Enlinea texto={it.texto} estilo={[texto.cuerpo, { flex: 1 }]} />
            </View>
          ))}
        </View>
      );
    case 'tabla':
      return <Tabla cabecera={bloque.cabecera} filas={bloque.filas} />;
  }
}

/** Valores cortos tipo «+2», «−3», «50», «Chico»: van en una placa. */
/** Valores negativos (defectos): placa con el rojo del sello. */
const negativo = (s: string) => /^[−-]\d/.test(s.trim());

const esCorto = (s: string) => s.replace(/\*/g, '').length <= 8;

function Tabla({ cabecera, filas }: { cabecera: string[]; filas: string[][] }) {
  const { paleta } = useTema();
  const largo = Math.max(...filas.flat().map((c) => c.length), ...cabecera.map((c) => c.length));
  const sinTitulo = !cabecera[0];

  // Tabla estrecha: rejilla de verdad.
  if (cabecera.length <= 4 && largo <= 18) {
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
            ]}
          >
            {f.map((c, k) => (
              <Enlinea
                key={k}
                texto={c}
                estilo={[styles.celda, { color: paleta.texto }, k === 0 && { fontWeight: '600' }]}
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
          ]}
        >
          <View style={styles.tarjetaCabecera}>
            <Enlinea texto={f[0]} estilo={[styles.tarjetaTitulo, { color: paleta.texto }]} />
            {colPlaca > 0 && f[colPlaca] ? (
              <View style={[styles.placa, { borderColor: negativo(f[colPlaca]) ? paleta.sello : paleta.acento }]}>
                <Enlinea
                  texto={f[colPlaca]}
                  estilo={[styles.placaTexto, { color: negativo(f[colPlaca]) ? paleta.sello : paleta.acento }]}
                />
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
});
