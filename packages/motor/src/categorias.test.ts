import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CORTA_INTERRUMPIR, cumple, atributosDeObjeto, atributosDeTecnica, CON_EXCEPCION, ACCIONES_CLASIFICADAS, categoriasDeAccion, categoriasDeObjeto, categoriasDeTecnica, GRUPOS, OBJETOS_CLASIFICADOS, TECNICAS_CLASIFICADAS, CLANES, type Categoria, type Grupo } from "./categorias.js";
import { ESTADOS_BUENOS, ESTADOS_MALOS, NOMBRES_CON_ESTADO, type EstadoMalo, TERRENO_CON_ESTADO } from "./categorias-estados.js";
import { esDeOido, necesitaVoz } from "./combate/alterados.js";
import { TECNICAS_QUE_CORTAN } from "./cortes.js";
import { CON_SELLOS_SEGUN, llevaSellos } from "./combate/manos.js";
import { PREPARAN } from "./combate/interrumpir.js";
import { esGenjutsu } from "./combate/ilusiones.js";

const carpeta = new URL("../../../docs/", import.meta.url);
const leer = (f: string) => readFileSync(new URL(f, carpeta), "utf8");
/** El ID cierra el paréntesis de datos de cada técnica; alguna lleva una nota detrás («· Arrojadiza»). */
const ids = new Set(
  readdirSync(carpeta)
    .filter((f) => /^(clan|elemento|tecnicas)-.*\.md$/.test(f))
    .flatMap((f) => [...leer(f).matchAll(/^\s*- \*\*.+?\*\*\s*\(.+?·\s*([A-Z]{3,4}\d{3}[A-Z]|[A-Z]{6})\b/gm)].map((m) => m[1]!)),
);
const objetos = [...leer("objetos.md").matchAll(/^### (.+?)\s*$/gm)].map((m) => m[1]!);

const todas: [string, Categoria[]][] = [
  ...TECNICAS_CLASIFICADAS.map((id): [string, Categoria[]] => [id, categoriasDeTecnica(id)]),
  ...OBJETOS_CLASIFICADOS.map((n): [string, Categoria[]] => [n, categoriasDeObjeto(n)]),
  ...ACCIONES_CLASIFICADAS.map((n): [string, Categoria[]] => [n, categoriasDeAccion(n)]),
];
const del = (c: Categoria[], g: Grupo) => c.filter((x) => (GRUPOS[g] as readonly string[]).includes(x));
const fallan = (regla: (c: Categoria[], nombre: string) => boolean) => todas.filter(([n, c]) => !regla(c, n)).map(([n]) => n);
const tiene = (c: Categoria[], ...x: Categoria[]) => x.some((y) => c.includes(y));

describe("categorías", () => {
  it("están todas las técnicas y objetos de los documentos, y ninguno de más", () => {
    expect(ids.size).toBeGreaterThan(1000);
    expect([...ids].filter((id) => !TECNICAS_CLASIFICADAS.includes(id))).toEqual([]);
    expect(TECNICAS_CLASIFICADAS.filter((id) => !ids.has(id))).toEqual([]);
    expect([...OBJETOS_CLASIFICADOS].sort()).toEqual([...objetos].sort());
  });

  it("solo usan categorías de la lista, sin repetir", () => {
    const lista = [...Object.values(GRUPOS).flat(), ...Object.values(CLANES).map((x) => `Clan ${x}`), "Elemental", "Todo", "Daño por Turno", "Buff", "Estado"] as string[];
    expect(fallan((c) => c.every((x) => lista.includes(x)) && new Set(c).size === c.length)).toEqual([]);
  });

  it("todas dicen qué son, para qué sirven, cómo afectan, su tiempo y a quién", () => {
    for (const g of ["tipo", "papel", "afecta", "tiempo", "aQuien"] as const) expect(fallan((c) => del(c, g).length > 0), g).toEqual([]);
    expect(fallan((c) => !c.includes("Técnica") || del(c, "arte").length > 0)).toEqual([]);
  });

  it("Dōjutsu es Ojos + Clan + Técnica (Ivan, 31-12-2026)", () => {
    expect(fallan((c) => c.includes("Dōjutsu") === (c.includes("Técnica") && c.includes("Ojos") && c.some((x) => x.startsWith("Clan "))))).toEqual([]);
  });

  it("todo Senpō es Senjutsu (Ivan, 31-12-2026)", () => {
    expect(TECNICAS_CLASIFICADAS.filter((id) => categoriasDeTecnica(id).includes("Senpō")).length).toBe(48);
    expect(fallan((c) => !c.includes("Senpō") || c.includes("Senjutsu"))).toEqual([]);
  });

  it("Acción la llevan las acciones, y ninguna técnica ni objeto", () => {
    expect(ACCIONES_CLASIFICADAS.filter((n) => !categoriasDeAccion(n).includes("Acción") || categoriasDeAccion(n).includes("Técnica"))).toEqual([]);
    expect(fallan((c, n) => ACCIONES_CLASIFICADAS.includes(n) || !c.includes("Acción"))).toEqual([]);
  });

  it("no se contradicen", () => {
    // Un ataque o un control va contra alguien, y lo que va contra alguien tiene distancia y forma.
    expect(fallan((c) => !tiene(c, "Ataque", "Control", "Debilitar") || c.includes("Enemigos"))).toEqual([]);
    // Salvo Instinto De Supervivencia: va contra quien te retiene, esté donde esté (Ivan, 31-12-2026).
    expect(fallan((c, n) => n === "RESI101B" || !c.includes("Enemigos") || (del(c, "distancia").length > 0 && del(c, "forma").length > 0))).toEqual([]);
    expect(fallan((c) => !tiene(c, "Círculo", "Cono") || c.includes("Área"))).toEqual([]);
    expect(fallan((c) => !c.includes("Instantáneo") || !tiene(c, "Mantenido", "Canalizado"))).toEqual([]);
    // Pasiva con otro tiempo: la técnica tiene dos partes (Ivan, 30-12-2026).
    expect(fallan((c) => !c.includes("Genjutsu") || c.includes("Mental"))).toEqual([]);
  });

  it("la que hace Daño lleva Ataque (Ivan, 30-12-2026); el que suma a otras («+[X]») no cuenta", () => {
    const conDaño = readdirSync(carpeta).filter((f) => /^(clan|elemento|tecnicas)-.*\.md$/.test(f)).flatMap((f) =>
      leer(f).split(/\n(?=\s*- \*\*.+?\*\*\s*\()/).filter((x) => /\*\*Daño:\*\*[^\n+−]*\[/.test(x)).map((x) => x.match(/·\s*([A-Z]{3,4}\d{3}[A-Z]|[A-Z]{6})\b/)?.[1]).filter((id): id is string => !!id && ids.has(id)));
    expect(conDaño.length).toBeGreaterThan(10);
    expect(conDaño.filter((id) => !categoriasDeTecnica(id).includes("Ataque"))).toEqual([]);
    // Las que lo hacen en una de sus formas o niveles también.
    const EN_UNA_FORMA = ["SHOK301E", "KONDOT", "SUNTAI", "SUNSUI", "KIRSUI", "KIRDOT", "IWATAI", "KUMNIN", "OTEN301E", "EMAK101B", "TENR203E", "TENB303E", "SPTO302E", "NPCPSE", "NPCJUI"];
    expect(EN_UNA_FORMA.filter((id) => !categoriasDeTecnica(id).includes("Ataque"))).toEqual([]);
  });

  it("dicen lo mismo que ya hace el motor", () => {
    expect(TECNICAS_CLASIFICADAS.filter((id) => esGenjutsu({ id, naturaleza: "" }) && !categoriasDeTecnica(id).includes("Genjutsu"))).toEqual([]);
    expect(Object.keys(PREPARAN).filter((id) => !categoriasDeTecnica(id).includes("Concentración"))).toEqual([]);
    expect(["INUZ003R", "AKIM002R"].filter((id) => !categoriasDeTecnica(id).includes("Canalizado"))).toEqual([]);
  });

  it("Estado, Buff y Daño por Turno salen de lo que deja cada una (Ivan, 30-12-2026)", () => {
    expect(NOMBRES_CON_ESTADO.filter((n) => !todas.some(([x]) => x === n))).toEqual([]);
    const deja = (n: string, ...e: EstadoMalo[]) => e.some((x) => { const l: { tecnicas: string; otros?: readonly string[] } = ESTADOS_MALOS[x]; return l.tecnicas.split(" ").includes(n) || !!l.otros?.includes(n); });
    const malo = (n: string) => deja(n, ...(Object.keys(ESTADOS_MALOS) as EstadoMalo[]));
    const bueno = (n: string) => Object.values(ESTADOS_BUENOS).some((l: { tecnicas: string; otros?: readonly string[] }) => l.tecnicas.split(" ").includes(n) || !!l.otros?.includes(n));
    const terreno = (n: string) => Object.values(TERRENO_CON_ESTADO).some((l) => l.split(" ").includes(n));
    expect(fallan((c, n) => c.includes("Estado") === (malo(n) || bueno(n) || terreno(n)))).toEqual([]);
    // Los malos son de un enemigo; los buenos son siempre un Buff.
    expect(fallan((c, n) => !malo(n) || c.includes("Enemigos"))).toEqual([]);
    expect(fallan((c, n) => !bueno(n) || c.includes("Buff"))).toEqual([]);
    expect(fallan((c) => !c.includes("Buff") || (tiene(c, "Usuario", "Aliados") && tiene(c, "Apoyo", "Defensa", "Movimiento", "Sigilo", "Visión")))).toEqual([]);
    expect(fallan((c) => !c.includes("Daño por Turno") || c.includes("Ataque"))).toEqual([]);
    expect(fallan((c, n) => !deja(n, "Sangrando") || c.includes("Corte"))).toEqual([]);
    // Lo que pone sí o sí cada efecto (documento «Efectos y estados», sección 2; Ivan, 30-12-2026).
    const PIDEN: [EstadoMalo[], Categoria[]][] = [
      [["Quemado", "Envenenado", "Corroído", "Infectado", "Sangrando", "Lesionado", "Cargado", "Derribado", "Cayendo"], ["Ataque", "Físico"]],
      [["Desarmado", "Asfixiado"], ["Control", "Físico"]],
      [["Aceitado"], ["Debilitar", "Físico"]],
      [["Debilitado", "Ralentizado", "Vulnerable", "Brazo inútil", "Pierna inútil", "Tenketsu bloqueados", "Restringido", "Mareado", "Confundido", "Visión reducida", "Ciego", "Sordo", "Mudo"], ["Debilitar"]],
      [["Tenketsu bloqueados", "Restringido"], ["Chakra"]],
      [["Inmovilizado", "Paralizado", "Congelado", "Dormido", "Petrificado", "Aturdido", "Inconsciente", "Asfixiado", "Controlado", "En una ilusión", "En pánico"], ["Control"]],
      [["En una ilusión"], ["Genjutsu", "Mental"]],
      [["Rastreado"], ["Visión"]],
    ];
    for (const [estados, piden] of PIDEN) for (const x of piden) expect(fallan((c, n) => !deja(n, ...estados) || c.includes(x)), `${x}: ${estados[0]}…`).toEqual([]);
    // Lava, llamas, agua y hueco ponen Terreno, Estado y Físico (Ivan, 30-12-2026).
    for (const [de, ids] of Object.entries(TERRENO_CON_ESTADO))
      for (const id of ids.split(" ")) expect(categoriasDeTecnica(id), `${de}: ${id}`).toEqual(expect.arrayContaining(["Terreno", "Estado", "Físico"]));
    // Curación es también Apoyo.
    expect(fallan((c) => !c.includes("Curación") || (c.includes("Apoyo") && tiene(c, "Usuario", "Aliados")))).toEqual([]);
    expect(categoriasDeTecnica("PAKU001R")).toEqual(expect.arrayContaining(["Daño por Turno", "Estado"]));
    expect(categoriasDeTecnica("INAV003R")).toEqual(expect.arrayContaining(["Buff", "Estado"]));
  });

  it("Todo la llevan todas, y cada clan las suyas", () => {
    expect(fallan((c) => c.at(-1) === "Todo")).toEqual([]);
    const clanes = readdirSync(carpeta).filter((f) => /^clan-/.test(f));
    for (const f of clanes) {
      const suyas = [...leer(f).matchAll(/·\s*([A-Z]{4}\d{3}[A-Z])\b/g)].map((m) => categoriasDeTecnica(m[1]!).find((x) => x.startsWith("Clan ")));
      expect(new Set(suyas).size, f).toBe(1);
      expect(suyas[0], f).toBeTruthy();
    }
    for (const id of ["KATO001R", "TAIJ001R", "INGA001R", "SENJ101B", "KONNIN"]) expect(categoriasDeTecnica(id).some((x) => x.startsWith("Clan ")), id).toBe(false);
  });

  it("con qué se hace y por dónde entra, como lo que ya mira el motor", () => {
    const con = (x: Categoria) => TECNICAS_CLASIFICADAS.filter((id) => categoriasDeTecnica(id).includes(x));
    expect(con("Sellos").filter((id) => !llevaSellos({ id }) && !(id in CON_SELLOS_SEGUN))).toEqual([]);
    expect(TECNICAS_CLASIFICADAS.filter((id) => llevaSellos({ id }) && !con("Sellos").includes(id))).toEqual([]);
    expect(con("Voz")).toEqual(TECNICAS_CLASIFICADAS.filter(necesitaVoz));
    expect(TECNICAS_CLASIFICADAS.filter((id) => esDeOido(id) && !con("Oído").includes(id))).toEqual([]);
    expect(fallan((c) => !c.includes("Dōjutsu") || c.includes("Ojos"))).toEqual([]);
  });

  it("los ejemplos que vio Ivan", () => {
    expect(categoriasDeTecnica("INUZ003R")).toEqual(["Técnica", "Taijutsu", "Ataque", "Movimiento", "Físico", "Canalizado", "Mantenido", "Melee", "Línea", "Usuario", "Enemigos", "Corte", "Rama", "Buff", "Estado", "Clan Inuzuka", "Todo"]);
    expect(categoriasDeTecnica("TAIJ002R")).toEqual(["Técnica", "Taijutsu", "Ataque", "Apoyo", "Físico", "Instantáneo", "Melee", "Objetivo único", "Usuario", "Enemigos", "Rama", "Todo"]);
    expect(categoriasDeTecnica("NARA101B")).toEqual(["Técnica", "Ninjutsu", "Yin", "Control", "Físico", "Mantenido", "Rango", "Línea", "Enemigos", "Base", "Estado", "Clan Nara", "Todo"]);
    expect(categoriasDeTecnica("DOTO001R")).toEqual(["Técnica", "Ninjutsu", "Tierra", "Defensa", "Terreno", "Físico", "Instantáneo", "Melee", "Usuario", "Sellos", "Rama", "Elemental", "Todo"]);
    expect(categoriasDeTecnica("HYUG101B")).toEqual(["Técnica", "Dōjutsu", "Visión", "Chakra", "Mantenido", "Rango", "Usuario", "Ojos", "Base", "Buff", "Clan Hyūga", "Todo"]);
    expect(categoriasDeObjeto("Bomba de humo")).toEqual(["Objeto", "Herramienta", "Control", "Debilitar", "Terreno", "Sigilo", "Físico", "Instantáneo", "Rango", "Área", "Círculo", "Aliados", "Enemigos", "Buff", "Estado", "Todo"]);
  });

  it("los atributos salen de las categorías, con sus excepciones", () => {
    const v = (id: string, i = 0) => { const a = (atributosDeTecnica(id)[i] ?? atributosDeObjeto(id)[i])!.atributos; return [a.esquivable, a.bloqueable, a.chocable].map((x) => x?.valor ?? "—"); };
    expect(v("TAIJ002R")).toEqual(["Sí", "Sí", "—"]);
    expect(v("KATO001R")).toEqual(["Sí", "Sí", "Sí"]);
    expect(v("Kunai")).toEqual(["Sí", "Sí", "—"]);
    expect(v("INUZ003R")).toEqual(["Sí", "Sí", "Sin Choque"]);
    expect(v("NAGA302E")).toEqual(["Sí", "No", "No"]);
    // Jishin y Sabaku Taisō: la técnica entera, como todas; solo cambia el nivel 5 y la onda de choque.
    expect([v("KUMDOT"), v("KUMDOT", 1), atributosDeTecnica("KUMDOT")[1]!.desdeNivel]).toEqual([["Sí", "Sí", "Sí"], ["Sí", "No", "Sí"], 5]);
    expect([v("JIKI302E")[0], v("JIKI302E", 1)[0]]).toEqual(["Sí", "No"]);
    // Empujar es un ataque aunque no haga Daño (Ivan, 30-12-2026); drenar Chakra no, pero se esquiva igual.
    for (const [id, ataque] of [["TENR002R", true], ["HOSH003R", true], ["TENB003R", false]] as const) expect([categoriasDeTecnica(id).includes("Ataque"), ...v(id)]).toEqual([ataque, "Sí", "Sí", "Sí"]);
    // Una defensa, una pasiva o una mejora propia no los lleva; el golpe del Ichigekishin, sí.
    expect(atributosDeTecnica("DOTO001R")).toEqual([]);
    expect(atributosDeTecnica("HYUG301E").map((x) => x.parte)).toEqual(["el golpe al liberarse"]);
    for (const id of TECNICAS_CLASIFICADAS) {
      const c = categoriasDeTecnica(id);
      if (c.includes("Genjutsu")) expect(atributosDeTecnica(id), id).toEqual([]);
      if (atributosDeTecnica(id).some((a) => a.atributos.chocable?.valor === "Sí")) expect(c, id).toContain("Ninjutsu");
      if (c.includes("Ataque") && !c.includes("Genjutsu") && !c.includes("Pasiva") && !c.includes("Trampa")) expect(atributosDeTecnica(id).length, id).toBeGreaterThan(0);
    }
    expect(CON_EXCEPCION.filter((x) => !TECNICAS_CLASIFICADAS.includes(x) && !OBJETOS_CLASIFICADOS.includes(x))).toEqual([]);
  });

  it("un efecto llega a las categorías que nombra; con varias juntas, hacen falta todas", () => {
    const corta = (id: string) => cumple(categoriasDeTecnica(id), CORTA_INTERRUMPIR);
    expect([corta("INUZ003R"), corta("UCHI002R"), corta("JIKI302E")]).toEqual([true, true, true]); // canalizada, mantenida con concentración y solo concentración
    expect([corta("HYUG101B"), corta("NARA101B"), corta("TAIJ002R")]).toEqual([false, false, false]); // mantenidas sin concentración e instantánea
    const juntas = [["Canalizado"], ["Mantenido", "Concentración"]] as const;
    expect([cumple(categoriasDeTecnica("UCHI002R"), juntas), cumple(categoriasDeTecnica("JIKI302E"), juntas), cumple(categoriasDeTecnica("HYUG101B"), juntas)]).toEqual([true, false, false]);
  });

  it("Corte la llevan las que ya cortan en el motor, y no lo contundente", () => {
    expect([...TECNICAS_QUE_CORTAN].filter((id) => !categoriasDeTecnica(id).includes("Corte"))).toEqual([]);
    expect(["Katana", "Kunai", "Senbon", "Arco y Flechas"].every((n) => categoriasDeObjeto(n).includes("Corte"))).toBe(true);
    expect(["Bō", "Kanabō no Samehada", "Boomerang de Madera", "Sello explosivo"].some((n) => categoriasDeObjeto(n).includes("Corte"))).toBe(false);
    expect(fallan((c) => !c.includes("Corte") || !c.includes("Genjutsu"))).toEqual([]);
  });

  it("Elemental la lleva todo lo que tenga un elemento, también las mezclas", () => {
    expect(fallan((c) => c.includes("Elemental") === tiene(c, "Fuego", "Agua", "Tierra", "Rayo", "Viento"))).toEqual([]);
    expect(["KATO001R", "KAZA001R", "RYOT101B"].every((id) => categoriasDeTecnica(id).includes("Elemental"))).toBe(true);
    expect(["NARA101B", "YANG201E", "TAIJ002R"].some((id) => categoriasDeTecnica(id).includes("Elemental"))).toBe(false);
  });

  it("Amigable, solo lo que llega a una zona con enemigos", () => {
    expect(fallan((c) => !c.includes("Amigable") || (c.includes("Enemigos") && tiene(c, "Área", "Línea")))).toEqual([]);
    expect(categoriasDeTecnica("TATS102E")).toContain("Amigable"); // «para no afectar a aliados»
    expect(["CHIN203E", "FUUT303E", "HIGA302E"].some((id) => categoriasDeTecnica(id).includes("Amigable"))).toBe(false); // también a los aliados
  });

  it("cada técnica de un árbol lleva un puesto, y las de aldea y generales, ninguno (14.2)", () => {
    expect(del(categoriasDeTecnica("TAIJ101B"), "puesto")).toEqual(["Base"]);
    expect(del(categoriasDeTecnica("TAIJ001R"), "puesto")).toEqual(["Rama"]);
    expect(del(categoriasDeTecnica("TERU203E:2"), "puesto")).toEqual(["Especialidad"]);
    expect(TECNICAS_CLASIFICADAS.filter((id) => del(categoriasDeTecnica(id), "puesto").length !== (/\d/.test(id) ? 1 : 0))).toEqual([]);
  });

  it("Arma: objetos y técnicas que crean armas, que llevan también Creación; una Acción, no (Ivan, 31-12-2026)", () => {
    const crean = TECNICAS_CLASIFICADAS.filter((id) => categoriasDeTecnica(id).includes("Arma"));
    expect(crean).toHaveLength(21);
    expect(crean.filter((id) => !categoriasDeTecnica(id).includes("Creación"))).toEqual([]);
    expect(ACCIONES_CLASIFICADAS.filter((a) => categoriasDeAccion(a).includes("Arma"))).toEqual([]);
  });

  it("Objeto lo llevan los objetos, y ninguna técnica ni acción (Ivan, 1-1-2027)", () => {
    expect(fallan((c, n) => c.includes("Objeto") === OBJETOS_CLASIFICADOS.includes(n))).toEqual([]);
  });
});
