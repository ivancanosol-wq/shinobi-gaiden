/** Ajustes pequeños del navegador o de la app de escritorio (SecureStore no existe en la web). */
export const almacen = {
  leer: async (clave: string) => localStorage.getItem(clave),
  guardar: async (clave: string, valor: string) => localStorage.setItem(clave, valor),
  borrar: async (clave: string) => localStorage.removeItem(clave),
};
