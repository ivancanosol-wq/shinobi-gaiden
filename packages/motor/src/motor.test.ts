import { describe, expect, it } from "vitest";
import {
  nombreConClan,
  aplicarCambioBingo,
  aplicarCambioVinculo,
  actualizarContador,
  ajustarBingo,
  bingoAlRenegar,
  bingoAlVolverDeRenegado,
  cabeEnInventario,
  calcularChakra,
  calcularVida,
  cumpleBingoParaExamen,
  especialidadesDesbloqueadas,
  especialidadesIniciales,
  etiquetaDeFama,
  expAcumuladaParaNivel,
  expParaSiguienteNivel,
  maestroDispuestoAEnsenar,
  maxEspecialidadesPorArbol,
  mejorasAcumuladas,
  modificador,
  nivelDeFama,
  nivelMaxRama,
  nivelMaxTecnica,
  nivelPorExp,
  precioFinalTienda,
  precioTienda,
  premioDeNivel,
  ATRIBUTO_BASE,
  puedeComprar,
  puedeHacerAprendizaje,
  rangoAprendizajeArbol,
  rangoAprendizajeTecnica,
  recompensaAcademia,
  recompensaAprendizaje,
  recompensaMision,
  resolverBusqueda,
  resolverSigilo,
  ryosIniciales,
  tiendaDisponible,
  tirarDado,
  tratoPorVinculo,
  validarSumaRasgos,
  vinculoInicial,
  type Atributos,
  type Cuerpo,
} from "./index.js";

// ---------------------------------------------------------------------------
// 7.1 Modificadores
// ---------------------------------------------------------------------------
describe("modificador (normas 6.1)", () => {
  it.each([
    [0, 1], [24, 1], [25, 2], [49, 2], [50, 3], [74, 3], [75, 4], [99, 4], [100, 5],
  ])("atributo %i → M%i", (valor, esperado) => {
    expect(modificador(valor)).toBe(esperado);
  });

  it("casos de personajes-del-mundo.md", () => {
    // Hokage: FUE 60 (M3) · DES 60 (M3) · CCK 100 (M5) · INT 80 (M4)
    expect([60, 60, 100, 80].map(modificador)).toEqual([3, 3, 5, 4]);
    // Kazekage: DES 75 (M4) · INT 70 (M3)
    expect(modificador(75)).toBe(4);
    expect(modificador(70)).toBe(3);
  });

  it("rechaza atributos negativos", () => {
    expect(() => modificador(-1)).toThrow();
  });
});

// ---------------------------------------------------------------------------
// 7.3 Vida y Chakra
// ---------------------------------------------------------------------------
interface Caso {
  nombre: string;
  cuerpo: Cuerpo;
  atr: Atributos;
  vida: number;
  chakra: number;
}

const FICHAS: Caso[] = [
  {
    nombre: "Ficha vacía (normas 5.3)",
    cuerpo: { salud: 9, velocidad: 9, tenketsu: 9, sigilo: 9 },
    atr: { FUE: 0, DES: 0, CCK: 0, INT: 0 },
    vida: 180,
    chakra: 180,
  },
  {
    nombre: "Rikuo Shirakawa, Hokage",
    cuerpo: { salud: 20, velocidad: 18, tenketsu: 20, sigilo: 17 },
    atr: { FUE: 60, DES: 60, CCK: 100, INT: 80 },
    vida: 815,
    chakra: 835,
  },
  {
    nombre: "Tsubasa Sabaku, Kazekage",
    cuerpo: { salud: 19, velocidad: 19, tenketsu: 19, sigilo: 17 },
    atr: { FUE: 40, DES: 75, CCK: 100, INT: 70 },
    vida: 765,
    chakra: 830,
  },
  {
    nombre: "Hibari Suzume (villana de tramo bajo)",
    cuerpo: { salud: 9, velocidad: 11, tenketsu: 11, sigilo: 10 },
    atr: { FUE: 5, DES: 20, CCK: 40, INT: 25 },
    vida: 315,
    chakra: 365,
  },
  {
    nombre: "Gōken Rakan (villano de tramo medio)",
    cuerpo: { salud: 14, velocidad: 12, tenketsu: 12, sigilo: 10 },
    atr: { FUE: 70, DES: 40, CCK: 45, INT: 10 },
    vida: 495,
    chakra: 480,
  },
];

