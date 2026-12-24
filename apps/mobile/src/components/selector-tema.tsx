import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ALDEAS, EmblemaComun, Estampa, LISTA_ALDEAS, SimboloAldea } from '@/aldeas';
import { Icono } from '@/components/iconos';
import { Panel } from '@/components/panel';
import { useTema, type TemaElegido } from '@/components/tema';
import { espacio, fuentes, paletas, paletasRenegado, radio } from '@/theme';

/**
 * Elegir el tema de la app (Ajustes). El de la aldea del PJ (el de serie) y el original de la app
 * están siempre disponibles; los de las demás aldeas son la recompensa off-rol de nivel 10 y hasta entonces salen con candado.
 */
export function SelectorTema() {
  const { paleta, texto, aldea, renegado, temaLibre, elegido, setElegido } = useTema();
  const opciones: TemaElegido[] = [...(aldea ? (['ALDEA'] as const) : []), 'COMUN', ...LISTA_ALDEAS.filter((a) => a !== aldea)];
  // Una elección que ya no puede usar (sin la recompensa) equivale a la de su aldea.
  const activa: TemaElegido = !aldea && elegido === 'ALDEA' ? 'COMUN' : elegido === 'COMUN' || (temaLibre && elegido !== aldea) ? elegido : 'ALDEA';
  return (
    <Panel titulo="Tema de la app">
      <Text style={texto.suave}>
        {temaLibre
          ? 'Tienes todos los temas por llevar un personaje al nivel 10.'
          : 'Lleva a un personaje al nivel 10 y podrás elegir también los de las demás aldeas.'}
      </Text>
      <View style={styles.rejilla}>
        {opciones.map((id) => {
          const activo = id === activa;
          const bloqueado = !temaLibre && id !== 'COMUN' && id !== 'ALDEA';
          // «Mi aldea» enseña el paisaje de la del PJ.
          const muestra = id === 'ALDEA' ? (aldea ?? 'COMUN') : id;
          const p = renegado && muestra !== 'COMUN' ? paletasRenegado[muestra] : paletas[muestra];
          const nombre = id === 'COMUN' ? 'Original' : id === 'ALDEA' ? 'Mi aldea' : ALDEAS[id].nombre;
          return (
            <Pressable
              key={id}
              onPress={() => setElegido(id)}
              disabled={bloqueado}
              accessibilityRole="radio"
              accessibilityState={{ checked: activo, disabled: bloqueado }}
              accessibilityLabel={bloqueado ? `${nombre}, bloqueado hasta el nivel 10` : nombre}
              style={[
                styles.opcion,
                { backgroundColor: p.fondo, borderColor: activo ? paleta.acento : p.borde },
                activo && styles.activa,
              ]}
            >
              <View style={styles.muestra}>
                <Estampa tema={muestra} paleta={p} renegado={renegado} alto={ALTO_MUESTRA} sombra={false} />
                {bloqueado ? (
                  <View style={styles.velo}>
                    <Icono nombre="candado" tamano={28} color="#FFFFFF" />
                  </View>
                ) : null}
              </View>
              <View style={[styles.rotulo, { backgroundColor: p.cabecera }]}>
                {id === 'COMUN' ? (
                  <EmblemaComun tamano={16} tinta={p.cabeceraTexto} sello={p.cabeceraTexto} papel={p.cabecera} />
                ) : id === 'ALDEA' ? (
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
  velo: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(15,18,25,0.55)' },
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
