import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ALDEAS, EmblemaComun, LISTA_ALDEAS, SimboloAldea } from '@/aldeas';
import { CabeceraSesion, PieSesion } from '@/components/cabecera-sesion';
import { Panel } from '@/components/panel';
import { EncabezadoPJ } from '@/components/encabezado-pj';
import { Losa, Mosaico } from '@/components/mosaico';
import { Boton } from '@/components/boton';
import { useTema } from '@/components/tema';
import { adornoDe, LISTA_RANGOS, nombreDeRango } from '@/rangos';
import { espacio, fuentes, paletas, radio, type IdTema } from '@/theme';

/**
 * Prueba de temas (solo para desarrollo; se abre con una pulsación larga en
 * el emblema del inicio). Elige una aldea y mira cómo quedan los elementos.
 */
export default function Temas() {
  const { tema, paleta, texto, setPrueba, renegado, setPruebaRenegado, rango, setPruebaRango } = useTema();
  const opciones: IdTema[] = ['COMUN', ...LISTA_ALDEAS];
  const datos = tema === 'COMUN' ? null : ALDEAS[tema];
  return (
    <ScrollView contentContainerStyle={styles.contenedor}>
      <View style={styles.selector}>
        {opciones.map((id) => {
          const p = paletas[id];
          const activo = id === tema;
          return (
            <Pressable
              key={id}
              onPress={() => setPrueba(id)}
              accessibilityRole="button"
              accessibilityState={{ selected: activo }}
              accessibilityLabel={id === 'COMUN' ? 'Común' : ALDEAS[id].nombre}
              style={[
                styles.chip,
                { backgroundColor: p.superficie, borderColor: activo ? p.acento : p.borde },
                activo && { borderWidth: 3 },
              ]}
            >
              {id === 'COMUN' ? (
                <EmblemaComun tamano={30} tinta={p.texto} sello={p.sello} papel={p.superficie} />
              ) : (
                <SimboloAldea aldea={id} tamano={30} color={p.simbolo} />
              )}
              <Text style={[styles.chipTexto, { color: p.texto }]}>
                {id === 'COMUN' ? 'Común' : ALDEAS[id].nombre}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {tema !== 'COMUN' ? (
        <Boton
          titulo={renegado ? 'Volver a la aldea' : 'Probar como renegado'}
          variante="secundario"
          onPress={() => setPruebaRenegado(!renegado)}
        />
      ) : null}

      {/* Adornos de cada rango (src/rangos.ts). */}
      <View style={styles.selector}>
        {LISTA_RANGOS.map((r) => (
          <Pressable
            key={r}
            onPress={() => setPruebaRango(r)}
            accessibilityRole="button"
            accessibilityState={{ selected: r === rango }}
            style={[styles.chip, { backgroundColor: paleta.superficie, borderColor: adornoDe(r)?.metal[1] ?? paleta.borde }, r === rango && { borderWidth: 3 }]}
          >
            <Text style={[styles.chipTexto, { color: paleta.texto, textAlign: 'center' }]}>{nombreDeRango(r, null, false)}</Text>
          </Pressable>
        ))}
      </View>
      <EncabezadoPJ nombre="Hikaru Nara" avatarUrl={null} />
      <Mosaico>
        <Losa titulo="Ficha de personaje" icono="ficha" />
        <Losa titulo="Tienda" icono="tienda" bloqueado motivoBloqueo="Cerrada mientras tengas una misión a medias." />
      </Mosaico>

      <View style={[styles.tarjeta, { backgroundColor: paleta.superficie, borderColor: paleta.borde }]}>
        {datos ? (
          <SimboloAldea aldea={datos.id} tamano={64} color={paleta.simbolo} tachado={renegado} colorTachado={paleta.sello} />
        ) : (
          <EmblemaComun tamano={64} tinta={paleta.texto} sello={paleta.sello} papel={paleta.superficie} />
        )}
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[styles.nombre, { color: paleta.texto }]}>
            {datos ? (renegado ? `Renegado de ${datos.nombre}` : datos.nombreCompleto) : 'Pergamino'}
          </Text>
          <Text style={texto.suave}>
            {datos ? `${datos.pais} · ${datos.kage}` : 'Inicio, login y PJ sin aldea'}
          </Text>
          {datos ? <Text style={[texto.suave, { fontStyle: 'italic' }]}>{datos.lema}</Text> : null}
        </View>
      </View>

      <Boton titulo="Entrar a la sesión" onPress={() => {}} />
      <Boton titulo="Ficha de personaje" variante="secundario" onPress={() => {}} />
      <Boton
        titulo="Tienda"
        variante="secundario"
        bloqueado
        motivoBloqueo="Cerrada mientras tengas una misión a medias."
      />

      <View style={[styles.sesion, { borderColor: paleta.borde }]}>
        <CabeceraSesion
          estado={{
            nombrePJ: 'Hikaru',
            avatarUrl: null,
            barras: { vida: 34, vidaMax: 40, chakra: 18, chakraMax: 30, bingo: 35 },
          } as never}
        />
        <View style={{ padding: espacio.m, gap: espacio.m }}>
      <View
        style={[
          styles.burbuja,
          { backgroundColor: paleta.superficie, borderColor: paleta.borde, borderLeftColor: paleta.acento },
        ]}
      >
        <Text style={texto.cuerpo}>
          La niebla de la mañana cubre el campo de entrenamiento. Tu sensei te espera junto a los
          troncos, con los brazos cruzados.
        </Text>
      </View>
      <View
        style={[
          styles.burbuja,
          styles.propia,
          { backgroundColor: paleta.superficieAlta, borderColor: paleta.borde },
        ]}
      >
        <Text style={texto.cuerpo}>Me acerco y hago una reverencia.</Text>
      </View>
        </View>
        <PieSesion bingo={35} />
      </View>

      <Panel titulo="Ficha de personaje">
        <Text style={texto.cuerpo}>Nivel 1 · Genin · Clan Nara</Text>
        <Text style={texto.suave}>Así quedan las tarjetas de la ficha, los ajustes y el resto.</Text>
      </Panel>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenedor: { padding: espacio.l, gap: espacio.m },
  selector: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s, justifyContent: 'center' },
  chip: {
    width: 100,
    paddingVertical: espacio.s,
    alignItems: 'center',
    gap: 4,
    borderWidth: 1.5,
    borderRadius: radio.m,
  },
  chipTexto: { fontFamily: fuentes.titulo, fontSize: 13 },
  tarjeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacio.l,
    padding: espacio.l,
    borderWidth: 1,
    borderRadius: radio.m,
  },
  sesion: { borderWidth: 1, borderRadius: radio.m, overflow: 'hidden' },
  nombre: { fontFamily: fuentes.titulo, fontSize: 20 },
  burbuja: {
    padding: espacio.m,
    borderRadius: radio.m,
    borderWidth: 1,
    borderLeftWidth: 4,
    maxWidth: '88%',
  },
  propia: { alignSelf: 'flex-end', borderLeftWidth: 1 },
});
