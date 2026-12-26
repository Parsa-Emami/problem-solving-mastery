import {el,button,field,choice} from '../dom.mjs';
import {panelCard} from '../curriculum-ui.mjs';
import {actions,code,external,fold,status,download} from '../session-view.mjs';

const p=text=>el('p',text);
const repo='https://github.com/Parsa-Emami/problem-solving-mastery/blob/main/labs/finals/';
const [rubric,...groups]=await Promise.all(['rubric','assurance','delivery','platform'].map(async name=>{
  const r=await fetch(new URL('../data/workshop/finals/'+name+'.json',import.meta.url));
  if(!r.ok)throw Error('Missing capstone material');
  return r.json();
}));
export const finals=Object.assign({},...groups);
const resources=()=>actions(external('راهنمای فارسی پروژهٔ نهایی',repo+'README.md'),
  external('برنامهٔ عملی مدیریت تیم',repo+'leadership-fa.md'),external('راهنمای زیرساخت و بازیابی',repo+'production-fa.md'));
const standard='Top 1% is a training target. Two independent reviewers assess the same revision. Use the lower level in each dimension. Require at least 95/100, all five gates and no unresolved objections. This exercise cannot establish a global percentile.';
export function finalIntro(){
  return fold('40 final projects · team and production practice',
    p('Find a project by title or course. Section 5 gives the acceptance metric, release incident and oral defense. Download the kit and follow the setup guide before running anything.'),
    code('python3 labs/finals/run.py --list'),resources(),p(standard));
}

export function finalPanel(id){
  const item=finals[id];
  const rows=[['Deliverable',item.deliverable],['Acceptance metric',item.metric],['Team handoff',item.handoff],
    ['Incident',item.incident],['Rollback and recovery',item.rollback],['Oral defense',item.defense]];
  const form=el('div','','eng-form');
  const levels=['No evidence','Claim only','Baseline','Reproduced','Independent transfer'];
  const fields=Object.values(rubric).map(([name,...anchors])=>{
    form.append(el('h3',name),...anchors.map((line,i)=>p((i+2)+' · '+line)));
    const select=field(form,'Practice level · '+name,'select');
    levels.forEach((v,i)=>choice(select,String(i),i+' · '+v));
    return select;
  });
  const message=status();
  function update(){
    const score=fields.reduce((n,f)=>n+Number(f.value)*5,0);
    message.textContent='Practice estimate · '+score+'/100. '+(score>=95?'Prepare for independent review.':'Improve the weakest dimension first.')+' No credit recorded.';
  }
  form.addEventListener('change',update);
  update();
  form.append(message);
  const command='python3 labs/finals/run.py '+id+' --report tests.json';
  const save=button('Download final brief',()=>download('final-'+id+'.md',[
    '# '+item.title+' · '+id,item.mission,...rows.flatMap(([label,text])=>['## '+label,text]),command,
    '## Private team review',standard,...Object.values(rubric).flatMap(([name,...anchors],i)=>
      ['### '+name+' · practice level '+fields[i].value, ...anchors.map((x,n)=>(n+2)+' · '+x)]),
    '## Working notes','Scope and cost ·','Prediction and observed result ·','Release and stop decision ·',
    'Review objections and response ·','Day 7 challenge ·','Day 30 independent replay ·',repo+'README.md'
  ].join('\n\n')));
  return panelCard('5 · Final project',el('h3',item.title),p(item.mission),
    ...rows.flatMap(([label,text])=>[el('h3',label),p(text)]),
    p('Use synthetic inputs in an isolated copy. Save your diff, test report and recovery evidence. The command checks this implementation. Your team must assess the deliverable separately.'),
    code(command),actions(save),resources(),
    fold('Top 1% target · practice rubric',p(standard),p('Choose the highest level whose evidence you can show. Levels build on one another. Download the brief to keep these estimates before leaving.'),form));
}
