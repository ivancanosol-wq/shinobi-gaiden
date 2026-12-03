// Metro con el motor de reglas compartido (packages/motor): sus archivos
// importan con «.js» (TypeScript en ESM) y Metro busca el .ts sin extensión.
// Para cualquier import relativo acabado en .js se prueba antes sin la
// extensión y, si no existe, se resuelve de la forma normal.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const resolverPrevio = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, nombre, plataforma) => {
  const resolver = resolverPrevio ?? context.resolveRequest;
  if (nombre.startsWith('.') && nombre.endsWith('.js')) {
    try {
      return resolver(context, nombre.slice(0, -3), plataforma);
    } catch {
      // cae a la resolución normal
    }
  }
  return resolver(context, nombre, plataforma);
};

module.exports = config;
