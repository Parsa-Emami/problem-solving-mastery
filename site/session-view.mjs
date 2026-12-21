import {normalizeAnswer} from './transfer-state.mjs';
import { el,field,link,button,choice } from './dom.mjs';
import { panelCard } from './curriculum-ui.mjs';
import { modes,practiceReport,completed,score,rubric } from './engineering-state.mjs';

const status=()=>Object.assign(el('p','','check-response'),{role:'status'});
const external=(label,url)=>Object.assign(link(label,url,'reference-link'),{target:'_blank',rel:'noopener noreferrer'});
const code=text=>el('pre',text,'order-code');
const actions=(...nodes)=>{
  const box=el('div','','utility-actions');
  box.append(...nodes);
  return box;
};
function download(name,content) {
  const url=URL.createObjectURL(new Blob([content],{type:'text/markdown'}));
  const a=link('',url);
  a.download=name;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function select(parent,label,values) {
  const input=field(parent,label,'select');
  for(const v of values) choice(input,v,v);
  return input;
}
function fold(label,...nodes) {
  const details=el('details','','order-fold');
  details.append(el('summary',label),...nodes);
  return details;
}

function writtenCheck(i,store){
  const q=i.quiz;
  const form=el('div','','eng-form eng-quiz written-check');
  const panel=panelCard('Check your reasoning',el('p',q.question),form);
  const input=field(form,'Calculated output','input',{maxLength:512,dir:'ltr',spellcheck:false,autocomplete:'off'});
  const result=status();
  const worked=fold('Review the solution · counts as assistance',code(q.correct),el('p',q.why),
    el('p','Rebuild it on a new case without hints before claiming independent work. Review the implementation separately.'));
  if(i.final) worked.append(el('p','Recompute the result with Node 24 in the lab kit. Change a case in your local copy and explain what changes.'),code('node labs/transfer/finals.mjs '+i.key));
  worked.hidden=true;
  function show(){
    const row=store.value.engineering[i.id];
    if(!row?.latest) return;
    input.value=row.latest.answer;
    worked.hidden=false;
    const pass=row.latest.answer===q.correct;
    result.dataset.correct=String(pass);
    result.textContent=(pass?'Correct · '+q.why:'Review and retry · Trace each change in order. Check the units and output shape.')+
      ' First attempt · '+(row.first.answer===q.correct?'correct':'missed')+' · '+row.first.answer;
  }
  input.oninput=()=>{
    panel.dataset.pending='true';
    result.textContent='Submit the edited answer before recording evidence.';
  };
  const submit=button('Check answer',async()=>{
    const answer=normalizeAnswer(input.value);
    if(answer===null){
      result.textContent='Enter a JSON integer or array of integers. Invalid input is not recorded.';
      return;
    }
    input.disabled=submit.disabled=true;
    try{
      await store.commit(state=>{
        const entry=state.engineering[i.id]??={};
        const pick={answer,at:Date.now()};
        entry.first??=pick;
        entry.latest=pick;
      },'draft');
      panel.dataset.pending='false';
      show();
    } finally {input.disabled=submit.disabled=false;}
  });
  form.append(el('p','Enter an integer or a JSON array such as [2,5]. Use 1 for yes and 0 for no when asked for a bit. Your first valid submission stays on record.','muted'),submit,result,worked);
  show();
  return panel;
}

function quizBox(i,store) {
  if(i.quiz.written) return writtenCheck(i,store);
  const group=el('fieldset','','field-check eng-quiz');
  const q=i.quiz;
  group.append(el('legend',q.question));
  const inputs=q.choices.map((label,n)=>{
    const wrapper=el('label');
    const input=Object.assign(el('input'),{type:'radio',name:'eng-'+i.id,value:String(n)});
    wrapper.append(input,document.createTextNode(label));
    group.append(wrapper);
    return input;
  });
  const result=status();
  const panel=panelCard('Check your reasoning',group);
  function show() {
    const row=store.value.engineering[i.id];
    if (!row?.latest) return;
    inputs[row.latest.answer].checked=true;
    const pass=row.latest.answer===q.correct;
    result.dataset.correct=String(pass);
    result.textContent=(pass?'Correct · ':'Review and retry · ')+q.why+
      ' First attempt · '+(row.first.answer===q.correct?'correct':'missed');
  }
  group.onchange=()=>{panel.dataset.pending='true';result.textContent='Submit this selection to update your result.';};
  const submit=button('Check answer',async()=>{
    const answer=inputs.findIndex(input=>input.checked);
    if (answer<0) {result.textContent='Select an answer first.';return;}
    submit.disabled=true;
    await store.commit(state=>{
      const entry=state.engineering[i.id] ??= {};
      const pick={answer,at:Date.now()};
      entry.first ??= pick;
      entry.latest=pick;
    },'draft');
    panel.dataset.pending='false';
    show();
    submit.disabled=false;
  });
  group.append(submit,result);
  show();
  return panel;
}

function evidence(c,i,store,quiz) {
  const row=store.value.engineering[i.id];
  const box=panelCard(i.gate?'Independent review':'Evidence notebook',el('p',i.output));
  box.classList.add('eng-form');
  const mode=select(box,'Practice mode',modes);
  mode.value=row?.note?.mode ?? modes[0];
  const marks=[];
  if (i.gate) {
    box.append(el('p','Complete prior sessions, pass the check and demonstrate the work independently. Rate each criterion 0 for absent, 15 for partial or 25 for demonstrated. Minimum 80/100.'));
    for(const [k,[name,prompt]] of rubric.entries()) {
      const input=select(box,name,['0','15','25']);
      input.value=String(row?.note?.marks?.[k] ?? 0);
      box.append(el('p',prompt,'muted'));
      marks.push(input);
    }
  }
  const text=field(box,'Evidence and limits','textarea',{rows:5,dir:'auto',maxLength:3000,
    value:row?.note?.text ?? '',placeholder:'Artifact ID · expected and observed result · change · limitation'});
  const result=status();
  const priorOpen=i.gate && c.items.some(p=>p.n<i.n&&!completed(p,store.value.engineering[p.id]));
  if (row?.note) result.textContent=completed(i,row)&&!priorOpen?'Recorded'+(i.gate?' · '+score(row.note)+'/100':''):'Draft or review due';
  async function save(saved) {
    const note={mode:mode.value,text:text.value.trim(),saved,marks:marks.map(x=>Number(x.value)),at:Date.now()};
    if (saved) {
      if (quiz && (quiz.dataset.pending==='true'||store.value.engineering[i.id]?.latest?.answer!==i.quiz.correct)) {
        result.textContent='Pass the reasoning check first.';return;
      }
      if (note.text.length<30) { result.textContent='Include at least 30 characters of evidence.';text.focus();return; }
      if (i.gate) {
        const previous=practiceReport(c,store.value.engineering).pending.find(p=>p.n<i.n);
        if (previous) { result.textContent='Finish '+c.unit.toLowerCase()+' '+previous.n+' first.';return; }
        if (note.mode!==modes[2] || score(note)<80) {
          result.textContent='Use independent evidence and score at least 80/100. Current score '+score(note)+'/100.';return;
        }
      }
    }
    const ok=await store.commit(state=>{(state.engineering[i.id] ??= {}).note=note;},'draft');
    result.textContent=(saved?'Recorded':'Draft saved')+(i.gate?' · '+score(note)+'/100':'')+(ok?'':' · Tab only. Export progress.');
  }
  box.append(el('p','Save before leaving. A draft reopens this session. Practice modes and scores are self-reported. Use synthetic data only.','muted'),
    actions(button('Save draft',()=>save(false)),button('Record evidence',()=>save(true),'button primary')),result);
  return box;
}

function journal(c,state,pending) {
  const lines=['# '+c.title,'Private practice record. Verify evidence before sharing.'];
  for (const i of c.items) {
    const row=state[i.id];
    if(!row) continue;
    lines.push('## '+c.unit+' '+i.n+' · '+i.title,(pending?!pending.includes(i):completed(i,row))?'Recorded':'Open');
    if(row.first && i.quiz?.written) lines.push('First output · '+row.first.answer,'Latest output · '+row.latest.answer);
    else if(row.first && i.quiz) lines.push('First choice · '+i.quiz.choices[row.first.answer],'Latest choice · '+i.quiz.choices[row.latest.answer]);
    if(row.note) {
      lines.push(row.note.mode+' · '+new Date(row.note.at).toISOString());
      if(i.gate) lines.push('Review · '+score(row.note)+'/100');
      lines.push(row.note.text.split(/\r\n?|\n/).map(line=>'    '+line).join('\n'));
    }
  }
  return lines.join('\n\n')+'\n';
}

export {status,external,code,actions,download,select,fold,quizBox,evidence,journal};
