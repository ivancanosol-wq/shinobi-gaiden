import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useOpcionesReparto, useRepartir } from '@/api/consultas';
import type { FichaPJ, OpcionesReparto, RamaReparto } from '@/api/tipos';
import { Boton } from '@/components/boton';
import { Panel } from '@/components/panel';
import { useTema } from '@/components/tema';
import { espacio, radio } from '@/theme';

type Atr = FichaPJ['atributos'];
type Cuerpo = FichaPJ['cuerpo'];

const NOMBRE_ATR: Record<keyof Atr, string> = { FUE: 'Fuerza', DES: 'Destreza', CCK: 'Control de Chakra', INT: 'Inteligencia' };
const NOMBRE_CUERPO: Record<keyof Cuerpo, string> = { salud: 'Salud', velocidad: 'Velocidad', tenketsu: 'Tenketsu', sigilo: 'Sigilo' };
const CERO_ATR: Atr = { FUE: 0, DES: 0, CCK: 0, INT: 0 };
const CERO_CUERPO: Cuerpo = { salud: 0, velocidad: 0, tenketsu: 0, sigilo: 0 };

// Normas 6.3: cuánto suma cada punto a Vida y Chakra.
const VIDA = { FUE: 2, DES: 1, CCK: 1, INT: 2, salud: 10, velocidad: 5, tenketsu: 0, sigilo: 5 };
const CHAKRA = { FUE: 1, DES: 2, CCK: 2, INT: 1, salud: 0, velocidad: 5, tenketsu: 10, sigilo: 5 };

/**
 * Reparto al subir de nivel (app.md 6; normas 6.2, 8.1 y 10), sin IA: puntos
 * de atributo, punto de cuerpo y nivel de rama gratis con sus 2 mejoras. Se
 * puede guardar solo una parte; lo demás queda pendiente. El backend vuelve a
 * comprobarlo todo con las normas.
 */
export function FormularioReparto({ alTerminar }: { alTerminar: () => void }) {
  const { data, isLoading, error } = useOpcionesReparto();
  const { paleta, texto } = useTema();
  if (isLoading) return <ActivityIndicator style={{ marginTop: espacio.xl }} color={paleta.acento} />;
  if (!data) return <Text style={[texto.cuerpo, styles.contenido]}>{error?.message ?? 'No se pudo cargar el reparto.'}</Text>;
  return <Formulario op={data} alTerminar={alTerminar} />;
}

