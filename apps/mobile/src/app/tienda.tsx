import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { useEstadoPartida, useTienda } from '@/api/consultas';
import { formatoRyos, puntosOcupados } from '@/api/tienda-logica';
import type { CategoriaTienda, EstadoTienda, ObjetoTienda } from '@/api/tipos';
import { SimboloAldea } from '@/aldeas';
import { Chat } from '@/components/chat';
import { DibujoObjeto } from '@/components/dibujos-objetos';
import { Icono } from '@/components/iconos';
import { useTema } from '@/components/tema';
import { espacio, fuentes, radio } from '@/theme';

/**
 * Tienda (app.md 9; normas 15.6): escena on-rol con Claude de vendedor.
 * Arriba el mostrador (lugar, Ryos y espacio libre), en medio las estanterías
 * con todo el catálogo (15.5) y abajo el chat con el vendedor. Tocar un objeto
 * enseña qué hace; «Pedírselo» escribe al vendedor. Quien vende y descuenta
 * los Ryos es el vendedor (Claude), con las reglas de tienda-logica.
 */
const CATEGORIAS: { id: CategoriaTienda; titulo: string }[] = [
  { id: 'arrojadizas', titulo: 'Arrojadizas' },
  { id: 'empunadas', titulo: 'Empuñadas' },
  { id: 'herramientas', titulo: 'Herramientas' },
];

const TAMANO = { 1: 'pequeño', 2: 'mediano', 3: 'grande' } as const;

/** Madera de las estanterías: tonos fijos, oscurecidos por el tema. */
const MADERA = { tabla: '#8A5A33', canto: '#5E3B1F', fondo: '#6B4527' };

export default function Tienda() {
  const { data, isLoading, error } = useTienda();
  const [categoria, setCategoria] = useState<CategoriaTienda>('arrojadizas');
  const [elegido, setElegido] = useState<ObjetoTienda | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [pedido, setPedido] = useState<{ texto: string; n: number } | null>(null);
  const { paleta, texto } = useTema();

  const pedir = (o: ObjetoTienda, cantidad: number) => {
    const texto = cantidad > 1 ? `Quiero comprar ${cantidad} de ${o.nombre}.` : `Quiero comprar ${o.nombre}.`;
    setPedido((p) => ({ texto, n: (p?.n ?? 0) + 1 }));
    setElegido(null);
  };

  return (
    <View style={{ flex: 1 }}>
      {isLoading ? (
        <ActivityIndicator style={{ margin: espacio.l }} color={paleta.acento} />
      ) : error || !data ? (
        <Text style={[texto.suave, { padding: espacio.l, textAlign: 'center' }]}>No se pudieron cargar las estanterías.</Text>
      ) : (
        <>
          <Mostrador tienda={data} />
          <View style={[styles.buscador, { backgroundColor: MADERA.fondo }]}>
            <TextInput
              value={busqueda}
              onChangeText={(t) => {
                setBusqueda(t);
                setElegido(null);
              }}
              placeholder="Buscar en la tienda…"
              placeholderTextColor="#9C8670"
              style={styles.buscadorCampo}
            />
          </View>
          {busqueda.trim() ? null : (
          <View style={[styles.pestanas, { backgroundColor: MADERA.fondo }]}>
            {CATEGORIAS.map((c) => {
              const activa = categoria === c.id;
              return (
                <Pressable
                  key={c.id}
                  onPress={() => {
                    setCategoria(c.id);
                    setElegido(null);
                  }}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: activa }}
                  style={[styles.pestana, activa && { backgroundColor: MADERA.tabla, borderColor: '#C9A27A' }]}
                >
                  <Text style={[styles.pestanaTexto, { color: activa ? '#FFF3DF' : '#E3CBAE' }]}>{c.titulo}</Text>
                </Pressable>
              );
            })}
          </View>
          )}
          <Estanteria
            objetos={
              busqueda.trim()
                ? data.objetos.filter((o) => sinAcentos(o.nombre).includes(sinAcentos(busqueda.trim())))
                : data.objetos.filter((o) => o.categoria === categoria)
            }
            ryos={data.ryos}
            elegido={elegido}
            elegir={(o) => setElegido(elegido?.nombre === o.nombre ? null : o)}
          />
          {elegido ? <Detalle key={elegido.nombre} objeto={elegido} tienda={data} pedir={pedir} cerrar={() => setElegido(null)} /> : null}
        </>
      )}
      <Chat modo="TIENDA" placeholder="Habla con el vendedor…" pedido={pedido} />
    </View>
  );
}

