"""Pasa el nombre del juego a trazos con la fuente Shojumaru y escribe
src/components/titulo-trazos.ts. Así el título no depende de que la fuente
haya cargado y admite degradados y brillo.

Uso (desde apps/mobile): pip install fonttools && python3 scripts/titulo.py
"""
from fontTools.misc.transform import Transform
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

FUENTE = '../../node_modules/@expo-google-fonts/shojumaru/400Regular/Shojumaru_400Regular.ttf'
SALIDA = 'src/components/titulo-trazos.ts'
ANCHO = 400
# Cada línea: texto, ancho que ocupa, y (borde de arriba) y separación entre letras.
LINEAS = {'arriba': ('Las Crónicas', 300, 12, 20), 'abajo': ('Shinobi', 368, 54, 10)}

fuente = TTFont(FUENTE)
glifos, mapa, avances = fuente.getGlyphSet(), fuente.getBestCmap(), fuente['hmtx']


def dibujar(texto, separacion, pluma, t=Transform()):
    x = 0
    for letra in texto:
        nombre = mapa[ord(letra)]
        glifos[nombre].draw(TransformPen(pluma, t.translate(x, 0)))
        x += avances[nombre][0] + separacion


trazos, fin = {}, 0
for clave, (texto, ancho, arriba, separacion) in LINEAS.items():
    caja = BoundsPen(glifos)
    dibujar(texto, separacion, caja)
    x0, y0, x1, y1 = caja.bounds
    e = ancho / (x1 - x0)
    t = Transform((e), 0, 0, -e, (ANCHO - ancho) / 2 - x0 * e, arriba + y1 * e)
    pluma = SVGPathPen(glifos, ntos=lambda n: f'{n:.1f}'.rstrip('0').rstrip('.'))
    dibujar(texto, separacion, pluma, t)
    trazos[clave] = pluma.getCommands()
    fin = arriba + (y1 - y0) * e
    print(clave, 'de', arriba, 'a', round(fin, 1))

with open(SALIDA, 'w') as f:
    f.write('/** Generado por scripts/titulo.py: no lo edites a mano. */\n')
    f.write(f'export const CAJA_TITULO = {{ ancho: {ANCHO}, alto: {round(fin) + 14} }} as const;\n')
    f.write('export const TRAZOS_TITULO = {\n')
    for clave, d in trazos.items():
        f.write(f"  {clave}: '{d}',\n")
    f.write('} as const;\n')
