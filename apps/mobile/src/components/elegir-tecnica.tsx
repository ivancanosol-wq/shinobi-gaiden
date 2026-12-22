import { encimaDe, enLinea, lineasDeCono } from '@shinobi/motor';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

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
 * alguien, se apunta a donde está ahora, no a él. Varios proyectiles salen en cono hacia ahí. El motor comprueba que llega.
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
  const [cantidad, setCantidad] = useState(1);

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
  const cuantas = (n: string) => objetos.filter((x) => x === n).length;
  const ponCuantas = (n: string, k: number) => setObjetos([...objetos.filter((x) => x !== n), ...Array<string>(k).fill(n)]);
  const arrojadas = tecnica.maximoArmas ? objetos.filter((n) => opciones.data?.herramientas.find((h) => h.nombre === n)?.arroja).length : 0;
  /** Las que manda: algunas técnicas tienen un mínimo (Sen'Eijashu, 3). */
  const manda = Math.max(cantidad, forma.unidad?.minimo ?? 1);
  /** Cuántos proyectiles salen: los de la técnica, los que eliges o las armas que arrojas. */
  const proyectiles = !forma.recta ? 1 : Math.max(1, forma.proyectiles ?? 1, forma.unidad?.cono ? manda : 1, arrojadas);
  /** Tocando un árbol o una roca, a lo alto. */
  const conAltura = (p: Punto): Punto => encimaDe(mapa?.elementos ?? [], p);
  const conMapa = forma.apunta && !!mapa?.tu;
  const lejos = hacia && mapa?.tu && forma.alcance ? Math.hypot(hacia.x - mapa.tu.x, hacia.y - mapa.tu.y, (conAltura(hacia).z ?? 0) - (mapa.tu.z ?? 0)) > forma.alcance + 0.05 : false;
  const falta = tecnica.variantes && !variante ? 'Elige cómo la usas.' : tecnica.herramientas && opciones.data?.herramientas.length && !objetos.length ? 'Elige con qué.' : conMapa && !hacia ? 'Toca en el mapa hacia dónde la lanzas.' : lejos ? `No llega: su alcance es ${forma.alcance} m.` : null;
  // Siempre un punto, no una persona: aún se puede mover (Ivan, 22-12-2026).
  const apuntar = (p: Punto) => setHacia({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 });
  const lineas = hacia && mapa?.tu && forma.recta ? lineasDeCono(mapa.tu, conAltura(hacia), proyectiles) : [];
  /** Los que pasan por alguien; quién se lleva cada uno lo decide su reacción. */
  const pasan = (q: Punto) => lineas.filter((l) => enLinea(mapa!.tu!, l, q, forma.alcance)).length;
  const pillaA =
    hacia && mapa?.tu && (forma.recta || forma.radio)
      ? mapa.posiciones
          .filter((q) => q.bando !== 'pj' && !q.fuera && (forma.recta ? pasan(q) > 0 : Math.hypot(q.x - hacia.x, q.y - hacia.y) <= forma.radio!))
          .map((q) => (proyectiles > 1 ? `${q.nombre} (${pasan(q)} de ${proyectiles})` : q.nombre))
      : null;

  return (
    <>
      <Text style={[texto.cuerpo, { fontWeight: '700' }]}>
        {tecnica.nombre} · {forma.chakra + (forma.unidad?.chakra ?? 0) * manda} de Chakra
      </Text>
      {tecnica.variantes ? (
        <View style={styles.fila}>
          {tecnica.variantes.map((v) => (
            <Opcion key={v.nombre} titulo={v.nombre} elegida={variante === v.nombre} onPress={() => { setVariante(v.nombre); setHacia(null); setCantidad(1); }} />
          ))}
        </View>
      ) : null}
      {tecnica.herramientas ? (
        opciones.data?.herramientas.length ? (
          <>
            <Text style={texto.cuerpo}>¿Con qué?</Text>
            <View style={styles.fila}>
              {opciones.data.herramientas.map((o) => (
                <Opcion key={o.nombre} titulo={o.nombre} detalle={o.cantidad > 1 ? `Llevas ${o.cantidad}` : undefined} elegida={cuantas(o.nombre) > 0} onPress={() => ponCuantas(o.nombre, cuantas(o.nombre) ? 0 : 1)} />
              ))}
            </View>
            {opciones.data.herramientas
              .filter((o) => tecnica.maximoArmas && o.arroja && o.cantidad > 1 && cuantas(o.nombre))
              .map((o) => (
                <Contador key={o.nombre} titulo={o.nombre} valor={cuantas(o.nombre)} maximo={Math.min(o.cantidad, cuantas(o.nombre) + tecnica.maximoArmas! - arrojadas)} onCambio={(k) => ponCuantas(o.nombre, k)} />
              ))}
          </>
        ) : (
          <Text style={texto.suave}>No llevas armas ni herramientas.</Text>
        )
      ) : null}
      {forma.unidad && forma.unidad.maximo > 1 ? <Contador titulo={forma.unidad.chakra ? `Cuántas (${forma.unidad.nombre}, ${forma.unidad.chakra} de Chakra cada una)` : `Cuántas (${forma.unidad.nombre})`} valor={manda} minimo={forma.unidad.minimo} maximo={forma.unidad.maximo} onCambio={setCantidad} /> : null}
      {conMapa ? (
        <>
          <Text style={texto.cuerpo}>
            Toca hacia dónde la lanzas{forma.alcance ? ` (llega a ${Math.round(forma.alcance * 10) / 10} m)` : ''}. {proyectiles > 1 ? `Los ${proyectiles} salen en cono hacia ahí, repartidos en líneas rectas. Cada uno se queda en el primero que alcance.` : forma.recta ? 'Sigue recto y se queda en el primero que alcance; si lo esquiva, sigue.' : 'Va a ese punto, aunque quien esté ahí se mueva.'}
          </Text>
          <MapaCombate mapa={mapa!} tiro={{ alcance: forma.alcance, radio: forma.radio, recta: forma.recta, proyectiles }} destino={hacia ?? undefined} atacantes={atacante ? [atacante] : undefined} onToque={apuntar} />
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
            ...(forma.unidad && manda > 1 ? { cantidad: manda } : {}),
            ...(conMapa && hacia ? { hacia: conAltura(hacia) } : {}),
          })
        }
      />
      <Boton titulo="Elegir otra" variante="secundario" onPress={() => { setTecnica(null); setVariante(null); setObjetos([]); setHacia(null); setCantidad(1); }} />
    </>
  );
}