describe("Vida y Chakra (normas 6.3)", () => {
  it.each(FICHAS)("$nombre", ({ cuerpo, atr, vida, chakra }) => {
    expect(calcularVida(cuerpo, atr)).toBe(vida);
    expect(calcularChakra(cuerpo, atr)).toBe(chakra);
  });
});

// ---------------------------------------------------------------------------
// 8.1 Niveles
// ---------------------------------------------------------------------------
describe("niveles y EXP (normas 8.1)", () => {
  it("EXP acumulada de la tabla", () => {
    expect(expAcumuladaParaNivel(1)).toBe(0);
    expect(expAcumuladaParaNivel(2)).toBe(50);
    expect(expAcumuladaParaNivel(10)).toBe(2250);
    expect(expAcumuladaParaNivel(17)).toBe(6800);
    expect(expAcumuladaParaNivel(20)).toBe(9800);
  });

  it("nivel por EXP", () => {
    expect(nivelPorExp(0)).toBe(1);
    expect(nivelPorExp(49)).toBe(1);
    expect(nivelPorExp(50)).toBe(2); // la misión de academia sube al nivel 2 (4.1)
    expect(nivelPorExp(2249)).toBe(9);
    expect(nivelPorExp(2250)).toBe(10);
    expect(nivelPorExp(999999)).toBe(20);
  });

  it("EXP para el siguiente nivel", () => {
    expect(expParaSiguienteNivel(0)).toBe(50);
    expect(expParaSiguienteNivel(60)).toBe(90);
    expect(expParaSiguienteNivel(9800)).toBeNull();
  });

  it("premio de nivel: 14 atributos en el 1, 15 después, 1 cuerpo y rama gratis desde el 2", () => {
    expect(premioDeNivel(1)).toEqual({ puntosAtributo: 14, puntosCuerpo: 1, nivelRamaGratis: 0, mejoraSuelta: 0 });
    expect(premioDeNivel(2)).toEqual({ puntosAtributo: 15, puntosCuerpo: 1, nivelRamaGratis: 1, mejoraSuelta: 1 });
  });

  it("303 de atributos al nivel 20: 4 de base (1 cada uno) y 299 repartidos", () => {
    let total = 4 * ATRIBUTO_BASE;
    for (let n = 1; n <= 20; n++) total += premioDeNivel(n).puntosAtributo;
    expect(total).toBe(303);
  });
});

// ---------------------------------------------------------------------------
// 4.1, 4.2 Recompensas
// ---------------------------------------------------------------------------
describe("recompensas de misión (normas 4.1 y 4.2)", () => {
  it("éxito: la tabla completa", () => {
    expect(recompensaMision("E", "exito")).toEqual({ ryos: 450, exp: 50 });
    expect(recompensaMision("A+", "exito")).toEqual({ ryos: 8500, exp: 150 });
    expect(recompensaMision("S", "exito")).toEqual({ ryos: 11000, exp: 200 });
  });

  it("fracaso: 50% redondeando hacia abajo", () => {
    expect(recompensaMision("E", "fracaso")).toEqual({ ryos: 225, exp: 25 });
    expect(recompensaMision("D", "fracaso")).toEqual({ ryos: 500, exp: 35 });
    expect(recompensaMision("A+", "fracaso")).toEqual({ ryos: 4250, exp: 75 });
  });

  it("abandono: nada", () => {
    expect(recompensaMision("S", "abandono")).toEqual({ ryos: 0, exp: 0 });
  });

  it("academia: 450 Ryos y 50 EXP", () => {
    expect(recompensaAcademia()).toEqual({ ryos: 450, exp: 50 });
  });
});

