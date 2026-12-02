import { Stack, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, Text } from 'react-native';

import { useCatalogoTecnicas, useFicha } from '@/api/consultas';
import { Panel } from '@/components/panel';
import { abrirEntrada, FilaBoton, normalizar } from '@/components/tecnicas-partes';
import { useTema } from '@/components/tema';
import { espacio } from '@/theme';

/**
 * Botones de una categoría de la Lista de técnicas (app.md 8): los árboles de
 * academia, las aldeas con sus nueve clanes, los elementos, los pactos…
 */
export default function TecnicasLista() {
  const { categoria } = useLocalSearchParams<{ categoria: string }>();
  const { data, isLoading } = useCatalogoTecnicas();
  const { data: datosFicha } = useFicha();
  const { paleta, texto } = useTema();
  const cat = data?.find((c) => c.id === categoria);
  const ficha = datosFicha?.ficha;
  // En Clan, la aldea del PJ va primero.
  const grupos = [...(cat?.grupos ?? [])].sort(
    (a, b) => Number(normalizar(b.titulo ?? '') === normalizar(ficha?.aldea ?? '-')) - Number(normalizar(a.titulo ?? '') === normalizar(ficha?.aldea ?? '-')),
  );

  /** Lo que ya tiene el PJ se marca en la fila: su clan, sus elementos, su pacto. */
  const tuyo = (titulo: string): string | undefined => {
    if (!ficha) return undefined;
    const t = normalizar(titulo);
    if (categoria === 'clan' && normalizar(ficha.clan) === t) return 'Tu clan';
    if (categoria === 'elementales' && ficha.elementos.some((e) => normalizar(e) === t)) return 'Lo tienes';
    if (categoria === 'aldeas' && normalizar(ficha.aldea) === t) return 'Tu aldea';
    if (categoria === 'invocaciones' && ficha.invocacion && normalizar(ficha.invocacion).includes(t)) return 'Tu pacto';
    if (categoria === 'academia') return 'La tienes';
    return undefined;
  };

  return (
    <>
      <Stack.Screen options={{ title: cat?.titulo ?? 'Técnicas' }} />
      {isLoading ? (
        <ActivityIndicator style={{ marginTop: espacio.xl }} color={paleta.acento} />
      ) : !cat ? (
        <Text style={[texto.suave, styles.nota]}>No se encontró esta categoría.</Text>
      ) : (
        <ScrollView contentContainerStyle={styles.contenido}>
          {grupos.map((g, i) => (
            <Panel key={g.titulo ?? i} titulo={g.titulo ?? cat.titulo}>
              {g.entradas.map((e) => (
                <FilaBoton
                  key={`${e.documento}-${e.parte ?? ''}`}
                  titulo={e.titulo}
                  subtitulo={e.subtitulo}
                  derecha={tuyo(e.titulo)}
                  onPress={() => abrirEntrada(e)}
                />
              ))}
            </Panel>
          ))}
        </ScrollView>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: espacio.l, paddingBottom: espacio.xxl, gap: espacio.l },
  nota: { textAlign: 'center', marginTop: espacio.xl },
});
