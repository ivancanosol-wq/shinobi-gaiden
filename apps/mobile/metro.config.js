// Metro con el motor de reglas compartido (packages/motor): sus archivos
// importan con «.js» (TypeScript en ESM) y Metro busca el .ts sin extensión.
// Vale para cualquier import relativo acabado en .js: primero se prueba sin la
// extensión y, si no existe, se resuelve como siempre. (Antes se filtraba por
// la ruta del motor, pero en Windows la ruta no siempre coincidía y Expo Go
// daba error 500 al pedir el bundle.)
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

config.resolver.resolveRequest = (context, nombre, plataforma) => {
  if (nombre.startsWith('.') && nombre.endsWith('.js')) {
    try {
      return context.resolveRequest(context, nombre.slice(0, -3), plataforma);
    } catch {
      // No hay .ts/.tsx con ese nombre: se busca el .js tal cual.
    }
  }
  return context.resolveRequest(context, nombre, plataforma);
};

module.exports = config;
