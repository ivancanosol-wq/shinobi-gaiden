import { StyleSheet, Text, View } from 'react-native';

import type { EstadoPartida } from '@/api/tipos';
import { AvatarConRango } from '@/components/adorno-rango';
import { BarraBingo } from '@/components/barra-bingo';
import { BarraRecurso } from '@/components/barra-recurso';
import { useTema } from '@/components/tema';
import { adornoDe } from '@/rangos';
import { espacio, fuentes } from '@/theme';

/** Cabecera de la sesión (app.md 4): avatar en medallón, nombre y barras de Vida y Chakra. */
export function CabeceraSesion({ estado }: { estado: EstadoPartida | undefined }) {
  const { paleta, rango } = useTema();
  const b = estado?.barras;
  return (
    <View style={[styles.cabecera, { backgroundColor: paleta.superficie, borderBottomColor: paleta.borde }]}>
      {/* Con el marco del rango, el medallón encoge un poco para no quitar sitio al chat. */}
      <AvatarConRango url={estado?.avatarUrl} tamano={adornoDe(rango) ? 52 : 64} />
      <View style={styles.barras}>
        {estado?.nombrePJ ? (
          <Text style={[styles.nombre, { color: paleta.texto }]} numberOfLines={1}>
            {estado.nombrePJ}
          </Text>
        ) : null}
        <BarraRecurso etiqueta="Vida" actual={b?.vida ?? 0} maximo={b?.vidaMax ?? 0} color={paleta.vida} />
        <BarraRecurso etiqueta="Chakra" actual={b?.chakra ?? 0} maximo={b?.chakraMax ?? 0} color={paleta.chakra} />
      </View>
    </View>
  );
}

/** Pie de la sesión con la barra de Bingo, sobre una tira de papel. */
export function PieSesion({ bingo }: { bingo: number }) {
  const { paleta } = useTema();
  return (
    <View style={[styles.pie, { backgroundColor: paleta.superficie, borderTopColor: paleta.borde }]}>
      <BarraBingo valor={bingo} />
    </View>
  );
}

const styles = StyleSheet.create({
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.l,
    paddingHorizontal: espacio.l,
    paddingVertical: espacio.m,
    borderBottomWidth: 1,
  },
  barras: { flex: 1, gap: 6 },
  nombre: { fontFamily: fuentes.titulo, fontSize: 16 },
  pie: { paddingHorizontal: espacio.l, paddingTop: espacio.s, paddingBottom: espacio.l, borderTopWidth: 1 },
});
