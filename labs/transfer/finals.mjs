// Standalone worked solutions for the final project checks. Run after attempting the exercise.
// Change one fixture in a local copy and predict its effect before replaying.
const sequence=(n,start=1)=>Array.from({length:n},(_,i)=>i+start);
const unique=xs=>[...new Set(xs)];
const missing=(a,b)=>a.filter(x=>!b.includes(x));
const bit=Number;
function prefix(start,events){
  const seen=new Set(events);
  while(seen.has(start+1)) start++;
  return start;
}
const cases={
  craft(){
    const authors=[4,5,8,9,4],decision=new Map();
    for(const [id,reviewer,accept] of [[1,2,1],[2,5,1],[3,6,1],[4,7,1],[3,6,0],[5,8,1]])
      if(authors[id-1]!==reviewer) decision.set(id,accept);
    const open=sequence(authors.length).filter(id=>!decision.get(id));
    return [open,bit(!open.length)];
  },
  archlab(){
    const log=[41,43,44,42,44,46],stop=45;
    const gaps=missing(sequence(stop-40,41),log);
    const unknown=missing([1,2,3],[1,2]);
    return [prefix(40,log),gaps,unknown,bit(!gaps.length&&!unknown.length)];
  },
  stacklab(){
    const requests=[[4,1],[4,2],[9,3]],current=requests.at(-1)[1];
    let receipt;
    const ignored=[];
    for(const [i,[generation,value]] of [[2,40],[3,90],[1,40],[3,90]].entries()){
      if(generation!==current||receipt!==undefined) ignored.push(i);
      else receipt=value;
    }
    return [unique(requests.map(([id])=>id)).length,receipt,ignored];
  },
  ops(){
    const rate=(8-2+1-1)*12,deficit=80-rate;
    let queued=18,dropped=0;
    for(let s=0;s<6;s++){
      queued=Math.max(0,queued+deficit);
      dropped+=Math.max(0,queued-50);
      queued=Math.min(50,queued);
    }
    return [rate,queued,dropped,Math.max(0,Math.ceil(deficit/12))];
  },
  cloudlab(){
    const zones=[55,40,30].map((v,i)=>Math.min(v,[40,48,25][i]));
    const pairs=zones.map((_,i)=>zones.reduce((n,v,j)=>i===j?n:n+v,0));
    const rates=pairs.map(rate=>Math.min(72,rate));
    return [rates,Math.max(0,86-Math.min(...rates)),Math.max(...pairs)];
  },
  devsecops(){
    const tested=[1,2,4,5],hold=[5],ok=[],unknown=[],blocked=[];
    for(const [id,a,b,end] of [[1,3,8,21],[2,4,4,25],[3,8,1,30],[4,1,2,20],[5,4,6,28]]){
      if(!tested.includes(id)) unknown.push(id);
      else if(a===b||end<=20||hold.includes(id)) blocked.push(id);
      else ok.push(id);
    }
    return [ok,unknown,blocked];
  },
  ceh(){
    const current=missing(sequence(5),[2]),contradictions=[3],pass=[],unknown=[];
    const required=[[1,2],[2,3],[4],[1,5],[6]];
    required.forEach((items,i)=>{
      if(contradictions.includes(i+1)) return;
      (missing(items,current).length?unknown:pass).push(i+1);
    });
    return [pass,contradictions,unknown,pass.length+unknown.length];
  },
  pen200(){
    const versions=[2,3,1,2],observations=[[1,2,4],[2,2,8],[3,1,10],[4,2,6],[2,3,9]];
    const ids=sequence(versions.length);
    const ok=ids.filter(id=>observations.some(([k,v,t])=>id===k&&versions[id-1]===v&&t>=4&&t<(id===4?6:10)));
    return [ok,missing(ids,ok)];
  },
  pen210(){
    const seen=new Map();
    for(const [id,v,t,ok] of [[1,6,11,1],[2,5,13,1],[3,6,15,0],[4,6,16,1],[2,6,14,1]])
      if(v===6&&t>=10&&t<=15) seen.set(id,ok);
    return [1,0,undefined].map(value=>sequence(5).filter(id=>seen.get(id)===value));
  },
  web200(){
    const rows=[[4,2,7,1],[5,2,8,1],[6,1,7,1],[7,2,7,0]];
    const ids=[4,5,6,7],ok=ids.filter(id=>rows.some(([k,t,r,a])=>id===k&&t===2&&r===7&&a));
    const rejected=missing(ids,ok);
    return [ok,rejected,rejected.length?0:ok.length];
  },
  soc200(){
    const seen=[[],[]];
    for(const [src,n] of [[1,1],[1,3],[2,1],[1,1],[2,2],[2,4],[2,4],[1,2],[2,4]]) seen[src-1].push(n);
    return [...seen.map(xs=>missing(sequence(4),xs)),seen.reduce((n,xs)=>n+xs.length-unique(xs).length,0)];
  },
  th200(){
    const known=[1,3,5,8],unknown=[7],rules=[[1,3,3,4,7],[1,3,5,6,8]].map(unique);
    const indexes=rules.flatMap((xs,i)=>xs.length<=4?[i]:[]);
    const alerts=rules[indexes[0]];
    const precision=ids=>alerts.filter(x=>ids.includes(x)).length*100/alerts.length;
    return [indexes,precision(known),precision([...known,...unknown]),missing(known,alerts)];
  },
  ir200(){
    const impacts=sequence(4,4).map(start=>missing(sequence(34-start,start),sequence(4,5)).length);
    const events=[93,95,94,97];
    return [Math.min(...impacts),Math.max(...impacts),prefix(92,events),missing(sequence(5,93),events)];
  },
  pen300(){
    const count=down=>[[1,2],[2,3],[4,5]].filter(path=>path.every(x=>!down.includes(x))).length;
    const after=count([2]),stale=Math.max(0,30-22-5),lost=28-26+1;
    return [count([2,5]),after,stale,lost,bit(after>0&&!stale&&!lost)];
  },
  web300(){
    let balance=120-20-15,version=3;
    const held=[],denied=[];
    for(const [key,n,expected] of [[1,40,3],[1,40,3],[2,50,3],[3,45,4],[4,50,4]]){
      if(held.includes(key)) continue;
      if(version!==expected||balance<n){denied.push(key);continue;}
      held.push(key);
      balance-=n;
      version++;
    }
    return [held,balance,version,denied];
  },
  exp301(){
    let skip=3,tail=0;
    const emissions=[5,7,4].map(bytes=>{
      const header=Math.min(bytes,skip);
      skip-=header;
      tail+=bytes-header;
      const records=Math.floor(tail/4);
      tail%=4;
      return records;
    });
    const deficit=Math.max(0,2*12+8-30);
    return [emissions,tail,deficit,bit(!skip&&!tail&&!deficit)];
  },
  ai300(){
    const capacity=total=>Math.max(0,Math.floor((total-4)/3))*10;
    return [capacity(18),capacity(9),Math.max(0,30-capacity(9)),9-4-3*capacity(9)/10];
  },
  architecture(){
    const quotes=[[1,1,8],[2,3,9],[3,2,10],[4,4,11]];
    const unreadable=quotes.filter(([,type])=>![1,2,3].includes(type)).map(([id])=>id);
    const buffered=[11],gaps=missing(sequence(2,10),buffered);
    return [unreadable,gaps,prefix(9,buffered),bit(!unreadable.length&&!gaps.length)];
  },
  design(){
    const rate=Math.min(75,(3-1)*40),growth=90+6-rate,room=100-20;
    return [rate,Math.ceil(room/growth),Math.max(0,growth*10-room),growth];
  },
  fullstack(){
    let cents=1000;
    const paid=new Set(),denied=[];
    for(const [id,n] of [[1,350],[1,350],[2,500],[3,200]]){
      if(paid.has(id)) continue;
      if(n>cents){denied.push(id);continue;}
      paid.add(id);
      cents-=n;
    }
    const announcements=unique([2,1,1].filter(id=>paid.has(id)));
    return [cents,paid.size,announcements.length,denied];
  },
  backend(){
    const created=[5,10,28,40,41],before=[1,3,3,4],after=before.concat([1,2,4]);
    const age=confirmed=>Math.max(0,...created.map((time,i)=>confirmed.includes(i+1)?0:60-time));
    return [age(before),age(after),prefix(0,after),unique(after).length-unique(before).length];
  },
  node(){
    const orders=[];
    function finish(done,waiting){
      if(!waiting.length) orders.push(done);
      for(const id of waiting){
        if(id===4&&(!done.includes(1)||!done.includes(2))) continue;
        finish([...done,id],missing(waiting,[id]));
      }
    }
    finish([],sequence(4));
    const values=[];
    for(const id of [2,1,4,3]) values[id-1]=10*id;
    return [orders.length,orders.filter(order=>order.at(-1)===4).length,values];
  },
  'mastery-24'(){
    const sum=xs=>xs.reduce((a,b)=>a+b,0);
    function shortest(xs){
      for(let size=1;size<=xs.length;size++)
        for(let i=0;i+size<=xs.length;i++)
          if(sum(xs.slice(i,i+size))>=6) return size;
      return 0;
    }
    const a=[1,4],b=[2,3],left=shortest([...a,2]),right=shortest([...b,2]);
    return [a.length,sum(a),left,right,bit(!(a.length===b.length&&sum(a)===sum(b)&&left!==right))];
  },
  'principal-90'(){
    const choices=[[1,10,13],[2,6,7],[3,7,14],[4,3,4]],budget=35-8-11;
    let best=[[],0,budget];
    for(let bits=0;bits<2**choices.length;bits++){
      const selected=choices.filter((_,i)=>bits&(1<<i));
      const ids=selected.map(([id])=>id);
      if(ids.includes(3)&&!ids.includes(2)) continue;
      const cost=selected.reduce((t,[,n])=>t+n,0),value=selected.reduce((t,[,,n])=>t+n,0);
      if(cost<=budget&&value>best[1]) best=[ids,value,budget-cost];
    }
    return best;
  },
  'interview-90'(){
    const rates=[[120,6000],[90,9000]].map(([bad,n])=>bad*1000/n);
    const trafficMixChanged=true,controlled=false;
    return [...rates,100*(rates[0]-rates[1])/rates[0],bit(controlled&&!trafficMixChanged)];
  },
  'devops-60'(){
    const balances=[40000,30000].map(n=>n*5/1000-155-30-10);
    return [balances,balances.map(n=>bit(n>=0))];
  },
  network(){
    const endpoints=[[1,1,1,35],[2,1,1,30],[3,0,1,42],[4,1,0,50],[5,1,1,31]];
    const valid=()=>endpoints.flatMap(([id,route,name,end])=>route&&name&&end>30?[id]:[]);
    const before=valid();
    endpoints[1][3]=45;
    return [before,valid(),missing(sequence(5),valid())];
  },
  appsec(){
    const allowed={1:[1,2],2:[1,2,3]},bad=[],extra=[],absent=[];
    const responses=[[1,1,[1,2]],[1,2,[1,2,3]],[2,1,[1,2,4]],[2,2,[1,2]]];
    responses.forEach(([,role,fields],i)=>{
      const x=missing(fields,allowed[role]),y=missing(allowed[role],fields);
      if(x.length||y.length) bad.push(i);
      extra.push(...x);
      absent.push(...y);
    });
    return [bad,unique(extra),unique(absent),bit(!bad.length)];
  },
  identity(){
    const first=new Map();
    for(const [id,t] of [[1,13],[2,19],[3,17],[1,16]])
      first.set(id,Math.min(t,first.get(id)??Infinity));
    const services=sequence(4);
    return [services.filter(id=>first.get(id)<=17),services.filter(id=>first.get(id)>17),
      services.filter(id=>!first.has(id)),Math.max(...first.values())-12];
  },
  cloud(){
    const writes=sequence(7),collector=unique([1,2,2,5,8]),spool=unique([2,3,6,6]);
    const gaps=missing(writes,[...collector,...spool]);
    return [writes.length-gaps.length,missing(spool,collector),gaps,missing(collector,writes)];
  },
  containers(){
    const byId=new Map();
    for(const [id,v,user,ok] of [[1,8,2,1],[2,8,3,1],[3,7,2,1],[3,8,2,1]])
      byId.set(id,bit(v===8&&user===2&&ok));
    const groups=[1,0,undefined].map(mark=>sequence(4).filter(id=>byId.get(id)===mark));
    return [...groups,bit(groups[0].length===4)];
  },
  supply(){
    const latest=new Map([[1,12],[2,11],[3,12],[2,12],[4,11]]),mirror=11;
    const active=missing(sequence(6),[5]);
    const current=active.filter(id=>latest.get(id)===12);
    return [current,active.filter(id=>latest.has(id)&&!current.includes(id)),
      active.filter(id=>!latest.has(id)),bit(mirror===12&&current.length===active.length)];
  },
  detection(){
    const critical=[1,2,4,6,9],old=[1,2,4,6],next=unique([1,3,4,7,9,9]);
    const lost=missing(old,next).filter(id=>critical.includes(id));
    return [lost,missing(next,old).filter(id=>critical.includes(id)),next.length,bit(!lost.length)];
  },
  response(){
    const elapsed=40-5-(23-20),restored=[1,2,4,4];
    const gaps=missing(sequence(4),restored),duplicates=restored.length-unique(restored).length;
    return [elapsed,elapsed-24,gaps,duplicates,bit(!gaps.length&&!duplicates)];
  },
  patch(){
    const reports=new Map();
    for(const [id,installed,live] of [[1,5,4],[2,6,5],[3,4,4],[4,5,5],[4,5,4]])
      reports.set(id,live>=5?0:installed>=5?1:2);
    const groups=[[],[],[],[]];
    for(const id of sequence(5)) groups[reports.get(id)??3].push(id);
    return groups;
  },
  privacy(){
    const affected=new Set([2]);
    for(const id of affected)
      for(const [a,b] of [[2,3],[3,5],[5,3]]) if(a===id) affected.add(b);
    const hidden=[3,7],removed=missing([...affected],hidden);
    return [missing(sequence(7),[...removed,...hidden]),removed,hidden];
  },
  agents(){
    const rows=[[1,2,18],[2,3,15],[3,3,20],[4,3,21],[5,3,25]];
    const completed=[4],cancelled=[5];
    const stale=rows.flatMap(([id,g,t])=>g!==3||t<=15?[id]:[]);
    return [missing(sequence(5),[...stale,...completed,...cancelled]),stale,completed,cancelled];
  },
  'red-readiness-90'(){
    const rows=[[1,5,6],[2,7,5],[3,12,6],[4,9,6],[5,4,6]],groups=[[],[],[]];
    for(const [id,t,v] of rows) groups[t<4||t>=12?1:v!==6||id===4?2:0].push(id);
    return groups;
  },
  'reverse-90'(){
    let pairs=0,equal=0,first;
    for(let hi=0;hi<256;hi++) for(let lo=0;lo<256;lo++){
      pairs++;
      if(((hi<<8)|lo)===((lo<<8)|hi)) equal++;
      else first??=[hi,lo];
    }
    return [pairs,equal,pairs-equal,first];
  },
  'social-90'(){
    const rows=[[1,1,6],[1,1,11],[0,0,5],[1,0,7],[0,1,4],[1,1,10]];
    const legit=rows.filter(([ok])=>ok),approved=legit.filter(([,a])=>a);
    const timely=approved.filter(([,,t])=>t<=10);
    return [rows.filter(([ok,a])=>!ok&&a).length,legit.length-approved.length,
      timely.length*100/legit.length,approved.length-timely.length];
  },
};

const [area,...rest]=process.argv.slice(2);
if(rest.length||area!=='all'&&!Object.hasOwn(cases,area)){
  console.error('Use <area|all>. This command prints the worked answers.');
  process.exitCode=2;
}else{
  const keys=area==='all'?Object.keys(cases):[area];
  console.log(JSON.stringify(Object.fromEntries(keys.map(id=>[id,cases[id]()])),null,2));
}
