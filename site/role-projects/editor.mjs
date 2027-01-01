import {projects,order,areaFor} from './contracts.mjs';
import {benchmarks,matches} from './benchmarks.mjs';
import {connect,hosted,server,campus,nonce} from './bridge.mjs';

const $=id=>document.getElementById(id);
const set=(id,text)=>{$(id).textContent=text;};
const node=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text});
const json=data=>JSON.stringify(data,null,2);
const options=new URLSearchParams(location.search);
const base=campus+'/problem-solving-mastery/';
const code=$('code');
const starter={
  js:'export function solve(data) {\n  // Build and return the result described in the contract.\n  return null;\n}\n',
  py:'def solve(data):\n    # Build and return the result described in the contract.\n    return None\n',
};
const hints={
  execution:'Execution failed. Check solve(data), syntax, return type and runtime limits. Avoid printing or importing external modules.',
  quota:'You reached 12 runs in one minute. Wait a minute and try again.',
  size:'The limit is 16 KiB of input, 24 KiB of source and 32 KiB of output.',
  submission:'Enter a solution of up to 24 KiB.',
  invalid:'Enter valid JSON before running or saving input.',
  signin:'Sign in to the private studio to execute code.',
  bridge:'Allow the sign-in window, or open the private studio directly and paste your code.',
  locked:'Pass this project first to download its reference.',
  unavailable:'Cannot reach the grader. Open the private studio directly, check sign-in and try again.',
};
let id=Object.hasOwn(projects,options.get('final'))?options.get('final'):'backend';
let busy=false,attempts,output;
const lang=()=>$('lang').value;
const ext=()=>lang()==='js'?'mjs':'py';
const draft=()=>'role-studio.v1.'+id+'.'+lang();
const bytes=text=>new TextEncoder().encode(text).length;
const notice=(message,tone='info')=>{
  $('status').dataset.tone=tone;
  set('status',message);
};
const error=err=>notice(hints[err.message]||hints.unavailable,'error');
const call=connect({
  paths:['sample','grade','progress','demo','reference'],
  direct:()=>$('direct').href,
  inform:()=>notice('Sign in through the private window, then return here. Leave that window open.'),
  onLinked:()=>{$('bridge').hidden=false;},
  refresh:()=>refresh().catch(error),
});
function download(filename,body,type='text/plain'){
  const link=node('a','');
  link.href=URL.createObjectURL(new Blob([body],{type}));
  link.download=filename;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),3000);
}
function numberLines(){
  set('lines',code.value.split('\n').map((_,i)=>i+1).join('\n')+'\n');
  $('lines').scrollTop=code.scrollTop;
}
function save(){
  numberLines();
  try{
    localStorage.setItem(draft(),code.value);
    set('saved','Saved on this device');
  }catch{set('saved','Storage unavailable · save code');}
}
function load(){
  let value;
  try{value=localStorage.getItem(draft());}catch{}
  code.value=value??starter[lang()];
  set('saved',value===null?'Starter':value===undefined?'Storage unavailable':'Draft restored');
  set('filename',id+'.'+ext());
  const run='node labs/role-projects/run.mjs '+id+' '+id+'.'+ext();
  const stream=['backend','stores'].includes(id)?' --stream':'';
  set('cli',run+' --db work.sqlite --id example\n'+run+' '+id+'-input.json --db work.sqlite --namespace live --id first'+stream);
  code.scrollTop=code.scrollLeft=0;
  numberLines();
  clearOutput();
  notice('Run the reference on the example, then implement your own solution.');
}
function historyView(){
  const rows=attempts?.filter(a=>a.area===areaFor(id))||[];
  const last=rows[0];
  const passed=order.filter(k=>attempts?.some(row=>row.area===areaFor(k)&&row.passed));
  const next=order.find(key=>!passed.includes(key));
  $('scores').replaceChildren(...Object.entries(last?.bands||{}).map(([b,n])=>node('span',b+' '+n+'/4')));
  $('history').replaceChildren(...rows.map(a=>node('li',
    new Date(a.created).toLocaleString('en-GB')+' · '+a.lang.toUpperCase()+' · '+a.points+'/100 · '+(a.target?'Passed':'Revise'))));
  set('record',attempts?(last?'Best '+last.best+'/100 · '+last.total+(last.total===1?' submission':' submissions'):'No attempts yet')+
    ' · '+passed.length+'/7 projects passed'+(!next?' · Prepare your portfolio review.':''):'Load scores to see your last five attempts.');
  $('reference').hidden=!last?.passed;
  $('next').hidden=!attempts||!next||next===id;
  if(next)set('next','Next · '+projects[next].title+' →');
  $('next').onclick=()=>{if(next){selectProject(next);$('title').scrollIntoView();$('project').focus({preventScroll:true});}};
}
async function refresh(){
  attempts=(await call('progress')).attempts;
  historyView();
}
function clearOutput(){
  output=undefined;
  set('output','');
  $('output').hidden=$('export').hidden=true;
}
function changeInput(){
  const kind=$('fixture').value;
  $('custom').hidden=kind!=='custom';
  set('explain',kind==='benchmark'?benchmarks[id].summary:kind==='custom'?
    'Use the contract shape with synthetic values. Custom runs show output without grading.':
    'Compare the result to the example. The reference runs the completed project without affecting your score.');
  clearOutput();
}
function selectProject(key){
  id=key;
  const p=projects[id];
  $('project').value=id;
  set('title',p.title);
  document.title=p.title+' · Project studio';
  set('mission',p.mission);
  set('role',p.role+' · '+(order.indexOf(id)+1)+' / 7');
  $('rules').replaceChildren(...p.rules.map(r=>node('li',r)));
  $('direct').href=server+'/final.html?final='+id;
  $('direct').hidden=hosted;
  $('brief').href=base+'security.html#project/'+id;
  if(!nonce)window.history.replaceState(null,'','?final='+id);
  set('example',json(p.sample));
  set('expected',json(p.expected));
  set('extension',p.next);
  $('example').tabIndex=$('expected').tabIndex=0;
  $('input').value=json(p.sample);
  $('fixture').value='sample';
  changeInput();
  load();
  historyView();
}
function input(){
  if($('fixture').value==='sample')return projects[id].sample;
  if($('fixture').value==='benchmark')return benchmarks[id].input;
  try{return JSON.parse($('input').value);}catch{throw Error('invalid');}
}
function lock(value){
  busy=value;
  for(const control of document.querySelectorAll('button,select'))control.disabled=value;
  code.readOnly=$('input').readOnly=value;
}
async function execute(mode){
  if(busy)return;
  lock(true);
  notice('Running…');
  const data={area:areaFor(id),lang:lang()};
  try{
    if(mode==='sync'){await refresh();notice('Private scores loaded.');return;}
    if(mode==='reference'){
      const result=await call('reference',data);
      download(id+'-reference.'+ext(),result.code);
      notice('Reference saved separately. Your draft has not changed.');
      return;
    }
    clearOutput();
    const demo=mode==='demo';
    if(!demo){
      data.code=code.value;
      if(!data.code.trim()||bytes(data.code)>24576)throw Error('submission');
    }
    if(mode==='grade'){
      const result=await call('grade',data);
      const message=result.points+'/100 · '+(result.target?'Passed':'Revise')+' · '+
        Object.entries(result.bands).map(([band,n])=>band+' '+n+'/4').join(' · ');
      notice(message,result.target?'info':'error');
      try{await refresh();}catch{notice(message+' · Reload scores to refresh history.');}
      return;
    }
    data.input=input();
    if(bytes(JSON.stringify(data.input))>16384)throw Error('size');
    const result=await call(mode,data);
    output=result.output;
    set('output',json(output));
    $('output').hidden=$('export').hidden=false;
    const kind=$('fixture').value;
    const correct=kind==='sample'?matches(output,projects[id].expected):kind==='benchmark'?benchmarks[id].check(output):null;
    const summary=correct===null?'Custom run complete':correct?'Public check passed':'Output differs from the expected result';
    notice((demo?'Reference':'Your code')+' · '+summary+'. No grade recorded.',correct===false?'error':'info');
  }catch(err){error(err);}
  finally{lock(false);}
}

