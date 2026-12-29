import { type ReactNode, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { MensajeChat, ModoChat } from '@/api/tipos';
import { useEnviarMensaje, useEstadoPartida, useMensajes, useTurnoEnCurso } from '@/api/consultas';
import { ErrorApi } from '@/api/error-api';
import { Avatar } from '@/components/avatar';
import { AvatarGuia, NOMBRE_GUIA, VOZ_SENSEI } from '@/components/guia-ninja';
import { TextoSensei } from '@/components/texto-sensei';
import { useTema } from '@/components/tema';
import { espacio, fuentes, radio } from '@/theme';

/** Texto que llega al chat desde fuera (las ventanitas del turno). */
export type MensajePreparado = { texto: string; enviar: boolean };

/**
 * Chat con Claude. Cada modo tiene su propio historial y su propio prompt de
 * sistema en el backend (instrucciones del proyecto, MODOS Y PROMPTS).
 */
export function Chat({
  modo,
  placeholder,
  inicial,
  saludo,
  pie,
  mensaje,
  onMensaje,
  onEnviar,
}: {
  modo: ModoChat;
  /** Lo que va debajo de la entrada (la barra de Bingo en Sesión). Se esconde con el teclado abierto. */
  pie?: ReactNode;
  /** Primer mensaje del guía ninja si el chat está vacío (chats off-rol: Normas y Ficha). */
  saludo?: string;
  placeholder?: string;
  inicial?: string;
  /** En combate, el mensaje pasa antes por las ventanitas del turno; vuelve por `mensaje`. */
  onEnviar?: (texto: string) => void;
  /** Lo que vuelve de las ventanitas: se envía solo o, si se cancelan, se deja en el campo. */
  mensaje?: MensajePreparado | null;
  /** Ya se ha recogido `mensaje`. */
  onMensaje?: () => void;
}) {
  const { data: mensajes = [], isLoading } = useMensajes(modo);
  const enviar = useEnviarMensaje(modo);
  // `inicial`: texto ya escrito (p. ej. «Sobre la sección 13…» desde las Normas).
  const [borrador, setBorrador] = useState(inicial ?? '');
  const { paleta, texto } = useTema();
  // En los chats off-rol responde el guía ninja (Claude fuera de la partida).
  const guia = modo === 'NORMAS' || modo === 'FICHA';
  // En los chats on-rol habla el narrador y cada mensaje del jugador lleva el
  // avatar de su PJ (el de la creación: imagen subida o retrato SVG).
  const narrador = modo === 'SESION' || modo === 'APRENDIZAJE';
  const { data: estado } = useEstadoPartida();
  const pj: DatosPJ | undefined = narrador
    ? { avatarUrl: estado?.avatarUrl ?? null, nombre: estado?.nombrePJ ?? null }
    : undefined;
  // El saludo no se guarda: solo se ve mientras el chat está vacío.
  const base: MensajeChat[] =
    guia && saludo && !isLoading && mensajes.length === 0 && !enviar.isPending
      ? [{ id: 'saludo', autor: 'CLAUDE', contenido: saludo } as MensajeChat]
      : mensajes;
  // Mientras Claude contesta (puede tardar medio minuto si lee documentos), el
  // mensaje del jugador ya se ve y debajo aparece «pensando…». Antes el texto
  // desaparecía sin dejar rastro y parecía que no se había enviado.
  // Si se salió a mitad de un turno, al volver sigue el «pensando…» hasta que el narrador acaba.
  const turnoAjeno = useTurnoEnCurso(modo);
  const pendiente = enviar.isPending && typeof enviar.variables === 'string' ? enviar.variables : turnoAjeno?.contenido ?? null;
  const ocupado = enviar.isPending || turnoAjeno !== null;
  const conSaludo: MensajeChat[] = ocupado
    ? [
        ...base,
        ...(pendiente ? [{ id: 'enviando', autor: 'JUGADOR', contenido: pendiente } as MensajeChat] : []),
        { id: 'pensando', autor: 'CLAUDE', contenido: '' } as MensajeChat,
      ]
    : base;

  // Un doble toque llega antes de que isPending cambie: la marca evita mandar dos veces.
  const enviando = useRef(false);
  const mandar = (contenido: string) => {
    if (!contenido || ocupado || enviando.current) return;
    enviando.current = true;
    enviar.mutate(contenido, {
      // Si falla, el texto vuelve al campo para reenviarlo sin escribirlo otra vez
      // (salvo si era repetido o el narrador aún contestaba: 409).
      onError: (e) => {
        if (!(e instanceof ErrorApi && e.estado === 409)) setBorrador((actual) => actual || contenido);
      },
      onSettled: () => {
        enviando.current = false;
      },
    });
  };
  useEffect(() => {
    if (!mensaje) return;
    onMensaje?.();
    if (mensaje.enviar && !ocupado) mandar(mensaje.texto);
    else setBorrador(mensaje.texto);
  });
  const motivoError =
    enviar.error instanceof ErrorApi && enviar.error.estado < 500
      ? enviar.error.message
      : 'No se pudo enviar. Revisa la conexión e inténtalo otra vez.';

  const margen = useSafeAreaInsets();
  const altoTeclado = useAltoTeclado();
  const tecladoAbierto = altoTeclado > 0;
  // Android (edge-to-edge, SDK 58) no encoge la ventana con el teclado y el
  // KeyboardAvoidingView no se entera: dejamos debajo de la entrada un hueco del
  // alto del teclado más la barra de navegación del móvil (RN da el alto del
  // teclado sin esa barra). Con el teclado cerrado, el hueco es solo la barra
  // del móvil, para que la entrada (o el pie) no quede debajo de ella.
  const ios = Platform.OS === 'ios';
  const hueco = ios ? (tecladoAbierto ? 0 : margen.bottom) : altoTeclado + margen.bottom;

  const contenido = (
    <>
      <FlatList
        data={[...conSaludo].reverse()}
        inverted
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.lista}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) =>
          item.id === 'pensando' ? (
            <Pensando guia={guia} narrador={narrador} />
          ) : (
            <Burbuja mensaje={item} guia={guia} pj={pj} />
          )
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
          onPress={() => {
            if (onEnviar) {
              Keyboard.dismiss();
              onEnviar(borrador.trim());
            } else mandar(borrador.trim());
            setBorrador('');
          }}
          disabled={!borrador.trim() || ocupado}
          accessibilityRole="button"
          accessibilityLabel="Enviar"
          style={({ pressed }) => [styles.enviar, { backgroundColor: paleta.acento }, pressed && { opacity: 0.8 }]}
        >
          <Text style={[styles.enviarTexto, { color: paleta.acentoTexto }]}>{ocupado ? '…' : 'Enviar'}</Text>
        </Pressable>
      </View>
      {/* Con el teclado abierto el pie se esconde: deja sitio al chat y la entrada queda pegada al teclado. */}
      {pie && !tecladoAbierto ? pie : null}
      {hueco > 0 ? (
        <View
          style={{
            height: hueco,
            backgroundColor: pie && !tecladoAbierto ? paleta.superficie : paleta.superficieAlta,
          }}
        />
      ) : null}
    </>
  );

  return ios ? (
    <KeyboardAvoidingView style={styles.contenedor} behavior="padding" keyboardVerticalOffset={90}>
      {contenido}
    </KeyboardAvoidingView>
  ) : (
    <View style={styles.contenedor}>{contenido}</View>
  );
}

