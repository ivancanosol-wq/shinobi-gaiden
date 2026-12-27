import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ColorValue, ScrollViewInstance } from 'react-native';

import { router, useNavigation } from 'expo-router';
import { ATRIBUTO_BASE } from '@shinobi/motor';

import { useComprobarBorrador, useOpcionesCreacion, useTerminarCreacion } from '@/api/consultas';
import { useSesion } from '@/api/sesion';
import type {
  BloqueOrigen,
  Borrador,
  ComprobacionBorrador,
  DatosFormulario,
  OpcionClan,
  OpcionesCreacion,
  OpcionRama,
  OpcionRasgo,
} from '@/api/tipos';
import { Boton } from '@/components/boton';
import { BotonAtras } from '@/components/boton-atras';
import { DATOS_VACIOS, faltaEnDatos, FormularioDatos } from '@/components/formulario-datos';
import { useTema } from '@/components/tema';
import { espacio, radio } from '@/theme';

/**
 * Parte mecánica de la creación (app.md 3; normas 5 a 10) en formularios, sin
 * IA: aldea, clan, orígenes, virtudes y defectos y ramas iniciales. El backend
 * lo comprueba con el motor. Los puntos del nivel 1 (normas 8.1) no se reparten
 * aquí: el personaje se crea con ellos pendientes y el jugador los reparte en la
 * Ficha antes de su primera sesión (decisión de Ivan, 4-12-2026).
 */

const PASOS = ['Aldea', 'Clan', 'Orígenes', 'Virtudes y defectos', 'Elemento', 'Ramas', 'Tu ninja', 'Resumen'] as const;
type Ramas = Borrador['ramasIniciales'];

