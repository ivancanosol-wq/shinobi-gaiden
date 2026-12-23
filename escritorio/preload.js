// Puente entre la web y la ventana de escritorio: lo único que la web puede
// pedir es leer y cambiar la pantalla completa (Ajustes, Ivan 7-12-2026).
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('escritorio', {
  pantallaCompleta: () => ipcRenderer.invoke('pantalla-completa:leer'),
  ponerPantallaCompleta: (activa) => ipcRenderer.invoke('pantalla-completa:poner', Boolean(activa)),
});

// Botones de minimizar y cerrar (Ivan, 7-12-2026). En pantalla completa no se ve
// la barra de Windows, así que se dibujan arriba a la derecha, encima de la app.
// En modo ventana no salen: ya están los de Windows. Ocupan 48 px de alto y 100 de ancho: la app
// no pone nada debajo (botonesDeLaApp en apps/mobile/src/components/escritorio.ts).
function crearBotones() {
  const caja = document.createElement('div');
  caja.id = 'shinobi-botones-ventana';
  caja.style.cssText =
    'position:fixed;top:6px;right:6px;z-index:2147483647;display:none;gap:4px;' +
    'background:rgba(30,20,10,0.9);border-radius:8px;padding:3px;';
  const boton = (texto, titulo, canal, colorHover) => {
    const b = document.createElement('button');
    b.textContent = texto;
    b.title = titulo;
    b.setAttribute('aria-label', titulo);
    b.style.cssText =
      'width:40px;height:32px;border:none;border-radius:6px;background:transparent;color:#fff;' +
      'font:bold 17px/32px system-ui,sans-serif;cursor:pointer;padding:0;';
    b.onmouseenter = () => (b.style.background = colorHover);
    b.onmouseleave = () => (b.style.background = 'transparent');
    b.onclick = () => ipcRenderer.send(canal);
    return b;
  };
  caja.append(boton('—', 'Minimizar', 'ventana:minimizar', 'rgba(255,255,255,0.2)'), boton('✕', 'Cerrar', 'ventana:cerrar', '#c42b1c'));
  document.body.appendChild(caja);
  const mostrar = (completa) => (caja.style.display = completa ? 'flex' : 'none');
  ipcRenderer.invoke('ventana:estado').then(mostrar).catch(() => {});
  ipcRenderer.on('ventana:pantalla-completa', (_e, completa) => mostrar(completa));
}

window.addEventListener('DOMContentLoaded', crearBotones);
