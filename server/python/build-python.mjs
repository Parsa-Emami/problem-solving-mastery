// Build time only. Input packages must be pinned to @micropython/micropython-webassembly-pyscript
// 1.29.0-6 (MIT) and wabt 1.0.39. Do not ship or execute the Emscripten JS adapter.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const wasm = require.resolve('@micropython/micropython-webassembly-pyscript/micropython.wasm');
const bin = join(dirname(require.resolve('wabt')), 'bin');
const digest = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const base = dirname(fileURLToPath(import.meta.url));
const target = join(base, 'exam-python.wasm');
const compiler = (tool,...args) => execFileSync(process.execPath,[join(bin,tool),...args], {
  encoding:'utf8', maxBuffer: 8*1024*1024,
});
assert.equal(digest(wasm),'d5913c9327072e71d3e7a2e9384ea326f7d784bcc2f50a01b602c52bd2bdcafd');
assert.equal(compiler('wasm2wat','--version').trim(),'1.0.39');
const source = compiler('wasm2wat', '--generate-names', wasm).split('\n');
const keep = new Set(['memory','__wasm_call_ctors','mp_js_init','malloc','free','mp_js_do_exec',
  '__indirect_function_table','setThrew','emscripten_stack_get_current','_emscripten_stack_restore']);
const result = [], stubs = [];
let loops=0,entries=0,bulk=0,pending=false;
for (const line of source) {
  const imp = /^  \(import "(\w+)" "(\w+)" \(func (\$\S+) \(type (\$\w+)\)\)\)$/.exec(line);
  if (imp) {
    const [,namespace,name,ref,type]=imp;
    if (namespace==='env' && (/^invoke_[iv]+$/.test(name) || name==='_emscripten_throw_longjmp')
        || namespace==='wasi_snapshot_preview1' && name==='fd_write') {
      result.push(line);
      continue;
    }
    // Filter by capability. Trap every JS bridge call. Do not supply any filesystem,
    // clocks, host values, random generator, environment variables, sockets or inbound I/O.
    let body='unreachable';
    if (name.startsWith('__syscall_')) body='i32.const -44';
    else if (name.startsWith('fd_')) body='i32.const 8';
    else if (name==='emscripten_resize_heap'||name==='mp_js_ticks_ms') body='i32.const 0';
    else if (name==='mp_js_time_ms') body='f64.const 0';
    else if (name==='mp_js_random_u32') body='i32.const 12345';
    stubs.push('  (func '+ref+' (type '+type+') '+body+')');
    continue;
  }
  if (line.includes('(export ') && line.startsWith('  (export ')) {
    if (!keep.has(line.split('"')[1])) continue;
  }
  if (line.startsWith('  (memory ')) {
    result.push('  (memory $memory 64 64)');
    continue;
  }
  if (line.startsWith('  (func ')) {
    if (stubs.length) {
      result.push(...stubs.splice(0),
        '  (global $budget (mut i32) (i32.const 18000000))',
        '  (func $charge (param $cost i32) global.get $budget local.get $cost i32.lt_u if unreachable end global.get $budget local.get $cost i32.sub global.set $budget)',
        '  (func $tick i32.const 1 call $charge)',
        ...['copy','fill'].map(op=>'  (func $'+op+' (param i32 i32 i32) local.get 2 i32.const 4 i32.shr_u i32.const 1 i32.add call $charge local.get 0 local.get 1 local.get 2 memory.'+op+')'));
    }
    pending=!line.endsWith('))');
    result.push(line);
    continue;
  }
  if (pending && !line.startsWith('    (local ')) {
    result.push('    call $tick');
    pending=false;
    entries++;
  }
  if (/^\s+memory\.(copy|fill)\)?$/.test(line)) {
    bulk++;
    result.push(line.replace('memory.', 'call $'));
  } else result.push(line);
  if (/^\s+loop\b/.test(line)) {
    result.push('    call $tick');
    loops++;
  }
}
assert.deepEqual([loops,entries,bulk],[872,1494,140]);
const folder=mkdtempSync(join(base,'.wasm-build-'));
try {
  const input=join(folder,'metered.wat');
  writeFileSync(input,result.join('\n'));
  compiler('wat2wasm',input,'-o',target);
} finally {
  rmSync(folder,{recursive:true,force:true});
}
const module = new WebAssembly.Module(readFileSync(target));
const imports = WebAssembly.Module.imports(module);
assert.equal(imports.length,13);
for (const {name,module,kind} of imports) {
  assert.equal(kind,'function');
  assert(module==='env' && (/^invoke_[iv]+$/.test(name)||name==='_emscripten_throw_longjmp')
        || module==='wasi_snapshot_preview1' && name==='fd_write');
}
assert.deepEqual(new Set(WebAssembly.Module.exports(module).map(x=>x.name)),keep);
console.log('Built exam-python.wasm',digest(target));
