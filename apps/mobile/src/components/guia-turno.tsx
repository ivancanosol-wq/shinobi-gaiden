import { desnivel } from '@shinobi/motor';
import { useIsMutating } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { claves, usePlanTurno, useTurnoEnCurso } from '@/api/consultas';
import type { MapaPanel, ModoChat, PanelCombate, PlanTurno } from '@/api/tipos';
import { Boton } from '@/components/boton';
import { BotonAtras } from '@/components/boton-atras';
import { MapaCombate, alcanceDe, rutaHasta, type Punto } from '@/components/mapa-combate';
import { useTema } from '@/components/tema';
import { espacio, fuentes, radio } from '@/theme';

type Defensa = PlanTurno['reacciones'][number]['defensa'];
type Reaccion = { defensa: Defensa; hacia?: Punto };

const NOMBRE: Record<Defensa, string> = { esquiva: 'Esquivar', bloqueo: 'Bloquear', ninguna: 'No defenderme' };

/** Qué turno es: cambia con el turno y con los ataques que te llegan. */
const claveDe = (c: PanelCombate) => `${c.turno}:${(c.ataques ?? []).map((a) => a.id).join(',')}`;

/**
 * La ventana sale sola una vez en cada turno, cuando el narrador ha terminado, y se puede volver
 * a abrir desde el panel de combate hasta que se envía el mensaje.
 */
export function useGuiaTurno(modo: ModoChat, combate: PanelCombate | null) {
  const propios = useIsMutating({ mutationKey: claves.turno(modo) });
  const ocupado = useTurnoEnCurso(modo) !== null || propios > 0;
  const clave = combate ? claveDe(combate) : null;
  const [vista, setVista] = useState<string | null>(null);
  const [abierta, setAbierta] = useState(false);
  useEffect(() => {
    if (ocupado) setAbierta(false);
    else if (clave && clave !== vista) {
      setVista(clave);
      setAbierta(true);
    } else if (!clave && vista) setVista(null);
  }, [clave, vista, ocupado]);
  return { clave: clave ?? 'sin', abierta: abierta && !ocupado, ocupado, abrir: () => setAbierta(true), cerrar: () => setAbierta(false) };
}

/**
 * Ventanas de cada turno de combate (idea de Ivan, 22-12-2026): qué pasa y con cuántas acciones
 * cuentas, cómo reaccionas a cada ataque (y hacia dónde esquivas) y a dónde te mueves. Las reglas
 * las comprueba el motor (combate/plan.ts); el narrador recibe lo elegido con tu mensaje.
 */
