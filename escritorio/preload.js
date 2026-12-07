// Puente entre la web y la ventana de escritorio: lo único que la web puede
// pedir es leer y cambiar la pantalla completa (Ajustes, Ivan 7-12-2026).
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('escritorio', {
  pantallaCompleta: () => ipcRenderer.invoke('pantalla-completa:leer'),
  ponerPantallaCompleta: (activa) => ipcRenderer.invoke('pantalla-completa:poner', Boolean(activa)),
});
