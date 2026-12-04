import * as SecureStore from 'expo-secure-store';

/** Ajustes pequeños del dispositivo (Android: SecureStore). */
export const almacen = {
  leer: (clave: string) => SecureStore.getItemAsync(clave),
  guardar: (clave: string, valor: string) => SecureStore.setItemAsync(clave, valor),
  borrar: (clave: string) => SecureStore.deleteItemAsync(clave),
};
