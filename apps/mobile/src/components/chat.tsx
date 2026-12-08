import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import { ErrorApi } from '@/api/error-api';
import { AvatarGuia, NOMBRE_GUIA } from '@/components/guia-ninja';
import { useTema } from '@/components/tema';
import { espacio, fuentes, radio } from '@/theme';

/**
 * Chat con Claude. Cada modo tiene su propio historial y su propio prompt de
 * sistema en el backend (instrucciones del proyecto, MODOS Y PROMPTS).
 */
export function Chat({
  modo,
  placeholder,
  inicial,
  saludo,
}: {
  modo: ModoChat;
  /** Primer mensaje del guía ninja si el chat está vacío (chats off-rol: Normas y Ficha). */
  saludo?: string;
  placeholder?: string;
  inicial?: string;
}) {
  const { data: mensajes = [], isLoading } = useMensajes(modo);
  const enviar = useEnviarMensaje(modo);
  // `inicial`: texto ya escrito (p. ej. «Sobre la sección 13…» desde las Normas).
  const [borrador, setBorrador] = useState(inicial ?? '');
  const { paleta, texto } = useTema();
  // En los chats off-rol responde el guía ninja (Claude fuera de la partida).
  const guia = modo === 'NORMAS' || modo === 'FICHA';
  // El saludo no se guarda: solo se ve mientras el chat está vacío.
  const base: MensajeChat[] =
    guia && saludo && !isLoading && mensajes.length === 0 && !enviar.isPending
      ? [{ id: 'saludo', autor: 'CLAUDE', contenido: saludo } as MensajeChat]
      : mensajes;
  // Mientras Claude contesta (puede tardar medio minuto si lee documentos), el
  // mensaje del jugador ya se ve y debajo aparece «pensando…». Antes el texto
  // desaparecía sin dejar rastro y parecía que no se había enviado.
  const conSaludo: MensajeChat[] =
    enviar.isPending && typeof enviar.variables === 'string'
      ? [
          ...base,
          { id: 'enviando', autor: 'JUGADOR', contenido: enviar.variables } as MensajeChat,
          { id: 'pensando', autor: 'CLAUDE', contenido: '' } as MensajeChat,
        ]
      : base;

  const mandar = () => {
    const contenido = borrador.trim();
    if (!contenido || enviar.isPending) return;
    setBorrador('');
    enviar.mutate(contenido, {
      // Si falla, el texto vuelve al campo para reenviarlo sin escribirlo otra vez.
      onError: () => setBorrador((actual) => actual || contenido),
    });
  };
  const motivoError =
    enviar.error instanceof ErrorApi && enviar.error.estado < 500
      ? enviar.error.message
      : 'No se pudo enviar. Revisa la conexión e inténtalo otra vez.';

  return (
    <KeyboardAvoidingView
      style={styles.contenedor}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <FlatList
        data={[...conSaludo].reverse()}
        inverted
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.lista}
        renderItem={({ item }) =>
          item.id === 'pensando' ? <Pensando guia={guia} /> : <Burbuja mensaje={item} guia={guia} />
        }
        ListEmptyComponent={
          <Text style={[texto.suave, styles.vacio]}>{isLoading ? 'Cargando…' : 'Escribe para empezar.'}</Text>
        }
      />
      {enviar.isError ? (
        <Text style={[styles.error, { color: paleta.error }]}>{motivoError}</Text>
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

/** Burbuja de espera mientras Claude contesta. */
function Pensando({ guia }: { guia?: boolean }) {
  const { paleta, texto } = useTema();
  // El servidor gratuito se duerme si nadie lo usa y tarda en despertar: lo avisamos.
  const [lento, setLento] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setLento(true), 12_000);
    return () => clearTimeout(t);
  }, []);
  const burbuja = (
    <View style={[styles.burbuja, styles.ajena, guia && styles.burbujaGuia, { backgroundColor: paleta.superficie, borderColor: paleta.borde, borderLeftColor: paleta.acento }]}>
      {guia ? <Text style={[styles.nombreGuia, { color: paleta.acento }]}>{NOMBRE_GUIA}</Text> : null}
      <View style={styles.filaPensando}>
        <ActivityIndicator size="small" color={paleta.acento} />
        <Text style={[texto.suave, { fontStyle: 'italic' }]}>{guia ? 'Pensando…' : 'Escribiendo…'}</Text>
      </View>
      {lento ? (
        <Text style={[texto.suave, styles.aviso]}>
          Está tardando: si el servidor estaba dormido, puede tardar hasta un minuto. No hace falta reenviar.
        </Text>
      ) : null}
    </View>
  );
  return guia ? (
    <View style={styles.filaGuia}>
      <AvatarGuia tamano={36} />
      {burbuja}
    </View>
  ) : (
    burbuja
  );
}

/**
 * El jugador escribe en papel tintado; el narrador, en papel claro con una
 * franja del color de la aldea, como una página de pergamino.
 */
function Burbuja({ mensaje, guia }: { mensaje: MensajeChat; guia?: boolean }) {
  const { paleta, texto } = useTema();
  const propio = mensaje.autor === 'JUGADOR';
  const sistema = mensaje.autor === 'SISTEMA';
  if (guia && mensaje.autor === 'CLAUDE') {
    return (
      <View style={styles.filaGuia}>
        <AvatarGuia tamano={36} />
        <View style={[styles.burbuja, styles.ajena, styles.burbujaGuia, { backgroundColor: paleta.superficie, borderColor: paleta.borde, borderLeftColor: paleta.acento }]}>
          <Text style={[styles.nombreGuia, { color: paleta.acento }]}>{NOMBRE_GUIA}</Text>
          <Text style={texto.cuerpo}>{mensaje.contenido}</Text>
        </View>
      </View>
    );
  }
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
  filaGuia: { flexDirection: 'row', alignItems: 'flex-start', gap: espacio.s, maxWidth: '94%' },
  burbujaGuia: { flexShrink: 1, maxWidth: undefined },
  aviso: { fontSize: 13, marginTop: espacio.xs },
  filaPensando: { flexDirection: 'row', alignItems: 'center', gap: espacio.s },
  nombreGuia: { fontFamily: fuentes.titulo, fontSize: 13, marginBottom: 2 },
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
