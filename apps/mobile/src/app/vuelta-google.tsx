import { router } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';

/**
 * Android: al volver de Google el navegador abre shinobigaiden://vuelta-google.
 * El inicio de sesión lo termina la pantalla de entrar (sesion-real.tsx); aquí
 * solo se vuelve atrás para no quedarse en una ruta vacía.
 */
export default function VueltaGoogle() {
  useEffect(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, []);
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator />
    </View>
  );
}
