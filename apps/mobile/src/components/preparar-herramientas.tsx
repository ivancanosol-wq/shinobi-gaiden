import { parDe, partesDeArma, seAta } from '@shinobi/motor';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useOpcionesDeTurno, usePrepararArmas } from '@/api/consultas';
import { Boton } from '@/components/boton';
import { Opcion } from '@/components/opcion';
import { useTema } from '@/components/tema';
import { espacio } from '@/theme';

type Preparada = { arma: string; lleva: string[] };

/** «Kunai con Hilo metálico y Sello explosivo», para leerlo. */
export function nombreDePreparada(nombre: string): string {
  const { arma, lleva } = partesDeArma(nombre);
  return `${arma} con ${lleva.join(' y ')}`;
}

/** Las preparadas, cada combinación una vez y con cuántas hay. */
export function contarPreparadas(nombres: string[]): { nombre: string; cuantas: number }[] {
  return [...new Set(nombres)].map((nombre) => ({ nombre, cuantas: nombres.filter((x) => x === nombre).length }));
}

/**
 * Al empezar el combate, con Kōgu No Ketsugō (Ivan, 22-12-2026): qué armas llevaba ya con
 * herramientas atadas. No gasta acciones; se pregunta una vez. Sin nada que atar, no pregunta (`children`).
 */
export function PrepararHerramientas({ clave, eligiendo, onElegir, children }: { clave: string; eligiendo: boolean; onElegir: (si: boolean) => void; children: React.ReactNode }) {
  const { paleta, texto } = useTema();
  const opciones = useOpcionesDeTurno(clave);
  const guardar = usePrepararArmas();
  const [lista, setLista] = useState<Preparada[]>([]);
  const [arma, setArma] = useState<string | null>(null);
  const [lleva, setLleva] = useState<string[]>([]);
  if (opciones.isPending) return <ActivityIndicator color={paleta.acento} />;

  const objetos = opciones.data?.herramientas ?? [];
  const quedan = (n: string) => (objetos.find((o) => o.nombre === n)?.cantidad ?? 0) - lista.filter((x) => x.arma === n || x.lleva.includes(n)).length;
  const armas = objetos.filter((o) => o.arma && !parDe(o.nombre));
  const herramientas = objetos.filter((o) => !o.arma && seAta(o.nombre));
  if (!armas.length || !herramientas.length) return children;

  const error = guardar.error ? <Text style={[texto.cuerpo, { color: paleta.error }]}>{guardar.error.message}</Text> : null;
  if (!eligiendo)
    return (
      <>
        <Text style={[texto.cuerpo, { fontWeight: '700' }]}>¿Llevas alguna herramienta preparada?</Text>
        <Text style={texto.suave}>Armas a las que ya les habías atado algo antes del combate.</Text>
        {error}
        <Boton titulo="Sí, elegir" bloqueado={guardar.isPending} onPress={() => onElegir(true)} />
        <Boton titulo="No" variante="secundario" cargando={guardar.isPending} onPress={() => guardar.mutate([])} />
      </>
    );

  const nueva = arma && lleva.length ? { arma, lleva } : null;
  const final = nueva ? [...lista, nueva] : lista;
  const limpiar = () => {
    setArma(null);
    setLleva([]);
  };
  const detalle = (n: string) => (quedan(n) > 0 ? `Te ${quedan(n) === 1 ? 'queda 1' : `quedan ${quedan(n)}`}` : undefined);
  const motivo = (n: string) => (quedan(n) < 1 ? 'No te quedan' : null);
  return (
    <>
      {lista.length ? (
        <>
          <Text style={texto.cuerpo}>Llevas:</Text>
          <View style={styles.fila}>
            {lista.map((x, i) => (
              <Opcion key={i} titulo={nombreDePreparada([x.arma, ...x.lleva].join(' con '))} detalle="Toca para quitarla" elegida onPress={() => setLista(lista.filter((_, j) => j !== i))} />
            ))}
          </View>
        </>
      ) : null}
      <Text style={texto.cuerpo}>¿Qué arma?</Text>
      <View style={styles.fila}>
        {armas.map((o) => (
          <Opcion key={o.nombre} titulo={o.nombre} detalle={detalle(o.nombre)} motivo={motivo(o.nombre)} elegida={arma === o.nombre} onPress={() => setArma(arma === o.nombre ? null : o.nombre)} />
        ))}
      </View>
      <Text style={texto.cuerpo}>¿Qué lleva atado? (una o varias)</Text>
      <View style={styles.fila}>
        {herramientas.map((o) => (
          <Opcion key={o.nombre} titulo={o.nombre} detalle={detalle(o.nombre)} motivo={motivo(o.nombre)} elegida={lleva.includes(o.nombre)} onPress={() => setLleva(lleva.includes(o.nombre) ? lleva.filter((x) => x !== o.nombre) : [...lleva, o.nombre])} />
        ))}
      </View>
      <Boton
        titulo="Añadir otra"
        variante="secundario"
        bloqueado={!nueva}
        onPress={() => {
          setLista(final);
          limpiar();
        }}
      />
      {error}
      <Boton titulo="Listo" cargando={guardar.isPending} bloqueado={!final.length || (!nueva && !!(arma || lleva.length))} motivoBloqueo="Elige un arma y lo que lleva atado." onPress={() => guardar.mutate(final, { onSuccess: () => onElegir(false) })} />
      <Boton titulo="Volver" variante="secundario" onPress={() => onElegir(false)} />
    </>
  );
}

const styles = StyleSheet.create({ fila: { flexDirection: 'row', flexWrap: 'wrap', gap: espacio.s } });
