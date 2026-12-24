import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { especialidadesDeNivel, NIVEL_MAX_RAMA } from '@shinobi/motor';

import { useCatalogoTecnicas, useEstadoPartida, useFicha } from '@/api/consultas';
import type { CategoriaCatalogo, FichaPJ } from '@/api/tipos';
import { ALDEAS } from '@/aldeas';
import { Dato, TarjetaArbol, Vacio } from '@/components/ficha-partes';
import { Icono, type NombreIcono } from '@/components/iconos';
import { Losa, Mosaico } from '@/components/mosaico';
import { Panel } from '@/components/panel';
import { abrirEntrada, abrirTecnicaEn, buscarEntrada, entradaDeArbol, FilaBoton, topeTecnica } from '@/components/tecnicas-partes';
import { useTema } from '@/components/tema';
import { espacio, fuentes } from '@/theme';

/**
 * Lista de técnicas (app.md 8). Dos pestañas:
 * - «Mis técnicas»: lo que tiene el PJ (de la ficha) y sus topes por nivel
 *   (normas 10); cada árbol abre su lista completa.
 * - «Catálogo»: botones por categoría hasta la lista con sus descripciones.
 * Es solo de consulta: las técnicas se aprenden en las misiones de aprendizaje
 * (normas 11).
 */
const ICONOS: Record<CategoriaCatalogo['id'], NombreIcono> = {
  academia: 'academia',
  generales: 'generales',
  clan: 'clan',
  aldeas: 'aldeas',
  elementales: 'elementales',
  invocaciones: 'invocaciones',
};

export default function Tecnicas() {
  const [vista, setVista] = useState<'mias' | 'catalogo'>('mias');
  const { paleta } = useTema();
  return (
    <View style={styles.contenedor}>
      <View style={[styles.pestanas, { borderBottomColor: paleta.borde, backgroundColor: paleta.superficieAlta }]}>
        <Pestana activa={vista === 'mias'} titulo="Mis técnicas" onPress={() => setVista('mias')} />
        <Pestana activa={vista === 'catalogo'} titulo="Catálogo" onPress={() => setVista('catalogo')} />
      </View>
      {vista === 'mias' ? <MisTecnicas verCatalogo={() => setVista('catalogo')} /> : <Catalogo />}
    </View>
  );
}

function Catalogo() {
  const { data, isLoading, error } = useCatalogoTecnicas();
  const { paleta, texto } = useTema();
  if (isLoading) return <ActivityIndicator style={{ marginTop: espacio.xl }} color={paleta.acento} />;
  if (error || !data) return <Text style={[texto.suave, styles.nota]}>No se pudo cargar la lista de técnicas.</Text>;
  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      <Mosaico>
        {data.map((c) => {
          const entradas = c.grupos.flatMap((g) => g.entradas);
          return (
            <Losa
              key={c.id}
              titulo={c.titulo}
              icono={ICONOS[c.id]}
              bloqueado={entradas.length === 0}
              motivoBloqueo="Sin técnicas"
              onPress={() =>
                entradas.length === 1
                  ? abrirEntrada(entradas[0]!)
                  : router.push({ pathname: '/tecnicas-lista', params: { categoria: c.id } })
              }
            />
          );
        })}
      </Mosaico>
      <Text style={[texto.suave, styles.nota]}>
        Solo para consultar. Las técnicas se aprenden en las misiones de aprendizaje.
      </Text>
    </ScrollView>
  );
}

function MisTecnicas({ verCatalogo }: { verCatalogo: () => void }) {
  const { data, isLoading } = useFicha();
  const { paleta } = useTema();
  if (isLoading) return <ActivityIndicator style={{ marginTop: espacio.xl }} color={paleta.acento} />;
  if (!data?.ficha)
    return (
      <ScrollView contentContainerStyle={styles.contenido}>
        <Panel titulo="Mis técnicas">
          <Vacio>Aún no hay ficha con técnicas que enseñar. Mientras, puedes mirar el catálogo.</Vacio>
          <FilaBoton titulo="Ver el catálogo" onPress={verCatalogo} />
        </Panel>
      </ScrollView>
    );
  return <ListaMias ficha={data.ficha} />;
}

