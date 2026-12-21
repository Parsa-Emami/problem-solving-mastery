// Cross-check the catalog and print a review queue. Never fetch URLs from a pull request.
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {byArea} from '../site/data/academy/index.mjs';
import {briefs,projects,projectFor,readings,readingKeys,reviewed,projectHref} from '../site/data/reviews/index.mjs';
import {daysBetween,localDate,isDate} from '../site/data/calendar.mjs';
import {reviewHref} from '../site/review-state.mjs';
import {transferHref} from '../site/transfer-state.mjs';
import {origin} from '../site/study-links.mjs';
import {audit} from './course-audit.mjs';

export function reviewAudit(asOf=localDate()){
  if(!isDate(asOf)||!isDate(reviewed)) throw Error('Expected YYYY-MM-DD');
  const keys=audit().map(r=>r.area).sort();
  const projectIds=Object.keys(projects);
  const owners=Object.values(projects).flatMap(p=>p.keys);
  for(const list of [owners,Object.keys(briefs),[...byArea.keys()]]){
    if(list.sort().join('|')!==keys.join('|')) throw Error('Missing or repeated area in reviews');
  }
  const sources=new Set();
  const rows=keys.map(key=>{
    const row=briefs[key],id=projectFor[key],refs=readingKeys(key);
    if(row.length!==7||row.some(v=>!v.trim())||!projects[id]||refs.length!==new Set(refs).size) throw Error('Incomplete review '+key);
    for(const src of refs){
      if(!Object.hasOwn(readings,src)||new URL(readings[src][2]).protocol!=='https:') throw Error('Unknown source '+src);
      sources.add(src);
    }
    return {key,course:origin(key),workshop:byArea.get(key).href,transfer:transferHref(key),review:reviewHref(key),
      title:row[0],project:projectHref(id),refs};
  });
  if(sources.size!==Object.keys(readings).length) throw Error('Orphan source');
  // Anchor the rotation independently of publication dates so updates never reset it.
  const week=Math.floor(daysBetween('2026-12-26',asOf)/7);
  const next=projectIds[((week%projectIds.length)+projectIds.length)%projectIds.length];
  const cases=Object.values(projects).reduce((n,p)=>n+p.tests.length,0);
  return {asOf,reviewed,daysSinceReview:daysBetween(reviewed,asOf),deeperReview:next,priorityAreas:projects[next].keys,
    totals:{areas:rows.length,projects:projectIds.length,cases,readings:sources.size,books:Object.values(readings).filter(r=>r[0]==='Book').length},rows};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) console.log(JSON.stringify(reviewAudit(process.argv[2]),null,2));
