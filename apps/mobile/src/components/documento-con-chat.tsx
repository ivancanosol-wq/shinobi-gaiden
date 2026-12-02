import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { ModoChat } from '@/api/tipos';
import { Chat } from '@/components/chat';
import { useTema } from '@/components/tema';
import { espacio, fuentes } from '@/theme';

/**
 * Chats off-rol (app.md 2): primero se ve el documento y debajo queda el chat.
 * Un interruptor alterna entre leer el documento y hablar con Claude.
 */
export function DocumentoConChat({
  modo,
  contenido,
  cargando,
  placeholder,
}: {
  modo: ModoChat;
  contenido: string | undefined;
  cargando: boolean;
  placeholder: string;
}) {
  const [vista, setVista] = useState<'documento' | 'chat'>('documento');
  const { paleta, texto } = useTema();
  return (
    <View style={styles.contenedor}>
      <View style={[styles.pestanas, { borderBottomColor: paleta.borde, backgroundColor: paleta.superficieAlta }]}>
        <Pestana activa={vista === 'documento'} titulo="Documento" onPress={() => setVista('documento')} />
        <Pestana activa={vista === 'chat'} titulo="Preguntar" onPress={() => setVista('chat')} />
      </View>
      {vista === 'documento' ? (
        cargando ? (
          <ActivityIndicator style={{ marginTop: espacio.xl }} color={paleta.acento} />
        ) : (
          <ScrollView
            contentContainerStyle={[
              styles.documento,
              { backgroundColor: paleta.superficie, borderColor: paleta.borde },
            ]}
          >
            <Text style={texto.cuerpo} selectable>
              {contenido ?? 'No se pudo cargar.'}
            </Text>
          </ScrollView>
        )
      ) : (
        <Chat modo={modo} placeholder={placeholder} />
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
