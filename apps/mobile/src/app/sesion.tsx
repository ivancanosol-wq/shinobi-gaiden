import { useEffect, useRef } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useEstadoPartida, useIniciarSesion } from '@/api/consultas';
import { Boton } from '@/components/boton';
import { CabeceraSesion, PieSesion } from '@/components/cabecera-sesion';
import { Chat } from '@/components/chat';
import { useGuiaTurno, VentanasTurno } from '@/components/guia-turno';
import { PanelCombate } from '@/components/panel-combate';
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
  const guia = useGuiaTurno('SESION', estado?.combate ?? null);

  // Al entrar, el narrador abre la escena solo (una vez por entrada). Se pide también con
  // misión en curso: el servidor no hace nada salvo si la apertura anterior falló a medias.
  useEffect(() => {
    if (!estado || pedido.current || !estado.tieneFicha) return;
    pedido.current = true;
    iniciar.mutate();
  }, [estado, iniciar]);

  return (
    <View style={styles.contenedor}>
      <CabeceraSesion estado={estado} />
      {estado?.combate ? <PanelCombate combate={estado.combate} /> : null}
      {estado?.combate ? <VentanasTurno combate={estado.combate} guia={guia} /> : null}
      {iniciar.isPending ? (
        <View style={styles.aviso}>
          <ActivityIndicator color={paleta.acento} />
          <Text style={texto.suave}>El narrador prepara la escena…</Text>
        </View>
      ) : null}
      {iniciar.isError ? (
        <View style={styles.error}>
          <Text style={[texto.cuerpo, { color: paleta.error }]}>{iniciar.error.message}</Text>
          <Boton titulo="Reintentar" variante="secundario" onPress={() => iniciar.mutate()} />
        </View>
      ) : null}
      <Chat
        modo="SESION"
        placeholder={estado?.combate ? '¿Qué haces? Cómo te defiendes, qué lanzas, si te mueves…' : '¿Qué hace tu personaje?'}
        onEnviar={estado?.combate ? guia.empezar : undefined}
        mensaje={guia.mensaje}
        onMensaje={guia.recogido}
        pie={<PieSesion bingo={estado?.barras?.bingo ?? 0} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1 },
  error: { gap: espacio.s, padding: espacio.m },
  aviso: { flexDirection: 'row', gap: espacio.s, alignItems: 'center', justifyContent: 'center', padding: espacio.m },
});
