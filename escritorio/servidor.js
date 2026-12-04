// Servidor local de la app de escritorio (sin Electron, para poder probarlo con Node).
// La web se sirve en http://localhost:PUERTO:
// - Neon Auth deja entrar desde localhost (ajuste «allow localhost» del proyecto).
// - Las llamadas a Neon Auth pasan por /neon-auth en este mismo servidor, así la
//   cookie de sesión es de localhost (primera parte) y no se pierde al cerrar.
// - El puerto es fijo para que la sesión y los ajustes se conserven entre usos.
const http = require('node:http');
const https = require('node:https');
const fs = require('node:fs');
const path = require('node:path');

const PUERTO = 47321;
const ORIGEN = `http://localhost:${PUERTO}`;
const NEON_AUTH = 'https://ep-shy-unit-basnlsf8.neonauth.c-8.eu-central-1.aws.neon.tech/neondb/auth';
const RUTA_PROXY = '/neon-auth';
let CARPETA_WEB = path.join(__dirname, 'web');
// main.js copia aquí las cookies originales de Neon a su propio dominio (Google, ver main.js).
let alRecibirCookies = () => {};

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.map': 'application/json',
};

/** Cookie de Neon Auth reescrita para localhost: sin Domain ni Partitioned, SameSite=Lax. */
function cookieLocal(cookie) {
  return cookie
    .split(';')
    .map((p) => p.trim())
    .filter((p) => p && !/^(domain|partitioned|samesite|path)(=|$)/i.test(p))
    .concat('Path=/', 'SameSite=Lax')
    .join('; ');
}

/** Reenvía /neon-auth/... a Neon Auth y devuelve la respuesta con las cookies adaptadas. */
function proxyNeon(peticion, respuesta) {
  const destino = new URL(NEON_AUTH + peticion.url.slice(RUTA_PROXY.length));
  const cabeceras = { ...peticion.headers, host: destino.host };
  delete cabeceras['accept-encoding']; // respuestas sin comprimir: más simple
  const salida = https.request(destino, { method: peticion.method, headers: cabeceras }, (r) => {
    const h = { ...r.headers };
    if (h['set-cookie']) {
      alRecibirCookies(h['set-cookie']);
      h['set-cookie'] = h['set-cookie'].map(cookieLocal);
    }
    if (h.location && h.location.startsWith(NEON_AUTH)) {
      h.location = ORIGEN + RUTA_PROXY + h.location.slice(NEON_AUTH.length);
    }
    respuesta.writeHead(r.statusCode ?? 502, h);
    r.pipe(respuesta);
  });
  salida.on('error', () => {
    if (!respuesta.headersSent) respuesta.writeHead(502, { 'content-type': 'application/json' });
    respuesta.end(JSON.stringify({ message: 'No se pudo conectar con el servicio de cuentas.' }));
  });
  peticion.pipe(salida);
}

/** Archivos de la web; cualquier otra ruta devuelve index.html (rutas de Expo Router). */
function servirWeb(peticion, respuesta) {
  const ruta = decodeURIComponent(new URL(peticion.url, ORIGEN).pathname);
  let archivo = path.normalize(path.join(CARPETA_WEB, ruta));
  if (!archivo.startsWith(CARPETA_WEB)) {
    respuesta.writeHead(403).end();
    return;
  }
  if (!fs.existsSync(archivo) || fs.statSync(archivo).isDirectory()) {
    archivo = path.join(CARPETA_WEB, 'index.html');
  }
  const tipo = TIPOS[path.extname(archivo).toLowerCase()] ?? 'application/octet-stream';
  respuesta.writeHead(200, { 'content-type': tipo, 'cache-control': 'no-cache' });
  fs.createReadStream(archivo).pipe(respuesta);
}

function arrancarServidor(carpeta = CARPETA_WEB, copiarCookies = () => {}) {
  CARPETA_WEB = carpeta;
  alRecibirCookies = copiarCookies;
  return new Promise((resolver, rechazar) => {
    const servidor = http.createServer((peticion, respuesta) => {
      if (peticion.url === RUTA_PROXY || peticion.url.startsWith(RUTA_PROXY + '/')) {
        proxyNeon(peticion, respuesta);
      } else {
        servirWeb(peticion, respuesta);
      }
    });
    servidor.once('error', rechazar);
    servidor.listen(PUERTO, '127.0.0.1', () => resolver(servidor));
  });
}

module.exports = { PUERTO, ORIGEN, NEON_AUTH, arrancarServidor, cookieLocal };