function Formulario({ op, alTerminar }: { op: OpcionesReparto; alTerminar: () => void }) {
  const { paleta, texto } = useTema();
  const repartir = useRepartir();
  const [atr, setAtr] = useState<Atr>(CERO_ATR);
  const [cuerpo, setCuerpo] = useState<Cuerpo>(CERO_CUERPO);
  const [ramaId, setRamaId] = useState<string | null>(null);
  const [mejoras, setMejoras] = useState<number[]>([]);
  const [especialidad, setEspecialidad] = useState<string | null>(null);

  const suma = (o: Record<string, number>) => Object.values(o).reduce((s, v) => s + v, 0);
  const quedanAtr = op.pendientes.atributos - suma(atr);
  const quedanCuerpo = op.pendientes.cuerpo - suma(cuerpo);
  const rama = op.ramas.find((r) => r.id === ramaId);
  const ramaCompleta = !rama || (mejoras.length === 2 && (!rama.pideEspecialidad || !!especialidad));
  const algo = suma(atr) + suma(cuerpo) > 0 || !!rama;
  const todos = { ...atr, ...cuerpo };
  const subeVida = (Object.keys(todos) as (keyof typeof VIDA)[]).reduce((s, k) => s + todos[k] * VIDA[k], 0);
  const subeChakra = (Object.keys(todos) as (keyof typeof CHAKRA)[]).reduce((s, k) => s + todos[k] * CHAKRA[k], 0);

  const elegirRama = (r: RamaReparto) => {
    setRamaId(ramaId === r.id ? null : r.id);
    setMejoras([]);
    setEspecialidad(null);
  };
  const tocarMejora = (i: number) =>
    setMejoras(mejoras.includes(i) ? mejoras.filter((x) => x !== i) : mejoras.length < 2 ? [...mejoras, i] : mejoras);

  const guardar = () =>
    repartir.mutate(
      {
        ...(suma(atr) ? { atributos: atr } : {}),
        ...(suma(cuerpo) ? { cuerpo } : {}),
        ...(rama ? { rama: { id: rama.id, mejoras, ...(especialidad ? { especialidad } : {}) } } : {}),
      },
      { onSuccess: alTerminar },
    );

  const p = op.pendientes;
  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      <Text style={texto.cuerpo}>
        Nivel {op.nivel}.{' '}
        {/* Nivel 1: son los puntos de la creación, que se reparten aquí antes de la primera misión (Ivan, 4-12-2026). */}
        {op.nivel === 1
          ? 'Reparte los puntos con los que empieza tu ninja. Hasta que no los repartas todos no podrás empezar tu primera misión.'
          : 'Reparte lo que has ganado al subir de nivel. Si quieres, deja una parte para más tarde: se queda guardada.'}
      </Text>

      {p.atributos > 0 ? (
        <Panel titulo={`Atributos · te quedan ${quedanAtr}`}>
          {(Object.keys(NOMBRE_ATR) as (keyof Atr)[]).map((k) => (
            <Contador
              key={k}
              etiqueta={NOMBRE_ATR[k]}
              valor={op.atributos[k] + atr[k]}
              extra={atr[k]}
              menos={atr[k] > 0}
              mas={quedanAtr > 0}
              cambiar={(d) => setAtr({ ...atr, [k]: atr[k] + d })}
            />
          ))}
        </Panel>
      ) : null}

      {p.cuerpo > 0 ? (
        <Panel titulo={`Cuerpo · te quedan ${quedanCuerpo}`}>
          <Text style={texto.suave}>Cada estadística llega como mucho a {op.cuerpoMax} (sin contar lo que dan los rangos).</Text>
          {(Object.keys(NOMBRE_CUERPO) as (keyof Cuerpo)[]).map((k) => (
            <Contador
              key={k}
              etiqueta={NOMBRE_CUERPO[k]}
              valor={op.cuerpo[k] + cuerpo[k]}
              extra={cuerpo[k]}
              menos={cuerpo[k] > 0}
              mas={quedanCuerpo > 0 && op.cuerpo[k] + cuerpo[k] < op.cuerpoMax}
              cambiar={(d) => setCuerpo({ ...cuerpo, [k]: cuerpo[k] + d })}
            />
          ))}
        </Panel>
      ) : null}

      {p.nivelesRama > 0 ? (
        <Panel titulo={`Nivel de rama gratis · ${p.nivelesRama === 1 ? 'tienes 1' : `tienes ${p.nivelesRama}`}`}>
          <Text style={texto.suave}>
            Sube un nivel una rama que ya tienes y elige 2 de sus mejoras. Las ramas nuevas se aprenden en las misiones de aprendizaje.
          </Text>
          {op.ramas.map((r) => {
            const elegida = r.id === ramaId;
            const bloqueada = !!r.motivoBloqueo;
            return (
              <View key={r.id} style={styles.grupo}>
                <Pressable
                  onPress={() => elegirRama(r)}
                  disabled={bloqueada}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: elegida, disabled: bloqueada }}
                  style={[
                    styles.rama,
                    { borderColor: elegida ? paleta.acento : paleta.borde, backgroundColor: elegida ? paleta.superficieAlta : 'transparent' },
                    elegida && styles.ramaElegida,
                    bloqueada && styles.desactivada,
                  ]}
                >
                  <Text style={texto.subtitulo}>
                    {r.arbol} · {r.nombre}
                  </Text>
                  <Text style={texto.suave}>
                    {bloqueada ? r.motivoBloqueo : elegida ? `Nivel ${r.nivel} → ${r.nivel + 1}` : `Nivel ${r.nivel} de ${r.nivelMax}`}
                  </Text>
                </Pressable>
                {elegida ? (
                  <View style={styles.detalle}>
                    <Text style={texto.suave}>Elige 2 mejoras ({mejoras.length} de 2):</Text>
                    {r.mejoras.map((m) => {
                      const marcada = mejoras.includes(m.indice);
                      const off = m.tomada || (!marcada && mejoras.length >= 2);
                      return (
                        <Pressable
                          key={m.indice}
                          onPress={() => tocarMejora(m.indice)}
                          disabled={off}
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: marcada || m.tomada, disabled: off }}
                          style={[
                            styles.mejora,
                            { borderColor: marcada ? paleta.acento : paleta.borde, backgroundColor: marcada ? paleta.superficieAlta : 'transparent' },
                            off && styles.desactivada,
                          ]}
                        >
                          <Text style={texto.cuerpo}>
                            {marcada || m.tomada ? '☑' : '☐'} {m.nombre}
                            {m.tomada ? ' (ya la tienes)' : ''}
                          </Text>
                          {m.coste ? <Text style={texto.suave}>{m.coste}</Text> : null}
                        </Pressable>
                      );
                    })}
                    {r.pideEspecialidad ? (
                      <>
                        <Text style={[texto.subtitulo, { marginTop: espacio.s }]}>Desbloqueas una especialidad</Text>
                        <Text style={texto.suave}>Con este nivel llegas a 3 en el árbol. Elige una de sus ramas activas:</Text>
                        {r.especialidades.map((e) => {
                          const marcada = especialidad === e.nombre;
                          return (
                            <Pressable
                              key={e.nombre}
                              onPress={() => setEspecialidad(marcada ? null : e.nombre)}
                              accessibilityRole="radio"
                              accessibilityState={{ checked: marcada }}
                              style={[
                                styles.mejora,
                                { borderColor: marcada ? paleta.acento : paleta.borde, backgroundColor: marcada ? paleta.superficieAlta : 'transparent' },
                              ]}
                            >
                              <Text style={texto.cuerpo}>
                                {marcada ? '◉' : '○'} {e.nombre} <Text style={texto.suave}>· rama {e.rama}</Text>
                              </Text>
                              {e.descripcion ? <Text style={texto.suave}>{e.descripcion}</Text> : null}
                            </Pressable>
                          );
                        })}
                      </>
                    ) : null}
                  </View>
                ) : null}
              </View>
            );
          })}
        </Panel>
      ) : null}

      {subeVida || subeChakra ? (
        <Text style={[texto.cuerpo, { textAlign: 'center' }]}>
          Vida máxima +{subeVida} · Chakra máximo +{subeChakra}
        </Text>
      ) : null}
      {repartir.error ? <Text style={[texto.cuerpo, { color: paleta.error }]}>{repartir.error.message}</Text> : null}
      <Boton
        titulo="Guardar reparto"
        onPress={guardar}
        cargando={repartir.isPending}
        bloqueado={!algo || !ramaCompleta}
        motivoBloqueo={!algo ? 'Reparte algún punto primero' : !ramaCompleta ? 'Termina de elegir las mejoras de la rama' : undefined}
      />
      <Boton titulo="Ahora no" variante="secundario" onPress={alTerminar} />
    </ScrollView>
  );
}

