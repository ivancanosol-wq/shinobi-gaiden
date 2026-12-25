import { describe, expect, it } from "vitest";

import {
  aplicarPasivasPermanentes,
  atributosEnCombate,
  bonosDeFicha,
  desactivarMantenida,
  estaInconsciente,
  resistenciasDeFicha,
  reduccionVision,
  desactivarTecnica,
  buscarParticipante,
  cambiarTamano,
  efectosAlCuerpo,
  entablarTaijutsu,
  romperEntablado,
  motivoSoloDefensa,
  empezarCombate,
  estadoCombate,
  finDeTurno,
  motivoCooldown,
  motivoDeclaradas,
  declaradaIgnoraCooldown,
  nivelIntensidad,
  registrarTecnica,
  palabraIchigi,
  motivoDesarmado,
  quienAplica,
  liberar,
  motivoInmovilizado,
  regenerarChakra,
  prepararRecursos,
  prepararEscena,
  marcarSorpresa,
  reflejarGenjutsu,
  cambiarEscena,
  tomarPildora,
  motivoPildora,
  atacarEnjambres,
  gastarRecurso,
  resistir,
  resolverAtaque,
  tieneVentajaElemental,
  tiradaSigilo,
  busquedaExtra,
  puntosDeVision,
  type TecnicaLanzada,
  type Participante,
  mover,
  prepararEscenario,
} from "./combate.js";
import { efectosDe } from "./pasivas.js";

const cuerpo = { salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 };
// PJ: DES 30 (M2), INT 30 (M2) → potencial de Esquiva 4; FUE 20 + CCK 40 → Bloqueo 60.
const pj = { nombre: "Takeo", atributos: { FUE: 20, DES: 30, CCK: 40, INT: 30 }, cuerpo };
// NPC con su propia ficha: CCK 50 → M3.
const ren = { nombre: "Ren", atributos: { FUE: 10, DES: 10, CCK: 50, INT: 60 }, cuerpo };

const tec = (id: string, nombre: string, naturaleza: string, nivel: number, efectos: [number | null, string][]): TecnicaLanzada => ({
  id,
  nombre,
  naturaleza,
  nivel,
  efectos: efectos.map(([valor, tipo]) => ({ valor, tipo })),
});
const katon = tec("KATO001R", "Bola de fuego", "Katon", 1, [[40, "de Daño"], [6, "de nivel de Lesión por Quemadura"]]);
const fuuton = tec("FUUT001R", "Ráfaga", "Fuuton", 1, [[45, "de Daño"]]);
const esquiva = tec("DEFE001R", "Esquiva", "Taijutsu", 1, [[4, "de Potencial de Esquiva"]]);
const bloqueo = tec("DEFE002R", "Bloqueo", "Taijutsu", 0, [[60, "de Resistencia"]]);

describe("combate (normas 13 y 14)", () => {
  it("cada luchador usa su propia ficha: Vida y Chakra con la fórmula 6.3", () => {
    const c = empezarCombate(pj, [ren, { ...ren, nombre: "Bandidos", miembros: 3 }]);
    const [t, r, g] = c.participantes;
    expect(t!.esPJ).toBe(true);
    expect(t!.vidaMax).toBe(10 * 10 + 5 * 10 + 5 * 10 + 2 * 20 + 30 + 40 + 2 * 30);
    expect(r!.vidaMax).toBe(10 * 10 + 5 * 10 + 5 * 10 + 2 * 10 + 10 + 50 + 2 * 60);
    // 13.9: grupo de 3 → PV de uno × 3 ÷ 2.
    expect(g!.vidaMax).toBe(Math.floor((r!.vidaMax * 3) / 2));
  });

  it("sin defensa impacta siempre, con daño y efectos (13.1)", () => {
    const c = empezarCombate(pj, [ren]);
    registrarTecnica(c.participantes[1]!, katon);
    const r = resolverAtaque(c, "Ren", "Takeo", "ninguna");
    expect(r).toMatchObject({ daño: 40, receptor: "Takeo", efectos: [{ nombre: "Lesión", valor: 6, nivel: "básico" }] });
    expect(c.participantes[0]!.cuerpoActual.velocidad).toBe(9);
  });

  it("esquiva: nivel suficiente y potencial; +1 con ventaja de Velocidad (13.4, 13.8)", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    registrarTecnica(t!, esquiva);
    registrarTecnica(r!, katon);
    expect(resolverAtaque(c, "Ren", "Takeo", "esquiva")).toMatchObject({ daño: 0 });
    expect(t!.esquiva!.potencial).toBe(3);
    registrarTecnica(r!, { ...katon, nivel: 2 });
    expect(resolverAtaque(c, "Ren", "Takeo", "esquiva")).toHaveProperty("motivo");
    registrarTecnica(r!, { ...katon, efectos: [...katon.efectos, { valor: 2, tipo: "de Velocidad" }] });
    resolverAtaque(c, "Ren", "Takeo", "esquiva");
    expect(t!.esquiva!.potencial).toBe(1);
    expect(resolverAtaque(c, "Ren", "Takeo", "esquiva")).toHaveProperty("motivo");
  });

  it("bloqueo: la resistencia se gasta y el excedente pasa con los efectos", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    registrarTecnica(t!, bloqueo);
    registrarTecnica(r!, katon);
    expect(resolverAtaque(c, "Ren", "Takeo", "bloqueo")).toMatchObject({ daño: 0, efectos: [] });
    expect(t!.bloqueo!.resistencia).toBe(20);
    expect(resolverAtaque(c, "Ren", "Takeo", "bloqueo")).toMatchObject({ daño: 20, efectos: [{ nombre: "Lesión" }] });
  });

  it("choque: la diferencia sigue y la ventaja elemental suma MCCKx10 (12, 13.7)", () => {
    expect(tieneVentajaElemental("Katon", "Fuuton")).toBe(true);
    expect(tieneVentajaElemental("Fūton", "Katon")).toBe(false);
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    registrarTecnica(r!, katon); // 40 + 30 (Ren, M3) = 70
    registrarTecnica(t!, { ...fuuton, choque: { daño: 0 } }); // 45
    const res = resolverAtaque(c, "Ren", "Takeo", "choque");
    expect(res).toMatchObject({ daño: 25, receptor: "Takeo" });
  });

  it("Ippan No Chikara (DEFE302E): ventaja contra su mismo elemento, solo si es el primero", () => {
    const otro = tec("KATO002R", "Llama", "Katon", 1, [[45, "de Daño"]]);
    const choque = (primerRen: string, especialidadesPj: string[] = []) => {
      const c = empezarCombate({ ...pj, primerElemento: "Katon", especialidades: especialidadesPj }, [{ ...ren, primerElemento: primerRen, especialidades: ["DEFE302E"] }]);
      registrarTecnica(c.participantes[1]!, katon); // 40, +30 con la ventaja (Ren, M3)
      registrarTecnica(c.participantes[0]!, { ...otro, choque: { daño: 0 } }); // 45
      return resolverAtaque(c, "Ren", "Takeo", "choque");
    };
    expect(choque("Katon")).toMatchObject({ daño: 25, receptor: "Takeo" });
    expect(choque("Raiton")).toMatchObject({ daño: 5, receptor: "Ren" });
    // Si los dos la tienen, los dos suman su bono (Takeo, M2: 45 + 20 = 65).
    expect(choque("Katon", ["DEFE302E"])).toMatchObject({ daño: 70 - 65, receptor: "Takeo" });
  });

  it("cooldown de 1 turno y final de turno", () => {
    const c = empezarCombate(pj, [ren]);
    const t = c.participantes[0]!;
    registrarTecnica(t, esquiva);
    expect(motivoCooldown(t, "DEFE001R")).toMatch(/cooldown/);
    finDeTurno(c);
    expect(motivoCooldown(t, "DEFE001R")).toMatch(/cooldown/);
    expect(t.esquiva).not.toBeNull();
    finDeTurno(c);
    expect(motivoCooldown(t, "DEFE001R")).toBeNull();
    expect(t.esquiva).toBeNull();
    expect(c.turno).toBe(3);
    expect(estadoCombate(c)).toContain("Takeo (PJ)");
  });

  it("mantenidas: se pagan cada turno y se desactivan si no llega", () => {
    const c = empezarCombate(pj, [ren]);
    const t = c.participantes[0]!;
    registrarTecnica(t, tec("YANG002R", "Tetsu No Ishi", "Yang", 0, []), { porTurno: 20 });
    const antes = t.chakra;
    finDeTurno(c);
    expect(t.chakra).toBe(antes - 20);
    t.chakra = 5;
    expect(finDeTurno(c).join(" ")).toMatch(/se desactiva/);
    expect(t.mantenidas).toEqual([]);
  });

  it("efectos por Intensidad (14) y «a elegir» que no se aplican solos", () => {
    expect([nivelIntensidad(0), nivelIntensidad(14), nivelIntensidad(15), nivelIntensidad(23)]).toEqual([null, "básico", "medio", "crítico"]);
    expect(efectosAlCuerpo([{ valor: 9, tipo: "de Sangrado o Lesión" }])).toEqual([]);
    expect(efectosAlCuerpo([{ valor: 3, tipo: "de Parálisis por Electro" }])).toEqual([{ nombre: "Parálisis", valor: 3, nivel: null, turnos: 1 }]);
    expect(efectosAlCuerpo([{ valor: 10, tipo: "de Sangrado" }, { valor: 8, tipo: "de Sangrado" }])).toEqual([
      { nombre: "Sangrado", valor: 18, nivel: "medio", turnos: null },
    ]);
  });

  it("resistencias contra la INT de quien lanza; empate para el defensor (13.8)", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    expect(resistir(r!, t!, "ilusion")).toMatchObject({ atacante: 60, defensor: 40, gana: "atacante" });
    t!.atrapado = 2;
    expect(resistir(r!, t!, "ilusion", true)).toMatchObject({ defensor: 60, gana: "defensor" });
  });

  it("sigilo: menor que el Sigilo pasa; un 20 suma +5 (13.6)", () => {
    // Sigilo contra Sigilo: 1d20 + Sigilo de cada uno; el que busca gana con empate.
    expect(tiradaSigilo(10, 0, () => 0.3, 9)).toMatchObject({ oculto: 17, busca: 16, detectada: false });
    expect(tiradaSigilo(10, 1, () => 0.3, 9)).toMatchObject({ sigilo: 9, oculto: 16, busca: 16, detectada: true });
    expect(tiradaSigilo(10, 0, () => 0.3, 25)).toMatchObject({ detectada: true });
    // Crítico (Ivan, 22-12-2026): un 20 suma +5 a quien lo saca.
    const d1 = [0.99, 0.3];
    expect(tiradaSigilo(10, 0, () => d1.shift()!, 20)).toMatchObject({ oculto: 35, busca: 27, criticoOculto: true, criticoBusca: false, detectada: false });
    const d2 = [0.3, 0.99];
    expect(tiradaSigilo(10, 0, () => d2.shift()!, 9)).toMatchObject({ oculto: 17, busca: 34, criticoBusca: true, detectada: true });
    // El 20 no detecta por sí solo, y si los dos lo sacan se compensa.
    expect(tiradaSigilo(40, 0, () => 0.99, 0)).toMatchObject({ dadoBusca: 20, oculto: 65, busca: 25, detectada: false });
    expect(tiradaSigilo(10, 0, () => 0.99, 10)).toMatchObject({ oculto: 35, busca: 35, detectada: true });
  });
});

describe("regenerar Chakra por Tenketsu (normas 14)", () => {
  const gastado = () => {
    const c = empezarCombate(pj, [ren]);
    const t = c.participantes[0]!;
    t.chakra -= 150;
    return { c, t };
  };

  it("4 × Tenketsu actual, una vez por turno, sin pasar del máximo", () => {
    const { c, t } = gastado();
    const antes = t.chakra;
    const r = regenerarChakra(t);
    expect(r.base).toBe(40);
    expect(t.chakra).toBe(antes + 40);
    expect(() => regenerarChakra(t)).toThrow(/una vez por turno/);
    finDeTurno(c);
    t.chakra = t.chakraMax - 5;
    expect(regenerarChakra(t).ganado).toBe(5);
  });

  it("el Bloqueo de tenketsu la reduce", () => {
    const { t } = gastado();
    t.cuerpoActual.tenketsu = 6;
    expect(regenerarChakra(t).base).toBe(24);
  });

  it("suman las mantenidas con «Chakra Regenerado», el extra y el doble", () => {
    const { t } = gastado();
    registrarTecnica(t, tec("ONIK001R", "Cuernos", "Taijutsu", 0, [[3, "de Chakra Regenerado"]]), { porTurno: 5 });
    const r = regenerarChakra(t, { extra: 2, doble: true });
    expect(r.base).toBe(80);
    expect(r.tecnicas).toBe(5);
    expect(r.ganado).toBe(85);
  });

  it("lo «Regenerado por Turno» de una mantenida se recupera solo al final del turno", () => {
    const { c, t } = gastado();
    registrarTecnica(t, tec("KAMI001R", "Jalea real", "Ninjutsu", 1, [[6, "de Salud y Chakra Regenerados por Turno"]]), { porTurno: 4 });
    const antes = t.chakra;
    finDeTurno(c);
    expect(t.chakra).toBe(antes + 6 - 4);
  });

  it("inconsciente no regenera", () => {
    const { t } = gastado();
    t.vida = 0;
    expect(() => regenerarChakra(t)).toThrow(/inconsciente/);
  });
});

describe("Daño por Turno (normas 14)", () => {
  const veneno = tec("ABUR003R", "Aguja envenenada", "Ninjutsu", 1, [[10, "de Daño"], [3, "de Daño por Turno (Veneno)"]]);
  const llamas = tec("KATO009R", "Llamas", "Katon", 1, [[4, "de Daño por Turno (2 turnos)"]]);

  it("se reconoce con 3 turnos, o los que diga la técnica, y no cuenta como daño inmediato", () => {
    expect(efectosAlCuerpo(veneno.efectos, "X")).toEqual([{ nombre: "Daño por Turno", valor: 3, nivel: null, turnos: 3, origen: "X", veneno: true }]);
    // «[X] de Veneno» también es Daño por Turno de veneno.
    expect(efectosAlCuerpo([{ valor: 4, tipo: "de Veneno" }])[0]).toMatchObject({ nombre: "Daño por Turno", valor: 4, veneno: true });
    expect(efectosAlCuerpo(llamas.efectos)[0]).toMatchObject({ valor: 4, turnos: 2 });
    expect(efectosAlCuerpo([{ valor: 5, tipo: "Daño por Turno al usuario mientras dure" }])).toEqual([]);
  });

  it("resistencias (Ivan, 14-12-2026): al Veneno y al Sangrado restan; al daño y contra ninjutsu elemental paran el daño", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    t!.resistencias = { veneno: 2, sangrado: 5 };
    registrarTecnica(r!, veneno);
    const a = resolverAtaque(c, r!.nombre, t!.nombre, "ninguna");
    expect("efectos" in a && a.efectos).toEqual([expect.objectContaining({ nombre: "Daño por Turno", valor: 1 })]);
    registrarTecnica(r!, tec("FUUT001R", "Ráfaga", "Fuuton", 1, [[8, "de Daño"], [7, "de Sangrado"]]), {});
    r!.cooldowns = {};
    const b = resolverAtaque(c, r!.nombre, t!.nombre, "ninguna");
    expect("efectos" in b && b.efectos).toEqual([expect.objectContaining({ nombre: "Sangrado", valor: 2, nivel: "básico" })]);
    // Contra ninjutsu elemental: para el daño del Fuuton, no el del Taijutsu.
    registrarTecnica(t!, tec("NPC1", "Escudo", "Ninjutsu", 1, [[5, "de Resistencia contra ninjutsu elemental"]]));
    const vida = t!.vida;
    resolverAtaque(c, r!.nombre, t!.nombre, "ninguna");
    expect(t!.vida).toBe(vida - 3);
    registrarTecnica(t!, tec("ALDE1", "Piel de roca", "Doton", 1, [[6, "de Resistencia al daño recibido"]]));
    expect(t!.escudo).toBe(6);
  });

  it("resta Vida al final de cada turno durante 3 turnos", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    registrarTecnica(r!, veneno);
    const res = resolverAtaque(c, r!.nombre, t!.nombre, "ninguna");
    expect("daño" in res && res.daño).toBe(10);
    const tras = t!.vida;
    for (let i = 0; i < 4; i++) finDeTurno(c);
    expect(t!.vida).toBe(tras - 9);
    expect(t!.efectos.find((e) => e.nombre === "Daño por Turno")).toBeUndefined();
  });

  it("la misma técnica renueva el efecto y otra distinta se suma", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    registrarTecnica(r!, veneno);
    resolverAtaque(c, r!.nombre, t!.nombre, "ninguna");
    finDeTurno(c);
    r!.cooldowns = {};
    registrarTecnica(r!, veneno);
    resolverAtaque(c, r!.nombre, t!.nombre, "ninguna");
    registrarTecnica(r!, llamas);
    resolverAtaque(c, r!.nombre, t!.nombre, "ninguna");
    const dots = t!.efectos.filter((e) => e.nombre === "Daño por Turno");
    expect(dots.map((e) => [e.valor, e.turnos])).toEqual([[3, 3], [4, 2]]);
  });

  it("si alcanza a alguien a 0 PV, avisa de su muerte (13.2)", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    registrarTecnica(r!, veneno);
    resolverAtaque(c, r!.nombre, t!.nombre, "ninguna");
    t!.vida = 0;
    const avisos = finDeTurno(c);
    expect(avisos.some((a) => a.includes("muere") && a.includes("muerte_del_pj"))).toBe(true);
  });
});

