import {el,link,button,field,check} from './dom.mjs';
import {pageHeading,panelCard} from './curriculum-ui.mjs';
import {actions,code,download,external,fold,select,status} from './session-view.mjs';
import {byArea} from './data/academy/index.mjs';
import {localDate} from './data/calendar.mjs';
import {focusAreas} from './plan-state.mjs';
import {resultFor,transferHref,normalizeAnswer} from './transfer-state.mjs';
import {reviewHref,readReviews,helpKinds,evidenceKinds,reviewKinds,evidenceSummary,dueFollow,followDate} from './review-state.mjs';
import {briefs,projects,projectFor,projectHref,projectCommands,readingKeys,readings,reviewed,purpose,standard,readingNote} from './data/reviews/index.mjs';

const guide='https://github.com/Parsa-Emami/problem-solving-mastery/blob/main/docs/professional-reviews.md';
const jump=(name,href,primary=false)=>link(name,href,'button '+(primary?'primary':'secondary'));
const heading=(...args)=>pageHeading('specialization-practice-title',...args);
const back=()=>jump('All professional reviews',reviewHref());
const areas=Object.keys(briefs);
const textFields={
  base:{artifact:'Artifact and steps to reproduce',measure:'Baseline, units, window and result',decision:'Decision, alternative and stop condition',limit:'Limit or missing evidence'},
  peer:{challenge:'Changed constraint or objection',response:'Your revision and what it changed'},
  follow:{observation:'Later sample and comparison',impact:'Adoption, adverse effects and next decision'},
};

function exportNotes(store){
  const lines=['# Private professional reviews','Self-reported evidence. Check for confidential material before sharing.'];
  for(const key of areas){
    const row=store.value.professional[key];
    if(!row) continue;
    lines.push('## '+focusAreas[key]+' · '+briefs[key][0],evidenceSummary(row,localDate()));
    for(const [stage,labels] of Object.entries(textFields)){
      const item=row[stage];
      if(!item) continue;
      lines.push('### '+(item.kind??'Follow-up')+' · '+localDate(new Date(item.at)));
      for(const [name,label] of Object.entries(labels)){
        lines.push(label,item[name].split(/\r\n?|\n/).map(line=>'    '+line).join('\n'));
      }
    }
  }
  download('professional-reviews.md',lines.join('\n\n')+'\n');
}
const exportButton=store=>button('Download private notes',()=>exportNotes(store));

function reviewList(keys,records,today){
  const list=el('div','','eng-list review-list');
  for(const key of keys){
    const row=records[key];
    const a=link('',reviewHref(key));
    const copy=el('div');
    copy.append(el('small',focusAreas[key]),el('strong',briefs[key][0]),el('small',evidenceSummary(row,today)));
    if(dueFollow(row,today)) a.dataset.due='true';
    a.append(copy,Object.assign(el('span','→'),{ariaHidden:'true'}));
    list.append(a);
  }
  return list;
}

function directory(root,store,today){
  const records=store.value.professional;
  const count=fn=>areas.filter(key=>fn(records[key])).length;
  const totals=el('div','','eng-trace');
  for(const [label,n] of [['Baselines',count(r=>r?.base)],['Reported peer input',count(r=>r?.peer&&r.peer.kind!==reviewKinds[0])],
      ['Follow-ups due',count(r=>dueFollow(r,today))],['Follow-ups recorded',count(r=>r?.follow)]]){
    const item=el('div');
    item.append(el('strong',String(n)),el('span',label));
    totals.append(item);
  }
  const filters=el('div','','eng-grid');
  const search=field(filters,'Find a review or reading','input',{type:'search',placeholder:'Cloud, Principal, METR…'});
  const scope=select(filters,'Evidence stage',['All areas','No baseline','Awaiting peer input','Follow-up due','Follow-up recorded']);
  const result=status(),body=el('div');
  const panels=el('div','','q-cards review-projects');
  function filter(){
    const needle=search.value.trim().toLowerCase();
    const filtered=areas.filter(key=>{
      const row=records[key];
      const match=[true,!row,row&&(!row.peer||row.peer.kind===reviewKinds[0]),dueFollow(row,today),row?.follow][scope.selectedIndex];
      return match&&[key,focusAreas[key],briefs[key][0],projects[projectFor[key]].title,...readingKeys(key).map(id=>readings[id][1])].join(' ').toLowerCase().includes(needle);
    });
    result.textContent=filtered.length?filtered.length+' areas · Choose a brief to see its project and readings.':'No matches. Change the search or evidence stage.';
    body.replaceChildren(reviewList(filtered,records,today));
  }
  search.oninput=scope.onchange=filter;
  filter();
  for(const [id,p] of Object.entries(projects)){
    const card=link('',projectHref(id),'card q-course');
    card.append(el('span',id.toUpperCase()),el('h3',p.title),el('p',p.keys.map(k=>focusAreas[k].split(' · ')[0]).join(' / ')),
      el('strong',p.tests.length+' cases · Open project →'));
    panels.append(card);
  }
  root.append(heading('Professional reviews',purpose,jump('Course list','#academy/practice'),exportButton(store)),totals,
    fold('How to use the evidence',...standard.flatMap(([label,text])=>[el('h2',label),el('p',text)]),external('Field guide and sources',guide)),
    el('h2','Integrated projects'),panels,panelCard('Explore the reviews',filters,result,body));
}