/** Burbuja de espera mientras Claude contesta. */
function Pensando({ guia, narrador }: { guia?: boolean; narrador?: boolean }) {
  const { paleta, texto } = useTema();
  // El servidor gratuito se duerme si nadie lo usa y tarda en despertar: lo avisamos.
  const [lento, setLento] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setLento(true), 12_000);
    return () => clearTimeout(t);
  }, []);
  const conAvatar = guia || narrador;
  const nombre = guia ? NOMBRE_GUIA : narrador ? NOMBRE_NARRADOR : null;
  const burbuja = (
    <View style={[styles.burbuja, styles.ajena, conAvatar && styles.burbujaConAvatar, { backgroundColor: paleta.superficie, borderColor: paleta.borde, borderLeftColor: paleta.acento }]}>
      {nombre ? <Text style={[styles.nombre, { color: paleta.acentoTinta }]}>{nombre}</Text> : null}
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
  if (!conAvatar) return burbuja;
  return (
    <View style={styles.filaAjena}>
      <AvatarGuia tamano={TAMANO_AVATAR} traje={guia ? 'sensei' : 'ninja'} borde={paleta.acento} />
      {burbuja}
    </View>
  );
}

/** El narrador es el mismo personaje que el guía, con su traje de ninja. */
const NOMBRE_NARRADOR = 'Narrador';

