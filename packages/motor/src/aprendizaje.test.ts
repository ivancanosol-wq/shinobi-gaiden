import { describe, expect, it } from "vitest";

import {
  aplicarAprendizaje,
  comprobarPedido,
  opcionesAprendizaje,
  puedeTirarElemento,
  tirarElemento,
  type CatalogoAprendizaje,
  type SituacionAprendizaje,
} from "./aprendizaje.js";

const ramas = (n: string) =>
  [1, 2, 3].map((rama) => ({ rama, nombre: `${n} ${rama}`, mejoras: ["a", "b", "c", "d", "e", "f"], especialidades: [`${n}E${rama}a`, `${n}E${rama}b`] }));
const cat: CatalogoAprendizaje = {
  arboles: [
    { nombre: "Nara", documento: "clan-konoha-nara", tipo: "CLAN", ramas: ramas("Nara") },
    { nombre: "Yang", documento: "elemento-yang", tipo: "YIN_YANG", ramas: ramas("Yang") },
    { nombre: "Katon", documento: "elemento-katon", tipo: "ELEMENTO", ramas: ramas("Katon") },
    { nombre: "Suiton", documento: "elemento-suiton", tipo: "ELEMENTO", ramas: ramas("Suiton") },
    { nombre: "Taijutsu", documento: "tecnicas-academia", tipo: "ACADEMIA", ramas: ramas("Tai") },
  ],
  tecnicasAldea: [{ nombre: "Rasengan", elemento: null }, { nombre: "Gōryūka", elemento: "Katon" }],
  tecnicasGenerales: [{ nombre: "Shunshin No Jutsu", elemento: null }],
};
const base = (): SituacionAprendizaje => ({
  nivelPJ: 3,
  clan: "Nara",
  elementos: [],
  afinidad: ["Katon", "Doton"],
  elementoPendiente: null,
  eligeElemento: [],
  arboles: [
    { nombre: "Clan Nara", documento: "clan-konoha-nara", tipo: "CLAN", compras: 0, estado: { ramas: [{ rama: 1, nivel: 1, mejoras: [] }], especialidades: [] } },
    { nombre: "Taijutsu", documento: "tecnicas-academia", tipo: "ACADEMIA", compras: 0, estado: { ramas: [{ rama: 1, nivel: 2, mejoras: [0, 1] }], especialidades: [] } },
  ],
  tecnicasAldea: [{ nombre: "Rasengan", nivel: 2 }],
  tecnicasGenerales: [],
  npcs: [],
});

