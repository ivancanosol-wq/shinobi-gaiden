import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { useClave, useEstadoPartida } from '@/api/consultas';
import { useSesion } from '@/api/sesion';
import { Boton } from '@/components/boton';
import { FormularioClave } from '@/components/formulario-clave';
import { Pergamino } from '@/components/pergamino';
import { TituloSeccion } from '@/components/panel';
import { SaldoJugador } from '@/components/saldo-jugador';
import { useTema } from '@/components/tema';
import { espacio } from '@/theme';

/**
 * Primera pantalla tras entrar si no se puede jugar: sin saldo (cuando el servidor tiene
 * clave propia; Ivan, 23-12-2026) o sin clave de Anthropic propia.
 */
export default function Clave() {
  const { salir } = useSesion();
  const { texto } = useTema();
  const { data: info, refetch, isFetching } = useClave();
  const { refetch: refetchEstado } = useEstadoPartida();
  const comprobar = async () => {
    const r = await refetch();
    if (r.data?.tieneClave) {
      await refetchEstado();
      router.replace('/menu');
    }
  };
  return (
    <ScrollView contentContainerStyle={styles.contenedor} keyboardShouldPersistTaps="handled">
      {info?.bloqueado ? (
        <Pergamino>
          <TituloSeccion texto="Cuenta en pausa" />
          <Text style={texto.cuerpo}>Ahora mismo no puedes jugar. Habla con quien te invitó; cuando te quite la pausa, pulsa abajo.</Text>
          <Boton titulo="Comprobar de nuevo" cargando={isFetching} onPress={comprobar} />
        </Pergamino>
      ) : info?.hayClaveServidor ? (
        <>
          <SaldoJugador info={info} />
          <Boton titulo="Ya me lo han recargado" cargando={isFetching} onPress={comprobar} />
        </>
      ) : null}
      {!info?.bloqueado ? (
        <Pergamino>
          <TituloSeccion texto={info?.hayClaveServidor ? 'O juega con tu propia clave' : 'Antes de empezar'} />
          <FormularioClave alGuardar={() => router.replace('/menu')} />
        </Pergamino>
      ) : null}
      {/* Para volver si se entró con otra cuenta. */}
      <Boton titulo="Volver (cerrar sesión)" variante="secundario" onPress={() => salir().then(() => router.replace('/entrar'))} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenedor: { padding: espacio.l, gap: espacio.l },
});
