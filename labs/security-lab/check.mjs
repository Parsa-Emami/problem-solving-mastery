import {isDeepStrictEqual} from 'node:util';
import {pathToFileURL} from 'node:url';
import {drills} from '../../site/security/drills.mjs';

export function grade(drill, solve) {
  return drill.cases.map(({input, expected, reason}, index) => {
    const data = structuredClone(input);
    const result = {number:index+1, input, expected, reason};
    try {
      const actual = solve(data);
      const changed = !isDeepStrictEqual(input, data);
      return {...result, actual, changed, pass:!changed && actual === expected};
    } catch (error) {
      return {...result, error:String(error), pass:false};
    }
  });
}

async function main(args) {
  const modes = ['--show', '--reference', '--mine', '--student'];
  const [role = 'all', mode = '--mine'] = args.length === 1 && modes.includes(args[0]) ? ['all', args[0]] : args;
  if (args.length > 2 || !modes.includes(mode) || (role !== 'all' && !Object.hasOwn(drills, role))) {
    console.error('node labs/security-lab/check.mjs <all|' + Object.keys(drills).join('|') + '> [--show|--mine|--student|--reference]');
    return 2;
  }
  const student = mode === '--mine' || mode === '--student' ? await import('./student.mjs') : null;
  let count = 0, passed = 0;
  for (const id of role === 'all' ? Object.keys(drills) : [role]) {
    const drill = drills[id];
    console.log(id, drill.title);
    if (mode === '--show') {
      console.log(drill.task);
      console.log('Sample', JSON.stringify(drill.sample));
      for (const row of drill.cases) console.log(JSON.stringify(row.input), '→', row.expected, '·', row.reason);
      continue;
    }
    const results = grade(drill, student ? student[id] : drill.run);
    const failed = results.filter(row => !row.pass);
    count += results.length;
    passed += results.length - failed.length;
    for (const row of failed) {
      console.log('FAIL', id, '#' + row.number, JSON.stringify(row.input));
      console.log('Expected', row.expected, '· observed', row.error ?? row.actual);
      if (row.changed) console.log('Input changed. Return a decision without modifying the input.');
      console.log(row.reason);
    }
    console.log(id, (results.length - failed.length) + '/' + results.length);
  }
  if (mode !== '--show') console.log(mode, passed + '/' + count);
  return passed === count ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main(process.argv.slice(2));
}
