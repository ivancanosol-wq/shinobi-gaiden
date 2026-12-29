import { StyleSheet, Text, View } from 'react-native';

import { NOMBRE_SENSEI } from '@/components/guia-ninja';
import { useTema } from '@/components/tema';
import { espacio, fuentes, radio } from '@/theme';

/** Trozos del texto: lo que va entre « » es lo que hay que escribir, si lo pide justo antes, o un botón. */
export function trozosDelSensei(texto: string): { texto: string; clase: 'normal' | 'escribir' | 'boton' }[] {
  let antes = '';
  return texto
    .split(/(«[^»]*»)/)
    .filter(Boolean)
    .map((t) => {
      const clase = !t.startsWith('«') ? 'normal' : /\bescr[ií]be(lo)?\b[^.«»]*$/i.test(antes) ? 'escribir' : 'boton';
      antes = t;
      return { texto: t, clase };
    });
}

/**
 * Lo que dice Claude sensei en la lección de la academia (Ivan, 27-12-2026): con su letrero de tutorial, y lo que
 * hay que escribir en otro color. Se usa en el chat y en la ventana que abre el turno. Cuando ya da paso al
 * examen, sin letrero.
 */
export function TextoSensei({ children }: { children: string }) {
  const { paleta, texto } = useTema();
  return (
    <>
      <View style={styles.cabecera}>
        <Text style={[styles.nombre, { color: paleta.acentoTinta }]}>{NOMBRE_SENSEI}</Text>
        {/examen de graduación/i.test(children) ? null : (
          <View style={[styles.letrero, { borderColor: paleta.sello }]}>
            <Text style={[styles.letreroTexto, { color: paleta.sello }]}>TUTORIAL</Text>
          </View>
        )}
      </View>
      <Text style={texto.cuerpo}>
        {trozosDelSensei(children).map((t, i) => (
          <Text key={i} style={t.clase === 'escribir' ? { color: paleta.sello, fontWeight: '700' } : t.clase === 'boton' ? { fontWeight: '700' } : undefined}>
            {t.texto}
          </Text>
        ))}
      </Text>
    </>
  );
}

const styles = StyleSheet.create({
  cabecera: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: espacio.s, marginBottom: espacio.xs },
  nombre: { fontFamily: fuentes.titulo, fontSize: 14 },
  letrero: { borderWidth: 1.5, borderRadius: radio.s, paddingHorizontal: espacio.s, paddingVertical: 1 },
  letreroTexto: { fontSize: 11, fontWeight: '700', letterSpacing: 1 },
});
