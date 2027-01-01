import { useState } from 'react';
import { Text, View } from 'react-native';

import type { DefensaCombate, PlanTurno } from '@/api/tipos';
import { Boton } from '@/components/boton';
import { Mejoras } from '@/components/elegir-tecnica';
import { Opcion } from '@/components/opcion';
import { useTema } from '@/components/tema';

type Reaccion = PlanTurno['reacciones'][number];
type Elegido = { mejoras: NonNullable<Reaccion['mejoras']>; especialidad?: Reaccion['especialidad']; bandana?: true };

/** Kawarimi No Jutsu: se hace en vez de activar la Esquiva. */
export const KAWARIMI = 'DEFE101E';

const conMejoras = (d: DefensaCombate, van: { indice: number }[]) => d.mejoras.filter((m) => van.some((x) => x.indice === m.indice));
const valorCon = (d: DefensaCombate, van: { indice: number }[]) => conMejoras(d, van).reduce((n, m) => n + m.sube, d.valor);

/** Por qué no puede esquivar un ataque de ese nivel ni con todas sus mejoras, o null. */
export function motivoDeNivel(d: DefensaCombate | undefined, nivel = 0): string | null {
  const llega = d ? valorCon(d, d.mejoras) : Infinity;
  return llega < nivel ? `Es de nivel ${nivel} y tu Esquiva${d!.activa ? ', ya activa,' : ''} llega al ${llega}.` : null;
}

/** Las mejoras más baratas con las que su Esquiva llega a ese ataque: salen ya marcadas. */
export function conLaQueLlega(defensa: Reaccion['defensa'], d: DefensaCombate, nivel = 0): Elegido['mejoras'] {
  if (defensa !== 'esquiva' || d.valor >= nivel) return [];
  const suben = d.mejoras.filter((m) => m.sube > 0);
  const grupos = Array.from({ length: 2 ** suben.length }, (_, k) => suben.filter((_, i) => (k >> i) & 1)).filter((g) => valorCon(d, g) >= nivel);
  const chakra = (g: typeof suben) => g.reduce((n, m) => n + m.chakra, 0);
  return (grupos.sort((a, b) => chakra(a) - chakra(b) || a.length - b.length)[0] ?? []).map(({ indice, nombre }) => ({ indice, nombre }));
}

/** Con qué mejoras activa la Esquiva o el Bloqueo, y si va con el Kawarimi o Uchi Mawashi (Ivan, 29-12-2026). */
export function ComoTeDefiendes({ defensa, con, nivel, motivoEspecialidad, elegido, onListo }: { defensa: 'esquiva' | 'bloqueo'; con: DefensaCombate; /** El del ataque. */ nivel?: number; motivoEspecialidad: string | null; elegido: Elegido; onListo: (e: Elegido) => void }) {
  const { texto } = useTema();
  const [mejoras, setMejoras] = useState(elegido.mejoras);
  const [especialidad, setEspecialidad] = useState(motivoEspecialidad ? undefined : elegido.especialidad);
  const [bandana, setBandana] = useState(!!con.bandana && !!elegido.bandana);
  const esp = con.especialidad;
  const kawarimi = especialidad === KAWARIMI;
  const suyas = kawarimi ? [] : mejoras;
  const valor = kawarimi ? Math.max(esp!.valor, con.valor) : valorCon(con, suyas);
  const chakra = (kawarimi ? 0 : con.chakra + conMejoras(con, suyas).reduce((n, m) => n + m.chakra, 0)) + (especialidad ? esp!.chakra : 0);
  const falta = defensa === 'esquiva' && nivel !== undefined && valor < nivel ? `Así esquivas hasta el nivel ${valor} y este ataque es de nivel ${nivel}.` : null;
  return (
    <>
      <Text style={[texto.cuerpo, { fontWeight: '700' }]}>
        {defensa === 'esquiva' ? `Esquivas hasta el nivel ${valor}${nivel === undefined ? '' : ` (el ataque es de nivel ${nivel})`}` : `${valor + (bandana ? con.bandana! : 0)} de Resistencia`} · {chakra} de Chakra
      </Text>
      {con.activa ? <Text style={texto.suave}>{defensa === 'esquiva' ? 'Tu Esquiva ya está activa' : 'Tu Bloqueo ya está activo'}: no se paga otra vez ni admite más mejoras.</Text> : null}
      {esp ? (
        <View style={{ flexDirection: 'row' }}>
          <Opcion
            titulo={esp.nombre}
            detalle={`${esp.detalle}. ${esp.id === KAWARIMI ? `Hasta el nivel ${esp.valor}` : `Desvía ${esp.valor} de Daño`} · ${esp.chakra} de Chakra`}
            motivo={motivoEspecialidad}
            elegida={!!especialidad}
            onPress={() => setEspecialidad(especialidad ? undefined : esp.id)}
          />
        </View>
      ) : null}
      {con.bandana ? (
        <View style={{ flexDirection: 'row' }}>
          <Opcion titulo="Cubrirte con la bandana" detalle={`Aguantas ${con.bandana} más en este golpe. Una vez por combate.`} elegida={bandana} onPress={() => setBandana(!bandana)} />
        </View>
      ) : null}
      {con.mejoras.length ? (
        <>
          <Text style={texto.cuerpo}>¿Con qué mejoras? (ninguna, una o varias)</Text>
          <Mejoras lista={con.mejoras} puestas={suyas} motivo={kawarimi ? 'El Kawarimi no lleva mejoras.' : null} onCambio={setMejoras} />
        </>
      ) : null}
      <Boton titulo="Seguir" bloqueado={!!falta} motivoBloqueo={falta ?? undefined} onPress={() => onListo({ mejoras: suyas, ...(especialidad ? { especialidad } : {}), ...(bandana ? { bandana } : {}) })} />
    </>
  );
}
