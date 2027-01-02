import assert from 'node:assert/strict';
import { execFileSync,spawnSync } from 'node:child_process';
import { cp,mkdtemp,readFile,rm,unlink,writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath,pathToFileURL } from 'node:url';
import test from 'node:test';
import { capstoneGate,interviewExerciseRefs,principalExerciseRefs } from '../site/data/curriculum-refs.mjs';

const root = fileURLToPath(new URL('../',import.meta.url));

test('catch-up repairs missing dates without overwriting archived exercises or moving the feed backward',async () => {
  const scratch = await mkdtemp(join(tmpdir(),'mastery-release-'));
  try {
    await Promise.all(['site','scripts','daily'].map(name => cp(join(root,name),join(scratch,name),{recursive:true})));
    const publish = (...args) => execFileSync(process.execPath,['scripts/publish-daily.mjs',...args],{cwd:scratch});
    const feed = join(scratch,'site/data/daily.json');
    await Promise.all([
      unlink(feed),
      rm(join(scratch,'daily'),{recursive:true,force:true}),
    ]);
    publish('--date','2026-11-29');
    const first = join(scratch,'daily/2026-11-29.md');
    const second = join(scratch,'daily/2026-11-30.md');
    const third = join(scratch,'daily/2026-12-01.md');
    const asText = path => readFile(path,'utf8');
    await writeFile(first,'A retained first exercise.\n');
    publish('--date','2026-12-01');
    publish('--date','2026-11-30');
    await unlink(second);
    publish('--catch-up','--date','2026-12-01');
    assert.match(await asText(second),/PSM-00-Q06/);
    assert.match(await asText(third),/PSM-00-Q11/);
    assert.equal(await asText(first),'A retained first exercise.\n');
    publish('--date','2026-11-29');
    assert.equal(JSON.parse(await asText(feed)).date,'2026-12-01');
  } finally {
    await rm(scratch,{recursive:true,force:true});
  }
});

