"""Stage pinned on-device ASR assets at release time, never send the learner's audio."""
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
import os
from pathlib import Path
import shutil
import sys
import time
import urllib.request

MANIFEST = Path(__file__).with_name('whisper-assets.json')
TARGET = Path(sys.argv[1])
CACHE = os.environ.get('MASTERY_ASR_CACHE')


def stage(asset):
    relative = Path(asset['file'])
    if relative.is_absolute() or '..' in relative.parts or not asset['url'].startswith('https://'):
        raise ValueError('Invalid model manifest')
    target = TARGET / relative
    target.parent.mkdir(parents=True, exist_ok=True)
    temp = target.with_suffix(target.suffix + '.part')
    for attempt in range(3):
        try:
            if CACHE:
                shutil.copyfile(Path(CACHE) / relative, temp)
            else:
                with urllib.request.urlopen(asset['url'], timeout=80) as response, temp.open('wb') as output:
                    shutil.copyfileobj(response, output)
            if hashlib.sha256(temp.read_bytes()).hexdigest() != asset['sha256']:
                raise ValueError('Digest mismatch for ' + str(relative))
            temp.replace(target)
            return target.stat().st_size
        except OSError:
            if CACHE or attempt == 2:
                raise
            time.sleep(2 ** attempt)
        finally:
            temp.unlink(missing_ok=True)


with ThreadPoolExecutor(max_workers=4) as pool:
    size = sum(pool.map(stage, json.loads(MANIFEST.read_text())))
print('Verified local Whisper runtime and model,', size, 'bytes')
