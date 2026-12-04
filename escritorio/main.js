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
const { app, BrowserWindow, Menu, shell, dialog } = require('electron');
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
  // F12: herramientas de desarrollo, para ver qué falla si algo no conecta.
  v.webContents.on('before-input-event', (_evento, tecla) => {
    if (tecla.type === 'keyDown' && tecla.key === 'F12') v.webContents.toggleDevTools();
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

/** Vuelta de Google desde el navegador: la ventana canjea el verifier y entra. */
function alVolverDeGoogle(verifier) {
  if (!ventana) return;
  ventana.loadURL(`${ORIGEN}/?neon_auth_session_verifier=${encodeURIComponent(verifier)}`);
  traerAlFrente();
}

// Una sola ventana: si se abre otra vez, se trae al frente la que ya está.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', traerAlFrente);
  app.whenReady().then(async () => {
    Menu.setApplicationMenu(null);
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
