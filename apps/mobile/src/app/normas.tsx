import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';

import { useLocalSearchParams } from 'expo-router';

import { useFicha, useNormas } from '@/api/consultas';
import type { FichaPJ } from '@/api/tipos';
import { Chat } from '@/components/chat';
import { ContextoNormas, Markdown, type ExtrasNormas } from '@/components/markdown';
import { useTema } from '@/components/tema';
import { espacio, fuentes, radio } from '@/theme';

/**
 * Normas del juego (app.md 7): normas-jugador.md partido en pestañas («Inicio»
 * y una por parte) y el chat off-rol de consultas. Cada sección sale plegada
 * con su frase de resumen; hay buscador, las referencias «sección 13.6» saltan
 * a su sección y las palabras del glosario se pueden tocar.
 */

interface Seccion {
  titulo: string;
  /** Número de la sección («13»), o '' en «Empieza aquí». */
  numero: string;
  /** Frase de resumen (primera cita sin etiqueta del cuerpo). */
  resumen: string;
  cuerpo: string;
  /** Subapartados («13.6») que contiene. */
  subs: { numero: string; titulo: string; cuerpo: string }[];
}
interface Parte {
  titulo: string;
  corto: string;
  intro: string;
  secciones: Seccion[];
}
interface Doc {
  partes: Parte[];
  /** Número de sección o subapartado → dónde está. */
  indice: Map<string, { parte: number; seccion: number }>;
  /** Alias del glosario → término; término → definición. */
  alias: Map<string, string>;
  definiciones: Map<string, string>;
}

/** Nombre corto de cada parte para la pestaña. */
const CORTOS: Record<string, string> = {
  'Empieza aquí': 'Inicio',
  'Cómo se juega': 'Cómo se juega',
  'Tu personaje': 'Personaje',
  Progresar: 'Progresar',
  'Aprender técnicas': 'Técnicas',
  Combate: 'Combate',
  'Objetos y Tienda': 'Objetos',
  'El mundo': 'El mundo',
};

