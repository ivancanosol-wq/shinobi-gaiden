import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { useAdmin, useCambioAdmin } from '@/api/consultas';
import type { JugadorAdmin } from '@/api/tipos';
import { Boton } from '@/components/boton';
import { Panel } from '@/components/panel';
import { formatoDolares } from '@/components/saldo-jugador';
import { useTema } from '@/components/tema';
import { espacio, radio } from '@/theme';

/**
 * Administración (Ivan, 23-12-2026), solo para los ids de ADMINISTRADORES: la clave de
 * Anthropic del servidor, los usuarios (saldo, sin tope, pausa, quitar su clave) y los totales.
 */
export default function Admin() {
  const { data: panel, isLoading, isError, error } = useAdmin();
  const cambio = useCambioAdmin();
  const { paleta, texto } = useTema();
  const [abierto, setAbierto] = useState<string | null>(null);
  const [buscar, setBuscar] = useState('');

  if (isLoading) {
    return (
      <View style={styles.centro}>
        <ActivityIndicator color={paleta.acento} />
      </View>
    );
  }
  if (isError || !panel) {
    return (
      <View style={styles.centro}>
        <Text style={texto.cuerpo}>{error?.message ?? 'No se pudo cargar.'}</Text>
      </View>
    );
  }

  const filtro = buscar.trim().toLowerCase();
  const jugadores = panel.jugadores.filter(
    (j) => !filtro || [j.codigo, j.correo, j.nombre, j.nombrePJ].some((x) => x?.toLowerCase().includes(filtro)),
  );

  return (
    <ScrollView contentContainerStyle={styles.contenedor} keyboardShouldPersistTaps="handled">
      <Panel titulo="Resumen">
        <Text style={texto.cuerpo}>Usuarios: {panel.totales.jugadores}</Text>
        <Text style={texto.cuerpo}>Gastado entre todos: {formatoDolares(panel.totales.gastoDolares)}</Text>
        <Text style={texto.cuerpo}>Saldo repartido sin gastar: {formatoDolares(panel.totales.saldoDolares)}</Text>
        <Text style={texto.suave}>El gasto es una estimación; la cifra exacta está en la consola de Anthropic.</Text>
      </Panel>

      <ClaveServidor />

      <Panel titulo="Usuarios">
        <Campo valor={buscar} cambiar={setBuscar} pista="Buscar por correo, nombre, PJ o código" />
        {jugadores.map((j) => (
          <FilaJugador key={j.codigo} j={j} abierto={abierto === j.codigo} alPulsar={() => setAbierto(abierto === j.codigo ? null : j.codigo)} />
        ))}
        {cambio.isError ? <Text style={{ color: paleta.error }}>{cambio.error.message}</Text> : null}
      </Panel>
    </ScrollView>
  );
}

/** La clave de Anthropic con la que juegan los que no tienen la suya. */
function ClaveServidor() {
  const { data: panel } = useAdmin();
  const cambio = useCambioAdmin();
  const { paleta, texto } = useTema();
  const [clave, setClave] = useState('');
  const actual = panel?.claveServidor;
  return (
    <Panel titulo="Clave del servidor">
      <Text style={texto.cuerpo}>
        {!actual
          ? 'No hay. Solo puede jugar quien ponga su propia clave.'
          : actual.origen === 'app'
            ? `Puesta desde aquí, termina en …${actual.final}.`
            : `La de Render (ANTHROPIC_API_KEY), termina en …${actual.final}.`}
      </Text>
      <Text style={texto.suave}>
        Con ella juegan los que no tienen clave propia, mientras les quede saldo (o sin tope). Usa una de cuenta de servicio, no la tuya personal.
      </Text>
      <Campo valor={clave} cambiar={setClave} pista="sk-ant-..." secreto />
      {cambio.isError ? <Text style={{ color: paleta.error }}>{cambio.error.message}</Text> : null}
      <Boton
        titulo={actual ? 'Cambiar la clave' : 'Guardar la clave'}
        bloqueado={!clave.trim()}
        cargando={cambio.isPending}
        onPress={() => cambio.mutate({ tipo: 'clave', clave: clave.trim() }, { onSuccess: () => setClave('') })}
      />
      {actual?.origen === 'app' ? (
        <Boton titulo="Quitar la clave de aquí" variante="secundario" onPress={() => cambio.mutate({ tipo: 'clave', clave: null })} />
      ) : null}
    </Panel>
  );
}

