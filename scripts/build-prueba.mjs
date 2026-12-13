// Build para las pruebas E2E de los sitios de noche (spec 028c): `.next-prueba`, con RASANTE_PRUEBA_NOCHE=1 (sitios de
// noche de prueba añadidos a los datos) y RASANTE_PRUEBA_PREVISION_VIEJA=1 (la previsión parece de hace 20 h, spec 032a). Next reescribe tsconfig.json y next-env.d.ts según la carpeta de la build:
// se restauran al acabar para no ensuciar el árbol.
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const ficheros = ["tsconfig.json", "next-env.d.ts"];
const copia = ficheros.map((f) => [f, readFileSync(f)]);
const r = spawnSync("npx", ["next", "build"], {
  stdio: "inherit",
  env: {
    ...process.env,
    NEXT_DIST_DIR: ".next-prueba",
    RASANTE_PRUEBA_NOCHE: "1",
    RASANTE_PRUEBA_PREVISION_VIEJA: "1",
  },
});
for (const [f, c] of copia) writeFileSync(f, c);
process.exit(r.status ?? 1);
