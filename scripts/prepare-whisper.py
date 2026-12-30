"""Stage pinned on-device speech and editing assets at release time, never send the learner's audio."""
from concurrent.futures import ThreadPoolExecutor
import hashlib
from http.client import IncompleteRead
import json
import os
from pathlib import Path
import shutil
import sys
import time
import urllib.request

MANIFESTS = [('whisper-assets.json', 'MASTERY_ASR_CACHE'),
             ('rewrite-assets.json', 'MASTERY_REWRITE_CACHE')]
TARGET = Path(sys.argv[1])


def stage(item):
    asset, cache = item
    relative = Path(asset['file'])
    if relative.is_absolute() or '..' in relative.parts or not asset['url'].startswith('https://'):
        raise ValueError('Invalid model manifest')
    target = TARGET / relative
    target.parent.mkdir(parents=True, exist_ok=True)
    temp = target.with_suffix(target.suffix + '.part')
    for attempt in range(3):
        try:
            if cache:
                shutil.copyfile(Path(cache) / relative, temp)
            else:
                with urllib.request.urlopen(asset['url'], timeout=80) as response, temp.open('wb') as output:
                    shutil.copyfileobj(response, output)
            if hashlib.sha256(temp.read_bytes()).hexdigest() != asset['sha256']:
                raise ValueError('Digest mismatch for ' + str(relative))
            temp.replace(target)
            return target.stat().st_size
        except (OSError, IncompleteRead):
            if cache or attempt == 2:
                raise
            time.sleep(2 ** attempt)
        finally:
            temp.unlink(missing_ok=True)


assets = [(asset, os.environ.get(variable)) for manifest, variable in MANIFESTS
          for asset in json.loads(Path(__file__).with_name(manifest).read_text())]
if len({a['file'] for a, _ in assets}) != len(assets):
    raise ValueError('Overlapping inference assets')
with ThreadPoolExecutor(max_workers=4) as pool:
    size = sum(pool.map(stage, assets))
print('Verified local Whisper and rewriting runtime and models,', size, 'bytes')