describe("Instinto de Supervivencia, Voluntad Vacilante, Gigante y Diminuto (normas 7 y 14)", () => {
  it("con menos del 20 % de Vida: +10 o −20 a los atributos y solo acciones defensivas", () => {
    const c = empezarCombate({ ...pj, rasgos: ["Instinto de Supervivencia"] }, [{ ...ren, rasgos: ["Voluntad Vacilante"] }]);
    const [t, r] = c.participantes;
    expect(atributosEnCombate(t!)).toEqual({ FUE: 20, DES: 30, CCK: 40, INT: 30 });
    t!.vida = Math.floor(t!.vidaMax / 5) - 1;
    r!.vida = Math.floor(r!.vidaMax / 5) - 1;
    expect(atributosEnCombate(t!)).toEqual({ FUE: 30, DES: 40, CCK: 50, INT: 40 });
    expect(atributosEnCombate(r!)).toEqual({ FUE: 0, DES: 0, CCK: 30, INT: 40 });
    expect(motivoSoloDefensa(t!, katon.efectos)).toMatch(/defensivas/);
    expect(motivoSoloDefensa(t!, bloqueo.efectos)).toBeNull();
    expect(estadoCombate(c)).toMatch(/Instinto de Supervivencia activo/);
  });

  it("Gigante: +5 al cuerpo, +1 a los modificadores, Escudo [FUE+CCK] que se rellena y no esquiva a no gigantes", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    cambiarTamano(t!, "gigante");
    expect(t!.cuerpoActual).toEqual({ salud: 15, velocidad: 15, tenketsu: 15, sigilo: 15 });
    expect(t!.escudo).toBe(60);
    registrarTecnica(t!, esquiva);
    expect(t!.esquiva?.potencial).toBe(6); // (2+1) + (2+1)
    registrarTecnica(r!, fuuton);
    expect(resolverAtaque(c, r!.nombre, t!.nombre, "esquiva")).toHaveProperty("motivo");
    const vida = t!.vida;
    resolverAtaque(c, r!.nombre, t!.nombre, "ninguna");
    expect(t!.escudo).toBe(15);
    expect(t!.vida).toBe(vida);
    finDeTurno(c);
    expect(t!.escudo).toBe(60);
    cambiarTamano(t!, null);
    expect(t!.cuerpoActual).toEqual(cuerpo);
    expect(t!.escudo).toBeUndefined();
  });

  it("Diminuto: daño al 50 %, Esquiva sin cooldown y no bloquea a quien no es diminuto", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    cambiarTamano(t!, "diminuto");
    expect(t!.cuerpoActual).toEqual({ salud: 5, velocidad: 5, tenketsu: 5, sigilo: 15 });
    registrarTecnica(t!, esquiva);
    expect(t!.cooldowns.DEFE001R).toBeUndefined();
    registrarTecnica(t!, fuuton);
    const res = resolverAtaque(c, t!.nombre, r!.nombre, "ninguna");
    expect("daño" in res && res.daño).toBe(22);
    registrarTecnica(t!, bloqueo);
    registrarTecnica(r!, katon);
    expect(resolverAtaque(c, r!.nombre, t!.nombre, "bloqueo")).toHaveProperty("motivo");
  });
});

describe("Entablar Taijutsu (normas 13.5)", () => {
  // Takeo: FUE 20 (M1), DES 30 (M2). Ren: FUE 10 (M1), DES 10 (M1).
  const rapido = (fue: number, des: number) => tec("TAIJ001R", "Golpe Rápido", "Taijutsu", 0, [[Math.floor(fue / 2), "de Daño"], [des * 2, "de Comparativa en Entablar Taijutsu"]]);
  const fuerte = (fue: number, mfue: number) => tec("TAIJ002R", "Golpe Fuerte", "Taijutsu", 1, [[fue, "de Daño"], [mfue * 2, "de Comparativa en Entablar Taijutsu"]]);
  const agarre = (n: number) => tec("TAIJ003R", "Agarre", "Taijutsu", 1, [[n, "de Comparativa en Entablar Taijutsu"]]);

  it("piedra, papel o tijera: quien vence suma [MFUEx1] y aplica su Taijutsu", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    registrarTecnica(t!, rapido(20, 2)); // 4 + MFUE 1 (vence a Agarre) = 5
    registrarTecnica(r!, agarre(2)); // MFUE+MDES = 2
    const res = entablarTaijutsu(c, t!.nombre, r!.nombre);
    expect(res).toMatchObject({ receptor: "Ren", daño: 10, comparativas: { Takeo: 5, Ren: 2 } });
    expect(t!.entablado).toBe("Ren");
    expect(t!.cooldowns.TAIJ001R).toBeUndefined();
  });

  it("distancia (Ivan, 20-12-2026): al resolver, hasta Velocidad/2 de quien entabla; alejarse lo rompe", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    prepararEscenario(c, { posiciones: [{ nombre: "Takeo", x: 0, y: 0 }, { nombre: "Ren", x: 0, y: 8 }], elementos: [] });
    registrarTecnica(t!, rapido(20, 2));
    registrarTecnica(r!, fuerte(10, 1));
    // Velocidad 10: 5 m en un segundo; Ren está a 8.
    expect(entablarTaijutsu(c, t!.nombre, r!.nombre)).toHaveProperty("motivo");
    mover(c, "Ren", { punto: { x: 0, y: 4 }, segundos: 1 });
    const res = entablarTaijutsu(c, t!.nombre, r!.nombre);
    expect(res).toHaveProperty("receptor");
    expect(t!.pos).toEqual({ x: 0, y: 3 });
    expect(t!.entablado).toBe("Ren");
    // Ren se aleja más de 5 m: se rompe y los dos pasan un turno sin entablar.
    const m = mover(c, "Ren", { alejarse_de: "Takeo", segundos: 2 });
    expect("resumen" in m && m.resumen).toContain("Se rompe el entablado");
    expect(t!.entablado).toBeNull();
    expect(r!.cooldowns.ENTABLAR).toBe(2);
  });

  it("Agarre que gana: ventaja en la siguiente y el rival no puede romper", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    registrarTecnica(t!, fuerte(20, 1)); // 2
    registrarTecnica(r!, agarre(2)); // 2 + 1 = 3
    expect(entablarTaijutsu(c, t!.nombre, r!.nombre)).toMatchObject({ receptor: "Takeo", daño: 0 });
    expect(romperEntablado(c, t!.nombre)).toHaveProperty("motivo");
    registrarTecnica(t!, fuerte(20, 1));
    registrarTecnica(r!, fuerte(10, 1));
    // misma maniobra: comparan daño; Ren suma su ventaja del Agarre (+1): 20 contra 11
    expect(entablarTaijutsu(c, t!.nombre, r!.nombre)).toMatchObject({ comparativas: { Takeo: 20, Ren: 11 }, receptor: "Ren" });
    expect(romperEntablado(c, r!.nombre)).toHaveProperty("resumen");
    registrarTecnica(t!, rapido(20, 2));
    registrarTecnica(r!, rapido(10, 1));
    expect(entablarTaijutsu(c, t!.nombre, r!.nombre)).toHaveProperty("motivo");
  });

  it("empate con maniobras distintas: se anulan; un Gigante solo entabla con otro", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    registrarTecnica(t!, fuerte(20, 1)); // 2 + 1 (vence a Rápido) = 3
    registrarTecnica(r!, rapido(10, 1)); // 2 + extra 1 = 3
    expect(entablarTaijutsu(c, t!.nombre, r!.nombre, { b: 1 })).toMatchObject({ daño: 0, receptor: null });
    cambiarTamano(t!, "gigante");
    expect(entablarTaijutsu(c, t!.nombre, r!.nombre)).toHaveProperty("motivo");
  });
});

describe("después del combate (normas 13.10)", () => {
  it("Sangrado y Lesión siguen tras el combate con lo que restan; lo demás acaba", async () => {
    const { secuelasDelCombate, aplicarSecuelas } = await import("./combate.js");
    const c = empezarCombate(pj, [ren]);
    const yo = c.participantes[0]!;
    yo.efectos.push(
      { nombre: "Lesión", valor: 20, nivel: "crítico", turnos: null },
      { nombre: "Sangrado", valor: 3, nivel: "básico", turnos: null },
      { nombre: "Daño por Turno", valor: 10, nivel: null, turnos: 2, origen: "X" },
    );
    yo.cuerpoActual.velocidad -= 5;
    yo.cuerpoActual.salud -= 1;
    const s = secuelasDelCombate(yo)!;
    // Sangrado y Lesión siguen, de cualquier nivel; el Daño por Turno acaba.
    expect(s.efectos.map((e) => e.nombre)).toEqual(["Lesión", "Sangrado"]);
    expect(s.resta).toEqual({ velocidad: 5, salud: 1 });
    // Siguiente combate de la misión: entra con la Velocidad baja y la Lesión.
    const otro = empezarCombate(pj, [ren]).participantes[0]!;
    aplicarSecuelas(otro, s);
    expect(otro.cuerpoActual.velocidad).toBe(5);
    expect(otro.cuerpoActual.salud).toBe(9);
    expect(otro.efectos).toHaveLength(2);
  });

  it("sin heridas no quedan secuelas; Gigante vuelve a su tamaño", async () => {
    const { secuelasDelCombate } = await import("./combate.js");
    const yo = empezarCombate(pj, [ren]).participantes[0]!;
    cambiarTamano(yo, "gigante");
    yo.efectos.push({ nombre: "Lesión", valor: 20, nivel: "medio", turnos: null });
    yo.cuerpoActual.velocidad -= 3;
    expect(secuelasDelCombate(yo)!.resta).toEqual({ velocidad: 3 });
    expect(secuelasDelCombate(empezarCombate(pj, [ren]).participantes[0]!)).toBeNull();
  });

  it("cambiarRecursos: sin pasar del máximo ni de 0, y daño con 0 PV mata", async () => {
    const { cambiarRecursos } = await import("./combate.js");
    const r = { vida: 40, vidaMax: 200, chakra: 10, chakraMax: 150 };
    expect(cambiarRecursos(r, { vida: -500, chakra: 500 })).toEqual({ vida: 0, chakra: 150, muerte: false });
    expect(cambiarRecursos({ ...r, vida: 0 }, { vida: -5, chakra: 0 })).toMatchObject({ vida: 0, muerte: true });
    expect(cambiarRecursos({ ...r, vida: 0 }, { vida: 5, chakra: 0 })).toMatchObject({ vida: 5, muerte: false });
  });

  it("tratamientos: cada uno cura las heridas hasta su gravedad", async () => {
    const { tratarSecuelas, curarSecuelas } = await import("./combate.js");
    const s = {
      efectos: [
        { nombre: "Sangrado", valor: 5, nivel: "básico" as const, turnos: null },
        { nombre: "Lesión", valor: 30, nivel: "crítico" as const, turnos: null },
      ],
      resta: { salud: 1, velocidad: 5 },
    };
    const v = tratarSecuelas(s, "vendaje");
    expect(v.curadas.map((e) => e.nombre)).toEqual(["Sangrado"]);
    expect(v.quedan).toEqual({ efectos: [s.efectos[1]], resta: { velocidad: 5 } });
    expect(curarSecuelas(s, "medio").quedan!.efectos).toHaveLength(1);
    // Salud curada sin cerrar el Sangrado: devuelve los puntos.
    expect(curarSecuelas({ efectos: [{ nombre: "Sangrado", valor: 30, nivel: "crítico", turnos: null }], resta: { salud: 4 } }, "básico", 3).quedan!.resta).toEqual({ salud: 1 });
    expect(tratarSecuelas(s, "hospital").quedan).toBeNull();
  });

  it("los NPC vuelven al siguiente combate como quedaron; tras una noche, con Vida y Chakra", async () => {
    const { heridasDeRivales, aplicarHeridasNPC, nocheParaNPC } = await import("./combate.js");
    const c = empezarCombate(pj, [ren]);
    const r = c.participantes[1]!;
    r.vida = 50;
    r.chakra = 20;
    r.efectos.push({ nombre: "Lesión", valor: 16, nivel: "medio", turnos: null });
    r.cuerpoActual.velocidad -= 3;
    const h = heridasDeRivales(c);
    expect(h.ren).toMatchObject({ vida: 50, chakra: 20 });
    const otra = empezarCombate(pj, [ren]).participantes[1]!;
    aplicarHeridasNPC(otra, h.ren);
    expect(otra).toMatchObject({ vida: 50, chakra: 20 });
    expect(otra.cuerpoActual.velocidad).toBe(7);
    const tras = nocheParaNPC(h);
    const descansado = empezarCombate(pj, [ren]).participantes[1]!;
    aplicarHeridasNPC(descansado, tras.ren);
    expect(descansado.vida).toBe(descansado.vidaMax);
    expect(descansado.cuerpoActual.velocidad).toBe(7);
  });
});

