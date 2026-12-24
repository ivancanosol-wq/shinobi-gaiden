import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { ArbolPJ, CategoriaCatalogo, EntradaCatalogo, FichaPJ, TecnicaCatalogo } from '@/api/tipos';
import { Markdown } from '@/components/markdown';
import { useTema } from '@/components/tema';
import { espacio, fuentes, radio } from '@/theme';

/**
 * Piezas de la Lista de técnicas (app.md 8): tarjeta de técnica plegable,
 * sección plegable y las cuentas para relacionar la ficha con el catálogo.
 */

/** Abre la lista de un botón del catálogo (pantalla tecnicas-documento). */
export function abrirEntrada(e: EntradaCatalogo) {
  router.push({
    pathname: '/tecnicas-documento',
    params: { documento: e.documento, ...(e.parte ? { parte: e.parte } : {}), titulo: e.titulo },
  });
}

/** Abre la lista del árbol con esa técnica buscada y desplegada. */
export function abrirTecnicaEn(e: EntradaCatalogo, tecnica: string) {
  router.push({
    pathname: '/tecnicas-documento',
    params: { documento: e.documento, ...(e.parte ? { parte: e.parte } : {}), titulo: e.titulo, tecnica },
  });
}

/** Normas 10: nivel máximo de cada técnica según el nivel del PJ. */
export const topeTecnica = (nivelPJ: number) => (nivelPJ >= 15 ? 5 : nivelPJ >= 10 ? 4 : nivelPJ >= 5 ? 3 : 2);

/** Quita acentos y mayúsculas para comparar nombres: «Hyūga» = «hyuga». */
export const normalizar = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();

/** Nombres de las técnicas que el PJ ya tiene, para marcarlas en el catálogo. */
export function nombresConocidos(ficha: FichaPJ | null | undefined): Set<string> {
  const s = new Set<string>();
  if (!ficha) return s;
  for (const a of ficha.arboles) {
    if (a.base) s.add(normalizar(a.base));
    for (const r of a.ramas) s.add(normalizar(r.nombre));
    for (const e of a.especialidades) s.add(normalizar(e));
  }
  for (const t of [...ficha.tecnicasAldea, ...ficha.tecnicasGenerales]) s.add(normalizar(t.nombre));
  return s;
}

const CATEGORIA_DE_ARBOL: Partial<Record<ArbolPJ['tipo'], CategoriaCatalogo['id']>> = {
  ACADEMIA: 'academia',
  CLAN: 'clan',
  ELEMENTO: 'elementales',
  YIN_YANG: 'elementales',
  INVOCACION: 'invocaciones',
  SENJUTSU: 'invocaciones',
};

/** Busca en el catálogo el botón de un árbol o de una lista por su nombre. */
export function buscarEntrada(
  catalogo: CategoriaCatalogo[] | undefined,
  nombre: string,
  categoria?: CategoriaCatalogo['id'],
): EntradaCatalogo | undefined {
  if (!catalogo) return undefined;
  const n = normalizar(nombre);
  const de = (cats: CategoriaCatalogo[]) => cats.flatMap((c) => c.grupos.flatMap((g) => g.entradas));
  const preferidas = de(catalogo.filter((c) => !categoria || c.id === categoria));
  const parecida = (e: EntradaCatalogo) => {
    const t = normalizar(e.titulo);
    return t === n || n.includes(t) || t.includes(n);
  };
  // «Defensa» y «Defensivo»: mismo árbol con otra palabra.
  const mismaRaiz = (e: EntradaCatalogo) => n.length >= 5 && normalizar(e.titulo).slice(0, 5) === n.slice(0, 5);
  return (
    preferidas.find((e) => normalizar(e.titulo) === n) ??
    preferidas.find(parecida) ??
    preferidas.find(mismaRaiz) ??
    de(catalogo).find((e) => normalizar(e.titulo) === n)
  );
}

export const entradaDeArbol = (catalogo: CategoriaCatalogo[] | undefined, arbol: ArbolPJ) =>
  arbol.tipo === 'SENJUTSU'
    ? catalogo?.find((c) => c.id === 'invocaciones')?.grupos.flatMap((g) => g.entradas).find((e) => e.documento === 'tecnicas-senjutsu')
    : buscarEntrada(catalogo, arbol.nombre, CATEGORIA_DE_ARBOL[arbol.tipo]);

/** Sección plegable de papel: «Jutsu base del árbol», «Rama 1»… */
export function SeccionPlegable({
  titulo,
  subtitulo,
  detalle,
  abierta,
  onCambiar,
  children,
}: {
  titulo: string;
  /** Debajo del título: por ejemplo, el jutsu de la rama. */
  subtitulo?: string;
  detalle?: string;
  abierta: boolean;
  onCambiar: () => void;
  children: ReactNode;
}) {
  const { paleta } = useTema();
  return (
    <View style={[styles.seccion, { backgroundColor: paleta.superficie, borderColor: paleta.borde }]}>
      <Pressable
        onPress={onCambiar}
        accessibilityRole="button"
        accessibilityState={{ expanded: abierta }}
        style={({ pressed }) => [styles.seccionCabecera, pressed && { opacity: 0.8 }]}
      >
        <View style={[styles.marca, { backgroundColor: paleta.acento }]} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[styles.seccionTitulo, { color: paleta.texto }]}>{titulo}</Text>
          {subtitulo ? <Text style={[styles.mini, { color: paleta.textoSuave }]}>{subtitulo}</Text> : null}
        </View>
        {detalle ? <Text style={[styles.mini, { color: paleta.textoSuave }]}>{detalle}</Text> : null}
        <Text style={[styles.flecha, { color: paleta.acentoTinta }]}>{abierta ? '▾' : '▸'}</Text>
      </Pressable>
      {abierta ? <View style={styles.seccionCuerpo}>{children}</View> : null}
    </View>
  );
}

