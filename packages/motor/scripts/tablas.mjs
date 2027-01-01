// Copia al motor las tablas de docs/revision/motor (las escribe el hilo de técnicas; aquí no se cambian).
// Uso: node packages/motor/scripts/tablas.mjs. `tablas.test.ts` avisa si se queda atrás.
import { readFileSync, writeFileSync } from "node:fs";

/** Las secciones que el motor ya lee. */
const SECCIONES = ["taijutsu", "bukijutsu", "objetos"];
for (const s of SECCIONES) {
  const datos = JSON.parse(readFileSync(new URL(`../../../docs/revision/motor/${s}.json`, import.meta.url), "utf8"));
  const texto = `// Generado con packages/motor/scripts/tablas.mjs desde docs/revision/motor/${s}.json: no editar a mano.\nimport type { SeccionTabla } from "./tipos.js";\n\nexport const ${s.toUpperCase()}: SeccionTabla[] = ${JSON.stringify(datos, null, 1)};\n`;
  writeFileSync(new URL(`../src/tablas/${s}.datos.ts`, import.meta.url), texto);
}