/** Sin acentos ni mayúsculas, para comparar nombres de clan. */
function normalizar(t: string): string {
  return t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

export function AsistenteCreacion() {
  const { paleta, texto } = useTema();
  const { data: op, isLoading, isError, refetch } = useOpcionesCreacion();
  const comprobar = useComprobarBorrador();
  const guardar = useTerminarCreacion();

  const [paso, setPaso] = useState(0);
  const { salir } = useSesion();
  const [aldea, setAldea] = useState<string | null>(null);
  const [clan, setClan] = useState<string | null>(null);
  const [rasgos, setRasgos] = useState<OpcionRasgo[]>([]);
  const [origenes, setOrigenes] = useState<Partial<Record<BloqueOrigen, string>>>({});
  const [ramas, setRamas] = useState<Partial<Ramas>>({});
  const [elementos, setElementos] = useState<string[]>([]);
  const [mejoras, setMejoras] = useState<NonNullable<Borrador['mejorasIniciales']>>({});
  const [especialidades, setEspecialidades] = useState<NonNullable<Borrador['especialidadesIniciales']>>({});
  const [datos, setDatos] = useState<DatosFormulario>(DATOS_VACIOS);
  const [comprobacion, setComprobacion] = useState<ComprobacionBorrador | null>(null);
  const navegacion = useNavigation();
  const scroll = useRef<ScrollViewInstance>(null);

  // La flecha de la cabecera (y el botón atrás de Android) lleva al paso
  // anterior; en el primero, cierra la sesión como el botón de abajo.
  useLayoutEffect(() => {
    const atras = () => (paso > 0 ? setPaso(paso - 1) : salir().then(() => router.replace('/entrar')));
    navegacion.setOptions({ headerLeft: ({ tintColor }: { tintColor?: ColorValue }) => <BotonAtras color={tintColor} onPress={atras} /> });
    if (paso === 0) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      // Con Ajustes abierto encima, el botón atrás es de esa pantalla.
      if (!navegacion.isFocused()) return false;
      setPaso(paso - 1);
      return true;
    });
    return () => sub.remove();
  }, [navegacion, paso, salir]);

  // Cada paso empieza arriba, aunque se viniera del final de una lista larga.
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [paso]);

  const aldeaElegida = op?.aldeas.find((a) => a.id === aldea);
  const clanElegido = aldeaElegida?.clanes.find((c) => c.nombre === clan);
  // Normas 12 (Ivan, 22-12-2026): el PJ empieza con el elemento que elige al crear, salvo con Incompatibilidad Elemental.
  const sinElementos = rasgos.some((r) => normalizar(r.nombre) === 'incompatibilidad elemental');
  const eleccion = clanElegido?.eleccionAfinidad;
  // Con una sola opción (Jinsoku, Yotsuki…) ya está elegida.
  const elegidos = eleccion && eleccion.opciones.length <= eleccion.cuantos ? eleccion.opciones : elementos;
  // Normas 10: su árbol empieza con una rama, como el del clan.
  const arbolElemental = sinElementos ? undefined : op?.arbolesElementales.find((a) => a.elemento === elegidos[0]);
  // Sin afinidad de clan, todos sus elementos son secundarios (normas 12).
  const sinAfinidad = !!eleccion && /^ninguno/i.test(eleccion.texto);
  const suma = rasgos.reduce((s, r) => s + r.valor, 0);

  const borrador = (): Borrador => ({
    aldea: aldeaElegida?.nombre ?? '',
    clan: clan ?? '',
    virtudesDefectos: rasgos.map((r) => ({ nombre: r.nombre, valor: r.valor })),
    // Normas 6.1 y 8.1: cada atributo empieza en 1; los puntos del nivel 1 quedan pendientes para la Ficha.
    atributos: { FUE: ATRIBUTO_BASE, DES: ATRIBUTO_BASE, CCK: ATRIBUTO_BASE, INT: ATRIBUTO_BASE },
    cuerpo: { salud: op?.puntos.cuerpoBase ?? 9, velocidad: op?.puntos.cuerpoBase ?? 9, tenketsu: op?.puntos.cuerpoBase ?? 9, sigilo: op?.puntos.cuerpoBase ?? 9 },
    ramasIniciales: { ...(ramas as Ramas), Elemento: arbolElemental ? ramas.Elemento : undefined },
    origenes,
    mejorasIniciales: mejoras,
    especialidadesIniciales: especialidades,
    ...(sinElementos ? {} : { eleccionElemental: elegidos }),
  });

  if (isLoading) return <ActivityIndicator style={{ marginTop: espacio.xl }} color={paleta.acento} />;
  if (isError || !op) {
    return (
      <View style={styles.contenedor}>
        <Text style={texto.cuerpo}>No se pudieron cargar las opciones.</Text>
        <Boton titulo="Reintentar" onPress={() => refetch()} />
      </View>
    );
  }

  // Normas 10 y 7 (Ivan, 8-12-2026): 1 especialidad de academia gratis; 2 con Ninja Prodigio.
  const cuantasEspecialidades = rasgos.some((r) => normalizar(r.nombre) === 'ninja prodigio') ? 2 : 1;
  const ramasCompletas =
    ['Taijutsu', 'Defensivo', 'Bukijutsu', 'Resistencia', 'Clan'].every((a) => ramas[a as keyof Ramas]) &&
    (!arbolElemental || Boolean(ramas.Elemento)) &&
    op.arbolesAcademia.every((a) => (mejoras[a.arbol]?.length ?? 0) === 2) &&
    Object.keys(especialidades).length === cuantasEspecialidades;

  /** Puede pasar al siguiente paso. */
  const eleccionHecha = sinElementos || elegidos.length === eleccion?.cuantos;
  const tipos = new Set(rasgos.map((r) => r.tipo));
  const rasgosOk = suma === 0 && tipos.has('virtud') && tipos.has('defecto');
  const faltaDatos = faltaEnDatos(datos, clanElegido?.nombre);
  const origenesOk = op.origenes.every((b) => origenes[b.bloque]);
  const listo = [aldea !== null, clan !== null, origenesOk, rasgosOk, eleccionHecha, ramasCompletas, !faltaDatos, true][paso];
  const motivo = [
    'Elige una aldea.',
    'Elige un clan.',
    'Elige un origen de cada bloque.',
    suma !== 0
      ? `Las virtudes y defectos deben sumar 0 (ahora suman ${suma > 0 ? '+' : ''}${suma}).`
      : 'Elige al menos una virtud y un defecto.',
    eleccion?.cuantos === 2 ? 'Elige 2 elementos.' : 'Elige un elemento.',
    `En cada árbol de academia elige una rama y 2 mejoras; ${cuantasEspecialidades === 2 ? '2 especialidades de academia en árboles distintos' : '1 especialidad de academia'}; en el clan${arbolElemental ? ` y en ${arbolElemental.elemento}` : ''}, una rama.`,
    faltaDatos ?? '',
    '',
  ][paso];

  const siguiente = () => {
    const nuevo = paso + 1;
    setPaso(nuevo);
    if (PASOS[nuevo] === 'Resumen') {
      setComprobacion(null);
      comprobar.mutate(borrador(), { onSuccess: setComprobacion });
    }
  };

  return (
    <ScrollView ref={scroll} contentContainerStyle={styles.contenedor}>
      <Text style={texto.suave}>
        Paso {paso + 1} de {PASOS.length}: {PASOS[paso]}
      </Text>

      {paso === 0 && (
        <>
          <Text style={texto.cuerpo}>Tu aldea fija los clanes que puedes elegir y tus técnicas de aldea. No se cambia después.</Text>
          {op.aldeas.map((a) => (
            <Tarjeta
              key={a.id}
              titulo={a.nombre}
              detalle={`${a.pais} · ${a.clanes.length} clanes`}
              elegida={aldea === a.id}
              onPress={() => {
                if (aldea !== a.id) {
                  setClan(null);
                  setRamas((r) => ({ ...r, Clan: undefined }));
                }
                setAldea(a.id);
              }}
            />
          ))}
        </>
      )}

      {paso === 1 && aldeaElegida && (
        <>
          <Text style={texto.cuerpo}>
            El clan fija tus técnicas propias y tu afinidad elemental, que decide entre qué elementos eliges el tuyo. No se cambia después.
          </Text>
          {aldeaElegida.clanes.map((c) => (
            <Tarjeta
              key={c.nombre}
              titulo={c.nombre}
              detalle={`Afinidad: ${c.afinidad}`}
              descripcion={c.jutsuBase.descripcion}
              elegida={clan === c.nombre}
              onPress={() => {
                if (clan !== c.nombre) {
                  setRamas((r) => ({ ...r, Clan: undefined, Elemento: undefined }));
                  setElementos([]);
                }
                setClan(c.nombre);
                // Quita los rasgos que el nuevo clan no permite.
                setRasgos((rs) => rs.filter((r) => !r.clanesIncompatibles.includes(normalizar(c.nombre))));
              }}
            />
          ))}
        </>
      )}

      {paso === 2 && (
        <SelectorOrigenes
          bloques={op.origenes}
          elegidos={origenes}
          elegir={(bloque, nombre) => {
            // Normas 5.4: el origen trae fijadas sus virtudes y defectos; al cambiarlo se quitan las del anterior.
            const anterior = op.origenes.find((b) => b.bloque === bloque)?.opciones.find((o) => o.nombre === origenes[bloque]);
            const nuevo = op.origenes.find((b) => b.bloque === bloque)?.opciones.find((o) => o.nombre === nombre);
            const quitar = new Set((anterior?.fija ?? []).map((x) => x.nombre));
            const poner = (nuevo?.fija ?? []).map((x) => op.rasgos.find((r) => r.nombre === x.nombre)).filter((r): r is OpcionRasgo => Boolean(r));
            setRasgos((rs) => [...rs.filter((r) => !quitar.has(r.nombre) && !poner.some((p) => p.nombre === r.nombre)), ...poner]);
            setOrigenes({ ...origenes, [bloque]: nombre });
          }}
        />
      )}

      {paso === 3 && (
        <SelectorRasgos
          rasgos={op.rasgos}
          elegidos={rasgos}
          setElegidos={setRasgos}
          clan={clan ?? ''}
          suma={suma}
          fijados={fijadosPorOrigen(op.origenes, origenes)}
        />
      )}

      {paso === 4 && eleccion && (
        <View style={styles.grupo}>
          {sinElementos ? (
            <Text style={texto.cuerpo}>Con el defecto Incompatibilidad Elemental tu ninja no puede tener ningún elemento. Sigue adelante.</Text>
          ) : (
            <>
              <Text style={texto.cuerpo}>
                {eleccion.cuantos === 2
                  ? 'Elige los 2 caminos de tu clan. Empiezas con el primero que toques; el otro lo aprenderás después.'
                  : sinAfinidad
                    ? 'Elige el elemento con el que empieza tu ninja.'
                    : 'Elige el elemento con el que empieza tu ninja, entre los de la afinidad de tu clan.'}{' '}
                {sinAfinidad
                  ? 'Tu clan no tiene afinidad, así que cada elemento te da solo su árbol general, sin las técnicas elementales de tu aldea.'
                  : 'Los de tu clan son principales: te abren también las técnicas de ese elemento de tu aldea. De los demás solo aprendes su árbol general.'}
              </Text>
              <Text style={texto.suave}>Afinidad: {eleccion.texto}</Text>
              {eleccion.opciones.map((e) => {
                const elegido = elegidos.includes(e);
                return (
                  <Tarjeta
                    key={e}
                    titulo={eleccion.cuantos > 1 && elegidos[0] === e ? `${e} (primero)` : e}
                    elegida={elegido}
                    desactivada={eleccion.cuantos > 1 && !elegido && elegidos.length >= eleccion.cuantos}
                    onPress={() => {
                      if (eleccion.opciones.length <= eleccion.cuantos) return;
                      setElementos(eleccion.cuantos === 1 ? [e] : elegido ? elementos.filter((x) => x !== e) : [...elementos, e]);
                      // Las ramas con camino (Hyouji) dependen de los elementos elegidos.
                      const conCaminos = clanElegido?.ramas.some((x) => x.camino);
                      setRamas((r) => ({ ...r, Elemento: undefined, ...(conCaminos ? { Clan: undefined } : {}) }));
                    }}
                  />
                );
              })}
            </>
          )}
        </View>
      )}

      {paso === 5 && clanElegido && (
        <>
          <Text style={texto.cuerpo}>
            En los árboles de academia ya tienes su jutsu base y las técnicas de sus tres ramas. En cada uno, elige una rama, que empieza a nivel 2, y 2 de sus mejoras.
          </Text>
          {op.arbolesAcademia.map((a) => (
            <GrupoAcademia
              key={a.arbol}
              arbol={a.arbol}
              ramas={a.ramas}
              rama={ramas[a.arbol]}
              mejoras={mejoras[a.arbol] ?? []}
              cambiar={(rama, elegidas) => {
                // Al cambiar de rama, la especialidad elegida en ese árbol ya no vale.
                if (rama !== ramas[a.arbol]) {
                  const { [a.arbol]: _quitada, ...resto } = especialidades;
                  setEspecialidades(resto);
                }
                setRamas({ ...ramas, [a.arbol]: rama });
                setMejoras({ ...mejoras, [a.arbol]: elegidas });
              }}
            />
          ))}
          <GrupoEspecialidades
            arboles={op.arbolesAcademia}
            ramas={ramas}
            cuantas={cuantasEspecialidades}
            elegidas={especialidades}
            cambiar={setEspecialidades}
          />
          <Text style={texto.subtitulo}>Clan {clanElegido.nombre}</Text>
          <Tarjeta
            titulo={`${clanElegido.jutsuBase.nombre} (ya lo tienes)`}
            descripcion={clanElegido.jutsuBase.descripcion}
            elegida
            onPress={() => {}}
          />
          <GrupoRamas
            titulo="Elige una rama del clan"
            ramas={clanElegido.ramas.filter((r) => !r.camino || elegidos.includes(r.camino))}
            elegida={ramas.Clan}
            elegir={(r) => setRamas({ ...ramas, Clan: r })}
          />
          {arbolElemental ? (
            <>
              <Text style={texto.subtitulo}>{arbolElemental.elemento}</Text>
              <Tarjeta
                titulo={`${arbolElemental.jutsuBase.nombre} (ya lo tienes)`}
                descripcion={arbolElemental.jutsuBase.descripcion}
                elegida
                onPress={() => {}}
              />
              <GrupoRamas
                titulo={`Elige una rama de ${arbolElemental.elemento}`}
                ramas={arbolElemental.ramas}
                elegida={ramas.Elemento}
                elegir={(r) => setRamas({ ...ramas, Elemento: r })}
              />
            </>
          ) : null}
        </>
      )}

      {paso === 6 && <FormularioDatos datos={datos} cambiar={setDatos} clan={clanElegido?.nombre ?? ''} />}

      {paso === 7 && (
        <Resumen
          nombre={datos.nombre}
          clan={clanElegido}
          aldea={aldeaElegida?.nombre ?? ''}
          rasgos={rasgos}
          elemento={sinElementos ? undefined : elegidos[0]}
          puntos={op.puntos}
          comprobacion={comprobacion}
          cargando={comprobar.isPending}
        />
      )}

      {guardar.isError ? <Text style={{ color: paleta.error }}>{guardar.error.message}</Text> : null}

      <View style={styles.navegacion}>
        {paso === PASOS.length - 1 ? (
          <Boton
            titulo="Crear mi personaje"
            bloqueado={!comprobacion?.resumen}
            motivoBloqueo={comprobacion?.problemas.join(' ')}
            cargando={guardar.isPending}
            onPress={() => guardar.mutate({ borrador: borrador(), datos }, { onSuccess: () => router.replace('/menu') })}
          />
        ) : (
          <Boton titulo="Siguiente" bloqueado={!listo} motivoBloqueo={motivo} onPress={siguiente} />
        )}
        {/* Siempre hay un botón para volver: en el primer paso, a la pantalla de entrada. */}
        {paso > 0 ? (
          <Boton titulo="Atrás" variante="secundario" onPress={() => setPaso(paso - 1)} />
        ) : (
          <Boton titulo="Volver (cerrar sesión)" variante="secundario" onPress={() => salir().then(() => router.replace('/entrar'))} />
        )}
        {/* Sin ficha no hay menú: por aquí se ve el saldo y el administrador llega a Administración. Lo elegido se conserva. */}
        <Boton titulo="Ajustes" variante="secundario" onPress={() => router.push('/ajustes')} />
      </View>
    </ScrollView>
  );
}