export function GuiaTurno({ combate, onCerrar }: { combate: PanelCombate; onCerrar: () => void }) {
  const { paleta, texto } = useTema();
  const margen = useSafeAreaInsets();
  const guardar = usePlanTurno();
  const ataques = combate.ataques ?? [];
  const yo = combate.luchadores.find((l) => l.bando === 'pj');
  const previas = new Map((combate.plan?.reacciones ?? []).map((r) => [r.ataque, { defensa: r.defensa, ...(r.hacia ? { hacia: r.hacia } : {}) }]));
  const [paso, setPaso] = useState(0);
  const [reacciones, setReacciones] = useState<Map<number, Reaccion>>(previas);
  const [mover, setMover] = useState<Punto | null>(combate.plan?.mover ?? null);
  const [cuando, setCuando] = useState<'antes' | 'despues'>(combate.plan?.cuando ?? 'antes');

  const libres = yo?.movimiento ? yo.movimiento.max - yo.movimiento.usadas : 3;
  const acciones = yo?.acciones ? yo.acciones.max - yo.acciones.usadas : 3;
  /** Lo que gasta y dónde deja al PJ lo elegido para los ataques anteriores a `n`. */
  const hasta = (n: number) => {
    let gasto = 0;
    let bloqueos = 0;
    let sitio: Punto | null = combate.mapa?.tu ?? null;
    for (const a of ataques.slice(0, n)) {
      const r = reacciones.get(a.id);
      if (!r || r.defensa === 'ninguna') continue;
      if (r.defensa !== 'esquiva' || r.hacia || !a.enElSitio) gasto += 1;
      if (r.defensa === 'bloqueo') bloqueos += 1;
      if (r.hacia) sitio = r.hacia;
    }
    return { gasto, bloqueos, sitio };
  };
  /** El mapa con el PJ donde estará y los segundos que puede gastar en ese paso. */
  const mapaEn = (n: number, segundos: number): MapaPanel | null => {
    const m = combate.mapa;
    const { sitio } = hasta(n);
    if (!m?.tu || !sitio) return m ?? null;
    const { z: _z, ...tu } = m.tu;
    const alto = sitio.z ? { z: sitio.z } : {};
    return {
      ...m,
      tu: { ...tu, x: sitio.x, y: sitio.y, ...alto, segundos },
      posiciones: m.posiciones.map((p) => (p.bando === 'pj' ? { ...p, x: sitio.x, y: sitio.y, z: sitio.z } : p)),
    };
  };
  /** Cambiar una reacción mueve de sitio lo que viene después: se vuelve a elegir. */
  const elegir = (n: number, r: Reaccion) => {
    setReacciones((antes) => {
      const nuevo = new Map(antes);
      nuevo.set(ataques[n]!.id, r);
      for (const a of ataques.slice(n + 1)) nuevo.delete(a.id);
      return nuevo;
    });
    setMover(null);
  };

  const ataque = paso >= 1 && paso <= ataques.length ? ataques[paso - 1]! : null;
  const ultimo = ataques.length + 1;
  const quedan = Math.max(0, libres - hasta(ataque ? paso - 1 : ataques.length).gasto);
  const quedanAcciones = Math.max(0, acciones - hasta(ataque ? paso - 1 : ataques.length).bloqueos);
  const terminar = () =>
    guardar.mutate(
      {
        reacciones: ataques.flatMap((a) => (reacciones.has(a.id) ? [{ ataque: a.id, ...reacciones.get(a.id)! }] : [])),
        ...(mover ? { mover, cuando } : {}),
      },
      { onSuccess: onCerrar },
    );

  const titulo = paso === 0 ? (combate.turno === 1 ? 'Empieza el combate' : `Turno ${combate.turno}`) : ataque ? `Ataque ${paso} de ${ataques.length}` : 'Tu movimiento';
  const mapaMover = mapaEn(ataques.length, quedan);

  return (
    <Modal visible animationType="slide" onRequestClose={() => (paso ? setPaso(paso - 1) : onCerrar())}>
      <View style={[styles.pantalla, { backgroundColor: paleta.fondo, paddingTop: margen.top, paddingBottom: margen.bottom }]}>
        <View style={[styles.cabecera, { backgroundColor: paleta.cabecera }]}>
          <BotonAtras color={paleta.cabeceraTexto} onPress={() => (paso ? setPaso(paso - 1) : onCerrar())} />
          <Text style={[styles.titulo, { color: paleta.cabeceraTexto }]}>{titulo}</Text>
        </View>
        <ScrollView contentContainerStyle={styles.cuerpo}>
          <View style={styles.fila}>
            <Contador numero={paso ? quedanAcciones : acciones} nombre="acciones" />
            <Contador numero={paso ? quedan : libres} nombre="de movimiento" />
            <Contador numero={ataques.length} nombre={ataques.length === 1 ? 'ataque contra ti' : 'ataques contra ti'} alerta={ataques.length > 0} />
          </View>

          {paso === 0 ? (
            <>
              {combate.turno === 1 && combate.empieza ? <Text style={texto.cuerpo}>Empieza {combate.empieza === yo?.nombre ? 'tu personaje' : combate.empieza}.</Text> : null}
              {ataques.map((a) => (
                <Text key={a.id} style={[texto.cuerpo, { color: paleta.sello }]}>
                  • {a.de} va a por ti con {a.tecnica}.
                </Text>
              ))}
              {combate.mapa ? <MapaCombate mapa={combate.mapa} atacantes={ataques.map((a) => a.de)} /> : <Text style={texto.suave}>El narrador todavía no ha colocado a cada uno en el mapa.</Text>}
              <Text style={texto.suave}>Moverte un segundo o esquivar gasta 1 de movimiento. Atacar gasta 1 acción. Bloquear, una de cada.</Text>
              <Boton titulo={ataques.length ? 'Reaccionar' : 'Elegir movimiento'} onPress={() => setPaso(1)} />
              <Boton titulo="Prefiero escribirlo" variante="secundario" onPress={onCerrar} />
            </>
          ) : ataque ? (
            <PasoAtaque
              key={ataque.id}
              ataque={ataque}
              defensa={combate.defensa}
              quedan={quedan}
              acciones={quedanAcciones}
              mapa={mapaEn(paso - 1, 1)}
              elegida={reacciones.get(ataque.id)}
              onElegir={(r) => elegir(paso - 1, r)}
              onSeguir={() => setPaso(paso + 1)}
            />
          ) : (
            <>
              <Text style={texto.cuerpo}>{motivoSinMover(mapaMover, quedan) ?? `Toca dónde quieres ir, o sigue sin moverte. Llegas a ${metros(mapaMover ? alcanceDe(mapaMover) : 0)} m con lo que te queda.`}</Text>
              {mapaMover ? <MapaConRuta mapa={mapaMover} destino={mover} onDestino={quedan > 0 ? setMover : undefined} /> : null}
              {mover ? (
                <View style={styles.fila}>
                  <Opcion titulo="Antes de actuar" elegida={cuando === 'antes'} onPress={() => setCuando('antes')} />
                  <Opcion titulo="Después de actuar" elegida={cuando === 'despues'} onPress={() => setCuando('despues')} />
                </View>
              ) : null}
              {mover ? <Boton titulo="No moverme" variante="secundario" onPress={() => setMover(null)} /> : null}
              {guardar.error ? <Text style={[texto.cuerpo, { color: paleta.error }]}>{guardar.error.message}</Text> : null}
              <Text style={texto.suave}>
                Te quedan {quedanAcciones} acciones: escribe en el chat qué técnicas u objetos usas. Hasta que envíes el mensaje puedes cambiar todo esto.
              </Text>
              <Boton titulo="Listo" cargando={guardar.isPending} onPress={terminar} />
            </>
          )}
          {paso > 0 ? <Text style={[texto.suave, { textAlign: 'center' }]}>Paso {paso} de {ultimo}</Text> : null}
        </ScrollView>
      </View>
    </Modal>
  );
}

