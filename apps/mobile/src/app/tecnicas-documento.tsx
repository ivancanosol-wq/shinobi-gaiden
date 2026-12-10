import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { useDocumentoTecnicas, useFicha } from '@/api/consultas';
import type { DocumentoTecnicas, SeccionDocumento, TecnicaCatalogo } from '@/api/tipos';
import { TituloSeccion } from '@/components/panel';
import { Markdown } from '@/components/markdown';
import { nombresConocidos, normalizar, SeccionPlegable, TarjetaTecnica } from '@/components/tecnicas-partes';
import { useTema } from '@/components/tema';
import { espacio, radio } from '@/theme';

/**
 * Una lista de técnicas (app.md 8) con sus descripciones: un árbol (jutsu base,
 * ramas con especialidades y mejoras), las técnicas de una aldea, las
 * generales o un pacto. Las secciones se pliegan; cada técnica se despliega al
 * tocarla. Lo que el PJ ya tiene sale con el sello «Aprendida».
 */
export default function TecnicasDocumento() {
  const { documento, parte, titulo, tecnica } = useLocalSearchParams<{ documento: string; parte?: string; titulo?: string; tecnica?: string }>();
  const { data, isLoading, error } = useDocumentoTecnicas(documento ?? '', parte || undefined);
  const { paleta, texto } = useTema();
  return (
    <>
      <Stack.Screen options={{ title: titulo || data?.titulo || 'Técnicas' }} />
      {isLoading ? (
        <ActivityIndicator style={{ marginTop: espacio.xl }} color={paleta.acento} />
      ) : error || !data ? (
        <Text style={[texto.suave, styles.nota]}>No se pudo cargar esta lista de técnicas.</Text>
      ) : (
        <Documento doc={data} academia={documento === 'tecnicas-academia'} tecnica={tecnica || undefined} />
      )}
    </>
  );
}

const esTecnica = (b: SeccionDocumento['bloques'][number]): b is TecnicaCatalogo => b.tipo === 'tecnica';

function Documento({ doc, academia, tecnica }: { doc: DocumentoTecnicas; academia: boolean; tecnica?: string }) {
  const { paleta } = useTema();
  const { data: datosFicha } = useFicha();
  // Si se llega desde una técnica de la ficha, sale buscada y desplegada; al borrar la búsqueda se ve el árbol entero.
  const [busqueda, setBusqueda] = useState(tecnica ?? '');
  const [abiertas, setAbiertas] = useState<Set<number>>(() => {
    // Se abre la primera sección de técnicas; las reglas («##») quedan plegadas.
    let primera = doc.secciones.findIndex((s) => s.nivel === 3);
    if (primera < 0) primera = doc.secciones.findIndex((s) => s.bloques.length > 0);
    return new Set(primera >= 0 ? [primera] : []);
  });
  const [verIntro, setVerIntro] = useState(false);

  const conocidas = useMemo(() => {
    const s = nombresConocidos(datosFicha?.ficha);
    // Normas 10: de los árboles de academia se conocen el jutsu base y las técnicas de las tres ramas.
    if (academia && datosFicha?.ficha) {
      for (const sec of doc.secciones) {
        if (/^(jutsu base|rama)/i.test(sec.titulo)) {
          const primera = sec.bloques.find(esTecnica);
          if (primera) s.add(normalizar(primera.nombre));
        }
      }
    }
    return s;
  }, [datosFicha?.ficha, doc, academia]);

  const q = normalizar(busqueda);
  const total = doc.secciones.reduce((n, s) => n + s.bloques.filter(esTecnica).length, 0);
  const secciones = doc.secciones.map((s, i) => ({
    s,
    i,
    bloques: q
      ? s.bloques.filter((b) => esTecnica(b) && (normalizar(b.nombre).includes(q) || (b.id ?? '').toLowerCase().includes(q)))
      : s.bloques,
  }));
  const encontradas = secciones.reduce((n, x) => n + x.bloques.length, 0);

  const cambiar = (i: number) =>
    setAbiertas((prev) => {
      const nuevo = new Set(prev);
      if (nuevo.has(i)) nuevo.delete(i);
      else nuevo.add(i);
      return nuevo;
    });

  return (
    <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
      {total > 6 || tecnica ? (
        <TextInput
          value={busqueda}
          onChangeText={setBusqueda}
          placeholder={`Buscar entre ${total} técnicas…`}
          placeholderTextColor={paleta.textoSuave}
          style={[styles.buscar, { borderColor: paleta.borde, backgroundColor: paleta.superficie, color: paleta.texto }]}
          returnKeyType="search"
          autoCorrect={false}
        />
      ) : null}

      {doc.intro && !q ? (
        <SeccionPlegable titulo="Cómo se lee" abierta={verIntro} onCambiar={() => setVerIntro((v) => !v)}>
          <Markdown texto={doc.intro} />
        </SeccionPlegable>
      ) : null}

      {q && encontradas === 0 ? (
        <Text style={[styles.nota, { color: paleta.textoSuave }]}>Ninguna técnica se llama así.</Text>
      ) : null}

      {secciones.map(({ s, i, bloques }) => {
        if (q && bloques.length === 0) return null;
        const tecnicas = bloques.filter(esTecnica).length;
        // Un «##» sin contenido propio solo agrupa lo que viene detrás.
        if (s.nivel === 2 && s.bloques.length === 0)
          return (
            <View key={i} style={styles.grupo}>
              <TituloSeccion texto={s.titulo} />
            </View>
          );
        return (
          <SeccionPlegable
            key={i}
            titulo={s.titulo}
            subtitulo={/^rama \d+$/i.test(s.titulo) ? s.bloques.find(esTecnica)?.nombre : undefined}
            detalle={tecnicas ? `${tecnicas} ${tecnicas === 1 ? 'técnica' : 'técnicas'}` : undefined}
            abierta={!!q || abiertas.has(i)}
            onCambiar={() => cambiar(i)}
          >
            {bloques.map((b, k) =>
              esTecnica(b) ? (
                <TarjetaTecnica
                  key={`${b.id ?? b.nombre}-${k}`}
                  tecnica={b}
                  conocida={conocidas.has(normalizar(b.nombre))}
                  abiertaAlInicio={tecnicas === 1 || (!!tecnica && normalizar(b.nombre) === normalizar(tecnica))}
                />
              ) : (
                <Markdown key={k} texto={b.texto} tablasEnTarjetas />
              ),
            )}
          </SeccionPlegable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: espacio.l, paddingBottom: espacio.xxl, gap: espacio.m },
  nota: { textAlign: 'center', marginTop: espacio.l },
  buscar: { borderWidth: 1, borderRadius: radio.m, paddingHorizontal: espacio.m, paddingVertical: 10, fontSize: 16 },
  grupo: { marginTop: espacio.s },
});
