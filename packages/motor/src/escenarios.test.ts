import { describe, expect, it } from "vitest";

import { describirEscenario, empezarCombate, prepararEscenario } from "./combate.js";
import { ESCENARIOS, escenarioDe, listaDeEscenarios } from "./escenarios.js";

// Biblioteca de escenarios (Ivan, 20-12-2026).
const cuerpo = { salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 };
const pj = { nombre: "Shikaku", atributos: { FUE: 20, DES: 30, CCK: 40, INT: 30 }, cuerpo };
const ren = { nombre: "Ren", atributos: { FUE: 10, DES: 10, CCK: 50, INT: 60 }, cuerpo };

describe("biblioteca de escenarios", () => {
  it("nombres únicos; se encuentran sin tildes y con la aldea delante", () => {
    const nombres = ESCENARIOS.map((e) => e.nombre.toLowerCase());
    expect(new Set(nombres).size).toBe(nombres.length);
    expect(escenarioDe("konoha: valle del fin")?.nombre).toBe("Valle del Fin");
    expect(escenarioDe("Bosque de la muerte")?.aldea).toBe("Konoha");
    expect(escenarioDe("Mercado de Cocos")).toBeUndefined();
    expect(listaDeEscenarios()).toContain("En cualquier aldea: Puertas de la aldea");
  });

  it("Llanura sin nada y Estadio del examen cerrado por muros, en cualquier aldea (21-12-2026)", () => {
    expect(escenarioDe("llanura")).toMatchObject({ fuera: true, elementos: [] });
    const estadio = escenarioDe("Estadio del examen")!;
    expect(estadio.aldea).toBeUndefined();
    expect(estadio.fuera).toBeUndefined();
    const m = estadio.elementos.filter((x) => x.tipo === "obstaculo");
    expect(m.every((x) => x.nombre.startsWith("Muro") && x.altura === 15)).toBe(true);
    // Ovalado (120 × 80 m de campo): el muro en el óvalo y sin huecos entre tramos.
    for (const x of m) expect((x.x / 62.5) ** 2 + (x.y / 42.5) ** 2).toBeCloseTo(1, 1);
    m.forEach((x, i) => {
      const y = m[(i + 1) % m.length]!;
      expect(Math.hypot(x.x - y.x, x.y - y.y)).toBeLessThanOrEqual(2 * x.radio!);
    });
  });

  it("ningún elemento tapa el punto de salida del PJ (0, 0), salvo cuevas y agua", () => {
    for (const e of ESCENARIOS)
      for (const x of e.elementos.filter((x) => x.tipo === "obstaculo")) {
        const dentro = x.radio !== undefined ? Math.hypot(x.x, x.y) <= x.radio : Math.abs(x.x) <= (x.ancho ?? 1) / 2 && Math.abs(x.y) <= (x.largo ?? 1) / 2;
        expect(dentro, `${e.nombre}: ${x.nombre}`).toBe(false);
      }
  });

  it("al narrador, cada turno, el lugar por su nombre y solo lo añadido", () => {
    const c = empezarCombate(pj, [ren]);
    const lugar = escenarioDe("Bosque")!;
    prepararEscenario(c, {
      posiciones: [{ nombre: "Shikaku", x: 0, y: 0 }, { nombre: "Ren", x: 0, y: 12 }],
      elementos: [...lugar.elementos, { nombre: "Carreta", tipo: "obstaculo", x: 3, y: 3, radio: 1 }],
      lugar: { nombre: lugar.nombre, elementos: lugar.elementos.length },
      sol: "este",
    });
    const breve = describirEscenario(c, { breve: true });
    expect(breve).toContain("Lugar: Bosque (su terreno lo tiene el motor).");
    expect(breve.find((l) => l.startsWith("Terreno añadido"))).toContain("Carreta");
    expect(breve.join("\n")).not.toContain("Árbol 1");
    expect(describirEscenario(c).join("\n")).toContain("Árbol 1");
    // Cambiar solo las posiciones conserva el lugar.
    prepararEscenario(c, { posiciones: [{ nombre: "Ren", x: 2, y: 8 }] });
    expect(c.mapa!.lugar).toBe("Bosque");
  });
});
