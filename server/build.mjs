// Private host build only. The static Pages build has no dependency on this directory.
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,realpathSync} from 'node:fs';
import {resolve,relative} from 'node:path';
import {execFileSync} from 'node:child_process';
import {gzipSync} from 'node:zlib';
import {build} from 'esbuild';
import {validateExam} from './grade.mjs';
import {projects,areaFor} from '../site/role-projects/contracts.mjs';

const root=realpathSync('..');
const outside=path=>{
  if(!path||!relative(root,path).startsWith('../'))throw Error('Use a location outside the public checkout');
  return path;
};
const read=file=>readFileSync(file,'utf8');
const out=outside(realpathSync(process.env.JUDGE_OUTPUT||'.'));
const exam=JSON.parse(read(outside(realpathSync(process.env.JUDGE_CASES||'.'))));
const catalog=JSON.parse(execFileSync('python3',['../scripts/pack-practice.py','--catalog']));
validateExam(catalog,exam);
const roles=Object.fromEntries(Object.entries(projects).map(([id,p])=>[areaFor(id),{sample:p.sample}]));
const bank=JSON.parse(read(outside(realpathSync(process.env.ROLE_CASES||'.'))));
validateExam(roles,bank,7);
const references=JSON.parse(read(outside(realpathSync(process.env.ROLE_SOLUTIONS||'.'))));
for(const id of Object.keys(roles)){
  if(Object.hasOwn(catalog,id)||['js','py'].some(lang=>typeof references[id]?.[lang]!=='string'||!references[id][lang].trim()))
    throw Error('Invalid role deployment');
}
if(Object.keys(references).length!==7)throw Error('Unexpected references');
Object.assign(exam,bank);
const assets={'/practice40.json':['application/json',JSON.stringify(catalog)]};
for(const [name,type] of Object.entries({
  'final.html':'text/html','role-projects/editor.mjs':'text/javascript','role-projects/editor.css':'text/css',
  'role-projects/contracts.mjs':'text/javascript','role-projects/bridge.mjs':'text/javascript',
  'role-projects/benchmarks.mjs':'text/javascript',
  'studio.html':'text/html','studio.mjs':'text/javascript','studio.css':'text/css',
  'data/workshop/studio/courses.json':'application/json'
})){
  const body=read('../site/'+name).replace('<html lang=', '<html data-hosted lang=');
  assets['/'+name]=[type,body];
}
assets['/']=assets['/studio.html'];
const result=await build({
  stdin:{resolveDir:resolve('.'),contents:[
    'import {createJS} from "./javascript.mjs";',
    'import {runPy} from "./python/runtime.mjs";',
    'import {createService} from "./api.mjs";',
    'const assets='+JSON.stringify(assets)+';',
    'const catalog=Object.assign(JSON.parse(assets["/practice40.json"][1]),'+JSON.stringify(roles)+');',
    'const references=JSON.parse('+JSON.stringify(JSON.stringify(references))+');',
    'const exam=JSON.parse('+JSON.stringify(JSON.stringify(exam))+');',
    'export default createService({assets,catalog,exam,references,interpreters:{js:createJS,py:()=>runPy}});'
  ].join('\n')},
  banner:{js:'/*!\n'+read('node_modules/@jitl/quickjs-wasmfile-release-sync/LICENSE')+'\n*/'},
  minify:true,bundle:true,platform:'browser',format:'esm',target:'es2022',
  legalComments:'inline',write:false
});
const bytes=result.outputFiles[0].contents;
mkdirSync(resolve(out,'worker'),{recursive:true});
mkdirSync(resolve(out,'drizzle'),{recursive:true});
writeFileSync(resolve(out,'worker/index.js'),bytes);
copyFileSync('drizzle/0000_attempts.sql',resolve(out,'drizzle/0000_attempts.sql'));
console.log('Private worker bytes',bytes.length,'gzip',gzipSync(bytes).length);
