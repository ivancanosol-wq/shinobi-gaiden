import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { puente } from '@/components/escritorio';
import { Panel } from '@/components/panel';
import { useTema } from '@/components/tema';
import { espacio, radio } from '@/theme';

/**
 * Ajustes (solo app de escritorio, Ivan 7-12-2026): pantalla completa o modo
 * ventana. La app lo recuerda para la próxima vez. F11 y Esc también sirven.
 */
export function AjustePantalla() {
  const { paleta, texto } = useTema();
  const [completa, setCompleta] = useState<boolean | null>(null);
  const p = puente();

  useEffect(() => {
    puente()?.pantallaCompleta().then(setCompleta).catch(() => setCompleta(null));
  }, []);

  if (!p || completa === null) return null;

  const elegir = (activa: boolean) => {
    setCompleta(activa);
    p.ponerPantallaCompleta(activa).catch(() => {});
  };

  return (
    <Panel titulo="Pantalla">
      <View style={styles.fila}>
        {[
          { activa: true, nombre: 'Pantalla completa' },
          { activa: false, nombre: 'Modo ventana' },
        ].map((o) => {
          const elegida = completa === o.activa;
          return (
            <Pressable
              key={o.nombre}
              onPress={() => elegir(o.activa)}
              accessibilityRole="radio"
              accessibilityState={{ checked: elegida }}
              style={[
                styles.opcion,
                { backgroundColor: paleta.superficieAlta, borderColor: elegida ? paleta.acento : paleta.borde },
                elegida && styles.elegida,
              ]}
            >
              <Text style={texto.cuerpo}>{o.nombre}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={texto.suave}>La app lo recuerda al abrirla. También puedes usar F11 para cambiar y Esc para salir de pantalla completa.</Text>
    </Panel>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', gap: espacio.s },
  opcion: { flex: 1, padding: espacio.m, borderRadius: radio.m, borderWidth: 1, alignItems: 'center' },
  elegida: { borderWidth: 3 },
});
