import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useEstadoPartida, useIniciarSesion } from '@/api/consultas';
import { Boton } from '@/components/boton';
import { CabeceraSesion, PieSesion } from '@/components/cabecera-sesion';
import { Chat } from '@/components/chat';
import { useTema } from '@/components/tema';
import { espacio, radio } from '@/theme';

/**
 * Sesión (app.md, sección 4): solo el avatar, la barra de Vida (verde), la de
 * Chakra (azul), el chat y, abajo, la de Bingo (roja, con el 0 en el centro).
 */
export default function Sesion() {
  const { data: estado } = useEstadoPartida();
  const { paleta, texto } = useTema();
  const iniciar = useIniciarSesion();
  const pedido = useRef(false);

  // Con misión en curso, al entrar se pide la apertura (una vez por entrada): el servidor no
  // hace nada salvo si la apertura anterior falló a medias. Sin misión, el narrador no
  // empieza solo: la Tienda se cierra durante la misión y el jugador puede querer comprar
  // antes (petición de Ivan, 13-12-2026). La empieza el botón «Empezar misión».
  useEffect(() => {
    if (!estado || pedido.current || !estado.tieneFicha || !estado.misionActiva) return;
    pedido.current = true;
    iniciar.mutate();
  }, [estado, iniciar]);
  const sinMision = Boolean(estado?.tieneFicha && !estado.misionActiva && !iniciar.isPending && !iniciar.isError);

  return (
    <View style={styles.contenedor}>
      <CabeceraSesion estado={estado} />
      {iniciar.isPending ? (
        <View style={styles.aviso}>
          <ActivityIndicator color={paleta.acento} />
          <Text style={texto.suave}>El narrador prepara la escena…</Text>
        </View>
      ) : null}
      {sinMision ? (
        <View style={[styles.empezar, { borderColor: paleta.borde, backgroundColor: paleta.superficie }]}>
          <Text style={texto.cuerpo}>
            No tienes ninguna misión en curso. En cuanto empiece, la Tienda se cierra hasta que la termines.
          </Text>
          <View style={styles.botones}>
            {estado?.tiendaAbierta ? (
              <Boton titulo="Ir a la Tienda" variante="secundario" onPress={() => router.push('/tienda')} />
            ) : null}
            <Boton titulo="Empezar misión" onPress={() => iniciar.mutate()} />
          </View>
        </View>
      ) : null}
      {iniciar.isError ? (
        <View style={styles.error}>
          <Text style={[texto.cuerpo, { color: paleta.error }]}>{iniciar.error.message}</Text>
          <Boton titulo="Reintentar" variante="secundario" onPress={() => iniciar.mutate()} />
        </View>
      ) : null}
      <Chat modo="SESION" placeholder="¿Qué hace tu personaje?" />
      <PieSesion bingo={estado?.barras?.bingo ?? 0} />
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1 },
  error: { gap: espacio.s, padding: espacio.m },
  empezar: { gap: espacio.s, margin: espacio.m, padding: espacio.m, borderWidth: 1, borderRadius: radio.m },
  botones: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s, justifyContent: 'flex-end' },
  aviso: { flexDirection: 'row', gap: espacio.s, alignItems: 'center', justifyContent: 'center', padding: espacio.m },
});