function Tarjeta({
  titulo,
  detalle,
  descripcion,
  efecto,
  elegida,
  desactivada,
  onPress,
}: {
  titulo: string;
  detalle?: string;
  descripcion?: string;
  efecto?: string;
  elegida: boolean;
  desactivada?: boolean;
  onPress: () => void;
}) {
  const { paleta, texto } = useTema();
  return (
    <Pressable
      onPress={onPress}
      disabled={desactivada}
      accessibilityRole="radio"
      accessibilityState={{ selected: elegida, disabled: desactivada }}
      style={[
        styles.tarjeta,
        { backgroundColor: paleta.superficie, borderColor: elegida ? paleta.acento : paleta.borde },
        elegida && styles.tarjetaElegida,
        desactivada && styles.desactivada,
      ]}
    >
      <Text style={texto.subtitulo}>{titulo}</Text>
      {detalle ? <Text style={texto.suave}>{detalle}</Text> : null}
      {descripcion ? <Text style={texto.cuerpo}>{descripcion}</Text> : null}
      {efecto ? <Text style={texto.suave}>Efecto: {efecto}</Text> : null}
    </Pressable>
  );
}

/** Rasgo → origen que lo fija (normas 5.4). */
function fijadosPorOrigen(
  bloques: OpcionesCreacion['origenes'],
  elegidos: Partial<Record<BloqueOrigen, string>>,
): Map<string, string> {
  const m = new Map<string, string>();
  for (const b of bloques) {
    const o = b.opciones.find((x) => x.nombre === elegidos[b.bloque]);
    for (const f of o?.fija ?? []) m.set(f.nombre, o!.nombre);
  }
  return m;
}

