import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

// Vitest deja en `undefined` una constante que se usa antes de cargarse por un import circular; Node se para, y el servidor no arrancaría.
it("el motor se carga en Node sin constantes por inicializar", () => {
  const motor = new URL("./index.ts", import.meta.url).href;
  const sale = execFileSync(process.execPath, ["--import", "tsx", "-e", `import(${JSON.stringify(motor)}).then(() => console.log("ok"), (e) => console.log(e.message))`], { cwd: fileURLToPath(new URL("../../../apps/backend", import.meta.url)), encoding: "utf8" });
  expect(sale.trim()).toBe("ok");
}, 30_000);
