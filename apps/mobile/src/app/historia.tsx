import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useHistoria } from '@/api/consultas';
import { Panel } from '@/components/panel';
import { useTema } from '@/components/tema';
import { espacio } from '@/theme';

const PAPEL: Record<string, string> = {
  maestro_clan: 'Maestro del clan',
  titular_pacto: 'Titular de un pacto',
  companero_equipo: 'Compañero de equipo',
  maestro_equipo: 'Maestro del equipo',
  villano: 'Enemigo',
  otro: 'Conocido',
};

const RESULTADO: Record<string, string> = { EXITO: 'Superada', FRACASO: 'Fracasada', ABANDONO: 'Abandonada' };

/**
 * Historia del personaje (decisión de Ivan, 04-12-2026): el diario de misiones
 * terminadas, con el resumen que deja el narrador, y los NPC que conoce con su
 * trato. Sin secretos: ni ganchos, ni notas del narrador, ni fichas de NPC.
 */
export default function Historia() {
  const { data, isLoading, isError } = useHistoria();
  const { paleta, texto } = useTema();

  if (isLoading) return <ActivityIndicator style={{ marginTop: espacio.xl }} color={paleta.acento} />;
  if (isError || !data) {
    return <Text style={[texto.cuerpo, { padding: espacio.xl }]}>No se ha podido cargar la historia.</Text>;
  }

  return (
    <ScrollView contentContainerStyle={styles.contenedor}>
      {data.misionEnCurso ? (
        <Panel titulo="Ahora">
          <Text style={texto.cuerpo}>
            {data.misionEnCurso.tipo === 'ACADEMIA' ? 'Misión de academia' : `Misión de rango ${data.misionEnCurso.rango}`} en curso. Su resumen aparecerá aquí cuando el narrador la cierre.
          </Text>
        </Panel>
      ) : null}

      <Panel titulo="Diario de misiones">
        {data.diario.length === 0 ? (
          <Text style={texto.suave}>Todavía no has terminado ninguna misión.</Text>
        ) : (
          data.diario
            .slice()
            .reverse()
            .map((d, i) => (
              <View key={i} style={[styles.entrada, { borderColor: paleta.borde }]}>
                <Text style={texto.subtitulo}>
                  {d.tipo === 'ACADEMIA' ? 'Misión de academia' : `Misión de rango ${d.rango}`} · {RESULTADO[d.resultado] ?? d.resultado}
                </Text>
                <Text style={texto.suave}>
                  {d.fechaMundo} · +{d.exp} EXP · +{d.ryos} Ryos{d.nuevoRango ? ` · Ascenso a ${d.nuevoRango}` : ''}
                </Text>
                <Text style={texto.cuerpo}>{d.resumen}</Text>
              </View>
            ))
        )}
      </Panel>

      <Panel titulo="Personajes que conoces">
        {data.npcs.length === 0 ? (
          <Text style={texto.suave}>Aún no conoces a nadie importante.</Text>
        ) : (
          data.npcs.map((n) => (
            <View key={n.nombre} style={[styles.npc, { borderColor: paleta.borde }]}>
              <Text style={[texto.cuerpo, { flex: 1 }]}>
                {n.nombre}
                {n.estado !== 'VIVO' ? ` (${n.estado.toLowerCase()})` : ''}
              </Text>
              <Text style={texto.suave}>
                {PAPEL[n.papel] ?? n.papel} · {n.trato}
              </Text>
            </View>
          ))
        )}
      </Panel>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenedor: { padding: espacio.xl, gap: espacio.l },
  entrada: { gap: espacio.xs, paddingVertical: espacio.m, borderBottomWidth: 1 },
  npc: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s, alignItems: 'center', paddingVertical: espacio.s, borderBottomWidth: 1 },
});
