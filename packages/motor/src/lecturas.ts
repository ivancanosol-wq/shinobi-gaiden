/**
 * Cómo lee el motor formas de escribir el Efecto propias de los pactos (Ivan, 22-12-2026),
 * sin cambiar el texto de las técnicas.
 */
import type { EfectoCalculado } from "./pasivas.js";

const clave = (t: string) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();

/** El daño de estas técnicas y de sus mejoras no va en un golpe suyo, sino en los golpes o las armas que potencian. */
const LECTURAS: Record<string, [RegExp, string]> = {
  INTO002R: [/^de dano$/, "de Daño a golpes blancos y taijutsus"], // Tsume
  INSA003R: [/^(de dano|al dano de la tecnica)$/, "de Daño a golpes blancos y taijutsus"], // Yūdokuna Tatchi
  INMO001R: [/^de dano( del (bo|baston))?$/, "de Daño del bastón"], // Henge: Kongōnyoi
  INSA202E: [/^de dano( del arma)?$/, "de Daño del arma"], // Doku Heiki No Sakusei
  INSA203E: [/^de dano( extra)?$/, "de Daño extra"], // Enjō Nōryoku
};
export function lecturaDe(id: string | undefined, efectos: EfectoCalculado[]): EfectoCalculado[] {
  const l = id ? LECTURAS[id] : undefined;
  if (!l) return efectos;
  return efectos.map((e) => (e.valor !== null && l[0].test(clave(e.tipo)) ? { valor: e.valor, tipo: l[1] } : e));
}

/**
 * Línea «Daño:» de las técnicas de invocación, como efecto que lee el motor, o "":
 * - «[CCKx1]»: ese Daño.
 * - «[CCKx2] + [CCK/2] de daño extra» (Kame Tsufu): un solo golpe con los dos.
 * - «[CCK/2] · inmoviliza la parte mordida 1 turno» (Kame Hasami): el Daño y no puede moverse.
 * - «[CCKx1]. Inmoviliza al objetivo **2 turnos**» (Yatai Kuzushi): el Daño y queda inmovilizado.
 * - «[CCK/2] por proyectil» (Tsuba Haki): el de cada una.
 * - «embestida [CCKx1], mordisco [CCK/2]. La embestida…» (Sanhebi): dos variantes.
 * - «[CCKx1]. Si impacta en herida abierta, paraliza…» (Doku Outsu): el Daño y el paro cardíaco.
 * - «[CCK/2] por mordisco + veneno [MCCKx1] por turno» (Sen'Eijashu): el de cada mordisco.
 * Si su texto dice que vale la mitad en un choque, se añade. Lo aplica sapos-serpientes.ts.
 * Las demás (varios ataques, veneno, condiciones) no se leen: hay que decidirlas una a una.
 */
export function efectoDeLineaDeDaño(textoTecnica: string): string {
  const linea = /\*\*Daño:\*\*\s*(.+?)\.?\s*$/m.exec(textoTecnica)?.[1];
  if (!linea) return "";
  const F = "(\\[[^\\[\\]]+\\])";
  const aplasta = new RegExp(`^${F}\\. Inmoviliza al objetivo \\*\\*(\\d+) turnos\\*\\*$`, "i").exec(linea);
  if (aplasta) return `${aplasta[1]} de Daño - ${aplasta[2]} de turnos inmovilizado`;
  const embiste = new RegExp(`^embestida ${F}, mordisco ${F}\\. La embestida ignora jutsus no físicos y hace el \\*\\*doble a estructuras\\*\\*`, "i").exec(linea);
  if (embiste) return `${embiste[1]} de Daño - doble a defensas físicas (Embestida) - ${embiste[2]} de Daño (Mordisco)`;
  if (linea.includes("**")) return "";
  const cada = new RegExp(`^${F} por proyectil$`, "i").exec(linea);
  if (cada) return `${cada[1]} de Daño`;
  const paro = new RegExp(`^${F}\\. Si impacta en herida abierta, paraliza al objetivo .* muere por paro cardíaco al tercer turno$`, "i").exec(linea);
  if (paro) return `${paro[1]} de Daño - paro cardíaco si sangraba`;
  const venenosa = new RegExp(`^${F} por mordisco \\+ veneno ${F} por turno$`, "i").exec(linea);
  if (venenosa) return `${venenosa[1]} de Daño - ${venenosa[2]} de veneno por turno${/valen la mitad en choque de jutsus/i.test(textoTecnica) ? " - mitad en choque" : ""}`;
  if (/^\[[^\[\]]+\]$/.test(linea)) return `${linea} de Daño`;
  const extra = /^(\[[^\[\]]+\]) \+ (\[[^\[\]]+\]) de daño extra$/i.exec(linea);
  if (extra) return `${extra[1]} de Daño - ${extra[2]} de Daño`;
  const muerde = /^(\[[^\[\]]+\]) · inmoviliza la parte mordida (\d+) turnos?$/i.exec(linea);
  return muerde ? `${muerde[1]} de Daño - ${muerde[2]} de turnos sin moverse` : "";
}