describe("curaciones (normas 14 y decisión de Ivan, 13-12-2026)", () => {
  it("Curación por nivel: Salud ×1, ×5, ×10; Vida curada directa; Salud Curada", async () => {
    const { curacionDe } = await import("./combate.js");
    expect(curacionDe([{ valor: 3, tipo: "de Curación" }], 10)).toEqual({ pv: 10, salud: 0, nivel: "básico" });
    expect(curacionDe([{ valor: 15, tipo: "de Curación" }], 10)).toMatchObject({ pv: 50, nivel: "medio" });
    expect(curacionDe([{ valor: 30, tipo: "de Curación" }], 10)).toMatchObject({ pv: 100, nivel: "crítico" });
    // Iryō Suraggu de Katsuyu: [CCKx2] de Vida curada.
    expect(curacionDe([{ valor: 120, tipo: "de Vida curada" }], 10)).toEqual({ pv: 120, salud: 0, nivel: "crítico" });
    expect(curacionDe([{ valor: 5, tipo: "de Salud Curada" }], 10)).toEqual({ pv: 0, salud: 5, nivel: "básico" });
    expect(curacionDe([{ valor: 40, tipo: "de Daño" }], 10)).toEqual({ pv: 0, salud: 0, nivel: null });
  });

  it("en combate, cierra las heridas que no pasan de su nivel", async () => {
    const { aplicarCuracion } = await import("./combate.js");
    const yo = empezarCombate(pj, [ren]).participantes[0]!;
    yo.vida = 50;
    yo.efectos.push({ nombre: "Lesión", valor: 16, nivel: "medio", turnos: null }, { nombre: "Sangrado", valor: 30, nivel: "crítico", turnos: null });
    yo.cuerpoActual.velocidad -= 3;
    yo.cuerpoActual.salud -= 4;
    const r = aplicarCuracion(yo, [{ valor: 15, tipo: "de Curación" }]);
    // Media: Salud 6 × 5 = 30 PV; cierra la Lesión media, no el Sangrado crítico.
    expect(r).toMatchObject({ pv: 30, nivel: "medio", curadas: ["Lesión medio"] });
    expect(yo.cuerpoActual).toMatchObject({ velocidad: 10, salud: 6 });
    const k = aplicarCuracion(yo, [{ valor: 120, tipo: "de Vida curada" }]);
    expect(k.curadas).toEqual(["Sangrado crítico"]);
    expect(yo.cuerpoActual.salud).toBe(10);
  });
});

describe("Senjutsu (normas 10.1)", () => {
  it("meditar, entrar en modo, reserva que se gasta antes, potenciar y Perfecto que cuesta 5 por turno", async () => {
    const { accionSenjutsu, pagarChakra, chakraDisponible } = await import("./combate.js");
    const c = empezarCombate(pj, [ren]);
    const yo = c.participantes[0]!;
    expect(accionSenjutsu(yo, { tipo: "meditar" })).toHaveProperty("motivo");
    yo.senjutsu = { puntos: 0, modo: null, reserva: 0 };
    expect(accionSenjutsu(yo, { tipo: "meditar", clones: 1 }, c)).toHaveProperty("motivo"); // sin Bunshin Meisō
    yo.especialidades = ["SENJ201E"];
    // Los clones salen a meditar y no dan nada hasta que se deshacen (Ivan, 24-12-2026).
    accionSenjutsu(yo, { tipo: "meditar", ciudad: true, clones: 3 }, c);
    expect(yo.senjutsu.puntos).toBe(2);
    expect(c.participantes.filter((x) => x.invocacion?.clon?.medita)).toHaveLength(3);
    expect(accionSenjutsu(yo, { tipo: "meditar", clones: 1 }, c)).toHaveProperty("motivo");
    yo.senjutsu.puntos = 5;
    expect(accionSenjutsu(yo, { tipo: "entrar", modo: "perfecto" })).toHaveProperty("motivo");
    accionSenjutsu(yo, { tipo: "entrar", modo: "imperfecto" });
    expect(yo.cuerpoActual.velocidad).toBe(15);
    // Conversión: una vez por turno.
    const antes = yo.chakra;
    accionSenjutsu(yo, { tipo: "convertir" });
    expect(yo.chakra).toBe(antes - 50);
    expect(accionSenjutsu(yo, { tipo: "convertir" })).toHaveProperty("motivo");
    accionSenjutsu(yo, { tipo: "recargar" });
    expect(yo.senjutsu).toMatchObject({ puntos: 5, reserva: 25 });
    expect(chakraDisponible(yo)).toBe(yo.chakra + 25);
    const ch = yo.chakra;
    pagarChakra(yo, 30);
    expect(yo.senjutsu.reserva).toBe(0);
    expect(yo.chakra).toBe(ch - 5);
    // Potenciar: +[MCCKx2] (CCK 40 → M2 → +4) a la última técnica.
    registrarTecnica(yo, tec("KATO001R", "Katon", "Katon", 1, [[10, "de Daño"]]));
    accionSenjutsu(yo, { tipo: "potenciar" });
    expect(yo.ultima!.efectos.at(-1)).toEqual({ valor: 4, tipo: "de Daño" });
    // Con más de 7 no puede salir del Imperfecto; con 4 sí.
    accionSenjutsu(yo, { tipo: "salir" });
    expect(yo.senjutsu.modo).toBeNull();
    expect(yo.cuerpoActual.velocidad).toBe(10);
  });

  it("más de 10 puntos: estatua; el Perfecto se apaga si no paga", async () => {
    const { accionSenjutsu } = await import("./combate.js");
    const c = empezarCombate(pj, [ren]);
    const yo = c.participantes[0]!;
    yo.senjutsu = { puntos: 10, modo: null, reserva: 0 };
    accionSenjutsu(yo, { tipo: "entrar", modo: "perfecto" });
    finDeTurno(c);
    expect(yo.senjutsu.puntos).toBe(5);
    finDeTurno(c);
    expect(yo.senjutsu.puntos).toBe(0);
    const av = finDeTurno(c);
    expect(yo.senjutsu.modo).toBeNull();
    expect(av.join(" ")).toMatch(/Perfecto: se desactiva/);
    yo.senjutsu.puntos = 10;
    expect(accionSenjutsu(yo, { tipo: "meditar" })).toMatchObject({ resumen: expect.stringContaining("estatua") });
  });
});

describe("iniciativa (decisión de Ivan, 13-12-2026)", () => {
  it("1d20 + Velocidad contra el rival más rápido; empate, más Velocidad y luego el PJ", async () => {
    const { tirarIniciativa } = await import("./combate.js");
    const rapido = { nombre: "Kaze", atributos: ren.atributos, cuerpo: { ...cuerpo, velocidad: 14 } };
    const c = empezarCombate(pj, [ren, rapido]);
    const tiradas = [0.5, 0.2]; // PJ 11, rival 5
    const ini = tirarIniciativa(c, () => tiradas.shift()!);
    expect(ini).toMatchObject({ pj: { tirada: 11, velocidad: 10, total: 21 }, rival: { nombre: "Kaze", tirada: 5, total: 19 }, empiezaPJ: true, empieza: "Takeo" });
    // 17 + 10 = 27 contra 13 + 14 = 27: empata y gana Kaze por Velocidad.
    const t2 = [0.8, 0.6];
    expect(tirarIniciativa(c, () => t2.shift()!)).toMatchObject({ empiezaPJ: false, empieza: "Kaze" });
    expect(c.iniciativa!.empieza).toBe("Kaze");
    // Misma Velocidad y mismo total: el PJ.
    const c2 = empezarCombate(pj, [ren]);
    expect(tirarIniciativa(c2, () => 0.5).empiezaPJ).toBe(true);
  });
  it("crítico: quien saca un 20 tiene 4 acciones, solo el primer turno, PJ o rival (Ivan, 22-12-2026)", async () => {
    const { tirarIniciativa, gastarAccion, accionesMaximas } = await import("./combate.js");
    const { panelCombate, cerrarTurno } = await import("./turnos.js");
    const c = empezarCombate(pj, [ren]);
    const [yo, rival] = c.participantes as [Participante, Participante];
    const d = [0.99, 0.2];
    expect(tirarIniciativa(c, () => d.shift()!).criticos).toEqual([yo.nombre]);
    expect([accionesMaximas(yo), accionesMaximas(rival)]).toEqual([4, 3]);
    expect(panelCombate(c).luchadores[0]!.acciones).toEqual({ usadas: 0, max: 4, extra: 1 });
    for (let i = 0; i < 4; i++) expect(gastarAccion(yo)).toBeNull();
    expect(gastarAccion(yo)).toMatch(/sus 4 acciones/);
    cerrarTurno(c);
    expect(accionesMaximas(yo)).toBe(3);
    expect(panelCombate(c).luchadores[0]!.acciones).toEqual({ usadas: 0, max: 3 });
    const c2 = empezarCombate(pj, [ren]);
    const d2 = [0.2, 0.99];
    expect(tirarIniciativa(c2, () => d2.shift()!).criticos).toEqual(["Ren"]);
    expect(accionesMaximas(c2.participantes[1]!)).toBe(4);
    cerrarTurno(c2); // empezaba el rival: ya ha tenido su primer turno
    expect(accionesMaximas(c2.participantes[1]!)).toBe(3);
    // Los dos sacan un 20 y empieza el PJ: el rival declara tras cerrarse el turno 1 y la tiene en el 2.
    const c3 = empezarCombate(pj, [ren]);
    const ini3 = tirarIniciativa(c3, () => 0.99);
    expect(ini3.criticos).toHaveLength(2);
    expect(ini3.empiezaPJ).toBe(true);
    cerrarTurno(c3);
    expect(c3.participantes.map(accionesMaximas)).toEqual([3, 4]);
    cerrarTurno(c3);
    expect(c3.participantes.map(accionesMaximas)).toEqual([3, 3]);
  });
  it("un compañero NPC va en el bando del PJ: no cuenta para la iniciativa (Ivan, 16-12-2026)", async () => {
    const { tirarIniciativa, delBandoPJ } = await import("./combate.js");
    const kaze = { nombre: "Kaze", atributos: ren.atributos, cuerpo: { ...cuerpo, velocidad: 14 }, aliado: true };
    const c = empezarCombate(pj, [ren, kaze]);
    expect(delBandoPJ(c, buscarParticipante(c, "Kaze")!)).toBe(true);
    expect(delBandoPJ(c, buscarParticipante(c, "Ren")!)).toBe(false);
    expect(tirarIniciativa(c, () => 0.5).rival.nombre).toBe("Ren");
    expect(() => empezarCombate(pj, [kaze])).toThrow(/al menos un rival/);
  });
});

describe("acciones, grupos, Restricción, Infección, respiración y huida", () => {
  it("3 acciones por turno, un Hide; un grupo, 1 acción por miembro en pie", async () => {
    const { gastarAccion, gastarHide, enPie, accionesMaximas } = await import("./combate.js");
    const c = empezarCombate(pj, [{ ...ren, nombre: "Bandidos", miembros: 4 }]);
    const [yo, g] = c.participantes as [ReturnType<typeof empezarCombate>["participantes"][0], ReturnType<typeof empezarCombate>["participantes"][0]];
    expect(gastarAccion(yo)).toBeNull();
    expect(gastarAccion(yo)).toBeNull();
    expect(gastarAccion(yo)).toBeNull();
    expect(gastarAccion(yo)).toMatch(/3 acciones/);
    expect(gastarHide(yo)).toBeNull();
    expect(gastarHide(yo)).toMatch(/un Hide/);
    finDeTurno(c);
    expect(gastarAccion(yo)).toBeNull();
    // Grupo de 4: PV = 4 × vida ÷ 2; cae uno cada vez que pierde los PV de un miembro.
    expect(enPie(g)).toBe(4);
    expect(accionesMaximas(g)).toBe(3);
    g.vida = Math.floor(g.vidaMax / 4); // queda uno
    expect(enPie(g)).toBe(1);
    expect(accionesMaximas(g)).toBe(1);
    expect(gastarAccion(g)).toBeNull();
    expect(gastarAccion(g)).toMatch(/miembro en pie/);
  });

  it("Restricción: tope de nivel y Tenketsu bloqueado por nivel excedido", async () => {
    const { castigoRestriccion, topeRestriccion } = await import("./combate.js");
    const yo = empezarCombate(pj, [ren]).participantes[0]!;
    expect(castigoRestriccion(yo, 5)).toBeNull();
    yo.efectos.push({ nombre: "Restricción", valor: 16, nivel: "medio", turnos: null });
    expect(topeRestriccion(yo)).toBe(3);
    expect(castigoRestriccion(yo, 3)).toBeNull();
    expect(castigoRestriccion(yo, 5)).toMatch(/2 Tenketsu/);
    expect(yo.cuerpoActual.tenketsu).toBe(8);
  });

  it("Infección: PV por turno que crecen; el Sangrado la expulsa y la cura médica también", async () => {
    const { aplicarCuracion } = await import("./combate.js");
    const c = empezarCombate(pj, [ren]);
    const yo = c.participantes[0]!;
    yo.efectos.push({ nombre: "Infección", valor: 3, nivel: null, turnos: null });
    const v = yo.vida;
    finDeTurno(c);
    expect(yo.vida).toBe(v - 3);
    expect(yo.efectos.find((e) => e.nombre === "Infección")!.valor).toBe(4);
    yo.efectos.push({ nombre: "Sangrado", valor: 16, nivel: "medio", turnos: null });
    finDeTurno(c); // −5 PV, sube a 5; el Sangrado medio resta 1 de Salud y 1 de Infección
    expect(yo.efectos.find((e) => e.nombre === "Infección")!.valor).toBe(4);
    expect(aplicarCuracion(yo, [{ valor: 3, tipo: "de Curación" }]).curadas).toContain("Infección");
  });

  it("respiración: 3 turnos y después 10 % de la Vida máxima por turno", async () => {
    const { cambiarRespiracion } = await import("./combate.js");
    const c = empezarCombate(pj, [ren]);
    const yo = c.participantes[0]!;
    cambiarRespiracion(yo, true);
    finDeTurno(c);
    finDeTurno(c);
    finDeTurno(c);
    expect(yo.vida).toBe(yo.vidaMax);
    finDeTurno(c);
    expect(yo.vida).toBe(yo.vidaMax - Math.floor(yo.vidaMax / 10));
    cambiarRespiracion(yo, false);
    finDeTurno(c);
    expect(yo.vida).toBe(yo.vidaMax - Math.floor(yo.vidaMax / 10));
  });

  it("huir: escapa si es más rápido que todos al final del turno; Nunca Eludir no puede", async () => {
    const { intentarHuir } = await import("./combate.js");
    const c = empezarCombate({ ...pj, cuerpo: { ...cuerpo, velocidad: 15 } }, [ren]);
    const yo = c.participantes[0]!;
    expect(intentarHuir(yo, c, ["Nunca Eludir"])).toHaveProperty("motivo");
    expect(intentarHuir(yo, c)).toHaveProperty("resumen");
    expect(finDeTurno(c).join(" ")).toMatch(/escapa/);
    const c2 = empezarCombate(pj, [ren]);
    intentarHuir(c2.participantes[0]!, c2);
    expect(finDeTurno(c2).join(" ")).toMatch(/no consigue/);
  });
});

