/**
 * Versión web de verdad (app de escritorio) o demo. Se fija al compilar:
 * con EXPO_PUBLIC_WEB_REAL=1 la web usa el servidor y Neon Auth como Android;
 * sin ella, la web es la demo con el backend simulado (api/demo).
 */
export const WEB_REAL = process.env.EXPO_PUBLIC_WEB_REAL === '1';
