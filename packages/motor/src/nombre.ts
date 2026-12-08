/**
 * Nombre completo del PJ: el apellido lo da su clan (normas 5.1, datos
 * básicos). El jugador solo escribe el nombre de pila y el clan va detrás,
 * como en los personajes del mundo («Ren Uchiha»).
 */

const sinAcentos = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function nombreConClan(nombre: string, clan: string): string {
  const pila = nombre.trim().replace(/\s+/g, ' ');
  const apellido = clan.trim();
  if (!apellido) return pila;
  // Si ya lo trae (borradores antiguos), no se repite.
  if (sinAcentos(pila).endsWith(` ${sinAcentos(apellido)}`) || sinAcentos(pila) === sinAcentos(apellido)) return pila;
  return pila ? `${pila} ${apellido}` : apellido;
}
