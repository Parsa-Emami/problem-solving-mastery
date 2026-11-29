import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { addDays, localDate, releaseFor, releaseStart } from '../site/data/calendar.mjs';
import { phases } from '../site/data/curriculum.mjs';
import { baseline } from '../site/data/baseline.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const args = process.argv.slice(2);
const catchUp = args.length === 1 && args[0] === '--catch-up';
const explicit = args.length === 2 && args[0] === '--date';
if (args.length && !catchUp && !explicit) throw Error('Usage: node scripts/publish-daily.mjs [--catch-up | --date YYYY-MM-DD]');
const today = explicit ? args[1] : localDate();
if (!releaseFor(today)) throw Error('Date is before the curriculum starts.');

const feedPath = root + 'site/data/daily.json';
let feed;
try {
  feed = JSON.parse(await readFile(feedPath,'utf8'));
  if (!releaseFor(feed.date)) throw Error('Release feed contains an invalid date.');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
await mkdir(root + 'daily', {recursive:true});

async function publish(date) {
  const exercise = releaseFor(date);
  const title = exercise.week ? `Week ${exercise.week} · Day ${exercise.number}` : 'Transfer practice';
  const details = exercise.questions.map(id => {
    const item = baseline.find(question => question.id === id);
    return `### ${id} · ${item.title}\n\n${item.prompt}\n\n**Deliver** — ${item.evidence}\n\n**Timebox** — ${item.minutes} minutes\n`;
  });
  const content = [
    `# ${date} · ${exercise.title}`,
    `${title} · ${phases[exercise.phase].id} · ${exercise.minutes} min · ${exercise.mode}`,
    '## Exercise', exercise.prompt, '## Deliver', exercise.evidence, '## Method', exercise.method,
    ...details, `[Read: ${exercise.reading.title}](${exercise.reading.url})`,
    '[Training protocol and assessment](../ROADMAP.md)',
  ].join('\n\n') + '\n';
  const archive = 'daily/' + date + '.md';
  try {
    await writeFile(root + archive,content,{flag:'wx'});
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
  console.log(`${date}: ${exercise.id} · ${exercise.title}`);
  return {date, id:exercise.id, title:exercise.title, archive};
}

const first = catchUp && feed && feed.date < today ? addDays(feed.date,1) : catchUp && !feed ? releaseStart : today;
let latest;
for (let date = first; date <= today; date = addDays(date,1)) latest = await publish(date);
if (latest && (!feed || feed.date < latest.date)) await writeFile(feedPath,JSON.stringify(latest,null,2)+'\n');
