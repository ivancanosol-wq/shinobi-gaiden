import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  useEmpezarAprendizaje,
  useEstadoPartida,
  useIniciarAprendizaje,
  useOpcionesAprendizaje,
  useTirarElemento,
} from '@/api/consultas';
import type { OpcionAprendizaje, OpcionesAprendizaje } from '@/api/tipos';
import { BannerEscena } from '@/components/banner-escena';
import { Boton } from '@/components/boton';
import { Chat } from '@/components/chat';
import { Panel } from '@/components/panel';
import { useGuiaTurno, VentanasTurno } from '@/components/guia-turno';
import { PanelCombate } from '@/components/panel-combate';
import { useTema } from '@/components/tema';
import { espacio, radio } from '@/theme';

/**
 * Misión de aprendizaje (app.md 5; normas 10, 11 y 12). On-rol.
 * Primero un formulario: el jugador elige qué aprender entre lo que el motor
 * permite (con su rango y, si no se puede, el motivo); en un nivel de rama
 * elige también las mejoras y la especialidad. Luego el narrador cuenta la misión en el chat y,
 * al aprobar, el motor lo apunta en la ficha.
 */
export default function Pantalla() {
  const { data: estado } = useEstadoPartida();
  if (estado?.aprendizajeEnCurso) return <MisionEnCurso />;
  return <Formulario />;
}

function MisionEnCurso() {
  const { paleta, texto } = useTema();
  const iniciar = useIniciarAprendizaje();
  const { data: estado } = useEstadoPartida();
  const pedido = useRef(false);
  const guia = useGuiaTurno('APRENDIZAJE', estado?.combate ?? null);
  // El narrador abre la escena él solo, una vez por misión (el backend lo controla).
  useEffect(() => {
    if (pedido.current) return;
    pedido.current = true;
    iniciar.mutate();
  }, [iniciar]);
  return (
    <View style={{ flex: 1 }}>
      <BannerEscena icono="aprendizaje" nota="Entrena y gánate lo que quieres aprender." />
      {estado?.combate ? <PanelCombate combate={estado.combate} /> : null}
      {estado?.combate ? <VentanasTurno combate={estado.combate} guia={guia} /> : null}
      {iniciar.isPending ? (
        <View style={styles.aviso}>
          <ActivityIndicator color={paleta.acento} />
          <Text style={texto.suave}>El narrador prepara el entrenamiento…</Text>
        </View>
      ) : null}
      {iniciar.isError ? <Text style={[texto.cuerpo, styles.aviso, { color: paleta.error }]}>{iniciar.error.message}</Text> : null}
      <Chat modo="APRENDIZAJE" placeholder={estado?.combate ? '¿Qué haces? Cómo te defiendes, qué lanzas, si te mueves…' : '¿Qué hace tu personaje?'} onEnviar={estado?.combate ? guia.empezar : undefined} mensaje={guia.mensaje} onMensaje={guia.recogido} />
    </View>
  );
}

const ORDEN_GRUPOS = ['Nivel de rama', 'Rama nueva', 'Especialidad', 'Árbol nuevo', 'Técnica de aldea', 'Técnica general'];

function Formulario() {
  const { data, isLoading, error } = useOpcionesAprendizaje();
  const { paleta, texto } = useTema();
  if (isLoading) return <ActivityIndicator style={{ marginTop: espacio.xl }} color={paleta.acento} />;
  if (!data) return <Text style={[texto.cuerpo, styles.contenido]}>{error?.message ?? 'No se pudo cargar lo que puedes aprender.'}</Text>;
  return <Elegir op={data} />;
}