/** Normas 5.4: un origen de cada bloque, cada uno en un desplegable. */
function SelectorOrigenes({
  bloques,
  elegidos,
  elegir,
}: {
  bloques: OpcionesCreacion['origenes'];
  elegidos: Partial<Record<BloqueOrigen, string>>;
  elegir: (bloque: BloqueOrigen, nombre: string) => void;
}) {
  const { texto } = useTema();
  return (
    <>
      <Text style={texto.cuerpo}>
        Elige un origen de cada bloque: juntos forman el pasado de tu personaje. Algunos traen fijada una virtud o un defecto. No se cambian después.
      </Text>
      {bloques.map((b) => (
        <BloqueOrigenDesplegable key={b.bloque} bloque={b.bloque} opciones={b.opciones} elegido={elegidos[b.bloque]} elegir={(n) => elegir(b.bloque, n)} />
      ))}
    </>
  );
}

function BloqueOrigenDesplegable({
  bloque,
  opciones,
  elegido,
  elegir,
}: {
  bloque: string;
  opciones: OpcionesCreacion['origenes'][number]['opciones'];
  elegido: string | undefined;
  elegir: (nombre: string) => void;
}) {
  const { paleta, texto } = useTema();
  const [abierto, setAbierto] = useState(false);
  return (
    <View style={styles.grupo}>
      <Pressable
        onPress={() => setAbierto(!abierto)}
        accessibilityRole="button"
        accessibilityState={{ expanded: abierto }}
        style={[styles.cabecera, { backgroundColor: paleta.superficieAlta, borderColor: paleta.borde }]}
      >
        <View style={{ flex: 1 }}>
          <Text style={texto.subtitulo}>{bloque}</Text>
          <Text style={[texto.suave, !elegido && { color: paleta.error }]}>{elegido ?? 'Sin elegir'}</Text>
        </View>
        <Text style={texto.subtitulo}>{abierto ? '▾' : '▸'}</Text>
      </Pressable>
      {abierto
        ? opciones.map((o) => (
            <Tarjeta
              key={o.nombre}
              titulo={o.nombre}
              descripcion={o.significado}
              detalle={o.fija.length ? `Fija: ${o.fija.map((x) => `${x.nombre} (${x.valor > 0 ? '+' : ''}${x.valor})`).join(' y ')}` : undefined}
              elegida={elegido === o.nombre}
              onPress={() => {
                elegir(o.nombre);
                setAbierto(false);
              }}
            />
          ))
        : null}
    </View>
  );
}

