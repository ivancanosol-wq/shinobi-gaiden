import { afterEach, describe, expect, it, vi } from "vitest";
import { buscarParticipante, empezarCombate, entablarTaijutsu, registrarTecnica, resolverAtaque, type TecnicaLanzada } from "./combate.js";

const atributos = { FUE: 20, DES: 20, CCK: 20, INT: 20 };
const cuerpo = { salud: 10, velocidad: 10, tenketsu: 10, sigilo: 10 };
const golpe = (daño: number, extra: Partial<TecnicaLanzada> = {}): TecnicaLanzada => ({
  id: "KATO001R",
  nombre: "Hōenka",
  nivel: 1,
  naturaleza: "Ninjutsu",
  elemento: "Katon",
  efectos: [{ valor: daño, tipo: "de Daño" }],
  ...extra,
});
function preparar() {
  const c = empezarCombate({ nombre: "Takeo", atributos, cuerpo, vida: 200, chakra: 200 }, [{ nombre: "Ren", atributos, cuerpo }]);
  return { c, pj: buscarParticipante(c, "Takeo")!, ren: buscarParticipante(c, "Ren")! };
}
const dado = (cara: number) => vi.spyOn(Math, "random").mockReturnValue((cara - 1) / 20);
afterEach(() => vi.restoreAllMocks());

describe("crítico en los ataques (Ivan, 22-12-2026)", () => {
  it("con un 20, +50 % del daño que entra; con otro número, el de siempre", () => {
    const { c, pj, ren } = preparar();
    const vida = ren.vida;
    registrarTecnica(pj, golpe(40));
    dado(20);
    expect(resolverAtaque(c, "Takeo", "Ren", "ninguna")).toMatchObject({ daño: 60, dado: 20, critico: 20, resumen: expect.stringContaining("¡Crítico!") });
    expect(ren.vida).toBe(vida - 60);
    registrarTecnica(pj, golpe(41));
    dado(19);
    const r = resolverAtaque(c, "Takeo", "Ren", "ninguna");
    expect(r).toMatchObject({ daño: 41, dado: 19 });
    expect(r).not.toHaveProperty("critico");
  });
  it("también los NPC contra el PJ", () => {
    const { c, pj, ren } = preparar();
    const vida = pj.vida;
    registrarTecnica(ren, golpe(41));
    dado(20);
    resolverAtaque(c, "Ren", "Takeo", "ninguna");
    expect(pj.vida).toBe(vida - 61); // 41 + 20, hacia abajo
  });
  it("Bloqueo: entero, sin dado; si se rompe, el crítico solo cuenta para lo que pasa", () => {
    const { c, pj, ren } = preparar();
    dado(20);
    ren.bloqueo = { resistencia: 50 };
    registrarTecnica(pj, golpe(40));
    expect(resolverAtaque(c, "Takeo", "Ren", "bloqueo")).not.toHaveProperty("dado");
    registrarTecnica(pj, golpe(40));
    expect(resolverAtaque(c, "Takeo", "Ren", "bloqueo")).toMatchObject({ daño: 45, critico: 15 });
  });
  it("Esquiva: sin dado", () => {
    const { c, pj, ren } = preparar();
    dado(20);
    ren.esquiva = { nivel: 1, potencial: 5 };
    registrarTecnica(pj, golpe(40));
    const r = resolverAtaque(c, "Takeo", "Ren", "esquiva");
    expect(r).toMatchObject({ daño: 0 });
    expect(r).not.toHaveProperty("dado");
  });
  it("choque: el que gana, por lo que le sobra", () => {
    const { c, pj, ren } = preparar();
    dado(20);
    registrarTecnica(pj, golpe(60, { naturaleza: "Ninjutsu" }));
    registrarTecnica(ren, golpe(20, { naturaleza: "Ninjutsu", choque: { daño: 0 } }));
    expect(resolverAtaque(c, "Takeo", "Ren", "choque")).toMatchObject({ receptor: "Ren", daño: 60, critico: 20 });
  });
  it("un efecto sin daño no tira dado", () => {
    const { c, pj } = preparar();
    dado(20);
    registrarTecnica(pj, golpe(0, { efectos: [{ valor: 10, tipo: "de Sangrado" }] }));
    expect(resolverAtaque(c, "Takeo", "Ren", "ninguna")).not.toHaveProperty("dado");
  });
  it("Entablar Taijutsu: el golpe que gana también puede ser crítico", () => {
    const { c, pj, ren } = preparar();
    const base = { nivel: 0, naturaleza: "Taijutsu" };
    registrarTecnica(pj, golpe(20, { ...base, id: "TAIJ002R", nombre: "Golpe Fuerte", efectos: [{ valor: 20, tipo: "de Daño" }, { valor: 9, tipo: "de Comparativa en Entablar Taijutsu" }] }));
    registrarTecnica(ren, golpe(10, { ...base, id: "TAIJ001R", nombre: "Golpe Rápido", efectos: [{ valor: 10, tipo: "de Daño" }, { valor: 2, tipo: "de Comparativa en Entablar Taijutsu" }] }));
    dado(20);
    expect(entablarTaijutsu(c, "Takeo", "Ren")).toMatchObject({ receptor: "Ren", daño: 30, critico: 10 });
  });
});
