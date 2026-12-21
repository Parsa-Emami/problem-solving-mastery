// Small executable oracles for the public contracts. The project extensions are separate student work.
export const reference = {
  "craft": spans=>{
   const delta=new Map();
   for(const [a,b] of spans){
     delta.set(a,(delta.get(a)??0)+1);
     delta.set(b,(delta.get(b)??0)-1);
   }
   let active=0,peak=0,duration=0,previous=0;
   for(const t of [...delta.keys()].sort((a,b)=>a-b)){
     if(active>peak){peak=active;duration=0;}
     if(active===peak&&peak>0) duration+=t-previous;
     active+=delta.get(t);
     previous=t;
   }
   return [peak,duration];
  },
  "archlab": ([failed,edges])=>{
   const seen=new Set([failed]);
   for(const node of seen) for(const [from,to] of edges) if(to===node) seen.add(from);
   return [...seen].sort((a,b)=>a-b);
  },
  "stacklab": ([base,draft,server])=>{
   const conflicts=[];
   const merged=base.map((v,i)=>{
     if(draft[i]===v) return server[i];
     if(server[i]===v||draft[i]===server[i]) return draft[i];
     conflicts.push(i);
     return server[i];
   });
   return [merged,conflicts];
  },
  "ops": ([min,max,steps])=>steps.flatMap(([a,b,d],i)=>a+b<min||2*(a+d)+b>max?[i]:[]),
  "cloudlab": ([demand,limit,zones])=>{
   const sizes=zones.map(([cores,ips])=>Math.min(Math.floor(cores/2),ips));
   const safe=Math.min(limit,sizes.reduce((x,y)=>x+y,0)-Math.max(0,...sizes));
   return [safe,Math.max(0,demand-safe)];
  },
  "devsecops": ([now,rows])=>rows.flatMap(([id,test,author,review,end,on])=>id===test&&author!==review&&now<end&&on===1?[id]:[]),
  "ceh": ([assets,rows])=>{
   const latest=new Map(rows);
   let pass=0,fail=0,missing=0;
   for(const id of new Set(assets)){
     if(!latest.has(id)) missing++;
     else if(latest.get(id)) pass++;
     else fail++;
   }
   return [pass,fail,missing,pass+missing];
  },
  "pen200": ([grants,rows])=>rows.flatMap(([id,t],i)=>grants.some(([a,l,r])=>a===id&&l<=t&&t<r)?[]:[i]),
  "pen210": ([rev,start,lag,zones,acks])=>[...new Set(zones)].filter(id=>!acks.some(([z,v,t])=>z===id&&v===rev&&t>=start&&t<=start+lag)).sort((a,b)=>a-b),
  "web200": ([tenant,ids,orders])=>{
   const allowed=new Set(orders.filter(([,t,ok])=>t===tenant&&ok===1).map(([id])=>id));
   return ids.every(id=>allowed.has(id))?new Set(ids).size:0;
  },
  "soc200": ([end,paused,received])=>{
   const expected=new Set(Array.from({length:end},(_,i)=>i).filter(i=>!paused.includes(i)));
   const valid=received.filter(t=>expected.has(t)),count=new Set(valid).size;
   return [expected.size-count,valid.length-count,received.length-valid.length];
  },
  "th200": ([cap,weight,rules])=>rules.reduce(([best,cost],[tp,fp,fn],i)=>{
   const next=fp+weight*fn;
   return tp+fp<=cap&&(best<0||next<cost)?[i,next]:[best,cost];
  },[-1,-1]),
  "ir200": ([early,late,restore,check,pauses])=>[late,early].map(start=>check-start-pauses.reduce((n,[a,b])=>n+Math.max(0,Math.min(b,check)-Math.max(start,a)),0)),
  "pen300": paths=>[...new Set(paths[0])].filter(id=>paths.every(p=>p.includes(id))).sort((a,b)=>a-b),
  "web300": ([total,rows])=>{
   const seen=new Set(),accepted=[];
   for(const [id,n] of rows){
     if(seen.has(id)) continue;
     seen.add(id);
     if(n>0&&n<=total){total-=n;accepted.push(id);}
   }
   return [total,accepted];
  },
  "exp301": ([bytes,h,w,r])=>!w||h>bytes||Math.floor((bytes-h)/w)<r?[-1,-1]:[Math.floor((bytes-h)/w)-r,(bytes-h)%w],
  "ai300": ([free,events])=>{
   const used=new Set(),active=new Map();
   for(const [id,n] of events){
     if(!n&&active.has(id)){free+=active.get(id);active.delete(id);}
     if(n>0&&n<=free&&!used.has(id)){free-=n;active.set(id,n);used.add(id);}
   }
   return [free,[...active.keys()].sort((a,b)=>a-b)];
  },
  "architecture": ([owner,calls])=>{
   const pairs=new Set();
   let rate=0;
   for(const [a,b,n] of calls) if(n>0&&owner[a]!==owner[b]){rate+=n;pairs.add(owner[a]+":"+owner[b]);}
   return [rate,pairs.size];
  },
  "design": ([cap,batches])=>{
   let lost=0,q=0,peak=0;
   for(const [n,k] of batches){
     lost+=Math.max(0,q+n-cap);
     q=Math.min(cap,q+n);
     peak=Math.max(peak,q);
     q=Math.max(0,q-k);
   }
   return [lost,q,peak];
  },
  "fullstack": events=>{
   let open=null,value=-1;
   return events.map(([g,v])=>{
     if(v===-1){open=g;value=-1;}
     else if(open===g){value=v;open=null;}
     return value;
   });
  },
  "node": ([workers,jobs])=>{
   const ready=Array(workers).fill(0);
   return jobs.map(d=>{
     const i=ready.indexOf(Math.min(...ready));
     ready[i]+=d;
     return ready[i];
   });
  },
  "backend": ([rows,cursor,limit])=>rows.filter(([t,id])=>!cursor.length||t<cursor[0]||(t===cursor[0]&&id<cursor[1])).sort(([a,x],[b,y])=>b-a||y-x).slice(0,limit).map(r=>r[1]),
  "mastery-24": ([target,values])=>{
   let left=0,sum=0,best=[0,-1];
   for(let i=0;i<values.length;i++){
     sum+=values[i];
     while(sum>=target){
       if(!best[0]||i-left+1<best[0]) best=[i-left+1,left];
       sum-=values[left++];
     }
   }
   return best;
  },
  "principal-90": ([limit,options])=>{
   const best=Array(limit+1).fill(0);
   for(const [cost,gain] of options) for(let i=limit;i>=cost;i--) best[i]=Math.max(best[i],best[i-cost]+gain);
   return [best[limit],best.indexOf(best[limit])];
  },
  "interview-90": rows=>{
   const out=[];
   let free=-Infinity;
   for(const [a,b,i] of rows.map(([a,b],i)=>[a,b,i]).sort((x,y)=>x[1]-y[1]||x[2]-y[2])){
     if(a>=free){out.push(i);free=b;}
   }
   return out;
  },
  "devops-60": ([k,bad,samples])=>{
   let total=0,errors=0;
   const out=[];
   samples.forEach(([n,e],i)=>{
     total+=n;errors+=e;
     if(i>=k){total-=samples[i-k][0];errors-=samples[i-k][1];}
     if(i+1>=k&&total&&errors*1000>bad*total) out.push(i);
   });
   return out;
  },
  "network": ([limit,stages])=>{
   let elapsed=0,n=0;
   for(const [ms,ok] of stages){
     elapsed+=ms;
     if(elapsed>limit) return [n,limit];
     if(!ok) break;
     n++;
   }
   return [n,elapsed];
  },
  "red-readiness-90": ([scope,a,b])=>{
   const x=new Map(a),y=new Map(b),out=[0,0,0];
   for(const id of new Set(scope)) out[!x.has(id)||!y.has(id)?2:x.get(id)===y.get(id)?0:1]++;
   return out;
  },
  "reverse-90": xs=>xs.map(x=>{
   const n=Math.min(12,x);
   return 2*((x^5)&15)+(x<8?3:7)+n*(n-1)/2;
  }),
  "social-90": ([now,max,rows])=>rows.flatMap(([id,v,a,t])=>v&&a&&t<=now&&now-t<max?[id]:[]),
  "appsec": ([creator,rev,events])=>{
   const current=new Map();
   for(const [id,r,ok] of events) if(id!==creator&&r===rev) current.set(id,ok);
   return [...current.keys()].filter(id=>current.get(id)).sort((a,b)=>a-b);
  },
  "identity": ([t,grants])=>grants.reduce((n,[a,b])=>a<t?Math.max(n,b-t):n,0),
  "cloud": ([required,paths])=>{
   const gaps=new Set(),indexes=[];
   paths.forEach((path,i)=>{
     const missing=required.filter(id=>!path.includes(id));
     if(missing.length) indexes.push(i);
     for(const id of missing) gaps.add(id);
   });
   return [indexes,[...gaps].sort((a,b)=>a-b)];
  },
  "containers": ([rev,min,snapshots])=>snapshots.findIndex(rows=>rows.filter(([r,ok,safe])=>r===rev&&ok&&safe).length<min),
  "supply": ([a,b])=>{
   const key=row=>JSON.stringify(row);
   const diff=(x,y)=>new Set(x.map(key)).difference(new Set(y.map(key))).size;
   return [diff(a,b),diff(b,a)];
  },
  "detection": ([truth,alerts])=>{
   const actual=new Set(truth),seen=new Set(alerts);
   const hit=[...seen].filter(n=>actual.has(n)).length;
   return [hit,seen.size-hit,actual.size-hit,alerts.length-seen.size];
  },
  "response": ([t,rto,rpo,rows])=>rows.reduce((best,[time,duration,ok],i)=>{
   if(!ok||duration>rto||time>t||t-time>rpo) return best;
   return best<0||time>rows[best][0]||(time===rows[best][0]&&duration<rows[best][1])?i:best;
  },-1),
  "patch": ([now,rows])=>{
   const late=rows.filter(([,due,need,,live])=>now>=due&&live<need);
   return [late.map(r=>r[0]),late.filter(r=>r[3]>=r[2]).map(r=>r[0])];
  },
  "privacy": ([ids,edges,held])=>{
   const seen=new Set(ids);
   for(const id of seen) for(const [a,b] of edges) if(a===id) seen.add(b);
   const sorted=[...seen].sort((a,b)=>a-b);
   return [sorted.filter(n=>!held.includes(n)),sorted.filter(n=>held.includes(n))];
  },
  "agents": ([rev,allowed,grants,requests])=>[...new Set(requests)].filter(id=>allowed.includes(id)&&grants.some(([a,v])=>a===id&&v===rev)),
};