test('the build produces a revision manifest and rotates asset paths when static content changes',async () => {
  const scratch = await mkdtemp(join(tmpdir(),'mastery-build-'));
  try {
    await Promise.all(['site','scripts','labs','docs','tests'].map(name => cp(join(root,name),join(scratch,name),{recursive:true})));
    const revision = 'a'.repeat(40);
    const build = () => execFileSync(process.execPath,['scripts/build-site.mjs'],{
      cwd:scratch,env:{...process.env,MASTERY_RELEASE_SHA:revision},
    });
    const manifest = async () => JSON.parse(await readFile(join(scratch,'dist/release.json'),'utf8'));
    build();
    const first = await manifest();
    assert.equal(first.revision,revision);
    const output = join(scratch,'dist');
    const index = await readFile(join(output,'index.html'),'utf8');
    assert.ok(index.includes(first.assets+'/app.mjs'));
    assert.ok(index.includes(first.assets+'/styles.css'));
    assert.ok(await readFile(join(output,first.assets,'assets/manrope.woff2')));
    const kit = join(output,first.assets,'lab-kit.zip');
    execFileSync('python3',['-c',`
import sys, zipfile
with zipfile.ZipFile(sys.argv[1]) as archive:
    assert archive.testzip() is None
    assert {'labs/europe/.dockerignore','labs/europe/Booking.java','labs/europe/metrics.py','labs/europe/metrics.ipynb','labs/europe/compose.yaml','labs/europe/README.md',
            'labs/europe/lab.py','labs/europe/student.py','labs/europe/serve.py',
            'labs/europe/Dockerfile','tests/test_europe.py','docs/europe.md'} <= set(archive.namelist())
    for path in ['labs/europe/lab.py','labs/europe/windows.py','labs/europe/wal_trace.py']:
        archive.extract(path, sys.argv[2])
    workbook = archive.read('EUROPE.md').decode()
    assert workbook.count("### شروع ۱۲ روزه") == 5 and workbook.count("**مکالمه**") == 120
    assert "Professional evidence · Q1 2027" in workbook and "26–31 Mar · Independent review" in workbook
    assert "Turn a rounding complaint into a regression test" in workbook
    assert "SQLITE_BUSY_SNAPSHOT" in workbook and "۴٬۰۱۵٫۴۴" in workbook
    assert "به تأیید دولت مشروط" in workbook and "۴٬۵۲۳" in workbook
    import posixpath, re
    for doc in ("docs/principal-90.md","docs/decision-studio-fa.md","docs/docker-practicum-fa.md",
                "docs/relocation-workshop-fa.md","docs/europe.md","labs/engine-matrix/README.md",
                "labs/finals/README.md","labs/finals/leadership-fa.md","labs/finals/production-fa.md"):
        for href in re.findall(r"\\]\\(([^)]+)\\)", archive.read(doc).decode()):
            link = href.split("#",1)[0]
            if link and "://" not in link:
                target = posixpath.normpath(posixpath.join(posixpath.dirname(doc),link))
                assert target in archive.namelist(), (doc,target)
    assert archive.read("docs/decision-studio-fa.md").count(b"](../LESSONS.md") == 4
    assert archive.read("docs/docker-practicum-fa.md") and archive.read("docs/relocation-workshop-fa.md")
    for path in archive.namelist():
        if path == 'site/data/workshop/projects.json' or path.startswith(("labs/finals/","site/data/workshop/finals/","labs/projects/","labs/fieldwork/","site/data/workshop/engine/","tests/fieldwork-")):
            archive.extract(path,sys.argv[2])
    assert workbook.count("**Independent challenge · day 7**") == 40
    assert workbook.count("**Executable contract**") == 40
    assert workbook.count("**Final deliverable**") == workbook.count("**Acceptance metric**") == 40
    for path in ('labs/finals/README.md','labs/finals/leadership-fa.md','labs/finals/production-fa.md',
                 'labs/finals/Dockerfile','labs/finals/check_production.py','labs/finals/check_team.py',
                 'labs/projects/final-probe.mjs'):
        assert len(archive.read(path)) > 100
    for path in ("site/fieldwork-editor.html","site/workshops/editor.mjs","tests/test_fieldwork_native.py","site/data/workshop/fieldwork.mjs","labs/engine-matrix/run.py",
                 "labs/engine-matrix/test_runner.py","labs/engine-matrix/README.md","labs/europe/commerce.sql"):
        archive.extract(path,sys.argv[2])
    assert workbook.count("#### کارگاه نوشتن") == 25 and "Geachte leden" in workbook
    assert workbook.count("### A0-01") == 5
    assert all(key in workbook for key in ["الفبای هلندی","Software architecture · 24 weeks","Relational databases · 16 weeks","European engineering profile · first 48 hours"])
    assert archive.read("labs/europe/commerce.sql") and archive.read("labs/europe/commerce.php")
    for name in ['.dockerignore','Dockerfile','README.md','compose.yml','nginx.conf','queue.php','web.php','RecordReceipt.php','run.sh']:
        assert archive.read('labs/europe/laravel/'+name)
    assert 'هلندی بلژیک' in workbook and 'Norsk · Bokmål' in workbook and 'Rehearse isolation' in workbook
    assert 'undefined' not in workbook
    for path in ('tests/test_interview_sql.py','site/data/interview/orders.sql','labs/devops-network/lab.py','labs/specializations/toy.c','labs/platform/rehearse.py','labs/platform/simulate.mjs','site/data/field/models.mjs','tests/test_platform.py','docs/security-2027.md'):
        assert archive.read(path)
    for path in ('labs/appsec/README.md','labs/appsec/student.mjs','labs/appsec/check.mjs',
                 'labs/appsec/rehearse.mjs','labs/appsec/orders.mjs','site/data/appsec/policies.mjs',
                 'site/data/appsec/settings.mjs','site/data/appsec/suites.mjs','tests/order-service.test.mjs'):
        assert archive.read(path)
        archive.extract(path, sys.argv[2])
    for path in ('labs/engineering/student.mts','labs/engineering/reference.mts','labs/engineering/evaluate.mts',
                 'labs/engineering/run.mjs','labs/delivery/practice.sql','labs/delivery/DeliverReservation.php',
                 'labs/delivery/rehearse.sh','labs/delivery/ReserveSeats.php','labs/delivery/contend.php',
                 'labs/quarter/check.mjs','labs/quarter/student.mjs','labs/quarter/README.md',
                 'site/data/quarter/labs.mjs','docs/catalog-audit.md','labs/engineering/package-lock.json'):
        assert archive.read(path)
        archive.extract(path, sys.argv[2])
    for path in ('labs/reviews/practice.mjs','labs/reviews/README.md','labs/reviews/check.mjs','labs/reviews/reference.mjs',
                 'labs/reviews/student.mjs','site/data/reviews/projects.mjs','docs/professional-reviews.md'):
        archive.extract(path, sys.argv[2])
    for path in ('labs/academy/README.md','labs/academy/check.mjs','labs/academy/recover.mjs',
                 'labs/academy/release.mjs','labs/academy/student.mjs','site/data/academy/models.mjs','docs/academy.md'):
        assert archive.read(path)
        archive.extract(path, sys.argv[2])
    for path in ('labs/transfer/check.mjs','labs/transfer/reference.mjs','labs/transfer/student.mjs',
                 'labs/transfer/README.md','site/data/transfer/cases.mjs','labs/transfer/practice.mjs',
                 'labs/transfer/finals.mjs','site/data/drills/generate.mjs','site/data/drills/oracles.mjs'):
        assert archive.read(path)
        archive.extract(path, sys.argv[2])
    assert 'site/data/transfer/exams.mjs' not in archive.namelist()
    guide = archive.read('LESSONS.md').decode()
    assert 'Measure a change without rewarding busywork' in guide and 'node labs/reviews/check.mjs strategy --mine' in guide
    assert 'craft/16 · Lead a handoff you can leave' in guide and 'node labs/transfer/check.mjs backend --mine' in guide
    assert 'ceh/20 · Verify a trust lifecycle' in guide and 'node labs/academy/check.mjs ai300 --mine' in guide
    assert '2027-03-31 · Full Stack Software Engineer 30 · Day 90' in guide
    assert 'Day 90 · Make the readiness decision' in guide and 'Session 12 · Ship and shut down' in guide
    assert 'Read a contract before code' in guide and 'node labs/appsec/check.mjs 8 --mine' in guide
    for text in ('PSM-00-Q01','Principal 90','Interview 90','DevOps 60','NET-06','Permission, trust and human factors','Validate a measurement','Memory model','Security 2027','Evaluate before release','python3 labs/platform/rehearse.py'):
        assert text in guide, text
`,kit,join(scratch,'offline')]);
    const offline = {cwd:join(scratch,'offline'),encoding:'utf8'};
    assert.equal(execFileSync(process.execPath,['labs/fieldwork/check.mjs'],offline).match(/^PASS /gm).length,40);
    const projects = JSON.parse(await readFile(join(offline.cwd,'site/data/workshop/projects.json'),'utf8'));
    const inventory = execFileSync('python3',['labs/projects/run.py','--list'],offline).trim().split('\n');
    assert.equal(inventory.length,40);
    assert.deepEqual(inventory.map(row=>row.split('\t')[0]),Object.keys(projects));
    for(const [guide] of Object.values(projects)){
      const manual = await readFile(join(offline.cwd,'labs/projects',guide+'.md'),'utf8');
      assert.ok(manual.length>500,guide);
    }
    assert.match(execFileSync('python3',['labs/projects/run.py','network'],offline),/"passed": 1/);
    const finals=execFileSync('python3',['labs/finals/run.py','--list'],offline).trim().split('\n');
    assert.deepEqual(finals.map(row=>row.split('\t')[0]),Object.keys(projects));
    assert.ok(finals.every(row=>Number(row.split('\t')[2])>=1));
    const capstone=JSON.parse(execFileSync('python3',['labs/finals/run.py','craft','--report','trial.json'],offline));
    assert.equal(capstone.selected,1);
    assert.equal(capstone.passed,1);
    assert.equal(capstone.skipped,0);
    assert.ok(capstone.finals>=1);
    for(const args of [['craft','craft'],['unknown'],['craft','--report','trial.json']]){
      assert.notEqual(spawnSync('python3',['labs/finals/run.py',...args],offline).status,0);
    }
    execFileSync('python3',['labs/finals/team.py','init','private-packet','craft'],offline);
    const packet=JSON.parse(await readFile(join(offline.cwd,'private-packet/submission.json'),'utf8'));
    assert.equal(packet.area,'craft');
    assert.equal(Object.keys(packet.rubric).length,5);
    assert.equal(spawnSync('python3',['labs/finals/team.py','check','private-packet'],offline).status,2);
    const mine=()=>spawnSync(process.execPath,['labs/fieldwork/check.mjs','--mine','--json','interview-90'],offline);
    const student=join(offline.cwd,'labs/fieldwork/student.mjs');
    const empty=mine();
    assert.equal(empty.status,1);
    assert.match(JSON.parse(empty.stdout).rows[0].error,/Missing function/);
    await writeFile(student,"export const solutions={'interview-90':({labels,k})=>labels.slice(0,k)};");
    const wrong=mine();
    assert.equal(wrong.status,1);
    assert.ok(JSON.parse(wrong.stdout).rows[0].result.first);
    await writeFile(student,`export const solutions={'interview-90':({labels,k})=>{
      const count=x=>labels.filter(v=>v===x).length;
      return [...new Set(labels)].sort((a,b)=>count(b)-count(a)).slice(0,k);
    }};`);
    const right=mine();
    assert.equal(right.status,0);
    assert.equal(JSON.parse(right.stdout).rows[0].ok,true);
    const crossCheck=(...args)=>spawnSync(process.execPath,
      ['labs/fieldwork/check.mjs','interview-90','--extra=peer.json','--json',...args],offline);
    const extra=join(offline.cwd,'peer.json');
    const challenge={label:'Peer labels',input:{labels:['z','b','b'],k:1},expected:['b']};
    await writeFile(extra,JSON.stringify([challenge]));
    assert.equal(crossCheck().status,0);
    assert.equal(JSON.parse(crossCheck('--mine').stdout).rows[0].result.total,8);
    await writeFile(extra,JSON.stringify([{...challenge,expected:['z']}]));
    assert.equal(crossCheck().status,1);
    assert.equal(crossCheck('--mine').status,1);
    await writeFile(extra,JSON.stringify([challenge,challenge]));
    assert.equal(crossCheck('--mine').status,1);
    execFileSync(process.execPath,['--test',...['foundations','controls','systems','wire'].map(name=>'tests/fieldwork-'+name+'.test.mjs')],offline);
    execFileSync('python3',['labs/engine-matrix/test_runner.py'],offline);
    assert.match(execFileSync('python3',['labs/europe/lab.py','--reference'],offline),/ledger verified/);
    assert.match(execFileSync('python3',['labs/europe/windows.py'],offline),/2186 input cases verified/);
    const snapshot=JSON.parse(execFileSync('python3',['labs/europe/wal_trace.py','--delta','11'],offline));
    assert.equal(snapshot.stale_snapshot,'SQLITE_BUSY_SNAPSHOT');
    assert.equal(snapshot.final,22);
    const replay = execFileSync(process.execPath,['labs/appsec/check.mjs','all','--reference'],{
      cwd:join(scratch,'offline'),encoding:'utf8',
    });
    assert.match(replay,/50\/50 contract checks passed/);
    assert.match(execFileSync(process.execPath,['labs/quarter/check.mjs','--reference'],offline),/18\/18 checks/);
    assert.match(execFileSync(process.execPath,['labs/engineering/run.mjs','all'],offline),/PASS 12 service/);
    assert.match(execFileSync(process.execPath,['labs/reviews/check.mjs','all','--reference'],offline),/33\/33 project cases passed/);
    assert.match(execFileSync(process.execPath,['labs/reviews/practice.mjs','all','42','--reference','5'],offline),/40\/40 generated cases passed/);
    assert.match(execFileSync(process.execPath,['labs/academy/check.mjs','all','--reference'],offline),/102\/102 checks passed/);
    assert.match(execFileSync(process.execPath,['labs/academy/release.mjs'],offline),/canary-rollback/);
    assert.equal(Object.keys(JSON.parse(execFileSync(process.execPath,['labs/transfer/finals.mjs','all'],offline))).length,40);
    assert.match(execFileSync(process.execPath,['labs/transfer/practice.mjs','all','0','--reference','5'],offline),/200\/200 reference replays passed/);
    assert.match(execFileSync(process.execPath,['labs/transfer/check.mjs','all','--reference'],offline),/160\/160 public cases passed/);
    const evaluation = JSON.parse(execFileSync(process.execPath,['labs/engineering/evaluate.mts'],offline));
    assert.equal(evaluation.full.wrong,1);
    assert.equal(evaluation.limited.skipped,7);
    const refs = await import(pathToFileURL(join(output,first.assets,'data/curriculum-refs.mjs')).href);
    assert.equal(refs.capstoneGate,capstoneGate);
    assert.deepEqual(refs.principalExerciseRefs,principalExerciseRefs);
    assert.deepEqual(refs.interviewExerciseRefs,interviewExerciseRefs);
    assert.ok(await readFile(join(output,'data/daily.json')));
    await writeFile(join(scratch,'site/styles.css'),'body { color: rebeccapurple }');
    build();
    assert.notEqual(first.assets,(await manifest()).assets);
  } finally {
    await rm(scratch,{recursive:true,force:true});
  }
});
