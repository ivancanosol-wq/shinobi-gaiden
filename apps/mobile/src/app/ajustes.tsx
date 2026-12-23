import { router } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useState } from 'react';

import { useBorrarPersonaje, useClave, useEstadoPartida, useGuardarClave } from '@/api/consultas';
import { AjustePantalla } from '@/components/ajuste-pantalla';
import { Boton } from '@/components/boton';
import { FormularioClave } from '@/components/formulario-clave';
import { SaldoJugador, formatoDolares } from '@/components/saldo-jugador';
import { Panel, TituloSeccion } from '@/components/panel';
import { SelectorTema } from '@/components/selector-tema';
import { useTema } from '@/components/tema';
import { espacio } from '@/theme';

/** Ajustes: la clave de Anthropic del jugador y lo que lleva gastado. */
export default function Ajustes() {
  const { data: info, isLoading } = useClave();
  const borrar = useGuardarClave();
  const { paleta, texto } = useTema();
  const { data: estado } = useEstadoPartida();
  const borrarPj = useBorrarPersonaje();
  const [confirmar, setConfirmar] = useState(false);

  if (isLoading || !info) {
    return (
      <View style={styles.centro}>
        <ActivityIndicator color={paleta.acento} />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.contenedor} keyboardShouldPersistTaps="handled">
      {info.saldoDolares !== null ? <SaldoJugador info={info} /> : null}

      {info.administrador ? <Boton titulo="Administración" onPress={() => router.push('/admin')} /> : null}

      <Panel titulo="Gasto">
        <Text style={texto.suave}>Gastado en Claude (aproximado)</Text>
        <Text style={texto.titulo}>{formatoDolares(info.gastoDolares)}</Text>
        <Text style={texto.suave}>{info.claveFinal ? 'La cifra exacta está en la consola de Anthropic.' : 'Lo que llevas jugado desde el principio.'}</Text>
      </Panel>

      <SelectorTema />

      <AjustePantalla />

      {estado?.tieneFicha ? (
        <Panel titulo="Personaje">
          <Text style={texto.cuerpo}>
            Borrar a {estado.nombrePJ ?? 'tu personaje'} termina su partida y te lleva a crear uno nuevo desde cero. No se puede deshacer. Tu clave y tu gasto se quedan.
          </Text>
          {confirmar ? (
            <>
              <Text style={[texto.cuerpo, { color: paleta.error }]}>¿Seguro? Perderás su ficha y su historia.</Text>
              <Boton
                titulo="Sí, borrar el personaje"
                cargando={borrarPj.isPending}
                onPress={() => borrarPj.mutate(undefined, { onSuccess: () => router.replace('/menu') })}
              />
              <Boton titulo="Cancelar" variante="secundario" onPress={() => setConfirmar(false)} />
            </>
          ) : (
            <Boton titulo="Borrar personaje" variante="secundario" onPress={() => setConfirmar(true)} />
          )}
          {borrarPj.isError ? <Text style={{ color: paleta.error }}>{borrarPj.error.message}</Text> : null}
        </Panel>
      ) : null}

      <Panel titulo="Clave de Anthropic">
        <Text style={texto.cuerpo}>
          {info.claveFinal ? `Guardada, termina en …${info.claveFinal}` : info.saldoDolares !== null ? 'No tienes clave propia: juegas con tu saldo.' : info.tieneClave ? 'Usas la clave de pruebas.' : 'No tienes clave.'}
        </Text>
        {info.claveFinal ? (
          <Boton
            titulo="Borrar mi clave"
            variante="secundario"
            cargando={borrar.isPending}
            onPress={() => borrar.mutate(null, { onSuccess: () => router.replace('/menu') })}
          />
        ) : null}
      </Panel>

      <TituloSeccion texto={info.claveFinal ? 'Cambiar la clave' : 'Poner tu clave'} />
      <FormularioClave />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenedor: { padding: espacio.xl, gap: espacio.l },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
