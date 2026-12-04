import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { WEB_REAL } from '@/api/modo';
import { useSesion } from '@/api/sesion';
import { Boton } from '@/components/boton';
import { Pergamino } from '@/components/pergamino';
import { useTema } from '@/components/tema';
import { espacio, fuentes, radio } from '@/theme';

/** Inicio de sesión y registro con correo o con Google (Neon Auth). */
export default function Entrar() {
  const { entrar, registrarse, entrarConGoogle } = useSesion();
  const [modo, setModo] = useState<'entrar' | 'registro'>('entrar');
  const [email, setEmail] = useState('');
  const [clave, setClave] = useState('');
  const [nombre, setNombre] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  const { paleta, texto } = useTema();

  const enviar = async () => {
    setError(null);
    if (!email.trim() || !clave) {
      setError('Escribe tu correo y tu contraseña.');
      return;
    }
    setCargando(true);
    const fallo =
      modo === 'entrar'
        ? await entrar(email.trim(), clave)
        : await registrarse(email.trim(), clave, nombre.trim() || email.split('@')[0] || 'Jugador');
    setCargando(false);
    if (fallo) setError(fallo);
    else router.replace('/menu');
  };

  const google = async () => {
    setError(null);
    setCargando(true);
    const fallo = await entrarConGoogle();
    setCargando(false);
    if (fallo) setError(fallo);
    else router.replace('/menu');
  };

  return (
    <ScrollView contentContainerStyle={styles.contenedor} keyboardShouldPersistTaps="handled">
      <Pergamino>
        <Text style={[styles.titulo, { color: paleta.texto }]}>
          {modo === 'entrar' ? 'Entra en tu cuenta' : 'Crea tu cuenta'}
        </Text>
        {modo === 'registro' ? (
          <Campo etiqueta="Nombre" valor={nombre} onChange={setNombre} />
        ) : null}
        <Campo etiqueta="Correo" valor={email} onChange={setEmail} teclado="email-address" />
        <Campo etiqueta="Contraseña" valor={clave} onChange={setClave} secreto />
        {error ? <Text style={{ color: paleta.error }}>{error}</Text> : null}
        <Boton titulo={modo === 'entrar' ? 'Entrar' : 'Crear cuenta'} onPress={enviar} cargando={cargando} />
        {/* En el PC (app de escritorio) Google no puede volver a la app: solo correo. */}
        {Platform.OS === 'web' && WEB_REAL ? null : (
          <Boton titulo="Continuar con Google" variante="secundario" onPress={google} />
        )}
        <Text
          style={[texto.suave, styles.cambiar]}
          onPress={() => setModo(modo === 'entrar' ? 'registro' : 'entrar')}
          accessibilityRole="link"
        >
          {modo === 'entrar' ? '¿No tienes cuenta? Crea una' : '¿Ya tienes cuenta? Entra'}
        </Text>
      </Pergamino>
    </ScrollView>
  );
}

function Campo({
  etiqueta,
  valor,
  onChange,
  secreto,
  teclado,
}: {
  etiqueta: string;
  valor: string;
  onChange: (v: string) => void;
  secreto?: boolean;
  teclado?: 'email-address';
}) {
  const { paleta, texto } = useTema();
  return (
    <View style={styles.campo}>
      <Text style={texto.suave}>{etiqueta}</Text>
      <TextInput
        style={[
          styles.input,
          { backgroundColor: paleta.fondo, borderColor: paleta.borde, color: paleta.texto },
        ]}
        value={valor}
        onChangeText={onChange}
        secureTextEntry={secreto}
        keyboardType={teclado}
        autoCapitalize="none"
        autoCorrect={false}
        placeholderTextColor={paleta.textoSuave}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flexGrow: 1, justifyContent: 'center', padding: espacio.l },
  titulo: { fontFamily: fuentes.titulo, fontSize: 22, textAlign: 'center' },
  campo: { gap: espacio.xs },
  input: {
    minHeight: 48,
    paddingHorizontal: espacio.m,
    borderRadius: radio.s,
    borderWidth: 1,
    fontSize: 16,
  },
  cambiar: { textAlign: 'center', textDecorationLine: 'underline' },
});
