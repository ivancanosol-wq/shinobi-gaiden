import { describe, expect, it } from "vitest";

import { opcionesAprendizaje, puedeTirarElemento, tirarElemento, type CatalogoAprendizaje, type SituacionAprendizaje } from "./aprendizaje.js";
import { afinidadDeClan, caminoDeRama, eleccionElementalDe, elementosPrincipales, elementosSinTirada } from "./elementos.js";

const HYOUJI = "Raiton, Katon o Suiton (elegir 2 de los 3 caminos)";
const JIKI = "Jiton (Kekkei Genkai), que fusiona Fuuton y Doton; hay que elegir uno de los dos como elemento inicial.";

describe("afinidad del clan (normas 12)", () => {
  it("lee ninguno, los vetados y los elementos de un Kekkei Genkai", () => {
    expect(afinidadDeClan("Ninguno")).toMatchObject({ propios: [], vetados: [] });
    expect(afinidadDeClan("Ninguno").elementos).toHaveLength(5);
    expect(afinidadDeClan("Todos, excepto Fuuton")).toEqual({ propios: ["Katon", "Suiton", "Doton", "Raiton"], elementos: ["Katon", "Suiton", "Doton", "Raiton"], vetados: ["Fuuton"] });
    expect(afinidadDeClan("Yōton (Doton y Katon)").elementos).toEqual(["Katon", "Doton"]);
    expect(eleccionElementalDe(HYOUJI)).toMatchObject({ cuantos: 2, opciones: ["Katon", "Suiton", "Raiton"] });
    expect(eleccionElementalDe(JIKI)).toMatchObject({ cuantos: 1, opciones: ["Doton", "Fuuton"] });
    expect(caminoDeRama("Rama 1 (camino Raiton: Kuroi Kaminari)")).toBe("Raiton");
    expect(caminoDeRama("Rama 1")).toBeNull();
  });

  it("elementos sin tirada: el elegido, y después los que reclama el clan", () => {
    const de = (clan: string, afinidad: string, elementos: string[], eleccion: string[]) => elementosSinTirada({ clan, afinidad, elementos, eleccion });
    expect(de("Nara", "Ninguno", [], ["Raiton"])).toEqual(["Raiton"]);
    expect(de("Nara", "Ninguno", ["Raiton"], ["Raiton"])).toEqual([]);
    expect(de("Uchiha", "Ninguno", [], [])).toHaveLength(5); // PJ anterior al 22-12-2026
    expect(de("Jiki", JIKI, ["Doton"], ["Doton"])).toEqual(["Fuuton"]);
    expect(de("Hyouji", HYOUJI, ["Suiton"], ["Suiton", "Katon"])).toEqual(["Katon"]);
    expect(de("Hyouji", HYOUJI, ["Suiton", "Katon"], ["Suiton", "Katon"])).toEqual([]);
    expect(de("Sarutobi", "Katon, Fuuton, Doton", ["Katon"], ["Katon"])).toEqual(["Fuuton", "Doton"]);
    expect(elementosSinTirada({ clan: "Nara", afinidad: "Ninguno", elementos: [], eleccion: [], pendiente: "Katon" })).toEqual([]);
  });

  it("la tirada nunca da un elemento vetado", () => {
    const cuatro = ["Katon", "Suiton", "Doton", "Raiton"];
    expect(tirarElemento(cuatro, cuatro, undefined, ["Fuuton"])).toBeNull();
    expect(puedeTirarElemento({ elementos: cuatro, vetados: ["Fuuton"], eligeElemento: [], elementoPendiente: null } as never)).toBe(false);
  });
});

describe("técnicas elementales de aldea: solo de los principales (normas 10.2)", () => {
  const cat: CatalogoAprendizaje = { arboles: [], tecnicasGenerales: [], tecnicasAldea: [{ nombre: "Gōryūka", elemento: "Katon" }, { nombre: "Chidori", elemento: "Raiton" }] };
  const s = (elementos: string[], tecnicasAldea: { nombre: string; nivel: number }[] = [], afinidad = "Katon"): SituacionAprendizaje =>
    ({ nivelPJ: 5, clan: "Nara", elementos, principales: elementosPrincipales({ afinidad, eleccion: [] }), afinidad: [], elementoPendiente: null, eligeElemento: [], arboles: [], tecnicasAldea, tecnicasGenerales: [], npcs: [] });
  const bloqueo = (x: SituacionAprendizaje, n: string) => opcionesAprendizaje(x, cat).find((o) => o.titulo.startsWith(n))!.bloqueo;
  it("la del principal sí; la del segundo no; la ya aprendida sigue subiendo", () => {
    expect(bloqueo(s(["Katon", "Raiton"]), "Gōryūka")).toBeNull();
    expect(bloqueo(s(["Katon", "Raiton"]), "Chidori")).toMatch(/solo aprendes las de Katon/);
    expect(bloqueo(s(["Katon", "Raiton"], [{ nombre: "Chidori", nivel: 1 }]), "Chidori")).toBeNull();
    expect(bloqueo(s([]), "Gōryūka")).toMatch(/Exige tener Katon/);
    // Sin afinidad de clan no hay principales: ninguna elemental de aldea.
    expect(bloqueo(s(["Katon"], [], "Ninguno"), "Gōryūka")).toMatch(/no tiene afinidad/);
  });
  it("un clan con varios elementos concretos: todos son principales, una vez aprendidos (Ivan, 22-12-2026)", () => {
    expect(bloqueo(s(["Katon", "Raiton"], [], "Raiton y Katon"), "Chidori")).toBeNull();
    expect(bloqueo(s(["Katon"], [], "Raiton y Katon"), "Chidori")).toMatch(/Exige tener Raiton/);
    expect(elementosPrincipales({ afinidad: "Suiton, Fuuton (Hyōton)", eleccion: ["Fuuton"] })).toEqual(["Suiton", "Fuuton"]);
    expect(elementosPrincipales({ afinidad: "Todos, excepto Fuuton", eleccion: ["Katon"] })).toEqual(["Katon", "Suiton", "Doton", "Raiton"]);
    expect(elementosPrincipales({ afinidad: HYOUJI, eleccion: ["Raiton", "Suiton"] })).toEqual(["Raiton", "Suiton"]);
  });
});
