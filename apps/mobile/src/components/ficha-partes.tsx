import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { ArbolPJ, ObjetoPJ, RasgoPJ, TipoArbol } from '@/api/tipos';
import { useTema } from '@/components/tema';
import { espacio, fuentes, radio } from '@/theme';

/** Piezas pequeñas de la ficha. Todos los colores salen del tema activo. */

/** Modificador de atributo (normas 6.1): 1 + atributo ÷ 25, máximo 5. */
export const modificador = (valor: number) => Math.min(5, 1 + Math.floor(valor / 25));

/** Nivel de fama según el Bingo (normas 9.2). */
export function nombreFama(bingo: number): string {
  const a = Math.abs(bingo);
  if (a === 0) return 'Desconocido';
  const [pos, neg] =
    a <= 10
      ? ['Conocido', 'Sospechoso']
      : a <= 30
        ? ['Reconocido', 'Buscado']
        : a <= 60
          ? ['Famoso', 'Peligroso']
          : ['Leyenda', 'Amenaza mundial'];
  return bingo > 0 ? pos : neg;
}

/** Tope de nivel de rama y de especialidades por árbol (normas 10). */
export const topeRama = (nivelPJ: number) => (nivelPJ >= 10 ? 3 : nivelPJ >= 5 ? 2 : 1);

/** Tarjeta de un atributo: siglas grandes, valor, barra sobre 100 y su M. */
export function TarjetaAtributo({ sigla, nombre, valor }: { sigla: string; nombre: string; valor: number }) {
  const { paleta } = useTema();
  const m = modificador(valor);
  return (
    <View
      style={[styles.atributo, { backgroundColor: paleta.fondo, borderColor: paleta.borde }]}
      accessibilityLabel={`${nombre}: ${valor}, modificador ${m}`}
    >
      <View style={styles.atributoArriba}>
        <Text style={[styles.sigla, { color: paleta.texto }]}>{sigla}</Text>
        <View style={[styles.mod, { backgroundColor: paleta.acento }]}>
          <Text style={[styles.modTexto, { color: paleta.acentoTexto }]}>M{m}</Text>
        </View>
      </View>
      <Text style={[styles.valorGrande, { color: paleta.texto }]}>{valor}</Text>
      <Text style={[styles.mini, { color: paleta.textoSuave }]}>{nombre}</Text>
      <View style={[styles.pista, { backgroundColor: paleta.barraFondo }]}>
        <View style={[styles.relleno, { width: `${Math.min(100, valor)}%`, backgroundColor: paleta.acento }]} />
      </View>
    </View>
  );
}

/**
 * Estadística de cuerpo: una muesca por punto hasta 20 (normas 6.2). Las que
 * dan los rangos pasan del tope y se pintan con el sello.
 */
export function FilaCuerpo({
  nombre,
  valor,
  deRango,
  ayuda,
}: {
  nombre: string;
  valor: number;
  deRango: number;
  ayuda: string;
}) {
  const { paleta } = useTema();
  const base = valor - deRango;
  const total = Math.max(20, valor);
  return (
    <View style={styles.cuerpo} accessibilityLabel={`${nombre}: ${valor}`}>
      <View style={styles.cuerpoCabecera}>
        <Text style={[styles.cuerpoNombre, { color: paleta.texto }]}>{nombre}</Text>
        <Text style={[styles.cuerpoValor, { color: paleta.texto }]}>
          {valor}
          {deRango > 0 ? <Text style={{ color: paleta.sello }}>{`  (+${deRango} rango)`}</Text> : null}
        </Text>
      </View>
      <View style={styles.muescas}>
        {Array.from({ length: total }, (_, i) => (
          <View
            key={i}
            style={[
              styles.muesca,
              {
                backgroundColor: i < base ? paleta.acento : i < valor ? paleta.sello : paleta.barraFondo,
                borderColor: paleta.borde,
              },
            ]}
          />
        ))}
      </View>
      <Text style={[styles.mini, { color: paleta.textoSuave }]}>{ayuda}</Text>
    </View>
  );
}

