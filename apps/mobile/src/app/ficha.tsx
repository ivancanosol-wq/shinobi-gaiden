import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useFicha } from '@/api/consultas';
import { Chat } from '@/components/chat';
import { FichaPersonaje } from '@/components/ficha-pj';
import { FormularioReparto } from '@/components/formulario-reparto';
import { useTema } from '@/components/tema';
import { espacio, fuentes } from '@/theme';

/**
 * Ficha de personaje (app.md 6): la ficha completa, dibujada con el tema de la
 * aldea, y el chat off-rol «Preguntar», donde el guía ninja explica la ficha (Haiku). Lo ganado al subir de nivel
 * se reparte con un formulario, sin IA (decisión del usuario, 2-12-2026). Si
 * el backend aún no manda la ficha con datos, se muestra el texto tal cual.
 */
export default function Ficha() {
  const { data, isLoading } = useFicha();
  const [vista, setVista] = useState<'ficha' | 'chat' | 'reparto'>('ficha');
  const { paleta, texto } = useTema();
  return (
    <View style={styles.contenedor}>
      <View style={[styles.pestanas, { borderBottomColor: paleta.borde, backgroundColor: paleta.superficieAlta }]}>
        <Pestana activa={vista !== 'chat'} titulo="Ficha" onPress={() => setVista('ficha')} />
        <Pestana activa={vista === 'chat'} titulo="Preguntar" onPress={() => setVista('chat')} />
      </View>
      {vista === 'chat' ? (
        <Chat
          modo="FICHA"
          placeholder="Pregunta sobre tu ficha…"
          saludo="Pregúntame lo que quieras de tu ficha: qué técnicas tienes, cuáles podrás aprender al subir de nivel, de dónde sale cada número… Si ves algo raro, dímelo y lo miramos."
        />
      ) : vista === 'reparto' ? (
        <FormularioReparto alTerminar={() => setVista('ficha')} />
      ) : isLoading ? (
        <ActivityIndicator style={{ marginTop: espacio.xl }} color={paleta.acento} />
      ) : data?.ficha ? (
        <FichaPersonaje ficha={data.ficha} alRepartir={() => setVista('reparto')} />
      ) : (
        <ScrollView
          contentContainerStyle={[styles.documento, { backgroundColor: paleta.superficie, borderColor: paleta.borde }]}
        >
          <Text style={texto.cuerpo} selectable>
            {data?.texto ?? 'No se pudo cargar la ficha.'}
          </Text>
        </ScrollView>
      )}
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
  documento: { margin: espacio.m, padding: espacio.l, borderWidth: 1, borderRadius: 4 },
});
