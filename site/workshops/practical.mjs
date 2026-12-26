import {el,button,field,choice,link} from '../dom.mjs';
import {panelCard as card} from '../curriculum-ui.mjs';
import {actions,code,external,fold,status,download} from '../session-view.mjs';
import {audit,getSuite,ids,matches} from '../data/workshop/engine/registry.mjs';
import {stretch} from '../data/workshop/engine/stretch.mjs';
import {finalIntro} from './finals.mjs';
export {finals,finalPanel} from './finals.mjs';
export {fieldwork} from '../data/workshop/fieldwork.mjs';

const projects=await fetch(new URL('../data/workshop/projects.json',import.meta.url)).then(r=>{
  if(!r.ok)throw Error('Project catalog unavailable');
  return r.json();
});
const projectGuide=file=>external(file==='README'?'راهنمای پروژه‌های اجرایی':'Open project guide',
  'https://github.com/Parsa-Emami/problem-solving-mastery/blob/main/labs/projects/'+file+'.md');
const p=text=>el('p',text);
const pretty=value=>JSON.stringify(value,null,2);
const kit=()=>Object.assign(link('Download offline lab kit',new URL('../lab-kit.zip',import.meta.url).href,'button secondary'),{download:'lab-kit.zip'});
const guide=()=>external('راهنمای فارسی اجرای تمرین‌ها','https://github.com/Parsa-Emami/problem-solving-mastery/blob/main/labs/fieldwork/README.md');

export function fieldReport(){
  const result=status(),report=el('div');
  const run=button('Run all 40 suites',()=>{
    const rows=ids.map(audit);
    const total=rows.reduce((sum,x)=>sum+x.correct.total,0);
    const pass=rows.reduce((sum,x)=>sum+x.correct.passed,0);
    const detected=rows.filter(x=>x.ok).length;
    result.textContent=pass+' of '+total+' reference checks passed · '+detected+' of '+ids.length+' seeded faults detected.';
    const lines=rows.map(({id,correct,faulty,ok})=>[
      ok?'PASS':'FAIL',id,correct.passed+'/'+correct.total,'first difference',faulty.first?.label??'none'
    ].join(' · '));
    report.replaceChildren(fold('Results by area',code(lines.join('\n'))),
      button('Save reference report',()=>download('fieldwork-report.md',
        ['# Fieldwork · reference only',new Date().toISOString(),result.textContent,...lines].join('\n\n'))));
  },'button primary');
  return card('Check the workshop',p('Each suite runs a reference function and a version with one deliberate defect. This tests the examples. Your own results and peer reviews stay separate.'),
    actions(run,kit(),guide()),result,report,finalIntro(),
    fold('Run the integration projects',p('Download the kit. Start from its root and choose one ID. Each project checks real local effects with fictional inputs. The full suite also starts a disposable Kubernetes cluster. See prerequisites before running.'),
      code('python3 labs/projects/run.py --list\npython3 labs/projects/run.py architecture backend'),projectGuide('README')));
}

export function executablePanel(id){
  const {contract,fixtures}=getSuite(id);
  const form=el('div','','eng-form');
  const select=field(form,'Test input','select');
  fixtures.forEach(({label},i)=>choice(select,String(i),(i+1)+' · '+label));
  const sample=code('');
  form.append(sample);
  const answer=field(form,'Predict the JSON output','textarea',{rows:3,dir:'ltr',spellcheck:false,maxLength:12000});
  const note=status(),feedback=el('div');
  function reset(){
    sample.textContent=pretty(fixtures[select.selectedIndex].input);
    answer.value='';
    note.textContent='';
    feedback.replaceChildren();
  }
  select.onchange=reset;
  reset();
  answer.oninput=()=>{note.textContent='';feedback.replaceChildren();};
  const predict=button('Compare prediction',()=>{
    const {expected}=fixtures[select.selectedIndex];
    feedback.replaceChildren();
    let same;
    try{same=matches(JSON.parse(answer.value),expected);}
    catch{note.textContent='Enter valid JSON. Use double quotes around strings and object keys.';return;}
    note.textContent=same?'Prediction matches this input. Try a changed condition.':'Different result. Check the units, types and order, then try again.';
    if(!same)feedback.append(fold('Inspect expected output',code(pretty(expected))));
  },'button primary');
  form.append(p('Use JSON data only. This prediction is temporary. Keep your reasoning in the evidence box above.'),predict,note,feedback);
  const msg=status(),detail=el('div');
  const run=button('Run reference checks',()=>{
    const {ok,correct,faulty}=audit(id);
    msg.textContent=(ok?'Reference passed · ':'Check failed · ')+correct.passed+'/'+correct.total+
      ' inputs · '+faulty.failed+' differences with the faulty implementation.';
    const mismatch=correct.first??faulty.first;
    detail.replaceChildren();
    if(mismatch)detail.append(fold('Inspect first difference · '+mismatch.label,
      p('Reproduce this input. Explain which rule the second output breaks and try to make the input smaller.'),
      code(pretty({input:mismatch.input,expected:mismatch.expected,observed:mismatch.actual??(mismatch.error||null)}))));
  });
  const [manual,objective]=projects[id];
  const project=el('div','','eng-form');
  project.append(el('h3','Integration project'),p(objective),
    code('python3 labs/projects/run.py '+id),
    actions(projectGuide(manual),projectGuide('README')),
    p('From the extracted kit, follow the setup and run this command. Keep the first failure, repair and evidence. The browser comparison below tests the short model only.'));
  const extra=id==='stacklab'?[external('Open local editor',new URL('../fieldwork-editor.html',import.meta.url).href)]:[];
  return card('3 · Test the behavior',project,...extra,el('h3','Predict a model output'),p(contract),form,
    p('You can run the examples here. To check your code, edit labs/fieldwork/student.mjs in the extracted kit and use Node 24.'),
    actions(run,kit()),msg,detail,code('node labs/fieldwork/check.mjs --contract '+id+'\nnode labs/fieldwork/check.mjs --mine '+id),
    guide(),fold('Day 7 · Independent challenge',p(stretch[id]),
      p('Day 30 · Ask a peer to change an input without showing you the expected output. Predict it, rerun from a clean copy and explain the trade-off in one minute. Record the first failure, correction and independent replay.')));
}
