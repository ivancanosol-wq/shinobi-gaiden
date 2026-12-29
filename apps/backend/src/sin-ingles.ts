/**
 * A Claude se le escapa a veces una nota para sí en inglés entre herramienta y herramienta («Now resolve second 1…»):
 * se quita antes de guardar el mensaje (partida de Ivan del 27-12-2026).
 *
 * Solo cae la línea que es inglesa entera: con dos palabras corrientes del inglés y ninguna del español. Los nombres de
 * técnicas en japonés y las palabras sueltas en inglés se quedan. Si no quedara nada, se deja como estaba.
 */
const INGLES = new Set(
  "the now let let's lets then with and is are was will would should i i'll i'm need needs to of for from first second third next resolve this that it its she they his her their both before after against attack attacks turn narrate player so okay must have been done all remaining also".split(' '),
);
const ESPANOL = new Set(
  'el la los las un una unos unas de del al y e o que en con sin se por para su sus tu tus te le les lo es está están ni si sí ya más pero como cuando ante hasta desde entre muy hay ha han mi nos os'.split(' '),
);

function enIngles(linea: string): boolean {
  const palabras = linea.toLowerCase().replace(/’/g, "'").match(/[\p{L}']+/gu) ?? [];
  return palabras.filter((p) => INGLES.has(p)).length >= 2 && !palabras.some((p) => ESPANOL.has(p));
}

export function sinIngles(texto: string): string {
  const lineas = texto.split('\n');
  const quedan = lineas.filter((l) => !enIngles(l));
  if (quedan.length === lineas.length) return texto;
  return quedan.join('\n').replace(/\n{3,}/g, '\n\n').trim() || texto;
}