/** Fila de dato simple: etiqueta a la izquierda, valor a la derecha. */
export function Dato({ etiqueta, valor }: { etiqueta: string; valor: ReactNode }) {
  const { paleta } = useTema();
  return (
    <View style={[styles.dato, { borderBottomColor: paleta.borde }]}>
      <Text style={[styles.datoEtiqueta, { color: paleta.textoSuave }]}>{etiqueta}</Text>
      <Text style={[styles.datoValor, { color: paleta.texto }]}>{valor}</Text>
    </View>
  );
}

/** Virtud o defecto con su valor en una placa (verde tinta o sello rojo). */
export function FilaRasgo({ rasgo }: { rasgo: RasgoPJ }) {
  const { paleta } = useTema();
  const positivo = rasgo.valor > 0;
  const color = positivo ? paleta.acento : paleta.sello;
  return (
    <View style={styles.rasgo}>
      <View style={[styles.placa, { borderColor: color, backgroundColor: positivo ? paleta.acento : 'transparent' }]}>
        <Text style={[styles.placaTexto, { color: positivo ? paleta.acentoTexto : color }]}>
          {positivo ? `+${rasgo.valor}` : `−${Math.abs(rasgo.valor)}`}
        </Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rasgoNombre, { color: paleta.texto }]}>
          {rasgo.nombre}
          {rasgo.detalle ? <Text style={{ color: paleta.textoSuave }}>{` [${rasgo.detalle}]`}</Text> : null}
        </Text>
        {rasgo.porOrigen ? (
          <Text style={[styles.mini, { color: paleta.textoSuave }]}>Fijada por el origen «{rasgo.porOrigen}»</Text>
        ) : null}
      </View>
    </View>
  );
}

const ETIQUETA_ARBOL: Record<TipoArbol, string> = {
  ACADEMIA: 'Academia',
  CLAN: 'Clan',
  ELEMENTO: 'Elemento',
  YIN_YANG: 'Yin / Yang',
  INVOCACION: 'Invocación',
  SENJUTSU: 'Senjutsu',
  OTRO: 'Árbol',
};

/**
 * Un árbol de habilidad. Mandan las técnicas que tiene el PJ (petición del
 * usuario, 10-12-2026): el árbol va como rótulo pequeño y cada técnica (jutsu
 * base, la de cada rama y las especialidades) sale en grande y, si se pasa
 * `abrirTecnica`, se toca para verla en el catálogo.
 */