/** Una técnica: nombre y datos a la vista; al tocarla se despliega el texto entero. */
export function TarjetaTecnica({
  tecnica,
  conocida,
  abiertaAlInicio = false,
}: {
  tecnica: TecnicaCatalogo;
  conocida: boolean;
  abiertaAlInicio?: boolean;
}) {
  const { paleta } = useTema();
  const [abierta, setAbierta] = useState(abiertaAlInicio);
  const especialidad = tecnica.datos[0] === 'Especialidad';
  return (
    <View
      style={[
        styles.tecnica,
        {
          backgroundColor: paleta.fondo,
          borderColor: conocida ? paleta.acento : paleta.borde,
          borderLeftColor: conocida ? paleta.acento : especialidad ? paleta.sello : paleta.borde,
        },
      ]}
    >
      <Pressable
        onPress={() => setAbierta((a) => !a)}
        accessibilityRole="button"
        accessibilityState={{ expanded: abierta }}
        accessibilityHint={abierta ? 'Oculta la descripción' : 'Muestra la descripción'}
        style={({ pressed }) => [styles.tecnicaCabecera, pressed && { opacity: 0.8 }]}
      >
        <View style={styles.tecnicaFila}>
          <Text style={[styles.tecnicaNombre, { color: paleta.texto }]}>{tecnica.nombre}</Text>
          {conocida ? (
            <View style={[styles.sello, { borderColor: paleta.sello }]}>
              <Text style={[styles.selloTexto, { color: paleta.sello }]}>Aprendida</Text>
            </View>
          ) : null}
        </View>
        <View style={styles.chips}>
          {tecnica.datos.map((d, i) => (
            <View
              key={i}
              style={[
                styles.chip,
                { borderColor: paleta.borde, backgroundColor: i === 0 ? paleta.superficieAlta : paleta.superficie },
              ]}
            >
              <Text style={[styles.chipTexto, { color: paleta.texto }]}>{d}</Text>
            </View>
          ))}
          {tecnica.id ? <Text style={[styles.id, { color: paleta.textoSuave }]}>{tecnica.id}</Text> : null}
        </View>
      </Pressable>
      {abierta && tecnica.cuerpo ? (
        <View style={[styles.tecnicaCuerpo, { borderTopColor: paleta.borde }]}>
          <Markdown texto={tecnica.cuerpo} />
        </View>
      ) : null}
    </View>
  );
}

/** Fila pulsable de una lista: título, subtítulo opcional y flecha. */
export function FilaBoton({
  titulo,
  subtitulo,
  derecha,
  onPress,
}: {
  titulo: string;
  subtitulo?: string;
  derecha?: string;
  onPress?: () => void;
}) {
  const { paleta } = useTema();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.fila,
        { backgroundColor: paleta.fondo, borderColor: paleta.borde, borderBottomColor: paleta.acento },
        pressed && { opacity: 0.85 },
      ]}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.filaTitulo, { color: paleta.texto }]}>{titulo}</Text>
        {subtitulo ? <Text style={[styles.mini, { color: paleta.textoSuave }]}>{subtitulo}</Text> : null}
      </View>
      {derecha ? <Text style={[styles.mini, { color: paleta.textoSuave }]}>{derecha}</Text> : null}
      {onPress ? <Text style={[styles.flecha, { color: paleta.acentoTinta }]}>›</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  mini: { fontSize: 13, lineHeight: 18 },
  seccion: { borderWidth: 1, borderRadius: radio.s, overflow: 'hidden' },
  seccionCabecera: { flexDirection: 'row', alignItems: 'center', gap: espacio.s, padding: espacio.m },
  marca: { width: 4, alignSelf: 'stretch', minHeight: 20, borderRadius: 2 },
  seccionTitulo: { fontFamily: fuentes.titulo, fontSize: 16 },
  seccionCuerpo: { paddingHorizontal: espacio.m, paddingBottom: espacio.m, gap: espacio.s },
  flecha: { fontSize: 20, fontWeight: '700', width: 18, textAlign: 'center' },
  tecnica: { borderWidth: 1, borderLeftWidth: 4, borderRadius: radio.s },
  tecnicaCabecera: { padding: espacio.m, gap: espacio.s },
  tecnicaFila: { flexDirection: 'row', alignItems: 'flex-start', gap: espacio.s },
  tecnicaNombre: { flex: 1, fontSize: 16, fontWeight: '700', lineHeight: 21 },
  sello: { borderWidth: 1.5, borderRadius: radio.s, paddingHorizontal: 6, paddingVertical: 1, transform: [{ rotate: '-3deg' }] },
  selloTexto: { fontFamily: fuentes.titulo, fontSize: 11 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' },
  chip: { borderWidth: 1, borderRadius: radio.redondo, paddingHorizontal: 8, paddingVertical: 2 },
  chipTexto: { fontSize: 12 },
  id: { fontSize: 11, letterSpacing: 0.8 },
  tecnicaCuerpo: { borderTopWidth: StyleSheet.hairlineWidth, padding: espacio.m, paddingTop: espacio.s },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.s,
    padding: espacio.m,
    borderWidth: 1,
    borderBottomWidth: 2,
    borderRadius: radio.s,
  },
  filaTitulo: { fontSize: 16, fontWeight: '700' },
});
