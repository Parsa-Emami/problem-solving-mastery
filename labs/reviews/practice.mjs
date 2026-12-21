import {parseSeed} from '../../site/data/drills/generate.mjs';
import {projects} from '../../site/data/reviews/projects.mjs';
import {compare} from './check.mjs';

// Each project has a small independent oracle. Keep choices bounded for exhaustive checks.
const range=n=>Array.from({length:n},(_,i)=>i);
const unique=values=>[...new Set(values)].sort((a,b)=>a-b);
export function practice(id,seed){
  if(!Number.isInteger(seed)||seed<0||seed>0xffffffff) throw RangeError('Expected an unsigned 32-bit seed');
  let state=Math.imul(seed^0x9e3779b9,0x85ebca6b);
  const draw=n=>{
    state=(Math.imul(1664525,state)+1013904223)>>>0;
    return Math.floor(state*n/4294967296);
  };
  const bit=()=>draw(2),pick=()=>draw(6)+1;
  const rows=fn=>range(3+draw(10)).map(fn);
  switch(id){
    case 'strategy': {
      const budget=draw(19),jobs=range(3+draw(6)).map(i=>[pick(),pick(),draw(i+1)]);
      const feasible=[];
      for(let bits=0;bits<2**jobs.length;bits++){
        const ids=range(jobs.length).filter(i=>bits&(1<<i)).map(i=>i+1);
        const selected=ids.map(i=>jobs[i-1]);
        if(selected.some(j=>j[2]&&!ids.includes(j[2]))) continue;
        const effort=selected.reduce((s,j)=>s+j[0],0);
        if(effort<=budget) feasible.push([selected.reduce((s,j)=>s+j[1],0),effort,ids]);
      }
      // Generated IDs fit a single digit, so concatenation preserves numeric lexicographic order.
      feasible.sort(([a,b,c],[d,e,f])=>d-a||b-e||Number(c.join('')>f.join(''))-Number(c.join('')<f.join('')));
      return [[budget,jobs],feasible[0]];
    }
    case 'migration': {
      const start=draw(6),end=start+draw(9),types=unique(rows(pick));
      const kinds=range(16).map(pick);
      const events=rows(()=>{const n=draw(16);return [n,kinds[n]];});
      const ids=range(end-start).map(n=>n+start+1);
      const present=ids.filter(n=>events.some(([k])=>k===n));
      const gaps=ids.filter(n=>!present.includes(n));
      const bad=present.filter(n=>!types.includes(kinds[n]));
      return [[start,end,types,events],[(gaps[0]??end+1)-1,gaps,bad,Number(!gaps.length&&!bad.length)]];
    }
    case 'product': {
      const replies=rows(()=>{const tenant=bit(),intent=draw(3);return [tenant,intent,bit(),tenant*3+intent+1];});
      const visible=replies.filter(([t,,v])=>t===1&&v===1);
      const ids=[...new Set(visible.map(r=>r[3]))];
      const first=ids.map(id=>replies.indexOf(visible.find(r=>r[3]===id)));
      return [[1,1,replies],[unique(replies.map(r=>r[3])).length,ids,range(replies.length).filter(i=>!first.includes(i))]];
    }
    case 'platform': {
      const shared=pick()+1,rates=[pick(),pick(),pick()],max=draw(7),initial=draw(max+1);
      const arrivals=rows(()=>[draw(4)-1,draw(12)]);
      const queue=range(initial),losses=[];
      let served=0;
      for(const [t,[unavailable,n]] of arrivals.entries()){
        queue.push(...range(n));
        let slots=shared;
        rates.forEach((rate,z)=>{
          if(z!==unavailable) for(let j=0;j<rate&&slots&&queue.length;j++){queue.shift();slots--;served++;}
        });
        while(queue.length>max){queue.pop();losses.push(t);}
      }
      return [[shared,rates,max,initial,arrivals],[served,queue.length,losses.length,losses[0]??-1]];
    }
    case 'assurance': {
      const fleet=unique(range(draw(5)).map(pick)),tested=unique(rows(pick)),approved=unique(rows(pick)),target=pick();
      const reports=rows(()=>[pick(),bit()?target:pick()]);
      const latest=n=>reports.findLast(r=>r[0]===n)?.[1];
      const ok=fleet.filter(n=>latest(n)===target);
      const absent=fleet.filter(n=>latest(n)===undefined);
      const wrong=fleet.filter(n=>!ok.includes(n)&&!absent.includes(n));
      const promote=Boolean(fleet.length)&&ok.length===fleet.length&&[tested,approved].every(s=>s.includes(target));
      return [[target,fleet,tested,approved,reports],[ok,wrong,absent,Number(promote)]];
    }
    case 'incident': {
      const end=pick(),critical=unique(rows(pick)),old=unique(rows(pick));
      const clock=draw(9)-1,events=rows(()=>[pick(),draw(9)]);
      const now=range(6).map(i=>i+1).filter(id=>events.some(([k,t])=>k===id&&t<=end));
      const diff=(a,b)=>a.filter(n=>critical.includes(n)&&!b.includes(n));
      return [[end,critical,old,events,clock],[now.length,diff(old,now),diff(now,old),Number(range(end+1).includes(clock))]];
    }
    case 'continuity': {
      const ids=unique(rows(pick)),hi=draw(256),lo=draw(256);
      const events=rows(()=>[pick(),[[hi,lo],[hi],[hi,256],[hi,(lo+1)%256]][draw(4)],bit()]);
      const groups=[[],[],[]];
      for(const n of ids){
        const row=events.findLast(r=>r[0]===n);
        if(!row||row[1].length!==2||row[1][1]===256) groups[2].push(n);
        else groups[Number(!row[2]||row[1][1]!==lo)].push(n);
      }
      return [[hi*256+lo,ids,events],groups];
    }
    case 'evaluation': {
      const fixed=draw(10),limit=draw(40);
      const trials=rows(()=>[pick(),Number(draw(5)>0),Number(draw(6)>0),pick(),draw(8)]);
      const ids=unique(trials.map(t=>t[0]));
      const accepted=ids.filter(n=>!trials.some(([id,pass,allowed])=>id===n&&pass+allowed<2));
      const cost=fixed+trials.reduce((s,t)=>s+t[4],0),minutes=trials.reduce((s,t)=>s+t[3],0);
      const k=accepted.length,expand=k===ids.length&&k>=2&&minutes<=limit;
      return [[fixed,limit,trials],[accepted,cost,minutes,k?Math.floor((cost+k-1)/k):-1,Number(expand)]];
    }
    default: throw Error('Unknown project');
  }
}

