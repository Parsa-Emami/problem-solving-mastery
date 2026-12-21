import {briefs} from './briefs.mjs';
import {readings,reviewed} from './reading.mjs';
import {projects,projectFor} from './projects.mjs';
export {briefs,readings,reviewed,projects,projectFor};

export const purpose='Choose one area. Ship an artifact, invite a challenge and revisit the outcome after 30 days. Course scores and these self-reports cannot establish rank, certification or job level.';
export const standard=[
  ['Rebuild','From a clean checkout, reproduce the result with inputs, revision and commands. Record every hint or AI intervention.'],
  ['Defend','Explain the invariant, a rejected alternative, who could be harmed and what would make you stop. Ask a peer to supply a new constraint without sharing your solution.'],
  ['Measure','Declare the population, baseline, unit, window and adverse signal before the change. Keep failures and exclusions visible. A local replay establishes behavior only for that fixture.'],
  ['Follow through','Check a later sample, adoption and maintenance burden. A credible negative result can justify reversal. Repeat on another project with a different reviewer before generalizing.'],
];
export const projectHref=id=>'#academy/project/'+id;
export const projectCommands=id=>[
  ...['--show','--mine','--reference'].map(flag=>'node labs/reviews/check.mjs '+id+' '+flag),
  'node labs/reviews/practice.mjs '+id+' 42 --show',
  'node labs/reviews/practice.mjs '+id+' 42 --mine 100',
].join('\n');
export const readingKeys=key=>briefs[key][1].split(' ');
export const readingNote='Each exercise includes the inputs and rules needed to start. Use the reading prompts to test an assumption. If a book requires purchase, use the linked overview and an open source listed alongside it.';
export function reviewBook(){
  const lines=['## Professional reviews · '+reviewed,purpose,...standard.map(([t,p])=>'**'+t+'** · '+p),
    'Keep notes locally. Record context, assistance, artifact, measurement, decision and limits. Separate your rehearsal from a peer challenge, response and later observation. Use only synthetic or approved, anonymized evidence.',readingNote];
  for(const [id,p] of Object.entries(projects)){
    lines.push('### '+p.title,p.problem,p.delivery,p.contract,'~~~sh\n'+projectCommands(id)+'\n~~~');
    for(const [input,expected,why] of p.tests){
      lines.push('Input · `'+JSON.stringify(input)+'`','<details><summary>After your prediction</summary>\n\n`'+JSON.stringify(expected)+'` · '+why+'\n\n</details>');
    }
    lines.push('**Stretch assignment** · '+p.extension);
    for(const key of p.keys){
      const [title,,rule,task,example,challenge,follow]=briefs[key];
      lines.push('#### '+key+' · '+title,rule,task,'<details><summary>Worked example</summary>\n\n'+example+'\n\n</details>',
        '**Independent challenge** · '+challenge,'**After 30 days** · '+follow);
      for(const src of readingKeys(key)){
        const [kind,name,url,edition,action]=readings[src];
        lines.push('- '+kind+' · ['+name+']('+url+') · '+edition+'. '+action);
      }
    }
  }
  return lines;
}