type DatosPJ = { avatarUrl: string | null; nombre: string | null };

const TAMANO_AVATAR = 38;

/**
 * El jugador escribe en papel tintado; el narrador, en papel claro con una
 * franja del color de la aldea, como una página de pergamino. En los chats
 * on-rol (`pj` presente) el narrador sale a la izquierda con su avatar y el
 * jugador a la derecha con el de su PJ; en Normas y Ficha habla el guía ninja.
 */
function Burbuja({ mensaje, guia, pj }: { mensaje: MensajeChat; guia?: boolean; pj?: DatosPJ }) {
  const { paleta, texto } = useTema();
  const propio = mensaje.autor === 'JUGADOR';
  const sistema = mensaje.autor === 'SISTEMA';
  const deClaude = mensaje.autor === 'CLAUDE';

  if (deClaude && (guia || pj)) {
    // En la lección de la academia habla Claude sensei, con su traje (Ivan, 26-12-2026).
    const sensei = !guia && mensaje.contenido.startsWith(VOZ_SENSEI);
    return (
      <View style={styles.filaAjena}>
        <AvatarGuia tamano={TAMANO_AVATAR} traje={guia || sensei ? 'sensei' : 'ninja'} borde={paleta.acento} />
        <View style={[styles.burbuja, styles.ajena, styles.burbujaConAvatar, { backgroundColor: paleta.superficie, borderColor: sensei ? paleta.sello : paleta.borde, borderLeftColor: sensei ? paleta.sello : paleta.acento }]}>
          {sensei ? (
            <TextoSensei>{mensaje.contenido.slice(VOZ_SENSEI.length)}</TextoSensei>
          ) : (
            <>
              <Text style={[styles.nombre, { color: paleta.acentoTinta }]}>{guia ? NOMBRE_GUIA : NOMBRE_NARRADOR}</Text>
              <Text style={texto.cuerpo}>{mensaje.contenido}</Text>
            </>
          )}
        </View>
      </View>
    );
  }

  if (propio && pj) {
    return (
      <View style={styles.filaPropia}>
        <View style={[styles.burbuja, styles.propia, styles.burbujaConAvatar, { backgroundColor: paleta.superficieAlta, borderColor: paleta.borde }]}>
          {pj.nombre ? (
            <Text style={[styles.nombre, styles.nombrePropio, { color: paleta.textoSuave }]}>{pj.nombre}</Text>
          ) : null}
          <Text style={texto.cuerpo}>{mensaje.contenido}</Text>
        </View>
        <Avatar url={pj.avatarUrl} tamano={TAMANO_AVATAR} placa={false} />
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
  filaAjena: { flexDirection: 'row', alignItems: 'flex-start', gap: espacio.s, maxWidth: '94%' },
  filaPropia: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: espacio.s,
    maxWidth: '94%',
    alignSelf: 'flex-end',
  },
  burbujaConAvatar: { flexShrink: 1, maxWidth: undefined },
  aviso: { fontSize: 13, marginTop: espacio.xs },
  filaPensando: { flexDirection: 'row', alignItems: 'center', gap: espacio.s },
  nombre: { fontFamily: fuentes.titulo, fontSize: 13, marginBottom: 2 },
  nombrePropio: { textAlign: 'right' },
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

/**
 * Alto del teclado en pantalla (0 si está cerrado). En Android, React Native lo
 * da sin la barra de navegación del móvil (ReactRootView.checkForKeyboardEvents).
 */
export function useAltoTeclado() {
  const [alto, setAlto] = useState(0);
  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const mostrar = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (e) =>
      setAlto(Math.max(1, e.endCoordinates?.height ?? 0)),
    );
    const ocultar = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setAlto(0));
    return () => {
      mostrar.remove();
      ocultar.remove();
    };
  }, []);
  return alto;
}
