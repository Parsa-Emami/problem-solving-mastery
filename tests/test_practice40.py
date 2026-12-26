"""Public protocol checks use an unrelated toy contract. The exam banks stay private."""
from pathlib import Path
import io
import json
import subprocess
import sys
import tempfile
import unittest
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT/'labs/practice40'))
import assess
import execution

PROGRAM = b"def solve(data):return {'n':data['n']+1,'ok':True}"
SCRIPT = b"export const solve=({n})=>({ok:true,n:n+1})"


def exercises(number):
    cases = []
    for i in range(20):
        n = number*20+i
        salt = f'{n:032x}'
        cases.append([assess.BANDS[i//4], {'n':n}, salt, assess.fingerprint(salt, {'ok':True, 'n':n+1})])
    return cases


def synthetic(root, scope):
    specs = assess.catalog(root)
    manifest = assess.parse((root/'sealed.json').read_bytes())
    data = dict(scope=scope, version=assess.VERSION, contracts=manifest['contracts'],
                areas={k:[exercises(i) for i in range(assess.FORMS[scope])] for k in specs})
    path = root/('Mastery40-'+scope.title()+'.zip')
    with ZipFile(path,'w') as archive:
        archive.writestr('cases.json',assess.canonical(data))
    manifest[scope] = assess.digest(path.read_bytes())
    (root/'sealed.json').write_text(json.dumps(manifest))
    return path, manifest


def unpack(folder):
    command = [sys.executable, ROOT/'scripts/pack-practice.py']
    kit = subprocess.check_output(command)
    with ZipFile(io.BytesIO(kit)) as archive:
        archive.extractall(folder)
    return Path(folder)/'practice40',kit


class Contracts(unittest.TestCase):
    def test_answer_free_archive_and_one_to_one_coverage(self):
        folder = self.enterContext(tempfile.TemporaryDirectory())
        root, kit = unpack(folder)
        self.assertEqual(kit, subprocess.check_output([sys.executable, ROOT/'scripts/pack-practice.py']))
        specs = assess.catalog(root)
        projects = assess.parse((ROOT/'site/data/workshop/projects.json').read_bytes())
        self.assertEqual(specs.keys(), projects.keys())
        expected = set('README.md assess.py execution.py sealed.json delivery.json platform.json assurance.json'.split())
        for key,spec in specs.items():
            base = 'attempts/'+key+'/'
            expected.update(base+f for f in ('brief.md','solve.py','solve.mjs'))
            self.assertEqual((root/base/'brief.md').read_text(), assess.brief(key,spec))
            self.assertEqual((root/base/'solve.py').read_text().splitlines()[-1], '    raise NotImplementedError')
            self.assertIn('throw new Error("Not implemented")', (root/base/'solve.mjs').read_text())
            self.assertEqual(set(spec), {'title','task','input','rules','output','sample'})
            self.assertNotIn('expected_output',spec)
        with ZipFile(io.BytesIO(kit)) as z:
            self.assertEqual({x for x in z.namelist()}, {'practice40/'+name for name in expected})
            self.assertEqual(len(z.namelist()),127)

    def test_private_bank_and_frozen_contract_checks(self):
        folder = self.enterContext(tempfile.TemporaryDirectory())
        root,_ = unpack(folder)
        path,manifest = synthetic(root, 'review')
        specs = assess.catalog(root)
        bank = assess.read_bank(path,'review',specs,manifest)
        self.assertEqual(len(bank),40)
        with self.assertRaises(ValueError):
            assess.read_bank(path,'practice',specs,manifest)
        with self.assertRaises(ValueError):
            assess.read_bank(path,'review',dict(specs,craft={}),manifest)
        path.write_bytes(path.read_bytes()+b'changed')
        with self.assertRaises(ValueError):
            assess.read_bank(path,'review',specs,manifest)

    def test_cli_extracted_kit_and_report_privacy(self):
        folder = self.enterContext(tempfile.TemporaryDirectory())
        root, _ = unpack(folder)
        def cli(*args, status=0):
            result = subprocess.run([sys.executable,root/'assess.py',*args],
                                    cwd=folder, text=True, capture_output=True, timeout=30)
            self.assertEqual(result.returncode,status,result.stderr)
            return result.stdout
        self.assertEqual(len(cli('list').splitlines()),40)
        self.assertIn('## Rules',cli('show','craft'))
        cli('sample','craft','--local',status=2)
        cli('grade','craft','--local',status=2)
        cli('review','craft','--local',status=2)
        cli('grade','invalid','--local',status=2)
        synthetic(root,'practice')
        report = Path(folder)/'result.json'
        cli('grade','craft','--local',status=1)
        (root/'attempts/craft/solve.py').write_bytes(PROGRAM)
        text = cli('grade','craft','--local','--round','all','--report',report)
        doc = assess.parse(report.read_bytes())
        row = doc['assessments'][0]
        self.assertTrue(row['meets_target'])
        self.assertFalse(row['both_review_forms'])
        self.assertEqual(row['sha256'],assess.digest(PROGRAM))
        self.assertEqual([x['points'] for x in row['rounds']],[100]*4)
        for hidden in ('"n":','"salt":','"input":','"proof":','"ok":','def solve','"cases":'):
            self.assertNotIn(hidden, text+report.read_text())
        cli('grade','craft','--local','--report',report,status=2)
        (root/'attempts/craft/solve.mjs').write_bytes(SCRIPT)
        self.assertIn('100/100',cli('grade','craft','--local','--lang','js'))


class Scores(unittest.TestCase):
    def check_score(self, tail):
        return assess.grade(exercises(0),'py',b'def solve(data):\n    n=data["n"]\n    '+tail+
                            b'\n    return {"ok":True,"n":n+1}',True)

    def test_two_runtimes_and_strict_types(self):
        for language,program in [('py',PROGRAM),('js',SCRIPT)]:
            score = assess.grade(exercises(0),language,program,True)
            self.assertTrue(score['technical_target'])
            self.assertEqual(score['points'],100)
        for x in (b'return {"n":n+1,"ok":1}',b'return {"n":str(n+1),"ok":True}',b'return {}'):
            self.assertEqual(self.check_score(x)['points'],0)
        for raw in ('{"x":1,"x":1}', '1.0', 'NaN','Infinity'):
            with self.assertRaises(ValueError):
                assess.parse(raw)

    def test_score_boundaries_and_integrity_veto(self):
        self.assertTrue(self.check_score(b'if n==0:return []')['technical_target'])
        for value,band in [(8,'conflict'),(15,'recovery')]:
            score = self.check_score(f'if n=={value}:return []'.encode())
            self.assertFalse(score['technical_target'])
            self.assertEqual(score['points'],95)
            self.assertIn('repeat-'+band,score['blockers'])
        self.assertFalse(self.check_score(b'if n in (0,4):return []')['technical_target'])
        self.assertIn('missing-result',self.check_score(b'if n==0:raise ValueError()')['blockers'])

    def test_unstable_and_faulty_submissions(self):
        unstable = self.check_score(b'global first\n    if "first" not in globals():first=n\n    if n==first:return []')
        self.assertIn('unstable-output',unstable['blockers'])
        for source,reason in [(b'def solve(:', 'execution'),(b'print("x"*600000)', 'output-limit'),
                              (b'print("debug")\n'+PROGRAM, 'invalid-output')]:
            self.assertIn(reason,assess.grade(exercises(1),'py',source,True)['blockers'])
        with self.assertRaisesRegex(execution.SubmissionError,'timeout'):
            execution.run('py',b'def solve(data):\n while True:pass',[{}],True,.2)
        with self.assertRaisesRegex(execution.SubmissionError,'source-size'):
            execution.run('py',b'x'*(execution.MAX_BYTES+1),[{}],True)

    def test_review_needs_two_container_runs_and_only_the_source_mount(self):
        with self.assertRaises(ValueError):
            assess.evaluate('craft',[exercises(0)],PROGRAM,'py','review',[1],True,{})
        for language in ('py','js'):
            argv = execution.command(language,False,Path('/example/submission'),'unique')
            self.assertEqual(argv.count('--mount'),1)
            self.assertIn('type=bind,src=/example/submission,dst=/submission,readonly',argv)
            for flag in ('--network=none','--read-only','--memory=256m','--cap-drop=ALL',
                         '--pids-limit=48','--user=65532:65532','--pull=never'):
                self.assertIn(flag,argv)


def docker_check():
    """Called explicitly by the Docker workflow on the actual extracted kit."""
    with tempfile.TemporaryDirectory() as folder:
        root,kit = unpack(folder)
        if kit != next((ROOT/'dist/assets').glob('*/practice40.zip')).read_bytes():
            raise ValueError('The served kit differs from the tested kit')
        synthetic(root,'review')
        for lang,program in [('py',PROGRAM),('js',SCRIPT)]:
            path = root/'attempts/craft'/execution.FILES[lang]
            path.write_bytes(program)
            result = Path(folder)/(lang+'.json')
            subprocess.run([sys.executable,root/'assess.py','review','craft','--lang',lang,'--report',result],
                           check=True, timeout=100)
            row = json.loads(result.read_text())['assessments'][0]
            if not row['both_review_forms'] or row['engine'] != 'docker':
                raise ValueError('review protocol failed')
            path.write_bytes(b'def solve(data):return {}' if lang=='py' else b'export const solve=()=>({})')
            failed = subprocess.run([sys.executable,root/'assess.py','review','craft','--lang',lang],
                                    timeout=100,capture_output=True)
            if failed.returncode!=1 or b'0/100' not in failed.stdout:
                raise ValueError('wrong answer was not graded correctly')
        print('Both independent Docker adapters accepted and rejected control submissions.')


if __name__ == '__main__':
    if sys.argv[1:]==['--docker']:
        docker_check()
    else:
        unittest.main()
