/**
 * Combate: Suiryū No Haha (TERU203E; Ivan, 23-12-2026): los dragones menores del Suiryūdan.
 *
 * Al lanzarlo, su `variante` dice en cuántos lo divide («1 mediano y 2 pequeños»). El grande no cambia.
 * Un mediano usa 2 puntos del Modificador de Control de Chakra y lleva la mitad del daño base; un
 * pequeño, 1 y nada del daño base. Los dos conservan la Presión, las mejoras y las especialidades. Con
 * algún mediano, quien los guía no se mueve. Gastan agua: 2 m de radio el mediano y 1 el pequeño.
 *
 * Decisiones de Claude: un río, un lago o el mar no se gastan; cada dragón ataca una vez por turno, sin
 * gastar acción ni Chakra, desde donde está él, que es donde lo dejó el turno anterior; al chocar (golpe,
 * bloqueo o choque) se disipa y, si lo esquivan, se queda junto a quien lo esquivó; siguen aunque el
 * grande ya se haya disipado; se deshacen si cae su dueño o si los deja (desactivar_tecnica TERU203E).
 */
import { declararSinAccion } from "./aldea.js";
import { estaInconsciente, type Defensa, type ResultadoAtaque } from "./ataque.js";
import { conPendiente, controlaJugador, type Combate, type Dragon, type Participante, type Pendiente, type TecnicaLanzada } from "./base.js";
import { aguaParaGastar, gastarAgua } from "./fuentes.js";
import { dañoDe } from "./medidores.js";
import { distanciaPlana } from "./posiciones.js";
import { delBandoPJ, normal } from "./preparar.js";
import { formulaDe } from "./tecnicas.js";
import { haciaDonde } from "./terreno.js";

export const SUIRYUDAN = "TERU002R";
export const HAHA = "TERU203E";
export const SIN_DIVIDIR = "Sin dividir";
const PUNTOS = { mediano: 2, pequeño: 1 } as const;
const plural = (n: number, que: string) => `${n} ${que}${n > 1 ? "s" : ""}`;
const redondo = (n: number) => Math.round(n * 10) / 10 + 0;

/** «1 mediano y 2 pequeños» → cuántos; null si no se entiende. */
export function leerDragones(variante: string | undefined): { medianos: number; pequeños: number } | null {
  const v = normal(variante ?? "").trim();
  if (!v || v === normal(SIN_DIVIDIR)) return { medianos: 0, pequeños: 0 };
  const cuantos = (re: RegExp) => Number(re.exec(v)?.[1] ?? 0);
  const r = { medianos: cuantos(/(\d+)\s+(?:dragon(?:es)?\s+)?mediano/), pequeños: cuantos(/(\d+)\s+(?:dragon(?:es)?\s+)?peque/) };
  return r.medianos + r.pequeños ? r : null;
}

const gastoDe = (d: { medianos: number; pequeños: number }) => d.medianos * PUNTOS.mediano + d.pequeños * PUNTOS.pequeño;

/** Por qué no puede dividirlo así, o null. */
export function motivoDragones(c: Combate, p: Participante, id: string, variante: string | undefined): string | null {
  if (id !== SUIRYUDAN || !variante) return null;
  const d = leerDragones(variante);
  if (!d) return `Di cuántos dragones: «1 mediano y 2 pequeños», «3 pequeños»…`;
  const gasto = gastoDe(d);
  if (!gasto) return null;
  if (!p.especialidades?.includes(HAHA)) return `Solo divide el Suiryūdan quien tiene Suiryū No Haha (${HAHA}).`;
  if (!c.mapa || !p.pos) return "Suiryū No Haha necesita el escenario del combate.";
  const puntos = formulaDe(p, "MCCKx1");
  const usados = (p.dragones ?? []).reduce((s, x) => s + PUNTOS[x.clase], 0);
  if (usados + gasto > puntos) return `${p.nombre} mantiene dragones por ${puntos} puntos (mediano 2, pequeño 1)${usados ? `, ya usa ${usados}` : ""} y esos son ${gasto}.`;
  const hay = aguaParaGastar(c, p);
  return hay + 0.05 < gasto ? `Esos dragones gastan ${gasto} m de radio de agua y cerca de ${p.nombre} hay ${redondo(hay)}.` : null;
}