function seccion(bruto: string): Seccion {
  const [t1, ...c] = bruto.split('\n');
  const titulo = t1.trim();
  let cuerpo = c.join('\n').trim();
  let resumen = '';
  const m = cuerpo.match(/^> (?!\*\*)(.*)\n?/);
  if (m) {
    resumen = m[1].trim();
    cuerpo = cuerpo.slice(m[0].length).trim();
  }
  const subs = [...cuerpo.matchAll(/^### (\d+\.\d+) (.*)$/gm)].map((s) => {
    const desde = s.index! + s[0].length;
    const sig = cuerpo.slice(desde).search(/^### /m);
    return { numero: s[1], titulo: `${s[1]} ${s[2]}`, cuerpo: cuerpo.slice(desde, sig < 0 ? undefined : desde + sig) };
  });
  return { titulo, numero: titulo.match(/^(\d+)\./)?.[1] ?? '', resumen, cuerpo, subs };
}

function partirSecciones(cuerpo: string) {
  const [antes, ...secs] = cuerpo.split(/^## /m);
  return { intro: antes.trim(), secciones: secs.map(seccion) };
}

/** Parte el documento por «# Parte N» y cada parte por «## sección». */
function partir(texto: string): Doc {
  const trozos = texto.split(/^# (?=Parte )/m);
  // Antes de la Parte 1: título, presentación, índice (sobra con pestañas) y «Empieza aquí».
  const cabecera = trozos[0]
    .replace(/^# .*\n/, '')
    .replace(/\*\*Índice\*\*[\s\S]*?(\n\n(?![ -])|$)/, '\n\n')
    .replace(/^---\s*$/gm, '');
  const inicio = partirSecciones(cabecera);
  const partes: Parte[] = [];
  if (inicio.secciones.length)
    partes.push({ titulo: 'Empieza aquí', corto: CORTOS['Empieza aquí'], intro: inicio.intro, secciones: inicio.secciones });
  for (const t of trozos.slice(1)) {
    const [cab, ...resto] = t.split('\n');
    const titulo = cab.replace(/^Parte \d+:\s*/, '').trim();
    const { intro, secciones } = partirSecciones(resto.join('\n').replace(/^---\s*$/gm, ''));
    partes.push({ titulo, corto: CORTOS[titulo] ?? titulo, intro, secciones });
  }

  const indice = new Map<string, { parte: number; seccion: number }>();
  partes.forEach((p, pi) =>
    p.secciones.forEach((s, si) => {
      if (s.numero) indice.set(s.numero, { parte: pi, seccion: si });
      s.subs.forEach((u) => indice.set(u.numero, { parte: pi, seccion: si }));
    }),
  );

  // Glosario: «- **FUE, DES:** definición» → cada alias apunta al término.
  const alias = new Map<string, string>();
  const definiciones = new Map<string, string>();
  const glosario = texto.match(/^### Glosario\n([\s\S]*?)(?=\n#|(?![\s\S]))/m)?.[1] ?? '';
  for (const m of glosario.matchAll(/^- \*\*(.+?):\*\* (.*)$/gm)) {
    definiciones.set(m[1], m[2]);
    for (const a of m[1].split(/,\s*/)) alias.set(a, m[1]);
  }
  return { partes, indice, alias, definiciones };
}

const normalizar = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
const limpiar = (s: string) => s.replace(/<!--[\s\S]*?-->/g, ' ').replace(/\*\*|`|^[>#|\-\s]+|\|/gm, ' ').replace(/\s+/g, ' ');

interface Resultado {
  parte: number;
  seccion: number;
  titulo: string;
  ruta: string;
  fragmento: string;
}

function buscar(doc: Doc, consulta: string): Resultado[] {
  const q = normalizar(consulta.trim());
  if (q.length < 2) return [];
  const out: Resultado[] = [];
  doc.partes.forEach((p, pi) =>
    p.secciones.forEach((s, si) => {
      // Cada subapartado cuenta por separado; lo de antes del primero, con la sección.
      const primero = s.cuerpo.search(/^### /m);
      const trozos = [
        { titulo: s.titulo, cuerpo: `${s.resumen}\n${primero < 0 ? s.cuerpo : s.cuerpo.slice(0, primero)}` },
        ...s.cuerpo
          .split(/^### /m)
          .slice(1)
          .map((b) => {
            const [t, ...c] = b.split('\n');
            return { titulo: t.trim(), cuerpo: c.join('\n') };
          }),
      ];
      for (const t of trozos) {
        const plano = limpiar(t.cuerpo);
        const enTitulo = normalizar(t.titulo).includes(q);
        const pos = normalizar(plano).indexOf(q);
        if (!enTitulo && pos < 0) continue;
        const desde = Math.max(0, pos - 50);
        const fragmento =
          pos < 0
            ? plano.slice(0, 110).trim() + '…'
            : (desde ? '…' : '') + plano.slice(desde, pos + q.length + 70).trim() + '…';
        out.push({ parte: pi, seccion: si, titulo: t.titulo, ruta: `${p.corto} · ${s.titulo}`, fragmento });
      }
    }),
  );
  return out.slice(0, 40);
}

export default function Normas() {
  const { data, isLoading } = useNormas();
  const [vista, setVista] = useState<'normas' | 'chat'>('normas');
  const [parte, setParte] = useState(0);
  const [destino, setDestino] = useState<{ seccion: number; vez: number } | null>(null);
  const [consulta, setConsulta] = useState('');
  const [termino, setTermino] = useState<string | null>(null);
  const [pregunta, setPregunta] = useState<{ texto: string; vez: number } | null>(null);
  const { data: datosFicha } = useFicha();
  const ficha = datosFicha?.ficha ?? null;
  const { paleta } = useTema();
  const doc = useMemo(() => (data ? partir(data) : null), [data]);
  const resultados = useMemo(() => (doc ? buscar(doc, consulta) : []), [doc, consulta]);

  const ir = (p: number, s: number) => {
    setConsulta('');
    setParte(p);
    setDestino({ seccion: s, vez: Date.now() });
  };
  const extras = useMemo<ExtrasNormas | null>(
    () =>
      doc && {
        existe: (n) => doc.indice.has(n),
        irA: (n) => {
          const d = doc.indice.get(n);
          if (d) ir(d.parte, d.seccion);
        },
        terminos: doc.alias,
        verTermino: setTermino,
        resaltar: ficha ? (cabecera, fila) => esTuya(ficha, cabecera, fila) : undefined,
      },
    [doc, ficha],
  );
  const preguntar = (titulo: string) => {
    setPregunta({ texto: `Sobre «${titulo}»: `, vez: Date.now() });
    setVista('chat');
  };

  // Llegada desde un enlace de otra pantalla (Lista de técnicas…): /normas?seccion=13.7
  const { seccion } = useLocalSearchParams<{ seccion?: string }>();
  useEffect(() => {
    if (doc && seccion) extras?.irA(String(seccion));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc, seccion]);

  return (
    <View style={styles.contenedor}>
      <View style={[styles.pestanas, { borderBottomColor: paleta.borde, backgroundColor: paleta.superficieAlta }]}>
        <Pestana activa={vista === 'normas'} titulo="Normas" onPress={() => setVista('normas')} />
        <Pestana activa={vista === 'chat'} titulo="Preguntar" onPress={() => setVista('chat')} />
      </View>
      {vista === 'chat' ? (
        <Chat
          key={pregunta?.vez ?? 0}
          modo="NORMAS"
          placeholder="Pregunta una duda sobre las normas…"
          inicial={pregunta?.texto}
          saludo="¿Alguna duda? Te resumo una norma, te la explico con un ejemplo o te digo dónde está. Pregunta sin miedo."
        />
      ) : isLoading ? (
        <ActivityIndicator style={{ marginTop: espacio.xl }} color={paleta.acento} />
      ) : !doc || !extras || doc.partes.length === 0 ? (
        <Text style={[styles.error, { color: paleta.textoSuave }]}>No se pudieron cargar las normas.</Text>
      ) : (
        <ContextoNormas.Provider value={extras}>
          <View style={[styles.barraBuscar, { borderBottomColor: paleta.borde }]}>
            <View style={[styles.buscador, { borderColor: paleta.borde, backgroundColor: paleta.fondo }]}>
              <Text style={[styles.lupa, { color: paleta.textoSuave }]}>⌕</Text>
              <TextInput
                value={consulta}
                onChangeText={setConsulta}
                placeholder="Buscar en las normas (Hide, renegado…)"
                placeholderTextColor={paleta.textoSuave}
                style={[styles.buscadorTexto, { color: paleta.texto }]}
                autoCorrect={false}
                returnKeyType="search"
              />
              {consulta ? (
                <Pressable onPress={() => setConsulta('')} hitSlop={10} accessibilityLabel="Borrar búsqueda">
                  <Text style={[styles.lupa, { color: paleta.textoSuave }]}>✕</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
          {consulta.trim().length >= 2 ? (
            <Resultados resultados={resultados} consulta={consulta} onElegir={(r) => ir(r.parte, r.seccion)} />
          ) : (
            <>
              <View style={[styles.barraPartes, { borderBottomColor: paleta.borde }]}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.partes}>
                  {doc.partes.map((p, k) => {
                    const activa = k === parte;
                    return (
                      <Pressable
                        key={p.titulo}
                        onPress={() => {
                          setParte(k);
                          setDestino(null);
                        }}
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
                        {p.titulo !== 'Empieza aquí' ? (
                          <Text style={[styles.parteNumero, { color: activa ? paleta.acentoTexto : paleta.textoSuave }]}>
                            {doc.partes[0].titulo === 'Empieza aquí' ? k : k + 1}
                          </Text>
                        ) : null}
                        <Text style={[styles.parteTexto, { color: activa ? paleta.acentoTexto : paleta.texto }]}>
                          {p.corto}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
              <VistaParte
                key={parte}
                parte={doc.partes[parte]}
                numero={doc.partes[0].titulo === 'Empieza aquí' ? parte : parte + 1}
                destino={destino}
                onPreguntar={preguntar}
              />
            </>
          )}
          <Termino termino={termino} definicion={termino ? doc.definiciones.get(termino) : undefined} onCerrar={() => setTermino(null)} />
        </ContextoNormas.Provider>
      )}
    </View>
  );
}

function Resultados({
  resultados,
  consulta,
  onElegir,
}: {
  resultados: Resultado[];
  consulta: string;
  onElegir: (r: Resultado) => void;
}) {
  const { paleta, texto } = useTema();
  return (
    <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
      <Text style={[styles.cuenta, { color: paleta.textoSuave }]}>
        {resultados.length
          ? `${resultados.length === 40 ? 'Más de 40' : resultados.length} resultados para «${consulta.trim()}»`
          : `No hay nada sobre «${consulta.trim()}». Prueba con otra palabra o pregúntalo en «Preguntar».`}
      </Text>
      {resultados.map((r, k) => (
        <Pressable
          key={k}
          onPress={() => onElegir(r)}
          style={({ pressed }) => [
            styles.resultado,
            {
              borderColor: paleta.borde,
              borderLeftColor: paleta.acento,
              backgroundColor: pressed ? paleta.superficieAlta : paleta.superficie,
            },
          ]}
        >
          <Text style={[styles.resultadoRuta, { color: paleta.sello }]}>{r.ruta}</Text>
          <Text style={[styles.resultadoTitulo, { color: paleta.texto }]}>{r.titulo}</Text>
          <Text style={[texto.cuerpo, styles.resultadoFragmento, { color: paleta.textoSuave }]} numberOfLines={3}>
            {r.fragmento}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

/** Una parte: su título, accesos a cada sección y las secciones plegables. */
function VistaParte({
  parte,
  numero,
  destino,
  onPreguntar,
}: {
  parte: Parte;
  numero: number;
  destino: { seccion: number; vez: number } | null;
  onPreguntar: (titulo: string) => void;
}) {
  const { paleta, texto } = useTema();
  const scroll = useRef<ScrollViewInstance>(null);
  const posiciones = useRef<number[]>([]);
  // «Empieza aquí» sale abierta; en el resto, todo plegado.
  const [abiertas, setAbiertas] = useState<Set<number>>(
    () => new Set(parte.titulo === 'Empieza aquí' ? parte.secciones.map((_, k) => k) : []),
  );
  const ir = (k: number) => {
    setAbiertas((a) => new Set(a).add(k));
    // Espera a que se pinte abierta antes de bajar.
    setTimeout(
      () => scroll.current?.scrollTo({ y: Math.max(0, (posiciones.current[k] ?? 0) - 8), animated: true }),
      60,
    );
  };
  useEffect(() => {
    if (destino) ir(destino.seccion);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [destino?.vez]);
  const todasAbiertas = abiertas.size === parte.secciones.length;

  return (
    <ScrollView ref={scroll} contentContainerStyle={styles.contenido}>
      <View style={styles.cabeceraParte}>
        <Text style={[styles.parteEtiqueta, { color: paleta.sello }]}>
          {parte.titulo === 'Empieza aquí' ? 'ANTES DE JUGAR' : `PARTE ${numero}`}
        </Text>
        <Text style={texto.titulo}>{parte.titulo === 'Empieza aquí' ? 'Bienvenida' : parte.titulo}</Text>
      </View>
      {parte.intro ? <Markdown texto={parte.intro} /> : null}

      {parte.secciones.length > 1 ? (
        <View style={styles.filaAcciones}>
          <View style={styles.indice}>
            {parte.secciones.map((s, k) => (
              <Pressable
                key={s.titulo}
                onPress={() => ir(k)}
                style={({ pressed }) => [
                  styles.indiceBoton,
                  { borderColor: paleta.borde, backgroundColor: pressed ? paleta.superficieAlta : paleta.superficie },
                ]}
              >
                <Text style={[styles.indiceTexto, { color: paleta.texto }]} numberOfLines={1}>
                  {s.titulo}
                </Text>
              </Pressable>
            ))}
          </View>
          <Pressable
            onPress={() => setAbiertas(todasAbiertas ? new Set() : new Set(parte.secciones.map((_, k) => k)))}
            hitSlop={8}
          >
            <Text style={[styles.abrirTodo, { color: paleta.acentoTinta }]}>{todasAbiertas ? 'Plegar todo' : 'Abrir todo'}</Text>
          </Pressable>
        </View>
      ) : null}

      {parte.secciones.map((s, k) => (
        <View
          key={s.titulo}
          onLayout={(e) => {
            posiciones.current[k] = e.nativeEvent.layout.y;
          }}
        >
          <SeccionPlegable
            seccion={s}
            abierta={abiertas.has(k)}
            onPreguntar={() => onPreguntar(s.titulo)}
            onAlternar={() =>
              setAbiertas((a) => {
                const b = new Set(a);
                if (b.has(k)) b.delete(k);
                else b.add(k);
                return b;
              })
            }
          />
        </View>
      ))}
    </ScrollView>
  );
}

function SeccionPlegable({
  seccion,
  abierta,
  onAlternar,
  onPreguntar,
}: {
  seccion: Seccion;
  abierta: boolean;
  onAlternar: () => void;
  onPreguntar: () => void;
}) {
  const { paleta, texto } = useTema();
  return (
    <View style={[styles.panel, { backgroundColor: paleta.superficie, borderColor: paleta.borde }]}>
      <Pressable
        onPress={onAlternar}
        accessibilityRole="button"
        accessibilityState={{ expanded: abierta }}
        style={styles.panelCabecera}
      >
        <View style={styles.panelTitulos}>
          <Text style={[styles.panelTitulo, { color: paleta.texto }]}>{seccion.titulo}</Text>
          <View style={[styles.pincelada, { backgroundColor: paleta.acento }]} />
          {seccion.resumen ? <Text style={[texto.cuerpo, { color: paleta.textoSuave }]}>{seccion.resumen}</Text> : null}
          {!abierta && seccion.subs.length ? (
            <Text style={[styles.subsLista, { color: paleta.textoSuave }]} numberOfLines={2}>
              {seccion.subs.map((u) => u.titulo).join(' · ')}
            </Text>
          ) : null}
        </View>
        <Text style={[styles.flecha, { color: paleta.acentoTinta }]}>{abierta ? '−' : '+'}</Text>
      </Pressable>
      {abierta ? <CuerpoSeccion cuerpo={seccion.cuerpo} /> : null}
      {abierta ? (
        <Pressable
          onPress={onPreguntar}
          style={({ pressed }) => [
            styles.preguntar,
            { borderColor: paleta.acento, backgroundColor: pressed ? paleta.superficieAlta : 'transparent' },
          ]}
        >
          <Text style={[styles.preguntarTexto, { color: paleta.acentoTinta }]}>¿Dudas? Preguntar sobre esto</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const limpio = (s: string) => s.replace(/\*\*|⟦|⟧/g, '').trim();

/**
 * ¿Es esta fila «lo tuyo»? Tu nivel en la tabla de EXP, tu tramo en las de
 * topes por nivel, tu rango en las de rangos y tus virtudes y defectos.
 */
function esTuya(ficha: FichaPJ, cabecera: string[], fila: string[]): boolean {
  const c0 = limpio(cabecera[0] ?? '');
  const f0 = limpio(fila[0] ?? '');
  if (c0 === 'Nivel' && limpio(cabecera[1] ?? '').startsWith('EXP')) return f0 === String(ficha.nivel);
  if (c0 === 'Nivel del PJ') {
    const m = f0.match(/^(\d+) a (\d+)$/);
    return !!m && ficha.nivel >= Number(m[1]) && ficha.nivel <= Number(m[2]);
  }
  if (c0 === 'Rango' && cabecera.some((c) => /Requisitos|Objetos/.test(c))) return f0 === ficha.rango;
  if (c0 === 'Rango shinobi') return f0.split(/,\s*|\s+y\s+/).includes(ficha.rango);
  if (c0 === 'Virtud') return ficha.virtudes.some((v) => v.nombre === f0);
  if (c0 === 'Defecto') return ficha.defectos.some((v) => v.nombre === f0);
  return false;
}

const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Marca con ⟦…⟧ la primera aparición de cada término del glosario en el texto
 * (fuera de títulos y de negritas), para que se pueda tocar.
 */
function marcarTerminos(cuerpo: string, alias: string[]): string {
  let out = cuerpo;
  for (const a of [...alias].sort((x, y) => y.length - x.length)) {
    const re = new RegExp(`(?<![\\p{L}\\d⟦])${escapar(a)}(?![\\p{L}\\d⟧])`, 'gu');
    for (const m of out.matchAll(re)) {
      const i = m.index!;
      const linea = out.slice(out.lastIndexOf('\n', i - 1) + 1, i);
      if (linea.startsWith('#')) continue;
      if ((linea.match(/\*\*/g)?.length ?? 0) % 2 === 1) continue;
      if ((linea.match(/⟦/g)?.length ?? 0) > (linea.match(/⟧/g)?.length ?? 0)) continue;
      out = `${out.slice(0, i)}⟦${a}⟧${out.slice(i + a.length)}`;
      break;
    }
  }
  return out;
}

function CuerpoSeccion({ cuerpo }: { cuerpo: string }) {
  const extras = useContext(ContextoNormas);
  const texto = useMemo(() => (extras ? marcarTerminos(cuerpo, [...extras.terminos.keys()]) : cuerpo), [cuerpo, extras]);
  return <Markdown texto={texto} />;
}

function Termino({ termino, definicion, onCerrar }: { termino: string | null; definicion?: string; onCerrar: () => void }) {
  const { paleta, texto } = useTema();
  return (
    <Modal visible={!!termino} transparent animationType="fade" onRequestClose={onCerrar}>
      <Pressable style={styles.velo} onPress={onCerrar}>
        <View style={[styles.cajaTermino, { backgroundColor: paleta.superficie, borderColor: paleta.acento }]}>
          <Text style={[styles.terminoTitulo, { color: paleta.sello }]}>{termino}</Text>
          <Text style={texto.cuerpo}>{definicion}</Text>
          <Text style={[styles.terminoCerrar, { color: paleta.textoSuave }]}>Toca para cerrar</Text>
        </View>
      </Pressable>
    </Modal>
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
  barraBuscar: { paddingHorizontal: espacio.l, paddingTop: espacio.s, paddingBottom: espacio.xs ?? 4 },
  buscador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: radio.redondo,
    paddingHorizontal: 14,
  },
  lupa: { fontSize: 17, fontWeight: '700' },
  buscadorTexto: { flex: 1, paddingVertical: 9, fontSize: 15 },
  barraPartes: { flexShrink: 0, borderBottomWidth: StyleSheet.hairlineWidth },
  partes: { paddingHorizontal: espacio.l, paddingVertical: espacio.s, gap: espacio.s },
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
  filaAcciones: { gap: espacio.s },
  indice: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s },
  indiceBoton: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radio.redondo, borderWidth: 1, maxWidth: '100%' },
  indiceTexto: { fontSize: 14, fontWeight: '600' },
  abrirTodo: { fontSize: 14, fontWeight: '700', alignSelf: 'flex-end' },
  panel: { padding: espacio.l, gap: espacio.m, borderWidth: 1, borderRadius: radio.s },
  panelCabecera: { flexDirection: 'row', gap: espacio.m, alignItems: 'flex-start' },
  panelTitulos: { flex: 1, gap: 6 },
  panelTitulo: { fontFamily: fuentes.titulo, fontSize: 18 },
  pincelada: { height: 3, width: 90, borderRadius: 2, opacity: 0.85 },
  subsLista: { fontSize: 13 },
  flecha: { fontSize: 26, fontWeight: '700', lineHeight: 28, width: 22, textAlign: 'center' },
  preguntar: { alignSelf: 'flex-start', borderWidth: 1.5, borderRadius: radio.redondo, paddingHorizontal: 14, paddingVertical: 7 },
  preguntarTexto: { fontSize: 14, fontWeight: '700' },
  cuenta: { fontSize: 14 },
  resultado: { borderWidth: 1, borderLeftWidth: 3, borderRadius: radio.s, padding: espacio.m, gap: 2 },
  resultadoRuta: { fontSize: 12, fontWeight: '800', letterSpacing: 0.5 },
  resultadoTitulo: { fontSize: 16, fontWeight: '700' },
  resultadoFragmento: { fontSize: 14, lineHeight: 20 },
  velo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: espacio.xl },
  cajaTermino: { borderWidth: 2, borderRadius: radio.m ?? radio.s, padding: espacio.l, gap: espacio.s },
  terminoTitulo: { fontFamily: fuentes.titulo, fontSize: 20 },
  terminoCerrar: { fontSize: 12, textAlign: 'right' },
  error: { margin: espacio.xl, textAlign: 'center' },
});
