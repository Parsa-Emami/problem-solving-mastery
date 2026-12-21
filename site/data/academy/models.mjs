// The browser and offline runner share the exact same fixtures. Expected outputs
// are literal observations, never computed by the candidate or reference function.
function suite(title,contract,base,examples,reference) {
  const cases=examples.map(([label,expected,patch])=>({label,expected,input:{...base,...patch}}));
  const valid=(field,value)=>{
    if(Array.isArray(field)) return Array.isArray(value) && value.length<=100 &&
      value.every(v=>typeof v==='string' && /^[A-Za-z0-9_-]{1,64}$/.test(v));
    if(typeof field==='number') return Number.isSafeInteger(value) && value>=0 && value<=1_000_000;
    if(typeof field==='boolean') return typeof value==='boolean';
    return typeof value==='string' && /^[A-Za-z0-9_-]{1,64}$/.test(value);
  };
  const run=input=>{
    if(!input || Array.isArray(input) || typeof input!=='object' ||
        Object.keys(input).length!==Object.keys(base).length ||
        Object.entries(base).some(([k,v])=>!Object.hasOwn(input,k) || !valid(v,input[k])))
      throw Error('Keep the fixture keys and types. Use whole numbers 0–1,000,000 and short labels.');
    return reference(input);
  };
  return {title,contract,cases,run};
}
export const models={
  craft:suite('Delivery health',
    'Return the failed percentage of deployments and mean recovery in minutes for closed failures. Round both to two decimals. Return null for an empty denominator and invalid for inconsistent counts or positive minutes without closures.',
    {deploys:10,failed:2,closed:2,minutes:40},[
      ['Two recovered',{percent:20,mean:20}],
      ['Still open',{percent:20,mean:6},{closed:1,minutes:6}],
      ['No incidents',{percent:0,mean:null},{failed:0,closed:0,minutes:0}],
      ['No releases',{percent:null,mean:null},{deploys:0,failed:0,closed:0,minutes:0}],
      ['Check precision',{percent:33.33,mean:20},{deploys:6}],
      ['Impossible record','invalid',{closed:3}],
    ],({deploys,failed,closed,minutes})=>closed>failed||failed>deploys||(!closed&&minutes)?'invalid':
      {percent:deploys?Math.round(failed*10000/deploys)/100:null,mean:closed?Math.round(minutes*100/closed)/100:null}),
  archlab:suite('Reader compatibility',
    'A new reader accepts either total or totalCents. A legacy reader requires total. Return the names of incompatible active reader classes, legacy first. Both fields are assumed to express the same amount.',
    {total:true,totalCents:false,legacy:true,modern:true},[
      ['Original',[]],['Dual write',[],{totalCents:true}],
      ['Premature removal',['legacy'],{total:false,totalCents:true}],
      ['Retired reader',[],{total:false,totalCents:true,legacy:false}],
      ['Empty message',['legacy','modern'],{total:false}],
      ['Only modern',['modern'],{total:false,legacy:false}],
    ],x=>[...(x.legacy&&!x.total?['legacy']:[]),...(x.modern&&!x.total&&!x.totalCents?['modern']:[])]),
  stacklab:suite('Receipt reconciliation',
    'Ignore a different operation ID first. For matching IDs, 200 or 201 with a valid receipt confirms. A documented 409 capacity refusal permits editing. Other results, including status 0, mean reconcile.',
    {active:'A',received:'A',status:201,valid:true,problem:'none'},[
      ['Created','confirm'],['Replayed','confirm',{status:200}],
      ['Stale response','ignore',{received:'B'}],['Uncertain','reconcile',{status:0}],
      ['Sold out','edit',{status:409,problem:'capacity',valid:false}],
      ['Ambiguous body','reconcile',{valid:false}],
    ],x=>x.active!==x.received?'ignore':[200,201].includes(x.status)&&x.valid?'confirm':
      x.status===409&&x.problem==='capacity'?'edit':'reconcile'),
  ops:suite('Canary decision',
    'Reject impossible counts as invalid. Require at least 100 requests in each cohort. Below that return wait. If the baseline exceeds 1% bad return incident. Otherwise roll back when the canary exceeds baseline by more than one percentage point. All other cases promote.',
    {base:1000,errors:5,canary:200,bad:2},[
      ['Comparable','promote'],['Small cohort','wait',{canary:99}],
      ['Boundary','promote',{bad:3}],['Regression','rollback',{bad:4}],
      ['Shared incident','incident',{errors:11,bad:10}],['Impossible','invalid',{bad:201}],
    ],x=>x.bad>x.canary||x.errors>x.base?'invalid':Math.min(x.base,x.canary)<100?'wait':
      x.errors*100>x.base?'incident':100*(x.bad*x.base-x.errors*x.canary)>x.base*x.canary?'rollback':'promote'),
  cloudlab:suite('Worst zone loss',
    'Remove the largest of three zone capacities. Limit remaining throughput by the shared database. Return surviving throughput and unmet demand, both in requests per second.',
    {a:40,b:40,c:40,database:100,demand:90},[
      ['One zone lost',{surviving:80,deficit:10}],
      ['Skewed fleet',{surviving:80,deficit:10},{b:80}],
      ['Shared limit',{surviving:60,deficit:30},{database:60}],
      ['Exact supply',{surviving:80,deficit:0},{demand:80}],
      ['Zero demand',{surviving:80,deficit:0},{demand:0}],
      ['Single zone',{surviving:0,deficit:90},{a:0,c:0}],
    ],({a,b,c,database,demand})=>{
      const surviving=Math.min(database,a+b+c-Math.max(a,b,c));
      return {surviving,deficit:Math.max(0,demand-surviving)};
    }),
  devsecops:suite('Promotion evidence',
    'List every blocker in order. Require trusted builder, matching revision, matching digest label and passing tests. These labels stand for previously authenticated evidence. This simulation does not verify signatures.',
    {trusted:true,revision:'r2',tested:'r2',digest:'d2',subject:'d2',green:true},[
      ['All verified',[]],['Unknown origin',['builder'],{trusted:false}],
      ['Old run',['revision'],{tested:'r1'}],['Different bytes',['digest'],{subject:'d1'}],
      ['Failing suite',['tests'],{green:false}],
      ['Multiple blockers',['builder','revision','digest','tests'],{trusted:false,tested:'r1',subject:'d1',green:false}],
    ],x=>[!x.trusted&&'builder',x.revision!==x.tested&&'revision',x.digest!==x.subject&&'digest',!x.green&&'tests'].filter(Boolean)),
  ceh:suite('Scope and consent',
    'Allow only the listed fixture when consent is active, the action is review and time in minutes lies in the half-open window [start,end). Everything else stops.',
    {asset:'ledger',allowed:'ledger',consent:true,action:'review',start:10,end:20,minute:15},[
      ['In window','allow'],['At start','allow',{minute:10}],['At expiry','stop',{minute:20}],
      ['Different asset','stop',{asset:'partner'}],['Consent withdrawn','stop',{consent:false}],
      ['Unapproved action','stop',{action:'change'}],
    ],x=>x.consent&&x.asset===x.allowed&&x.action==='review'&&x.minute>=x.start&&x.minute<x.end?'allow':'stop'),
  pen200:suite('Finding lifecycle',
    'Return outside for missing scope, unconfirmed without reproduction, open without a fix, retest for an older or failed verification, and closed only on a passed current retest. Evaluate in that order.',
    {scope:true,reproduced:true,fixed:true,revision:'r2',checked:'r2',passed:true},[
      ['Verified','closed'],['Withdrawn','outside',{scope:false}],
      ['Low confidence','unconfirmed',{reproduced:false}],['Pending change','open',{fixed:false}],
      ['Old receipt','retest',{checked:'r1'}],['Failed verification','retest',{passed:false}],
    ],x=>!x.scope?'outside':!x.reproduced?'unconfirmed':!x.fixed?'open':x.revision!==x.checked||!x.passed?'retest':'closed'),
  pen210:suite('Wireless authorization matrix',
    'Known roles guest, staff and admin may use public. Managed staff and managed admins may also use internal. Only a managed admin may use controller. Deny all other pairs.',
    {role:'guest',destination:'public',managed:false},[
      ['Visitor',true],['Guest boundary',false,{destination:'internal'}],
      ['Staff service',true,{role:'staff',managed:true,destination:'internal'}],
      ['Unmanaged admin',false,{role:'admin',destination:'controller'}],
      ['Admin service',true,{role:'admin',destination:'controller',managed:true}],
      ['Unknown role',false,{role:'other'}],
    ],x=>x.destination==='public'?['guest','staff','admin'].includes(x.role):
      x.managed&&(x.destination==='internal'?['staff','admin'].includes(x.role):x.destination==='controller'&&x.role==='admin')),
  web200:suite('Receipt read policy',
    'Return 200 only for an active receipt owned by the authenticated member in the same tenant. Otherwise return the same 404 in every case.',
    {member:true,tenant:'A',scope:'A',owner:'u1',actor:'u1',active:true},[
      ['Owner',200],['Other tenant',404,{tenant:'B'}],['Other buyer',404,{owner:'u2'}],
      ['Archived',404,{active:false}],['Revoked',404,{member:false}],['New owner',200,{actor:'u2',owner:'u2'}],
    ],x=>x.member&&x.tenant===x.scope&&x.owner===x.actor&&x.active?200:404),
  soc200:suite('Event coverage',
    'Count duplicate arrivals after the first per ID. Return missing and unexpected unique IDs in first-seen input order. Treat expected as a set.',
    {expected:['A','B','C','D'],received:['A','B','B','C']},[
      ['Gap',{duplicates:1,missing:['D'],unexpected:[]}],
      ['Out of order',{duplicates:0,missing:[],unexpected:[]},{received:['D','C','B','A']}],
      ['Unexpected',{duplicates:0,missing:['C','D'],unexpected:['E']},{received:['E','A','B']}],
      ['Silent',{duplicates:0,missing:['A','B','C','D'],unexpected:[]},{received:[]}],
      ['Repeated expectation',{duplicates:1,missing:[],unexpected:['B','C']},{expected:['A','A']}],
      ['Empty',{duplicates:0,missing:[],unexpected:[]},{expected:[],received:[]}],
    ],x=>{
      const want=new Set(x.expected),seen=new Set(x.received);
      return {duplicates:x.received.length-seen.size,missing:[...want].filter(id=>!seen.has(id)),unexpected:[...seen].filter(id=>!want.has(id))};
    }),
  th200:suite('Detection quality',
    'Compute precision and recall as fractions rounded to three decimal places. Use null for ratios with no denominator. Minutes equal all alerts times minutes per alert. tp, fp and fn denote true positives, false positives and false negatives.',
    {tp:8,fp:2,fn:4,minutes:4},[
      ['Mixed',{precision:0.8,recall:0.667,minutes:40}],
      ['No alert',{precision:null,recall:0,minutes:0},{tp:0,fp:0}],
      ['All missed and noisy',{precision:0,recall:0,minutes:8},{tp:0}],
      ['No positive labels',{precision:0,recall:null,minutes:8},{tp:0,fn:0}],
      ['Perfect',{precision:1,recall:1,minutes:32},{fp:0,fn:0}],
      ['Rare',{precision:0.091,recall:1,minutes:440},{tp:10,fp:100,fn:0}],
    ],({tp,fp,fn,minutes})=>{
      const ratio=d=>d?Math.round(1000*tp/d)/1000:null;
      return {precision:ratio(tp+fp),recall:ratio(tp+fn),minutes:(tp+fp)*minutes};
    }),
  ir200:suite('Recovery objectives',
    'Times are absolute minutes. Reject reversed chronology as invalid. Report point and time as booleans using inclusive limits for lost history (rpo) and recovery duration (rto). Time fails until user verification succeeds.',
    {data:54,disruption:60,restored:78,rpo:5,rto:20,verified:true},[
      ['Point missed',{point:false,time:true}],['Both boundaries',{point:true,time:true},{rpo:6,rto:18}],
      ['Late',{point:true,time:false},{data:60,restored:90}],
      ['Still unverified',{point:true,time:false},{data:60,verified:false}],
      ['Both missed',{point:false,time:false},{restored:81}],['Reversed','invalid',{data:61}],
    ],x=>x.data>x.disruption||x.disruption>x.restored?'invalid':
      {point:x.disruption-x.data<=x.rpo,time:x.verified&&x.restored-x.disruption<=x.rto}),
  pen300:suite('Control resilience',
    'Return hold without independent recovery. Otherwise restrict to approved public read-only material if authority or evidence is stale. Return normal only with all three controls.',
    {authority:true,fresh:true,recovery:true},[
      ['Healthy','normal'],['Grant unknown','restricted',{authority:false}],
      ['Audit lag','restricted',{fresh:false}],['Recovery absent','hold',{recovery:false}],
      ['Correlated','restricted',{authority:false,fresh:false}],
      ['All absent','hold',{authority:false,fresh:false,recovery:false}],
    ],x=>!x.recovery?'hold':x.authority&&x.fresh?'normal':'restricted'),
  web300:suite('Atomic approval decision',
    'Return denied for a tenant mismatch or self-review. Return stale if the expected version differs from the stored one. Otherwise return the next numeric version. No data is written by the model.',
    {tenant:'A',scope:'A',actor:'r2',requester:'r1',expected:3,current:3},[
      ['Approval',4],['Wrong organization','denied',{scope:'B'}],['Self-review','denied',{actor:'r1'}],
      ['Second approval','stale',{current:4}],['Priority','denied',{current:4,scope:'B'}],['Fresh',5,{expected:4,current:4}],
    ],x=>x.tenant!==x.scope||x.actor===x.requester?'denied':x.expected!==x.current?'stale':x.current+1),
  exp301:suite('Bounded append',
    'Use abstract byte counts only. Return invalid for inconsistent used length, refuse for insufficient free space and otherwise return the new used length. Do not allocate a buffer.',
    {capacity:12,used:9,append:2},[
      ['Fits',11],['Exact',12,{append:3}],['Too large','refuse',{append:4}],
      ['No change',9,{append:0}],['Inconsistent','invalid',{used:13}],['Empty',0,{capacity:0,used:0,append:0}],
    ],x=>x.used>x.capacity?'invalid':x.append>x.capacity-x.used?'refuse':x.used+x.append),
  ai300:suite('Single-use approval',
    'Return eligible only for an exact immutable proposal match with live authority, an unspent approval and no shutdown. Otherwise return hold. No external action occurs.',
    {proposal:'p1',approval:'p1',live:true,spent:false,shutdown:false},[
      ['Current','eligible'],['New effect','hold',{proposal:'p2'}],['Withdrawn','hold',{live:false}],
      ['Already used','hold',{spent:true}],['Stopped','hold',{shutdown:true}],['Fresh pair','eligible',{proposal:'p2',approval:'p2'}],
    ],x=>x.proposal===x.approval&&x.live&&!x.spent&&!x.shutdown?'eligible':'hold'),
};