const metros = (n: number) => Math.round(n * 10) / 10;

function motivoSinMover(mapa: MapaPanel | null, quedan: number): string | null {
  if (!mapa?.tu) return 'Todavía no estás colocado en el mapa.';
  if (mapa.tu.motivo) return mapa.tu.motivo;
  return quedan < 1 ? 'Ya has gastado tus acciones de movimiento de este turno.' : null;
}

/** DEFE001R: al esquivar, 1 metro fuera de la trayectoria; de un área, fuera de toda ella. Lo vuelve a mirar el motor. */
function faltaEsquiva(ataque: NonNullable<PanelCombate['ataques']>[number], desde: Punto, hacia?: Punto): string | null {
  if (!hacia) return ataque.enElSitio ? null : 'Toca en el mapa hacia dónde esquivas.';
  const lejos = (a: Punto, b: Punto) => Math.hypot(a.x - b.x, a.y - b.y, (a.z ?? 0) - (b.z ?? 0));
  if (ataque.area && lejos(ataque.area, hacia) <= ataque.area.radio + 0.05) return `Ahí sigues dentro del área (${ataque.area.radio} m).`;
  return lejos(desde, hacia) < 0.95 ? 'Tienes que moverte al menos 1 m.' : null;
}

function PasoAtaque({
  ataque,
  defensa,
  quedan,
  acciones,
  mapa,
  elegida,
  onElegir,
  onSeguir,
}: {
  ataque: NonNullable<PanelCombate['ataques']>[number];
  defensa: PanelCombate['defensa'];
  quedan: number;
  acciones: number;
  mapa: MapaPanel | null;
  elegida?: Reaccion;
  onElegir: (r: Reaccion) => void;
  onSeguir: () => void;
}) {
  const { texto } = useTema();
  const sin = quedan < 1 ? 'No te queda movimiento.' : null;
  const motivos: Record<Defensa, string | null> = {
    esquiva: ataque.sinEsquiva ?? (ataque.enElSitio ? null : sin),
    bloqueo: defensa?.bloqueo ?? sin ?? (acciones < 1 ? 'No te quedan acciones.' : null),
    ninguna: null,
  };
  // Se esquiva hacia algún sitio, salvo con Kawamawari o si aún no hay mapa.
  const conMapa = !!mapa?.tu && !mapa.tu.motivo;
  const falta = elegida?.defensa === 'esquiva' && conMapa ? faltaEsquiva(ataque, mapa.tu!, elegida.hacia) : null;
  return (
    <>
      <Text style={texto.cuerpo}>
        {ataque.de} te ataca con {ataque.tecnica}. ¿Qué haces?
      </Text>
      <View style={styles.opciones}>
      {(['esquiva', 'bloqueo', 'ninguna'] as const).map((d) => (
        <Opcion
          key={d}
          titulo={NOMBRE[d]}
          detalle={d === 'ninguna' ? 'Recibes el golpe' : d === 'esquiva' && ataque.enElSitio ? 'Sin gastar (Kawamawari)' : d === 'bloqueo' ? '1 acción y 1 de movimiento' : '1 de movimiento'}
          motivo={motivos[d]}
          elegida={elegida?.defensa === d}
          onPress={() => onElegir({ defensa: d })}
        />
      ))}
      </View>
      <Text style={texto.suave}>¿Prefieres chocar con una técnica tuya? Marca «No defenderme» y escríbelo en el chat: gasta 1 acción.</Text>
      {elegida?.defensa === 'esquiva' && mapa && conMapa && quedan > 0 ? (
        <>
          <Text style={texto.cuerpo}>{ataque.enElSitio ? 'Puedes esquivar sin moverte o, si quieres, gastar 1 de movimiento y tocar hacia dónde vas.' : 'Toca hacia dónde esquivas.'}</Text>
          <MapaConRuta mapa={mapa} atacantes={[ataque.de]} destino={elegida.hacia ?? null} onDestino={(p) => onElegir({ defensa: 'esquiva', hacia: p })} />
        </>
      ) : null}
      <Boton titulo="Seguir" bloqueado={!elegida || !!falta} motivoBloqueo={falta ?? 'Elige qué haces.'} onPress={onSeguir} />
    </>
  );
}

