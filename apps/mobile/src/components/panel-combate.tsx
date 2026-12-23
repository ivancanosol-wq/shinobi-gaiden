import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import type { LuchadorPanel, PanelCombate as Datos } from '@/api/tipos';
import { BarraRecurso } from '@/components/barra-recurso';
import { JuntoAlMapa, Mapa, useLadoDelMapa } from '@/components/junto-al-mapa';
import { MapaCombate } from '@/components/mapa-combate';
import { MoverPJ } from '@/components/mover-pj';
import { Boton } from '@/components/boton';
import { useTema } from '@/components/tema';
import { espacio, fuentes, radio } from '@/theme';

/**
 * Panel de combate de la Sesión (decisión de Ivan, 18-12-2026): el estado del
 * combate no se escribe en el chat (ni el motor ni Claude). Aquí, con un toque:
 * tu Vida, Chakra, acciones, defensas, cooldowns y efectos, los de tus aliados y lo
 * que se ve de los rivales.
 */
export function PanelCombate({ combate }: { combate: Datos }) {
  const { paleta, texto } = useTema();
  const [abierto, setAbierto] = useState(false);
  const [moviendo, setMoviendo] = useState(false);
  // En el ordenador, el mapa a un lado y los luchadores al otro; debajo tiene que seguir cabiendo el chat.
  const { height } = useWindowDimensions();
  const alto = Math.round(height * 0.55);
  const lado = useLadoDelMapa(height - alto + 2 * espacio.l);
  const atrapado = !!combate.mapa?.tu?.liberable;
  const yo = combate.luchadores.find((l) => l.bando === 'pj');
  const resumen = [
    `Combate · turno ${combate.turno}`,
    yo?.acciones ? `${yo.acciones.max - yo.acciones.usadas} de ${yo.acciones.max} acciones${yo.acciones.extra ? ' (¡crítico!)' : ''}` : null,
    yo?.movimiento ? `${yo.movimiento.max - yo.movimiento.usadas} de movimiento${yo.movimiento.paraMoverse !== undefined ? ` (${yo.movimiento.paraMoverse} para moverte o esquivar)` : ''}` : null,
    combate.contraTi.length ? `${combate.contraTi.length} ataque${combate.contraTi.length > 1 ? 's' : ''} contra ti` : null,
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <View style={[styles.contenedor, { backgroundColor: paleta.superficieAlta, borderBottomColor: paleta.borde }]}>
      <Pressable
        onPress={() => setAbierto((a) => !a)}
        accessibilityRole="button"
        accessibilityLabel={abierto ? 'Cerrar el panel de combate' : 'Abrir el panel de combate'}
        style={styles.barra}
      >
        <Text style={[styles.titulo, { color: paleta.texto }]} numberOfLines={1}>
          ⚔ {resumen}
        </Text>
        <Text style={texto.suave}>{abierto ? '▲' : '▼'}</Text>
      </Pressable>
      {abierto ? (
        <View style={lado === null ? styles.plegable : { height: alto }}>
          <JuntoAlMapa lado={lado} style={[styles.cuerpo, lado !== null && { paddingTop: espacio.l }]}>
            {combate.contraTi.length ? (
              <Bloque titulo="Te viene encima">
                {combate.contraTi.map((a) => (
                  <Text key={a} style={[texto.cuerpo, { color: paleta.sello }]}>
                    • {a}
                  </Text>
                ))}
              </Bloque>
            ) : null}
            {combate.mapa ? (
              <>
                <Mapa>
                  <MapaCombate mapa={combate.mapa} />
                </Mapa>
                {atrapado ? <Boton titulo="A dónde ir si te liberas" variante="secundario" onPress={() => setMoviendo(true)} /> : null}
                <MoverPJ mapa={combate.mapa} visible={moviendo} onCerrar={() => setMoviendo(false)} />
              </>
            ) : null}
            {combate.luchadores.map((l) => (
              <Luchador key={l.nombre} l={l} />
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
          </JuntoAlMapa>
        </View>
      ) : null}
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
      {l.vida ? <BarraRecurso etiqueta="Vida" actual={l.vida.actual} maximo={l.vida.max} color={paleta.vida} /> : null}
      {l.chakra ? <BarraRecurso etiqueta="Chakra" actual={l.chakra.actual} maximo={l.chakra.max} color={paleta.chakra} /> : null}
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
  contenedor: { borderBottomWidth: 1 },
  barra: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: espacio.s, paddingHorizontal: espacio.l, paddingVertical: espacio.s },
  titulo: { fontFamily: fuentes.titulo, fontSize: 14, flex: 1 },
  plegable: { maxHeight: 480 },
  cuerpo: { gap: espacio.m, paddingHorizontal: espacio.l, paddingBottom: espacio.m },
  bloque: { gap: espacio.xs, padding: espacio.m, borderWidth: 1, borderRadius: radio.s },
  subtitulo: { fontSize: 15, fontWeight: '700' },
});