/** «Shuriken − 3 +». */
function Contador({ titulo, valor, minimo = 1, maximo, onCambio }: { titulo: string; valor: number; minimo?: number; maximo: number; onCambio: (n: number) => void }) {
  const { paleta, texto } = useTema();
  const boton = (signo: string, n: number, nombre: string) => (
    <Pressable accessibilityRole="button" accessibilityLabel={`${nombre}: ${titulo}`} disabled={n < minimo || n > maximo} onPress={() => onCambio(n)} style={[styles.boton, { borderColor: paleta.borde, backgroundColor: paleta.superficie, opacity: n < minimo || n > maximo ? 0.4 : 1 }]}>
      <Text style={texto.cuerpo}>{signo}</Text>
    </Pressable>
  );
  return (
    <View style={styles.contador}>
      <Text style={[texto.cuerpo, { flex: 1 }]}>{titulo}</Text>
      {boton('−', valor - 1, 'Uno menos')}
      <Text style={[texto.cuerpo, { fontWeight: '700', minWidth: 24, textAlign: 'center' }]}>{valor}</Text>
      {boton('+', valor + 1, 'Uno más')}
    </View>
  );
}

const styles = StyleSheet.create({
  contador: { flexDirection: 'row', alignItems: 'center', gap: espacio.s },
  boton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: radio.s },
  buscar: { borderWidth: 1, borderRadius: radio.s, padding: espacio.m },
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s },
});
