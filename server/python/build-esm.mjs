// Only run at build time, after node build-python.mjs.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';

const root = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const tool = join(dirname(require.resolve('binaryen')),'bin','wasm2js');
const compiled = execFileSync(process.execPath, [
  tool,join(root,'exam-python.wasm'),'-O2','--pedantic','--emscripten',
  '--enable-bulk-memory','--enable-nontrapping-float-to-int','--enable-sign-ext'
], {encoding:'utf8',maxBuffer:8*1024*1024});
const license = readFileSync(join(root,'MICROPYTHON-LICENSE.txt'),'utf8');
if (!compiled.startsWith('function instantiate(info)') || /\b(?:globalThis|Function|eval|WebAssembly|window|fetch|process)\b/.test(compiled)) {
  throw new Error('Review generated runtime');
}
writeFileSync(join(root,'interpreter.mjs'),
  '/*! MicroPython WebAssembly PyScript variant 1.29.0-6, modified for isolated evaluation.\n' +
  license+'*/\n'+compiled+'\nexport { instantiate };\n');
buildSync({entryPoints:[join(root,'run-python.mjs')],outfile:join(root,'runtime.mjs'),bundle:true,
  minify:true,platform:'neutral',format:'esm',legalComments:'inline'});
