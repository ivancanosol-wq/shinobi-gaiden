import { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ScrollViewInstance,
} from 'react-native';

import { useNormas } from '@/api/consultas';
import { Chat } from '@/components/chat';
import { Markdown } from '@/components/markdown';
import { Panel } from '@/components/panel';
import { useTema } from '@/components/tema';
import { espacio, fuentes, radio } from '@/theme';

/**
 * Normas del juego (app.md 7): normas-jugador.md partido en pestañas, una por
 * cada parte (Cómo se juega, Tu personaje…), y el chat off-rol de consultas.
 */

interface Seccion {
  titulo: string;
  cuerpo: string;
}
interface Parte {
  titulo: string;
  corto: string;
  intro: string;
  secciones: Seccion[];
}

/** Nombre corto de cada parte para la pestaña. */
const CORTOS: Record<string, string> = {
  'Cómo se juega': 'Cómo se juega',
  'Tu personaje': 'Personaje',
  Progresar: 'Progresar',
  'Aprender técnicas': 'Técnicas',
  Combate: 'Combate',
  'Objetos y Tienda': 'Objetos',
  'El mundo': 'El mundo',
};

/** Parte el documento por «# Parte N» y cada parte por «## sección». */
function partir(texto: string): { intro: string; partes: Parte[] } {
  const trozos = texto.split(/^# (?=Parte )/m);
  // Antes de la Parte 1: título, presentación e índice (el índice sobra con pestañas).
  const intro = trozos[0]
    .replace(/^# .*\n/, '')
    .replace(/\*\*Índice\*\*[\s\S]*?(\n\n(?![ -])|$)/, '\n\n')
    .trim();
  const partes = trozos.slice(1).map((t) => {
    const [cabecera, ...resto] = t.split('\n');
    const titulo = cabecera.replace(/^Parte \d+:\s*/, '').trim();
    const cuerpo = resto.join('\n');
    const [antes, ...secs] = cuerpo.split(/^## /m);
    return {
      titulo,
      corto: CORTOS[titulo] ?? titulo,
      intro: antes.trim(),
      secciones: secs.map((s) => {
        const [t1, ...c] = s.split('\n');
        return { titulo: t1.trim(), cuerpo: c.join('\n').trim() };
      }),
    };
  });
  return { intro, partes };
}

export default function Normas() {
  const { data, isLoading } = useNormas();
  const [vista, setVista] = useState<'normas' | 'chat'>('normas');
  const [parte, setParte] = useState(0);
  const { paleta } = useTema();
  const doc = useMemo(() => (data ? partir(data) : null), [data]);

  return (
    <View style={styles.contenedor}>
      <View
        style={[
          styles.pestanas,
          {
            borderBottomColor: paleta.borde,
            backgroundColor: paleta.superficieAlta,
          },
        ]}
      >
        <Pestana activa={vista === 'normas'} titulo="Normas" onPress={() => setVista('normas')} />
        <Pestana activa={vista === 'chat'} titulo="Preguntar" onPress={() => setVista('chat')} />
      </View>
      {vista === 'chat' ? (
        <Chat modo="NORMAS" placeholder="Pregunta una duda sobre las normas…" />
      ) : isLoading ? (
        <ActivityIndicator style={{ marginTop: espacio.xl }} color={paleta.acento} />
      ) : !doc || doc.partes.length === 0 ? (
        <Text style={[styles.error, { color: paleta.textoSuave }]}>No se pudieron cargar las normas.</Text>
      ) : (
        <>
          <View style={[styles.barraPartes, { borderBottomColor: paleta.borde }]}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.partes}>
              {doc.partes.map((p, k) => {
                const activa = k === parte;
                return (
                  <Pressable
                    key={p.titulo}
                    onPress={() => setParte(k)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: activa }}
                    style={[
                      styles.parte,
                      {
                        borderColor: activa ? paleta.acento : paleta.borde,
                        backgroundColor: activa ? paleta.acento : paleta.superficie,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.parteNumero,
                        {
                          color: activa ? paleta.acentoTexto : paleta.textoSuave,
                        },
                      ]}
                    >
                      {k + 1}
                    </Text>
                    <Text style={[styles.parteTexto, { color: activa ? paleta.acentoTexto : paleta.texto }]}>
                      {p.corto}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
          <VistaParte key={parte} parte={doc.partes[parte]} numero={parte + 1} intro={parte === 0 ? doc.intro : ''} />
        </>
      )}
    </View>
  );
}

/** Una parte: su título, accesos a cada sección y las secciones en paneles. */
function VistaParte({ parte, numero, intro }: { parte: Parte; numero: number; intro: string }) {
  const { paleta, texto } = useTema();
  const scroll = useRef<ScrollViewInstance>(null);
  const posiciones = useRef<number[]>([]);
  const ir = (k: number) =>
    scroll.current?.scrollTo({
      y: Math.max(0, (posiciones.current[k] ?? 0) - 8),
      animated: true,
    });

  return (
    <ScrollView ref={scroll} contentContainerStyle={styles.contenido}>
      <View style={styles.cabeceraParte}>
        <Text style={[styles.parteEtiqueta, { color: paleta.sello }]}>PARTE {numero}</Text>
        <Text style={texto.titulo}>{parte.titulo}</Text>
      </View>
      {intro ? <Markdown texto={intro} /> : null}
      {parte.intro ? <Markdown texto={parte.intro} /> : null}

      {parte.secciones.length > 1 ? (
        <View style={styles.indice}>
          {parte.secciones.map((s, k) => (
            <Pressable
              key={s.titulo}
              onPress={() => ir(k)}
              style={({ pressed }) => [
                styles.indiceBoton,
                {
                  borderColor: paleta.borde,
                  backgroundColor: pressed ? paleta.superficieAlta : paleta.superficie,
                },
              ]}
            >
              <Text style={[styles.indiceTexto, { color: paleta.texto }]} numberOfLines={1}>
                {s.titulo}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {parte.secciones.map((s, k) => (
        <View
          key={s.titulo}
          onLayout={(e) => {
            posiciones.current[k] = e.nativeEvent.layout.y;
          }}
        >
          <Panel titulo={s.titulo}>
            <Markdown texto={s.cuerpo} />
          </Panel>
        </View>
      ))}
    </ScrollView>
  );
}

function Pestana({ activa, titulo, onPress }: { activa: boolean; titulo: string; onPress: () => void }) {
  const { paleta } = useTema();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: activa }}
      style={[styles.pestana, activa && { borderBottomWidth: 3, borderBottomColor: paleta.acento }]}
    >
      <Text style={[styles.pestanaTexto, { color: activa ? paleta.texto : paleta.textoSuave }]}>{titulo}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1 },
  pestanas: { flexDirection: 'row', borderBottomWidth: 1 },
  pestana: { flex: 1, paddingVertical: espacio.m, alignItems: 'center' },
  pestanaTexto: { fontFamily: fuentes.titulo, fontSize: 15 },
  barraPartes: { flexShrink: 0, borderBottomWidth: StyleSheet.hairlineWidth },
  partes: {
    paddingHorizontal: espacio.l,
    paddingVertical: espacio.s,
    gap: espacio.s,
  },
  parte: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radio.redondo,
    borderWidth: 1,
  },
  parteNumero: { fontSize: 13, fontWeight: '800' },
  parteTexto: { fontSize: 14, fontWeight: '600' },
  contenido: { padding: espacio.l, paddingBottom: espacio.xxl, gap: espacio.l },
  cabeceraParte: { gap: 2 },
  parteEtiqueta: { fontSize: 12, fontWeight: '800', letterSpacing: 1.5 },
  indice: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s },
  indiceBoton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radio.redondo,
    borderWidth: 1,
    maxWidth: '100%',
  },
  indiceTexto: { fontSize: 14, fontWeight: '600' },
  error: { margin: espacio.xl, textAlign: 'center' },
});