for(const [i,key] of order.entries())$('project').add(new Option((i+1)+' · '+projects[key].title,key));
$('project').onchange=()=>selectProject($('project').value);
$('lang').onchange=load;
$('fixture').onchange=changeInput;
$('input').oninput=clearOutput;
code.oninput=()=>{save();clearOutput();};
code.onscroll=()=>{$('lines').scrollTop=code.scrollTop;};
code.onkeydown=e=>{
  if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){
    e.preventDefault();
    execute('sample');
  }else if(e.key==='Enter'&&!busy&&!e.isComposing&&!e.altKey&&!e.shiftKey){
    const before=code.value.slice(0,code.selectionStart).split('\n').pop();
    const indent=before.match(/^ */)[0]+(/[{:]$/.test(before.trimEnd())?'  ':'');
    e.preventDefault();
    code.setRangeText('\n'+indent,code.selectionStart,code.selectionEnd,'end');
    save();
    clearOutput();
  }
};
$('download').onclick=()=>download(id+'.'+ext(),code.value);
$('batch').onclick=()=>{
  try{download(id+'-input.json',json(input()),'application/json');}catch(err){error(err);}
};
$('export').onclick=()=>download(id+'-output.json',json(output),'application/json');
$('reset').onclick=()=>{
  if(confirm('Replace this language draft with the starter?')){
    code.value=starter[lang()];save();clearOutput();notice('Starter restored.');
  }
};
for(const mode of ['demo','grade','sync','reference','run'])$(mode).onclick=()=>execute(mode==='run'?'sample':mode);
selectProject(id);
if(hosted&&!nonce)execute('sync');
