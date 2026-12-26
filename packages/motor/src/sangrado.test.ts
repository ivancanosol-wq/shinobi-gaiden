import { describe, expect, it } from "vitest";
import { aplicarCuracion, aplicarSecuelas, buscarParticipante, empezarCombate, estaInconsciente, finDeTurno, secuelasDelCombate, type EfectoActivo } from "./combate.js";
import { aplicarEfecto } from "./combate/ataque.js";

/** Normas 14.1 (Ivan, 26-12-2026): «cada punto de sangrado hace que el siguiente quite uno más». */
const cuerpo = { velocidad: 10, sigilo: 10, salud: 10, tenketsu: 10 };
const campo = () => {
  const c = empezarCombate({ nombre: "Tak", atributos: { FUE: 14, DES: 14, CCK: 14, INT: 14 }, cuerpo }, [{ nombre: "Haruki", atributos: { FUE: 14, DES: 14, CCK: 14, INT: 14 }, cuerpo }]);
  return { c, p: buscarParticipante(c, "Tak")! };
};
const herida = (nivel: EfectoActivo["nivel"] = "básico"): EfectoActivo => ({ nombre: "Sangrado", valor: 5, nivel, turnos: null });

describe("Sangrado acumulado", () => {
  it("quita 1, 2, 3 y 4 de Salud: con 10, cae al cuarto", () => {
    const { p } = campo();
    const quedan = [9, 7, 4].map((salud) => {
      aplicarEfecto(p, herida());
      expect(p.cuerpoActual.salud).toBe(salud);
      return estaInconsciente(p);
    });
    expect(quedan).toEqual([false, false, false]);
    aplicarEfecto(p, herida());
    expect(p.cuerpoActual.salud).toBe(0);
    expect(estaInconsciente(p)).toBe(true);
  });
  it("un medio cuenta para el siguiente y sigue quitando 1 por turno", () => {
    const { c, p } = campo();
    aplicarEfecto(p, herida("medio"));
    aplicarEfecto(p, herida());
    expect(p.cuerpoActual.salud).toBe(7);
    finDeTurno(c);
    expect(p.cuerpoActual.salud).toBe(6);
  });
  it("curados, vuelve a empezar; sin curar, cuentan en el combate siguiente", () => {
    const { p } = campo();
    aplicarEfecto(p, herida());
    aplicarEfecto(p, herida());
    const otro = campo().p;
    aplicarSecuelas(otro, secuelasDelCombate(p));
    aplicarEfecto(otro, herida());
    expect(otro.cuerpoActual.salud).toBe(4);
    aplicarCuracion(p, [{ valor: 10, tipo: "de Curación" }]);
    expect(p.cuerpoActual.salud).toBe(10);
    aplicarEfecto(p, herida());
    expect(p.cuerpoActual.salud).toBe(9);
  });
  it("cada punto de Salud se lleva uno de Infección", () => {
    const { p } = campo();
    p.efectos.push({ nombre: "Infección", valor: 4, nivel: null, turnos: null });
    aplicarEfecto(p, herida());
    aplicarEfecto(p, herida());
    expect(p.efectos.find((e) => e.nombre === "Infección")!.valor).toBe(1);
  });
});
