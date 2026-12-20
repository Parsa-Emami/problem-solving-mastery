import {deepStrictEqual as equal} from 'node:assert';
import {burst,baseEdges,journeyStart} from '../../site/data/quarter/labs.mjs';

const [mode='--reference',...extra]=process.argv.slice(2);
if(!['--mine','--reference'].includes(mode) || extra.length) {
  console.error('node labs/quarter/check.mjs [--mine|--reference]');
  process.exit(2);
}
const lab=mode==='--mine'?await import('./student.mjs'):await import('../../site/data/quarter/labs.mjs');
let passed=0,total=0;
function check(label,action,expected) {
  total++;
  try {
    const actual=action();
    equal(actual,expected);
    passed++;
    console.log('PASS',label);
  } catch (err) {
    console.error('REVIEW',label,err.message);
  }
}
const graph=(name,edges,invalid,cycle)=>check(name,()=>lab.boundaries(structuredClone(edges)),{invalid,cycle,pass:!invalid.length&&!cycle});
graph('Valid direction',baseEdges,[],false);
graph('Direct storage dependency',[...baseEdges,['HTTP','SQL']],['HTTP → SQL'],false);
graph('Cycle through domain',[...baseEdges,['Domain','HTTP']],['Domain → HTTP'],true);
graph('Self reference',[['SQL','SQL']],['SQL → SQL'],true);
graph('Port dependency',[['StorePort','Domain'],['Worker','Booking']],[],false);
graph('Indirect cycle',[['Domain','SQL'],['SQL','StorePort'],['StorePort','Domain']],['Domain → SQL'],true);
const cap=(name,changes,limit,backlog,drain,bottleneck)=>check(name,()=>lab.capacity({...burst,...changes}),{limit,backlog,drain,bottleneck});
cap('Storage limit',{},90,1800,60,'Database');
cap('Two workers',{workers:2},80,2400,120,'Workers');
cap('Exact recovery saturation',{recovery:90},90,1800,null,'Database');
cap('Empty queue',{arrivals:70,recovery:90},90,0,0,'Database');
cap('Equal limits',{database:160,arrivals:161,seconds:1},160,1,1,'Both');
cap('Outage',{workers:0},0,7200,null,'Workers');
const run=(events,phase,key,requests)=>check(events,()=>events.split(' ').reduce(lab.journey,{...journeyStart}),{phase,key,requests});
run('Submit Success','confirmed',1,1);
run('Submit Timeout Retry Success','confirmed',1,2);
run('Submit Capacity Submit Success','confirmed',2,2);
run('Submit Submit','sending',1,1);
run('Submit Conflict Retry','reconcile',1,1);
run('Submit Timeout Submit','uncertain',1,1);
console.log(passed+'/'+total+' checks · '+mode);
if(passed!==total) process.exitCode=1;
