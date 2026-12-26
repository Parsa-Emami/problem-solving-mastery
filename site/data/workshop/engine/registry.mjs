import {fieldwork} from '../fieldwork.mjs';
import {cases as original} from './original.mjs';
import {cases as foundations} from './foundations.mjs';
import {cases as systems} from './systems.mjs';
import {cases as controls} from './controls.mjs';

// Only JSON data crosses this boundary. Compare records by keys and lists in order.
// Reject values JSON.stringify would silently coerce or omit.
function canonical(value) {
  if(value===null || ['string','boolean'].includes(typeof value) || Number.isFinite(value))
    return JSON.stringify(value);
  if(typeof value!=='object') throw TypeError('Return plain JSON values');
  if(Array.isArray(value)){
    if(Object.keys(value).length!==value.length)throw TypeError('Return a dense array');
    return '['+Array.from(value,canonical).join(',')+']';
  }
  if(![Object.prototype,null].includes(Object.getPrototypeOf(value)))throw TypeError('Return a plain record');
  return '{'+Object.keys(value).sort().map(key=>JSON.stringify(key)+':'+canonical(value[key])).join(',')+'}';
}

export function matches(actual,expected){
  return canonical(actual)===canonical(expected);
}

const catalog=new Map();
for(const group of [original,foundations,systems,controls]){
  for(const [id,suite] of Object.entries(group)){
    if(catalog.has(id))throw Error('Repeated exercise '+id);
    const fixtures=[],seen=new Set();
    suite.test((input,expected,label)=>{
      const sample=canonical(input);
      if(seen.has(sample)||!label?.trim()||fixtures.some(f=>f.label===label))
        throw Error('Duplicate input or missing/duplicate label in '+id+' · '+label);
      seen.add(sample);
      fixtures.push({input:JSON.parse(sample),expected:JSON.parse(canonical(expected)),label});
    });
    if(fixtures.length<5||!suite.contract)throw Error('Incomplete suite '+id);
    catalog.set(id,{contract:suite.contract,solve:suite.solve,broken:suite.broken,fixtures});
  }
}
export const ids=Object.freeze(fieldwork.map(c=>c.id));
if(new Set(ids).size!==catalog.size||ids.length!==catalog.size||ids.some(id=>!catalog.has(id)))
  throw Error('Course and implementation inventory differ');

export function getSuite(id){
  const suite=catalog.get(id);
  if(!suite)throw Error('Unknown exercise '+id);
  return {...suite,fixtures:structuredClone(suite.fixtures)};
}

export function runSuite(id,implementation,extra=[]){
  const {fixtures}=getSuite(id);
  for(const item of extra){
    if(!item || typeof item.label!=='string' || !item.label.trim() ||
      !Object.hasOwn(item,'input') || !Object.hasOwn(item,'expected') ||
      fixtures.some(f=>matches(f.input,item.input)||f.label===item.label))
      throw Error('Provide a unique input, expected output and label for each new case');
    fixtures.push(item);
  }
  const total=fixtures.length;
  let passed=0,errors=0,first=null;
  for(const {input,expected,label} of fixtures){
    try{
      const actual=implementation(structuredClone(input));
      if(matches(actual,expected))passed++;
      else first??={label,input,expected,actual:JSON.parse(canonical(actual))};
    }catch(error){
      errors++;
      first??={label,input,expected,error:String(error)};
    }
  }
  return {id,total,passed,failed:total-passed,errors,first};
}

export function audit(id){
  const {solve,broken}=getSuite(id);
  const correct=runSuite(id,solve);
  const faulty=runSuite(id,broken);
  const ok=correct.failed===0&&faulty.errors===0&&faulty.failed>0&&faulty.passed>0;
  return {id,ok,correct,faulty};
}