/** Los repartos que le caben ahora, para las ventanas del turno. */
export function repartosDeDragones(c: Combate, p: Participante, id: string): string[] {
  if (id !== SUIRYUDAN || !p.especialidades?.includes(HAHA)) return [];
  const res: string[] = [];
  const puntos = formulaDe(p, "MCCKx1");
  for (let m = Math.floor(puntos / 2); m >= 0; m--)
    for (let q = puntos - m * 2; q >= 0; q--) {
      const v = [m ? plural(m, "mediano") : "", q ? plural(q, "pequeño") : ""].filter(Boolean).join(" y ");
      if (v && !motivoDragones(c, p, id, v)) res.push(v);
    }
  return res.length ? [SIN_DIVIDIR, ...res] : [];
}

/** Con lo que ataca cada uno: el Suiryūdan con sus mejoras y sin el daño base que no hereda. */
function golpeDe(t: TecnicaLanzada, clase: Dragon["clase"]): TecnicaLanzada {
  const base = t.dañoBase ?? dañoDe(t);
  const daño = Math.max(0, dañoDe(t) - base) + (clase === "mediano" ? Math.floor(base / 2) : 0);
  const { variante: _v, tiro: _t, centro: _c, ola: _o, coste: _k, ...resto } = t;
  return { ...resto, nombre: `${t.nombre} (dragón ${clase})`, dañoBase: clase === "mediano" ? Math.floor(base / 2) : 0, efectos: [{ valor: daño, tipo: "de Daño" }, ...t.efectos.filter((e) => e.valor === null || !/^de dano$/.test(normal(e.tipo).trim())).map((e) => ({ ...e }))] };
}

/** Al lanzar el Suiryūdan dividido: gasta el agua y aparecen a los lados de quien lo lanza. */
export function crearDragones(c: Combate | undefined, p: Participante, t: TecnicaLanzada): string[] {
  const d = t.id === SUIRYUDAN ? leerDragones(t.variante) : null;
  if (!d || !gastoDe(d) || !c?.mapa || !p.pos) return [];
  const agua = gastarAgua(c, p, gastoDe(d));
  const h = haciaDonde(c, p);
  const l = distanciaPlana(p.pos, h) || 1;
  const u = { x: (h.x - p.pos.x) / l, y: (h.y - p.pos.y) / l };
  const hay = p.dragones ?? [];
  let n = Math.max(0, ...hay.map((x) => x.n));
  const nuevos = (["mediano", "pequeño"] as const).flatMap((clase) => Array.from({ length: clase === "mediano" ? d.medianos : d.pequeños }, () => clase));
  p.dragones = [
    ...hay,
    ...nuevos.map((clase, i): Dragon => {
      // Uno a cada lado, cada vez más abiertos.
      const lado = (i % 2 ? -1 : 1) * (1.5 + Math.floor(i / 2) * 1.5);
      return { n: ++n, clase, x: redondo(p.pos!.x - u.y * lado), y: redondo(p.pos!.y + u.x * lado), tecnica: golpeDe(t, clase), nuevo: true };
    }),
  ];
  contar(p);
  return [`Suiryū No Haha: ${[d.medianos ? plural(d.medianos, "dragón mediano").replace("dragón medianos", "dragones medianos") : "", d.pequeños ? plural(d.pequeños, "dragón pequeño").replace("dragón pequeños", "dragones pequeños") : ""].filter(Boolean).join(" y ")}${agua}. Cada uno ataca por su cuenta una vez por turno (resolver_ataque con su ID)${d.medianos ? `; con algún mediano, ${p.nombre} no puede moverse` : ""}`];
}

