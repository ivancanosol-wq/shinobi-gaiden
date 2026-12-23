// Servidor local de la app de escritorio (sin Electron, para poder probarlo con Node).
// La web se sirve en http://localhost:PUERTO:
// - Neon Auth deja entrar desde localhost (ajuste «allow localhost» del proyecto).
// - Las llamadas a Neon Auth pasan por /neon-auth en este mismo servidor, así la
//   cookie de sesión es de localhost (primera parte) y no se pierde al cerrar.
// - El puerto es fijo para que la sesión y los ajustes se conserven entre usos, y
//   para que el navegador pueda volver de Google a /vuelta-google (ver main.js).
const http = require('node:http');
const https = require('node:https');
const fs = require('node:fs');
const path = require('node:path');

const PUERTO = 47321;
const ORIGEN = `http://localhost:${PUERTO}`;
const NEON_AUTH = 'https://ep-shy-unit-basnlsf8.neonauth.c-8.eu-central-1.aws.neon.tech/neondb/auth';
const RUTA_PROXY = '/neon-auth';
let CARPETA_WEB = path.join(__dirname, 'web');
// main.js recibe aquí el verifier de Neon cuando el navegador vuelve de Google.
let alVolverDeGoogle = () => {};
const RUTA_VUELTA_GOOGLE = '/vuelta-google';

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

// Los prefijos __Secure- y __Host- exigen https, y la app va por http://localhost:
// en el navegador las cookies se guardan con un nombre sin prefijo y, al reenviarlas
// a Neon, se les devuelve el suyo.
const PREFIJOS = [
  ['__Secure-', 'sgS-'],
  ['__Host-', 'sgH-'],
];

/** Cookie de Neon Auth reescrita para localhost: sin prefijo, Secure, Domain ni Partitioned. */
function cookieLocal(cookie) {
  let [par, ...atributos] = cookie.split(';').map((p) => p.trim());
  for (const [neon, local] of PREFIJOS) if (par.startsWith(neon)) par = local + par.slice(neon.length);
  return [par, ...atributos.filter((p) => p && !/^(domain|partitioned|samesite|path|secure)(=|$)/i.test(p))]
    .concat('Path=/', 'SameSite=Lax')
    .join('; ');
}

/**
 * Cabecera Cookie del navegador con los nombres que espera Neon. Las cookies que ya
 * llegan con prefijo son restos de versiones anteriores de la app: se descartan
 * para que Neon no reciba dos session_token y se quede con el viejo.
 */
function cookiesParaNeon(cabecera) {
  return cabecera
    .split(';')
    .map((c) => c.trim())
    .filter((t) => t && !PREFIJOS.some(([neon]) => t.startsWith(neon)))
    .map((t) => {
      for (const [neon, local] of PREFIJOS) if (t.startsWith(local)) return neon + t.slice(local.length);
      return t;
    })
    .join('; ');
}

/** Reenvía /neon-auth/... a Neon Auth y devuelve la respuesta con las cookies adaptadas. */
function proxyNeon(peticion, respuesta) {
  const destino = new URL(NEON_AUTH + peticion.url.slice(RUTA_PROXY.length));
  const cabeceras = { ...peticion.headers, host: destino.host };
  delete cabeceras['accept-encoding']; // respuestas sin comprimir: más simple
  if (cabeceras.cookie) cabeceras.cookie = cookiesParaNeon(cabeceras.cookie);
  const salida = https.request(destino, { method: peticion.method, headers: cabeceras }, (r) => {
    const h = { ...r.headers };
    if (h['set-cookie']) h['set-cookie'] = h['set-cookie'].map(cookieLocal);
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

/**
 * Página que ve el navegador al volver de Google: pasa el verifier a la ventana
 * de la app (main.js) y le dice al jugador que vuelva a ella.
 */
function paginaVueltaGoogle(peticion, respuesta) {
  const url = new URL(peticion.url, ORIGEN);
  const verifier = url.searchParams.get('neon_auth_session_verifier');
  if (verifier) alVolverDeGoogle(verifier);
  const titulo = verifier ? 'Ya has entrado' : 'No se pudo entrar con Google';
  const texto = verifier
    ? 'Vuelve a la ventana de Las Crónicas Shinobi. Ya puedes cerrar esta pestaña.'
    : `Vuelve a Las Crónicas Shinobi e inténtalo otra vez, o entra con correo y contraseña.${
        url.searchParams.get('error') ? ` (${url.searchParams.get('error').replace(/[<>&"]/g, '')})` : ''
      }`;
  respuesta.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  respuesta.end(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Las Crónicas Shinobi</title>
<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#E6EFFA;color:#12233F;font-family:Georgia,serif;text-align:center}
main{max-width:420px;padding:24px}h1{font-size:28px}</style></head>
<body><main><h1>${titulo}</h1><p>${texto}</p></main></body></html>`);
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

function arrancarServidor(carpeta = CARPETA_WEB, vueltaGoogle = () => {}) {
  CARPETA_WEB = carpeta;
  alVolverDeGoogle = vueltaGoogle;
  return new Promise((resolver, rechazar) => {
    const servidor = http.createServer((peticion, respuesta) => {
      if (peticion.url === RUTA_PROXY || peticion.url.startsWith(RUTA_PROXY + '/')) {
        proxyNeon(peticion, respuesta);
      } else if (peticion.url.startsWith(RUTA_VUELTA_GOOGLE)) {
        paginaVueltaGoogle(peticion, respuesta);
      } else {
        servirWeb(peticion, respuesta);
      }
    });
    servidor.once('error', rechazar);
    servidor.listen(PUERTO, '127.0.0.1', () => resolver(servidor));
  });
}

module.exports = { PUERTO, ORIGEN, NEON_AUTH, RUTA_VUELTA_GOOGLE, arrancarServidor, cookieLocal, cookiesParaNeon };