describe("misión de aprendizaje (normas 10, 11 y 12)", () => {
  it("ofrece Yin/Yang y los rangos por compras; el clan pide maestro con Vínculo +10", () => {
    const o = opcionesAprendizaje(base(), cat);
    expect(o.filter((x) => x.objetivo.tipo === "arbol").map((x) => x.titulo)).toHaveLength(3); // Yang, 3 ramas
    const rama = o.find((x) => x.objetivo.tipo === "rama" && x.objetivo.documento === "clan-konoha-nara")!;
    expect(rama.rango).toBe("E") // árbol de la creación: la primera compra es de entrenamiento (Ivan, 9-12-2026);
    expect(rama.bloqueo).toMatch(/maestro de clan/);
    const s = base();
    s.npcs = [{ nombre: "Shikaku", papel: "maestro_clan", vinculo: 8, vivo: true }];
    expect(opcionesAprendizaje(s, cat).find((x) => x.objetivo.tipo === "rama")!.bloqueo).toMatch(/\+10/);
    s.npcs[0]!.vinculo = 10;
    expect(opcionesAprendizaje(s, cat).find((x) => x.objetivo.tipo === "rama" && x.objetivo.documento === "clan-konoha-nara")!.bloqueo).toBeNull();
    // Tras 3 compras en el clan ya no hace falta maestro y el rango es D.
    const t = base();
    t.arboles[0]!.compras = 3;
    expect(opcionesAprendizaje(t, cat).find((x) => x.objetivo.tipo === "rama" && x.objetivo.documento === "clan-konoha-nara")).toMatchObject({ rango: "D", bloqueo: null, maestro: null });
  });

  it("nivel de rama: sin tope por nivel del PJ, 2 mejoras libres y 1 especialidad (Ivan, 23-12-2026)", () => {
    const ok = opcionesAprendizaje(base(), cat);
    const tai = ok.find((x) => x.objetivo.tipo === "nivel" && x.objetivo.documento === "tecnicas-academia")!;
    expect(tai).toMatchObject({ bloqueo: null, mejorasQueElige: 2, especialidadesLibres: ["TaiE1a", "TaiE1b"] });
    const pedido = { tipo: "nivel" as const, documento: "tecnicas-academia", arbol: "Taijutsu", rama: 1, mejoras: [2, 3] };
    expect(comprobarPedido(ok, { ...pedido, mejoras: [0, 2], especialidad: "TaiE1a" })).toHaveProperty("motivo");
    expect(comprobarPedido(ok, pedido)).toMatchObject({ motivo: expect.stringMatching(/especialidad/) });
    expect(comprobarPedido(ok, { ...pedido, especialidad: "TaiE2a" })).toHaveProperty("motivo");
    expect(comprobarPedido(ok, { ...pedido, especialidad: "TaiE1a" })).toMatchObject({ rango: "E", objetivo: { mejoras: [2, 3], especialidad: "TaiE1a" } });
    const s = base();
    s.arboles[1]!.estado.ramas[0] = { rama: 1, nivel: 3, mejoras: [0, 1, 2, 3] };
    expect(opcionesAprendizaje(s, cat).find((x) => x.objetivo.tipo === "nivel" && x.objetivo.documento === "tecnicas-academia")!.bloqueo).toMatch(/nivel 3, el máximo/);
  });

  it("especialidad aparte: solo la que le falta a una rama para su nivel (academia sin la de la creación)", () => {
    const s = base();
    const esp = () => opcionesAprendizaje(s, cat).filter((x) => x.objetivo.tipo === "especialidad").map((x) => x.titulo);
    expect(esp()).toEqual(["Taijutsu: TaiE1a (rama 1)", "Taijutsu: TaiE1b (rama 1)"]);
    s.arboles[1]!.estado.especialidades = ["TaiE1b"];
    expect(esp()).toEqual([]);
  });

  it("técnicas de aldea y generales: nivel siguiente, tope y elemento (10.2)", () => {
    expect(opcionesAprendizaje(base(), cat).find((x) => x.titulo.startsWith("Rasengan"))!.bloqueo).toMatch(/como mucho a nivel 2/);
    const s = base();
    s.nivelPJ = 5;
    const o = opcionesAprendizaje(s, cat);
    expect(o.find((x) => x.titulo.startsWith("Rasengan"))).toMatchObject({ rango: "D", bloqueo: null }); // nivel 3
    expect(o.find((x) => x.titulo.startsWith("Rasengan"))!.objetivo).toMatchObject({ nivel: 3 });
    expect(o.find((x) => x.titulo.startsWith("Gōryūka"))!.bloqueo).toMatch(/Katon/);
    expect(o.find((x) => x.titulo.startsWith("Shunshin"))).toMatchObject({ rango: "E" });
  });

  it("elemento: tirada entre la afinidad y luego entre los demás (12)", () => {
    expect(tirarElemento([], ["Katon", "Doton"], () => 0)).toBe("Katon");
    expect(tirarElemento(["Katon", "Doton"], ["Katon", "Doton"], () => 0)).toBe("Suiton");
    expect(tirarElemento(["Katon", "Suiton", "Doton", "Fuuton", "Raiton"], [])).toBeNull();
    const s = base();
    expect(puedeTirarElemento(s)).toBe(true);
    s.elementoPendiente = "Katon";
    expect(puedeTirarElemento(s)).toBe(false);
    expect(opcionesAprendizaje(s, cat).filter((x) => x.objetivo.tipo === "arbol" && x.objetivo.documento === "elemento-katon")).toHaveLength(3);
  });

  it("aplica lo aprendido y suma la compra", () => {
    const f = {
      arboles: [{ arbol: "Taijutsu", documento: "tecnicas-academia", ramas: [{ rama: 1, nivel: 2, mejoras: [{ indice: 0, nombre: "a" }] }], especialidades: [] }],
      elementos: [],
      tecnicasAldea: [{ nombre: "Rasengan", nivel: 2 }],
      tecnicasGenerales: [],
      elementoPendiente: "Katon",
    };
    const a = aplicarAprendizaje(f, { tipo: "arbol", documento: "elemento-katon", nombre: "Katon", arbolTipo: "ELEMENTO", rama: 2 });
    expect(a.elementos).toEqual(["Katon"]);
    expect(a.elementoPendiente).toBeNull();
    expect(a.arboles[1]).toMatchObject({ arbol: "Katon", ramas: [{ rama: 2, nivel: 1 }], compras: 1 });
    const b = aplicarAprendizaje(a, { tipo: "nivel", documento: "tecnicas-academia", arbol: "Taijutsu", rama: 1, mejoras: [2, 3], especialidad: "Kage" }, ["a", "b", "c", "d"]);
    expect(b.arboles[0]!.ramas[0]).toMatchObject({ nivel: 3, mejoras: [{ indice: 0 }, { indice: 2, nombre: "c" }, { indice: 3, nombre: "d" }] });
    expect(b.arboles[0]!.compras).toBe(1);
    expect(b.arboles[0]!.especialidades).toEqual(["Kage"]);
    const c = aplicarAprendizaje(b, { tipo: "tecnica", clase: "aldea", nombre: "Rasengan", nivel: 3 });
    expect(c.tecnicasAldea).toEqual([{ nombre: "Rasengan", nivel: 3 }]);
    // Normas 11 (Ivan, 8-12-2026): la especialidad no cuenta como compra.
    const d = aplicarAprendizaje(c, { tipo: "especialidad", documento: "tecnicas-academia", arbol: "Taijutsu", especialidad: "Puño de Hierro" });
    expect(d.arboles[0]!.especialidades).toEqual(["Kage", "Puño de Hierro"]);
    expect(d.arboles[0]!.compras).toBe(1);
    expect(f.arboles[0]!.ramas[0]!.nivel).toBe(2); // no cambia el original
  });

  it("variantes de técnicas de aldea: se eligen al aprender su nivel y quedan en la ficha (normas 10.2)", () => {
    const c: CatalogoAprendizaje = { ...cat, tecnicasAldea: [{ nombre: "Rasengan", elemento: null, variantes: [{ nombre: "Hien", desde: 1 }, { nombre: "Chakra No Hari", desde: 2 }] }] };
    const sinVariante = opcionesAprendizaje({ ...base(), nivelPJ: 5, tecnicasAldea: [{ nombre: "Rasengan", nivel: 1 }] }, c);
    expect(sinVariante.find((x) => x.titulo.startsWith("Rasengan"))!.variantes).toEqual(["Hien", "Chakra No Hari"]);
    const s = { ...base(), nivelPJ: 5, tecnicasAldea: [{ nombre: "Rasengan", nivel: 1, variantes: ["Hien"] }] };
    const o = opcionesAprendizaje(s, c);
    const op = o.find((x) => x.titulo.startsWith("Rasengan"))!;
    expect(op.variantes).toEqual(["Chakra No Hari"]);
    expect(comprobarPedido(o, { tipo: "tecnica", clase: "aldea", nombre: "Rasengan", nivel: 2, variante: "Hien" })).toHaveProperty("motivo");
    const ok = comprobarPedido(o, { tipo: "tecnica", clase: "aldea", nombre: "Rasengan", nivel: 2, variante: "Chakra No Hari" });
    if ("motivo" in ok) throw new Error(ok.motivo);
    const f = aplicarAprendizaje({ arboles: [], elementos: [], tecnicasAldea: [{ nombre: "Rasengan", nivel: 1, variantes: ["Hien"] }], tecnicasGenerales: [] }, ok.objetivo);
    expect(f.tecnicasAldea).toEqual([{ nombre: "Rasengan", nivel: 2, variantes: ["Hien", "Chakra No Hari"] }]);
  });
  it("pacto de invocación: lo enseña su titular con Vínculo +10, solo uno y permanente (normas 11 y 16.1)", () => {
    const c: CatalogoAprendizaje = {
      ...cat,
      arboles: [
        ...cat.arboles,
        { nombre: "Gama", documento: "tecnicas-invocaciones", tipo: "INVOCACION", ramas: ramas("Gama") },
        { nombre: "Serpientes", documento: "tecnicas-invocaciones", tipo: "INVOCACION", ramas: ramas("Ser") },
      ],
    };
    const sin = opcionesAprendizaje(base(), c).filter((o) => o.titulo.startsWith("Pacto de Gama"));
    expect(sin).toHaveLength(3);
    expect(sin[0]!.bloqueo).toMatch(/titular/);
    expect(sin[0]!.rango).toBe("E");
    const flojo = opcionesAprendizaje({ ...base(), npcs: [{ nombre: "Jiro", papel: "titular_pacto", vinculo: 4, vivo: true, pacto: "Gama" }] }, c);
    expect(flojo.find((o) => o.titulo.startsWith("Pacto de Gama"))!.bloqueo).toMatch(/Vínculo \+10/);
    const s = { ...base(), npcs: [{ nombre: "Jiro", papel: "titular_pacto", vinculo: 12, vivo: true, pacto: "Gama" }] };
    const o = opcionesAprendizaje(s, c);
    const gama = o.find((x) => x.titulo.startsWith("Pacto de Gama"))!;
    expect(gama.bloqueo).toBeNull();
    expect(gama.maestro).toEqual({ papel: "titular_pacto", nombre: "Jiro" });
    expect(o.find((x) => x.titulo.startsWith("Pacto de Serpientes"))!.bloqueo).toMatch(/titular/);
    const pedido = comprobarPedido(o, { tipo: "arbol", documento: "tecnicas-invocaciones", nombre: "Gama", arbolTipo: "INVOCACION", rama: 1 });
    if ("motivo" in pedido) throw new Error(pedido.motivo);
    expect((pedido.objetivo as { nombre: string }).nombre).toBe("Gama");
    // Con el pacto ya firmado no sale ningún otro; sí las ramas del suyo.
    const con: SituacionAprendizaje = {
      ...s,
      pacto: "Gama",
      arboles: [...s.arboles, { nombre: "Gama", documento: "tecnicas-invocaciones", tipo: "INVOCACION", compras: 1, estado: { ramas: [{ rama: 1, nivel: 1, mejoras: [] }], especialidades: [] } }],
    };
    const o2 = opcionesAprendizaje(con, c);
    expect(o2.some((x) => x.titulo.startsWith("Pacto de"))).toBe(false);
    expect(o2.find((x) => x.titulo === "Gama: rama 2 (Gama 2)")!.rango).toBe("D");
    expect(o2.some((x) => x.titulo.startsWith("Serpientes:"))).toBe(false);
  });

  it("Senjutsu: exige pacto y nivel 15; todas sus misiones son de rango A (normas 10.1)", () => {
    const c: CatalogoAprendizaje = { ...cat, arboles: [...cat.arboles, { nombre: "Senjutsu (Gama)", documento: "tecnicas-senjutsu", tipo: "SENJUTSU", ramas: ramas("Sen") }] };
    const sinPacto = opcionesAprendizaje({ ...base(), nivelPJ: 16 }, c).find((x) => x.titulo.startsWith("Senjutsu"))!;
    expect(sinPacto.bloqueo).toMatch(/pacto/);
    expect(sinPacto.rango).toBe("A");
    expect(opcionesAprendizaje({ ...base(), pacto: "Gama", nivelPJ: 14 }, c).find((x) => x.titulo.startsWith("Senjutsu"))!.bloqueo).toMatch(/nivel 15/);
    expect(opcionesAprendizaje({ ...base(), pacto: "Gama", nivelPJ: 15 }, c).find((x) => x.titulo.startsWith("Senjutsu"))!.bloqueo).toBeNull();
    const con: SituacionAprendizaje = {
      ...base(),
      pacto: "Gama",
      nivelPJ: 15,
      arboles: [{ nombre: "Senjutsu (Gama)", documento: "tecnicas-senjutsu", tipo: "SENJUTSU", compras: 1, estado: { ramas: [{ rama: 1, nivel: 1, mejoras: [] }], especialidades: [] } }],
    };
    const o = opcionesAprendizaje(con, c).filter((x) => x.titulo.startsWith("Senjutsu (Gama):"));
    expect(o.length).toBeGreaterThan(0);
    expect(o.every((x) => x.rango === "A")).toBe(true);
  });
});

describe("incompatibilidades al aprender (normas 7)", () => {
  it("Incompatibilidad Elemental: no tira ni aprende elementos", async () => {
    const { incompatibilidades, puedeTirarElemento } = await import("./aprendizaje.js");
    const s = { defectos: ["Incompatibilidad Elemental"], elementoPendiente: null, eligeElemento: [], elementos: [] } as never;
    expect(incompatibilidades(s)).toEqual({ elementos: true, yin: false, yang: false });
    expect(puedeTirarElemento(s)).toBe(false);
    expect(puedeTirarElemento({ ...(s as object), defectos: [] } as never)).toBe(true);
  });
});
