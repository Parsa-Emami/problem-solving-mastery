import {execFileSync} from 'node:child_process';
import {appendFileSync,copyFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';

const require=createRequire(import.meta.url);
const wasm=require.resolve('@jitl/quickjs-wasmfile-release-sync/wasm');
const tool=join(dirname(require.resolve('binaryen')),'bin/wasm2js');
execFileSync(process.execPath,[tool,wasm,'--emscripten','--all-features','-O2','-o','qjs.mjs']);
appendFileSync('qjs.mjs','\nexport default instantiate;\n');
copyFileSync(join(dirname(wasm),'emscripten-module.browser.mjs'),'raw.mjs');
