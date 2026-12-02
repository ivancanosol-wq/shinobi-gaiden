import { useEffect, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import type { MensajeChat, ModoChat } from '@/api/tipos';
import { useEnviarMensaje, useMensajes } from '@/api/consultas';
import { useTema } from '@/components/tema';
import { espacio, radio } from '@/theme';

/**
 * Chat con Claude. Cada modo tiene su propio historial y su propio prompt de
 * sistema en el backend (instrucciones del proyecto, MODOS Y PROMPTS).
 */
export function Chat({
  modo,
  placeholder,
  inicial,
  pedido,
}: {
  modo: ModoChat;
  placeholder?: string;
  inicial?: string;
  /** Mensaje que manda otra parte de la pantalla (p. ej. «Pedírselo» en la Tienda). Cambia `n` para mandarlo. */
  pedido?: { texto: string; n: number } | null;
}) {
  const { data: mensajes = [], isLoading } = useMensajes(modo);
  const enviar = useEnviarMensaje(modo);
  // `inicial`: texto ya escrito (p. ej. «Sobre la sección 13…» desde las Normas).
  const [borrador, setBorrador] = useState(inicial ?? '');
  const { paleta, texto } = useTema();

  useEffect(() => {
    if (pedido?.texto) enviar.mutate(pedido.texto);
    // Solo cuando llega un pedido nuevo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pedido?.n]);

  const mandar = () => {
    const contenido = borrador.trim();
    if (!contenido || enviar.isPending) return;
    setBorrador('');
    enviar.mutate(contenido);
  };

  return (
    <KeyboardAvoidingView
      style={styles.contenedor}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <FlatList
        data={[...mensajes].reverse()}
        inverted
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.lista}
        renderItem={({ item }) => <Burbuja mensaje={item} />}
        ListEmptyComponent={
          <Text style={[texto.suave, styles.vacio]}>
            {isLoading ? 'Cargando…' : 'Escribe para empezar.'}
          </Text>
        }
      />
      {enviar.isError ? (
        <Text style={[styles.error, { color: paleta.error }]}>No se pudo enviar. Revisa la conexión e inténtalo otra vez.</Text>
      ) : null}
      <View style={[styles.entrada, { borderTopColor: paleta.borde, backgroundColor: paleta.superficieAlta }]}>
        <TextInput
          style={[
            styles.campo,
            { backgroundColor: paleta.superficie, borderColor: paleta.borde, color: paleta.texto },
          ]}
          value={borrador}
          onChangeText={setBorrador}
          placeholder={placeholder ?? 'Escribe…'}
          placeholderTextColor={paleta.textoSuave}
          multiline
        />
        <Pressable
          onPress={mandar}
          disabled={!borrador.trim() || enviar.isPending}
          accessibilityRole="button"
          accessibilityLabel="Enviar"
          style={({ pressed }) => [styles.enviar, { backgroundColor: paleta.acento }, pressed && { opacity: 0.8 }]}
        >
          <Text style={[styles.enviarTexto, { color: paleta.acentoTexto }]}>{enviar.isPending ? '…' : 'Enviar'}</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

/**
 * El jugador escribe en papel tintado; el narrador, en papel claro con una
 * franja del color de la aldea, como una página de pergamino.
 */
function Burbuja({ mensaje }: { mensaje: MensajeChat }) {
  const { paleta, texto } = useTema();
  const propio = mensaje.autor === 'JUGADOR';
  const sistema = mensaje.autor === 'SISTEMA';
  return (
    <View
      style={[
        styles.burbuja,
        propio
          ? [styles.propia, { backgroundColor: paleta.superficieAlta, borderColor: paleta.borde }]
          : [
              styles.ajena,
              {
                backgroundColor: paleta.superficie,
                borderColor: paleta.borde,
                borderLeftColor: sistema ? paleta.sello : paleta.acento,
              },
            ],
      ]}
    >
      <Text style={[texto.cuerpo, sistema && { fontStyle: 'italic', color: paleta.textoSuave }]}>
        {mensaje.contenido}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1 },
  lista: { padding: espacio.l, gap: espacio.m },
  vacio: { textAlign: 'center', marginTop: espacio.xl },
  burbuja: { padding: espacio.m, borderRadius: radio.m, maxWidth: '88%', borderWidth: 1 },
  propia: { alignSelf: 'flex-end', borderBottomRightRadius: 2 },
  ajena: { alignSelf: 'flex-start', borderLeftWidth: 4, borderTopLeftRadius: 2, borderBottomLeftRadius: 2 },
  error: { textAlign: 'center', paddingHorizontal: espacio.l },
  entrada: {
    flexDirection: 'row',
    gap: espacio.s,
    padding: espacio.m,
    borderTopWidth: 1,
  },
  campo: {
    flex: 1,
    minHeight: 44,
    maxHeight: 140,
    paddingHorizontal: espacio.m,
    paddingVertical: espacio.s,
    borderRadius: radio.m,
    borderWidth: 1,
    fontSize: 16,
  },
  enviar: {
    paddingHorizontal: espacio.l,
    justifyContent: 'center',
    borderRadius: radio.m,
  },
  enviarTexto: { fontWeight: '700' },
});
