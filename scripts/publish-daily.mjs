import { randomUUID } from 'node:crypto';
import { link,mkdir,readFile,readdir,rename,unlink,writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { addDays,localDate,releaseFor,releaseStart } from '../site/data/calendar.mjs';
import { phases } from '../site/data/curriculum.mjs';
import { baseline } from '../site/data/baseline.mjs';

const root = fileURLToPath(new URL('../',import.meta.url));
const args = process.argv.slice(2);
const catchUp = args[0] === '--catch-up';
const dateArgs = catchUp ? args.slice(1) : args;
const explicit = dateArgs.length === 2 && dateArgs[0] === '--date';
if (dateArgs.length && !explicit) throw Error('Usage: node scripts/publish-daily.mjs [--catch-up] [--date YYYY-MM-DD]');
const today = explicit ? dateArgs[1] : localDate();
const current = releaseFor(today);
if (!current) throw Error('Date is before the curriculum starts.');

const feedPath = root+'site/data/daily.json';
let feed;
try {
  feed = JSON.parse(await readFile(feedPath,'utf8'));
  if (releaseFor(feed.date)?.id !== feed.id || feed.archive !== 'daily/'+feed.date+'.md') throw Error('Release feed contains invalid metadata.');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

async function atomic(path,content,replace) {
  const stage = path+'.'+randomUUID()+'.tmp';
  try {
    await writeFile(stage,content,{flag:'wx'});
    if (replace) await rename(stage,path);
    else await link(stage,path);
    return true;
  } catch (error) {
    if (replace || error.code !== 'EEXIST') throw error;
    return false;
  } finally {
    await unlink(stage).catch(error => { if (error.code !== 'ENOENT') throw error; });
  }
}

async function publish(exercise) {
  const title = exercise.week ? 'Week '+exercise.week+' · Day '+exercise.number : 'Transfer practice';
  const details = exercise.questions.map(id => {
    const item = baseline.find(question => question.id === id);
    return `### ${id} · ${item.title}\n\n${item.prompt}\n\n**Deliver** — ${item.evidence}\n\n**Timebox** — ${item.minutes} minutes\n`;
  });
  const content = [
    `# ${exercise.date} · ${exercise.title}`,
    `${title} · ${phases[exercise.phase].id} · ${exercise.minutes} min · ${exercise.mode}`,
    '## Exercise',exercise.prompt,'## Deliver',exercise.evidence,'## Method',exercise.method,
    ...details,`[Read: ${exercise.reading.title}](${exercise.reading.url})`,
    '[Training protocol and assessment](../ROADMAP.md)',
  ].join('\n\n')+'\n';
  const saved = await atomic(root+'daily/'+exercise.date+'.md',content,false);
  if (saved) console.log(exercise.date+': '+exercise.title);
}

await mkdir(root+'daily',{recursive:true});
const archived = new Set(await readdir(root+'daily'));
for (let date=catchUp ? releaseStart : today; date<=today; date=addDays(date,1)) {
  if (!archived.has(date+'.md')) await publish(releaseFor(date));
}
if (!feed || feed.date < today) {
  await atomic(feedPath,JSON.stringify({date:today,id:current.id,title:current.title,archive:'daily/'+today+'.md'},null,2)+'\n',true);
}