function Contador({
  etiqueta,
  valor,
  extra,
  menos,
  mas,
  cambiar,
}: {
  etiqueta: string;
  valor: number;
  extra: number;
  menos: boolean;
  mas: boolean;
  cambiar: (d: number) => void;
}) {
  const { paleta, texto } = useTema();
  const boton = (signo: string, activo: boolean, d: number) => (
    <Pressable
      onPress={() => cambiar(d)}
      disabled={!activo}
      accessibilityRole="button"
      accessibilityLabel={`${d > 0 ? 'Subir' : 'Bajar'} ${etiqueta}`}
      style={[styles.paso, { backgroundColor: paleta.superficieAlta, borderColor: paleta.borde }, !activo && styles.desactivada]}
    >
      <Text style={texto.subtitulo}>{signo}</Text>
    </Pressable>
  );
  return (
    <View style={[styles.contador, { borderColor: paleta.borde }]}>
      <Text style={[texto.cuerpo, { flex: 1 }]}>
        {etiqueta}
        {extra ? <Text style={{ color: paleta.acento }}> +{extra}</Text> : null}
      </Text>
      {boton('−', menos, -1)}
      <Text style={[texto.subtitulo, styles.valor]}>{valor}</Text>
      {boton('+', mas, 1)}
    </View>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: espacio.m, gap: espacio.m, paddingBottom: espacio.xl },
  desactivada: { opacity: 0.45 },
  contador: { flexDirection: 'row', alignItems: 'center', gap: espacio.m, paddingVertical: espacio.xs, borderBottomWidth: 1 },
  paso: { width: 40, height: 40, borderRadius: radio.m, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  valor: { minWidth: 32, textAlign: 'center' },
  grupo: { gap: espacio.s, marginTop: espacio.s },
  rama: { padding: espacio.m, borderRadius: radio.m, borderWidth: 1, gap: 2 },
  ramaElegida: { borderWidth: 2 },
  detalle: { gap: espacio.s, paddingLeft: espacio.m },
  mejora: { paddingHorizontal: espacio.m, paddingVertical: espacio.s, borderRadius: radio.m, borderWidth: 1 },
});