describe("Reducción, Chakra drenado, Inmovilización, Empuje y mejoras propias (normas 14)", () => {
  it("Reducción instantánea: resta hasta el final del turno siguiente y vuelve", async () => {
    const { atributosEnCombate: atr } = await import("./combate.js");
    const c = empezarCombate(pj, [ren]);
    const [yo, r] = c.participantes;
    registrarTecnica(r!, tec("KAMI001R", "Hachi Senbon", "Ninjutsu", 1, [[10, "de Daño"], [3, "de Reducción de Velocidad"], [5, "de Reducción de Fuerza"]]));
    resolverAtaque(c, "Ren", "Takeo", "ninguna");
    expect(yo!.cuerpoActual.velocidad).toBe(7);
    expect(atr(yo!).FUE).toBe(15);
    finDeTurno(c);
    expect(yo!.cuerpoActual.velocidad).toBe(7);
    finDeTurno(c);
    expect(yo!.cuerpoActual.velocidad).toBe(10);
    expect(atr(yo!).FUE).toBe(20);
  });

  it("«a elegir» (Fuerza o Destreza) no se aplica solo; «Velocidad y Destreza», las dos", () => {
    expect(efectosAlCuerpo([{ valor: 4, tipo: "de Reducción de Fuerza o Destreza" }])).toEqual([]);
    expect(efectosAlCuerpo([{ valor: 4, tipo: "de Reducción de Velocidad y Destreza" }]).map((e) => e.nombre)).toEqual(["Reducción de Velocidad", "Reducción de Destreza"]);
  });

  it("lo de una técnica mantenida dura mientras el atacante la mantenga", async () => {
    const { desactivarMantenida } = await import("./combate.js");
    const c = empezarCombate(pj, [ren]);
    const [yo, r] = c.participantes;
    registrarTecnica(r!, tec("MAKI002R", "Tsukamaeru", "Ninjutsu", 1, [[4, "de Chakra Drenado por Turno"], [3, "de Reducción de Velocidad"]]), { porTurno: 10 });
    resolverAtaque(c, "Ren", "Takeo", "ninguna");
    const chakra = yo!.chakra;
    finDeTurno(c);
    finDeTurno(c);
    finDeTurno(c);
    expect(yo!.chakra).toBe(chakra - 12);
    expect(yo!.cuerpoActual.velocidad).toBe(7);
    desactivarMantenida(r!, "MAKI002R");
    const avisos = finDeTurno(c);
    expect(avisos.join(" ")).toMatch(/ya no mantiene/);
    expect(yo!.cuerpoActual.velocidad).toBe(10);
  });

  it("Chakra drenado de una vez", () => {
    const c = empezarCombate(pj, [ren]);
    const [yo, r] = c.participantes;
    const antes = yo!.chakra;
    registrarTecnica(r!, tec("ONIK102E", "Tsugikomu Kanabō", "Nintaijutsu", 3, [[20, "de Daño"], [25, "de Chakra Drenado"]]));
    resolverAtaque(c, "Ren", "Takeo", "ninguna");
    expect(yo!.chakra).toBe(antes - 25);
    expect(yo!.efectos).toEqual([]);
  });

  it("Inmovilización: no esquiva; al liberarse, X suma a quien retiene y si gana queda libre", async () => {
    const { motivoInmovilizado, liberar, intentarHuir } = await import("./combate.js");
    const c = empezarCombate(pj, [ren]);
    const [yo, r] = c.participantes;
    registrarTecnica(yo!, esquiva);
    registrarTecnica(r!, tec("ORIG302E", "Kami No Kirigami", "Ninjutsu", 4, [[30, "de Daño"], [8, "de Inmovilización"]]));
    resolverAtaque(c, "Ren", "Takeo", "ninguna");
    expect(motivoInmovilizado(yo!)).toMatch(/inmovilizado/);
    registrarTecnica(r!, fuuton);
    expect(resolverAtaque(c, "Ren", "Takeo", "esquiva")).toHaveProperty("motivo");
    expect(intentarHuir(yo!, c)).toHaveProperty("motivo");
    // Ren INT 60 + 8 contra FUE 20 de Takeo.
    expect(resistir(r!, yo!, "control_fisico", true)).toMatchObject({ atacante: 68, defensor: 20, gana: "atacante" });
    liberar(yo!);
    expect(motivoInmovilizado(yo!)).toBeNull();
  });

  it("Empuje: los metros salen en el resumen, sin daño por caída", () => {
    const c = empezarCombate(pj, [ren]);
    registrarTecnica(c.participantes[1]!, tec("SUIT001R", "Ola", "Suiton", 1, [[20, "de Daño"], [6, "de Empuje por Presión"]]));
    const r = resolverAtaque(c, "Ren", "Takeo", "ninguna");
    expect(r).toMatchObject({ daño: 20 });
    expect((r as { resumen: string }).resumen).toMatch(/empuja 6 metros/);
  });

  it("mejoras propias de una técnica mantenida: suben mientras dura y bajan al desactivarla", async () => {
    const { desactivarMantenida, reduccionDeteccion } = await import("./combate.js");
    const c = empezarCombate(pj, [ren]);
    const yo = c.participantes[0]!;
    registrarTecnica(yo, tec("HOZU002R", "Gōsuiwan", "Suiton", 0, [[3, "de Daño de Taijutsu o Bukijutsu"], [3, "de Fuerza"], [4, "de Velocidad"]]), { porTurno: 15 });
    expect(atributosEnCombate(yo).FUE).toBe(23);
    expect(yo.cuerpoActual.velocidad).toBe(14);
    desactivarMantenida(yo, "HOZU002R");
    expect(atributosEnCombate(yo).FUE).toBe(20);
    expect(yo.cuerpoActual.velocidad).toBe(10);
    // Una técnica que no se mantiene: Velocidad es ventaja, no sube nada.
    registrarTecnica(yo, tec("X", "Golpe", "Taijutsu", 1, [[10, "de Daño"], [2, "de Velocidad"]]));
    expect(yo.cuerpoActual.velocidad).toBe(10);
    // Detección: lo mantenido resta al Sigilo del que se oculta.
    registrarTecnica(yo, tec("INUZ002R", "Olfato", "Ninjutsu", 1, [[3, "de Reducción de Sigilo"]]), { porTurno: 5 });
    expect(reduccionDeteccion(yo)).toBe(3);
  });
});

describe("el daño es daño (decisión de Ivan, 13-12-2026)", () => {
  it("«Daño por Caída», «por Electro»… suman al Daño; el Daño por Turno y lo del agresor, no", async () => {
    const { dañoDe } = await import("./combate.js");
    const t = tec("X", "Prueba", "Fuuton", 1, [
      [10, "de Daño"],
      [40, "de Daño por Caída"],
      [5, "de Daño por Electro"],
      [3, "de Daño por Turno"],
      [7, "de Daño por Veneno al Agresor"],
      [2, "de Daño por Punto de Hidratación"],
    ]);
    expect(dañoDe(t)).toBe(55);
  });
});

describe("efectos de cada elemento (normas 12)", () => {
  it("todo jutsu Katon, Fūton, Raiton o Suiton aplica su macro-efecto con el MCCK de quien lo lanza", async () => {
    const { efectoElemental } = await import("./pasivas.js");
    const atr = { FUE: 10, DES: 10, CCK: 50, INT: 10 }; // MCCK 3
    expect(efectoElemental("Katon", [{ valor: 20, tipo: "de Daño" }], atr)).toEqual([{ valor: 3, tipo: "de Lesión por Quemadura" }]);
    expect(efectoElemental("Fūton", [], atr)).toEqual([{ valor: 3, tipo: "de Sangrado por Ráfaga" }]);
    expect(efectoElemental("Raiton", [{ valor: 2, tipo: "de Parálisis por Electro" }], atr)).toEqual([]);
    expect(efectoElemental("Ninjutsu", [], atr)).toEqual([]);
    expect(efectosAlCuerpo(efectoElemental("Raiton", [], atr))).toMatchObject([{ nombre: "Parálisis", valor: 3, turnos: 1 }]);
    expect(tieneVentajaElemental("Fūton", "Raiton")).toBe(true);
  });
});

describe("especialidades que aplica el motor (especialidades.ts)", () => {
  it("solo las que tiene el luchador: Nisen duplica el Electro del Inazuma Te", () => {
    const c = empezarCombate({ ...pj, especialidades: ["RAIT303E"] }, [ren]);
    const [t, r] = c.participantes;
    const inazuma = () => tec("RAIT003R", "Inazuma Te No Jutsu", "Raiton", 1, [[20, "de Daño"], [2, "de Parálisis por Electro"]]);
    const a = inazuma();
    expect(registrarTecnica(t!, a)[0]).toMatch(/RAIT303E/);
    expect(a.efectos.filter((e) => /Electro/.test(e.tipo))).toHaveLength(2);
    const b = inazuma();
    expect(registrarTecnica(r!, b)).toEqual([]);
    expect(b.efectos).toHaveLength(2);
  });

  it("Kiba No Hifu: quien la golpea con Taijutsu recibe Sangrado", () => {
    const c = empezarCombate(pj, [{ ...ren, especialidades: ["HOSH103E"] }]);
    const [t] = c.participantes;
    registrarTecnica(t!, tec("TAIJ002R", "Golpe Fuerte", "Taijutsu", 1, [[20, "de Daño"]]));
    const res = resolverAtaque(c, "Takeo", "Ren", "ninguna");
    expect(res).toHaveProperty("resumen");
    expect((res as { resumen: string }).resumen).toMatch(/Takeo recibe 1 de Sangrado/);
  });

  it("Enryūka: la técnica que quema deja la zona en llamas y quien sigue dentro recibe la Quemadura", () => {
    const c = empezarCombate({ ...pj, especialidades: ["KATO202E"] }, [ren]);
    const [t, r] = c.participantes;
    registrarTecnica(t!, tec("KATO001R", "Bola de fuego", "Katon", 1, [[40, "de Daño"], [6, "de Lesión por Quemadura"]]));
    expect((resolverAtaque(c, "Takeo", "Ren", "ninguna") as { resumen: string }).resumen).toMatch(/Enryūka/);
    expect(c.zonas).toHaveLength(1);
    const antes = r!.efectos.length;
    expect(finDeTurno(c, ["Ren"]).join(" ")).toMatch(/Ren sigue en las llamas/);
    expect(r!.efectos.length).toBeGreaterThanOrEqual(antes);
  });

  it("Zanka: el jutsu con Electro que gana un choque sigue con todo su daño", () => {
    const c = empezarCombate({ ...pj, especialidades: ["RAIT101E"] }, [ren]);
    const [t, r] = c.participantes;
    registrarTecnica(t!, tec("RAIT001R", "Rayo", "Raiton", 1, [[60, "de Daño"], [2, "de Parálisis por Electro"]]));
    registrarTecnica(r!, tec("KATO001R", "Fuego", "Katon", 1, [[30, "de Daño"]]));
    expect(resolverAtaque(c, "Takeo", "Ren", "choque")).toMatchObject({ daño: 60, receptor: "Ren" });
  });

  it("resistir con la comparativa que indica la técnica (Maki: Fuerza contra Control de Chakra)", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    // Por defecto: Inteligencia de Ren (60) contra Fuerza de Takeo (20).
    expect(resistir(r!, t!, "control_fisico")).toMatchObject({ atacante: 60, defensor: 20 });
    // Con la de la técnica: Control de Chakra de Ren (50).
    expect(resistir(r!, t!, "control_fisico", false, { atacante: "CCK" })).toMatchObject({ atacante: 50, defensor: 20 });
  });

  it("los controles Nara se resisten contra el Control de Chakra", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    registrarTecnica(r!, tec("NARA101B", "Kagemane No Jutsu", "Yin", 0, [[15, "de Rango"]]));
    expect(resistir(r!, t!, "control_fisico")).toMatchObject({ atacante: 50, defensor: 20 });
  });

  it("especialidades que se declaran: solo si las tiene y con la técnica que toca", () => {
    const c = empezarCombate({ ...pj, especialidades: ["HYUG201E", "TAIJ103E", "RAIT102E"] }, [ren]);
    const [t, r] = c.participantes;
    expect(motivoDeclaradas(r!, { id: "HYUG002R", naturaleza: "Yang" }, ["HYUG201E"])).toMatch(/no tiene/);
    expect(motivoDeclaradas(t!, { id: "TAIJ002R", naturaleza: "Taijutsu" }, ["TAIJ103E"])).toMatch(/no se puede usar/);
    expect(motivoDeclaradas(t!, { id: "TAIJ001R", naturaleza: "Taijutsu" }, ["KATO202E"])).toMatch(/no es una especialidad que se declare/);
    expect(motivoDeclaradas(t!, { id: "TAIJ001R", naturaleza: "Taijutsu" }, ["TAIJ103E"])).toBeNull();
  });

  it("Kaiten: el Hakke Kūshō dobla su daño base, una vez por combate", () => {
    const c = empezarCombate({ ...pj, especialidades: ["HYUG201E"] }, [ren]);
    const [t] = c.participantes;
    const kusho = () => ({ ...tec("HYUG002R", "Hakke Kūshō", "Yang", 1, [[40, "de Daño"], [5, "de Rango"]]), dañoBase: 40 });
    const a = kusho();
    expect(registrarTecnica(t!, a, { con: ["HYUG201E"] })[0]).toMatch(/HYUG201E/);
    expect(a.efectos[0]).toEqual({ valor: 80, tipo: "de Daño" });
    expect(motivoDeclaradas(t!, { id: "HYUG002R", naturaleza: "Yang" }, ["HYUG201E"])).toMatch(/ya usó/);
  });

  it("Rensoku Dageki: Golpe Rápido encadenado sin daño base, con Empuje y sin cooldown", () => {
    const c = empezarCombate({ ...pj, especialidades: ["TAIJ103E"] }, [ren]);
    const [t] = c.participantes;
    const golpe = () => ({ ...tec("TAIJ001R", "Golpe Rápido", "Taijutsu", 0, [[10, "de Daño"]]), dañoBase: 10 });
    registrarTecnica(t!, golpe());
    expect(motivoCooldown(t!, "TAIJ001R")).toMatch(/cooldown/);
    expect(declaradaIgnoraCooldown(t!, "TAIJ001R", ["TAIJ103E"])).toBe(true);
    const g = { ...tec("TAIJ001R", "Golpe Rápido", "Taijutsu", 1, [[16, "de Daño"]]), dañoBase: 10 }; // 6 de una mejora
    registrarTecnica(t!, g, { con: ["TAIJ103E"] });
    expect(g.efectos.find((e) => e.tipo === "de Daño")?.valor).toBe(6);
    expect(g.efectos.some((e) => /Empuje/.test(e.tipo))).toBe(true);
  });

  it("Raikyū: el daño del Denkō Tama se reparte entre las esferas y el Electro sigue entero", () => {
    const c = empezarCombate({ ...pj, especialidades: ["RAIT102E"] }, [ren]);
    const [t] = c.participantes;
    expect(motivoDeclaradas(t!, { id: "RAIT001R", naturaleza: "Raiton" }, ["RAIT102E"])).toMatch(/cuántas partes/);
    expect(motivoDeclaradas(t!, { id: "RAIT001R", naturaleza: "Raiton" }, ["RAIT102E:99"])).toMatch(/cuántas partes/);
    const bola = tec("RAIT001R", "Denkō Tama No Jutsu", "Raiton", 1, [[20, "de Daño"], [2, "de Parálisis por Electro"]]);
    registrarTecnica(t!, bola, { con: ["RAIT102E:2"] });
    expect(bola.efectos).toEqual([{ valor: 10, tipo: "de Daño" }, { valor: 2, tipo: "de Parálisis por Electro" }]);
  });

  it("Kansetsu Dageki: el Agarre hace daño y Lesión fuera del entablado", () => {
    const c = empezarCombate({ ...pj, especialidades: ["TAIJ302E"] }, [ren]);
    const [t] = c.participantes;
    const agarre = tec("TAIJ003R", "Agarre", "Taijutsu", 1, [[20, "de Comparativa en Control Físico"]]);
    registrarTecnica(t!, agarre, { porTurno: 25 });
    expect(agarre.efectos.some((e) => e.tipo === "de Daño")).toBe(true);
    expect(agarre.efectos.some((e) => /Lesión/.test(e.tipo))).toBe(true);
  });
});

