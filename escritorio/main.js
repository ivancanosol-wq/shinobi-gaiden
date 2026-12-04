// App de escritorio de Shinobi Gaiden para Windows (Electron).
// Abre la versión web de la app (carpeta «web», sacada de apps/mobile con
// `npx expo export -p web` y EXPO_PUBLIC_WEB_REAL=1) en una ventana propia,
// servida por servidor.js.
const { app, BrowserWindow, Menu, shell, dialog, session } = require('electron');
const path = require('node:path');

const { PUERTO, ORIGEN, NEON_AUTH, arrancarServidor } = require('./servidor');

// Entrar con Google: la ventana va a Google y vuelve por Neon Auth (su dominio),
// que redirige a localhost con un «verifier» de un solo uso. Para que Neon
// reconozca el inicio, las cookies que manda por el servidor local se copian
// también a su dominio (copiarCookiesANeon), y esas páginas se abren dentro de
// la ventana en vez de en el navegador.
const HOST_NEON = new URL(NEON_AUTH).host;
function dentroDeLaApp(url) {
  if (url.startsWith(ORIGEN)) return true;
  try {
    const { host, protocol } = new URL(url);
    if (protocol !== 'https:') return false;
    return (
      host === HOST_NEON ||
      host === 'accounts.google.com' ||
      host.endsWith('.google.com') ||
      host.endsWith('.gstatic.com') ||
      host.endsWith('.googleusercontent.com')
    );
  } catch {
    return false;
  }
}

/** Copia las cookies de Neon (tal cual llegan) a su propio dominio en Electron. */
function copiarCookiesANeon(cookies) {
  for (const cookie of cookies) {
    const [par, ...atributos] = cookie.split(';').map((p) => p.trim());
    const igual = par.indexOf('=');
    if (igual < 1) continue;
    const datos = { url: `https://${HOST_NEON}/`, name: par.slice(0, igual), value: par.slice(igual + 1), secure: true };
    for (const a of atributos) {
      const [clave, ...resto] = a.split('=');
      const valor = resto.join('=');
      switch (clave.toLowerCase()) {
        case 'path':
          datos.path = valor;
          break;
        case 'httponly':
          datos.httpOnly = true;
          break;
        case 'max-age':
          datos.expirationDate = Date.now() / 1000 + Number(valor);
          break;
        case 'expires':
          if (!datos.expirationDate) datos.expirationDate = Date.parse(valor) / 1000;
          break;
        case 'samesite': {
          const v = valor.toLowerCase();
          datos.sameSite = v === 'none' ? 'no_restriction' : v === 'strict' ? 'strict' : 'lax';
          break;
        }
      }
    }
    session.defaultSession.cookies.set(datos).catch(() => {});
  }
}

function crearVentana() {
  const ventana = new BrowserWindow({
    width: 480,
    height: 860,
    minWidth: 360,
    minHeight: 600,
    title: 'Shinobi Gaiden',
    backgroundColor: '#EFE4CC',
    icon: path.join(__dirname, 'icono.png'),
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true },
  });
  // Los enlaces externos se abren en el navegador, no dentro de la app.
  ventana.webContents.setWindowOpenHandler(({ url }) => {
    if (!url.startsWith(ORIGEN)) shell.openExternal(url);
    return { action: 'deny' };
  });
  ventana.webContents.on('will-navigate', (evento, url) => {
    if (!dentroDeLaApp(url)) {
      evento.preventDefault();
      shell.openExternal(url);
    }
  });
  ventana.loadURL(ORIGEN + '/');
  return ventana;
}

// Una sola ventana: si se abre otra vez, se trae al frente la que ya está.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  let ventana = null;
  app.on('second-instance', () => {
    if (!ventana) return;
    if (ventana.isMinimized()) ventana.restore();
    ventana.focus();
  });
  app.whenReady().then(async () => {
    Menu.setApplicationMenu(null);
    // Google no deja entrar desde programas que se anuncian como Electron: la
    // ventana se presenta como un Chrome normal.
    app.userAgentFallback = `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${process.versions.chrome} Safari/537.36`;
    try {
      await arrancarServidor(undefined, copiarCookiesANeon);
    } catch (e) {
      dialog.showErrorBox(
        'Shinobi Gaiden',
        `No se pudo abrir la app: el puerto ${PUERTO} está ocupado por otro programa.\n\n${e.message}`,
      );
      app.quit();
      return;
    }
    ventana = crearVentana();
  });
  app.on('window-all-closed', () => app.quit());
}
