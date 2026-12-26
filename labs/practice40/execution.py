"""Run a single submitted file. Only inputs cross the grading boundary."""
import json
import os
from pathlib import Path
import secrets
import shutil
import signal
import subprocess
import sys
import tempfile
import threading

IMAGES = {'py': 'python:3.12-slim', 'js': 'node:24-slim'}
FILES = {'py': 'solve.py', 'js': 'solve.mjs'}
MAX_BYTES = 256 * 1024
MAX_OUTPUT = 512 * 1024
PY = """import json, runpy, sys
solve = runpy.run_path('solve.py')['solve']
results = []
for data in json.load(sys.stdin):
    try:
        item = solve(data)
        # Serialize immediately. Later mutations must not alter earlier replies.
        results.append(json.dumps(item, ensure_ascii=True, allow_nan=False))
    except Exception:
        results.append('null')
print('['+','.join(results)+']')
"""
JS = """import {readFileSync} from 'node:fs';
import {solve} from './solve.mjs';
const results = [];
for(const data of JSON.parse(readFileSync(0,'utf8'))){
  try {results.push(JSON.stringify(await solve(data)) ?? 'null');}
  catch {results.push('null');}
}
process.stdout.write('['+results.join(',')+']');
"""


class EngineError(RuntimeError):
    """Cannot start the selected environment. Do not assign a score."""


class SubmissionError(RuntimeError):
    """Aborted, oversized or malformed submission."""


def command(language, local, root, name):
    args = ['-I', '-B', '-X', 'utf8', '-c', PY] if language == 'py' else ['--input-type=module', '-e', JS]
    if local:
        executable = sys.executable if language == 'py' else shutil.which('node')
        if not executable:
            raise EngineError('Install Node 24 to test JavaScript.')
        return [executable, *args]
    return ['docker', 'run', '--name', name, '--rm', '--pull=never', '-i', '--network=none',
            '--read-only', '--cap-drop=ALL', '--security-opt=no-new-privileges',
            '--pids-limit=48', '--cpus=1', '--memory=256m', '--user=65532:65532',
            '--ulimit', 'nofile=128:128', '--log-driver=none',
            '--mount', f'type=bind,src={root},dst=/submission,readonly', '--workdir=/submission',
            IMAGES[language], 'python' if language == 'py' else 'node', *args]


def run(language, source, inputs, local=False, timeout=None):
    if not local and not shutil.which('docker'):
        raise EngineError('Docker is required. Use --local only with your own trusted practice file.')
    if not 0 < len(source) <= MAX_BYTES:
        raise SubmissionError('source-size')
    with tempfile.TemporaryDirectory(prefix='practice-') as tmp, tempfile.TemporaryFile() as data:
        root = Path(tmp).resolve()/'submission'
        root.mkdir(mode=0o700)
        path = root / FILES[language]
        path.write_bytes(source)
        if not local and os.name == 'posix':
            path.chmod(0o444)
            root.chmod(0o755)
        name = 'practice40-'+secrets.token_hex(10)
        args = command(language, local, root, name)
        data.write(json.dumps(inputs, ensure_ascii=True).encode('ascii'))
        data.seek(0)
        env = None
        if local:
            env = {k: os.environ[k] for k in ('PATH','SystemRoot','WINDIR','LANG') if k in os.environ}
        try:
            process = subprocess.Popen(args, cwd=root, env=env, stdin=data, stdout=subprocess.PIPE,
                                       stderr=subprocess.DEVNULL, start_new_session=os.name == 'posix')
        except OSError as exc:
            raise EngineError('Could not start the selected runtime.') from exc
        too_large = threading.Event()
        output = bytearray()

        def terminate():
            try:
                if os.name == 'posix':
                    os.killpg(process.pid, signal.SIGKILL)
                else:
                    process.kill()
            except ProcessLookupError:
                pass

        def read():
            while True:
                chunk = process.stdout.read1(16384)
                if not chunk:
                    return
                if len(output)+len(chunk) > MAX_OUTPUT:
                    too_large.set()
                    terminate()
                    return
                output.extend(chunk)

        reader = threading.Thread(target=read, daemon=True)
        reader.start()
        try:
            try:
                status = process.wait(timeout=timeout or (6 if local else 15))
            except subprocess.TimeoutExpired:
                raise SubmissionError('timeout') from None
        finally:
            if process.poll() is None or reader.is_alive():
                terminate()
            process.wait()
            reader.join(timeout=1)
            if not reader.is_alive():
                process.stdout.close()
            if not local and process.returncode != 0:
                try:
                    subprocess.run(['docker','rm','-f',name], stdout=subprocess.DEVNULL,
                                   stderr=subprocess.DEVNULL, timeout=15)
                except (OSError, subprocess.TimeoutExpired):
                    raise EngineError('Check Docker cleanup for '+name) from None
        if too_large.is_set():
            raise SubmissionError('output-limit')
        if not local and status in (125,126,127):
            raise EngineError('Check Docker access and pull '+IMAGES[language]+' before grading.')
        if status or reader.is_alive():
            raise SubmissionError('execution')
        return bytes(output)
