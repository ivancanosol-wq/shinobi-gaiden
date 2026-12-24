import { Image } from 'expo-image';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import type { DatosFormulario } from '@/api/tipos';
import { Boton } from '@/components/boton';
import { useTema } from '@/components/tema';
import { espacio, radio } from '@/theme';

/**
 * Datos básicos, personalidad y retrato del PJ (normas 5.1) en un formulario.
 * Con esto, Claude escribe el perfil en una sola llamada al crear la ficha.
 */

export const DATOS_VACIOS: DatosFormulario = {
  nombre: '',
  apodo: '',
  edad: 14,
  estacionCumple: '',
  sexoGenero: '',
  estatura: '',
  peso: '',
  personalidad: '',
  apariencia: '',
  imagen: null,
};

/** Lo que falta para poder crear la ficha (lo mismo que comprueba el backend). */
export function faltaEnDatos(d: DatosFormulario, clan = ''): string | null {
  if (!d.nombre.trim()) return 'Escribe su nombre.';
  if (!Number.isInteger(d.edad) || d.edad < 14) return 'La edad mínima es 14.';
  if (!d.estacionCumple) return 'Elige la estación de su cumpleaños.';
  if (!d.sexoGenero.trim()) return 'Escribe su sexo o identidad de género.';
  if (!d.estatura.trim() || !d.peso.trim()) return 'Escribe su estatura y su peso.';
  if (d.personalidad.trim().length < 3) return 'Escribe un par de rasgos de su personalidad.';
  if (/inuzuka/i.test(clan) && !d.ninken?.nombre.trim()) return 'Ponle nombre a tu Ninken.';
  return null;
}

const ESTACIONES = ['Primavera', 'Verano', 'Otoño', 'Invierno'];

