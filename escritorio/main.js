// App de escritorio de Shinobi Gaiden para Windows (Electron).
// Abre la versión web de la app (carpeta «web», sacada de apps/mobile con
// `npx expo export -p web` y EXPO_PUBLIC_WEB_REAL=1) en una ventana propia,
// servida por servidor.js.
const { app, BrowserWindow, Menu, shell, dialog } = require('electron');
const path = require('node:path');

const { PUERTO, ORIGEN, arrancarServidor } = require('./servidor');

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
    if (!url.startsWith(ORIGEN)) {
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
    try {
      await arrancarServidor();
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
