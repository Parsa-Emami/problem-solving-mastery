# Python coding runtime

The grader calls `runPy(source, input)` for one case. Define a synchronous `solve(data)` that returns a JSON value. Each invocation starts a fresh MicroPython interpreter. Standard output is reserved for the result. Avoid printing from your solution.

## Rebuild and verify

Run these commands from the server directory with Node 24. The generated files are ignored by Git. Keep the MicroPython MIT notice when bundling.

```sh
npm ci --ignore-scripts
node python/build-python.mjs
node python/build-esm.mjs
node --disallow-code-generation-from-strings python/check-python.mjs ./python/runtime.mjs
```

The first build checks the pinned MicroPython binary, replaces the JavaScript bridge and host services with traps or constant responses, caps memory, and meters function entries, loops and bulk memory operations. The second uses Binaryen to translate that module to static JavaScript, then bundles the interpreter and runner. The bundled module has no runtime compiler for host JavaScript and no external WebAssembly asset.

## Limits and interpretation

- Per case, the wrapper accepts up to 64 KiB of source and 16 KiB of serialized UTF-8 input. The output limit is 32 KiB including JSON formatting. The calling service can enforce lower limits.
- The interpreter has 4 MiB of linear memory, including a 2 MiB Python heap, and 18 million metering units. This budget counts work. Wall-clock duration varies by host. Keep service CPU and request limits in place.
- MicroPython supports a subset of CPython. Integer arithmetic works beyond 53 bits, but use decimal strings for JSON amounts outside the exact JavaScript integer range. The bundled library includes `json`, `struct` and `binascii`. Modules and functions such as `decimal` and `itertools.product` are unavailable.
- The interpreter receives one input and the submitted source. Keep expected outputs, credentials and other cases outside the interpreter. The wrapper replaces execution errors with one generic error so hidden inputs are not returned through tracebacks.
- The smoke tests use synthetic data. They check integer boundaries, Unicode round-trips, fresh state, library operations, invalid syntax, failed imports, file access denial, recursion, memory limits, output limits and exhausted execution budgets.