export function FormularioDatos({
  datos,
  cambiar,
  clan,
}: {
  datos: DatosFormulario;
  cambiar: (d: DatosFormulario) => void;
  /** El apellido del PJ es el de su clan: no se escribe. */
  clan: string;
}) {
  const { paleta, texto } = useTema();
  const [errorImagen, setErrorImagen] = useState<string | null>(null);
  const poner = <K extends keyof DatosFormulario>(k: K, v: DatosFormulario[K]) => cambiar({ ...datos, [k]: v });

  const elegirImagen = async () => {
    setErrorImagen(null);
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1] });
    if (r.canceled || !r.assets[0]) return;
    try {
      // Se reduce a 512 px para que pese poco (el backend admite unos 400 KB).
      const imagen = await ImageManipulator.manipulate(r.assets[0].uri).resize({ width: 512 }).renderAsync();
      const guardada = await imagen.saveAsync({ base64: true, compress: 0.7, format: SaveFormat.JPEG });
      if (!guardada.base64) throw new Error('sin datos');
      poner('imagen', { tipo: 'image/jpeg', base64: guardada.base64 });
    } catch {
      setErrorImagen('No se ha podido leer la imagen. Prueba con otra.');
    }
  };

  return (
    <View style={styles.contenedor}>
      <View style={styles.campo}>
        <Text style={texto.suave}>Nombre (el apellido es el de tu clan)</Text>
        <View style={styles.fila}>
          <TextInput
            style={[styles.input, { flex: 1, backgroundColor: paleta.superficie, borderColor: paleta.borde, color: paleta.texto }]}
            value={datos.nombre}
            onChangeText={(v) => poner('nombre', v)}
            placeholder="Ren"
            placeholderTextColor={paleta.textoSuave}
            maxLength={40}
            accessibilityLabel="Nombre"
          />
          {clan ? (
            <View style={[styles.input, styles.apellido, { borderColor: paleta.borde }]} accessibilityLabel={`Apellido: ${clan}`}>
              <Text style={texto.cuerpo}>{clan}</Text>
            </View>
          ) : null}
        </View>
      </View>
      <Campo etiqueta="Apodo (opcional)" valor={datos.apodo} onChange={(v) => poner('apodo', v)} />
      <Campo
        etiqueta="Edad (mínimo 14)"
        valor={datos.edad ? String(datos.edad) : ''}
        onChange={(v) => poner('edad', Number(v.replace(/\D/g, '')) || 0)}
        numerico
      />
      <Text style={texto.suave}>Estación de cumpleaños</Text>
      <View style={styles.fila}>
        {ESTACIONES.map((e) => (
          <Pressable
            key={e}
            onPress={() => poner('estacionCumple', e)}
            accessibilityRole="radio"
            accessibilityState={{ selected: datos.estacionCumple === e }}
            style={[
              styles.chip,
              { borderColor: datos.estacionCumple === e ? paleta.acento : paleta.borde, backgroundColor: paleta.superficie },
              datos.estacionCumple === e && { borderWidth: 2 },
            ]}
          >
            <Text style={texto.cuerpo}>{e}</Text>
          </Pressable>
        ))}
      </View>
      <Campo etiqueta="Sexo o identidad de género" valor={datos.sexoGenero} onChange={(v) => poner('sexoGenero', v)} />
      <View style={styles.fila}>
        <View style={{ flex: 1 }}>
          <Campo etiqueta="Estatura" valor={datos.estatura} onChange={(v) => poner('estatura', v)} ejemplo="1,65 m" />
        </View>
        <View style={{ flex: 1 }}>
          <Campo etiqueta="Peso" valor={datos.peso} onChange={(v) => poner('peso', v)} ejemplo="55 kg" />
        </View>
      </View>
      <Campo
        etiqueta="Un par de rasgos de su personalidad"
        valor={datos.personalidad}
        onChange={(v) => poner('personalidad', v)}
        ejemplo="Orgullosa, leal con los suyos, no soporta perder"
        multilinea
      />
      <Campo
        etiqueta="Cómo es por fuera (opcional)"
        valor={datos.apariencia}
        onChange={(v) => poner('apariencia', v)}
        ejemplo="Pelo corto y rojo, una cicatriz en la ceja"
        multilinea
      />

      {/inuzuka/i.test(clan) ? (
        <>
          <Text style={texto.subtitulo}>Tu Ninken</Text>
          <Text style={texto.suave}>Tu compañero canino lucha a tu lado desde el primer día. Tiene su propia ficha y sube de nivel contigo.</Text>
          <Campo etiqueta="Nombre de tu Ninken" valor={datos.ninken?.nombre ?? ''} onChange={(v) => poner('ninken', { aspecto: '', ...datos.ninken, nombre: v })} ejemplo="Kuro" />
          <Campo
            etiqueta="Cómo es (opcional)"
            valor={datos.ninken?.aspecto ?? ''}
            onChange={(v) => poner('ninken', { nombre: '', ...datos.ninken, aspecto: v })}
            ejemplo="Perro negro y grande, con una oreja rota"
          />
        </>
      ) : null}

      <Text style={texto.subtitulo}>Retrato</Text>
      <Text style={texto.suave}>
        Sube tu propia imagen o deja que Claude haga un retrato sencillo con lo que hayas contado.
      </Text>
      {datos.imagen ? (
        <View style={styles.fila}>
          <Image
            source={{ uri: `data:${datos.imagen.tipo};base64,${datos.imagen.base64}` }}
            style={[styles.retrato, { borderColor: paleta.borde }]}
            contentFit="cover"
          />
          <View style={{ flex: 1, gap: espacio.s }}>
            <Boton titulo="Cambiar la imagen" variante="secundario" onPress={elegirImagen} />
            <Boton titulo="Que lo haga Claude" variante="secundario" onPress={() => poner('imagen', null)} />
          </View>
        </View>
      ) : (
        <>
          <Text style={texto.cuerpo}>Lo hará Claude.</Text>
          <Boton titulo="Subir mi imagen" variante="secundario" onPress={elegirImagen} />
        </>
      )}
      {errorImagen ? <Text style={{ color: paleta.error }}>{errorImagen}</Text> : null}
    </View>
  );
}

export function Campo({
  etiqueta,
  valor,
  onChange,
  ejemplo,
  numerico,
  multilinea,
}: {
  etiqueta: string;
  valor: string;
  onChange: (v: string) => void;
  ejemplo?: string;
  numerico?: boolean;
  multilinea?: boolean;
}) {
  const { paleta, texto } = useTema();
  return (
    <View style={styles.campo}>
      <Text style={texto.suave}>{etiqueta}</Text>
      <TextInput
        style={[
          styles.input,
          { backgroundColor: paleta.superficie, borderColor: paleta.borde, color: paleta.texto },
          multilinea && styles.multilinea,
        ]}
        value={valor}
        onChangeText={onChange}
        placeholder={ejemplo}
        placeholderTextColor={paleta.textoSuave}
        keyboardType={numerico ? 'number-pad' : 'default'}
        multiline={multilinea}
        maxLength={multilinea ? 400 : 80}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { gap: espacio.m },
  campo: { gap: espacio.xs },
  input: { minHeight: 48, paddingHorizontal: espacio.m, borderRadius: radio.m, borderWidth: 1, fontSize: 16 },
  multilinea: { minHeight: 80, paddingTop: espacio.s, textAlignVertical: 'top' },
  fila: { flexDirection: 'row', gap: espacio.s, flexWrap: 'wrap', alignItems: 'center' },
  chip: { paddingHorizontal: espacio.m, paddingVertical: espacio.s, borderRadius: radio.redondo, borderWidth: 1 },
  apellido: { justifyContent: 'center', borderStyle: 'dashed', opacity: 0.85 },
  retrato: { width: 96, height: 96, borderRadius: radio.m, borderWidth: 1 },
});
