"""One inventory for the site, acceptance runner and private review packets."""
import json
from pathlib import Path
import re

HERE = Path(__file__).resolve().parent
DATA = HERE.parents[1]/'site/data/workshop'
FIELDS = ('title', 'mission', 'deliverable', 'handoff', 'incident', 'metric', 'rollback', 'defense')


def unique(items):
    result = dict(items)
    if len(result) != len(items):
        raise ValueError('Duplicate JSON key')
    return result


def read(path):
    return json.loads(path.read_text(encoding='utf-8'), object_pairs_hook=unique)


def inventory():
    base = read(DATA/'projects.json')
    catalog = {}
    for group in ('assurance', 'delivery', 'platform'):
        for key, row in read(DATA/'finals'/f'{group}.json').items():
            if key in catalog or row.keys() != set(FIELDS) or not re.search(r'\d', row['metric']):
                raise ValueError('Invalid brief for '+key)
            catalog[key] = row
    if len(base) != 40 or base.keys() != catalog.keys():
        raise ValueError('Mismatched final inventory')
    for field in FIELDS:
        if len({row[field].strip().casefold() for row in catalog.values() if row[field].strip()}) != len(base):
            raise ValueError('Missing or reused '+field)
    return {key:catalog[key] for key in base}


FINALS = inventory()
RUBRIC = read(DATA/'finals/rubric.json')