export function TarjetaArbol({
  arbol,
  nivelPJ,
  abrirTecnica,
}: {
  arbol: ArbolPJ;
  nivelPJ: number;
  abrirTecnica?: (nombre: string) => void;
}) {
  const { paleta } = useTema();
  const acumulados = arbol.ramas.reduce((s, r) => s + r.nivel, 0);
  const especialidadesPosibles = Math.min(Math.floor(acumulados / 3), topeRama(nivelPJ), 3);
  return (
    <View style={[styles.arbol, { borderColor: paleta.borde, backgroundColor: paleta.fondo }]}>
      <View style={styles.arbolCabecera}>
        <Text style={[styles.arbolNombre, { color: paleta.textoSuave }]}>{arbol.nombre.toUpperCase()}</Text>
        <View style={[styles.etiqueta, { borderColor: paleta.borde, backgroundColor: paleta.superficieAlta }]}>
          <Text style={[styles.etiquetaTexto, { color: paleta.textoSuave }]}>{ETIQUETA_ARBOL[arbol.tipo]}</Text>
        </View>
      </View>
      {arbol.base ? <FilaTecnica nombre={arbol.base} etiqueta="Jutsu base" abrir={abrirTecnica} /> : null}
      {arbol.ramas.map((rama) => (
        <View key={rama.nombre} style={[styles.rama, { borderLeftColor: paleta.acento }]}>
          <FilaTecnica nombre={rama.nombre} abrir={abrirTecnica} derecha={<NivelRama nivel={rama.nivel} />} />
          {rama.nivel === 0 ? (
            <Text style={[styles.mini, { color: paleta.textoSuave }]}>Sin mejoras todavía</Text>
          ) : rama.mejoras.length > 0 ? (
            <View style={styles.chips}>
              {rama.mejoras.map((m, i) => (
                <View
                  key={i}
                  style={[styles.chip, { backgroundColor: paleta.superficieAlta, borderColor: paleta.borde }]}
                >
                  <Text style={[styles.chipTexto, { color: paleta.texto }]}>{m}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={[styles.mini, { color: paleta.textoSuave }]}>{rama.nivel * 2} mejoras</Text>
          )}
        </View>
      ))}
      {arbol.especialidades.map((e) => (
        <FilaTecnica key={e} nombre={e} etiqueta="Especialidad" abrir={abrirTecnica} />
      ))}
      {arbol.especialidades.length === 0 && especialidadesPosibles > 0 ? (
        <Text style={[styles.mini, { color: paleta.sello }]}>Puede aprender una especialidad en una misión de aprendizaje</Text>
      ) : null}
    </View>
  );
}

/** Una técnica del PJ: nombre en grande, qué es en pequeño y «›» si abre el catálogo. */
function FilaTecnica({
  nombre,
  etiqueta,
  abrir,
  derecha,
}: {
  nombre: string;
  etiqueta?: string;
  abrir?: (nombre: string) => void;
  derecha?: ReactNode;
}) {
  const { paleta } = useTema();
  return (
    <Pressable
      onPress={abrir ? () => abrir(nombre) : undefined}
      disabled={!abrir}
      accessibilityRole={abrir ? 'link' : undefined}
      accessibilityHint={abrir ? 'Abre esta técnica en el catálogo' : undefined}
      style={({ pressed }) => [styles.filaTecnica, pressed && { opacity: 0.7 }]}
    >
      <View style={{ flexShrink: 1 }}>
        {etiqueta ? <Text style={[styles.tecnicaEtiqueta, { color: paleta.textoSuave }]}>{etiqueta}</Text> : null}
        <Text style={[styles.tecnicaNombre, { color: abrir ? paleta.acento : paleta.texto }]}>
          {nombre}
          {abrir ? ' ›' : ''}
        </Text>
      </View>
      {derecha}
    </Pressable>
  );
}

/** Tres rombos: los llenos son los niveles comprados de la rama. */
function NivelRama({ nivel }: { nivel: number }) {
  const { paleta } = useTema();
  return (
    <View style={styles.rombos} accessibilityLabel={`Nivel ${nivel} de 3`}>
      {[1, 2, 3].map((n) => (
        <View
          key={n}
          style={[
            styles.rombo,
            { borderColor: paleta.acento, backgroundColor: n <= nivel ? paleta.acento : 'transparent' },
          ]}
        />
      ))}
      <Text style={[styles.mini, { color: paleta.textoSuave, marginLeft: 6 }]}>Nv {nivel}</Text>
    </View>
  );
}

/** Una categoría del inventario con sus casillas de capacidad (normas 15.1). */
export function CategoriaInventario({
  titulo,
  objetos,
  capacidad,
}: {
  titulo: string;
  objetos: ObjetoPJ[];
  capacidad: number;
}) {
  const { paleta } = useTema();
  const usado = objetos.reduce((s, o) => s + o.tamano, 0);
  return (
    <View style={styles.categoria}>
      <View style={styles.cuerpoCabecera}>
        <Text style={[styles.cuerpoNombre, { color: paleta.texto }]}>{titulo}</Text>
        <Text style={[styles.mini, { color: usado > capacidad ? paleta.error : paleta.textoSuave }]}>
          {usado} / {capacidad}
        </Text>
      </View>
      <View style={styles.casillas}>
        {Array.from({ length: Math.max(capacidad, usado) }, (_, i) => (
          <View
            key={i}
            style={[
              styles.casilla,
              {
                borderColor: paleta.borde,
                backgroundColor: i < usado ? (i < capacidad ? paleta.decor : paleta.error) : 'transparent',
              },
            ]}
          />
        ))}
      </View>
      {objetos.length === 0 ? (
        <Text style={[styles.mini, { color: paleta.textoSuave }]}>Vacío</Text>
      ) : (
        objetos.map((o, i) => (
          <Text key={i} style={[styles.objeto, { color: paleta.texto }]}>
            • {o.nombre}
            <Text style={{ color: paleta.textoSuave }}>
              {o.municion ? `  ×${o.municion}` : ''}
              {`  · ${o.tamano === 1 ? 'pequeño' : o.tamano === 2 ? 'mediano' : 'grande'}`}
            </Text>
          </Text>
        ))
      )}
    </View>
  );
}

/** Texto en tinta suave para listas vacías. */
export function Vacio({ children }: { children: ReactNode }) {
  const { paleta } = useTema();
  return <Text style={[styles.vacio, { color: paleta.textoSuave }]}>{children}</Text>;
}

const styles = StyleSheet.create({
  atributo: { flexBasis: '47%', flexGrow: 1, padding: espacio.m, borderWidth: 1, borderRadius: radio.s, gap: 2 },
  atributoArriba: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sigla: { fontFamily: fuentes.titulo, fontSize: 18 },
  mod: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radio.redondo },
  modTexto: { fontSize: 13, fontWeight: '700' },
  valorGrande: { fontSize: 30, fontWeight: '700', lineHeight: 36 },
  mini: { fontSize: 13, lineHeight: 18 },
  pista: { height: 5, borderRadius: radio.redondo, overflow: 'hidden', marginTop: 4 },
  relleno: { height: '100%', borderRadius: radio.redondo },
  cuerpo: { gap: 4 },
  cuerpoCabecera: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  cuerpoNombre: { fontSize: 15, fontWeight: '700' },
  cuerpoValor: { fontSize: 15, fontWeight: '700' },
  muescas: { flexDirection: 'row', gap: 2 },
  muesca: { flex: 1, height: 10, borderRadius: 2, borderWidth: StyleSheet.hairlineWidth },
  dato: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: espacio.m,
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  datoEtiqueta: { fontSize: 14 },
  datoValor: { fontSize: 14, fontWeight: '600', flexShrink: 1, textAlign: 'right' },
  rasgo: { flexDirection: 'row', alignItems: 'center', gap: espacio.m },
  placa: { width: 40, paddingVertical: 4, borderRadius: radio.s, borderWidth: 1.5, alignItems: 'center' },
  placaTexto: { fontSize: 15, fontWeight: '800' },
  rasgoNombre: { fontSize: 15, fontWeight: '600' },
  arbol: { borderWidth: 1, borderRadius: radio.s, padding: espacio.m, gap: espacio.s },
  arbolCabecera: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  arbolNombre: { fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  filaTecnica: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: espacio.s },
  tecnicaEtiqueta: { fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.5 },
  tecnicaNombre: { fontFamily: fuentes.titulo, fontSize: 17 },
  etiqueta: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radio.redondo, borderWidth: 1 },
  etiquetaTexto: { fontSize: 12 },
  rama: { borderLeftWidth: 3, paddingLeft: espacio.m, gap: 4 },
  rombos: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rombo: { width: 9, height: 9, borderWidth: 1.5, transform: [{ rotate: '45deg' }] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radio.s, borderWidth: StyleSheet.hairlineWidth },
  chipTexto: { fontSize: 13 },
  categoria: { gap: 6 },
  casillas: { flexDirection: 'row', gap: 4 },
  casilla: { width: 22, height: 14, borderRadius: 2, borderWidth: 1 },
  objeto: { fontSize: 15 },
  vacio: { fontSize: 14, fontStyle: 'italic' },
});