if(import.meta.main){
  const [id,raw,mode,amount='1',...extra]=process.argv.slice(2);
  const seed=parseSeed(raw),rounds=parseSeed(amount);
  if(extra.length||seed===null||!rounds||rounds>1000||id!=='all'&&!Object.hasOwn(projects,id)||
      !['--show','--mine','--reference'].includes(mode)){
    console.error('Use <project|all> <seed 0–4294967295> <--show|--mine|--reference> [rounds 1–1000].');
    process.exitCode=2;
  }else{
    const run=mode==='--mine'?(await import('./student.mjs')).student:
      mode==='--reference'?(await import('./reference.mjs')).reference:null;
    let passed=0,total=0;
    for(const key of id==='all'?Object.keys(projects):[id]){
      if(!run) console.log(projects[key].contract);
      for(let i=0;i<rounds;i++){
        const n=(seed+i)>>>0,[input,expected]=practice(key,n);
        const label=key+' · seed '+n+' · '+JSON.stringify(input);
        if(!run){console.log(label);continue;}
        total++;
        try{
          await compare(run[key],input,expected);
          if(mode==='--reference'&&rounds===1) console.log(label+' → '+JSON.stringify(expected));
          passed++;
        }catch(error){
          if(total-passed<=5) console.error(label+' · '+String(error?.message??error).slice(0,400));
        }
      }
    }
    if(run){
      console.log(passed+'/'+total+' generated cases passed · '+mode.slice(2));
      if(passed!==total) process.exitCode=1;
    }
  }
}
