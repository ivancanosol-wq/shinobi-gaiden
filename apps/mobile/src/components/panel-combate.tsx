import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { LuchadorPanel, PanelCombate as Datos } from '@/api/tipos';
import { Barras, SinDistinguir } from '@/components/estado-de-otros';
import { Mapa } from '@/components/junto-al-mapa';
import { MapaCombate } from '@/components/mapa-combate';
import { MoverPJ } from '@/components/mover-pj';
import { AvisoDeGiro } from '@/components/aviso-de-giro';
import { Boton } from '@/components/boton';
import { useTema } from '@/components/tema';
import { Ventanita } from '@/components/ventanita';
import { espacio, fuentes, radio } from '@/theme';

/**
 * Estado del combate en la Sesión (Ivan, 18 y 23-12-2026): no se escribe en el chat (ni el motor ni
 * Claude). A la vista, lo que te queda este turno; con «Ver mapa», una ventana con el mapa y cómo
 * está cada uno: primero los rivales, después tú y tus aliados.
 */
export function PanelCombate({ combate }: { combate: Datos }) {
  const { paleta, texto } = useTema();
  const [abierto, setAbierto] = useState(false);
  const [moviendo, setMoviendo] = useState(false);
  const atrapado = !!combate.mapa?.tu?.liberable;
  const yo = combate.luchadores.find((l) => l.bando === 'pj');
  const acciones = yo?.acciones ? yo.acciones.max - yo.acciones.usadas : null;
  // Inmovilizado a medias cuenta lo que le queda para moverse; bloquear, aparte (se ve dentro).
  const movimiento = yo?.movimiento ? (yo.movimiento.paraMoverse ?? yo.movimiento.max - yo.movimiento.usadas) : null;
  const deBando = (rival: boolean) => combate.luchadores.filter((l) => (l.bando === 'rival') === rival);
  const cerrar = () => setAbierto(false);
  return (
    <View style={[styles.barra, { backgroundColor: paleta.superficieAlta, borderBottomColor: paleta.borde }]}>
      <View style={styles.resumen}>
        <Text style={[styles.titulo, { color: paleta.texto }]}>Estado del combate</Text>
        {acciones !== null ? <Text style={texto.cuerpo}>{acciones === 1 ? 'Tienes 1 acción' : `Tienes ${acciones} acciones`}</Text> : null}
        {movimiento !== null ? <Text style={texto.cuerpo}>Puntos de movimiento: {movimiento}</Text> : null}
        {combate.giro ? <Text style={[texto.cuerpo, { color: paleta.acentoTinta }]}>Sigues en el {combate.giro.nombre}</Text> : null}
      </View>
      <Boton titulo="Ver mapa" onPress={() => setAbierto(true)} />
      {abierto ? (
        <Ventanita titulo={`Estado del combate · turno ${combate.turno}`} onAtras={cerrar} onCerrar={cerrar}>
          {combate.mapa ? (
            <Mapa>
              <MapaCombate mapa={combate.mapa} atacantes={(combate.ataques ?? []).map((a) => a.de)} />
            </Mapa>
          ) : (
            <Text style={texto.suave}>El narrador todavía no ha colocado a cada uno en el mapa.</Text>
          )}
          <AvisoDeGiro giro={combate.giro} />
          {atrapado ? (
            <Boton
              titulo="A dónde ir si te liberas"
              variante="secundario"
              onPress={() => {
                cerrar();
                setMoviendo(true);
              }}
            />
          ) : null}
          {combate.contraTi.length ? (
            <Bloque titulo="Te viene encima">
              {combate.contraTi.map((a, i) => (
                <Text key={i} style={[texto.cuerpo, { color: paleta.sello }]}>
                  • {a}
                </Text>
              ))}
            </Bloque>
          ) : null}
          {combate.choques?.length ? (
            <Bloque titulo="Choques en curso">
              {combate.choques.map((x) => (
                <Text key={x} style={texto.cuerpo}>
                  • {x}
                </Text>
              ))}
            </Bloque>
          ) : null}
          {[...deBando(true), ...deBando(false)].map((l, i) => (
            <Luchador key={`${l.nombre}${i}`} l={l} />
          ))}
          {combate.avisos.length ? (
            <Bloque titulo="Al cerrar el turno anterior">
              {combate.avisos.map((a, i) => (
                <Text key={i} style={texto.suave}>
                  • {a}
                </Text>
              ))}
            </Bloque>
          ) : null}
        </Ventanita>
      ) : null}
      {combate.mapa ? <MoverPJ mapa={combate.mapa} visible={moviendo} onCerrar={() => setMoviendo(false)} /> : null}
    </View>
  );
}

function Bloque({ titulo, children }: { titulo: string; children: ReactNode }) {
  const { paleta } = useTema();
  return (
    <View style={[styles.bloque, { borderColor: paleta.borde, backgroundColor: paleta.superficie }]}>
      <Text style={[styles.subtitulo, { color: paleta.texto }]}>{titulo}</Text>
      {children}
    </View>
  );
}

function Luchador({ l }: { l: LuchadorPanel }) {
  const { paleta, texto } = useTema();
  const quien = l.bando === 'pj' ? 'Tú' : l.bando === 'aliado' ? 'Aliado' : 'Rival';
  const lineas = [
    l.defensas.length ? `Defensas: ${l.defensas.join(', ')}` : null,
    l.mantenidas.length ? `Mantiene: ${l.mantenidas.join(', ')}` : null,
    l.cooldowns.length ? `En cooldown: ${l.cooldowns.map((c) => `${c.nombre} (${c.turnos})`).join(', ')}` : null,
    l.efectos.length ? `Efectos: ${l.efectos.join(', ')}` : null,
  ].filter((x): x is string => Boolean(x));
  return (
    <Bloque titulo={`${l.nombre} · ${quien}`}>
      <SinDistinguir l={l} />
      <Barras l={l} />
      <Text style={[texto.suave, l.fuera ? { color: paleta.error } : null]}>
        {l.aspecto}
        {l.acciones ? ` · acciones ${l.acciones.usadas}/${l.acciones.max}${l.acciones.extra ? ' (una más por el crítico de iniciativa)' : ''}` : ''}
        {l.movimiento ? ` · movimiento ${l.movimiento.usadas}/${l.movimiento.max}${l.movimiento.paraMoverse !== undefined ? ` (quedan ${l.movimiento.paraMoverse} para moverse o esquivar)` : ''}` : ''}
      </Text>
      {lineas.map((x) => (
        <Text key={x} style={texto.suave}>
          {x}
        </Text>
      ))}
    </Bloque>
  );
}

const styles = StyleSheet.create({
  barra: { flexDirection: 'row', alignItems: 'center', gap: espacio.m, paddingHorizontal: espacio.l, paddingVertical: espacio.s, borderBottomWidth: 1 },
  resumen: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: espacio.l },
  titulo: { fontFamily: fuentes.titulo, fontSize: 15 },
  bloque: { gap: espacio.xs, padding: espacio.m, borderWidth: 1, borderRadius: radio.s },
  subtitulo: { fontSize: 15, fontWeight: '700' },
});
