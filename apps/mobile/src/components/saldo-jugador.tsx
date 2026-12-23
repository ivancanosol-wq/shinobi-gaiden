import { Text } from 'react-native';

import type { InfoClave } from '@/api/tipos';
import { Panel } from '@/components/panel';
import { useTema } from '@/components/tema';

/**
 * Saldo para jugar con la clave del servidor (Ivan, 23-12-2026: paga él la API y recarga a
 * mano el saldo de cada uno, buscándolo por su correo en Administración).
 */
export function SaldoJugador({ info }: { info: InfoClave }) {
  const { paleta, texto } = useTema();
  const saldo = info.saldoDolares ?? 0;
  return (
    <Panel titulo="Saldo para jugar">
      <Text style={[texto.titulo, saldo <= 0 ? { color: paleta.error } : null]}>{formatoDolares(saldo)}</Text>
      <Text style={texto.cuerpo}>
        {saldo > 0
          ? 'Cada respuesta del narrador gasta un poco. Cuando se acabe, pide que te lo recarguen.'
          : 'No te queda saldo. Pídele a quien lleva el juego que te lo recargue.'}
      </Text>
    </Panel>
  );
}

export function formatoDolares(valor: number): string {
  return `${valor.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: Math.abs(valor) < 1 ? 3 : 2 })} $`;
}
