// Next exige que la directiva "use client" sea la primera sentencia del archivo. Si se antepone
// un import, Prettier la reescribe como ("use client"); y el build falla en el navegador, pero no
// en las pruebas e2e (que empaquetan con otra herramienta). Esta comprobación lo detecta antes.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const roots = ["app", "components", "lib"];
const bad = [];
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (/\.(ts|tsx)$/.test(name)) {
      const text = readFileSync(path, "utf8");
      if (/^\s*\(\s*["']use client["']\s*\)\s*;?/m.test(text))
        bad.push(`${path}: "use client" convertida en expresión`);
      const lines = text.split("\n");
      const index = lines.findIndex((l) => /^["']use client["'];?\s*$/.test(l.trim()));
      if (
        index > 0 &&
        lines.slice(0, index).some((l) => l.trim() && !/^(\/\/|\/\*|\*)/.test(l.trim()))
      ) {
        bad.push(`${path}: "use client" no es la primera sentencia (línea ${index + 1})`);
      }
    }
  }
}
for (const root of roots) walk(root);
if (bad.length) {
  console.error(bad.join("\n"));
  process.exit(1);
}
