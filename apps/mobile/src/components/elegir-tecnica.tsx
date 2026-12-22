import { encimaDe, enLinea } from '@shinobi/motor';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, View } from 'react-native';

import { useOpcionesDeTurno } from '@/api/consultas';
import type { LanzaPlan, MapaPanel, TecnicaCombate } from '@/api/tipos';
import { Boton } from '@/components/boton';
import { MapaCombate, type Punto } from '@/components/mapa-combate';
import { Opcion } from '@/components/opcion';
import { useTema } from '@/components/tema';
import { espacio, radio } from '@/theme';

const sinTildes = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/**
 * Elegir una técnica en las ventanas del turno (Ivan, 22-12-2026), para defenderse o para
 * atacar. Si es de apuntado o usa herramientas, se toca en el mapa hacia dónde va; tocando a
 * alguien, se apunta a donde está ahora, no a él. El motor comprueba que llega.
 */
export function ElegirTecnica({
  clave,
  mapa,
  atacante,
  onElegir,
  onCancelar,
}: {
  clave: string;
  mapa: MapaPanel | null;
  /** Al defenderse, de quién viene el ataque. */
  atacante?: string;
  onElegir: (t: LanzaPlan) => void;
  onCancelar: () => void;
}) {
  const { paleta, texto } = useTema();
  const opciones = useOpcionesDeTurno(clave);
  const [busca, setBusca] = useState('');
  const [tecnica, setTecnica] = useState<TecnicaCombate | null>(null);
  const [variante, setVariante] = useState<string | null>(null);
  const [objetos, setObjetos] = useState<string[]>([]);
  const [hacia, setHacia] = useState<Punto | null>(null);

  if (!tecnica) {
    const lista = (opciones.data?.tecnicas ?? []).filter((t) => sinTildes(`${t.nombre} ${t.arbol}`).includes(sinTildes(busca.trim())));
    return (
      <>
        <TextInput
          value={busca}
          onChangeText={setBusca}
          placeholder="Buscar técnica"
          placeholderTextColor={paleta.textoSuave}
          style={[texto.cuerpo, styles.buscar, { borderColor: paleta.borde, backgroundColor: paleta.superficie }]}
        />
        {opciones.isPending ? <ActivityIndicator color={paleta.acento} /> : null}
        {opciones.error ? <Text style={[texto.cuerpo, { color: paleta.error }]}>{opciones.error.message}</Text> : null}
        {opciones.data && !lista.length ? <Text style={texto.suave}>No tienes ninguna técnica con ese nombre.</Text> : null}
        <View style={styles.fila}>
          {lista.map((t) => (
            <Opcion key={t.id} titulo={t.nombre} detalle={`${t.arbol} · ${t.chakra} de Chakra`} motivo={t.motivo} elegida={false} onPress={() => setTecnica(t)} />
          ))}
        </View>
        <Boton titulo="Volver" variante="secundario" onPress={onCancelar} />
      </>
    );
  }

  const forma = tecnica.variantes?.find((v) => v.nombre === variante) ?? tecnica;
  /** Tocando un árbol o una roca, a lo alto. */
  const conAltura = (p: Punto): Punto => encimaDe(mapa?.elementos ?? [], p);
  const conMapa = forma.apunta && !!mapa?.tu;
  const lejos = hacia && mapa?.tu && forma.alcance ? Math.hypot(hacia.x - mapa.tu.x, hacia.y - mapa.tu.y, (conAltura(hacia).z ?? 0) - (mapa.tu.z ?? 0)) > forma.alcance + 0.05 : false;
  const falta = tecnica.variantes && !variante ? 'Elige cómo la usas.' : tecnica.herramientas && opciones.data?.herramientas.length && !objetos.length ? 'Elige con qué.' : conMapa && !hacia ? 'Toca en el mapa hacia dónde la lanzas.' : lejos ? `No llega: su alcance es ${forma.alcance} m.` : null;
  // Siempre un punto, no una persona: aún se puede mover (Ivan, 22-12-2026).
  const apuntar = (p: Punto) => setHacia({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 });
  const pillaA =
    hacia && mapa?.tu && (forma.recta || forma.radio)
      ? mapa.posiciones.filter((q) => q.bando !== 'pj' && !q.fuera && (forma.recta ? enLinea(mapa.tu!, conAltura(hacia), q, forma.alcance) : Math.hypot(q.x - hacia.x, q.y - hacia.y) <= forma.radio!)).map((q) => q.nombre)
      : null;

  return (
    <>
      <Text style={[texto.cuerpo, { fontWeight: '700' }]}>
        {tecnica.nombre} · {forma.chakra} de Chakra
      </Text>
      {tecnica.variantes ? (
        <View style={styles.fila}>
          {tecnica.variantes.map((v) => (
            <Opcion key={v.nombre} titulo={v.nombre} elegida={variante === v.nombre} onPress={() => { setVariante(v.nombre); setHacia(null); }} />
          ))}
        </View>
      ) : null}
      {tecnica.herramientas ? (
        opciones.data?.herramientas.length ? (
          <>
            <Text style={texto.cuerpo}>¿Con qué?</Text>
            <View style={styles.fila}>
              {opciones.data.herramientas.map((o) => (
                <Opcion key={o} titulo={o} elegida={objetos.includes(o)} onPress={() => setObjetos(objetos.includes(o) ? objetos.filter((x) => x !== o) : [...objetos, o])} />
              ))}
            </View>
          </>
        ) : (
          <Text style={texto.suave}>No llevas armas ni herramientas.</Text>
        )
      ) : null}
      {conMapa ? (
        <>
          <Text style={texto.cuerpo}>
            Toca hacia dónde la lanzas{forma.alcance ? ` (llega a ${Math.round(forma.alcance * 10) / 10} m)` : ''}. {forma.recta ? 'Sigue recto y va contra todo el que esté en su línea.' : 'Va a ese punto, aunque quien esté ahí se mueva.'}
          </Text>
          <MapaCombate mapa={mapa!} tiro={{ alcance: forma.alcance, radio: forma.radio, recta: forma.recta }} destino={hacia ?? undefined} atacantes={atacante ? [atacante] : undefined} onToque={apuntar} />
          {pillaA ? <Text style={[texto.cuerpo, { textAlign: 'center' }]}>{pillaA.length ? `Ahora mismo pilla a ${pillaA.join(' y a ')}.` : 'Ahora mismo no pilla a nadie.'}</Text> : null}
        </>
      ) : null}
      <Boton
        titulo="Usarla"
        bloqueado={!!falta}
        motivoBloqueo={falta ?? undefined}
        onPress={() =>
          onElegir({
            id: tecnica.id,
            nombre: tecnica.nombre,
            ...(variante ? { variante } : {}),
            ...(objetos.length ? { objetos } : {}),
            ...(conMapa && hacia ? { hacia: conAltura(hacia) } : {}),
          })
        }
      />
      <Boton titulo="Elegir otra" variante="secundario" onPress={() => { setTecnica(null); setVariante(null); setObjetos([]); setHacia(null); }} />
    </>
  );
}

const styles = StyleSheet.create({
  buscar: { borderWidth: 1, borderRadius: radio.s, padding: espacio.m },
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s },
});
