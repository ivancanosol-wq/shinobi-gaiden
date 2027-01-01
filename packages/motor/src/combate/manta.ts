/**
 * Combate: la Manta de Camuflaje y el Kit de Trampas llevado en el cuerpo (tabla de objetos; Ivan, 1-1-2027).
 *
 * - Manta: al ocultarse bajo ella, [MINT+MDES] más de Sigilo. Mientras dure no se mueve ni ataca: quien lo hace
 *   sale de debajo y se le ve («inútil si se mueve o intenta combatir», objetos.md).
 * - Kit en el cuerpo: una vez por kit, un Ataque Arrojadizo que nadie ve venir si gana el Sigilo, con [MINTx1]
 *   más; después ese kit ya no suma Sigilo nunca.
 *
 * Decisiones de Claude: la manta no se gasta; atacar desde ella no es un golpe sigiloso; con varios kits, cada uno
 * da el suyo.
 */
import { ID_ATAQUE_ARROJADIZO } from "../armas.js";
import { filasDeObjeto, formulaDeObjeto } from "../tablas/objetos.js";
import { unaVezPorKit } from "../tablas/momento.js";
import type { Combate, Participante } from "./base.js";
import { descubrir } from "./oculto.js";
import { formulaDe } from "./tecnicas.js";

export const MANTA = "Manta de Camuflaje";
export const KIT_DE_TRAMPAS = "Kit de Trampas";
export const BAJO_LA_MANTA = "Bajo la manta";

export const sigiloDeManta = (p: Participante): number => Math.max(0, formulaDe(p, `[${formulaDeObjeto(MANTA, "de Sigilo", ["Sigilo"])}]`));
/** Se queda debajo. */
export const ponerManta = (p: Participante): void => void (p.manta = true);

const renuncia = (a: "Movimiento" | "Ataque") => filasDeObjeto(MANTA, ["Sigilo"], { momento: "Mientras dure" }, { que: `Renunciar a ${a}` }).length > 0;
/** Se mueve o ataca: sale de la manta y se le ve. */
export function salirDeLaManta(c: Combate, p: Participante, por: "Movimiento" | "Ataque"): string | null {
  if (!p.manta || !renuncia(por)) return null;
  delete p.manta;
  descubrir(p);
  // Nadie se queda sin defensa por lo que haga al salir.
  for (const o of c.participantes) if (o.sorpresa?.de === p.nombre) delete o.sorpresa;
  return `${p.nombre} sale de debajo de la manta al ${por === "Ataque" ? "atacar" : "moverse"}: ya se le ve.`;
}

/** Por qué no puede lanzar desde el kit que lleva en el cuerpo, o null. */
export function motivoMecanismo(p: Participante | null | undefined, tecnica: string): string | null {
  if (!unaVezPorKit(KIT_DE_TRAMPAS)) throw new Error("La tabla del Kit de Trampas no dice que su golpe desde el cuerpo sea una vez por kit.");
  if (tecnica !== ID_ATAQUE_ARROJADIZO) return "Desde el Kit de Trampas que lleva en el cuerpo solo sale un Ataque Arrojadizo (BUKI002R).";
  return p?.kitSinSigilo ? `${p.nombre} ya ha usado el Kit de Trampas desde el cuerpo: solo vale una vez por kit.` : null;
}
/** Lo que suma a la tirada de ese golpe. */
export const sigiloDelMecanismo = (p: Participante): number => Math.max(0, formulaDe(p, `[${formulaDeObjeto(KIT_DE_TRAMPAS, "de Sigilo", ["Golpe sigiloso"])}]`));
