import { describe, expect, it } from "vitest";

import { ACEITE, empezarCombate, motivoAbura, pagarConInvocacion, registrarTecnica, resolverAtaque, type TecnicaLanzada } from "./combate.js";
import { costePorUnidad, extraPorUso, nombreDeUnidad } from "./unidades.js";
import { leerCosteTecnica } from "./pasivas.js";

// Abura Shotto (INSA001R; Ivan, 21-12-2026): bolas que se pegan y estallan con un Katon.
const cuerpo = { salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 };
const pj = { nombre: "Sala", atributos: { FUE: 20, DES: 30, CCK: 40, INT: 30 }, cuerpo };
const ren = { nombre: "Ren", atributos: { FUE: 10, DES: 10, CCK: 50, INT: 60 }, cuerpo };
const tec = (id: string, nombre: string, efectos: [number | null, string][], extra: Partial<TecnicaLanzada> = {}): TecnicaLanzada => ({ id, nombre, naturaleza: "Ninjutsu", nivel: 2, efectos: efectos.map(([valor, tipo]) => ({ valor, tipo })), ...extra });
const ABURA = () => tec("INSA001R", "Abura Shotto", [[20, "de Daño por explosión"]], { golpes: 2 });
const COSTE = "20 de Chakra del usuario y 15 de la invocación por proyectil";

describe("Abura Shotto", () => {
  it("cuesta 35 por bola, todo al usuario; hasta 3, +2 con Bolas extra", () => {
    expect(leerCosteTecnica(COSTE).activacion).toBeNull();
    expect(costePorUnidad(COSTE)).toBe(35);
    expect(nombreDeUnidad(COSTE)).toBe("proyectil");
    expect(extraPorUso([{ valor: null, tipo: "+2 proyectiles por uso" }])).toBe(2);
  });

  it("requiere su invocación en el combate", () => {
    const c = empezarCombate(pj, [ren]);
    const s = c.participantes.find((p) => p.nombre === "Sala")!;
    expect(motivoAbura(c, s, "INSA001R")).toContain("requiere la invocación");
    c.participantes.push({ ...c.participantes.find((p) => p.nombre === "Ren")!, nombre: "Salamandra", invocador: "Sala", efectos: [] });
    expect(motivoAbura(c, s, "INSA001R")).toBeNull();
  });

  it("las bolas se pegan sin daño y un Katon que llega las hace estallar", () => {
    const c = empezarCombate(pj, [ren]);
    const s = c.participantes.find((p) => p.nombre === "Sala")!;
    const r = c.participantes.find((p) => p.nombre === "Ren")!;
    const vida = r.vida;
    registrarTecnica(s, ABURA(), { combate: c });
    resolverAtaque(c, "Sala", "Ren", "ninguna");
    resolverAtaque(c, "Sala", "Ren", "ninguna");
    expect(r.vida).toBe(vida);
    expect(r.efectos.find((e) => e.nombre === ACEITE)).toMatchObject({ valor: 20, usos: 2 });
    registrarTecnica(s, tec("KATO001R", "Gōkakyū", [[10, "de Daño"]], { naturaleza: "Katon" }), { combate: c });
    const res = resolverAtaque(c, "Sala", "Ren", "ninguna");
    expect(JSON.stringify(res)).toContain("estallar 2 bolas");
    expect(r.vida).toBe(vida - 10 - 40);
    expect(r.efectos.some((e) => e.nombre === ACEITE)).toBe(false);
  });

  it("sin Katon no estallan", () => {
    const c = empezarCombate(pj, [ren]);
    const s = c.participantes.find((p) => p.nombre === "Sala")!;
    const r = c.participantes.find((p) => p.nombre === "Ren")!;
    registrarTecnica(s, ABURA(), { combate: c });
    resolverAtaque(c, "Sala", "Ren", "ninguna");
    registrarTecnica(s, tec("SUIT001R", "Suiton", [[10, "de Daño"]], { naturaleza: "Suiton" }), { combate: c });
    resolverAtaque(c, "Sala", "Ren", "ninguna");
    expect(r.efectos.some((e) => e.nombre === ACEITE)).toBe(true);
  });

  it("con un jefe, el jefe paga sus 15 por bola y el usuario 20; con una normal, nada aparte", () => {
    const c = empezarCombate(pj, [ren]);
    const s = c.participantes.find((p) => p.nombre === "Sala")!;
    const base = c.participantes.find((p) => p.nombre === "Ren")!;
    const normal = { ...base, nombre: "Salamandra", invocador: "Sala", efectos: [] };
    c.participantes.push(normal);
    expect(pagarConInvocacion(c, s, COSTE, 2, 70)).toBeNull();
    c.participantes.pop();
    const jefe = { ...base, nombre: "Hanzaki", invocador: "Sala", efectos: [], chakra: 100, chakraMax: 100, invocacion: { familia: "Sanshōuo", jefe: true } } as unknown as typeof base;
    c.participantes.push(jefe);
    const antes = s.chakra;
    expect(pagarConInvocacion(c, s, COSTE, 2, 70)).toContain("Hanzaki 30");
    expect(s.chakra).toBe(antes - 40);
    expect(jefe.chakra).toBe(70);
    // Si la lanza el propio jefe, el reparto es el mismo.
    expect(pagarConInvocacion(c, jefe, COSTE, 1, 35)).toContain("Sala paga 20");
    expect(jefe.chakra).toBe(55);
  });
});
