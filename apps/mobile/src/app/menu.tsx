import { Redirect, router } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useEstadoPartida } from '@/api/consultas';
import { useSesion } from '@/api/sesion';
import { Boton } from '@/components/boton';
import { EncabezadoPJ } from '@/components/encabezado-pj';
import { Losa, Mosaico } from '@/components/mosaico';
import { Tutorial } from '@/components/tutorial';
import { useTema } from '@/components/tema';
import { espacio } from '@/theme';

/**
 * Menú de entrada (app.md, sección 2). Sin ficha lleva a la creación de
 * personaje. Los bloqueos los decide el backend con el motor (normas 11, 15.6).
 */
export default function Menu() {
  const { usuario, salir } = useSesion();
  const { data: estado, isLoading, isError, error, refetch } = useEstadoPartida();
  const { paleta, texto } = useTema();

  if (!usuario) return <Redirect href="/entrar" />;
  if (isLoading) {
    return (
      <View style={styles.centro}>
        <ActivityIndicator color={paleta.acento} />
      </View>
    );
  }
  if (isError || !estado) {
    return (
      <View style={[styles.centro, { padding: espacio.xl, gap: espacio.l }]}>
        <Text style={[texto.cuerpo, { textAlign: 'center' }]}>No se pudo conectar con el servidor.</Text>
        {/* El motivo ayuda a saber si es la sesión, el servidor dormido o la red. */}
        {error?.message ? <Text style={[texto.suave, { textAlign: 'center' }]}>{error.message}</Text> : null}
        <Boton titulo="Reintentar" onPress={() => refetch()} />
        <Boton titulo="Cerrar sesión" variante="secundario" onPress={salir} />
      </View>
    );
  }
  // Sin saldo o en pausa no se puede jugar (todos juegan con la clave del servidor; Ivan,
  // 23-12-2026): se avisa aquí, sin pantalla de clave, y se comprueba de nuevo al pulsar.
  if (!estado.tieneClave) {
    return (
      <View style={[styles.centro, { padding: espacio.xl, gap: espacio.l }]}>
        <Text style={[texto.cuerpo, { textAlign: 'center' }]}>
          Ahora mismo no puedes jugar: no te queda saldo o tu cuenta está en pausa. Pídele a quien lleva el juego que te lo active.
        </Text>
        <Boton titulo="Comprobar de nuevo" onPress={() => refetch()} />
        {/* Desde Ajustes se ve el saldo y, si es administrador, se llega a Administración para recargarse. */}
        <Boton titulo="Ajustes" variante="secundario" onPress={() => router.push('/ajustes')} />
        <Boton titulo="Cerrar sesión" variante="secundario" onPress={salir} />
      </View>
    );
  }
  if (!estado.tieneFicha) return <Redirect href="/creacion" />;

  const faltan = estado.misionesParaAprender;
  const sinRepartir = !!estado.puntosSinRepartir && !estado.misionActiva;
  return (
    <ScrollView contentContainerStyle={styles.contenedor}>
      <EncabezadoPJ nombre={estado.nombrePJ} avatarUrl={estado.avatarUrl} />
      {/* La EXP llega al terminar la misión: se sube de nivel entre sesiones y hay que repartir antes de jugar otra. */}
      {sinRepartir ? (
        <Boton titulo="Reparte tus puntos para seguir" onPress={() => router.push('/ficha')} />
      ) : (
        <Boton
          titulo={estado.aprendizajeEnCurso ? 'Continuar el aprendizaje' : estado.misionActiva ? 'Continuar la sesión' : 'Entrar a la sesión'}
          onPress={() => router.push(estado.aprendizajeEnCurso ? '/aprendizaje' : '/sesion')}
        />
      )}
      <Mosaico>
        <Losa
          titulo="Misión de aprendizaje"
          icono="aprendizaje"
          bloqueado={!estado.aprendizajeEnCurso && (!estado.puedeAprender || sinRepartir)}
          motivoBloqueo={
            sinRepartir
              ? 'Antes reparte tus puntos en la Ficha.'
              : faltan > 0
              ? `Te ${faltan === 1 ? 'falta 1 misión' : `faltan ${faltan} misiones`} normales.`
              : 'Termina antes la misión en curso.'
          }
          onPress={() => router.push('/aprendizaje')}
        />
        <Losa titulo="Ficha de personaje" icono="ficha" onPress={() => router.push('/ficha')} />
        <Losa titulo="Historia" icono="historia" onPress={() => router.push('/historia')} />
        <Losa titulo="Normas del juego" icono="normas" onPress={() => router.push('/normas')} />
        <Losa titulo="Lista de técnicas" icono="tecnicas" onPress={() => router.push('/tecnicas')} />
        <Losa
          titulo="Tienda"
          icono="tienda"
          bloqueado={!estado.tiendaAbierta}
          motivoBloqueo="Cerrada mientras tengas una misión a medias."
          onPress={() => router.push('/tienda')}
        />
        <Losa titulo="Ajustes" icono="ajustes" onPress={() => router.push('/ajustes')} />
      </Mosaico>
      <Text style={[texto.suave, styles.salir]} onPress={salir} accessibilityRole="button">
        Cerrar sesión
      </Text>
      {/* Solo la primera vez que se llega al menú con el personaje creado. */}
      <Tutorial />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenedor: { padding: espacio.l, gap: espacio.l },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  salir: { textAlign: 'center', marginTop: espacio.l, textDecorationLine: 'underline' },
});
