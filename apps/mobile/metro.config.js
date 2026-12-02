// Metro con el motor de reglas compartido (packages/motor): sus archivos
// importan con «.js» (TypeScript en ESM) y Metro busca el .ts sin extensión.
const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const motor = `${path.sep}packages${path.sep}motor${path.sep}`;

config.resolver.resolveRequest = (context, nombre, plataforma) => {
  if (nombre.startsWith('.') && nombre.endsWith('.js') && context.originModulePath.includes(motor)) {
    return context.resolveRequest(context, nombre.slice(0, -3), plataforma);
  }
  return context.resolveRequest(context, nombre, plataforma);
};

module.exports = config;