/** Mapa en el que se toca un destino y se ve la ruta, con sus metros. */
function MapaConRuta({ mapa, destino, atacantes, onDestino }: { mapa: MapaPanel; atacantes?: string[]; destino: Punto | null; onDestino?: (p: Punto) => void }) {
  const { texto } = useTema();
  const elegido = destino ? rutaHasta(mapa, destino) : null;
  const { sube, baja } = elegido ? desnivel(elegido.ruta) : { sube: 0, baja: 0 };
  return (
    <>
      <MapaCombate
        mapa={mapa}
        destino={elegido?.destino}
        ruta={elegido?.ruta}
        atacantes={atacantes}
        onToque={
          onDestino && alcanceDe(mapa) > 0
            ? (p) => {
                const r = rutaHasta(mapa, p);
                if (r) onDestino(r.destino);
              }
            : undefined
        }
      />
      {elegido ? (
        <Text style={[texto.cuerpo, { textAlign: 'center' }]}>
          {metros(elegido.ruta.metros)} m{sube ? `, trepas ${sube} m` : ''}
          {baja ? `, bajas ${baja} m` : ''}
          {elegido.apoyo ? `. ${elegido.apoyo}` : ''}.
        </Text>
      ) : null}
    </>
  );
}

function Contador({ numero, nombre, alerta }: { numero: number; nombre: string; alerta?: boolean }) {
  const { paleta, texto } = useTema();
  return (
    <View style={[styles.contador, { borderColor: alerta ? paleta.sello : paleta.borde, backgroundColor: paleta.superficie }]}>
      <Text style={[styles.numero, { color: alerta ? paleta.sello : paleta.texto }]}>{numero}</Text>
      <Text style={[texto.suave, { textAlign: 'center' }]}>{nombre}</Text>
    </View>
  );
}

function Opcion({ titulo, detalle, motivo, elegida, onPress }: { titulo: string; detalle?: string; motivo?: string | null; elegida: boolean; onPress: () => void }) {
  const { paleta, texto } = useTema();
  return (
    <Pressable
      onPress={onPress}
      disabled={!!motivo}
      accessibilityRole="radio"
      accessibilityState={{ checked: elegida, disabled: !!motivo }}
      style={[styles.opcion, { borderColor: elegida ? paleta.acento : paleta.borde, backgroundColor: elegida ? paleta.superficieAlta : paleta.superficie, opacity: motivo ? 0.55 : 1 }]}
    >
      <Text style={[texto.cuerpo, elegida && { fontWeight: '700' }]}>{titulo}</Text>
      {(motivo ?? detalle) ? <Text style={texto.suave}>{motivo ?? detalle}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1 },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: espacio.m, paddingHorizontal: espacio.l, paddingVertical: espacio.m },
  titulo: { fontFamily: fuentes.titulo, fontSize: 20 },
  cuerpo: { gap: espacio.m, padding: espacio.l },
  fila: { flexDirection: 'row', gap: espacio.s },
  contador: { flex: 1, alignItems: 'center', padding: espacio.s, borderWidth: 1, borderRadius: radio.s },
  numero: { fontFamily: fuentes.titulo, fontSize: 24 },
  opciones: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s },
  opcion: { flexGrow: 1, flexBasis: '45%', padding: espacio.m, borderWidth: 2, borderRadius: radio.s },
});