const sinAcentos = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Mostrador: emblema del lugar, Ryos y espacio libre de cada categoría. */
function Mostrador({ tienda }: { tienda: EstadoTienda }) {
  const { paleta } = useTema();
  const { data: estado } = useEstadoPartida();
  const { porcentaje, motivo } = tienda.ajuste;
  return (
    <View style={[styles.mostrador, { backgroundColor: paleta.superficie, borderBottomColor: MADERA.canto }]}>
      <View style={[styles.emblema, { borderColor: paleta.acento, backgroundColor: paleta.fondo }]}>
        {estado?.aldea ? (
          <SimboloAldea aldea={estado.aldea} tamano={30} color={paleta.simbolo} grosor={7} />
        ) : (
          <Icono nombre="tienda" tamano={26} color={paleta.simbolo} />
        )}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.mini, { color: paleta.textoSuave }]}>Tienda de armas</Text>
        <Text style={[styles.lugar, { color: paleta.texto }]} numberOfLines={1}>
          {tienda.lugar}
        </Text>
        {motivo ? (
          <Text style={[styles.mini, { color: porcentaje < 0 ? paleta.vida : paleta.error }]}>
            {motivo}: precios un {Math.abs(porcentaje)} % más {porcentaje < 0 ? 'baratos' : 'caros'}
          </Text>
        ) : null}
      </View>
      <View style={[styles.bolsa, { borderColor: paleta.borde, backgroundColor: paleta.superficieAlta }]}>
        <Text style={[styles.ryos, { color: tienda.ryos < 0 ? paleta.error : paleta.texto }]}>{formatoRyos(tienda.ryos)}</Text>
        <Text style={[styles.mini, { color: paleta.textoSuave }]}>Ryos</Text>
      </View>
    </View>
  );
}

