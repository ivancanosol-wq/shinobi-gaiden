import { useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useMoverPJ } from '@/api/consultas';
import type { MapaPanel } from '@/api/tipos';
import { desnivel } from '@shinobi/motor';
import { Boton } from '@/components/boton';
import { BotonAtras } from '@/components/boton-atras';
import { JuntoAlMapa, Mapa, useLadoDelMapa } from '@/components/junto-al-mapa';
import { MapaCombate, alcanceDe, avisoDeLava, rutaHasta } from '@/components/mapa-combate';
import { useTema } from '@/components/tema';
import { espacio, fuentes } from '@/theme';

/**
 * Mover a tu PJ tocando el mapa (decisión de Ivan, 20-12-2026): a pantalla completa, con
 * tu alcance de este turno marcado (Velocidad/2 por segundo, los segundos que te quedan);
 * si no llega, el destino se queda donde se acaban los metros. Desde el 22-12-2026 dibuja la
 * ruta: los obstáculos se trepan o se rodean y se puede quedar encima (Ivan). Lo comprueba y lo hace el motor, sin IA,
 * y el narrador lo recibe ya hecho.
 */
export function MoverPJ({ mapa, visible, onCerrar }: { mapa: MapaPanel; visible: boolean; onCerrar: () => void }) {
  const { paleta, texto } = useTema();
  const margen = useSafeAreaInsets();
  const lado = useLadoDelMapa(margen.top + margen.bottom + CABECERA + 2 * espacio.l);
  const [elegido, setElegido] = useState<ReturnType<typeof rutaHasta>>(null);
  const destino = elegido?.destino ?? null;
  const mover = useMoverPJ();
  const tu = mapa.tu;
  const alcance = alcanceDe(mapa);
  const metros = elegido?.ruta.metros ?? 0;
  const { sube, baja } = elegido ? desnivel(elegido.ruta) : { sube: 0, baja: 0 };
  const segundos = tu && destino ? Math.max(1, Math.ceil(metros / tu.porSegundo - 1e-9)) : 0;
  const cerrar = () => {
    setElegido(null);
    mover.reset();
    onCerrar();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={cerrar}>
      <View style={[styles.pantalla, { backgroundColor: paleta.fondo, paddingTop: margen.top, paddingBottom: margen.bottom }]}>
        <View style={[styles.cabecera, { backgroundColor: paleta.cabecera }]}>
          <BotonAtras color={paleta.cabeceraTexto} onPress={cerrar} />
          <Text style={[styles.titulo, { color: paleta.cabeceraTexto }]}>Moverte</Text>
        </View>
        <JuntoAlMapa lado={lado} style={styles.cuerpo}>
          <Text style={texto.cuerpo}>
            {tu?.motivo && tu.liberable && alcance > 0
              ? `${tu.motivo} Si intentas liberarte, elige a dónde irás si lo consigues (hasta ${Math.round(alcance * 10) / 10} m); si no te liberas, te quedas donde estás.${tu.destino ? ` Ya elegiste (${tu.destino.x}, ${tu.destino.y}).` : ''}`
              : tu?.motivo
              ? tu.motivo
              : alcance > 0
                ? `Toca dónde quieres ir; si tocas un árbol, una roca o un muro, te subes encima. Lo que hay en medio se trepa o se rodea, lo más corto. Este turno llegas a ${Math.round(alcance * 10) / 10} m (${tu!.porSegundo} m por segundo, te quedan ${tu!.segundos} s).`
                : 'Ya has usado los 3 segundos de movimiento de este turno.'}
          </Text>
          <Mapa>
            <MapaCombate mapa={mapa} destino={destino} ruta={elegido?.ruta} onToque={alcance > 0 ? (p) => setElegido(rutaHasta(mapa, p)) : undefined} />
          </Mapa>
          {destino ? (
            <Text style={[texto.cuerpo, { textAlign: 'center' }]}>
              {Math.round(metros * 10) / 10} m en {segundos} s
              {sube ? `, trepas ${sube} m` : ''}
              {baja ? `, bajas ${baja} m` : ''}
              {elegido?.apoyo ? `. ${elegido.apoyo}` : ''}
              {elegido && !elegido.llega ? '. No llegas más lejos este turno' : ''}.{avisoDeLava(mapa, elegido?.ruta)}
            </Text>
          ) : null}
          {mover.error ? <Text style={[texto.cuerpo, { color: paleta.sello }]}>{mover.error.message}</Text> : null}
          <Boton
            titulo={tu?.liberable ? 'Ir aquí si me libero' : 'Moverme aquí'}
            bloqueado={!destino}
            motivoBloqueo={alcance > 0 ? 'Toca un punto del mapa.' : undefined}
            cargando={mover.isPending}
            onPress={() => destino && mover.mutate(destino, { onSuccess: cerrar })}
          />
          <Boton titulo="Cancelar" variante="secundario" onPress={cerrar} />
        </JuntoAlMapa>
      </View>
    </Modal>
  );
}

/** Alto de la cabecera. */
const CABECERA = 60;

const styles = StyleSheet.create({
  pantalla: { flex: 1 },
  cabecera: { minHeight: CABECERA, flexDirection: 'row', alignItems: 'center', gap: espacio.m, paddingHorizontal: espacio.l, paddingVertical: espacio.m },
  titulo: { fontFamily: fuentes.titulo, fontSize: 20 },
  cuerpo: { gap: espacio.m, padding: espacio.l },
});
