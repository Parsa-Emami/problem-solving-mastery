// Optional CPU smoke test + held-out comparison. No network access beyond a
// loopback server with the release assets. Do not publish the downloaded corpus.
import {chromium} from '@playwright/test';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {checkedEdit,eligible} from '../site/ielts/rewrite-check.mjs';

const [root,folder]=process.argv.slice(2);
if(!root||!folder||!/^http:\/\/(?:127\.0\.0\.1|localhost):\d+\/$/.test(root)){
  throw new Error('Usage: node scripts/rewrite-evaluate.mjs http://127.0.0.1:4449/ path/to/jfleg/test');
}
const hashes={
  src:'893db119162487aa7f956b65978453576919e6797cd6c1955f93b7a8b9f4bbd8',
  ref0:'875953280a3ea1dea2827337b1778c0105f0c0aa79f2517a6e0e42db5e5e170c',
  ref1:'190d3398f2765f54a39b5489d1e96c483412a656086c731f8712ad0591087d80',
  ref2:'0e3c6abe934ccd16c9dffb2fd889d6f55afc3ad13a63c1e148c720bb4e99046b',
  ref3:'19f49de6eff813b26505ecf756c20dc301aeb80696696b01ca950298f6e58441'
};
const [source,...references]=Object.entries(hashes).map(([name,digest])=>{
  const content=readFileSync(join(folder,'test.'+name));
  if(createHash('sha256').update(content).digest('hex')!==digest) throw new Error('Unexpected corpus file '+name);
  return content.toString().trimEnd().split('\n').map(s=>s.trim().replace(/ +([,.!?;:])/g,'$1').replace(/ (['’])/g,'$1'));
});
const rows=source.map((text,i)=>({text,i})).slice(100).filter(({text})=>eligible(text)).slice(0,48);
const examples=[
  ['Many people is using the library today.','Many people are using the library today.'],
  ['The sales of books has rose by 10% in 2023.','The sales of books rose by 10% in 2023.'],
  ['I have went to the store yesterday.','I went to the store yesterday.'],
  ['She go to school every day.','She goes to school every day.'],
  ['When I was child, I have visited my grandparents every summer.','When I was a child, I visited my grandparents every summer.'],
  ['In my opinion, students should studying online because it saves time.','In my opinion, students should study online because it saves time.']
];

function distance(a,b){
  const tokens=s=>s.match(/[\p{L}\p{N}]+|[^\p{L}\p{N}\s]/gu)||[];
  const words=tokens(b);
  let row=Array.from({length:words.length+1},(_,i)=>i);
  for(const token of tokens(a)){
    const next=[row[0]+1];
    words.forEach((word,i)=>next.push(Math.min(next[i]+1,row[i+1]+1,row[i]+Number(word!==token))));
    row=next;
  }
  return row.at(-1);
}

function evaluate(useFilter,sample=rows){
  const totals={rows:sample.length,unchanged:0,changed:0,exact:0,closer:0,equal:0,farther:0,totalDistance:0};
  for(const {i,text,revision} of sample){
    const refs=references.map(lines=>lines[i]);
    const nearest=s=>Math.min(...refs.map(ref=>distance(s,ref)));
    const output=(useFilter?checkedEdit(text,revision)?.revision:revision)||text;
    const before=nearest(text),after=nearest(output);
    totals.totalDistance+=after;
    if(!after) totals.exact++;
    if(output===text) totals.unchanged++;
    else {
      totals.changed++;
      totals[before>after?'closer':before<after?'farther':'equal']++;
    }
  }
  return totals;
}

const browser=await chromium.launch({executablePath:process.env.REWRITE_BROWSER||undefined});
async function openPage(){
  const page=await browser.newPage({serviceWorkers:'block'});
  await page.route('**/*',route=>{
    const url=route.request().url();
    if(url===root+'rewrite-check') return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Local GEC</title>'});
    return url.startsWith(root)?route.continue():route.abort();
  });
  await page.goto(root+'rewrite-check');
  return page;
}
try{
  let page=await openPage();
  let retries=0;
  const batch=async texts=>{
    try{
      const output=await run(texts);
      // Reclaim the WASM heap between groups on memory-constrained machines.
      await page.context().close();
      page=await openPage();
      return output;
    } catch(error){
      // Some low-memory machines reclaim a renderer during sustained runs.
      // Repeat exactly the same batch. Never drop a difficult example.
      if(!/Target crashed/.test(error.message)||retries>=2) throw error;
      console.warn('Renderer crashed. Retrying batch, recovery',++retries);
      await page.context().close().catch(()=>{});
      page=await openPage();
      return batch(texts);
    }
  };
  const run=texts=>page.evaluate(lines=>new Promise((resolve,reject)=>{
    const worker=new Worker('./ielts/rewrite-worker.mjs',{type:'module'});
    const outputs=[];
    const timer=setTimeout(()=>finish(false),180000);
    function finish(ok){
      clearTimeout(timer);
      worker.terminate();
      if(ok&&outputs.length===lines.length) resolve(outputs);
      else reject(new Error('Local model did not complete the batch'));
    }
    worker.onerror=()=>finish(false);
    worker.onmessage=({data})=>{
      if(data.done||data.failed) return finish(data.done);
      outputs[data.index]=data.revision;
    };
    worker.postMessage(lines);
  }),texts);
  console.log('Chromium',browser.version());

  for(let i=0;i<examples.length;i+=3){
    const group=examples.slice(i,i+3);
    const result=await batch(group.map(([text])=>text));
    group.forEach(([text,expected],index)=>{
      if(checkedEdit(text,result[index])?.revision!==expected) throw new Error('Unexpected correction for '+text);
    });
  }
  console.log('Targeted smoke examples passed:',examples.length);
  for(let i=0;i<rows.length;i+=3){
    const group=rows.slice(i,i+3);
    const result=await batch(group.map(x=>x.text));
    group.forEach((row,index)=>row.revision=result[index]);
    const sample=rows.slice(0,i+group.length);
    console.log('Compared',sample.length,'of',rows.length,JSON.stringify({
      baseline:evaluate(false,sample.map(({i,text})=>({i,text}))),
      raw:evaluate(false,sample),filtered:evaluate(true,sample),
      abstentions:sample.filter(row=>!row.revision).length,retries
    }));
  }
} finally {
  await browser.close();
}