// ---------------------------------------------------------------------------
// 11 Misiones de aprendizaje
// ---------------------------------------------------------------------------
describe("misiones de aprendizaje (normas 11)", () => {
  it.each([
    [0, "E"], [1, "D"], [3, "D"], [4, "C"], [6, "C"], [7, "B"], [9, "B"], [10, "A"], [15, "A"],
  ] as const)("árbol con %i compras → rango %s", (compras, rango) => {
    expect(rangoAprendizajeArbol(compras)).toBe(rango);
  });

  it.each([[1, "E"], [2, "D"], [3, "D"], [4, "C"], [5, "B"]] as const)(
    "técnica de aldea o general de nivel %i → rango %s",
    (nivel, rango) => {
      expect(rangoAprendizajeTecnica(nivel)).toBe(rango);
    },
  );

  it("recompensa: mitad de EXP hacia abajo y sin Ryos", () => {
    expect(recompensaAprendizaje("E")).toEqual({ ryos: 0, exp: 25 });
    expect(recompensaAprendizaje("D")).toEqual({ ryos: 0, exp: 35 });
    expect(recompensaAprendizaje("C")).toEqual({ ryos: 0, exp: 45 });
    expect(recompensaAprendizaje("A")).toEqual({ ryos: 0, exp: 65 });
  });

  it("fracaso en aprendizaje: nada, vuelve a empezar", () => {
    expect(recompensaAprendizaje("C", "fracaso")).toEqual({ ryos: 0, exp: 0 });
    expect(recompensaAprendizaje("C", "abandono")).toEqual({ ryos: 0, exp: 0 });
  });

  it("contador: cuentan normales y exámenes, con éxito o fracaso", () => {
    let c = 0;
    c = actualizarContador(c, { tipo: "academia", resultado: "exito" });
    expect(c).toBe(0);
    c = actualizarContador(c, { tipo: "normal", resultado: "exito" });
    c = actualizarContador(c, { tipo: "normal", resultado: "fracaso" });
    c = actualizarContador(c, { tipo: "normal", resultado: "abandono" });
    expect(c).toBe(2);
    expect(puedeHacerAprendizaje(c)).toBe(false);
    c = actualizarContador(c, { tipo: "examen", resultado: "fracaso" });
    expect(c).toBe(3);
    expect(puedeHacerAprendizaje(c)).toBe(true);
  });

  it("las misiones de aprendizaje no suman al contador", () => {
    expect(actualizarContador(1, { tipo: "aprendizaje", resultado: "exito" })).toBe(1);
  });
});

