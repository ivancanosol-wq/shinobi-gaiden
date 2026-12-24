import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Aldea } from '@/api/tipos';
import { ALDEAS, Estampa, LISTA_ALDEAS, SimboloAldea } from '@/aldeas';
import { Icono } from '@/components/iconos';
import { Panel } from '@/components/panel';
import { useTema } from '@/components/tema';
import { espacio, fuentes, paletas, paletasRenegado, radio } from '@/theme';

/**
 * Recompensa off-rol de nivel 10 (Ajustes): elegir el tema de la app. Hasta
 * entonces sale bloqueado y explica cómo se consigue. «Mi aldea» vuelve al
 * tema de la aldea del PJ. El pergamino es solo del inicio y el login.
 */
export function SelectorTema() {
  const { paleta, texto, aldea, renegado, temaLibre, elegido, setElegido } = useTema();

  if (!temaLibre) {
    return (
      <Panel titulo="Tema de la app">
        <View style={styles.bloqueo}>
          <View style={[styles.candado, { backgroundColor: paleta.superficieAlta, borderColor: paleta.borde }]}>
            <Icono nombre="candado" tamano={22} color={paleta.textoSuave} />
          </View>
          <Text style={[texto.suave, { flex: 1 }]}>
            El tema lo marca la aldea de tu personaje. Lleva a un personaje al nivel 10 y podrás elegir el que
            quieras.
          </Text>
        </View>
      </Panel>
    );
  }

  const opciones: (Aldea | null)[] = [null, ...LISTA_ALDEAS];
  return (
    <Panel titulo="Tema de la app">
      <Text style={texto.suave}>Recompensa por llevar un personaje al nivel 10.</Text>
      <View style={styles.rejilla}>
        {opciones.map((id) => {
          const activo = id === elegido;
          // «Mi aldea» enseña el paisaje de la del PJ.
          const muestra = id ?? aldea ?? 'COMUN';
          const p = renegado && muestra !== 'COMUN' ? paletasRenegado[muestra] : paletas[muestra];
          const nombre = id === null ? 'Mi aldea' : ALDEAS[id].nombre;
          return (
            <Pressable
              key={id ?? 'aldea'}
              onPress={() => setElegido(id)}
              accessibilityRole="radio"
              accessibilityState={{ checked: activo }}
              accessibilityLabel={nombre}
              style={[
                styles.opcion,
                { backgroundColor: p.fondo, borderColor: activo ? paleta.acento : p.borde },
                activo && styles.activa,
              ]}
            >
              <View style={styles.muestra}>
                <Estampa tema={muestra} paleta={p} renegado={renegado} alto={ALTO_MUESTRA} sombra={false} />
              </View>
              <View style={[styles.rotulo, { backgroundColor: p.cabecera }]}>
                {id === null ? (
                  <Icono nombre="aldeas" tamano={16} color={p.cabeceraTexto} />
                ) : (
                  <SimboloAldea aldea={id} tamano={16} color={p.cabeceraTexto} grosor={8} />
                )}
                <Text style={[styles.nombre, { color: p.cabeceraTexto }]} numberOfLines={1}>
                  {nombre}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </Panel>
  );
}

const ALTO_MUESTRA = 84;

const styles = StyleSheet.create({
  bloqueo: { flexDirection: 'row', alignItems: 'center', gap: espacio.m },
  candado: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s },
  opcion: {
    flexBasis: '46%',
    flexGrow: 1,
    borderWidth: 1.5,
    borderRadius: radio.m,
    overflow: 'hidden',
  },
  activa: { borderWidth: 3 },
  nombre: { fontFamily: fuentes.titulo, fontSize: 12 },
  muestra: { height: ALTO_MUESTRA, overflow: 'hidden' },
  rotulo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 6 },
});
