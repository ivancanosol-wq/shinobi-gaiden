import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { useJugadoresAdmin, useRecargarSaldo } from '@/api/consultas';
import { Boton } from '@/components/boton';
import { Panel } from '@/components/panel';
import { formatoDolares } from '@/components/saldo-jugador';
import { useTema } from '@/components/tema';
import { espacio, radio } from '@/theme';

/** Recargar el saldo de los jugadores (solo administradores; Ivan, 23-12-2026). */
export function PanelAdmin() {
  const { data: jugadores } = useJugadoresAdmin(true);
  const recargar = useRecargarSaldo();
  const { paleta, texto } = useTema();
  const [codigo, setCodigo] = useState('');
  const [dolares, setDolares] = useState('');
  const cantidad = Number(dolares.replace(',', '.'));
  const vale = codigo.trim().length > 0 && Number.isFinite(cantidad) && cantidad !== 0;
  const campo = [styles.input, { backgroundColor: paleta.fondo, borderColor: paleta.borde, color: paleta.texto }];

  return (
    <Panel titulo="Saldo de los jugadores">
      {(jugadores ?? []).map((j) => (
        <View key={j.codigo} style={styles.fila}>
          <Text style={texto.cuerpo} onPress={() => setCodigo(j.codigo)}>
            {j.codigo} · {j.nombrePJ ?? 'sin personaje'}
          </Text>
          <Text style={texto.suave}>
            {j.clavePropia ? 'clave propia' : j.sinTope ? 'sin tope' : formatoDolares(j.saldoDolares)} · gastado {formatoDolares(j.gastoDolares)}
          </Text>
        </View>
      ))}
      <Text style={texto.suave}>Toca un jugador para poner su código. En negativo, quita saldo.</Text>
      <TextInput style={campo} value={codigo} onChangeText={setCodigo} placeholder="Código" placeholderTextColor={paleta.textoSuave} autoCapitalize="characters" autoCorrect={false} />
      <TextInput style={campo} value={dolares} onChangeText={setDolares} placeholder="Dólares (p. ej. 5)" placeholderTextColor={paleta.textoSuave} keyboardType="numbers-and-punctuation" />
      {recargar.isError ? <Text style={{ color: paleta.error }}>{recargar.error.message}</Text> : null}
      {recargar.isSuccess ? (
        <Text style={texto.cuerpo}>
          {recargar.data.codigo} ({recargar.data.nombrePJ ?? 'sin personaje'}) tiene ahora {formatoDolares(recargar.data.saldoDolares)}.
        </Text>
      ) : null}
      <Boton
        titulo="Recargar"
        bloqueado={!vale}
        cargando={recargar.isPending}
        onPress={() => recargar.mutate({ codigo: codigo.trim(), dolares: cantidad }, { onSuccess: () => setDolares('') })}
      />
    </Panel>
  );
}

const styles = StyleSheet.create({
  fila: { gap: espacio.xs },
  input: { minHeight: 48, paddingHorizontal: espacio.m, borderRadius: radio.s, borderWidth: 1, fontSize: 16 },
});
