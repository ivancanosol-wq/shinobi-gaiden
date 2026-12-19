import { useEffect } from 'react';
import { AppState } from 'react-native';

import { api } from '@/api/cliente';
import { useSesion } from '@/api/sesion';

/** Cada minuto, como en el servidor (`PRESENCIA_VALE_MS` = 90 s en cache-viva.ts). */
const CADA_MS = 60_000;

/**
 * Mientras la app está abierta y en primer plano, avisa al servidor cada minuto
 * (decisión de Ivan, 19-12-2026). Así el servidor mantiene viva la caché del
 * narrador aunque el jugador se pare a leer normas o técnicas (como mucho 5 avisos
 * seguidos), y Render no se duerme. Con la app cerrada o en segundo plano no se avisa.
 */
export function Presencia() {
  const { usuario } = useSesion();
  useEffect(() => {
    if (!usuario) return;
    let temporizador: ReturnType<typeof setInterval> | undefined;
    const avisar = () => void api('/presencia', { method: 'POST' }).catch(() => {});
    const empezar = () => {
      if (temporizador) return;
      avisar();
      temporizador = setInterval(avisar, CADA_MS);
    };
    const parar = () => {
      if (temporizador) clearInterval(temporizador);
      temporizador = undefined;
    };
    if (AppState.currentState === 'active') empezar();
    const sub = AppState.addEventListener('change', (e) => (e === 'active' ? empezar() : parar()));
    return () => {
      parar();
      sub.remove();
    };
  }, [usuario]);
  return null;
}
