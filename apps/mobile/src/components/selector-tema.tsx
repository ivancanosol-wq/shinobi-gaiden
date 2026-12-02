import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Aldea } from '@/api/tipos';
import { ALDEAS, LISTA_ALDEAS, SimboloAldea } from '@/aldeas';
import { Icono } from '@/components/iconos';
import { Panel } from '@/components/panel';
import { useTema } from '@/components/tema';
import { espacio, fuentes, paletas, radio } from '@/theme';

/**
 * Recompensa off-rol de nivel 10 (Ajustes): elegir el tema de la app. Hasta
 * entonces sale bloqueado y explica cómo se consigue. «Mi aldea» vuelve al
 * tema de la aldea del PJ. El pergamino es solo del inicio y el login.
 */
export function SelectorTema() {
  const { paleta, texto, temaLibre, elegido, setElegido } = useTema();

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
          const p = paletas[id ?? 'COMUN'];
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
              {id === null ? (
                <Icono nombre="aldeas" tamano={28} color={paleta.simbolo} />
              ) : (
                <SimboloAldea aldea={id} tamano={28} color={p.simbolo} />
              )}
              <Text style={[styles.nombre, { color: p.texto }]}>{nombre}</Text>
              <View style={[styles.franja, { backgroundColor: id === null ? paleta.acento : p.acento }]} />
            </Pressable>
          );
        })}
      </View>
    </Panel>
  );
}

const styles = StyleSheet.create({
  bloqueo: { flexDirection: 'row', alignItems: 'center', gap: espacio.m },
  candado: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s },
  opcion: {
    width: '31.5%',
    alignItems: 'center',
    gap: 4,
    paddingTop: espacio.s,
    borderWidth: 1.5,
    borderRadius: radio.m,
    overflow: 'hidden',
  },
  activa: { borderWidth: 3 },
  nombre: { fontFamily: fuentes.titulo, fontSize: 12 },
  franja: { alignSelf: 'stretch', height: 5, marginTop: 2 },
});
