import {studyIndex} from '../site/study-index.mjs';
import { execFileSync } from 'node:child_process';
import { lessonBook } from './lesson-book.mjs';
import { createHash } from 'node:crypto';
import { copyFile,mkdir,readFile,readdir,rm,writeFile } from 'node:fs/promises';
import { dirname,join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { validateCurriculum } from '../site/data/principal/index.mjs';
import { capstoneGate,interviewExerciseRefs,principalExerciseRefs } from '../site/data/curriculum-refs.mjs';

validateCurriculum();

const source = fileURLToPath(new URL('../site/',import.meta.url));
const dist = fileURLToPath(new URL('../dist/',import.meta.url));
const filePaths = (await readdir(source,{recursive:true,withFileTypes:true}))
  .filter(entry => entry.isFile()).map(entry => join(entry.parentPath.slice(source.length),entry.name)).sort();
const workspaces = ['ielts.html','challenges.html','security.html'];
const staticFiles = filePaths.filter(name => !workspaces.includes(name) && name !== 'index.html' && name !== 'data/daily.json');
const validationIndex = Buffer.from([
  'export const capstoneGate = '+JSON.stringify(capstoneGate)+';',
  'export const principalExerciseRefs = new Map('+JSON.stringify([...principalExerciseRefs])+');',
  'export const interviewExerciseRefs = new Map('+JSON.stringify([...interviewExerciseRefs])+');',
].join('\n')+'\n');
const bundle = await Promise.all(staticFiles.map(async name =>
  [name,name==='study-index.mjs' ? Buffer.from('export const studyIndex='+JSON.stringify(studyIndex)+';\n')
    : name === 'data/curriculum-refs.mjs' ? validationIndex : await readFile(join(source,name))]));
const archive = execFileSync('python3',[fileURLToPath(new URL('./pack-labs.py',import.meta.url))],{input:lessonBook(),maxBuffer:4 * 1024 * 1024});
bundle.push(['lab-kit.zip',archive]);
for (const [name,flags] of [['practice40.zip',[]],['practice40.json',['--catalog']]]) {
  bundle.push([name,execFileSync('python3',[fileURLToPath(new URL('./pack-practice.py',import.meta.url)),...flags])]);
}
const javascript = bundle.filter(([name]) => name.endsWith('.mjs'));
const workshop = name => name==='europe-views.mjs'||name.startsWith('workshops/')||name.startsWith('data/workshop/')||
  ['data/europe/launch.mjs','data/europe/practice.mjs'].includes(name);
const extension = name => name.startsWith('role-projects/') || name.startsWith('security/') || name.startsWith('ielts/') || name.startsWith('extension/') || name === 'transfer-cases.mjs';
const application = javascript.filter(([name]) => !name.startsWith('guide/') && !extension(name) && !name.startsWith('data/')&&!workshop(name));
const interview = javascript.filter(([name]) => name.startsWith('data/interview/'));
const devops = javascript.filter(([name]) => name.startsWith('data/devops/'));
const specializations = javascript.filter(([name]) => name.startsWith('data/specializations/'));
const academy = javascript.filter(([name]) => name.startsWith('data/academy/'));
const transfer = javascript.filter(([name]) => name.startsWith('data/transfer/'));
const studies = javascript.filter(([name]) => name.startsWith('data/studies/'));
const reviews = javascript.filter(([name]) => name.startsWith('data/reviews/'));
const drills = javascript.filter(([name]) => name.startsWith('data/drills/'));
const depth = javascript.filter(([name]) => name.startsWith('data/depth/'));
const quarter = javascript.filter(([name]) => name.startsWith('data/quarter/'));
const engineering = javascript.filter(([name]) => name.startsWith('data/engineering/'));
const appsec = javascript.filter(([name]) => name.startsWith('data/appsec/'));
const field = javascript.filter(([name]) => name.startsWith('data/field/'));
const studio = javascript.filter(([name]) => name.startsWith('data/studio/'));
const social = javascript.filter(([name]) => name.startsWith('data/social/'));
const compressed = files => files.reduce((bytes,[,source]) => bytes+gzipSync(source).length,0);
// These workspaces have separate entry points and never load on the home page.
const recordedBank = name => /^ielts\/(?:extra-|heard-|audio-sources|conversations|monologues)/.test(name);
const bankSize = compressed(javascript.filter(([name])=>recordedBank(name)));
if (!bankSize || bankSize>140000) throw Error('Check the recorded IELTS question bank.');
const clips=bundle.filter(([name])=>name.startsWith('ielts/audio/'));
if (clips.length!==24 || clips.some(([,bytes])=>bytes.length>1600000)) throw Error('Check IELTS audio inventory and file sizes.');
console.log('Recorded question bank '+bankSize+' / 140000 bytes · '+clips.length+' clips');
// Additional acoustic heads and the task estimator load only on demand.
const gradingAsset=name=>/^ielts\/(?:writing-(?:estimator|lexicon|lookup|features|feedback)|pronunciation(?:-(?:detail|focus|features))?)\.mjs$/.test(name);
const gradingSize=compressed(javascript.filter(([name])=>gradingAsset(name)));
if(!gradingSize||gradingSize>185000) throw Error('Check the separate grading model budget.');
console.log('Optional scoring modules '+gradingSize+' / 185000 bytes');
const acoustic = 'ielts/pronunciation-weights.mjs';
const weightSize = compressed(javascript.filter(([name])=>name===acoustic));
if (!weightSize || weightSize>420000) throw Error('Check local pronunciation weights.');
console.log('Optional acoustic network '+weightSize+' / 420000 bytes');
// Keep optional learning modules accountable separately from the base application.
const guideBytes=key=>compressed(javascript.filter(([name])=>name.startsWith(key)));
const guideShell=guideBytes('guide/')-guideBytes('guide/studios')-guideBytes('guide/coach');
if(guideShell>18000||guideBytes('guide/studios')>75000||guideBytes('guide/coach')>18000||guideBytes('ielts/coach-')>75000)
  throw Error('Guide modules exceed the separate gzip budget.');
console.log('Guide shell, studios, coach, IELTS tutor',guideShell,guideBytes('guide/studios'),guideBytes('guide/coach'),guideBytes('ielts/coach-'));
// Only imported by the optional comparison page. Keep core scoring in the primary budget.
const evidence=name=>/^ielts\/(?:validation-view|evidence-writing|evidence-speaking|evidence-audio|form-profile)\.mjs$/.test(name);
const evidenceSize=compressed(javascript.filter(([name])=>evidence(name)));
if (!evidenceSize||evidenceSize>14000) throw Error('Check the optional IELTS validation page.');
console.log('IELTS validation '+evidenceSize+' / 14000 bytes');
for (const [group,limit] of [['role-projects/',23000],['security/',115000],['extension/',16000],['ielts/',165000],['transfer-cases.mjs',36000]]) {
  const size = compressed(javascript.filter(([name]) => name.startsWith(group)&&!name.startsWith('ielts/coach-')&&name!==acoustic&&!gradingAsset(name)&&!recordedBank(name)&&!evidence(name)));
  if (!size || size > limit) throw Error(group+' exceeds its separate gzip budget.');
  console.log(group+' '+size+' / '+limit+' bytes');
}
const writingPath = 'data/europe/writing.mjs';
const seminarPath = 'data/europe/seminars.mjs';
const europe = javascript.filter(([name]) => name.startsWith('data/europe/') && !workshop(name) && name!==writingPath && name!==seminarPath);
const seminarBytes=compressed(javascript.filter(([name])=>name===seminarPath));
if (!seminarBytes || seminarBytes>11000) throw Error('Check the optional project series bundle.');
console.log('Project series '+seminarBytes+' / 11000 bytes');
const writingBytes=compressed(javascript.filter(([name])=>name===writingPath));
if (!writingBytes || writingBytes>10000) throw Error('Check the on-demand writing workshop bundle.');
console.log('Writing workshops '+writingBytes+' / 10000 bytes');
const limits = {
  'workshops/practical.mjs':3200,'workshops/finals.mjs':2800,'workshops/editor.mjs':3400,
  'data/workshop/engine/registry.mjs':2000,'data/workshop/engine/original.mjs':4800,
  'data/workshop/engine/foundations.mjs':10500,'data/workshop/engine/systems.mjs':11000,
  'data/workshop/engine/controls.mjs':11500,'data/workshop/engine/stretch.mjs':6400,
  'europe-views.mjs':12000,'workshops/desk.mjs':6200,
  'data/workshop/profile.mjs':5000,'data/workshop/fieldwork.mjs':22500,'data/europe/practice.mjs':27000,'data/europe/launch.mjs':9200};
const optional=javascript.filter(([name])=>workshop(name));
if (optional.length!==Object.keys(limits).length) throw Error('Unexpected workshop inventory');
for(const [name,source] of optional){
  const size=gzipSync(source).length;
  if(!Object.hasOwn(limits,name)||size>limits[name])throw Error(name+' exceeds its on-demand budget');
  console.log(name+' '+size+' / '+limits[name]+' bytes');
}
const content = javascript.filter(([name]) => !workshop(name) && name.startsWith('data/') && !['europe','interview','devops','specializations','studio','social','field','appsec','engineering','quarter','academy','depth','transfer','studies','drills','reviews'].some(dir => name.startsWith('data/'+dir+'/')));
const europeBytes=compressed(europe);
if (europeBytes>65000) throw Error('Language and relocation courses exceed budget.');
console.log('Europe '+europeBytes+' / 65000 bytes');
const reviewBytes=compressed(reviews);
if(reviewBytes>43000) throw Error('Professional reviews exceed budget.');
console.log('Professional reviews '+reviewBytes+' / 43000 bytes');
const studyBytes=compressed(studies),drillBytes=compressed(drills);
if(studyBytes>135000||drillBytes>16000) throw Error('Project lessons or practice generators exceed budget.');
console.log('Project lessons '+studyBytes+' / 135000 · practice generators '+drillBytes+' / 16000 bytes');
const transferBytes = compressed(transfer);
if (transferBytes > 20000) throw Error('Transfer labs exceed the gzip budget.');
console.log('Transfer labs '+transferBytes+' / 20000 bytes');
const depthBytes = compressed(depth);
if (depthBytes > 50000) throw Error('Extended lessons exceed the gzip budget.');
console.log('Extended lessons '+depthBytes+' / 50000 bytes');
const academyBytes = compressed(academy);
if (academyBytes > 60000) throw Error('Academy content exceeds its gzip budget.');
console.log('Academy '+academyBytes+' / 60000 bytes');
const quarterBytes = compressed(quarter);
if (quarterBytes > 42000) throw Error('Quarter curriculum exceeds its gzip budget.');
console.log('Q1 2027 '+quarterBytes+' / 42000 bytes');
const engineeringBytes = compressed(engineering);
if (engineeringBytes > 32000) throw Error('Engineering curriculum exceeds its gzip budget.');
console.log('Engineering courses '+engineeringBytes+' / 32000 bytes');
const appsecBytes = compressed(appsec);
if (appsecBytes > 22000) throw Error('Order API project exceeds its gzip budget.');
console.log('Order API project '+appsecBytes+' / 22000 bytes');
const fieldBytes = compressed(field);
if (fieldBytes > 48000) throw Error('On-demand lab content exceeds its gzip budget.');
console.log('Security and DevOps field checks '+fieldBytes+' / 48000 bytes');
const studioBytes = compressed(studio);
const socialBytes = compressed(social);
if (studioBytes > 14_000 || socialBytes > 12_000) throw Error('Study guide or social curriculum exceeds the gzip budget.');
console.log('On-demand study guides '+studioBytes+' / 14000 bytes · Social Engineering Defense '+socialBytes+' / 12000 bytes');
const appBytes = compressed(application);
const contentBytes = compressed(content);
const interviewBytes = compressed(interview);
const devopsBytes = compressed(devops);
const specializationBytes = compressed(specializations);
if (appBytes > 150_000 || contentBytes > 65_000 || interviewBytes > 38_000 || devopsBytes > 18_000 || specializationBytes > 15_000) throw Error('Static JavaScript exceeds the gzip budget.');
console.log('JavaScript gzip budget · application '+appBytes+' / 150000 bytes · existing curricula '+contentBytes
  +' / 65000 bytes · Interview Mastery '+interviewBytes+' / 38000 bytes · DevOps '+devopsBytes+' / 18000 bytes · Specializations '+specializationBytes+' / 15000 bytes');
const rootIndex = await readFile(join(source,'index.html'),'utf8');
const worker = await readFile(new URL('./offline-worker.js',import.meta.url),'utf8');
const pages = await Promise.all(workspaces.map(async name => [name,await readFile(join(source,name),'utf8')]));
const hash = createHash('sha256').update(rootIndex).update(worker);
for (const [name,content] of [...bundle,...pages]) hash.update(name).update('\0').update(content).update('\0');
for(const manifest of ['whisper-assets.json','rewrite-assets.json']) {
  hash.update(await readFile(new URL(manifest,import.meta.url)));
}
const version = hash.digest('hex').slice(0,16);
const prefix = 'assets/'+version;
const offline = 'const workspaces = '+JSON.stringify(workspaces)+';\nconst directory = '+JSON.stringify(prefix)+';\nconst files = '
  +JSON.stringify(bundle.map(([file]) => prefix+'/'+file))+';\n'+worker;
const index = rootIndex.replace('href="./styles.css"','href="./'+prefix+'/styles.css"')
  .replace('src="./app.mjs"','src="./'+prefix+'/app.mjs"');
if (!index.includes(prefix+'/styles.css') || !index.includes(prefix+'/app.mjs')) throw Error('Site entry points are missing.');
await rm(dist,{recursive:true,force:true});
await mkdir(join(dist,'data'),{recursive:true});
await Promise.all(bundle.map(async ([name,content]) => {
  const path = join(dist,prefix,name);
  await mkdir(dirname(path),{recursive:true});
  await writeFile(path,content);
}));
await Promise.all([
  writeFile(join(dist,'index.html'),index),
  ...pages.map(([name,html]) => writeFile(join(dist,name),html.replaceAll('="./security/','="./'+prefix+'/security/').replaceAll('="./extension/','="./'+prefix+'/extension/').replaceAll('="./ielts/','="./'+prefix+'/ielts/'))),
  writeFile(join(dist,'offline.js'),offline),
  copyFile(join(source,'data/daily.json'),join(dist,'data/daily.json')),
  writeFile(join(dist,'release.json'),JSON.stringify({revision:process.env.MASTERY_RELEASE_SHA ?? 'local', assets:prefix})+'\n'),
]);
// Separate downloads. The inference runtime is never part of the application shell or offline prefetch.
if (process.env.MASTERY_ASR === '1' || (process.env.GITHUB_ACTIONS==='true' && process.env.GITHUB_JOB==='pages')) {
  execFileSync('python3',[fileURLToPath(new URL('./prepare-whisper.py',import.meta.url)),join(dist,prefix,'ielts/asr')],{stdio:'inherit'});
}
console.log('Built Mastery Lab · '+version+' · '+bundle.length+' versioned assets');