describe("daño que solo cuenta en un caso (patrones 8 a 11)", () => {
  it("al chocar, contra defensas, contra heridos y bono a Taijutsu de una mantenida", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    // Choque: 20 + 15 al chocar contra 30.
    registrarTecnica(t!, tec("X001R", "Golpe", "Katon", 1, [[20, "de Daño"], [15, "de Daño al chocar"]]));
    registrarTecnica(r!, { ...tec("Y001R", "Agua", "Doton", 1, [[30, "de Daño"]]), choque: { daño: 0 } });
    expect(resolverAtaque(c, "Takeo", "Ren", "choque")).toMatchObject({ receptor: "Ren", daño: 5 });
    // Contra defensas: 10 + 20 contra un Bloqueo de 25.
    r!.bloqueo = { resistencia: 25 };
    registrarTecnica(t!, tec("X002R", "Perfora", "Raiton", 1, [[10, "de Daño"], [20, "de Daño a escudos"]]));
    expect(resolverAtaque(c, "Takeo", "Ren", "bloqueo")).toMatchObject({ daño: 5 });
    // También contra una técnica que crea una defensa (muro de 25): 10 + 20 la rompe y pasan 5.
    registrarTecnica(t!, tec("X004R", "Perfora", "Raiton", 1, [[10, "de Daño"], [20, "contra Defensas y Armaduras"]]));
    registrarTecnica(r!, tec("Y002R", "Muro", "Ninjutsu", 1, [[25, "de Resistencia"]]));
    expect(resolverAtaque(c, "Takeo", "Ren", "choque")).toMatchObject({ receptor: "Ren", daño: 5 });
    // Busō Kaijo: volver a empuñar cuesta 1 acción más (Ivan, 25-12-2026).
    registrarTecnica(t!, tec("YOTS303E", "Jigokuzuki / Busō Kaijo (Busō Kaijo)", "Especialidad", 5, [[10, "de Daño"], [null, "Desarme"]]));
    resolverAtaque(c, "Takeo", "Ren", "ninguna");
    r!.acciones = 2;
    expect(motivoDesarmado(r!, "empuñada")).toMatch(/desarmado/);
    r!.acciones = 1;
    expect(motivoDesarmado(r!, "empuñada")).toBeNull();
    expect(motivoDesarmado(r!, "arrojadiza")).toBeNull();
    // Contra heridos.
    registrarTecnica(t!, tec("X003R", "Zarpa", "Taijutsu", 1, [[10, "de Daño"], [7, "de Daño contra heridos"]]));
    r!.efectos.push({ nombre: "Sangrado", valor: 3, nivel: "básico", turnos: null });
    expect(resolverAtaque(c, "Takeo", "Ren", "ninguna")).toMatchObject({ daño: 17 });
    // Bono de una mantenida a sus Taijutsu.
    t!.mantenidas.push({ id: "TOKA001R", nombre: "Modo lagarto", porTurno: 5, efectos: [{ valor: 4, tipo: "de Daño a Taijutsu" }] });
    const g = tec("TAIJ002R", "Golpe Fuerte", "Taijutsu", 1, [[10, "de Daño"]]);
    expect(registrarTecnica(t!, g).join()).toMatch(/Modo lagarto/);
    expect(g.efectos).toContainEqual({ valor: 4, tipo: "de Daño" });
  });
});

describe("Sennin Perfecto (SENJ102E)", () => {
  it("dobla el Daño de las técnicas de Senjutsu, no el de las demás ni sus otros efectos", () => {
    const c = empezarCombate(pj, [ren]);
    const [t] = c.participantes;
    t!.senjutsu = { puntos: 10, modo: "perfecto", reserva: 300 };
    const hakkei = tec("SPGT303E", "Senpō: Hakkei", "Especialidad", 5, [[40, "de Daño"], [6, "de Inmovilización"]]);
    expect(registrarTecnica(t!, hakkei).join()).toMatch(/Sennin Perfecto/);
    expect(hakkei.efectos).toEqual([{ valor: 80, tipo: "de Daño" }, { valor: 6, tipo: "de Inmovilización" }]);
    const golpe = tec("TAIJ002R", "Golpe Fuerte", "Taijutsu", 1, [[10, "de Daño"]]);
    registrarTecnica(t!, golpe);
    expect(golpe.efectos).toEqual([{ valor: 10, tipo: "de Daño" }]);
  });
});

describe("bonos de Daño a otras técnicas (patrón 12)", () => {
  it("propios, de aliados por ofensivas, del campo y la marca de Yoichi", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    // Seki Iken (mantenida): +5 a sus Katon, no a un Fuuton.
    registrarTecnica(t!, tec("TOKA101B", "Seki Iken", "Ninjutsu", 0, [[5, "de Daño Katon"]]), { porTurno: 20, combate: c });
    const k = { ...katon, efectos: [...katon.efectos] };
    registrarTecnica(t!, k, { combate: c });
    expect(k.efectos).toContainEqual({ valor: 5, tipo: "de Daño" });
    const f = { ...fuuton, efectos: [...fuuton.efectos] };
    registrarTecnica(t!, f, { combate: c });
    expect(f.efectos).toHaveLength(1);
    // Ganbare: +3 en las próximas 3 ofensivas de quien nombre el narrador.
    expect(registrarTecnica(r!, tec("ICHI101E", "Ganbare", "Especialidad", 1, [[3, "de Daño en las próximas 3 Ofensivas"]]), { combate: c, aliados: [r!] }).join()).toMatch(/próximas 3 ofensivas para Ren/);
    for (let i = 0; i < 4; i++) {
      const g = tec(`GOLP00${i}R`, "Golpe", "Taijutsu", 1, [[10, "de Daño"]]);
      registrarTecnica(r!, g, { combate: c });
      expect(g.efectos.length).toBe(i < 3 ? 2 : 1);
    }
    finDeTurno(c);
    expect(r!.efectos.some((e) => e.bono)).toBe(false);
    // Shakufu: +8 a todo Katon del campo, 2 turnos (los de su Efecto).
    registrarTecnica(r!, tec("PAKU003R", "Shakufu", "Shakuton", 1, [[8, "de Daño Katon del Campo"], [2, "de Turnos de Duración"]]), { combate: c });
    const k2 = { ...katon, id: "KATO009R", efectos: [...katon.efectos] };
    registrarTecnica(t!, k2, { combate: c });
    expect(k2.efectos.filter((e) => e.tipo === "de Daño").map((e) => e.valor)).toEqual([40, 5, 8]);
    finDeTurno(c);
    finDeTurno(c);
    expect(c.campo).toEqual([]);
    // Ryōshi No Rakuin: la flecha deja la marca; otra técnica luego hace +6.
    registrarTecnica(t!, tec("YOIC202E", "Ryōshi No Rakuin", "Especialidad", 0, [[6, "de Daño Adicional Recibido"]]), { combate: c });
    registrarTecnica(t!, tec("YOIC001R", "Flecha", "Bukijutsu", 1, [[10, "de Daño"]]), { combate: c });
    expect(resolverAtaque(c, "Takeo", "Ren", "ninguna")).toMatchObject({ daño: 10 });
    registrarTecnica(t!, tec("YOIC002R", "Otra flecha", "Bukijutsu", 1, [[10, "de Daño"]]), { combate: c });
    expect(resolverAtaque(c, "Takeo", "Ren", "ninguna")).toMatchObject({ daño: 16 });
  });
});

describe("contraataques (patrón 13)", () => {
  it("devuelven daño a quien golpea cuerpo a cuerpo; no a distancia", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    // Kōtetsu No Kōgeki (reacción): solo ese golpe.
    registrarTecnica(t!, tec("KONJ201E", "Kōtetsu No Kōgeki", "Especialidad", 2, [[20, "de Daño (Contraataque)"]]), { combate: c });
    const antes = r!.vida;
    registrarTecnica(r!, tec("TAIJ001R", "Golpe", "Taijutsu", 1, [[10, "de Daño"]]), { combate: c });
    expect(resolverAtaque(c, "Ren", "Takeo", "ninguna")).toMatchObject({ daño: 10, contraataque: expect.stringContaining("20 de Daño a Ren") });
    expect(r!.vida).toBe(antes - 20);
    registrarTecnica(r!, tec("TAIJ002R", "Otro", "Taijutsu", 1, [[10, "de Daño"]]), { combate: c });
    expect(resolverAtaque(c, "Ren", "Takeo", "ninguna")).not.toHaveProperty("contraataque");
    // Bōgyoshirei: veneno al agresor, una vez; un Katon a distancia no lo activa.
    registrarTecnica(t!, tec("KAMI201E", "Bōgyoshirei", "Especialidad", 3, [[4, "de Daño por Veneno al Agresor"]]), { combate: c });
    registrarTecnica(r!, katon, { combate: c });
    expect(resolverAtaque(c, "Ren", "Takeo", "ninguna")).not.toHaveProperty("contraataque");
    registrarTecnica(r!, tec("TAIJ003R", "Patada", "Taijutsu", 1, [[10, "de Daño"]]), { combate: c });
    resolverAtaque(c, "Ren", "Takeo", "ninguna");
    expect(r!.efectos).toContainEqual(expect.objectContaining({ nombre: "Daño por Turno", valor: 4, veneno: true }));
  });
});

describe("con una técnica activa (patrón 14) y combinar con Katon", () => {
  it("lo de «con Raiton Chakura Mōdo» solo cuenta si lo mantiene", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    const golpe = () => tec("YOTS102E", "Heddo Batto", "Especialidad", 1, [[20, "de Daño"], [2, "de Daño (con Raiton Chakura Mōdo)"], [2, "de Reducción de Velocidad (4 con Raiton Chakura Mōdo)"]]);
    const sin = golpe();
    registrarTecnica(t!, sin, { combate: c });
    expect(sin.efectos).toEqual([{ valor: 20, tipo: "de Daño" }, { valor: 2, tipo: "de Reducción de Velocidad" }]);
    finDeTurno(c);
    finDeTurno(c);
    registrarTecnica(t!, tec("YOTS101B", "Raiton Chakura Mōdo", "Nintaijutsu", 0, []), { porTurno: 10, combate: c });
    const con = golpe();
    expect(registrarTecnica(t!, con, { combate: c }).join()).toMatch(/Raiton Chakura Mōdo/);
    expect(con.efectos).toEqual([{ valor: 20, tipo: "de Daño" }, { valor: 2, tipo: "de Daño" }, { valor: 4, tipo: "de Reducción de Velocidad" }]);
    // Aceite de salamandra: el siguiente Katon de quien lo combina, +4 (una vez).
    registrarTecnica(r!, tec("INSA001R", "Aceite", "Invocación", 1, [[30, "de Daño"], [4, "de Daño extra al combinar con Katon"]]), { combate: c, aliados: [r!] });
    const k1 = { ...katon, efectos: [...katon.efectos] };
    registrarTecnica(r!, k1, { combate: c });
    expect(k1.efectos).toContainEqual({ valor: 4, tipo: "de Daño" });
    const k2 = { ...katon, id: "KATO002R", efectos: [...katon.efectos] };
    registrarTecnica(r!, k2, { combate: c });
    expect(k2.efectos).not.toContainEqual({ valor: 4, tipo: "de Daño" });
  });
});

describe("Reducción de Visión, Ressōshiki y Henjinshiki (Ivan, 16-12-2026)", () => {
  const punio = () => tec("TAIJ002R", "Golpe Fuerte", "Taijutsu", 1, [[20, "de Daño"], [5, "de Lesión"]]);
  it("la Visión resta a la Esquiva (no a la Destreza) los turnos que dice la técnica", () => {
    const c = empezarCombate(pj, [ren]);
    const r = buscarParticipante(c, "Ren")!;
    const t = buscarParticipante(c, "Takeo")!;
    registrarTecnica(r, tec("RYOT101B", "Mōmoku", "Ninjutsu", 0, [[3, "de Reducción de Visión (1 turno)"]]));
    const a = resolverAtaque(c, "Ren", "Takeo", "ninguna");
    expect("motivo" in a ? [] : a.efectos).toMatchObject([{ nombre: "Reducción de Visión", valor: 3, turnos: 1 }]);
    expect(reduccionVision(t)).toBe(3);
    expect(atributosEnCombate(t).DES).toBe(30);
    // Desde el 18-12-2026 la Visión no baja la Esquiva: la baja un golpe sigiloso inadvertido.
    t.esquiva = { nivel: 1, potencial: 3 };
    registrarTecnica(r, tec("TAIJ002R", "Golpe Fuerte", "Taijutsu", 1, [[20, "de Daño"]]));
    marcarSorpresa(c, "Ren", "Takeo", 3);
    expect(resolverAtaque(c, "Ren", "Takeo", "esquiva")).toMatchObject({ motivo: expect.stringContaining("3 menos porque no lo ve venir") });
    expect(resolverAtaque(c, "Ren", "Takeo", "ninguna")).not.toHaveProperty("motivo");
    expect(t.sorpresa).toBeUndefined(); // la sorpresa era para un golpe
    finDeTurno(c);
    expect(reduccionVision(t)).toBe(0);
  });
  it("sin turnos, hasta el final del siguiente; mantenida, mientras se mantenga salvo que diga otra cosa", () => {
    const v = (tipo: string, de?: string) => efectosAlCuerpo([{ valor: 2, tipo }], "X", de)[0];
    expect(v("de Reducción de Visión")).toMatchObject({ turnos: 2 });
    expect(v("de Reducción de Visión", "Ren")).toMatchObject({ turnos: null, de: "Ren" });
    expect(v("de Reducción de Visión (2 turnos)", "Ren")).toMatchObject({ turnos: 2 });
    expect(v("de Reducción de Visión (2 turnos)", "Ren")).not.toHaveProperty("de");
  });
  it("Ressōshiki: sus golpes cuerpo a cuerpo suman Sangrado o Lesión hasta el final del combate o hasta desactivarla", () => {
    const c = empezarCombate(pj, [ren]);
    const t = buscarParticipante(c, "Takeo")!;
    registrarTecnica(t, tec("YANG202E", "Ressōshiki", "Especialidad", 1, [[3, "de Sangrado en Ataques Cuerpo a Cuerpo"]]));
    expect(efectosAlCuerpo(t.ultima!.efectos)).toEqual([]);
    const golpe = punio();
    registrarTecnica(t, golpe);
    expect(golpe.efectos).toContainEqual({ valor: 3, tipo: "de Sangrado" });
    const fuego = tec("KATO001R", "Bola de fuego", "Katon", 1, [[40, "de Daño"]]);
    registrarTecnica(t, fuego);
    expect(fuego.efectos).toHaveLength(1);
    for (let i = 0; i < 5; i++) finDeTurno(c);
    const tarde = punio();
    registrarTecnica(t, tarde);
    expect(tarde.efectos).toHaveLength(3);
    expect(desactivarTecnica(t, "YANG202E")).toBe(true);
    const sin = punio();
    registrarTecnica(t, sin);
    expect(sin.efectos).toHaveLength(2);
  });
  const manta = (c: ReturnType<typeof empezarCombate>) =>
    registrarTecnica(buscarParticipante(c, "Takeo")!, tec("YANG201E", "Henjinshiki", "Especialidad", 1, [[30, "de Resistencia"], [3, "de Sangrado al Atacante Cuerpo a Cuerpo"]]));
  it("Henjinshiki: aguanta el golpe sin efectos y quien golpea sangra; al romperse pasa el resto", () => {
    const c = empezarCombate(pj, [ren]);
    const t = buscarParticipante(c, "Takeo")!;
    const r = buscarParticipante(c, "Ren")!;
    manta(c);
    const vida = t.vida;
    registrarTecnica(r, punio());
    const uno = resolverAtaque(c, "Ren", "Takeo", "choque");
    expect(uno).toMatchObject({ efectos: [], manta: expect.stringContaining("no llega al cuerpo"), contraataque: expect.stringContaining("3 de Sangrado a Ren") });
    expect(t.vida).toBe(vida);
    expect(r.cuerpoActual.salud).toBe(9);
    registrarTecnica(r, punio());
    const dos = resolverAtaque(c, "Ren", "Takeo", "ninguna");
    expect(dos).toMatchObject({ manta: expect.stringContaining("se rompe; pasan 10"), contraataque: expect.any(String) });
    expect(t.vida).toBe(vida - 10);
    expect(t.efectos.map((e) => e.nombre)).toEqual(["Lesión"]);
  });
  it("Henjinshiki: un jutsu a distancia no recibe nada y la manta sigue hasta desactivarla", () => {
    const c = empezarCombate(pj, [ren]);
    const t = buscarParticipante(c, "Takeo")!;
    manta(c);
    registrarTecnica(buscarParticipante(c, "Ren")!, tec("FUUT001R", "Ráfaga", "Fuuton", 1, [[10, "de Daño"]]));
    expect(resolverAtaque(c, "Ren", "Takeo", "ninguna")).not.toHaveProperty("contraataque");
    for (let i = 0; i < 5; i++) finDeTurno(c);
    expect(t.efectos).toHaveLength(2);
    expect(desactivarTecnica(t, "YANG201E")).toBe(true);
    expect(t.efectos).toHaveLength(0);
    expect(desactivarTecnica(t, "YANG201E")).toBe(false);
  });
});