function ListaMias({ ficha }: { ficha: FichaPJ }) {
  const { paleta } = useTema();
  const { data: catalogo } = useCatalogoTecnicas();
  const { data: estado } = useEstadoPartida();
  const academia = ficha.arboles.filter((a) => a.tipo === 'ACADEMIA');
  const otros = ficha.arboles.filter((a) => a.tipo !== 'ACADEMIA');
  const nombreAldea = ALDEAS[ficha.aldea]?.nombre ?? ficha.aldea;
  const listaAldea = buscarEntrada(catalogo, nombreAldea, 'aldeas');
  const listaGenerales = buscarEntrada(catalogo, 'Técnicas generales', 'generales');

  const arbol = (a: FichaPJ['arboles'][number]) => {
    const entrada = entradaDeArbol(catalogo, a);
    return (
      <View key={`${a.tipo}-${a.nombre}`}>
        <TarjetaArbol arbol={a} abrirTecnica={entrada ? (t) => abrirTecnicaEn(entrada, t) : undefined} />
        {entrada ? (
          <Pressable
            onPress={() => abrirEntrada(entrada)}
            accessibilityRole="button"
            accessibilityHint="Abre todas las técnicas de este árbol"
            style={({ pressed }) => pressed && { opacity: 0.7 }}
          >
            <Text style={[styles.verArbol, { color: paleta.acentoTinta }]}>Ver el árbol completo ›</Text>
          </Pressable>
        ) : null}
      </View>
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      <Panel titulo="Tus topes">
        <Text style={[styles.mini, { color: paleta.textoSuave }]}>Las técnicas, con nivel {ficha.nivel}; las ramas, a cualquier nivel (normas 10):</Text>
        <View style={styles.topes}>
          <Tope etiqueta="Ramas" valor={`Nv ${NIVEL_MAX_RAMA}`} />
          <Tope etiqueta="Técnicas" valor={`Nv ${topeTecnica(ficha.nivel)}`} />
          <Tope etiqueta="Especialidades" valor={`${especialidadesDeNivel(NIVEL_MAX_RAMA)} por rama`} />
        </View>
        {estado ? (
          <View style={styles.filaIcono}>
            <Icono nombre="aprendizaje" tamano={20} color={estado.puedeAprender ? paleta.acentoTinta : paleta.textoSuave} />
            <Text style={[styles.mini, { color: paleta.texto, flex: 1 }]}>
              {estado.puedeAprender
                ? 'Puedes hacer una misión de aprendizaje para aprender algo nuevo.'
                : `Te ${estado.misionesParaAprender === 1 ? 'falta 1 misión normal' : `faltan ${estado.misionesParaAprender} misiones normales`} para la próxima misión de aprendizaje.`}
            </Text>
          </View>
        ) : null}
        {ficha.pendientes.nivelesRama > 0 ? (
          <Text style={[styles.mini, { color: paleta.sello }]}>
            Tienes {ficha.pendientes.nivelesRama} {ficha.pendientes.nivelesRama === 1 ? 'nivel de rama' : 'niveles de rama'} gratis
            por repartir en la Ficha (botón «Repartir ahora»).
          </Text>
        ) : null}
      </Panel>

      <Panel titulo="Árboles de habilidad">
        {otros.length ? otros.map(arbol) : <Vacio>Todavía ninguno aparte de la academia.</Vacio>}
        <Text style={[styles.subtitulo, { color: paleta.texto }]}>Árboles de la academia</Text>
        {academia.map(arbol)}
      </Panel>

      <Panel titulo="Elementos e invocación">
        <Dato etiqueta="Elementos" valor={ficha.elementos.length ? ficha.elementos.join(', ') : ficha.elementoElegido ? `${ficha.elementoElegido}, por aprender` : 'Ninguno todavía'} />
        <Dato etiqueta="Pacto de invocación" valor={ficha.invocacion ?? 'Ninguno'} />
      </Panel>

      <Panel titulo="Técnicas de aldea y generales">
        <ListaNiveles
          titulo={`De ${nombreAldea}`}
          icono="aldeas"
          lista={ficha.tecnicasAldea}
          tope={topeTecnica(ficha.nivel)}
          verTodas={listaAldea ? () => abrirEntrada(listaAldea) : undefined}
        />
        <ListaNiveles
          titulo="Generales"
          icono="generales"
          lista={ficha.tecnicasGenerales}
          tope={topeTecnica(ficha.nivel)}
          verTodas={listaGenerales ? () => abrirEntrada(listaGenerales) : undefined}
        />
      </Panel>
    </ScrollView>
  );
}

function Tope({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  const { paleta } = useTema();
  return (
    <View style={[styles.tope, { borderColor: paleta.borde, backgroundColor: paleta.fondo }]}>
      <Text style={[styles.topeEtiqueta, { color: paleta.textoSuave }]}>{etiqueta}</Text>
      <Text style={[styles.topeValor, { color: paleta.texto }]}>{valor}</Text>
    </View>
  );
}

function ListaNiveles({
  titulo,
  icono,
  lista,
  tope,
  verTodas,
}: {
  titulo: string;
  icono: NombreIcono;
  lista: { nombre: string; nivel: number }[];
  tope: number;
  verTodas?: () => void;
}) {
  const { paleta } = useTema();
  return (
    <View style={{ gap: espacio.s }}>
      <View style={styles.filaIcono}>
        <Icono nombre={icono} tamano={18} color={paleta.acentoTinta} />
        <Text style={[styles.subtitulo, { color: paleta.texto }]}>{titulo}</Text>
      </View>
      {lista.length ? (
        lista.map((t) => <Dato key={t.nombre} etiqueta={t.nombre} valor={`Nivel ${t.nivel} / ${Math.min(5, tope)}`} />)
      ) : (
        <Vacio>Aún ninguna. Se aprenden con misiones de aprendizaje.</Vacio>
      )}
      {verTodas ? <FilaBoton titulo="Ver todas" onPress={verTodas} /> : null}
    </View>
  );
}

function Pestana({ activa, titulo, onPress }: { activa: boolean; titulo: string; onPress: () => void }) {
  const { paleta } = useTema();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: activa }}
      style={[styles.pestana, activa && { borderBottomWidth: 3, borderBottomColor: paleta.acento }]}
    >
      <Text style={[styles.pestanaTexto, { color: activa ? paleta.texto : paleta.textoSuave }]}>{titulo}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1 },
  pestanas: { flexDirection: 'row', borderBottomWidth: 1 },
  pestana: { flex: 1, paddingVertical: espacio.m, alignItems: 'center' },
  pestanaTexto: { fontFamily: fuentes.titulo, fontSize: 15 },
  contenido: { padding: espacio.l, paddingBottom: espacio.xxl, gap: espacio.l },
  nota: { textAlign: 'center', marginTop: espacio.m },
  mini: { fontSize: 13, lineHeight: 18 },
  subtitulo: { fontSize: 15, fontWeight: '700' },
  topes: { flexDirection: 'row', gap: espacio.s },
  tope: { flex: 1, borderWidth: 1, borderRadius: 4, padding: espacio.s, alignItems: 'center', gap: 2 },
  topeEtiqueta: { fontSize: 12 },
  topeValor: { fontSize: 16, fontWeight: '700' },
  filaIcono: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  verArbol: { fontSize: 13, fontWeight: '700', textAlign: 'right', marginTop: 4 },
});
