import { crearVerificador } from './auth.js';
import { comprobarClave, narradorConClave } from './claude.js';
import { redactorConClave } from './redactor.js';
import { config } from './config.js';
import { PrismaClient } from '@prisma/client';

import { crearDatosPrisma } from './datos.js';
import { crearDatosSesionPrisma } from './datos-sesion.js';
import { construirServidor } from './servidor.js';

const prisma = new PrismaClient();
const datos = crearDatosPrisma(prisma);
const app = construirServidor({
  verificarToken: crearVerificador(config.jwksUrl()),
  datos,
  sesion: crearDatosSesionPrisma(prisma),
  narradorPara: narradorConClave,
  redactorPara: redactorConClave,
  comprobarClave,
  claveMaestra: config.claveMaestra(),
  claveServidor: config.claveServidor(),
  administradores: config.administradores(),
  rutaDocs: config.rutaDocs,
  registros: true,
});

app.addHook('onClose', () => datos.cerrar());
for (const senal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(senal, () => void app.close().then(() => process.exit(0)));
}

await app.listen({ port: config.puerto, host: config.host });
