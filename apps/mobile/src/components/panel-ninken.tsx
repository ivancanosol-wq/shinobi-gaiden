import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useGuardarNinken } from '@/api/consultas';
import type { FichaPJ, NinkenPedido, NinkenPJ } from '@/api/tipos';
import { Boton } from '@/components/boton';
import { Dato, TarjetaAtributo } from '@/components/ficha-partes';
import { Opcion } from '@/components/opcion';
import { Campo } from '@/components/formulario-datos';
import { Panel } from '@/components/panel';
import { useTema } from '@/components/tema';
import { espacio } from '@/theme';

/**
 * La ficha de cada Ninken de un Inuzuka (Ivan, 24-12-2026). Sus números salen de los del PJ y suben con él: aquí
 * solo se cambian su nombre y su aspecto, y se suman los que críe con Ninken Ikusei.
 */
export function PanelNinken({ ninken }: { ninken: NonNullable<FichaPJ['ninken']> }) {
  const { paleta, texto } = useTema();
  const guardar = useGuardarNinken();
  /** Mientras se edita, todos con los cambios a medias. */
  const [editando, setEditando] = useState<NinkenPedido[] | null>(null);
  const lista = ninken.lista.map(({ nombre, aspecto, alfa }) => ({ nombre, aspecto, ...(alfa ? { alfa } : {}) }));
  /** La mejora del Alfa se elige una vez; luego solo cambian su nombre y su descripción. */
  const elegida = ninken.lista.some((n) => n.alfa);

  if (editando)
    return (
      <Panel titulo={ninken.lista.length > 1 ? 'Tus Ninken' : 'Tu Ninken'}>
        {editando.map((n, i) => {
          const poner = (cambio: Partial<NinkenPedido>) => setEditando(editando.map((x, j) => (j === i ? { ...x, ...cambio } : x)));
          return (
            <View key={i} style={styles.bloque}>
              <Campo etiqueta="Nombre" valor={n.nombre} onChange={(nombre) => poner({ nombre })} ejemplo="Kuro" />
              <Campo etiqueta="Cómo es (opcional)" valor={n.aspecto} onChange={(aspecto) => poner({ aspecto })} ejemplo="Perro negro y grande, con una oreja rota" />
              {ninken.alfas && !elegida && !editando.some((x, j) => j !== i && x.alfa) ? (
                <>
                  <Text style={texto.subtitulo}>Mejora de Alfa</Text>
                  <Text style={texto.suave}>Ōkami No Alfa le da una sola, para siempre. Al guardar ya no se cambia.</Text>
                  {ninken.alfas.map((a) => (
                    <Opcion key={a.mejora} titulo={a.nombre} detalle={a.efecto} elegida={n.alfa?.mejora === a.mejora} onPress={() => poner({ alfa: n.alfa?.mejora === a.mejora ? undefined : { nombre: '', descripcion: '', ...n.alfa, mejora: a.mejora } })} />
                  ))}
                </>
              ) : null}
              {n.alfa ? (
                <>
                  <Campo etiqueta="Nombre de su mejora" valor={n.alfa.nombre} onChange={(nombre) => poner({ alfa: { ...n.alfa!, nombre } })} ejemplo="Colmillo de lobo gris" />
                  <Campo etiqueta="Cómo es su mejora (opcional)" valor={n.alfa.descripcion} onChange={(descripcion) => poner({ alfa: { ...n.alfa!, descripcion } })} ejemplo="Muerde y no suelta" />
                </>
              ) : null}
            </View>
          );
        })}
        {guardar.error ? <Text style={[texto.cuerpo, { color: paleta.error }]}>{guardar.error.message}</Text> : null}
        <View style={styles.bloque}>
          <Boton titulo="Guardar" cargando={guardar.isPending} bloqueado={editando.some((n) => !n.nombre.trim())} onPress={() => guardar.mutate(editando, { onSuccess: () => setEditando(null) })} />
          <Boton
            titulo="Cancelar"
            variante="secundario"
            onPress={() => {
              guardar.reset();
              setEditando(null);
            }}
          />
        </View>
      </Panel>
    );

  return (
    <Panel titulo={ninken.lista.length > 1 ? 'Tus Ninken' : 'Tu Ninken'}>
      {ninken.lista.map((n) => (
        <UnNinken key={n.nombre} ninken={n} efecto={ninken.alfas?.find((a) => a.mejora === n.alfa?.mejora)?.efecto} />
      ))}
      <Text style={texto.suave}>Lucha a tu lado desde que empieza el combate, con su propia acción. Sus números suben contigo.</Text>
      <View style={styles.bloque}>
        <Boton titulo={ninken.alfas && !elegida ? 'Elegir la mejora de tu Alfa' : 'Cambiar nombre o aspecto'} variante="secundario" onPress={() => setEditando(lista)} />
        {ninken.lista.length < ninken.maximo ? (
          <Boton titulo="Criar otro Ninken" variante="secundario" onPress={() => setEditando([...lista, { nombre: '', aspecto: '' }])} />
        ) : null}
      </View>
    </Panel>
  );
}

/** Lo que hace según su tamaño (objetos.md): al crecer se suman (Ivan, 26-12-2026). */
const ACCIONES = {
  pequeño: 'Golpe Rápido y Esquiva',
  mediano: 'Golpe Rápido, Golpe Fuerte, Esquiva y Choque',
  grande: 'Golpe Rápido, Golpe Fuerte, Agarre, Esquiva, Choque y Bloqueo',
};

function UnNinken({ ninken: n, efecto }: { ninken: NinkenPJ; efecto?: string }) {
  const { texto } = useTema();
  return (
    <View style={styles.bloque}>
      <Text style={texto.subtitulo}>{n.nombre}</Text>
      {n.aspecto ? <Text style={texto.cuerpo}>{n.aspecto}</Text> : null}
      {n.tamano ? <Text style={texto.suave}>{`Tamaño ${n.tamano}: ${ACCIONES[n.tamano]}.`}</Text> : null}
      {n.alfa ? <Text style={texto.cuerpo}>{`Alfa · ${n.alfa.nombre}${efecto ? `: ${efecto}` : ''}.${n.alfa.descripcion ? ` ${n.alfa.descripcion}` : ''}`}</Text> : null}
      <View style={styles.atributos}>
        <TarjetaAtributo sigla="FUE" nombre="Fuerza" valor={n.atributos.FUE} />
        <TarjetaAtributo sigla="DES" nombre="Destreza" valor={n.atributos.DES} />
        <TarjetaAtributo sigla="CCK" nombre="Control de Chakra" valor={n.atributos.CCK} />
        <TarjetaAtributo sigla="INT" nombre="Inteligencia" valor={n.atributos.INT} />
      </View>
      <Dato etiqueta="Vida" valor={n.vidaMax} />
      <Dato etiqueta="Chakra" valor={n.chakraMax} />
      <Dato etiqueta="Salud" valor={n.cuerpo.salud} />
      <Dato etiqueta="Velocidad" valor={n.cuerpo.velocidad} />
      <Dato etiqueta="Tenketsu" valor={n.cuerpo.tenketsu} />
      <Dato etiqueta="Sigilo" valor={n.cuerpo.sigilo} />
    </View>
  );
}

const styles = StyleSheet.create({
  bloque: { gap: espacio.s, marginVertical: espacio.s },
  atributos: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s },
});
