"""Publish a deterministic, stand-alone coding kit from an explicit public allowlist."""
import json
import re
import sys
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
HERE = ROOT/'labs/practice40'
sys.path.insert(0, str(HERE))
from assess import VERSION, brief, canonical, catalog, digest, parse

specs = catalog()
areas = parse((ROOT/'site/data/workshop/projects.json').read_bytes())
manifest = parse((HERE/'sealed.json').read_bytes())
if (set(manifest) != {'version','contracts','practice','review'} or
        manifest['contracts'] != digest(canonical(specs)) or manifest['version'] != VERSION or
        not all(re.fullmatch('[a-f0-9]{64}', manifest[k]) for k in ('practice','review'))):
    raise ValueError('Contracts do not match the grading release')
if set(areas) != set(specs):
    raise ValueError('Every final must have one matching exercise')
if len({spec['title'] for spec in specs.values()}) != 40:
    raise ValueError('Give each coding exercise a distinct title')
for key, spec in specs.items():
    if (set(spec) != {'title','task','input','rules','output','sample'} or
            any(not isinstance(spec[k],str) or not spec[k].strip() for k in ('title','task','input','output')) or
            not isinstance(spec['sample'],dict) or not spec['sample'] or
            not isinstance(spec['rules'], list) or len(set(spec['rules'])) < 4 or
            any(not isinstance(x,str) or not x.strip() for x in spec['rules'])):
        raise ValueError('Incomplete coding exercise '+key)

if sys.argv[1:] == ['--catalog']:
    print(json.dumps({key:specs[key] for key in areas}, ensure_ascii=True))
else:
    with ZipFile(sys.stdout.buffer, 'w') as archive:
        def add(path, data):
            info = ZipInfo('practice40/'+path)
            info.external_attr = 0o100644 << 16
            archive.writestr(info, data, compress_type=ZIP_DEFLATED)

        for name in ('README.md','assess.py','execution.py','sealed.json',
                     'delivery.json','assurance.json','platform.json'):
            add(name, (HERE/name).read_bytes())
        for key in areas:
            base = 'attempts/'+key+'/'
            add(base+'brief.md', brief(key, specs[key]))
            add(base+'solve.py', f'"""Independent submission for {key}. See brief.md."""\n\n\ndef solve(data):\n    raise NotImplementedError\n')
            add(base+'solve.mjs', f'// Independent submission for {key}. See brief.md.\nexport function solve(data) {{\n  throw new Error("Not implemented");\n}}\n')
