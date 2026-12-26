// Private host build only. The static Pages build has no dependency on this directory.
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,realpathSync} from 'node:fs';
import {resolve,relative} from 'node:path';
import {execFileSync} from 'node:child_process';
import {gzipSync} from 'node:zlib';
import {build} from 'esbuild';
import {validateExam} from './grade.mjs';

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
const assets={'/practice40.json':['application/json',JSON.stringify(catalog)]};
for(const [name,type] of Object.entries({
  'studio.html':'text/html','studio.mjs':'text/javascript','studio.css':'text/css',
  'data/workshop/studio/courses.json':'application/json'
})){
  const body=read('../site/'+name).replace('<html lang="fa" dir="rtl">','<html lang="fa" dir="rtl" data-hosted>');
  assets['/'+name]=[type,body];
}
assets['/']=assets['/studio.html'];
const result=await build({
  stdin:{resolveDir:resolve('.'),contents:[
    'import {createJS} from "./javascript.mjs";',
    'import {runPy} from "./python/runtime.mjs";',
    'import {createService} from "./api.mjs";',
    'const assets='+JSON.stringify(assets)+';',
    'const catalog=JSON.parse(assets["/practice40.json"][1]);',
    'const exam=JSON.parse('+JSON.stringify(JSON.stringify(exam))+');',
    'export default createService({assets,catalog,exam,interpreters:{js:createJS,py:()=>runPy}});'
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