/** Una balda de madera con los objetos y su etiqueta de precio. */
function Estanteria({
  objetos,
  ryos,
  elegido,
  elegir,
}: {
  objetos: ObjetoTienda[];
  ryos: number;
  elegido: ObjetoTienda | null;
  elegir: (o: ObjetoTienda) => void;
}) {
  return (
    <View style={[styles.estanteria, { backgroundColor: MADERA.fondo }]}>
      {objetos.length === 0 ? <Text style={styles.nada}>No hay nada con ese nombre.</Text> : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.fila}>
        {objetos.map((o) => {
          const activo = elegido?.nombre === o.nombre;
          const caro = ryos < o.precio;
          return (
            <Pressable
              key={o.nombre}
              onPress={() => elegir(o)}
              accessibilityRole="button"
              accessibilityLabel={`${o.nombre}, ${o.precio} Ryos`}
              style={[styles.hueco, activo && styles.huecoActivo]}
            >
              <View style={{ opacity: caro ? 0.55 : 1 }}>
                <DibujoObjeto nombre={o.nombre} categoria={o.categoria} tamano={42} color="#2B1A0E" relleno="#D9C2A0" />
              </View>
              <Text style={styles.nombreHueco} numberOfLines={2}>
                {o.nombre}
              </Text>
              <View style={[styles.etiqueta, caro && { backgroundColor: '#CDBBA3' }]}>
                <Text style={[styles.etiquetaTexto, caro && { color: '#7A6650' }]}>{formatoRyos(o.precio)}</Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
      <View style={[styles.tabla, { backgroundColor: MADERA.tabla, borderBottomColor: MADERA.canto }]} />
      {!elegido && objetos.length > 0 ? <Text style={styles.pista}>Toca un objeto para ver qué hace</Text> : null}
    </View>
  );
}

/** Lo que hace el objeto elegido, y «Pedírselo» al vendedor. */
function Detalle({
  objeto,
  tienda,
  pedir,
  cerrar,
}: {
  objeto: ObjetoTienda;
  tienda: EstadoTienda;
  pedir: (o: ObjetoTienda, cantidad: number) => void;
  cerrar: () => void;
}) {
  const { paleta } = useTema();
  const [cantidad, setCantidad] = useState(1);
  const maximo = objeto.acumulable ? objeto.maximo : 1;
  const usado = puntosOcupados(tienda.inventario[objeto.categoria]);
  const noCabe = usado + objeto.tamano > tienda.capacidad && !tienda.bienOrganizado;
  const noLlega = tienda.ryos < objeto.precio;
  const aviso = !tienda.abierta
    ? tienda.motivoCerrada
    : noLlega
      ? `Te faltan ${formatoRyos(objeto.precio - tienda.ryos)} Ryos.`
      : noCabe
        ? `No te cabe: llevas ${usado} de ${tienda.capacidad} puntos y ocupa ${objeto.tamano}.`
        : null;
  return (
    <View style={[styles.detalle, { backgroundColor: paleta.superficieAlta, borderColor: paleta.borde }]}>
      <View style={styles.detalleArriba}>
        <Text style={[styles.detalleNombre, { color: paleta.texto }]}>{objeto.nombre}</Text>
        <Text onPress={cerrar} style={[styles.cerrar, { color: paleta.textoSuave }]} accessibilityRole="button">
          ✕
        </Text>
      </View>
      <Text style={[styles.mini, { color: paleta.textoSuave }]}>
        {formatoRyos(objeto.precio)} Ryos · {TAMANO[objeto.tamano]} ({objeto.tamano} pt) ·{' '}
        {objeto.municion > 1 ? `${objeto.municion} unidades` : '1 unidad'}
      </Text>
      <ScrollView style={{ maxHeight: 92 }}>
        {objeto.efectos.map((e) => (
          <Text key={e} style={[styles.efecto, { color: paleta.texto, borderLeftColor: paleta.acento }]}>
            {e}
          </Text>
        ))}
        <Text style={[styles.descripcion, { color: paleta.textoSuave }]}>{objeto.descripcion}</Text>
      </ScrollView>
      {aviso ? (
        <Text style={[styles.mini, { color: paleta.error }]}>{aviso}</Text>
      ) : (
        <Text style={[styles.mini, { color: paleta.textoSuave }]}>
          Espacio en {CATEGORIAS.find((c) => c.id === objeto.categoria)!.titulo.toLowerCase()}: llevas {usado} de {tienda.capacidad} puntos.
        </Text>
      )}
      <View style={styles.filaPedir}>
        {objeto.acumulable ? (
          <View style={[styles.cantidad, { borderColor: paleta.borde, backgroundColor: paleta.superficie }]}>
            <Pressable
              onPress={() => setCantidad(Math.max(1, cantidad - 1))}
              disabled={cantidad <= 1}
              accessibilityRole="button"
              accessibilityLabel="Uno menos"
              style={styles.botonCantidad}
            >
              <Text style={[styles.signo, { color: cantidad <= 1 ? paleta.bloqueado : paleta.texto }]}>−</Text>
            </Pressable>
            <Text style={[styles.numero, { color: paleta.texto }]}>{cantidad}</Text>
            <Pressable
              onPress={() => setCantidad(Math.min(maximo, cantidad + 1))}
              disabled={cantidad >= maximo}
              accessibilityRole="button"
              accessibilityLabel="Uno más"
              style={styles.botonCantidad}
            >
              <Text style={[styles.signo, { color: cantidad >= maximo ? paleta.bloqueado : paleta.texto }]}>+</Text>
            </Pressable>
          </View>
        ) : null}
        <Pressable
          onPress={() => pedir(objeto, cantidad)}
          disabled={!tienda.abierta}
          accessibilityRole="button"
          style={({ pressed }) => [styles.pedir, { backgroundColor: paleta.acento }, pressed && { opacity: 0.85 }]}
        >
          <Text style={[styles.pedirTexto, { color: paleta.acentoTexto }]}>
            Pedírselo{cantidad > 1 ? ` · ${formatoRyos(objeto.precio * cantidad)}` : ' al vendedor'}
          </Text>
        </Pressable>
      </View>
      {objeto.acumulable && cantidad > 1 ? (
        <Text style={[styles.mini, { color: paleta.textoSuave }]}>
          {cantidad} × {objeto.municion} = {cantidad * objeto.municion} unidades · ocupan {cantidad * objeto.tamano} puntos
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  mostrador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.m,
    paddingHorizontal: espacio.l,
    paddingVertical: espacio.s,
    borderBottomWidth: 4,
  },
  emblema: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  lugar: { fontFamily: fuentes.titulo, fontSize: 15 },
  capacidades: { flexDirection: 'row', gap: espacio.s, flexWrap: 'wrap' },
  mini: { fontSize: 12, lineHeight: 16 },
  bolsa: { alignItems: 'center', borderWidth: 1, borderRadius: radio.s, paddingHorizontal: espacio.m, paddingVertical: 4 },
  ryos: { fontFamily: fuentes.titulo, fontSize: 18 },
  buscador: { paddingHorizontal: espacio.m, paddingTop: espacio.s },
  buscadorCampo: {
    backgroundColor: '#F4E6C8',
    color: '#2B1A0E',
    borderRadius: radio.s,
    paddingHorizontal: espacio.m,
    paddingVertical: 6,
    fontSize: 14,
  },
  pista: { color: '#E3CBAE', fontSize: 12, textAlign: 'center', paddingVertical: 4, backgroundColor: MADERA.canto },
  nada: { color: '#F3DDB8', textAlign: 'center', paddingVertical: espacio.m },
  pestanas: { flexDirection: 'row', gap: 6, paddingHorizontal: espacio.m, paddingTop: espacio.s },
  pestana: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 6,
    borderTopLeftRadius: radio.s,
    borderTopRightRadius: radio.s,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: 'transparent',
  },
  pestanaTexto: { fontFamily: fuentes.titulo, fontSize: 12 },
  estanteria: { paddingTop: espacio.s },
  fila: { paddingHorizontal: espacio.m, gap: espacio.s, alignItems: 'flex-end' },
  hueco: {
    width: 84,
    alignItems: 'center',
    gap: 3,
    paddingTop: 6,
    paddingBottom: 4,
    borderRadius: radio.s,
    backgroundColor: 'rgba(255,240,215,0.12)',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  huecoActivo: { backgroundColor: 'rgba(255,240,215,0.32)', borderColor: '#F3DDB8' },
  nombreHueco: { color: '#FFF3DF', fontSize: 11, textAlign: 'center', minHeight: 28, paddingHorizontal: 2 },
  etiqueta: {
    backgroundColor: '#F4E6C8',
    borderRadius: 3,
    paddingHorizontal: 6,
    paddingVertical: 1,
    transform: [{ rotate: '-3deg' }],
  },
  etiquetaTexto: { fontSize: 12, fontWeight: '700', color: '#3A2412' },
  tabla: { height: 12, marginTop: 4, borderBottomWidth: 5 },
  detalle: { margin: espacio.s, padding: espacio.m, borderWidth: 1, borderRadius: radio.m, gap: 4 },
  detalleArriba: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  detalleNombre: { fontFamily: fuentes.titulo, fontSize: 16 },
  cerrar: { fontSize: 18, paddingHorizontal: 6 },
  efecto: { fontSize: 13, borderLeftWidth: 3, paddingLeft: 6, marginBottom: 2 },
  descripcion: { fontSize: 13, lineHeight: 18, marginTop: 4 },
  filaPedir: { flexDirection: 'row', gap: espacio.s, marginTop: 4, alignItems: 'stretch' },
  cantidad: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radio.s },
  botonCantidad: { paddingHorizontal: 12, paddingVertical: 6 },
  signo: { fontSize: 20, fontWeight: '700' },
  numero: { fontSize: 16, fontWeight: '700', minWidth: 22, textAlign: 'center' },
  pedir: { flex: 1, borderRadius: radio.s, paddingVertical: 10, alignItems: 'center', justifyContent: 'center' },
  pedirTexto: { fontFamily: fuentes.titulo, fontSize: 14 },
});
