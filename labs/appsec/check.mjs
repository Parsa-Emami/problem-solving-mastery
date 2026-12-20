import { readFileSync } from 'node:fs';
import { suites,grade,validSettings } from '../../site/data/appsec/suites.mjs';

const [week='all',mode='--reference',file,...extra] = process.argv.slice(2);
const modes = ['--reference','--show','--mine','--config'];
if (!/^(?:[1-8]|all)$/.test(week) || !modes.includes(mode) || (mode === '--config') !== Boolean(file) || extra.length) {
  console.error('Usage: node labs/appsec/check.mjs [1..8|all] [--show|--reference|--mine|--config file.json]');
  process.exit(2);
}
const student = mode === '--mine' ? (await import('./student.mjs')).default : null;
const config = mode === '--config' ? JSON.parse(readFileSync(file,'utf8')) : null;
if (mode === '--config' && (config?.format !== 'orders-v1' || !Array.isArray(config.weeks) || config.weeks.length !== 8)) {
  throw Error('Choose the orders-v1 policy export.');
}
let total = 0,passed = 0;
for (const [i,s] of suites.entries()) {
  if (week !== 'all' && i+1 !== Number(week)) continue;
  console.log('Week '+(i+1)+' · '+s.name+' · '+mode);
  if (mode === '--show') {
    console.log(s.goal);
    console.log(JSON.stringify(s.cases,null,2));
    continue;
  }
  total += s.cases.length;
  if (config && !validSettings(config.weeks[i])) {
    console.error('Missing or invalid choices for week '+(i+1));
    continue;
  }
  if (student && typeof student[i] !== 'function') throw Error('Missing student implementation');
  const result = grade(i,config ? config.weeks[i] : s.reference,student?.[i]);
  passed += result.passed;
  for (const row of result.rows) {
    console.log((row.pass ? 'PASS ' : 'REVIEW ')+row.label);
    if (!row.pass) console.log(JSON.stringify({input:row.input,expected:row.expected,actual:row.actual,why:row.why},null,2));
  }
}
if (total) {
  console.log(passed+'/'+total+' contract checks passed · '+mode);
  if (total !== passed) process.exitCode = 1;
}