describe("bonos de las técnicas (patrones 17 y 18; Ivan, 16-12-2026)", () => {
  const atr = { FUE: 20, DES: 30, CCK: 40, INT: 25 };
  const deDoc = (id: string, naturaleza: string, efecto: string): TecnicaLanzada => ({ id, nombre: id, naturaleza, nivel: 0, efectos: efectosDe(efecto, atr, 0) });
  it("mejoras dobles de una mantenida: cada estadística lo suyo, y se van al desactivarla", () => {
    const c = empezarCombate(pj, [ren]);
    const t = buscarParticipante(c, "Takeo")!;
    const antes = { ...atributosEnCombate(t) };
    const vel = t.cuerpoActual.velocidad;
    registrarTecnica(t, deDoc("TOKA302E", "Especialidad", "[4] de Fuerza y Resistencia - [2] de Control de Chakra y Velocidad"), { porTurno: 50 });
    expect(atributosEnCombate(t)).toMatchObject({ FUE: antes.FUE + 4, CCK: antes.CCK + 2 });
    expect(t.cuerpoActual.velocidad).toBe(vel + 2);
    expect(t.escudo).toBe(4);
    desactivarMantenida(t, "TOKA302E");
    expect(atributosEnCombate(t)).toMatchObject(antes);
    expect(t.cuerpoActual.velocidad).toBe(vel);
    registrarTecnica(t, deDoc("SHOK201E", "Especialidad", "[3] de Fuerza e [1] de Inteligencia"), { porTurno: 20 });
    expect(atributosEnCombate(t)).toMatchObject({ FUE: antes.FUE + 3, INT: antes.INT + 1 });
  });
  it("Presto: a su bando sin el que toca, mientras lo mantenga", () => {
    const c = empezarCombate(pj, [ren, { ...ren, nombre: "Shiro" }]);
    const s = buscarParticipante(c, "Shiro")!;
    const [des, vel] = [atributosEnCombate(s).DES, s.cuerpoActual.velocidad];
    const r = buscarParticipante(c, "Ren")!;
    const presto = () => registrarTecnica(r, deDoc("SHIJ002R", "Ninjutsu", "[3] de Velocidad y Destreza de Aliados"), { porTurno: 10, combate: c });
    expect(presto()).toContainEqual(expect.stringContaining("para Shiro"));
    presto(); // se renueva, no se suma
    expect([atributosEnCombate(s).DES, s.cuerpoActual.velocidad]).toEqual([des + 3, vel + 3]);
    expect(buscarParticipante(c, "Takeo")!.efectos).toEqual([]);
    expect(atributosEnCombate(r).DES).toBe(ren.atributos.DES);
    desactivarMantenida(r, "SHIJ002R");
    expect(finDeTurno(c)).toContainEqual("Shiro pierde la mejora de SHIJ002R.");
    expect([atributosEnCombate(s).DES, s.cuerpoActual.velocidad]).toEqual([des, vel]);
  });
  it("armas: Tajuken, Konjiki y las barreras de Maki y Kinuzu (Ivan, 17-12-2026)", () => {
    expect(resistenciasDeFicha([{ valor: 3, tipo: "de Resistencia a Bukijutsu" }, { valor: 4, tipo: "de Resistencia a Cortes y Clavadas" }])).toEqual({ bukijutsu: 3, cortes: 4 });
    const golpe = (resistencias: Participante["resistencias"], t: Partial<TecnicaLanzada>, barrera?: string) => {
      const c = empezarCombate(pj, [ren]);
      const [t0, r] = c.participantes as [Participante, Participante];
      if (resistencias) t0.resistencias = resistencias;
      if (barrera) registrarTecnica(t0, deDoc("MAKI101E", "Especialidad", barrera));
      r.ultima = { id: "X001R", nombre: "Golpe", naturaleza: "Ninjutsu", nivel: 1, efectos: [{ valor: 10, tipo: "de Daño" }], ...t };
      const res = resolverAtaque(c, "Ren", "Takeo", "ninguna");
      if ("motivo" in res) throw new Error(res.motivo);
      return { quita: t0.vidaMax - t0.vida, efectos: res.efectos.length, c, t0 };
    };
    const corte = [{ valor: 10, tipo: "de Daño" }, { valor: 2, tipo: "de Sangrado" }];
    // Tajuken: Bukijutsu o cualquier golpe con armas.
    expect(golpe({ bukijutsu: 3 }, { naturaleza: "Bukijutsu", id: "BUKI001R" }).quita).toBe(7);
    expect(golpe({ bukijutsu: 3 }, { arma: "arrojadiza" }).quita).toBe(7);
    expect(golpe({ bukijutsu: 3 }, {}).quita).toBe(10);
    // Konjiki: los que hacen Sangrado.
    expect(golpe({ cortes: 4 }, { efectos: corte }).quita).toBe(6);
    expect(golpe({ cortes: 4 }, { id: "KONJ101E" }).quita).toBe(6); // Hasugane corta sin Sangrado
    expect(golpe({ cortes: 4 }, { arma: "empuñada" }).quita).toBe(10);
    expect(golpe({ cortes: 4 }, { id: "SUNKAT", nombre: "Koukiaru Taiyou (Hikasei)" }).quita).toBe(6);
    expect(golpe({ cortes: 4 }, { id: "SUNKAT", nombre: "Koukiaru Taiyou" }).quita).toBe(10);
    // Maki: toda arma; si la para entera, sin efectos. Kinuzu: solo lo arrojado.
    const armas = "[12] de Resistencia a Armas";
    expect(golpe(undefined, { arma: "empuñada", efectos: corte }, armas)).toMatchObject({ quita: 0, efectos: 0 });
    expect(golpe(undefined, { arma: "arrojadiza" }, "[6] de Resistencia a Armas").quita).toBe(4);
    expect(golpe(undefined, {}, armas).quita).toBe(10);
    expect(golpe(undefined, { arma: "empuñada" }, "[12] de Resistencia a Proyectiles Físicos").quita).toBe(10);
    const k = golpe(undefined, { arma: "arrojadiza" }, "[12] de Resistencia a Proyectiles Físicos");
    expect(k.quita).toBe(0);
    expect(k.t0.escudoArmas![0]!.valor).toBe(2);
    finDeTurno(k.c);
    expect(k.t0.escudoArmas).toBeUndefined();
    // Mientras aguanta, no pasa ningún efecto del arma, aunque pase daño.
    expect(golpe(undefined, { arma: "arrojadiza", efectos: corte }, "[6] de Resistencia a Armas")).toMatchObject({ quita: 4, efectos: 0 });
    // Rasgo «Arrojadiza»: proyectiles físicos, sin ser Bukijutsu. Kinuzu, hasta su nivel (aquí, 0).
    expect(golpe(undefined, { proyectil: true, efectos: corte }, armas)).toMatchObject({ quita: 0, efectos: 0 });
    expect(golpe({ bukijutsu: 3 }, { proyectil: true }).quita).toBe(10);
    expect(golpe(undefined, { proyectil: true }, "[12] de Resistencia a Proyectiles (Henkyaku)".replace(" (Henkyaku)", "")).quita).toBe(0);
    expect(golpe(undefined, { proyectil: true, nivel: 0 }, "[12] de Resistencia a Proyectiles Físicos").quita).toBe(0);
    expect(golpe(undefined, { proyectil: true, nivel: 1 }, "[12] de Resistencia a Proyectiles Físicos").quita).toBe(10);
  });
  it("mejoras de Daño en varios golpes: solo en el primero que se resuelve (Ivan, 18-12-2026)", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes as [Participante, Participante];
    r.ultima = { id: "KIDO101E", nombre: "Kumo Sōka", naturaleza: "Especialidad", nivel: 2, efectos: [{ valor: 15, tipo: "de Daño" }], golpes: 3, mejoraDaño: 5 };
    const quita = () => {
      const antes = t.vida;
      const res = resolverAtaque(c, "Ren", "Takeo", "ninguna");
      if ("motivo" in res) throw new Error(res.motivo);
      return antes - t.vida;
    };
    expect([quita(), quita(), quita()]).toEqual([15, 10, 10]);
    expect(r.ultima!.efectos[0]!.valor).toBe(15);
  });
  it("Miko Okage: los efectos necesitan más daño y la Vida no baja de 1 mientras dura (Ivan, 17-12-2026)", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes as [Participante, Participante];
    const antes = { ...t.cuerpoActual };
    registrarTecnica(t, deDoc("MIRO201E", "Especialidad", "[10] de Resistencia a Aliados - [10] de Resistencia a Efectos Secundarios"), { porTurno: 40, combate: c });
    expect(t.cuerpoActual).toEqual(antes);
    const pega = (daño: number) => {
      r.ultima = { id: "X001R", nombre: "Golpe", naturaleza: "Ninjutsu", nivel: 1, efectos: [{ valor: daño, tipo: "de Daño" }, { valor: 2, tipo: "de Sangrado" }] };
      const res = resolverAtaque(c, "Ren", "Takeo", "ninguna");
      if ("motivo" in res) throw new Error(res.motivo);
      return res;
    };
    expect(pega(10).efectos).toEqual([]);
    expect(t.vida).toBe(t.vidaMax);
    expect(pega(11).efectos.length).toBe(1);
    expect(pega(9999).inconsciente).toBeUndefined();
    expect(t.vida).toBe(1);
    t.efectos.push({ nombre: "Daño por Turno", valor: 50, nivel: null, turnos: 3 });
    finDeTurno(c);
    expect(t.vida).toBe(1);
    t.cuerpoActual.salud = 0; // la Salud a 0 sí deja inconsciente
    expect(estaInconsciente(t)).toBe(true);
    t.cuerpoActual.salud = 5;
    desactivarMantenida(t, "MIRO201E");
    expect(finDeTurno(c)).toContainEqual("Takeo pierde la Bendición de MIRO201E.");
    finDeTurno(c);
    expect(t.vida).toBe(0);
  });
  it("Miko Okage: Resistencia a Aliados, escudo para su bando con él o para los que diga", () => {
    const c = empezarCombate(pj, [ren, { ...ren, nombre: "Shiro" }]);
    const [r, s, t] = ["Ren", "Shiro", "Takeo"].map((n) => buscarParticipante(c, n)!) as [Participante, Participante, Participante];
    expect(registrarTecnica(r, deDoc("MIRO201E", "Especialidad", "[10] de Resistencia a Aliados"), { porTurno: 40, combate: c })).toContainEqual(expect.stringContaining("para Ren, Shiro"));
    expect([r.escudo, s.escudo, t.escudo]).toEqual([10, 10, undefined]);
    registrarTecnica(t, deDoc("MIRO201E", "Especialidad", "[6] de Resistencia a Aliados"), { porTurno: 40, combate: c, aliados: [t] });
    expect(t.escudo).toBe(6);
    expect(quienAplica("de Resistencia a Aliados")).toBe("resistencia a aliados");
  });
  it("jalea real: Velocidad 3 turnos a quien la toma", () => {
    const c = empezarCombate(pj, [ren]);
    const t = buscarParticipante(c, "Takeo")!;
    const vel = t.cuerpoActual.velocidad;
    registrarTecnica(t, deDoc("KAMI302E", "Especialidad", "[2] de Velocidad - [4] de Daño Cuerpo a Cuerpo"), { combate: c });
    finDeTurno(c);
    finDeTurno(c);
    expect(t.cuerpoActual.velocidad).toBe(vel + 2);
    finDeTurno(c);
    expect(t.cuerpoActual.velocidad).toBe(vel);
  });
  it("la comparativa que trae la técnica sustituye a la Inteligencia", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    r!.ultima = tec("HYUG001R", "Hakke", "Taijutsu", 1, [[50, "de Daño"], [25, "para Comparativa de Control Físico."]]);
    expect(resistir(r!, t!, "control_fisico")).toMatchObject({ atacante: 25, conSuTecnica: true });
    expect(resistir(r!, t!, "ilusion")).toMatchObject({ atacante: 60 });
    r!.ultima = tec("AKIZ002R", "Kyōdai Enketsu", "Bukijutsu", 1, [[34, "de Destreza para Comparativa"]]);
    expect(resistir(r!, t!, "control_fisico")).toMatchObject({ atacante: 34 });
  });
  it("al liberarse suman Onigumo, Tekkō y las mejoras de Resistencia Física", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    const base = resistir(r!, t!, "control_fisico", true).defensor;
    registrarTecnica(t!, deDoc("KIDO101B", "Ninjutsu", "[3] de Ventaja al Liberarse"), { porTurno: 10 });
    registrarTecnica(t!, deDoc("RESI101E", "Especialidad", "[4] de Fuerza por Turno"), { porTurno: 15 });
    t!.atrapado = 2;
    expect(resistir(r!, t!, "control_fisico", true).defensor).toBe(base + 3 + 20 + 8);
    expect(resistir(r!, t!, "control_fisico").defensor).toBe(base);
    registrarTecnica(t!, tec("RESI001R", "Resistencia Física", "Resistencia", 0, [[20, "de Comparativa contra Inteligencia"], [5, "de Fuerza"]]));
    expect(resistir(r!, t!, "control_fisico").defensor).toBe(base + 5);
    expect(resistir(r!, t!, "control_fisico").defensor).toBe(base); // se gastan
  });
  it("Ugoki: bajo el umbral el control físico no es total y pierde Velocidad hasta liberarse", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    const vel = t!.cuerpoActual.velocidad;
    r!.atributos.INT = t!.atributos.FUE + 3;
    const sin = resistir(r!, t!, "control_fisico");
    expect(sin.gana).toBe("atacante");
    const diferencia = sin.atacante - sin.defensor;
    registrarTecnica(t!, deDoc("RESI102E", "Especialidad", "[4] de Umbral - [4] de Velocidad"), { porTurno: 25 });
    expect(t!.cuerpoActual.velocidad).toBe(vel); // mantenerlo no sube la Velocidad
    t!.mantenidas[0]!.efectos = [{ valor: Math.max(1, diferencia), tipo: "de Umbral" }, { valor: 4, tipo: "de Velocidad" }];
    if (sin.gana === "atacante") {
      expect(resistir(r!, t!, "control_fisico").ugoki).toContain("no es total");
      expect(t!.cuerpoActual.velocidad).toBe(vel - 4);
      t!.efectos.push({ nombre: "Inmovilización", valor: 5, nivel: null, turnos: null });
      expect(motivoInmovilizado(t!, "Taijutsu")).toBeNull();
      expect(motivoInmovilizado(t!, "Ninjutsu")).toContain("salvo Taijutsu");
      liberar(t!);
      expect(motivoInmovilizado(t!, "Ninjutsu")).toBeNull();
      expect(t!.cuerpoActual.velocidad).toBe(vel);
      resistir(r!, t!, "control_fisico");
      desactivarMantenida(t!, "RESI102E");
      expect(t!.cuerpoActual.velocidad).toBe(vel);
    }
    t!.mantenidas = [];
    registrarTecnica(t!, deDoc("RESI102E", "Especialidad", "[4] de Umbral - [4] de Velocidad"), { porTurno: 25 });
    t!.mantenidas[0]!.efectos = [{ valor: 0.5, tipo: "de Umbral" }, { valor: 4, tipo: "de Velocidad" }];
    expect(resistir(r!, t!, "control_fisico").ugoki).toBeUndefined();
  });
  it("bonos de clan: Daño a lo que ataca y Resistencia a lo que defiende; Jiki, solo a las defensas", () => {
    const c = empezarCombate(pj, [ren]);
    const t = buscarParticipante(c, "Takeo")!;
    registrarTecnica(t, deDoc("MIRO003R", "Ninjutsu", "[4] de Daño o Resistencia del Clan"), { porTurno: 15 });
    const ataque = tec("MIRO001R", "Ataque", "Ninjutsu", 1, [[10, "de Daño"]]);
    const defensa = tec("MIRO002R", "Barrera", "Ninjutsu", 1, [[10, "de Resistencia"]]);
    registrarTecnica(t, ataque);
    registrarTecnica(t, defensa);
    expect(ataque.efectos).toContainEqual({ valor: 4, tipo: "de Daño" });
    expect(defensa.efectos).toContainEqual({ valor: 4, tipo: "de Resistencia" });
    t.efectos.push(...bonosDeFicha([{ id: "JIKI101B", nombre: "Jiton", efectos: [{ valor: 3, tipo: "de Resistencia en Defensas Jiton" }] }]));
    const arena = tec("JIKI001R", "Arena", "Jiton", 1, [[10, "de Daño"]]);
    const muro = tec("JIKI002R", "Muro", "Jiton", 1, [[10, "de Resistencia"]]);
    registrarTecnica(t, arena);
    registrarTecnica(t, muro);
    expect(arena.efectos).toHaveLength(1);
    expect(muro.efectos).toContainEqual({ valor: 3, tipo: "de Resistencia" });
  });
  it("pasivas: Resistencia a Katon resta a cada golpe y Jinsoku tiene siempre más Velocidad", () => {
    const c = empezarCombate(pj, [ren]);
    const t = buscarParticipante(c, "Takeo")!;
    const r = buscarParticipante(c, "Ren")!;
    t.resistencias = resistenciasDeFicha([{ valor: 4, tipo: "de Resistencia a Katon" }])!;
    const vida = t.vida;
    for (const n of ["Katon", "Katon", "Suiton"]) {
      r.ultima = tec("X", "X", n, 1, [[10, "de Daño"]]);
      resolverAtaque(c, "Ren", "Takeo", "ninguna");
    }
    expect(t.vida).toBe(vida - 6 - 6 - 10);
    const vel = t.cuerpo.velocidad;
    aplicarPasivasPermanentes(t, [{ id: "JINS101B", efectos: [{ valor: 3, tipo: "de Velocidad" }] }, { id: "HOSH101B", efectos: [{ valor: 9, tipo: "de Velocidad" }] }]);
    expect([t.cuerpo.velocidad, t.cuerpoActual.velocidad]).toEqual([vel + 3, vel + 3]);
  });
});

