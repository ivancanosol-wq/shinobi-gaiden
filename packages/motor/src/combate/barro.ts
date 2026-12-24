/**
 * Combate: el barro como terreno (Ivan, 24-12-2026: «Solo frena»; «Queda debajo de lo que le echen»; a quien lo hizo, no).
 *
 * - Es el suelo de lodo que dejan los jutsus (terreno.ts). Frena a quien lo pisa y nada más: ni el agua ni
 *   el fuego, la lava, el hielo o el Raiton lo crean, lo secan, lo endurecen o pasan por él.
 * - Manda lo que diga cada técnica: Tsuchi Nurumashi, [MCCKx2] de Parálisis a quien esté dentro, haya
 *   recibido el golpe o entrado después. El que no dice cuánto (Yomi Numa), una cuarta parte menos.
 *
 * Decisiones de Claude: esa Parálisis nunca deja la Velocidad por debajo de 1, para que se pueda salir andando; la cuarta parte es la de la arena, y los dos frenos no se suman; frena
 * también a los compañeros de quien lo hizo; no cuenta para quien vuela, está subido a algo o tiene encima del barro agua,
 * hielo o lava, que es lo que pisa. Al irse eso, el barro sigue ahí.
 */
import { aplicarEfecto, NURUMASHI, PARALISIS } from "./ataque.js";
import type { Combate, Participante } from "./base.js";
import { enLava } from "./lava.js";
import { dentroDe, enAgua, enHielo, type ElementoMapa } from "./posiciones.js";
import { buscarParticipante } from "./preparar.js";
import type { Punto } from "./ruta.js";
import { formulaDe } from "./tecnicas.js";
import { enVuelo } from "./vuelo.js";

const FRENO_BARRO = 0.75;
/** Justo en el borde no se pisa. */
const BORDE = 0.1;

/** El barro que se pisa en ese punto: nada si está cubierto. */
export function barroEn(c: Combate | undefined, p: Punto | undefined): ElementoMapa[] {
  if (!c?.mapa || !p || p.z) return [];
  const barro = c.mapa.elementos.filter((e) => e.tipo === "suelo" && e.aspecto === "lodo" && dentroDe(p, e, -BORDE));
  return barro.length && !enAgua(c, p) && !enHielo(c, p) && !enLava(c, p) ? barro : [];
}

/** El que le frena: el suyo, no (Ivan, 24-12-2026). */
const barroDe = (c: Combate | undefined, p: Participante) => (enVuelo(p) ? [] : barroEn(c, p.pos).filter((e) => e.jutsu?.de !== p.nombre));
const esNurumashi = (e: ElementoMapa) => e.jutsu?.id === NURUMASHI;

/** Por cuánto se multiplica lo que se mueve. El de Tsuchi Nurumashi frena con su Parálisis. */
export const frenoDeBarro = (c: Combate | undefined, p: Participante): number => (barroDe(c, p).some((e) => !esNurumashi(e)) ? FRENO_BARRO : 1);

/** Al entrar en el lodo de Tsuchi Nurumashi y al cerrar el turno dentro: su Parálisis empieza o sigue. */
export function hundirseEnBarro(c: Combate, p: Participante): string | null {
  const lodo = barroDe(c, p).find(esNurumashi);
  if (!lodo || p.escapado) return null;
  const previa = p.efectos.find((e) => e.nombre === PARALISIS && e.origen === NURUMASHI);
  if (previa) {
    previa.turnos = 1;
    return null;
  }
  const dueño = buscarParticipante(c, lodo.jutsu!.de);
  const valor = dueño ? formulaDe(dueño, "MCCKx2") : 0;
  if (valor <= 0) return null;
  aplicarEfecto(p, { nombre: PARALISIS, valor, nivel: null, turnos: 1, origen: NURUMASHI });
  return `${p.nombre} se hunde en ${lodo.nombre}: ${valor} de Parálisis mientras siga dentro.`;
}
