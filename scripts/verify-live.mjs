const [address,revision,mode] = process.argv.slice(2);
if (!address || !/^[0-9a-f]{40}$/.test(revision ?? '') || mode && mode !== '--once') {
  throw Error('Usage: verify-live.mjs <pages-url> <git-revision> [--once]');
}
const base = new URL(address.endsWith('/') ? address : address+'/');
if (base.protocol !== 'https:') throw Error('Pages URL must use HTTPS.');

const limit = mode === '--once' ? 1 : 8;
let failure;
for (let attempt=0; attempt<limit; attempt++) {
  try {
    const manifestURL = new URL('release.json',base);
    manifestURL.searchParams.set('revision',revision+'-'+attempt);
    const response = await fetch(manifestURL,{signal:AbortSignal.timeout(8000)});
    if (!response.ok) throw Error('Manifest returned '+response.status);
    const manifest = await response.json();
    if (manifest.revision !== revision || !/^assets\/[0-9a-f]{16}$/.test(manifest.assets)) throw Error('A previous Pages release is still cached.');
    const files = [manifest.assets+'/styles.css',manifest.assets+'/app.mjs','data/daily.json',
      'ielts.html','challenges.html','security.html',manifest.assets+'/final.html',manifest.assets+'/role-projects/editor.mjs',manifest.assets+'/role-projects/contracts.mjs',
      manifest.assets+'/role-projects/benchmarks.mjs',manifest.assets+'/role-projects/bridge.mjs',manifest.assets+'/role-projects/editor.css',
      manifest.assets+'/security/app.mjs',manifest.assets+'/security/desk.css',manifest.assets+'/ielts/app.mjs',manifest.assets+'/extension/challenges.mjs'];
    const fetched = await Promise.all(files.map(file => fetch(new URL(file,base),{signal:AbortSignal.timeout(8000)})));
    if (fetched.some(file => !file.ok)) throw Error('One or more published assets are unavailable.');
    const daily = await fetched[2].json();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(daily.date)) throw Error('The published daily feed is invalid.');
    console.log('Verified Pages revision '+revision+' · daily feed '+daily.date);
    process.exitCode = 0;
    failure = null;
    break;
  } catch (error) {
    failure = error;
    console.log('Check '+(attempt+1)+': '+error.message);
    if (attempt+1 < limit) await new Promise(resolve => setTimeout(resolve,6000));
  }
}
if (failure) throw failure;