describe("medidores de clan (Ivan, 16-12-2026)", () => {
  it("enjambres Kamizuru: mueren al perder un choque o si los atacan; Hachimitsu los regenera", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    prepararRecursos(t!, ["KAMI"], 3);
    expect(t!.recursos?.Enjambres).toEqual({ valor: 3, max: 3 });
    const enjambre = (n: number): TecnicaLanzada => ({ ...tec("KAMI101B", "Hachi No Jutsu", "Ninjutsu", 0, [[10, "de Daño"]]), enjambres: n, choque: { daño: 0 } });
    registrarTecnica(t!, enjambre(2));
    registrarTecnica(r!, { ...katon, choque: { daño: 0 } });
    expect(resolverAtaque(c, "Takeo", "Ren", "choque")).toMatchObject({ resumen: expect.stringContaining("Mueren 2 enjambres") });
    expect(t!.recursos!.Enjambres!.valor).toBe(1);
    registrarTecnica(t!, { ...tec("KAMI101B", "Hachi No Jutsu", "Ninjutsu", 0, [[40, "de Daño"]]), enjambres: 1 });
    registrarTecnica(r!, { ...katon, choque: { daño: 0 } });
    expect(resolverAtaque(c, "Takeo", "Ren", "choque")).toMatchObject({ empate: true });
    expect(t!.recursos!.Enjambres!.valor).toBe(1); // con empate no muere
    registrarTecnica(t!, enjambre(1));
    resolverAtaque(c, "Takeo", "Ren", "ninguna"); // impacta: vuelve
    expect(t!.recursos!.Enjambres!.valor).toBe(1);
    // Empate: no muere (Ivan, 17-12-2026).
    registrarTecnica(t!, enjambre(1));
    registrarTecnica(r!, { ...tec("X001R", "Golpe igual", "Ninjutsu", 0, [[10, "de Daño"]]), choque: { daño: 0 } });
    expect(resolverAtaque(c, "Takeo", "Ren", "choque")).toMatchObject({ empate: true, receptor: null });
    expect(t!.recursos!.Enjambres!.valor).toBe(1);
    // También muere si defiende chocando y pierde.
    t!.recursos!.Enjambres!.valor = 2;
    registrarTecnica(t!, enjambre(1));
    registrarTecnica(r!, { ...katon, choque: { daño: 0 } });
    expect(resolverAtaque(c, "Ren", "Takeo", "choque")).toMatchObject({ resumen: expect.stringContaining("Mueren 1 enjambre de Takeo") });
    expect(t!.recursos!.Enjambres!.valor).toBe(1);
    expect(atacarEnjambres(c, "Ren", "Takeo", 5)).toMatchObject({ resumen: expect.stringContaining("acaba con 1 enjambre") });
    expect(t!.recursos!.Enjambres!.valor).toBe(0);
    expect(atacarEnjambres(c, "Ren", "Takeo")).toHaveProperty("motivo");
    registrarTecnica(t!, tec("KAMI202E", "Hachimitsu No Kaifuku", "Especialidad", 0, [[1, "de Enjambre Regenerado por Turno"]]), { porTurno: 25 });
    expect(finDeTurno(c)).toContainEqual(expect.stringContaining("regenera 1 enjambre"));
    expect(t!.recursos!.Enjambres!.valor).toBe(1);
  });
  it("Gordura 20 + MCCK, Hidratación = Tenketsu, Furor de los Senritsu y Bis", () => {
    const c = empezarCombate(pj, [ren]);
    const [t] = c.participantes;
    prepararRecursos(t!, ["AKIM", "HOZU", "SHIJ"]);
    expect(t!.recursos).toEqual({ Gordura: { valor: 22, max: 22 }, Hidratación: { valor: 10, max: 10 }, Furor: { valor: 0, max: 999 } });
    expect(gastarRecurso(t!, "Gordura", 30)).toMatch(/solo tiene 22/);
    expect(gastarRecurso(t!, "Gordura", 5)).toBeNull();
    registrarTecnica(t!, tec("AKIM301E", "Shokuji No Jutsu", "Especialidad", 1, [[1, "de Gordura Regenerada"]]), { combate: c });
    expect(t!.recursos!.Gordura!.valor).toBe(22);
    // Gōsuiwan: −1 al activarlo y −1 cada turno.
    registrarTecnica(t!, tec("HOZU002R", "Gōsuiwan No Jutsu", "Suiton", 0, [[2, "de Fuerza"], [-1, "de Hidratación"]]), { porTurno: 15, combate: c });
    expect(t!.recursos!.Hidratación!.valor).toBe(9);
    // Tres Senritsu en tres turnos: 3 cargas; Bis con 3 hace solo su daño base.
    for (let i = 0; i < 3; i++) {
      registrarTecnica(t!, tec(`SHIJ00${i}R`, `Senritsu: Nota ${i}`, "Ninjutsu", 1, [[10, "de Daño"]]), { combate: c });
      finDeTurno(c);
    }
    expect(t!.recursos!.Hidratación!.valor).toBe(6);
    expect(t!.recursos!.Furor!.valor).toBe(3);
    const bis = tec("SHIJ303E", "Bis", "Especialidad", 5, [[40, "de Daño"], [20, "de Daño con 6 Cargas"], [2, "de Daño por Carga Extra desde 10"]]);
    registrarTecnica(t!, bis, { combate: c });
    expect(bis.efectos).toEqual([{ valor: 40, tipo: "de Daño" }]);
    expect(t!.recursos!.Furor!.valor).toBe(0);
    // Con 11 cargas: base + 20 + 2 × 2.
    t!.recursos!.Furor!.valor = 11;
    const bis2 = tec("SHIJ303E", "Bis", "Especialidad", 5, [[40, "de Daño"], [20, "de Daño con 6 Cargas"], [2, "de Daño por Carga Extra desde 10"]]);
    delete t!.cooldowns["SHIJ303E"];
    registrarTecnica(t!, bis2, { combate: c });
    expect(bis2.efectos.map((e) => e.valor)).toEqual([40, 20, 4]);
    // Sin Senritsu en un turno se pierde el Furor; hidratarse con la regeneración de Chakra.
    t!.recursos!.Furor!.valor = 4;
    finDeTurno(c);
    expect(t!.recursos!.Furor!.valor).toBe(0);
    const antes = t!.recursos!.Hidratación!.valor;
    regenerarChakra(t!);
    expect(t!.recursos!.Hidratación!.valor).toBe(Math.min(10, antes + 2));
  });
});

describe("Bonos de escena (Ivan, 18-12-2026)", () => {
  it("Shoku: Hiru de día, Yoru de noche, los dos al amanecer y ninguno sin cielo", () => {
    const tShoku = () => tec("SHOK001R", "Hikari", "Ninjutsu", 1, [[20, "de Daño"], [null, "Hiru: 2 de Daño por Quemadura"], [null, "Yoru: 2 de Reducción de Velocidad"]]);
    const c = empezarCombate(pj, [ren]);
    const [t] = c.participantes;
    const sin = tShoku();
    registrarTecnica(t!, sin, { combate: c });
    expect(sin.efectos).toHaveLength(3); // sin escena marcada, quedan como aviso
    for (const [momento, tipos] of [["dia", ["de Daño", "de Daño por Quemadura"]], ["noche", ["de Daño", "de Reducción de Velocidad"]], ["amanecer", ["de Daño", "de Daño por Quemadura", "de Reducción de Velocidad"]], ["sin_cielo", ["de Daño"]]] as const) {
      cambiarEscena(c, { momento });
      t!.cooldowns = {};
      const x = tShoku();
      registrarTecnica(t!, x, { combate: c });
      expect(x.efectos.map((e) => e.tipo)).toEqual(tipos);
    }
  });
  it("Hinoiri: al bajar del 75 % del Chakra, Control de Chakra de día, una vez", () => {
    const c = empezarCombate(pj, [ren]);
    const [t] = c.participantes;
    prepararEscena(t!, [{ id: "SHOK101B", efectos: [{ valor: 2, tipo: "de Control de Chakra de Día" }, { valor: 2, tipo: "de Velocidad de Noche" }] }]);
    cambiarEscena(c, { momento: "dia" });
    const cck = atributosEnCombate(t!).CCK;
    t!.chakra = Math.floor(t!.chakraMax * 0.7);
    expect(finDeTurno(c)).toContainEqual(expect.stringContaining("Hinoiri"));
    expect(atributosEnCombate(t!).CCK).toBe(cck + 2);
    expect(finDeTurno(c).some((a) => a.includes("Hinoiri"))).toBe(false);
  });
  it("Hoshigaki bajo el agua: Velocidad y Daño a Taijutsu; fuera del agua, nada", () => {
    const c = empezarCombate(pj, [ren]);
    const [t] = c.participantes;
    prepararEscena(t!, [{ id: "HOSH101B", efectos: [{ valor: 1, tipo: "de Velocidad" }, { valor: 1, tipo: "de Daño" }] }]);
    const vel = t!.cuerpoActual.velocidad;
    cambiarEscena(c, { bajoElAgua: true });
    expect(t!.cuerpoActual.velocidad).toBe(vel + 1);
    const golpe = tec("TAIJ001R", "Puñetazo", "Taijutsu", 1, [[10, "de Daño"]]);
    registrarTecnica(t!, golpe, { combate: c });
    expect(golpe.efectos).toContainEqual({ valor: 1, tipo: "de Daño" });
    const katon2 = tec("KATO001R", "Bola de fuego", "Katon", 1, [[40, "de Daño"]]);
    registrarTecnica(t!, katon2, { combate: c });
    expect(katon2.efectos).toEqual([{ valor: 40, tipo: "de Daño" }]);
    cambiarEscena(c, { bajoElAgua: false });
    expect(t!.cuerpoActual.velocidad).toBe(vel);
  });
  it("visión: de noche 5, niebla 10; el Byakugan y el Sharingan se libran", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    cambiarEscena(c, { momento: "noche" });
    expect(reduccionVision(t!)).toBe(5);
    cambiarEscena(c, { niebla: "niebla" });
    expect(reduccionVision(t!)).toBe(10);
    r!.mantenidas.push({ id: "UCHI101B", nombre: "Sharingan", porTurno: 30 });
    expect(reduccionVision(r!)).toBe(0);
    cambiarEscena(c, { momento: "dia", niebla: null });
    expect(reduccionVision(t!)).toBe(0);
  });
  it("Byakugan: cada punto de visión da una búsqueda adicional por turno", () => {
    const c = empezarCombate(pj, [ren]);
    const t = c.participantes[0]!;
    expect(puntosDeVision(t, c.turno)).toBe(0);
    t.mantenidas.push({ id: "HYUG101B", nombre: "Byakugan", porTurno: 10, efectos: [{ valor: 3, tipo: "de Puntos de Visión" }] });
    expect(puntosDeVision(t, c.turno)).toBe(3);
    const dados = [0.1, 0.1, 0.99]; // 3, 3, 20
    const r = busquedaExtra(t, c.turno, 30, 5, () => dados.shift()!);
    expect(r).toEqual({ dados: [3, 3, 20], detectada: true });
    expect(puntosDeVision(t, c.turno)).toBe(0);
    expect(puntosDeVision(t, c.turno + 1)).toBe(3);
    t.mantenidas = [{ id: "HYUG102B", nombre: "Byakugan (1 Ojo)", porTurno: 10 }];
    expect(puntosDeVision(t, c.turno + 1)).toBe(1);
  });
  it("dōjutsu y visión: la niebla de los Heizu no tapa ningún dōjutsu; Hi No Me y Taka No Me ven de noche", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes as [Participante, Participante];
    registrarTecnica(t, tec("HEIZ001R", "Kōmu Enkai No Jutsu", "Ninjutsu", 1, []), { combate: c });
    expect(reduccionVision(r)).toBe(10);
    r.mantenidas.push({ id: "CHIN101B", nombre: "Ketsuryugan", porTurno: 5 });
    expect(reduccionVision(r)).toBe(0);
    // Todos los dōjutsu ven el chakra a bastantes metros: en la niebla natural, el Ketsuryugan ve.
    const c2 = empezarCombate(pj, [ren]);
    const r2 = c2.participantes[1]!;
    r2.mantenidas.push({ id: "CHIN101B", nombre: "Ketsuryugan", porTurno: 5 });
    cambiarEscena(c2, { niebla: "niebla" });
    expect(reduccionVision(r2)).toBe(0);
    r2.mantenidas = [];
    // De noche: Hi No Me (Pakura) y Taka No Me (aves) no pierden visión; con niebla, sí.
    cambiarEscena(c2, { momento: "noche", niebla: null });
    r2.mantenidas.push({ id: "PAKU301E", nombre: "Shakuton: Hi No Me", porTurno: 5 });
    expect(reduccionVision(r2)).toBe(0);
    expect(reduccionVision(c2.participantes[0]!)).toBe(5);
    c2.participantes[0]!.mantenidas.push({ id: "INAV302E", nombre: "Taka No Me", porTurno: 30 });
    expect(reduccionVision(c2.participantes[0]!)).toBe(0);
    cambiarEscena(c2, { niebla: "niebla" });
    expect(reduccionVision(r2)).toBe(10);
  });
  it("Unare Kiri deja su estela los turnos de su texto; Taihen Kerumi No Arashi llena el campo de humo", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes as [Participante, Participante];
    registrarTecnica(t, tec("HEIZ003R", "Unare Kiri No Jutsu", "Yang", 1, [[2, "de Turnos con Niebla"]]), { combate: c, porTurno: 25 });
    expect(reduccionVision(r)).toBe(10);
    expect(c.nubes![0]!.turnos).toBe(2);
    const c2 = empezarCombate(pj, [ren]);
    registrarTecnica(c2.participantes[1]!, tec("IBUR203E", "Taihen Kerumi No Arashi", "Especialidad", 5, []), { combate: c2, porTurno: 50 });
    expect(reduccionVision(c2.participantes[0]!)).toBe(10);
  });
  it("nieblas y humos de técnicas: se ponen solos, la de Kiri tapa el Sharingan y se disipan", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    registrarTecnica(t!, tec("SARU002R", "Katon: Haisekishō", "Katon", 3, [[40, "de Daño"]]), { combate: c });
    expect(reduccionVision(r!)).toBe(10);
    expect(reduccionVision(t!)).toBe(10);
    r!.mantenidas.push({ id: "UCHI101B", nombre: "Sharingan", porTurno: 30 });
    expect(reduccionVision(r!)).toBe(0);
    finDeTurno(c);
    expect(finDeTurno(c)).toContainEqual(expect.stringContaining("Se disipa"));
    expect(reduccionVision(t!)).toBe(0);
    registrarTecnica(t!, tec("KIRNIN", "Kirigakure", "Ninjutsu", 1, []), { combate: c });
    expect(reduccionVision(r!)).toBe(10); // la niebla de Kiri tapa el Sharingan
    // Terumi: su bando ve en su niebla.
    const c2 = empezarCombate(pj, [ren]);
    registrarTecnica(c2.participantes[0]!, tec("TERU101E", "Kirigakure No Jutsu", "Especialidad", 0, []), { combate: c2 });
    expect(reduccionVision(c2.participantes[0]!)).toBe(0);
    expect(reduccionVision(c2.participantes[1]!)).toBe(10);
    // Iburi: ve a través del humo.
    const c3 = empezarCombate(pj, [ren]);
    prepararEscena(c3.participantes[1]!, [{ id: "IBUR101B", efectos: [] }]);
    cambiarEscena(c3, { niebla: "humo" });
    expect(reduccionVision(c3.participantes[1]!)).toBe(0);
    expect(reduccionVision(c3.participantes[0]!)).toBe(10);
  });
});