function project(root,id,store,today){
  const p=projects[id];
  const form=el('div','','eng-form review-case');
  const cases=select(form,'Project case',p.tests.map((_,i)=>'Case '+(i+1)));
  const input=code('');
  form.append(input);
  const answer=field(form,'Predict the output as JSON','input',{maxLength:512,dir:'ltr',spellcheck:false,autocomplete:'off'});
  const message=status();
  function reset(){
    input.textContent=JSON.stringify(p.tests[cases.selectedIndex][0]);
    answer.value='';
    message.textContent='Try a JSON array, for example [0,[1,2],3]. Practice here is unscored.';
    delete message.dataset.correct;
  }
  function show(reveal){
    const [,expected,why]=p.tests[cases.selectedIndex];
    const value=normalizeAnswer(answer.value);
    delete message.dataset.correct;
    if(!reveal&&value===null){
      message.textContent='Use a JSON integer or array of integers.';
      return;
    }
    const correct=value===JSON.stringify(expected);
    if(!reveal) message.dataset.correct=String(correct);
    message.textContent=reveal?'Example · '+JSON.stringify(expected)+' · '+why:
      correct?'Correct · '+why:'Try again. Check ordering, units and boundary rules in the contract.';
  }
  cases.onchange=reset;
  answer.oninput=()=>{message.textContent='Check your prediction.';delete message.dataset.correct;};
  reset();
  form.append(actions(button('Check prediction',()=>show(false),'button primary'),button('Reveal example',()=>show(true))),message);
  root.append(heading(p.title,p.problem,back()),panelCard('Portfolio deliverable',el('p',p.delivery)),
    panelCard('Output contract',el('p',p.contract),form),
    panelCard('Implement the decision',el('p','Extract the lab kit from Weekly planner. Use Node 24. Edit labs/reviews/student.mjs and test your work before consulting the reference. For a fresh challenge, replace 42 with a seed supplied by a peer. The last command checks 100 successive seeds.'),
      code(projectCommands(id)),el('h3','Change the constraints'),el('p',p.extension),external('Project lab guide',guide.replace('docs/professional-reviews.md','labs/reviews/README.md'))),
    panelCard('Review the project from five angles',reviewList(p.keys,store.value.professional,today)));
}