function SelectorRasgos({
  rasgos,
  elegidos,
  setElegidos,
  clan,
  suma,
  fijados,
}: {
  rasgos: OpcionRasgo[];
  elegidos: OpcionRasgo[];
  setElegidos: (r: OpcionRasgo[]) => void;
  clan: string;
  suma: number;
  /** Rasgo → origen que lo fija: no se puede quitar (normas 5.4). */
  fijados: Map<string, string>;
}) {
  const { paleta, texto } = useTema();
  const [tipo, setTipo] = useState<'virtud' | 'defecto'>('virtud');
  const nombres = useMemo(() => new Set(elegidos.map((e) => e.nombre)), [elegidos]);

  /** Por qué no se puede elegir (incompatible con lo elegido o con el clan). */
  const bloqueo = (r: OpcionRasgo): string | null => {
    if (r.clanesIncompatibles.includes(normalizar(clan))) return `No compatible con ${clan}`;
    const choque = elegidos.find((e) => e.nombre !== r.nombre && r.incompatibles.includes(e.nombre));
    return choque ? `Incompatible con ${choque.nombre}` : null;
  };

  return (
    <>
      <Text style={texto.cuerpo}>
        Opcional. Las virtudes suman y los defectos restan; el total tiene que ser 0. No se cambian después.
      </Text>
      <Text style={[texto.subtitulo, { color: suma === 0 ? paleta.texto : paleta.error }]}>
        Total: {suma > 0 ? '+' : ''}
        {suma}
      </Text>
      {elegidos.length ? <Text style={texto.suave}>Elegidos: {elegidos.map((e) => `${e.nombre} (${e.valor > 0 ? '+' : ''}${e.valor})`).join(', ')}</Text> : null}
      <View style={styles.fila}>
        <Boton titulo="Virtudes" variante={tipo === 'virtud' ? 'principal' : 'secundario'} onPress={() => setTipo('virtud')} />
        <Boton titulo="Defectos" variante={tipo === 'defecto' ? 'principal' : 'secundario'} onPress={() => setTipo('defecto')} />
      </View>
      {rasgos
        .filter((r) => r.tipo === tipo)
        .map((r) => {
          const elegido = nombres.has(r.nombre);
          const porOrigen = fijados.get(r.nombre);
          const motivo = porOrigen ? `Fijado por tu origen «${porOrigen}»` : elegido ? null : bloqueo(r);
          return (
            <Tarjeta
              key={r.nombre}
              titulo={`${r.nombre} (${r.valor > 0 ? '+' : ''}${r.valor})`}
              detalle={motivo ?? undefined}
              descripcion={r.efecto}
              elegida={elegido}
              desactivada={Boolean(motivo) && !porOrigen}
              onPress={() => {
                if (porOrigen) return;
                setElegidos(elegido ? elegidos.filter((e) => e.nombre !== r.nombre) : [...elegidos, r]);
              }}
            />
          );
        })}
    </>
  );
}