function Elegir({ op }: { op: OpcionesAprendizaje }) {
  const { paleta, texto } = useTema();
  const empezar = useEmpezarAprendizaje();
  const tirar = useTirarElemento();
  const [elegida, setElegida] = useState<number | null>(null);
  const [mejoras, setMejoras] = useState<number[]>([]);
  const [especialidad, setEspecialidad] = useState<string | null>(null);
  const [variante, setVariante] = useState<string | null>(null);
  const [verBloqueadas, setVerBloqueadas] = useState(false);

  const grupos = useMemo(() => {
    const conIndice = op.opciones.map((o, i) => ({ o, i })).filter(({ o }) => verBloqueadas || !o.bloqueo);
    return ORDEN_GRUPOS.map((g) => ({ g, items: conIndice.filter(({ o }) => o.grupo === g) })).filter((x) => x.items.length);
  }, [op.opciones, verBloqueadas]);

  const actual = elegida !== null ? op.opciones[elegida] : undefined;
  const libres = actual?.mejorasLibres ?? [];
  const toca = actual?.objetivo.tipo === 'nivel' ? (actual.mejorasQueElige ?? 0) : 0;
  const especialidades = actual?.objetivo.tipo === 'nivel' ? (actual.especialidadesLibres ?? []) : [];
  const faltaEspecialidad = especialidades.length > 0 && !especialidad;
  const listo = !!actual && !actual.bloqueo && mejoras.length === toca && !faltaEspecialidad && op.disponible;

  const elegir = (i: number) => {
    setElegida(elegida === i ? null : i);
    setMejoras([]);
    setEspecialidad(null);
    setVariante(null);
  };
  const tocarMejora = (i: number) =>
    setMejoras(mejoras.includes(i) ? mejoras.filter((x) => x !== i) : mejoras.length < toca ? [...mejoras, i] : mejoras);

  const confirmar = () => {
    if (!actual) return;
    const objetivo =
      actual.objetivo.tipo === 'nivel'
        ? { ...actual.objetivo, mejoras, ...(especialidad ? { especialidad } : {}) }
        : actual.objetivo.tipo === 'tecnica'
          ? { ...actual.objetivo, variante }
          : actual.objetivo;
    empezar.mutate(objetivo);
  };

  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      <BannerEscena icono="aprendizaje" nota="Elige qué aprender y juégalo como una misión." />
      {!op.disponible ? (
        <Text style={[texto.cuerpo, { color: paleta.sello }]}>{op.motivo}</Text>
      ) : (
        <Text style={texto.suave}>
          Solo sale lo que tu ninja puede aprender ahora. El rango de la misión lo pone la tabla de las normas 11. Si la superas, se apunta en tu ficha; si fracasas, no aprendes nada.
        </Text>
      )}

      {op.elementoPendiente ? (
        <Panel titulo="Elemento nuevo">
          <Text style={texto.cuerpo}>La tirada te ha dado {op.elementoPendiente}: lo tienes en «Árbol nuevo».</Text>
        </Panel>
      ) : op.puedeTirarElemento ? (
        <Panel titulo="Elemento nuevo">
          <Text style={texto.suave}>
            Un elemento nuevo sale de una tirada: primero entre los de la afinidad de tu clan (normas 12). Se queda guardado hasta que lo aprendas.
          </Text>
          <Boton titulo="Tirar por un elemento" variante="secundario" onPress={() => tirar.mutate()} cargando={tirar.isPending} bloqueado={!op.disponible} />
          {tirar.error ? <Text style={[texto.cuerpo, { color: paleta.error }]}>{tirar.error.message}</Text> : null}
        </Panel>
      ) : null}

      {grupos.map(({ g, items }) => (
        <Panel key={g} titulo={g}>
          {items.map(({ o, i }) => (
            <OpcionFila key={i} o={o} elegida={elegida === i} onPress={() => elegir(i)}>
              {elegida === i && o.objetivo.tipo === 'nivel' ? (
                <View style={styles.detalle}>
                  <Text style={texto.suave}>
                    {toca ? `Elige ${toca} ${toca === 1 ? 'mejora' : 'mejoras'} (${mejoras.length} de ${toca}):` : 'Ya tiene sus 4 mejoras: sube de nivel sin elegir ninguna.'}
                  </Text>
                  {libres.map((m) => {
                    const marcada = mejoras.includes(m.indice);
                    const off = !marcada && mejoras.length >= toca;
                    return (
                      <Pressable
                        key={m.indice}
                        onPress={() => tocarMejora(m.indice)}
                        disabled={off}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: marcada, disabled: off }}
                        style={[
                          styles.mejora,
                          { borderColor: marcada ? paleta.acento : paleta.borde, backgroundColor: marcada ? paleta.superficieAlta : 'transparent' },
                          off && styles.desactivada,
                        ]}
                      >
                        <Text style={texto.cuerpo}>
                          {marcada ? '☑' : '☐'} {m.nombre}
                        </Text>
                      </Pressable>
                    );
                  })}
                  {especialidades.length ? <Text style={texto.suave}>Elige 1 especialidad:</Text> : null}
                  {especialidades.map((e) => {
                    const marcada = especialidad === e;
                    return (
                      <Pressable
                        key={e}
                        onPress={() => setEspecialidad(marcada ? null : e)}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: marcada }}
                        style={[styles.mejora, { borderColor: marcada ? paleta.acento : paleta.borde, backgroundColor: marcada ? paleta.superficieAlta : 'transparent' }]}
                      >
                        <Text style={texto.cuerpo}>
                          {marcada ? '◉' : '○'} {e}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}
              {elegida === i && o.objetivo.tipo === 'tecnica' && o.variantes?.length ? (
                <View style={styles.detalle}>
                  <Text style={texto.suave}>Puedes aprender también una variante de este nivel (opcional):</Text>
                  {o.variantes.map((v) => {
                    const marcada = variante === v;
                    return (
                      <Pressable
                        key={v}
                        onPress={() => setVariante(marcada ? null : v)}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: marcada }}
                        style={[styles.mejora, { borderColor: marcada ? paleta.acento : paleta.borde, backgroundColor: marcada ? paleta.superficieAlta : 'transparent' }]}
                      >
                        <Text style={texto.cuerpo}>
                          {marcada ? '◉' : '○'} {v}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : null}
            </OpcionFila>
          ))}
        </Panel>
      ))}

      <Pressable onPress={() => setVerBloqueadas(!verBloqueadas)} accessibilityRole="button">
        <Text style={[texto.suave, { textAlign: 'center', textDecorationLine: 'underline' }]}>
          {verBloqueadas ? 'Ocultar lo que aún no puedes aprender' : 'Ver también lo que aún no puedes aprender'}
        </Text>
      </Pressable>

      {empezar.error ? <Text style={[texto.cuerpo, { color: paleta.error }]}>{empezar.error.message}</Text> : null}
      <Boton
        titulo={actual ? `Empezar misión de rango ${actual.rango}` : 'Empezar misión'}
        onPress={confirmar}
        cargando={empezar.isPending}
        bloqueado={!listo}
        motivoBloqueo={
          !op.disponible
            ? op.motivo ?? undefined
            : !actual
              ? 'Elige qué quieres aprender'
              : actual.bloqueo
                ? actual.bloqueo
                : mejoras.length !== toca
                  ? 'Termina de elegir las mejoras'
                  : faltaEspecialidad
                    ? 'Elige la especialidad'
                    : undefined
        }
      />
    </ScrollView>
  );
}

function OpcionFila({ o, elegida, onPress, children }: { o: OpcionAprendizaje; elegida: boolean; onPress: () => void; children?: React.ReactNode }) {
  const { paleta, texto } = useTema();
  const bloqueada = !!o.bloqueo;
  return (
    <View style={styles.grupo}>
      <Pressable
        onPress={onPress}
        disabled={bloqueada}
        accessibilityRole="radio"
        accessibilityState={{ checked: elegida, disabled: bloqueada }}
        style={[
          styles.opcion,
          { borderColor: elegida ? paleta.acento : paleta.borde, backgroundColor: elegida ? paleta.superficieAlta : 'transparent' },
          elegida && styles.elegida,
          bloqueada && styles.desactivada,
        ]}
      >
        <Text style={texto.subtitulo}>{o.titulo}</Text>
        <Text style={texto.suave}>
          {bloqueada
            ? o.bloqueo
            : `Rango ${o.rango}${o.rango === 'E' ? ' (entrenamiento)' : ''}${o.maestro?.nombre ? ` · con ${o.maestro.nombre}` : ''}`}
        </Text>
      </Pressable>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: espacio.m, gap: espacio.m, paddingBottom: espacio.xl },
  aviso: { flexDirection: 'row', gap: espacio.s, alignItems: 'center', justifyContent: 'center', padding: espacio.m },
  desactivada: { opacity: 0.45 },
  grupo: { gap: espacio.s, marginTop: espacio.s },
  opcion: { padding: espacio.m, borderRadius: radio.m, borderWidth: 1, gap: 2 },
  elegida: { borderWidth: 2 },
  detalle: { gap: espacio.s, paddingLeft: espacio.m },
  mejora: { paddingHorizontal: espacio.m, paddingVertical: espacio.s, borderRadius: radio.m, borderWidth: 1 },
});