/** Lo que mantiene: con algún mediano no se mueve (nivel 0; `QUIETO_MIENTRAS_MANTIENE`). */
function contar(p: Participante): void {
  p.mantenidas = p.mantenidas.filter((m) => m.id !== HAHA);
  if (!p.dragones?.length) return void delete p.dragones;
  p.mantenidas.push({ id: HAHA, nombre: "Suiryū No Haha", porTurno: 0, nivel: p.dragones.some((d) => d.clase === "mediano") ? 0 : 1 });
}

function declarar(c: Combate, p: Participante, d: Dragon, respuesta?: string): string {
  const id = `${HAHA}:${d.n}`;
  delete d.nuevo;
  declararSinAccion(c, p, { ...d.tecnica, id, efectos: d.tecnica.efectos.map((e) => ({ ...e })), dragon: { n: d.n, desde: { x: d.x, y: d.y } } }, respuesta, controlaJugador(c, p));
  return `«${id}» (${d.clase}, en (${d.x}, ${d.y}), ${dañoDe(d.tecnica)} de Daño)`;
}

/** Tras declarar el Suiryūdan: sus dragones nuevos atacan ese mismo turno. */
export function declararDragones(c: Combate, p: Participante, respuesta?: string): void {
  for (const d of p.dragones ?? []) if (d.nuevo) declarar(c, p, d, respuesta);
}

/** Al empezar un turno: los que siguen en pie vuelven a atacar, sin gastar acción. */
export function dragonesDelTurno(c: Combate, respuesta?: string): string[] {
  return c.participantes.flatMap((p) => {
    if (!p.dragones) return [];
    if (p.escapado || estaInconsciente(p) || !p.mantenidas.some((m) => m.id === HAHA)) {
      p.dragones = [];
      contar(p);
      return [`Los dragones de ${p.nombre} se deshacen.`];
    }
    const suyo = controlaJugador(c, p);
    return [`Dragones de ${p.nombre}: ${p.dragones.map((d) => declarar(c, p, d, respuesta)).join(", ")}. ${suyo ? "Si los manda atacar" : "Atacan"}, resolver_ataque con su ID, sin gastar acción${suyo ? "" : " («fuera_de_alcance» si no va a por nadie)"}.`];
  });
}

/** El dragón contra uno: sale de donde está él; si choca, se disipa, y si lo esquivan se queda a su lado. */
export function resolverDragon(c: Combate, a: Participante, o: Participante, p: Pendiente, defensa: Defensa, opciones: { tecnica?: string; respuesta?: string }, resolver: () => ResultadoAtaque | { motivo: string }): ResultadoAtaque | { motivo: string } {
  const { n, desde } = p.tecnica.dragon!;
  const { pos, mira } = a;
  const estaba = o.pos;
  a.pos = { ...desde };
  let r: ResultadoAtaque | { motivo: string };
  try {
    r = conPendiente(c, a, o, opciones, resolver);
  } finally {
    a.pos = pos;
    a.mira = mira;
  }
  const d = a.dragones?.find((x) => x.n === n);
  if ("motivo" in r || !d) return r;
  if (r.receptor || defensa === "bloqueo" || defensa === "choque" || defensa === "reflejo") {
    a.dragones = a.dragones!.filter((x) => x !== d);
    contar(a);
    return { ...r, resumen: `${r.resumen} El dragón ${d.clase} se disipa${a.dragones ? `; a ${a.nombre} le quedan ${a.dragones.length}` : ""}.` };
  }
  if (defensa === "esquiva" && estaba) {
    const l = distanciaPlana(desde, estaba);
    const k = l > 1.5 ? (l - 1.5) / l : 0;
    Object.assign(d, { x: redondo(desde.x + (estaba.x - desde.x) * k), y: redondo(desde.y + (estaba.y - desde.y) * k) });
  }
  return r;
}

/** Para el mapa. */
export const dragonesDe = (c: Combate) =>
  c.participantes.flatMap((p) => (p.inadvertido?.posicion ? [] : (p.dragones ?? []).map(({ n, clase, x, y }) => ({ nombre: `Dragón ${clase} ${n} de ${p.nombre}`, clase, x, y, rival: !delBandoPJ(c, p) }))));
