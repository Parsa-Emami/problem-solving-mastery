// Standalone calculations for the documented synthetic fixtures, not production policies.
const ordered=ids=>[...new Set(ids)].sort((a,b)=>a-b);

export const reference={
  strategy([budget,jobs]){
    let best=[0,0,[]];
    function earlier(a,b){
      const k=a.findIndex((v,i)=>v!==b[i]);
      return k<0?a.length<b.length:a[k]<b[k];
    }
    function visit(i,cost,value,ids){
      if(cost>budget) return;
      if(i===jobs.length){
        if(value>best[0]||value===best[0]&&(cost<best[1]||cost===best[1]&&earlier(ids,best[2])))
          best=[value,cost,ids];
        return;
      }
      const [days,gain,requires]=jobs[i];
      visit(i+1,cost,value,ids);
      if(!requires||ids.includes(requires)) visit(i+1,cost+days,value+gain,[...ids,i+1]);
    }
    visit(0,0,0,[]);
    return best;
  },
  migration([checkpoint,target,supported,events]){
    const log=new Map(events),gaps=[],unsupported=[];
    let contiguous=checkpoint;
    for(let i=checkpoint+1;i<=target;i++){
      if(!log.has(i)) gaps.push(i);
      else {
        if(!gaps.length) contiguous=i;
        if(!supported.includes(log.get(i))) unsupported.push(i);
      }
    }
    return [contiguous,gaps,unsupported,Number(!gaps.length&&!unsupported.length)];
  },
  product([tenant,generation,replies]){
    const durable=new Set(),shown=new Set(),announcements=[],ignored=[];
    replies.forEach(([owner,intent,version,receipt],i)=>{
      durable.add(JSON.stringify([owner,intent]));
      if(owner!==tenant||generation!==version||shown.has(intent)){ignored.push(i);return;}
      shown.add(intent);
      announcements.push(receipt);
    });
    return [durable.size,announcements,ignored];
  },
  platform([limit,zones,capacity,queue,seconds]){
    const fleet=zones.reduce((s,n)=>s+n,0);
    let served=0,dropped=0,first=-1;
    for(const [i,[lost,n]] of seconds.entries()){
      const work=queue+n;
      const used=Math.min(limit,fleet-(zones[lost]??0),work);
      served+=used;
      queue=Math.min(capacity,work-used);
      const overflow=work-used-queue;
      if(overflow&&first===-1) first=i;
      dropped+=overflow;
    }
    return [served,queue,dropped,first];
  },
  assurance([required,fleet,tested,approved,rows]){
    const current=new Map(rows),ok=[],wrong=[],absent=[];
    for(const id of ordered(fleet)){
      if(!current.has(id)) absent.push(id);
      else (current.get(id)===required?ok:wrong).push(id);
    }
    const deploy=ok.length>0&&!wrong.length&&!absent.length&&approved.includes(required)&&tested.includes(required);
    return [ok,wrong,absent,Number(deploy)];
  },
  incident([cutoff,critical,old,rows,check]){
    const next=new Set(rows.filter(([,t])=>t<=cutoff).map(([id])=>id));
    const lost=[],gained=[];
    for(const id of ordered(critical)){
      if(old.includes(id)&&!next.has(id)) lost.push(id);
      if(!old.includes(id)&&next.has(id)) gained.push(id);
    }
    return [next.size,lost,gained,Number(check>=0&&check<=cutoff)];
  },
  continuity([generation,required,rows]){
    const last=new Map(rows.map(([k,bytes,ready])=>[k,{bytes,ready}]));
    const ok=[],blocked=[],unknown=[];
    for(const id of ordered(required)){
      const observation=last.get(id);
      const bytes=observation?.bytes;
      if(bytes?.length!==2||!bytes.every(n=>Number.isInteger(n)&&n>=0&&n<=255)){
        unknown.push(id);
        continue;
      }
      const value=bytes[0]*256+bytes[1];
      (value===generation&&observation.ready===1?ok:blocked).push(id);
    }
    return [ok,blocked,unknown];
  },
  evaluation([fixed,capacity,rows]){
    const passed=new Map();
    let cost=fixed,time=0;
    for(const [id,correct,authorized,minutes,expense] of rows){
      passed.set(id,passed.get(id)!==false&&correct===1&&authorized===1);
      cost+=expense;
      time+=minutes;
    }
    const eligible=ordered(passed.keys()).filter(id=>passed.get(id));
    const n=eligible.length;
    return [eligible,cost,time,n?Math.ceil(cost/n):-1,Number(n>=2&&n===passed.size&&time<=capacity)];
  }
};