describe("Reflejos (Ivan, 18-12-2026)", () => {
  it("Go-Banme: refleja Taijutsu de su nivel o menor; armas arrojadas solo desde nivel 4, al doble", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    registrarTecnica(t!, tec("IWATAI", "Go-Banme", "Taijutsu", 3, []), { combate: c });
    registrarTecnica(r!, tec("TAIJ002R", "Golpe Fuerte", "Taijutsu", 2, [[20, "de Daño"]]), { combate: c });
    const vidaT = t!.vida, vidaR = r!.vida;
    const a = resolverAtaque(c, "Ren", "Takeo", "reflejo");
    expect(a).toMatchObject({ resumen: expect.stringContaining("refleja Golpe Fuerte"), receptor: "Ren" });
    expect(t!.vida).toBe(vidaT);
    expect(r!.vida).toBe(vidaR - 20);
    // Ninjutsu: no se refleja.
    registrarTecnica(r!, tec("FUUT001R", "Ráfaga", "Fuuton", 1, [[45, "de Daño"]]), { combate: c });
    expect(resolverAtaque(c, "Ren", "Takeo", "reflejo")).toMatchObject({ motivo: expect.stringContaining("solo refleja Taijutsu") });
    // Taijutsu de más nivel.
    registrarTecnica(r!, tec("TAIJ009R", "Golpe Brutal", "Taijutsu", 4, [[30, "de Daño"]]), { combate: c });
    expect(resolverAtaque(c, "Ren", "Takeo", "reflejo")).toMatchObject({ motivo: expect.stringContaining("igual o menor") });
    // Arma arrojada: nivel 3 no; nivel 4 sí, al doble.
    const kunai = { ...tec("BUKI002R", "Ataque Arrojadizo", "Bukijutsu", 1, [[10, "de Daño"]]), arma: "arrojadiza" as const };
    registrarTecnica(r!, kunai, { combate: c });
    expect(resolverAtaque(c, "Ren", "Takeo", "reflejo")).toMatchObject({ motivo: expect.stringContaining("desde nivel 4") });
    t!.cooldowns = {};
    registrarTecnica(t!, tec("IWATAI", "Go-Banme", "Taijutsu", 4, []), { combate: c });
    const antes = r!.vida;
    expect(resolverAtaque(c, "Ren", "Takeo", "reflejo")).toMatchObject({ resumen: expect.stringContaining("el doble") });
    expect(r!.vida).toBe(antes - 20);
  });
  it("clones del Bunshin: se cuentan, el atacado se desvanece con su Confusión y el Sharingan no se equivoca", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes as [Participante, Participante];
    registrarTecnica(r, { ...tec("GENBUN", "Bunshin No Jutsu", "Ninjutsu", 4, []), efectos: [{ valor: null, tipo: "5 clones que se mueven por separado: 3 de Confusión a quien ataque a uno de ellos" }] }, { combate: c });
    expect(r.clones).toEqual({ tecnica: "Bunshin No Jutsu", cantidad: 5, confusion: 3 });
    registrarTecnica(t, tec("TAIJ002R", "Golpe Fuerte", "Taijutsu", 1, [[20, "de Daño"]]), { combate: c });
    const vida = r.vida;
    const res = resolverAtaque(c, "Takeo", "clon de Ren", "ninguna");
    if ("motivo" in res) throw new Error(res.motivo);
    expect(res).toMatchObject({ daño: 0, receptor: "Takeo", resumen: expect.stringContaining("Le quedan 4") });
    expect(t.efectos.some((e) => e.nombre === "Confusión")).toBe(true);
    expect(r.vida).toBe(vida);
    // Con el Sharingan: no ataca a un clon por error.
    t.mantenidas.push({ id: "UCHI101B", nombre: "Sharingan", porTurno: 30 });
    t.cooldowns = {};
    registrarTecnica(t, tec("TAIJ003R", "Patada", "Taijutsu", 1, [[10, "de Daño"]]), { combate: c });
    expect(resolverAtaque(c, "Takeo", "clon de Ren", "ninguna")).toMatchObject({ motivo: expect.stringContaining("Sharingan") });
    // Sin clones.
    expect(resolverAtaque(c, "Ren", "clon de Takeo", "ninguna")).toMatchObject({ motivo: expect.stringContaining("no tiene clones") });
  });
  it("Shidan Kagami: refleja ninjutsu hasta su número y lo puede desviar contra otro", () => {
    const c = empezarCombate(pj, [ren, { ...ren, nombre: "Shiro" }]);
    const [t, r, s] = c.participantes as [Participante, Participante, Participante];
    const shidan = () => registrarTecnica(t, tec("SPTO303E", "Senpō: Shidan Kagami / Kame Kousou", "Especialidad", 5, [[40, "de Ninjutsu reflejado"]]), { combate: c });
    shidan();
    registrarTecnica(r, tec("FUUT001R", "Ráfaga", "Fuuton", 1, [[30, "de Daño"]]), { combate: c });
    const [vt, vr, vs] = [t.vida, r.vida, s.vida];
    expect(resolverAtaque(c, "Ren", "Takeo", "reflejo")).toMatchObject({ resumen: expect.stringContaining("Shidan Kagami: no le toca"), receptor: null });
    expect([t.vida, r.vida]).toEqual([vt, vr]);
    const d = resolverAtaque(c, "Takeo", "Shiro", "ninguna");
    if ("motivo" in d) throw new Error(d.motivo);
    expect(s.vida).toBe(vs - 30);
    // Taijutsu o más daño que su número: no.
    t.cooldowns = {};
    shidan();
    registrarTecnica(r, tec("TAIJ002R", "Golpe Fuerte", "Taijutsu", 1, [[20, "de Daño"]]), { combate: c });
    expect(resolverAtaque(c, "Ren", "Takeo", "reflejo")).toMatchObject({ motivo: expect.stringContaining("solo refleja ninjutsu") });
    r.cooldowns = {};
    registrarTecnica(r, tec("KATO009R", "Gran Fuego", "Katon", 2, [[60, "de Daño"]]), { combate: c });
    expect(resolverAtaque(c, "Ren", "Takeo", "reflejo")).toMatchObject({ motivo: expect.stringContaining("de hasta 40") });
  });
  it("Gyakuten No Kagami: con Sharingan, devuelve la ilusión pagando su coste y hasta MINTx1 de nivel", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    registrarTecnica(r!, { ...tec("GENJ001R", "Ilusión", "Genjutsu", 2, []), coste: 30 }, { combate: c });
    expect(reflejarGenjutsu(c, r!, t!)).toMatchObject({ motivo: expect.stringContaining("UCHI103E") });
    t!.especialidades = ["UCHI103E"];
    expect(reflejarGenjutsu(c, r!, t!)).toMatchObject({ motivo: expect.stringContaining("Sharingan") });
    t!.mantenidas.push({ id: "UCHI101B", nombre: "Sharingan", porTurno: 30 });
    const chakra = t!.chakra;
    const g = reflejarGenjutsu(c, r!, t!);
    expect(g).toMatchObject({ pagado: 30 });
    expect(t!.chakra).toBe(chakra - 30);
  });
});

describe("Píldoras Akimichi y Suika (Ivan, 18-12-2026)", () => {
  it("las píldoras van en orden, llenan la Gordura, dan bono y especialidad, y al acabar la vacían", () => {
    const c = empezarCombate(pj, [ren]);
    const [t] = c.participantes;
    prepararRecursos(t!, ["AKIM"]);
    gastarRecurso(t!, "Gordura", 10);
    expect(motivoPildora(t!, "amarilla")).toMatch(/le toca la verde/);
    const fue = atributosEnCombate(t!).FUE;
    const notas = tomarPildora(t!, "verde", "KATO101E");
    expect(notas[0]).toMatch(/Píldora verde/);
    expect(t!.recursos!.Gordura!.valor).toBe(22);
    expect(atributosEnCombate(t!).FUE).toBeGreaterThan(fue);
    expect(t!.especialidades).toContain("KATO101E");
    // La amarilla sustituye a la verde.
    tomarPildora(t!, "amarilla");
    expect(atributosEnCombate(t!).FUE).toBe(fue);
    expect(t!.especialidades ?? []).not.toContain("KATO101E");
    expect(t!.efectos.filter((e) => e.nombre === "Píldora")).toHaveLength(1);
    tomarPildora(t!, "roja");
    expect(t!.escudo).toBeGreaterThan(0);
    expect(motivoPildora(t!, "verde")).toMatch(/tres píldoras/);
    let avisos: string[] = [];
    for (let i = 0; i < 10 && !avisos.some((a) => /pierde el conocimiento/.test(a)); i++) avisos = finDeTurno(c);
    expect(avisos).toContainEqual(expect.stringContaining("pierde toda la Gordura"));
    expect(t!.recursos!.Gordura!.valor).toBe(0);
    expect(t!.escudo ?? 0).toBe(0);
    expect(estaInconsciente(t!)).toBe(true);
  });
  it("Suika amortigua un golpe físico con Hidratación y los efectos entran", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    prepararRecursos(t!, ["HOZU"]);
    const suika = efectosDe("[CCK/2] de Resistencia, Consume 1 de Hidratación cada [MDESx1] de Daño amortiguado", atributosEnCombate(t!), 1);
    registrarTecnica(t!, tec("HOZU001R", "Suika No Jutsu", "Suiton", 1, suika.map((e) => [e.valor, e.tipo])), { combate: c });
    expect(t!.amortigua).toEqual({ valor: 20, cada: 2 });
    const vida = t!.vida;
    registrarTecnica(r!, tec("TAIJ001R", "Puñetazo", "Taijutsu", 1, [[30, "de Daño"], [2, "de nivel de Sangrado"]]), { combate: c });
    const res = resolverAtaque(c, "Ren", "Takeo", "ninguna");
    expect(res).toMatchObject({ manta: expect.stringContaining("amortigua 20") });
    expect(t!.vida).toBe(vida - 10);
    expect(t!.recursos!.Hidratación!.valor).toBe(0);
    expect(t!.efectos.some((e) => /Sangrado/.test(e.nombre))).toBe(true);
    expect(t!.amortigua).toBeUndefined();
  });
});

describe("Bukijutsu sin cooldown (BUKI101B)", () => {
  it("el Ataque Arrojadizo se puede repetir el turno siguiente", () => {
    const c = empezarCombate(pj, [ren]);
    const [t] = c.participantes;
    registrarTecnica(t!, tec("BUKI002R", "Ataque Arrojadizo", "Bukijutsu", 0, [[10, "de Daño"]]));
    expect(motivoCooldown(t!, "BUKI002R")).toBeNull();
  });
});

describe("Yasui (ICHI201E; Ivan, 20-12-2026)", () => {
  it("el amansado hace menos daño, ve peor y pierde Inteligencia durante 3 turnos", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    registrarTecnica(t!, tec("ICHI201E", "Yasui", "Ninjutsu", 2, [[2, "de Reducción de Daño"], [1, "de Reducción de Inteligencia y Percepción"]]));
    resolverAtaque(c, "Takeo", "Ren", "ninguna");
    expect(r!.efectos.map((e) => [e.nombre, e.valor, e.turnos])).toEqual([
      ["Reducción de Daño", 2, 3],
      ["Reducción de Inteligencia", 1, 3],
      ["Reducción de Visión", 1, 3],
    ]);
    registrarTecnica(r!, tec("KATO001R", "Gōkakyū", "Ninjutsu", 0, [[10, "de Daño"]]));
    expect(resolverAtaque(c, "Ren", "Takeo", "ninguna")).toMatchObject({ daño: 8 });
  });
});

describe("Tsubun / Fuyashi (ICHI301E; Ivan, 20-12-2026)", () => {
  it("Tsubun quita [MCCKx1] de Daño y Rango al jutsu pendiente del rival; Fuyashi suma al propio", () => {
    const c = empezarCombate(pj, [ren]);
    const [t, r] = c.participantes;
    const gokakyu = () => tec("KATO001R", "Gōkakyū", "Ninjutsu", 2, [[20, "de Daño"], [12, "de Rango"]]);
    r!.ultima = gokakyu();
    c.pendientes = [{ atacante: "Ren", tecnica: r!.ultima, resueltoContra: [] }];
    // Takeo: CCK 40 → MCCK 2.
    registrarTecnica(t!, tec("ICHI301E", "Tsubun / Fuyashi", "Ninjutsu", 3, [[null, "−2 de Daño y −2 de Rango"]]));
    expect(palabraIchigi(c, t!, "Ren")).toMatchObject({ resumen: expect.stringContaining("-2 de Daño y -2 de Rango") });
    expect(resolverAtaque(c, "Ren", "Takeo", "ninguna")).toMatchObject({ daño: 18 });
    // Nivel mayor que el de la palabra: no.
    r!.ultima = { ...gokakyu(), nivel: 4 };
    c.pendientes = [{ atacante: "Ren", tecnica: r!.ultima, resueltoContra: [] }];
    expect(palabraIchigi(c, t!, "Ren")).toHaveProperty("motivo");
    // Fuyashi sobre el jutsu propio sin resolver.
    const propio = tec("KATO001R", "Gōkakyū", "Ninjutsu", 1, [[20, "de Daño"]]);
    c.pendientes = [{ atacante: "Takeo", tecnica: propio, resueltoContra: [] }];
    registrarTecnica(t!, tec("ICHI301E", "Tsubun / Fuyashi", "Ninjutsu", 3, [[null, "+2 de Daño y +2 de Rango"]]));
    expect(palabraIchigi(c, t!, "Takeo")).toMatchObject({ resumen: expect.stringContaining("+2 de Daño") });
    expect(propio.efectos.reduce((s, e) => s + (e.valor ?? 0), 0)).toBe(22);
  });
});
