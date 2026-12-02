import { useEffect, useRef } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useEstadoPartida, useIniciarSesion } from '@/api/consultas';
import { CabeceraSesion, PieSesion } from '@/components/cabecera-sesion';
import { Chat } from '@/components/chat';
import { useTema } from '@/components/tema';
import { espacio } from '@/theme';

/**
 * Sesión (app.md, sección 4): solo el avatar, la barra de Vida (verde), la de
 * Chakra (azul), el chat y, abajo, la de Bingo (roja, con el 0 en el centro).
 */
export default function Sesion() {
  const { data: estado } = useEstadoPartida();
  const { paleta, texto } = useTema();
  const iniciar = useIniciarSesion();
  const pedido = useRef(false);

  // Al entrar sin misión en curso, el narrador abre la escena solo (una vez).
  useEffect(() => {
    if (!estado || pedido.current || !estado.tieneFicha || estado.misionActiva) return;
    pedido.current = true;
    iniciar.mutate();
  }, [estado, iniciar]);

  return (
    <View style={styles.contenedor}>
      <CabeceraSesion estado={estado} />
      {iniciar.isPending ? (
        <View style={styles.aviso}>
          <ActivityIndicator color={paleta.acento} />
          <Text style={texto.suave}>El narrador prepara la escena…</Text>
        </View>
      ) : null}
      {iniciar.isError ? (
        <Text style={[texto.cuerpo, styles.aviso, { color: paleta.error }]}>{iniciar.error.message}</Text>
      ) : null}
      <Chat modo="SESION" placeholder="¿Qué hace tu personaje?" />
      <PieSesion bingo={estado?.barras?.bingo ?? 0} />
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1 },
  aviso: { flexDirection: 'row', gap: espacio.s, alignItems: 'center', justifyContent: 'center', padding: espacio.m },
});
