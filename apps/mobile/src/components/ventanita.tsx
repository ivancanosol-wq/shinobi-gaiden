import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAltoTeclado } from '@/components/chat';
import { botonesDeLaApp } from '@/components/escritorio';
import { JuntoAlMapa, useLadoDelMapa } from '@/components/junto-al-mapa';
import { useTema } from '@/components/tema';
import { espacio, fuentes, radio } from '@/theme';

/** Grosor del marco. */
const BORDE = 2;

/** Ventana pequeña sobre el chat, con lo que ha escrito el jugador a la vista. Cerrarla (Ivan, 23-12-2026) devuelve al chat sin enviar nada. */
export function Ventanita({ titulo, escrito, onAtras, onCerrar, children }: { titulo: string; escrito?: string; onAtras?: () => void; onCerrar?: () => void; children: ReactNode }) {
  const { paleta, texto } = useTema();
  const margen = useSafeAreaInsets();
  const teclado = useAltoTeclado();
  const arriba = Math.max(espacio.m + margen.top, botonesDeLaApp().alto);
  const abajo = espacio.m + margen.bottom + teclado;
  const lado = useLadoDelMapa(arriba + abajo + 2 * espacio.l + 2 * BORDE);
  return (
    <Modal visible transparent animationType="none" onRequestClose={onAtras}>
      <View style={[styles.velo, { paddingTop: arriba, paddingBottom: abajo }]}>
        <View style={[styles.ventanita, lado === null && { width: '100%' }, { backgroundColor: paleta.fondo, borderColor: paleta.borde }]}>
          <JuntoAlMapa
            lado={lado}
            style={styles.cuerpo}
            cabecera={
              <>
                <View style={styles.cabecera}>
                  <Text style={[styles.apartado, { color: paleta.texto }]}>{titulo}</Text>
                  {onCerrar ? (
                    <Pressable onPress={onCerrar} accessibilityRole="button" accessibilityLabel="Cerrar la ventana" hitSlop={8} style={({ pressed }) => [styles.cerrar, { borderColor: paleta.borde, backgroundColor: paleta.superficie, opacity: pressed ? 0.6 : 1 }]}>
                      <Text style={texto.cuerpo}>✕ Cerrar</Text>
                    </Pressable>
                  ) : null}
                </View>
                {escrito ? (
                  <Text style={[texto.suave, { fontStyle: 'italic' }]} numberOfLines={2}>
                    «{escrito}»
                  </Text>
                ) : null}
              </>
            }
          >
            {children}
          </JuntoAlMapa>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  cuerpo: { gap: espacio.m, padding: espacio.l },
  cabecera: { flexDirection: 'row', alignItems: 'flex-start', gap: espacio.m },
  apartado: { flex: 1, fontFamily: fuentes.titulo, fontSize: 17 },
  cerrar: { minHeight: 36, justifyContent: 'center', paddingHorizontal: espacio.m, borderWidth: 1, borderRadius: radio.s },
  velo: { flex: 1, justifyContent: 'center', paddingHorizontal: espacio.m, backgroundColor: 'rgba(0,0,0,0.55)' },
  ventanita: { maxHeight: '100%', maxWidth: '100%', alignSelf: 'center', borderWidth: BORDE, borderRadius: radio.s, overflow: 'hidden' },
});