function GrupoRamas({
  titulo,
  ramas,
  elegida,
  elegir,
}: {
  titulo: string;
  ramas: OpcionRama[];
  elegida: number | undefined;
  elegir: (r: number) => void;
}) {
  const { paleta, texto } = useTema();
  const [abierto, setAbierto] = useState(false);
  const nombreElegida = ramas.find((r) => r.rama === elegida)?.nombre;
  return (
    <View style={styles.grupo}>
      <Pressable
        onPress={() => setAbierto(!abierto)}
        accessibilityRole="button"
        accessibilityState={{ expanded: abierto }}
        style={[styles.cabecera, { backgroundColor: paleta.superficieAlta, borderColor: paleta.borde }]}
      >
        <View style={{ flex: 1 }}>
          <Text style={texto.subtitulo}>{titulo}</Text>
          <Text style={[texto.suave, !nombreElegida && { color: paleta.error }]}>
            {nombreElegida ? `Elegida: ${nombreElegida}` : 'Sin elegir'}
          </Text>
        </View>
        <Text style={texto.subtitulo}>{abierto ? '▾' : '▸'}</Text>
      </Pressable>
      {abierto
        ? ramas.map((r) => (
            <Tarjeta
              key={r.rama}
              titulo={`Rama ${r.rama}: ${r.nombre}`}
              descripcion={r.descripcion}
              elegida={elegida === r.rama}
              onPress={() => {
                elegir(r.rama);
                setAbierto(false);
              }}
            />
          ))
        : null}
    </View>
  );
}

/**
 * Árbol de academia como desplegable (normas 10): se conocen las tres ramas y
 * se elige una, que empieza a nivel 2 con 2 de sus 6 mejoras.
 */
