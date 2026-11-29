import { createHash } from 'node:crypto';
import { copyFile,mkdir,readFile,readdir,rm,writeFile } from 'node:fs/promises';
import { dirname,join } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(new URL('../site/',import.meta.url));
const dist = fileURLToPath(new URL('../dist/',import.meta.url));
const filePaths = (await readdir(source,{recursive:true,withFileTypes:true}))
  .filter(entry => entry.isFile()).map(entry => join(entry.parentPath.slice(source.length),entry.name)).sort();
const staticFiles = filePaths.filter(name => name !== 'index.html' && name !== 'data/daily.json');
const bundle = await Promise.all(staticFiles.map(async name => [name,await readFile(join(source,name))]));
const hash = createHash('sha256');
for (const [name,content] of bundle) hash.update(name).update('\0').update(content).update('\0');
const version = hash.digest('hex').slice(0,16);
const prefix = 'assets/'+version;
const rootIndex = await readFile(join(source,'index.html'),'utf8');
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
  copyFile(join(source,'data/daily.json'),join(dist,'data/daily.json')),
  writeFile(join(dist,'release.json'),JSON.stringify({revision:process.env.MASTERY_RELEASE_SHA ?? 'local', assets:prefix})+'\n'),
]);
console.log('Built Mastery Lab · '+version+' · '+bundle.length+' versioned assets');
