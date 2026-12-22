import { describe, expect, it } from "vitest";
import { chasquido, empezarCombate, fijarCentro, prepararEscenario, puedeChasquear, reduccionVision, registrarTecnica, resolverAtaque, tapadoPorCeniza, type Participante, type TecnicaLanzada } from "./combate.js";
import { anotarDeclaracion, cerrarTurno, panelCombate } from "./turnos.js";
import "./pruebas-sin-critico.js";

// Katon: Haisekishō (SARU002R; Ivan, 22-12-2026).
const atributos = { FUE: 30, DES: 40, INT: 30, CCK: 40 };
const cuerpo = { velocidad: 20, sigilo: 10, salud: 20, tenketsu: 10 };
const ceniza = (): TecnicaLanzada => ({
  id: "SARU002R", nombre: "Haisekishō", naturaleza: "Katon", nivel: 3,
  efectos: [{ valor: 40, tipo: "de Daño" }, { valor: 6, tipo: "de Radio" }, { valor: 2, tipo: "de Lesión por Quemadura" }, { valor: 1, tipo: "de Sigilo" }],
});
const tiro = (naturaleza: string): TecnicaLanzada => ({ id: "X001R", nombre: "Bola", naturaleza, nivel: 1, efectos: [{ valor: 10, tipo: "de Daño" }, { valor: 40, tipo: "de Rango" }], proyectiles: 1 });

function campo(ren: [number, number] = [8, 0], mei: [number, number] = [0, 20]) {
  const c = empezarCombate({ nombre: "Kai", atributos, cuerpo }, [{ nombre: "Ren", atributos, cuerpo }, { nombre: "Mei", atributos, cuerpo }]);
  prepararEscenario(c, { posiciones: [{ nombre: "Kai", x: 0, y: 0 }, { nombre: "Ren", x: ren[0], y: ren[1] }, { nombre: "Mei", x: mei[0], y: mei[1] }] } as never);
  const [kai, r, m] = c.participantes as [Participante, Participante, Participante];
  for (const p of c.participantes) p.vida = p.vidaMax = 500;
  const lanza = (p: Participante, t: TecnicaLanzada, centro?: string) => {
    const notas = registrarTecnica(p, t, { combate: c });
    anotarDeclaracion(c, p);
    const f = centro ? fijarCentro(c, p, centro) : null;
    return { notas, f };
  };
  return { c, kai, r, m, lanza };
}

describe("ceniza de los Sarutobi", () => {
  it("al lanzarla: humo solo en su zona, delante de él, sin daño ni ataque pendiente", () => {
    const { c, kai, r, m, lanza } = campo();
    lanza(kai, ceniza());
    expect(c.pendientes ?? []).toEqual([]);
    expect(c.nubes).toMatchObject([{ centro: { x: 6.5, y: 0 }, radio: 6, turnos: 2 }]);
    expect([kai, r, m].map(reduccionVision)).toEqual([0, 10, 0]);
    expect(fijarCentro(c, kai, "0, 30")).toMatchObject({ resumen: expect.stringMatching(/\(0, 6.5\).*no llega más lejos.*dentro nadie/) });
    expect(reduccionVision(r)).toBe(0);
  });

  it("tapa a quien está dentro o detrás, salvo a quien ve a través del humo", () => {
    const { c, kai, r, m, lanza } = campo([20, 0]);
    lanza(kai, ceniza());
    expect(tapadoPorCeniza(c, r, kai)).toMatchObject({ sigilo: 1 });
    expect(tapadoPorCeniza(c, m, kai)).toBeNull();
    r.mantenidas.push({ id: "HYUG101B", nombre: "Byakugan", porTurno: 0 });
    expect(tapadoPorCeniza(c, r, kai)).toBeNull();
  });

  it("chasquido: pide Katon, gasta 1 acción y explota contra los de dentro con su Quemadura", () => {
    const { c, kai, r, lanza } = campo();
    lanza(kai, ceniza());
    expect(chasquido(c, kai)).toMatchObject({ motivo: expect.stringMatching(/no tiene el elemento Katon/) });
    kai.conKaton = true;
    expect(puedeChasquear(c, kai)).toBe(true);
    const antes = kai.acciones ?? 0;
    expect(chasquido(c, kai)).toMatchObject({ resumen: expect.stringMatching(/Pilla a Ren/) });
    expect([(kai.acciones ?? 0) - antes, c.nubes?.length, c.pendientes![0]!.alcanza]).toEqual([1, 0, ["Ren"]]);
    expect(resolverAtaque(c, "Kai", "Ren", "ninguna", { tecnica: "SARU002R" })).toMatchObject({ daño: 40 });
    expect(r.vida).toBe(460);
    expect(r.efectos.some((e) => e.nombre === "Lesión")).toBe(true);
    expect(chasquido(c, kai)).toHaveProperty("motivo");
  });

  it("la enciende un Katon de cualquiera que la cruce, no un Fuuton", () => {
    for (const [naturaleza, quedan] of [["Fuuton", 1], ["Katon", 0]] as const) {
      const { c, kai, r, lanza } = campo([20, 0]);
      lanza(kai, ceniza());
      lanza(r, tiro(naturaleza), "Kai");
      expect(resolverAtaque(c, "Ren", "Kai", "ninguna")).not.toHaveProperty("motivo");
      expect(c.nubes!.length, naturaleza).toBe(quedan);
    }
  });

  it("un Katon que no da a nadie la enciende al empezar el turno siguiente", () => {
    const { c, kai, r, m, lanza } = campo([8, 0], [6, 20]);
    lanza(kai, ceniza());
    lanza(m, tiro("Katon"), "4, -20");
    const { avisos } = cerrarTurno(c, "r1");
    expect(avisos.join(" ")).toMatch(/El fuego alcanza la ceniza de Kai.*Pilla a Ren/);
    expect(c.pendientes).toHaveLength(1);
    expect(resolverAtaque(c, "Kai", "Ren", "ninguna", { tecnica: "SARU002R" })).toMatchObject({ daño: 40 });
    expect(r.vida).toBe(460);
  });

  it("dura 2 turnos y se ve en el mapa", () => {
    const { c, kai, lanza } = campo();
    lanza(kai, ceniza());
    expect(panelCombate(c).mapa?.areas).toMatchObject([{ nombre: "Haisekishō", radio: 6 }]);
    cerrarTurno(c);
    expect(c.nubes).toHaveLength(1);
    cerrarTurno(c);
    expect(c.nubes).toHaveLength(0);
  });
});