function FilaJugador({ j, abierto, alPulsar }: { j: JugadorAdmin; abierto: boolean; alPulsar: () => void }) {
  const cambio = useCambioAdmin();
  const { paleta, texto } = useTema();
  const [dolares, setDolares] = useState('');
  const [quitar, setQuitar] = useState(false);
  const cantidad = Number(dolares.replace(',', '.'));
  const modo = j.clavePropia ? 'clave propia' : j.sinTope ? 'sin tope' : `saldo ${formatoDolares(j.saldoDolares)}`;
  return (
    <View style={[styles.fila, { borderColor: paleta.borde }]}>
      <Pressable onPress={alPulsar} accessibilityRole="button" style={styles.cabecera}>
        <Text style={texto.cuerpo}>
          {j.correo ?? j.nombre ?? j.codigo}
          {j.administrador ? ' · admin' : ''}
          {j.bloqueado ? ' · EN PAUSA' : ''}
        </Text>
        <Text style={texto.suave}>
          {j.nombrePJ ? `${j.nombrePJ}${j.nivelPJ ? `, nivel ${j.nivelPJ}` : ''}` : 'sin personaje'} · {modo} · gastado {formatoDolares(j.gastoDolares)}
        </Text>
      </Pressable>
      {abierto ? (
        <View style={styles.detalle}>
          <Text style={texto.suave}>
            Código {j.codigo}
            {j.alta ? ` · alta ${new Date(j.alta).toLocaleDateString('es-ES')}` : ''}
          </Text>
          {!j.clavePropia && !j.sinTope ? (
            <>
              <Campo valor={dolares} cambiar={setDolares} pista="Dólares a recargar (negativo para quitar)" numero />
              <Boton
                titulo="Recargar saldo"
                bloqueado={!Number.isFinite(cantidad) || cantidad === 0}
                cargando={cambio.isPending}
                onPress={() => cambio.mutate({ tipo: 'saldo', codigo: j.codigo, dolares: cantidad }, { onSuccess: () => setDolares('') })}
              />
            </>
          ) : null}
          {!j.clavePropia && !j.sinTopePorServidor ? (
            <Boton
              titulo={j.sinTope ? 'Quitar «sin tope» (vuelve a gastar saldo)' : 'Sin tope (no gasta saldo)'}
              variante="secundario"
              onPress={() => cambio.mutate({ tipo: 'jugador', codigo: j.codigo, sinTope: !j.sinTope })}
            />
          ) : null}
          {!j.administrador ? (
            <Boton
              titulo={j.bloqueado ? 'Quitar la pausa' : 'Poner en pausa (no puede jugar)'}
              variante="secundario"
              onPress={() => cambio.mutate({ tipo: 'jugador', codigo: j.codigo, bloqueado: !j.bloqueado })}
            />
          ) : null}
          {j.clavePropia ? (
            quitar ? (
              <>
                <Text style={[texto.cuerpo, { color: paleta.error }]}>¿Seguro? Tendrá que volver a ponerla o jugar con saldo.</Text>
                <Boton titulo="Sí, quitar su clave" onPress={() => cambio.mutate({ tipo: 'jugador', codigo: j.codigo, quitarClave: true }, { onSuccess: () => setQuitar(false) })} />
                <Boton titulo="Cancelar" variante="secundario" onPress={() => setQuitar(false)} />
              </>
            ) : (
              <Boton titulo="Quitar su clave de Anthropic" variante="secundario" onPress={() => setQuitar(true)} />
            )
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

function Campo({ valor, cambiar, pista, secreto, numero }: { valor: string; cambiar: (v: string) => void; pista: string; secreto?: boolean; numero?: boolean }) {
  const { paleta } = useTema();
  return (
    <TextInput
      style={[styles.input, { backgroundColor: paleta.fondo, borderColor: paleta.borde, color: paleta.texto }]}
      value={valor}
      onChangeText={cambiar}
      placeholder={pista}
      placeholderTextColor={paleta.textoSuave}
      secureTextEntry={secreto}
      autoCapitalize="none"
      autoCorrect={false}
      keyboardType={numero ? 'numbers-and-punctuation' : 'default'}
    />
  );
}

const styles = StyleSheet.create({
  contenedor: { padding: espacio.xl, gap: espacio.l },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: espacio.xl },
  fila: { borderTopWidth: 1, paddingTop: espacio.m, gap: espacio.s },
  cabecera: { gap: espacio.xs },
  detalle: { gap: espacio.m },
  input: { minHeight: 48, paddingHorizontal: espacio.m, borderRadius: radio.s, borderWidth: 1, fontSize: 16 },
});
