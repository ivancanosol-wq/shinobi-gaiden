import { useState } from 'react';
import { Linking, StyleSheet, Text, TextInput, View } from 'react-native';

import { useGuardarClave } from '@/api/consultas';
import { Boton } from '@/components/boton';
import { useTema } from '@/components/tema';
import { espacio, radio } from '@/theme';

const URL_CONSOLA = 'https://console.anthropic.com/';

/**
 * Explicación y casilla para la clave de Anthropic. La usan la primera pantalla
 * (antes de jugar) y Ajustes. La clave viaja al backend, que la comprueba con
 * Anthropic y la guarda cifrada; la app no la guarda.
 */
export function FormularioClave({ alGuardar }: { alGuardar?: () => void }) {
  const guardar = useGuardarClave();
  const [clave, setClave] = useState('');
  const { paleta, texto } = useTema();

  const enviar = () => {
    if (!clave.trim()) return;
    guardar.mutate(clave.trim(), {
      onSuccess: () => {
        setClave('');
        alGuardar?.();
      },
    });
  };

  return (
    <View style={styles.contenedor}>
      <Text style={texto.cuerpo}>
        Shinobi es gratis, pero el narrador es Claude, la inteligencia artificial de Anthropic, y cada jugador paga lo
        que usa con su propia cuenta de Anthropic.
      </Text>
      <View style={styles.pasos}>
        <Text style={texto.cuerpo}>1. Crea una cuenta en la consola de Anthropic.</Text>
        <Text style={texto.cuerpo}>2. Añade saldo en «Billing». Con unos pocos euros juegas muchas sesiones.</Text>
        <Text style={texto.cuerpo}>3. En «API Keys», crea una clave y cópiala.</Text>
        <Text style={texto.cuerpo}>4. Pégala aquí abajo.</Text>
      </View>
      <Boton titulo="Abrir la consola de Anthropic" variante="secundario" onPress={() => Linking.openURL(URL_CONSOLA)} />

      <View style={styles.campo}>
        <Text style={texto.suave}>Tu clave de Anthropic</Text>
        <TextInput
          style={[styles.input, { backgroundColor: paleta.fondo, borderColor: paleta.borde, color: paleta.texto }]}
          value={clave}
          onChangeText={setClave}
          placeholder="sk-ant-..."
          placeholderTextColor={paleta.textoSuave}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          onSubmitEditing={enviar}
        />
      </View>
      {guardar.isError ? <Text style={{ color: paleta.error }}>{guardar.error.message}</Text> : null}
      <Boton titulo="Guardar la clave" onPress={enviar} cargando={guardar.isPending} bloqueado={!clave.trim()} />
      <Text style={texto.suave}>
        Se guarda cifrada en nuestro servidor y solo se usa para tus partidas. Puedes cambiarla o borrarla en Ajustes.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { gap: espacio.l },
  pasos: { gap: espacio.s },
  campo: { gap: espacio.xs },
  input: {
    minHeight: 48,
    paddingHorizontal: espacio.m,
    borderRadius: radio.s,
    borderWidth: 1,
    fontSize: 16,
  },
});
