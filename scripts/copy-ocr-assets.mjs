// Legt OCR-Worker, -Kern und deutsche Sprachdaten in public/ ab, damit OCR offline läuft.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const out = 'public/tesseract';
mkdirSync(out, { recursive: true });
copyFileSync('node_modules/tesseract.js/dist/worker.min.js', `${out}/worker.min.js`);
for (const variant of ['', '-simd', '-relaxedsimd']) {
  const file = `tesseract-core${variant}-lstm.wasm.js`;
  copyFileSync(`node_modules/tesseract.js-core/${file}`, `${out}/${file}`);
}
// Entpackt ablegen: der Android-Build behandelt .gz-Assets sonst eigenmächtig
writeFileSync(`${out}/deu.traineddata`, gunzipSync(readFileSync('node_modules/@tesseract.js-data/deu/4.0.0_best_int/deu.traineddata.gz')));