describe("tienda (normas 15.6 y 8.4)", () => {
  it("bloqueada con misión a medias salvo en los 30 días de examen", () => {
    expect(tiendaDisponible({ misionActiva: false, enPausaDe30DiasDeExamen: false })).toBe(true);
    expect(tiendaDisponible({ misionActiva: true, enPausaDe30DiasDeExamen: false })).toBe(false);
    expect(tiendaDisponible({ misionActiva: true, enPausaDe30DiasDeExamen: true })).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// 10 Árboles
// ---------------------------------------------------------------------------
describe("topes de árboles y técnicas (normas 10)", () => {
  it.each([[1, 1], [4, 1], [5, 2], [9, 2], [10, 3], [20, 3]])(
    "nivel %i → rama máx. %i",
    (nivel, max) => {
      expect(nivelMaxRama(nivel)).toBe(max);
      expect(maxEspecialidadesPorArbol(nivel)).toBe(max);
    },
  );

  it.each([[1, 2], [4, 2], [5, 3], [9, 3], [10, 4], [14, 4], [15, 5], [20, 5]])(
    "nivel %i → técnica máx. %i",
    (nivel, max) => {
      expect(nivelMaxTecnica(nivel)).toBe(max);
    },
  );

  it("una especialidad cada 3 niveles acumulados, máximo 3", () => {
    expect(especialidadesDesbloqueadas(2)).toBe(0);
    expect(especialidadesDesbloqueadas(3)).toBe(1);
    // Ivan, 8-12-2026: al crear, 1 especialidad de academia gratis; 2 con Ninja Prodigio.
    expect(especialidadesIniciales(false)).toBe(1);
    expect(especialidadesIniciales(true)).toBe(2);
    expect(especialidadesDesbloqueadas(6)).toBe(2);
    expect(especialidadesDesbloqueadas(9)).toBe(3);
    expect(especialidadesDesbloqueadas(12)).toBe(3);
  });
});

// ---------------------------------------------------------------------------
// 9 Bingo
// ---------------------------------------------------------------------------
describe("Bingo (normas 9)", () => {
  it("topes por rango", () => {
    expect(ajustarBingo(50, "Genin")).toBe(10);
    expect(ajustarBingo(-50, "Genin")).toBe(-10);
    expect(ajustarBingo(50, "Chunin")).toBe(30);
    expect(ajustarBingo(-50, "Chunin")).toBe(-50);
    expect(ajustarBingo(80, "Jonin")).toBe(60);
    expect(ajustarBingo(150, "Kage")).toBe(100);
    expect(ajustarBingo(-150, "Kage")).toBe(-100);
  });

  it("los puntos por encima del tope no se acumulan", () => {
    let e = { valor: 8, marca: 0 };
    e = aplicarCambioBingo(e, 5, "Genin");
    expect(e.valor).toBe(10);
    e = aplicarCambioBingo(e, -3, "Genin");
    expect(e.valor).toBe(7);
  });

  it("actos muy graves: solo restan y forman la marca", () => {
    let e = { valor: 20, marca: 0 };
    e = aplicarCambioBingo(e, -10, "Chunin", { muyGrave: true });
    expect(e).toEqual({ valor: 10, marca: 10 });
    // Tope efectivo 30 − 10 = 20
    e = aplicarCambioBingo(e, 25, "Chunin");
    expect(e.valor).toBe(20);
    expect(() => aplicarCambioBingo(e, 5, "Chunin", { muyGrave: true })).toThrow();
  });

  it("niveles y etiquetas de fama (9.2)", () => {
    expect(nivelDeFama(0)).toBe(0);
    expect(etiquetaDeFama(0)).toBe("Desconocido");
    expect(etiquetaDeFama(10)).toBe("Conocido");
    expect(etiquetaDeFama(-10)).toBe("Sospechoso");
    expect(etiquetaDeFama(30)).toBe("Reconocido");
    expect(etiquetaDeFama(-58)).toBe("Peligroso"); // Jinpachi Kuzuhara
    expect(etiquetaDeFama(-80)).toBe("Amenaza mundial"); // Sōma Kaguya
    expect(etiquetaDeFama(60)).toBe("Famoso"); // Nao Miroku: nivel 3
    expect(etiquetaDeFama(100)).toBe("Leyenda");
  });

  it("renegados (9.3)", () => {
    expect(bingoAlRenegar(30, "Chunin")).toBe(-30);
    expect(bingoAlRenegar(-20, "Chunin")).toBe(-20);
    expect(bingoAlRenegar(10, "Genin")).toBe(-10);
    expect(bingoAlVolverDeRenegado(-45, "Chunin")).toBe(30);
    expect(bingoAlVolverDeRenegado(-20, "Jonin")).toBe(20);
  });

  it("Bingo para presentarse a examen (8.4)", () => {
    expect(cumpleBingoParaExamen(10, "Genin")).toBe(true);
    expect(cumpleBingoParaExamen(-10, "Genin")).toBe(true);
    expect(cumpleBingoParaExamen(9, "Genin")).toBe(false);
    expect(cumpleBingoParaExamen(-30, "Chunin")).toBe(false);
    expect(cumpleBingoParaExamen(30, "Chunin")).toBe(true);
    expect(cumpleBingoParaExamen(60, "Jonin")).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// 8.3 Mejoras de rango
// ---------------------------------------------------------------------------
describe("mejoras de cuerpo por rango (normas 8.3)", () => {
  it("Kage que fue Chūnin, Jōnin y ANBU (+5 a cada una salvo lo de Chūnin)", () => {
    const m = mejorasAcumuladas(["Academia", "Genin", "Chunin", "Jonin", "ANBU", "Kage"]);
    // Chūnin: +1 Sal, +1 Ten · Jōnin: +1 Vel, +1 Sig · ANBU: +1 · Kage: +3
    expect(m).toEqual({ salud: 5, velocidad: 5, tenketsu: 5, sigilo: 5 });
  });

  it("Sannin que fue ANBU (+4 en total por ANBU y Sannin)", () => {
    const m = mejorasAcumuladas(["Chunin", "Jonin", "ANBU", "Sannin"]);
    expect(m).toEqual({ salud: 4, velocidad: 4, tenketsu: 4, sigilo: 4 });
  });

  it("Tokubetsu Jōnin necesita elegir dos estadísticas distintas", () => {
    expect(() => mejorasAcumuladas(["Chunin", "Tokubetsu Jonin"])).toThrow();
    expect(() =>
      mejorasAcumuladas(["Chunin", "Tokubetsu Jonin"], ["sigilo", "sigilo"]),
    ).toThrow();
    expect(mejorasAcumuladas(["Chunin", "Tokubetsu Jonin"], ["sigilo", "velocidad"])).toEqual({
      salud: 1, velocidad: 1, tenketsu: 1, sigilo: 1,
    });
  });
});

// ---------------------------------------------------------------------------
// 1 y 13.6 Dados y sigilo
// ---------------------------------------------------------------------------
describe("dados y sigilo (normas 1 y 13.6)", () => {
  it("1d20 entre 1 y 20", () => {
    expect(tirarDado(20, () => 0)).toBe(1);
    expect(tirarDado(20, () => 0.9999)).toBe(20);
    for (let i = 0; i < 500; i++) {
      const t = tirarDado(20);
      expect(t).toBeGreaterThanOrEqual(1);
      expect(t).toBeLessThanOrEqual(20);
    }
  });

  it("acción sigilosa: menor que Sigilo es indetectable", () => {
    expect(resolverSigilo(12, 11)).toBe("indetectable");
    expect(resolverSigilo(12, 12)).toBe("detectada");
    expect(resolverSigilo(25, 20)).toBe("detectada"); // 20 natural
    expect(resolverSigilo(12, 9, 3)).toBe("detectada"); // reducción del rival
  });

  it("búsqueda: igual o mayor detecta", () => {
    expect(resolverBusqueda(12, 12)).toBe(true);
    expect(resolverBusqueda(12, 11)).toBe(false);
    expect(resolverBusqueda(30, 20)).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// 16.1 Vínculo
// ---------------------------------------------------------------------------
describe("Vínculo (normas 16.1)", () => {
  it("valores iniciales", () => {
    expect(vinculoInicial("maestro_clan")).toBe(10);
    expect(vinculoInicial("companero_equipo")).toBe(5);
    expect(vinculoInicial("maestro_equipo")).toBe(5);
    expect(vinculoInicial("villano")).toBe(-10);
    expect(vinculoInicial("titular_pacto")).toBe(0);
  });

  it("máximo 10 puntos por misión", () => {
    let r = aplicarCambioVinculo(5, 5);
    expect(r.nuevo).toBe(10);
    r = aplicarCambioVinculo(r.nuevo, 10, r.acumuladoMision);
    expect(r.nuevo).toBe(15);
    expect(r.aplicado).toBe(5);
    expect(r.recorte).toBeDefined();
  });

  it("no sale de −50..+50", () => {
    expect(aplicarCambioVinculo(48, 5).nuevo).toBe(50);
    expect(aplicarCambioVinculo(-48, -5).nuevo).toBe(-50);
  });

  it("tramos de trato y maestro dispuesto", () => {
    expect(tratoPorVinculo(0)).toBe("Neutral");
    expect(tratoPorVinculo(10)).toBe("Aprecio");
    expect(tratoPorVinculo(-30)).toBe("Hostil");
    expect(tratoPorVinculo(50)).toBe("Mejor amigo o pareja");
    expect(maestroDispuestoAEnsenar(9)).toBe(false);
    expect(maestroDispuestoAEnsenar(10)).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// 8.2, 15 Ryos e inventario
// ---------------------------------------------------------------------------
describe("Ryos e inventario (normas 8.2, 15.1 y 15.5)", () => {
  it("Ryos iniciales", () => {
    expect(ryosIniciales()).toBe(1500);
    expect(ryosIniciales({ adinerado: true })).toBe(3500);
    expect(ryosIniciales({ compradorImpulsivo: true })).toBe(-500);
    expect(ryosIniciales({ adinerado: false, compradorImpulsivo: false })).toBe(1500);
    expect(() => ryosIniciales({ adinerado: true, compradorImpulsivo: true })).toThrow();
  });

  it("precio de tienda: catálogo / 4 hacia abajo", () => {
    expect(precioTienda(1000)).toBe(250);
    expect(precioTienda(1001)).toBe(250);
    expect(precioTienda(3)).toBe(0);
  });

  it("Adinerado y Comprador Impulsivo sobre el precio /4, redondeo hacia arriba", () => {
    // catálogo 1000 → 250
    expect(precioFinalTienda(1000)).toBe(250);
    expect(precioFinalTienda(1000, { adinerado: true })).toBe(225); // −10 %
    expect(precioFinalTienda(1004, { adinerado: true })).toBe(226); // 225,9 → 226
    expect(precioFinalTienda(1000, { compradorImpulsivo: true })).toBe(300); // +20 %
    expect(precioFinalTienda(1004, { compradorImpulsivo: true })).toBe(302); // 301,2 → 302
    expect(precioFinalTienda(4, { compradorImpulsivo: true })).toBe(2); // 1,2 → 2
    expect(() => precioFinalTienda(100, { adinerado: true, compradorImpulsivo: true })).toThrow();
  });

  it("con deuda no se compra", () => {
    expect(puedeComprar(-1, 0)).toBe(false);
    expect(puedeComprar(100, 100)).toBe(true);
    expect(puedeComprar(99, 100)).toBe(false);
  });

  it("capacidad de 5 puntos por categoría", () => {
    expect(cabeEnInventario([{ tamano: "grande" }], { tamano: "mediano" })).toBe(true);
    expect(cabeEnInventario([{ tamano: "grande" }, { tamano: "pequeno" }], { tamano: "mediano" })).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// 6 Virtudes y defectos
// ---------------------------------------------------------------------------
describe("virtudes y defectos (normas 7)", () => {
  it("la ficha del Hokage suma 0", () => {
    const r = validarSumaRasgos([
      { nombre: "Contactos II", valor: 4 },
      { nombre: "Pasado Influyente II", valor: 3 },
      { nombre: "Disciplina Ascética", valor: 2 },
      { nombre: "Líder Nato", valor: 1 },
      { nombre: "Voluntad Férrea", valor: 1 },
      { nombre: "Traicionable", valor: -3 },
      { nombre: "Alergia II", valor: -3 },
      { nombre: "Lealtad", valor: -2 },
      { nombre: "Irritante", valor: -2 },
      { nombre: "Vicio", valor: -1 },
    ]);
    expect(r).toEqual({ ok: true });
  });

  it("rechaza si no suma 0 y explica el motivo", () => {
    const r = validarSumaRasgos([{ nombre: "Atractivo", valor: 1 }]);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.motivo).toContain("+1");
  });

  it("una ficha sin rasgos es válida", () => {
    expect(validarSumaRasgos([])).toEqual({ ok: true });
  });
});

describe('nombreConClan (normas 5.1)', () => {
  it('pone el apellido del clan detrás del nombre', () => {
    expect(nombreConClan('Ren', 'Uchiha')).toBe('Ren Uchiha');
    expect(nombreConClan('  Akane  ', 'Hōzuki')).toBe('Akane Hōzuki');
  });
  it('no lo repite si ya lo trae', () => {
    expect(nombreConClan('Ren Uchiha', 'Uchiha')).toBe('Ren Uchiha');
    expect(nombreConClan('Akane Hozuki', 'Hōzuki')).toBe('Akane Hozuki');
  });
  it('sin clan deja el nombre tal cual', () => {
    expect(nombreConClan('Ren', '')).toBe('Ren');
  });
});

describe('Resumen de pasivas para la Ficha', () => {
  it('cada jutsu base «Pasiva» de los docs tiene su resumen (por ID y por nombre)', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const { fileURLToPath } = await import('node:url');
    const { resumenPasiva } = await import('./resumen-pasivas.js');
    const docs = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'docs');
    let n = 0;
    for (const f of fs.readdirSync(docs).filter((x) => /^(clan-|elemento-|tecnicas-(academia|invocaciones))/.test(x))) {
      for (const m of fs.readFileSync(path.join(docs, f), 'utf8').matchAll(/^- \*\*(.+?)\*\* \(Pasiva · Nivel cero · .*?([A-Z]{3,}101B)\)/gm)) {
        n++;
        expect(resumenPasiva(m[2]!), `${f}: ${m[1]}`).not.toBe('');
        if (!m[2]!.startsWith('IN')) expect(resumenPasiva(m[1]!), `${f}: ${m[1]}`).toBe(resumenPasiva(m[2]!));
      }
    }
    expect(n).toBeGreaterThan(40);
  });
});

describe("pruebas fuera de combate (decisión de Ivan, 13-12-2026)", () => {
  it("1d20 + modificador contra la dificultad; igualar basta", async () => {
    const { pruebaAtributo } = await import("./dados.js");
    expect(pruebaAtributo(3, 15, () => 0.6)).toEqual({ tirada: 13, modificador: 3, total: 16, dificultad: 15, exito: true, critico: false });
    // Crítico (Ivan, 22-12-2026): con un 20 lo logra siempre.
    expect(pruebaAtributo(1, 25, () => 0.99)).toMatchObject({ tirada: 20, total: 21, exito: true, critico: true });
    expect(pruebaAtributo(2, 15, () => 0.6)).toMatchObject({ total: 15, exito: true });
    expect(pruebaAtributo(1, 20, () => 0)).toMatchObject({ tirada: 1, total: 2, exito: false });
    expect(() => pruebaAtributo(1, 0)).toThrow();
  });
});

describe("tablas de Bingo y Vínculo (decisión de Ivan, 13-12-2026)", () => {
  it("Bingo por alcance y gravedad; Vínculo por tipo de acto, marca una vez", async () => {
    const { puntosBingo } = await import("./bingo.js");
    const { puntosVinculo } = await import("./vinculo.js");
    expect(puntosBingo("aldea", "grave", true)).toBe(10);
    expect(puntosBingo("pais", "leve", false)).toBe(-11);
    expect(puntosBingo("mundo", "media", true)).toBe(35);
    expect(puntosBingo("irrelevante", "grave", false)).toBe(-0);
    // Normas 7: Fama e Impopularidad doblan los de su aldea.
    expect(puntosBingo("aldea", "media", true, ["Fama"])).toBe(10);
    expect(puntosBingo("aldea", "media", false, ["Fama"])).toBe(-5);
    expect(puntosBingo("aldea", "leve", false, ["Impopularidad"])).toBe(-4);
    expect(puntosBingo("pais", "leve", false, ["Impopularidad"])).toBe(-11);
    expect(puntosVinculo("trato", false)).toBe(-2);
    expect(puntosVinculo("marca", true)).toBe(10);
    expect(puntosVinculo("marca", true, true)).toHaveProperty("motivo");
  });
});