function GrupoAcademia({
  arbol,
  ramas,
  rama,
  mejoras,
  cambiar,
}: {
  arbol: string;
  ramas: OpcionRama[];
  rama: number | undefined;
  mejoras: number[];
  cambiar: (rama: number, mejoras: number[]) => void;
}) {
  const { paleta, texto } = useTema();
  const [abierto, setAbierto] = useState(false);
  const elegida = ramas.find((r) => r.rama === rama);
  const nombres = mejoras.map((i) => elegida?.mejoras?.[i]?.nombre).filter(Boolean);
  const resumen = !elegida
    ? 'Sin elegir'
    : `${elegida.nombre} a nivel 2${nombres.length === 2 ? `: ${nombres.join(' y ')}` : ` (elige ${2 - nombres.length} ${2 - nombres.length === 1 ? 'mejora' : 'mejoras'} más)`}`;

  /** Marca o desmarca una mejora; si es de otra rama, cambia de rama. */
  const tocar = (r: number, i: number) => {
    if (r !== rama) return cambiar(r, [i]);
    if (mejoras.includes(i)) return cambiar(r, mejoras.filter((x) => x !== i));
    if (mejoras.length < 2) {
      const nuevas = [...mejoras, i];
      cambiar(r, nuevas);
      if (nuevas.length === 2) setAbierto(false);
    }
  };

  return (
    <View style={styles.grupo}>
      <Pressable
        onPress={() => setAbierto(!abierto)}
        accessibilityRole="button"
        accessibilityState={{ expanded: abierto }}
        style={[styles.cabecera, { backgroundColor: paleta.superficieAlta, borderColor: paleta.borde }]}
      >
        <View style={{ flex: 1 }}>
          <Text style={texto.subtitulo}>{arbol}</Text>
          <Text style={[texto.suave, nombres.length !== 2 && { color: paleta.error }]}>{resumen}</Text>
        </View>
        <Text style={texto.subtitulo}>{abierto ? '▾' : '▸'}</Text>
      </Pressable>
      {abierto
        ? ramas.map((r) => (
            <View
              key={r.rama}
              style={[styles.tarjeta, { backgroundColor: paleta.superficie, borderColor: r.rama === rama ? paleta.acento : paleta.borde }]}
            >
              <Text style={texto.subtitulo}>
                Rama {r.rama}: {r.nombre}
              </Text>
              <Text style={texto.cuerpo}>{r.descripcion}</Text>
              <Text style={texto.suave}>Mejoras (elige 2):</Text>
              {(r.mejoras ?? []).map((m) => {
                const marcada = r.rama === rama && mejoras.includes(m.indice);
                const llena = r.rama === rama && !marcada && mejoras.length >= 2;
                return (
                  <Pressable
                    key={m.indice}
                    onPress={() => tocar(r.rama, m.indice)}
                    disabled={llena}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: marcada, disabled: llena }}
                    style={[
                      styles.mejora,
                      { borderColor: marcada ? paleta.acento : paleta.borde, backgroundColor: marcada ? paleta.superficieAlta : 'transparent' },
                      llena && styles.desactivada,
                    ]}
                  >
                    <Text style={texto.cuerpo}>
                      {marcada ? '☑' : '☐'} {m.nombre}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ))
        : null}
    </View>
  );
}

/**
 * Especialidad de academia gratis al crear (normas 10; Ivan, 8-12-2026): de la
 * rama elegida en un árbol de academia. Con Ninja Prodigio, dos, en árboles
 * distintos.
 */
function GrupoEspecialidades({
  arboles,
  ramas,
  cuantas,
  elegidas,
  cambiar,
}: {
  arboles: OpcionesCreacion['arbolesAcademia'];
  ramas: Partial<Ramas>;
  cuantas: number;
  elegidas: NonNullable<Borrador['especialidadesIniciales']>;
  cambiar: (e: NonNullable<Borrador['especialidadesIniciales']>) => void;
}) {
  const { paleta, texto } = useTema();
  const llevas = Object.keys(elegidas).length;
  type Arbol = keyof typeof elegidas;

  const tocar = (arbol: Arbol, nombre: string) => {
    if (elegidas[arbol] === nombre) {
      const { [arbol]: _quitada, ...resto } = elegidas;
      return cambiar(resto);
    }
    // Con una sola, elegir otra la cambia; con dos, se cambia la de ese árbol o se añade si queda hueco.
    if (cuantas === 1) return cambiar({ [arbol]: nombre });
    if (elegidas[arbol] || llevas < cuantas) return cambiar({ ...elegidas, [arbol]: nombre });
  };

  return (
    <View style={styles.grupo}>
      <Text style={texto.subtitulo}>{cuantas === 2 ? 'Especialidades gratis (Ninja Prodigio)' : 'Especialidad gratis'}</Text>
      <Text style={[texto.suave, llevas !== cuantas && { color: paleta.error }]}>
        {cuantas === 2
          ? `Elige 2 especialidades de las ramas que has cogido, en árboles distintos (${llevas} de 2).`
          : `Elige 1 especialidad de una de las ramas que has cogido (${llevas} de 1).`}{' '}
        Cada nivel que subas en una rama te dará 1 de sus especialidades. Puedes tener hasta 2 especialidades por rama.
      </Text>
      {arboles.map((a) => {
        const rama = a.ramas.find((r) => r.rama === ramas[a.arbol]);
        if (!rama?.especialidades?.length) return null;
        return (
          <View key={a.arbol} style={{ gap: espacio.s }}>
            <Text style={texto.suave}>
              {a.arbol} · {rama.nombre}
            </Text>
            {rama.especialidades.map((e) => {
              const marcada = elegidas[a.arbol] === e.nombre;
              const desactivada = !marcada && cuantas === 2 && !elegidas[a.arbol] && llevas >= cuantas;
              return (
                <Tarjeta
                  key={e.nombre}
                  titulo={e.nombre}
                  detalle={e.meta}
                  descripcion={e.descripcion}
                  efecto={e.efecto || undefined}
                  elegida={marcada}
                  desactivada={desactivada}
                  onPress={() => tocar(a.arbol, e.nombre)}
                />
              );
            })}
          </View>
        );
      })}
    </View>
  );
}

function Resumen({
  nombre,
  aldea,
  clan,
  rasgos,
  elemento,
  puntos,
  comprobacion,
  cargando,
}: {
  nombre: string;
  aldea: string;
  clan: OpcionClan | undefined;
  rasgos: OpcionRasgo[];
  /** Elemento con el que empieza, o nada con Incompatibilidad Elemental. */
  elemento: string | undefined;
  puntos: OpcionesCreacion['puntos'];
  comprobacion: ComprobacionBorrador | null;
  cargando: boolean;
}) {
  const { paleta, texto } = useTema();
  if (cargando || !comprobacion) return <ActivityIndicator color={paleta.acento} />;
  if (!comprobacion.resumen) {
    return (
      <View style={styles.grupo}>
        <Text style={texto.subtitulo}>Hay que corregir algo</Text>
        {comprobacion.problemas.map((p) => (
          <Text key={p} style={{ color: paleta.error }}>
            - {p}
          </Text>
        ))}
      </View>
    );
  }
  const r = comprobacion.resumen;
  return (
    <View style={styles.grupo}>
      <Text style={texto.cuerpo}>
        {aldea}, clan {r.clan}
        {clan ? ` (afinidad: ${clan.afinidad})` : ''}.
      </Text>
      <Text style={texto.cuerpo}>Elemento: {elemento ?? 'ninguno'}</Text>
      <Text style={texto.cuerpo}>Ryos {r.ryos} · Bingo {r.bingo}</Text>
      <Text style={texto.cuerpo}>
        Virtudes y defectos: {rasgos.length ? rasgos.map((x) => x.nombre).join(', ') : 'ninguno'}
      </Text>
      {r.especialidades?.length ? (
        <Text style={texto.cuerpo}>
          {r.especialidades.length === 1 ? 'Especialidad gratis' : 'Especialidades gratis'}: {r.especialidades.map((e) => `${e.nombre} (${e.arbol})`).join(', ')}
        </Text>
      ) : null}
      {nombre ? <Text style={texto.cuerpo}>Nombre: {nombre}</Text> : null}
      <Text style={texto.suave}>
        Al crear el personaje, Claude escribe su perfil (psicología, apariencia e historia) y, si no has subido imagen, su retrato. Tarda unos segundos. Después no se puede cambiar nada de esto.
      </Text>
      {/* Normas 8.1: los puntos del nivel 1 se reparten en la Ficha, y sin repartirlos no se empieza a jugar. */}
      <Text style={texto.cuerpo}>
        Cada atributo empieza en {ATRIBUTO_BASE}. Después, en tu Ficha, repartirás {puntos.atributo} puntos de atributo más y {puntos.cuerpo} de cuerpo. Hasta entonces no podrás empezar tu primera misión.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { padding: espacio.xl, gap: espacio.m },
  navegacion: { gap: espacio.s, marginTop: espacio.l },
  tarjeta: { padding: espacio.m, borderRadius: radio.m, borderWidth: 1, gap: espacio.xs },
  tarjetaElegida: { borderWidth: 3 },
  desactivada: { opacity: 0.45 },
  fila: { flexDirection: 'row', gap: espacio.s },
  grupo: { gap: espacio.s, marginTop: espacio.s },
  mejora: { paddingHorizontal: espacio.m, paddingVertical: espacio.s, borderRadius: radio.m, borderWidth: 1 },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: espacio.m, padding: espacio.m, borderRadius: radio.m, borderWidth: 1 },
});
