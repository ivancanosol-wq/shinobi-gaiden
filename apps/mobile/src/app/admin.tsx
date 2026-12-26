import { useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { useAdmin, useCambioAdmin } from '@/api/consultas';
import type { JugadorAdmin, PanelAdmin } from '@/api/tipos';
import { Boton } from '@/components/boton';
import { Panel } from '@/components/panel';
import { formatoEuros } from '@/components/saldo-jugador';
import { useTema } from '@/components/tema';
import { espacio, radio } from '@/theme';

/** Página de facturación de la consola de Anthropic: enseña el saldo y deja recargar. */
const CONSOLA = 'https://platform.claude.com/spending/billing';

/**
 * Administración (Ivan, 23-12-2026), solo para los ids de ADMINISTRADORES: la clave de
 * Anthropic del servidor, los usuarios (saldo, sin tope, pausa) y los totales. Todos juegan con
 * la clave del servidor: las claves propias ya no se usan (Ivan, 23-12-2026).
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
      <Monedero monedero={panel.monedero} />

      <Panel titulo="Resumen">
        <Text style={texto.cuerpo}>Usuarios: {panel.totales.jugadores}</Text>
        <Text style={texto.cuerpo}>Gastado entre todos: {formatoEuros(panel.totales.gastoEuros)}</Text>
        <Text style={texto.cuerpo}>Saldo repartido sin gastar: {formatoEuros(panel.totales.saldoEuros)}</Text>
        <Text style={texto.suave}>El gasto es una estimación; la cifra exacta está en la consola de Anthropic.</Text>
      </Panel>

      <Cambio actual={panel.eurosPorDolar} />

      <ClaveServidor />

      <Panel titulo="Usuarios">
        <Campo valor={buscar} cambiar={setBuscar} pista="Buscar por correo, nombre o PJ" />
        {jugadores.map((j) => (
          <FilaJugador key={j.codigo} j={j} abierto={abierto === j.codigo} alPulsar={() => setAbierto(abierto === j.codigo ? null : j.codigo)} />
        ))}
        {cambio.isError ? <Text style={{ color: paleta.error }}>{cambio.error.message}</Text> : null}
      </Panel>
    </ScrollView>
  );
}

const formatoDolares = (n: number) => `${n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $`;

/**
 * Lo que queda en la cuenta de la API y el botón de la consola (Ivan, 26-12-2026). Anthropic no
 * da ese saldo por la API: se apunta el de la consola y el servidor le resta lo que gasta el juego.
 */
function Monedero({ monedero }: { monedero: PanelAdmin['monedero'] }) {
  const cambio = useCambioAdmin();
  const { paleta, texto } = useTema();
  const [valor, setValor] = useState('');
  const n = Number(valor.trim().replace(',', '.'));
  return (
    <Panel titulo="Monedero de la API">
      {monedero ? (
        <>
          <Text style={[texto.titulo, monedero.dolares <= 0 ? { color: paleta.error } : null]}>
            {formatoEuros(monedero.euros)} ({formatoDolares(monedero.dolares)})
          </Text>
          <Text style={texto.suave}>
            Aproximado: apuntaste {formatoDolares(monedero.apuntadoDolares)} el {new Date(monedero.fecha).toLocaleDateString('es-ES')} y el juego ha
            gastado {formatoDolares(monedero.gastadoDolares)} desde entonces. Si recargas o no cuadra, apunta el saldo nuevo.
          </Text>
        </>
      ) : (
        <Text style={texto.cuerpo}>Abre la consola, mira el saldo que te queda y apúntalo aquí. A partir de ahí la app le va restando lo que gasta el juego.</Text>
      )}
      <Boton titulo="Abrir la consola de Anthropic" onPress={() => void Linking.openURL(CONSOLA)} />
      <Campo valor={valor} cambiar={setValor} pista="Saldo de la consola en dólares, por ejemplo 25,40" numero />
      {cambio.isError ? <Text style={{ color: paleta.error }}>{cambio.error.message}</Text> : null}
      <Boton
        titulo="Apuntar el saldo"
        variante="secundario"
        bloqueado={!valor.trim() || !Number.isFinite(n) || n < 0}
        cargando={cambio.isPending}
        onPress={() => cambio.mutate({ tipo: 'monedero', dolares: n }, { onSuccess: () => setValor('') })}
      />
    </Panel>
  );
}

/** Euros por dólar con que se pasa a euros lo que cobra Anthropic. */
function Cambio({ actual }: { actual: number }) {
  const cambio = useCambioAdmin();
  const { texto } = useTema();
  const [valor, setValor] = useState('');
  const n = Number(valor.replace(',', '.'));
  return (
    <Panel titulo="Cambio de moneda">
      <Text style={texto.cuerpo}>1 $ = {actual.toLocaleString('es-ES', { maximumFractionDigits: 4 })} €</Text>
      <Text style={texto.suave}>Anthropic cobra en dólares; con este cambio se descuenta en euros del saldo de cada uno. Pon el que te aplique tu banco.</Text>
      <Campo valor={valor} cambiar={setValor} pista="Euros por dólar, por ejemplo 0,86" numero />
      <Boton
        titulo="Cambiar"
        bloqueado={!Number.isFinite(n) || n < 0.5 || n > 1.5}
        cargando={cambio.isPending}
        onPress={() => cambio.mutate({ tipo: 'cambio', eurosPorDolar: n }, { onSuccess: () => setValor('') })}
      />
    </Panel>
  );
}

/** La clave de Anthropic con la que juegan todos. */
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
          ? 'No hay: nadie puede jugar hasta que la pongas.'
          : actual.origen === 'app'
            ? `Puesta desde aquí, termina en …${actual.final}.`
            : `La de Render (ANTHROPIC_API_KEY), termina en …${actual.final}.`}
      </Text>
      <Text style={texto.suave}>
        Con ella juegan todos mientras les quede saldo (o sin tope). Usa una de cuenta de servicio, no la tuya personal.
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
  const [euros, setEuros] = useState('');
  const cantidad = Number(euros.replace(',', '.'));
  const modo = j.sinTope || j.sinTopePorServidor ? 'sin tope' : `saldo ${formatoEuros(j.saldoEuros)}`;
  return (
    <View style={[styles.fila, { borderColor: paleta.borde }]}>
      <Pressable onPress={alPulsar} accessibilityRole="button" style={styles.cabecera}>
        <Text style={texto.cuerpo}>
          {j.correo ?? j.nombre ?? 'sin correo'}
          {j.administrador ? ' · admin' : ''}
          {j.bloqueado ? ' · EN PAUSA' : ''}
        </Text>
        <Text style={texto.suave}>
          {j.nombrePJ ? `${j.nombrePJ}${j.nivelPJ ? `, nivel ${j.nivelPJ}` : ''}` : 'sin personaje'} · {modo} · gastado {formatoEuros(j.gastoEuros)}
        </Text>
      </Pressable>
      {abierto ? (
        <View style={styles.detalle}>
          {j.alta ? <Text style={texto.suave}>Alta {new Date(j.alta).toLocaleDateString('es-ES')}</Text> : null}
          {!j.sinTope && !j.sinTopePorServidor ? (
            <>
              <Campo valor={euros} cambiar={setEuros} pista="Euros a recargar (negativo para quitar)" numero />
              <Boton
                titulo="Recargar saldo"
                bloqueado={!Number.isFinite(cantidad) || cantidad === 0}
                cargando={cambio.isPending}
                onPress={() => cambio.mutate({ tipo: 'saldo', codigo: j.codigo, euros: cantidad }, { onSuccess: () => setEuros('') })}
              />
            </>
          ) : null}
          {!j.sinTopePorServidor ? (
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
