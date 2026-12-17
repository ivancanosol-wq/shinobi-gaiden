import { describe, expect, it } from "vitest";
import { costeConPasivas, efectosDe, leerCosteTecnica } from "./pasivas.js";
import { costePorUnidad, esRepartido, maximoDeUnidades,
  maximoPorNiveles, nombreDeUnidad, porUnidades, repartirDaño, unidadDe } from "./unidades.js";

describe("unidades y daño repartido (Ivan, 14-12-2026)", () => {
  it("abejas de los Kamizuru: daño y coste por enjambre, hasta 4", () => {
    const efectos = [{ valor: 6, tipo: "de Daño por Enjambre" }, { valor: 3, tipo: "de Resistencia al Veneno" }];
    expect(unidadDe("Pasiva · Nivel cero · 10 de Chakra por Enjambre · KAMI101B", efectos)).toBe("enjambre");
    expect(costePorUnidad("10 de Chakra por Enjambre")).toBe(10);
    expect(porUnidades(efectos, "enjambre", 3)).toEqual([{ valor: 18, tipo: "de Daño por Enjambre" }, { valor: 3, tipo: "de Resistencia al Veneno" }]);
    expect(maximoDeUnidades("enjambre", [{ efecto: "6 de Daño por Enjambre", descripcion: "Empieza con 1 enjambre y gana uno más con los niveles que adquiera en el árbol, hasta un máximo de 4." }])).toBe(4);
    expect(maximoDeUnidades("enjambre", [{ efecto: "2 de Enjambres Simultaneos - 3 de Bloqueo", descripcion: "" }])).toBe(2);
    // Ivan (17-12-2026): empieza con 1 y gana uno por cada nivel del árbol, hasta 4.
    const kami = [{ efecto: "6 de Daño por Enjambre", descripcion: "Empieza con 1 enjambre y gana uno más con los niveles que adquiera en el árbol, hasta un máximo de 4." }];
    expect([1, 2, 3, 6].map((n) => maximoDeUnidades("enjambre", kami, n))).toEqual([1, 2, 3, 4]);
    expect(maximoPorNiveles("Crea 1 abeja y gana una más con los niveles que adquiera en el árbol, hasta un máximo de 4.", 2)).toBe(2);
    expect(unidadDe("35 de Chakra por Clon", [])).toBe("clon");
    expect(unidadDe("20 de Chakra", [{ valor: 4, tipo: "de Daño" }])).toBeNull();
  });

  it("las demás que cobran por unidad: abejas, esferas, soles…", () => {
    expect(costePorUnidad("25 de Chakra por Abeja")).toBe(25);
    expect(nombreDeUnidad("10 de Chakra por Esfera")).toBe("esfera");
    expect(costePorUnidad("50 de Chakra, 15 de Chakra por Expansión")).toBe(0); // ya tiene un coste fijo
    expect(costePorUnidad("15 de Chakra por Turno")).toBe(0);
    expect(costeConPasivas({ naturaleza: "Especialidad", coste: leerCosteTecnica("25 de Chakra por Abeja") }, "activar", [])).toMatchObject({ chakra: 0 });
    const atr = { FUE: 10, DES: 10, CCK: 50, INT: 10 };
    expect(efectosDe("[CCK/2] de Chakra Drenado repartido entre las Abejas", atr, 2)).toEqual([{ valor: 25, tipo: "de Chakra Drenado" }]);
    expect(esRepartido("[CCK/2] de Chakra Drenado repartido entre las Abejas")).toBe(true);
    expect(repartirDaño([{ valor: 24, tipo: "de Daño por Enjambre" }], 2)).toEqual([{ valor: 12, tipo: "de Daño por Enjambre" }]);
  });

  it("repartido: el total entre los blancos", () => {
    expect(esRepartido("[CCK/2] de Daño repartido entre las Esferas")).toBe(true);
    expect(repartirDaño([{ valor: 25, tipo: "de Daño repartido entre las Esferas" }, { valor: 2, tipo: "de Destreza" }], 2)).toEqual([
      { valor: 12, tipo: "de Daño repartido entre las Esferas" },
      { valor: 2, tipo: "de Destreza" },
    ]);
  });
});