function evidence(key,store,today){
  const card=panelCard('Evidence journal',el('p','Keep only anonymized information you may store. Saved entries live in this browser and its backups. A self-report cannot verify another person’s review. Export your notes before replacing an experiment.'));
  const stages=el('div','','review-stages'),notice=status();
  notice.tabIndex=-1;
  function paint(day){
    const row=store.value.professional[key];
    const summary=el('strong',evidenceSummary(row,day));
    function editor(stage,label){
      const previous=row?.[stage];
      const panel=el('div','','eng-form');
      const fields={};
      const kind=stage==='base'?select(panel,'Context',evidenceKinds):stage==='peer'?select(panel,'Reviewer involvement',reviewKinds):null;
      const help=stage==='base'?select(panel,'Assistance',helpKinds):null;
      if(previous&&kind) kind.value=previous.kind;
      if(previous&&help) help.value=previous.help;
      for(const [name,title] of Object.entries(textFields[stage])){
        fields[name]=field(panel,title,'textarea',{rows:3,maxLength:700,value:previous?.[name]??''});
      }
      const replace=stage==='base'&&previous?check(panel,'Replace this baseline, discard its review and restart the 30 days',false):null;
      const result=status();
      const save=button(label,async()=>{
        if(replace&&!replace.checked){
          result.textContent='Confirm replacement to start a new experiment.';
          return;
        }
        const item={};
        for(const [name,input] of Object.entries(fields)){
          item[name]=input.value.trim();
          if(item[name].length<8){
            result.textContent='Write at least 8 characters in each field.';
            input.focus();
            return;
          }
        }
        if(help) item.help=help.value;
        if(kind) item.kind=kind.value;
        if(stage!=='base') item.parent=row.base.at;
        save.disabled=true;
        let done=false;
        try{
          const persisted=await store.commit(state=>{
            const current=state.professional[key];
            if(JSON.stringify(current)!==JSON.stringify(row)) return;
            item.at=Math.max(Date.now(),(previous?.at??0)+1);
            const next=readReviews({[key]:{...current,[stage]:item}})[key];
            if(next?.[stage]?.at!==item.at) return;
            state.professional[key]=next;
            done=true;
          },'draft');
          if(!done){
            result.textContent='The record or the eligible day changed. Copy your edits and reload before saving.';
            return;
          }
          paint(localDate());
          notice.textContent=persisted?'Saved in this browser. Export a backup to keep a copy.':'Saved in this tab only. Export before closing.';
          notice.focus();
        }finally{save.disabled=false;}
      },'button primary');
      panel.append(save,result);
      return panel;
    }
    const base=editor('base',row?'Replace baseline':'Save baseline');
    stages.replaceChildren(summary,row?fold('Read or replace baseline · '+localDate(new Date(row.base.at)),base):base);
    if(!row) return;
    const peer=editor('peer','Save challenge');
    stages.append(el('h3','Challenge and response'),row.peer?fold('Read or edit challenge',peer):peer);
    stages.append(el('h3','30-day follow-up'));
    if(row.follow||dueFollow(row,day)){
      const follow=editor('follow','Save follow-up');
      stages.append(row.follow?fold('Read or edit follow-up',follow):follow);
    }else stages.append(el('p','Come back on '+followDate(row.base)+' or later (Tehran time). Recheck the outcome with a later sample.','muted'));
  }
  paint(today);
  card.append(notice,stages,actions(exportButton(store),jump('Backup and restore','#academy/progress')));
  return card;
}

function brief(root,key,store,today){
  const [title,,rule,task,example,challenge,follow]=briefs[key];
  const id=projectFor[key],course=byArea.get(key);
  const transfer=resultFor(key,store.value.transfer[key],today);
  const checkIn=transfer.clean?'Both transfer answers correct on first attempt and marked unaided.':transfer.retained?'Both transfer cases solved with a retry or help.':'The transfer pair is still open.';
  const reading=panelCard('Reading assignments · '+reviewed,el('p',readingNote,'muted'));
  for(const src of readingKeys(key)){
    const [kind,name,url,edition,action]=readings[src];
    const box=el('section','','review-reading');
    box.append(el('h3',kind+' · '+edition),external(name,url),el('p',action));
    reading.append(box);
  }
  root.append(heading(title,focusAreas[key]+' · Professional review',back(),jump('Course outline',course.href)),
    panelCard('Before you build',el('p',rule),el('p',checkIn,'muted'),actions(jump('Transfer lab',transferHref(key)),jump(projects[id].title,projectHref(id),true))),
    panelCard('Independent assignment',el('p',task),fold('Worked example · mark your attempt assisted if used',el('p',example)),
      el('h3','Ask a reviewer'),el('p',challenge),el('h3','After 30 days'),el('p',follow)),
    reading,evidence(key,store,today),actions(back(),jump('Integrated project',projectHref(id))));
}

export function drawReviews(root,route,store,today){
  const [type,id,...extra]=route.split('/');
  if(!extra.length&&type==='review'&&byArea.has(id)) return brief(root,id,store,today);
  if(!extra.length&&type==='project'&&Object.hasOwn(projects,id)) return project(root,id,store,today);
  directory(root,store,today);
}
