// Copies what text recognition needs into public/ocr/, so that no visitor has to load it from a
// third party. The folder is ignored by git and made again before every build.
import { cpSync, mkdirSync, realpathSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const OUT = "public/ocr";
const library = dirname(realpathSync("node_modules/tesseract.js/package.json"));
const core = dirname(createRequire(join(library, "package.json")).resolve("tesseract.js-core/package.json"));

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
cpSync(join(library, "dist/worker.min.js"), join(OUT, "worker.min.js"));
// One for each level of vector instructions. The library picks the one that the device can run.
for (const build of ["lstm", "simd-lstm", "relaxedsimd-lstm"]) cpSync(join(core, `tesseract-core-${build}.wasm.js`), join(OUT, `tesseract-core-${build}.wasm.js`));
for (const language of ["eng", "ind"]) cpSync(`node_modules/@tesseract.js-data/${language}/4.0.0_best_int/${language}.traineddata.gz`, join(OUT, `${language}.traineddata.gz`));
