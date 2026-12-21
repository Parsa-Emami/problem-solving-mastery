import {el,link,button,field,choice} from './dom.mjs';
import {pageHeading,panelCard,trackHref} from './curriculum-ui.mjs';
import {actions,code,download,fold,status} from './session-view.mjs';
import {isAcademy} from './academy-state.mjs';
import {isCourse} from './field-state.mjs';
import {titles} from './quarter-state.mjs';
import {focusAreas} from './plan-state.mjs';
import {localDate} from './data/calendar.mjs';
import {assignments} from './data/transfer/cases.mjs';
import {exams} from './data/transfer/exams.mjs';
import {attempt,matches,normalizeAnswer,readTransfer,resultFor,transferHref} from './transfer-state.mjs';

const keys=Object.keys(assignments);
const jump=(name,href)=>link(name,href,'button secondary');
const heading=(...args)=>pageHeading('specialization-practice-title',...args);
const catalog=()=>jump('All transfer labs',transferHref());
const json=JSON.stringify;
const stageLabel=['First prediction','Delayed retest'];
const guide='https://github.com/Parsa-Emami/problem-solving-mastery/tree/main/labs/transfer';
export function origin(key){
  if(isAcademy(key)) return '#academy/course/'+key;
  if(isCourse(key)) return '#security/course/'+key;
  if(Object.hasOwn(titles,key)) return '#q1/course/'+key;
  if(key==='network') return '#devops/network';
  return trackHref(key,'practice');
}

function verdict(result){
  if(result.clean) return 'Both first tries correct · marked unaided';
  if(result.retained) return 'Both solved · review first attempts';
  if(result.available) return 'Retest due';
  return result.solved?'Retest opens '+result.due:'First prediction open';
}

export function transferJournal(rows,today){
  const lines=['# Transfer labs','Local observations and self-reported work. Independent reproduction requires a separate reviewer.'];
  for(const key of keys){
    const row=rows[key];
    if(!row) continue;
    lines.push('## '+focusAreas[key],assignments[key].title,verdict(resultFor(key,row,today)));
    [row.initial,row.retest].forEach((record,i)=>{
      if(!record) return;
      for(const part of ['first','latest']){
        const pick=record[part];
        lines.push([stageLabel[i],part,localDate(new Date(pick.at)),matches(key,i,pick)?'correct':'missed',
          pick.independent?'marked unaided':'assisted',pick.answer].join(' · '));
      }
    });
    if(row.note){
      const {independent,artifact,failure,limit,review}=row.note;
      lines.push('Implementation · '+(independent?'marked independent':'assisted or walkthrough'),
        'Reproduce · '+artifact,'Counterexample · '+failure,'Limit · '+limit,'Review · '+(review||'No reviewer notes'));
    }
  }
  return lines.join('\n\n')+'\n';
}

function directory(root,store,today){
  const rows=store.value.transfer;
  const states=new Map(keys.map(key=>[key,resultFor(key,rows[key],today)]));
  const count=k=>[...states.values()].filter(r=>r[k]).length;
  root.append(heading('Transfer labs',count('solved')+' of '+keys.length+' initial checks solved · '+count('retained')+
    ' of '+keys.length+' retests solved · '+count('clean')+' of '+keys.length+' pairs correct on the first try and marked unaided',
    jump('Academy courses','#academy/practice')),
    panelCard('Can you solve a changed case?',
      el('p','Predict an output without choices. Build your own solution, then repeat with a different input seven calendar days after the first correct result. Retests follow Tehran dates. Your first answer stays visible after retries.'),
      el('p','Checks grade outputs only. Implementation, explanation and review are separate evidence. These private exercises do not establish a percentile.'),
      actions(jump('Local lab guide',guide),jump('Backup and restore','#academy/progress'),button('Download transfer journal',()=>download('transfer-labs.md',transferJournal(store.value.transfer,localDate()))))));
  const filters=el('div','','eng-form');
  const search=field(filters,'Find a transfer lab','input',{type:'search',placeholder:'Try Backend, DevOps or authority'});
  const filter=field(filters,'Show progress','select');
  for(const name of ['All areas','Retest due','Initial unsolved','Missing project evidence']) choice(filter,name,name);
  const note=status();
  const list=el('div','','eng-list transfer-list');
  function refresh(){
    list.replaceChildren();
    for(const [index,key] of keys.entries()){
      const label=focusAreas[key],task=assignments[key],r=states.get(key);
      if(!(key+' '+label+' '+task.title+' '+task.contract).toLowerCase().includes(search.value.trim().toLowerCase())) continue;
      if([false,!r.available||r.retained,r.solved,!!rows[key]?.note][filter.selectedIndex]) continue;
      const a=link('',transferHref(key)),body=el('div');
      body.append(el('strong',label),el('div',task.title),el('small',verdict(r)+(rows[key]?.note?' · Notes saved':'')));
      a.dataset.complete=String(r.retained);
      a.append(el('span',String(index+1)),body,el('span','→'));
      list.append(a);
    }
    note.textContent=list.childElementCount+' of '+keys.length+' areas shown';
  }
  filter.onchange=search.oninput=refresh;
  refresh();
  root.append(filters,note,list);
}

function assistance(box,label){
  const input=field(box,label,'select');
  choice(input,'assisted','Assisted or used a reference');
  choice(input,'solo','Independent without hints');
  return input;
}

