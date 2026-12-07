// App de escritorio de Shinobi Gaiden para Windows (Electron).
// Abre la versión web de la app (carpeta «web», sacada de apps/mobile con
// `npx expo export -p web` y EXPO_PUBLIC_WEB_REAL=1) en una ventana propia,
// servida por servidor.js.
//
// Entrar con Google: Google no deja iniciar sesión dentro de programas como este,
// así que su página se abre en el navegador normal del PC. Al terminar, Neon Auth
// manda el navegador a http://localhost:PUERTO/vuelta-google con un «verifier» de
// un solo uso; servidor.js se lo pasa aquí y la ventana lo canjea por la sesión
// (con la cookie «session_challenge» que guardó al empezar, por el proxy).
const { app, BrowserWindow, Menu, shell, dialog, session } = require('electron');
const path = require('node:path');

const { PUERTO, ORIGEN, arrancarServidor } = require('./servidor');

let ventana = null;

function crearVentana() {
  const v = new BrowserWindow({
    width: 480,
    height: 860,
    minWidth: 360,
    minHeight: 600,
    title: 'Shinobi Gaiden',
    backgroundColor: '#EFE4CC',
    icon: path.join(__dirname, 'icono.png'),
    autoHideMenuBar: true,
    // Se abre en pantalla completa (Ivan, 7-12-2026). F11 o Esc salen; F11 vuelve a entrar.
    fullscreen: true,
    webPreferences: { contextIsolation: true, sandbox: true },
  });
  // Todo lo que no es la propia app (Google, enlaces) se abre en el navegador.
  v.webContents.setWindowOpenHandler(({ url }) => {
    if (!url.startsWith(ORIGEN)) shell.openExternal(url);
    return { action: 'deny' };
  });
  v.webContents.on('will-navigate', (evento, url) => {
    if (!url.startsWith(ORIGEN)) {
      evento.preventDefault();
      shell.openExternal(url);
    }
  });
  // F12: herramientas de desarrollo, para ver qué falla si algo no conecta. F11 y Esc: pantalla completa.
  v.webContents.on('before-input-event', (_evento, tecla) => {
    if (tecla.type !== 'keyDown') return;
    if (tecla.key === 'F12') v.webContents.toggleDevTools();
    if (tecla.key === 'F11') v.setFullScreen(!v.isFullScreen());
    if (tecla.key === 'Escape' && v.isFullScreen()) v.setFullScreen(false);
  });
  v.loadURL(ORIGEN + '/');
  return v;
}

function traerAlFrente() {
  if (!ventana) return;
  if (ventana.isMinimized()) ventana.restore();
  ventana.show();
  ventana.focus();
}

/**
 * Vuelta de Google desde el navegador: se canjea el verifier por la sesión con
 * las cookies de la ventana (la respuesta de Neon trae la cookie de sesión pero
 * no los datos) y después se recarga la app, que ya entra con esa cookie.
 */
async function alVolverDeGoogle(verifier) {
  if (!ventana) return;
  try {
    await session.defaultSession.fetch(
      `${ORIGEN}/neon-auth/get-session?neon_auth_session_verifier=${encodeURIComponent(verifier)}`,
      { headers: { Origin: ORIGEN }, credentials: 'include' },
    );
  } catch {
    // Si falla, la app se abre sin sesión y el jugador puede volver a intentarlo.
  }
  ventana.loadURL(ORIGEN + '/');
  traerAlFrente();
}

/** Borra cookies de versiones anteriores de la app que estorban a la sesión actual. */
async function limpiarCookiesViejas() {
  const cookies = await session.defaultSession.cookies.get({ url: ORIGEN }).catch(() => []);
  for (const c of cookies) {
    if (c.name.startsWith('__Secure-') || c.name.startsWith('__Host-')) {
      await session.defaultSession.cookies.remove(ORIGEN, c.name).catch(() => {});
    }
  }
}

// Una sola ventana: si se abre otra vez, se trae al frente la que ya está.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', traerAlFrente);
  app.whenReady().then(async () => {
    Menu.setApplicationMenu(null);
    await limpiarCookiesViejas();
    try {
      await arrancarServidor(undefined, alVolverDeGoogle);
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
