import { instantiate } from './interpreter.mjs';

// No ambient capabilities. Each interpreter owns a fixed 4 MiB memory, a fuel
// counter, and a function table. The only data it receives is one input plus
// the submitted source. Do not include expected results in either argument.
const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });
const fail = () => { throw new Error('Python execution failed'); };

function run(source, input) {
  if (typeof source !== 'string' || source.length > 65536 || source.includes('\0')) fail();
  const code = encoder.encode(source);
  const data = encoder.encode(JSON.stringify(input));
  if (code.length > 65536 || data.length > 16384) fail();
  const stdout = new Uint8Array(32768);
  const jump = Symbol();
  let vm, memory, view, written = 0;
  // Emscripten's SjLj ABI needs only local table calls and stack unwinding.
  function invoke(index, ...args) {
    const sp = vm.emscripten_stack_get_current();
    try {
      return vm.__indirect_function_table.get(index)(...args);
    } catch (error) {
      if (error !== jump) throw error;
      vm._emscripten_stack_restore(sp);
      vm.setThrew(1, 0);
    }
  }
  function write(fd, ptr, count, result) {
    if (fd !== 1 || count < 0 || count > 32) fail();
    const before = written;
    for (let i = 0; i < count; i++) {
      const start = view.getUint32(ptr + 8 * i, true);
      const size = view.getUint32(ptr + 8 * i + 4, true);
      if (start + size > memory.length || written + size > stdout.length) fail();
      stdout.set(memory.subarray(start, start + size), written);
      written += size;
    }
    view.setUint32(result, written - before, true);
    return 0;
  }
  const env = { _emscripten_throw_longjmp() { throw jump; } };
  for (const suffix of ['ii','iiii','v','viii','iiiii','iii','vi','vii','i','viiii','iiiiii']) {
    env['invoke_' + suffix] = invoke;
  }
  vm = instantiate({ env, wasi_snapshot_preview1: { fd_write: write } });
  memory = new Uint8Array(vm.memory.buffer);
  view = new DataView(memory.buffer);
  vm.__wasm_call_ctors();
  vm.mp_js_init(2048, 2 * 1024 * 1024);
  const result = vm.malloc(12);
  function execute(bytes) {
    const ptr = vm.malloc(bytes.length + 1);
    if (!ptr || !result) fail();
    memory.set(bytes, ptr);
    memory[ptr + bytes.length] = 0;
    view.setInt32(result, 0, true);
    vm.mp_js_do_exec(ptr, bytes.length, result);
    vm.free(ptr);
    if (view.getInt32(result, true) !== 1) fail();
  }
  execute(code);
  if (written) fail();
  const hex = Array.from(data, v => v.toString(16).padStart(2, '0')).join('');
  execute(encoder.encode(
    'import json as _exam_json, binascii as _exam_hex\n' +
    'print(_exam_json.dumps(solve(_exam_json.loads(_exam_hex.unhexlify("' + hex + '").decode()))))\n',
  ));
  return JSON.parse(decoder.decode(stdout.subarray(0, written)));
}

export function runPy(source, input) {
  // Exception text, raw output and frames may contain hidden inputs.
  try {
    return run(source, input);
  } catch {
    fail();
  }
}

export async function runPython(source, inputs) {
  if (!Array.isArray(inputs) || inputs.length > 120) fail();
  return inputs.map(input => runPy(source, input));
}