function checkPanel(key,store){
  const task=assignments[key];
  const box=panelCard('Output checks');
  box.classList.add('eng-form','transfer-check');
  const notice=status();
  function draw(){
    const row=store.value.transfer[key],report=resultFor(key,row,localDate());
    box.replaceChildren(el('h2','Output checks'),el('p',verdict(report)));
    for(const [stage,record] of [row?.initial,row?.retest].entries()){
      if(!record) continue;
      const summary=(label,pick)=>label+' · '+(matches(key,stage,pick)?'correct':'missed')+
        ' · '+(pick.independent?'marked unaided':'assisted')+' · '+pick.answer;
      box.append(el('h3',stageLabel[stage]),code(summary('First',record.first)+'\n'+summary('Latest',record.latest)));
    }
    box.append(notice);
    if(report.retained){
      box.append(el('p',task.why),el('p','Ask a reviewer for a third case with a changed assumption. Save the result under project evidence.'));
      return;
    }
    if(report.solved&&!report.available){
      box.append(el('p','The next input opens on '+report.due+' in Tehran. Return to this lab on that date or choose this area in Weekly planner.'));
      return;
    }
    const stage=report.solved?1:0;
    box.append(el('h3',stageLabel[stage]+' · Input'),code(json(exams[key][stage][0])),
      el('p','Return a JSON integer or array of integers as specified. Only submitted answers are recorded. An incorrect first attempt stays on file.'));
    const answer=field(box,'Your output in JSON','input',{maxLength:512,dir:'ltr',spellcheck:false,autocomplete:'off'});
    const mode=assistance(box,'Prediction mode');
    const submit=button('Check prediction',async()=>{
      if(normalizeAnswer(answer.value)===null){
        notice.textContent='Use a JSON integer or an array of integers. Invalid formatting does not count as an attempt.';
        answer.focus();
        return;
      }
      submit.disabled=true;
      let changed;
      const saved=await store.commit(state=>{
        changed=attempt(state,key,stage,answer.value,mode.value==='solo');
      },'draft');
      const entry=store.value.transfer[key]?.[stage?'retest':'initial'];
      notice.textContent=(!changed?'Progress changed. Review the current stage.':matches(key,stage,entry?.latest)?
        'Correct output. The project still needs its own evidence.':'Output differs. Trace one boundary case and retry.')+
        (saved?'':' Tab only. Export a backup.');
      draw();
      notice.tabIndex=-1;
      notice.focus();
    },'button primary');
    box.append(submit);
  }
  draw();
  return box;
}

function evidencePanel(key,store){
  const note=store.value.transfer[key]?.note;
  const box=panelCard('Project evidence',el('p','Use synthetic data only. Write at least eight characters in each required field. Keep secrets, names and private links out of your notes.'));
  box.classList.add('eng-form');
  const mode=assistance(box,'Implementation mode');
  if(note?.independent) mode.value='solo';
  const inputs={};
  for(const [k,label] of Object.entries({artifact:'Revision, command and observed result',failure:'A failing case and what changed',
    limit:'Trade-off and untested limit',review:'Reviewer feedback and follow-up (optional)'})){
    inputs[k]=field(box,label,'textarea',{value:note?.[k]??'',rows:3,dir:'auto',maxLength:700});
  }
  const notice=status();
  if(note) notice.textContent='Notes saved · '+localDate(new Date(note.at));
  box.append(button('Save project evidence',async()=>{
    const data={at:Date.now(),independent:mode.value==='solo'};
    for(const [k,input] of Object.entries(inputs)){
      data[k]=input.value.trim();
      if(k!=='review'&&data[k].length<8){
        notice.textContent='Add at least eight characters to each required field.';
        input.focus();
        return;
      }
    }
    const saved=await store.commit(state=>{
      state.transfer=readTransfer(state.transfer,{[key]:{note:data}});
    },'draft');
    notice.textContent=saved?'Notes saved. Self-reported evidence stays separate from checked answers.':'Notes kept in this tab. Export a backup.';
  }),notice);
  return box;
}

export function drawTransfer(root,route,store,today){
  const key=route.split('/')[1];
  if(!Object.hasOwn(assignments,key)||route!=='transfer/'+key) return directory(root,store,today);
  const task=assignments[key];
  root.append(heading(task.title,focusAreas[key]+' · Transfer lab',catalog(),jump('Return to course',origin(key))),
    panelCard('Contract',el('p',task.contract),el('p','Use fictional records only. Start without examples if you want to mark your prediction unaided.'),
      fold('Four practice examples · input → output',...task.examples.map(([x,y])=>code(json(x)+' → '+json(y))))),
    checkPanel(key,store),
    panelCard('Implement and defend',el('p',task.project),
      el('p','Download the lab kit from Weekly planner. Edit your function in labs/transfer/student.mjs. Use Node 24 from the extracted folder.'),
      code('node labs/transfer/check.mjs '+key+' --show\nnode labs/transfer/check.mjs '+key+' --mine'),
      actions(jump('Run and review the labs',guide)),
      fold('Reasoning guide · counts as assistance',el('p',task.why))),
    evidencePanel(key,store),actions(catalog(),jump('Return to course',origin(key)),jump('Backup and restore','#academy/progress')));
}
