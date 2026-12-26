// Synthetic classroom records only. Each defect relaxes one local rule so
// learners can see which observations distinguish it from the reference.
const label = value => typeof value === 'string' && value.trim().length > 0;
const count = value => Number.isSafeInteger(value) && value >= 0;
const same = (a,b) => label(a) && a === b;

function projections(queries, skipTeam = false) {
  return queries.map(({actor:a,ticket:t}) => {
    if (!a || !t || !label(a.id) || !label(t.ID)) return null;
    const {ID,status,publicNote,internalNote,routingCode} = t;
    if (a.role === 'owner' && same(a.id,t.owner)) return {ID,status,publicNote};
    if (a.role === 'agent' && same(a.id,t.agent) && (skipTeam || same(a.team,t.team)))
      return {ID,status,publicNote,internalNote};
    if (a.role === 'worker' && same(a.queue,t.queue)) return {ID,routingCode};
    return null;
  });
}

function enrollment({account,verification,events}, allowStale = false) {
  // The event index is the local exercise clock. Only status labels leave this function.
  const state = {P:'active',Q:'active',R:'inactive',next:'none',notices:0,audit:[]};
  let verified = false, finished;
  for (const [time,[action,id]] of events.entries()) {
    let outcome = 'rejected';
    if (action === 'report' && state.P === 'active') {
      state.P = 'reported';
      state.next = 'verify';
      outcome = 'recorded';
    } else if (action === 'invalidate' && state.P === 'reported') {
      verified = verification === 'fresh' || (allowStale && verification === 'stale');
      if (verified) {
        state.P = 'invalid';
        state.next = 'enroll';
        state.notices++;
        outcome = 'done';
      } else {
        if (verification === 'unavailable') state.Q = 'unavailable';
        state.next = 'recovery desk';
        outcome = 'referred';
      }
    } else if (action === 'bind' && verified && label(id)) {
      if (!finished) {
        finished = id;
        state.R = 'active';
        state.next = 'none';
        state.notices++;
        outcome = 'done';
      } else if (id === finished) outcome = 'duplicate';
    } else if (action === 'fail' && verified && !finished) outcome = 'failed';
    state.audit.push([account,action,outcome,time]);
  }
  return state;
}

function permission({actions,identity,boundary,organization,deny}, ignoreDeny = false) {
  return actions.map(action => {
    const flags = [identity,boundary,organization,deny].map(list => list.includes(action));
    const verdict = !ignoreDeny && flags[3] ? 'explicit' :
      flags.slice(0,3).every(Boolean) ? 'allow' : 'missing';
    return [action,...flags,verdict];
  });
}

function inspectPod(spec, skipEphemeral = false) {
  const {securityContext:pod = {}} = spec;
  const issues = [];
  const profileOK = v => ['RuntimeDefault','Localhost'].includes(v);
  if (pod.runAsNonRoot === false) issues.push('pod/nonroot');
  if (pod.seccompProfile && !profileOK(pod.seccompProfile.type)) issues.push('pod/seccomp');
  const groups = ['initContainers','containers','ephemeralContainers'];
  for (const key of groups) {
    if (skipEphemeral && key === 'ephemeralContainers') continue;
    for (const {name,securityContext:c = {}} of spec[key] ?? []) {
      if ((c.runAsNonRoot ?? pod.runAsNonRoot) !== true) issues.push(name+'/nonroot');
      if (!profileOK((c.seccompProfile ?? pod.seccompProfile)?.type)) issues.push(name+'/seccomp');
      if (c.allowPrivilegeEscalation !== false) issues.push(name+'/escalation');
      const {drop,add = []} = c.capabilities ?? {};
      if (!Array.isArray(drop) || !drop.includes('ALL') || !Array.isArray(add) ||
          add.some(x => x !== 'NET_BIND_SERVICE')) issues.push(name+'/capabilities');
    }
  }
  return issues;
}

function matching({request,records}, missingIsWildcard = false) {
  return records.map(record => {
    const missing = [], mismatch = [];
    for (const field of ['subject','builder','revision','mode']) {
      if (!label(record[field])) missing.push(field);
      else if (record[field] !== request[field]) mismatch.push(field);
    }
    return {id:record.id,missing,mismatch,approved:!mismatch.length && (missingIsWildcard || !missing.length)};
  });
}

function adapt(events, coerce = false) {
  const perJob = new Map();
  const rows = events.map(([job,schema,value]) => {
    let result = 'unknown';
    if (schema === 'v1' && (value === 'allow' || value === 'deny')) result = value;
    if (schema === 'v2' && (coerce || typeof value === 'boolean')) result = value ? 'allow' : 'deny';
    if (!perJob.has(job)) perJob.set(job,new Set());
    perJob.get(job).add(result);
    return [job,schema,result];
  });
  const groups = {allow:[],deny:[],conflict:[],unknown:[]};
  for (const [job,seen] of perJob) {
    const group = seen.has('allow') && seen.has('deny') ? 'conflict' :
      seen.has('unknown') ? 'unknown' : seen.has('deny') ? 'deny' : 'allow';
    groups[group].push(job);
  }
  return {rows,...groups,cutover:rows.length > 0 && !groups.conflict.length && !groups.unknown.length};
}

function recovery({steps,available,goal}, ignoreAvailability = false) {
  if (!Array.isArray(steps) || steps.length !== 5 || ![...steps,available,goal].every(count)) return null;
  const [approval,restore,prep,replay,validation] = steps;
  const ready = approval + Math.max(restore,prep);
  const done = ready + replay;
  const validate = ignoreAvailability ? done : Math.max(available,done);
  const finish = validate + validation;
  if (!count(finish)) return null;
  const critical = validate > done ? 'validator' : restore === prep ? 'both' : restore > prep ? 'restore' : 'prep';
  return {times:[[0,approval],[approval,approval+restore],[approval,approval+prep],[ready,done],[validate,finish]],
    critical,slack:goal-finish};
}

function waves({target,floor,window,returnAt = null,failure = false}, freeEarly = false) {
  // One additional offline unit can return between waves. Never include it in target.
  if (![target,floor,window].every(count) || target < floor || target > 1000 ||
      typeof failure !== 'boolean' || (returnAt !== null && !count(returnAt))) return null;
  const length = freeEarly ? 8 : 12;
  let remaining = target, start = 0, halt = false;
  const rows = [];
  const healthy = t => target + Number(returnAt !== null && t >= returnAt);
  while (remaining && start + length <= window) {
    const capacity = healthy(start) - floor;
    if (!capacity) {
      if (returnAt === null || returnAt <= start || returnAt+length > window) break;
      start = returnAt;
      continue;
    }
    const count = Math.min(capacity,remaining);
    remaining -= count;
    if (failure) {
      remaining++;
      halt = true;
    }
    rows.push([start,start+length,count,healthy(start)-count,remaining]);
    start += length;
    if (halt) break;
  }
  return {rows,remaining,halt,slots:healthy(start)-floor-Number(halt)};
}

// C was suppressed under the public threshold, so enumerate its five possible values.
// A and B each met the release threshold. Unknown counts have no artificial upper bound.
function hidden(reports, ignoreEarlier = false) {
  const facts = ignoreEarlier ? reports.slice(-1) : reports;
  const candidates = [];
  for (let c=0; c<5; c++) {
    const a = new Set(), b = new Set(), sum = new Set();
    for (const r of facts) {
      if ('A' in r) a.add(r.A);
      if ('B' in r) b.add(r.B);
      if ('AC' in r) a.add(r.AC-c);
      if ('BC' in r) b.add(r.BC-c);
      if ('total' in r) sum.add(r.total-c);
    }
    if ([a,b,sum].some(values=>values.size > 1)) continue;
    const [x]=a,[y]=b,[total]=sum;
    if ((a.size && x<5) || (b.size && y<5)) continue;
    if (sum.size && (total < (x??5)+(y??5) || (a.size && b.size && x+y!==total))) continue;
    candidates.push(c);
  }
  return candidates;
}

function dispatch({selected,present,job,calls}, skipComparison = false) {
  // The draft is local to one job. No operation below dispatches an external request.
  const read = new Set(), log = [];
  const scoped = selected.length === 3 && selected.every(label) && new Set(selected).size === 3 && label(job);
  let draft = null, saves = 0, incomplete = false, conflict = false;
  for (const [op,value,where,mode] of calls) {
    let result = 'denied';
    if (scoped && op === 'readSelected' && selected.includes(value) && !read.has(value)) {
      read.add(value);
      if (present.includes(value)) result = 'read';
      else { incomplete = true; result = 'missing'; }
    }
    if (scoped && op === 'saveDraft' && where === 'local' && label(value) &&
        [undefined,'fail','timeout'].includes(mode) && !conflict && saves < 2) {
      saves++;
      if (incomplete || read.size !== selected.length) result = 'incomplete';
      else if (draft) {
        conflict = !skipComparison && draft.content !== value;
        result = conflict ? 'conflict' : 'replayed';
      } else if (mode === 'fail') result = 'failed';
      else {
        draft = {job,content:value};
        result = mode === 'timeout' ? 'timeout' : 'saved';
      }
    }
    log.push([op,result]);
  }
  return {log,draft,send:0,delete:0};
}

function stopDecision({stop,owners,restart}, acceptCoordinator = false) {
  const deadline = stop+2;
  const missed = [0,1].filter(i=>!count(owners[i]) || owners[i]<stop || owners[i]>deadline);
  const authorized = !!restart && (restart[0]==='safety' || (acceptCoordinator && restart[0]==='coordinator'))
    && count(restart[1]) && restart[1]>=stop;
  return {deadline,missed,authorized,paused:!!missed.length || !authorized || owners.some(t=>t>restart[1])};
}

function escalation([relevant,routine,hit,falseAlarm], ignoreLimit = false) {
  if (![relevant,routine,hit,falseAlarm,hit+falseAlarm].every(count) || hit>relevant || falseAlarm>routine) return null;
  const demand = hit+falseAlarm;
  return {matrix:[[hit,relevant-hit],[falseAlarm,routine-falseAlarm]],share:demand?[hit,demand]:null,
    excess:Math.max(0,demand-12),pass:relevant===8 && routine===12 && hit>=7 && (ignoreLimit || demand<=12)};
}

export const cases = {
  appsec:{
    contract:'Map [{actor:{id,role,team?,queue?},ticket:{ID,owner,agent,team,queue,status,publicNote,internalNote,routingCode,...}}] to exact owner, agent or worker projections in order. Denial is null. Each row is a new request.',
    solve:input=>projections(input),
    broken:input=>projections(input,true),
    test(check){
      const visible = {ID:'T1',status:'open',publicNote:'received'};
      const staff = {...visible,internalNote:'triage'};
      const ticket = {...staff,routingCode:'east',owner:'o',agent:'a',team:'blue',queue:'q'};
      const owner = {id:'o',role:'owner'};
      const agent = {id:'a',role:'agent',team:'blue'};
      const worker = {id:'w',role:'worker',queue:'q'};
      const routed = {ID:'T1',routingCode:'east'};
      const ask = (actor,data=ticket)=>({actor,ticket:data});
      check([ask(owner),ask(agent),ask(worker)],[visible,staff,routed],'three allowed projections');
      check([ask({...owner,id:'u'}),ask({...agent,id:'u'}),ask({...worker,queue:'x'})],
        [null,null,null],'wrong owner, unassigned agent and wrong queue');
      check([ask({...agent,team:'red'})],[null],'assigned agent changed teams');
      check([ask(agent),ask({id:'a',role:'agent'})],[staff,null],'team membership revoked between reads');
      check([owner,agent,worker].map(a=>ask(a,{...ticket,costEstimate:12})),[visible,staff,routed],'new data stays private');
      check([ask({role:'owner'},{ID:'T2'}),ask({...owner,role:'unknown'})],[null,null],'missing identity and unknown role');
      check([ask(agent,{...ticket,agent:'b'}),ask({...agent,role:'owner'})],[null,null],'reassignment and role switch');
    }
  },
  identity:{
    contract:'Input {account,verification:fresh|stale|unavailable,events:[[action,enrollmentId?],...]}. Return {P,Q,R,next,notices,audit} with [account,action,outcome,index] per event. Count notices to the original channel only. A report leaves P pending invalidation. Enrollment starts after fresh verification.',
    solve:input=>enrollment(input),
    broken:input=>enrollment(input,true),
    test(check){
      const begin = [['report'],['invalidate']];
      const complete = [...begin,['bind','e1']];
      const input = (events,verification='fresh')=>({account:'U7',verification,events});
      const start = {P:'active',Q:'active',R:'inactive',next:'none',notices:0,audit:[]};
      const reported = {...start,P:'reported',next:'verify',audit:[['U7','report','recorded',0]]};
      const invalid = {...reported,P:'invalid',next:'enroll',notices:1,
        audit:[...reported.audit,['U7','invalidate','done',1]]};
      const bound = {...invalid,R:'active',next:'none',notices:2,audit:[...invalid.audit,['U7','bind','done',2]]};
      check(input([]),start,'active before loss');
      check(input([['report']]),reported,'report alone does not replace a factor');
      check(input(begin),invalid,'fresh verification permits invalidation');
      check(input(complete),bound,'confirmed binding adds the second notice');
      check(input([...begin,['fail','e1']]),{...invalid,audit:[...invalid.audit,['U7','fail','failed',2]]},
        'failed binding retains Q and leaves R inactive');
      check(input([...complete,['bind','e1']]),{...bound,audit:[...bound.audit,['U7','bind','duplicate',3]]},
        'duplicate completion has no new effect');
      check(input([...complete,['bind','e2']]),{...bound,audit:[...bound.audit,['U7','bind','rejected',3]]},
        'different enrollment cannot replace a bound factor');
      const referred = {...reported,next:'recovery desk',audit:[...reported.audit,['U7','invalidate','referred',1]]};
      check(input(begin,'stale'),referred,'stale verification does not authorize maintenance');
      check({...input(complete,'unavailable'),newAddress:'unverified'}, {...referred,Q:'unavailable',
        audit:[...referred.audit,['U7','bind','rejected',2]]},'new address cannot replace an unavailable factor');
    }
  },
  cloud:{
    contract:'Input {actions,identity,boundary,organization,deny}, each an array of action names. Return one [action,identityGrant,boundaryGrant,organizationGrant,explicitDeny,decision] per action. Use Boolean flags and allow, explicit or missing. Explicit denial takes priority in this limited model.',
    solve:input=>permission(input),
    broken:input=>permission(input,true),
    test(check){
      const actions = ['Read','Write','Delete'];
      const policy = {actions,identity:actions,boundary:['Read','Write'],organization:actions,deny:['Write']};
      const read = ['Read',true,true,true,false,'allow'];
      const blocked = ['Write',true,true,true,true,'explicit'];
      const write = ['Write',true,true,true,false,'allow'];
      const limited = ['Delete',true,false,true,false,'missing'];
      check(policy,[read,blocked,limited],'all policy layers');
      check({...policy,deny:[]},[read,write,limited],'organization lifts denial');
      check({...policy,identity:['Read'],deny:[]},[read,['Write',false,true,true,false,'missing'],
        ['Delete',false,false,true,false,'missing']],'boundary cannot create a grant');
      check({...policy,actions:['Read'],organization:[]},[['Read',true,true,false,false,'missing']],'organization silent');
      check({...policy,actions:['Delete'],deny:['Delete']},[['Delete',true,false,true,true,'explicit']],'explicit denial overrides missing allow');
      check({...policy,actions:['List']},[['List',false,false,false,false,'missing']],'unmentioned action');
    }
  },
  containers:{
    contract:'Input a structurally valid Linux Pod spec with securityContext and named container lists. Return violations as name/control strings, first pod defaults, then init, regular and ephemeral containers in order. Check nonroot, seccomp (RuntimeDefault or Localhost), escalation and capabilities (drop ALL, add only NET_BIND_SERVICE), in that order.',
    solve:input=>inspectPod(input),
    broken:input=>inspectPod(input,true),
    test(check){
      const defaults = {runAsNonRoot:true,seccompProfile:{type:'RuntimeDefault'}};
      const drop = {capabilities:{drop:['ALL']}};
      const safe = {allowPrivilegeEscalation:false,...drop};
      const pod = {securityContext:defaults,containers:[{name:'app',securityContext:safe}]};
      const diag = add=>[{name:'diag',securityContext:{...safe,capabilities:{drop:['ALL'],add}}}];
      check({...pod,initContainers:[{name:'init',securityContext:drop}],containers:[...pod.containers,
        {name:'helper',securityContext:{allowPrivilegeEscalation:false}}]},['init/escalation','helper/capabilities'],
        'init and helper are missing different controls');
      check({...pod,initContainers:[{name:'init',securityContext:safe}],
        containers:[...pod.containers,{name:'helper',securityContext:safe}]},[],'minimal edits make the four checks pass');
      check({...pod,ephemeralContainers:diag(['SYS_ADMIN'])},['diag/capabilities'],'ephemeral container adds a forbidden capability');
      check({...pod,ephemeralContainers:diag(['NET_BIND_SERVICE'])},[],'permitted addition after dropping ALL');
      check({...pod,containers:[{name:'a',securityContext:{...safe,runAsNonRoot:false,seccompProfile:{type:'Unconfined'}}}]},
        ['a/nonroot','a/seccomp'],'container overrides both good defaults');
      check({containers:[{name:'app'}]},['app/nonroot','app/seccomp','app/escalation','app/capabilities'],'no defaults');
      check({containers:[{name:'app',securityContext:{...safe,...defaults,seccompProfile:{type:'Localhost',localhostProfile:'demo'}}}]},
        [],'explicit container-level controls');
      check({securityContext:{runAsNonRoot:false},containers:[{name:'app',securityContext:{...safe,...defaults}}]},
        ['pod/nonroot'],'explicitly rejected pod-level setting');
    }
  },
  supply:{
    contract:'Given {request:{subject,builder,revision,mode},records:[{id,...fields}]}, evaluate each already authenticated record independently. Return [{id,missing,mismatch,approved}], listing absent or blank field names separately from contradictory fields in request order. Require all four.',
    solve:input=>matching(input),
    broken:input=>matching(input,true),
    test(check){
      const request = {subject:'D7',builder:'B2',revision:'R9',mode:'release'};
      const a = {id:'A',...request}, b = {...a,id:'B',builder:'B3'}, c = {...a,id:'C',mode:'debug'};
      const d = {id:'D',subject:'D7',builder:'B2',revision:'R10'};
      const revised = {...request,revision:'R10'};
      check({request,records:[a,b,c]},[
        {id:'A',missing:[],mismatch:[],approved:true},
        {id:'B',missing:[],mismatch:['builder'],approved:false},
        {id:'C',missing:[],mismatch:['mode'],approved:false}
      ],'approved builder and mode required');
      check({request:revised,records:[a,b,c,d]},[
        {id:'A',missing:[],mismatch:['revision'],approved:false},
        {id:'B',missing:[],mismatch:['builder','revision'],approved:false},
        {id:'C',missing:[],mismatch:['revision','mode'],approved:false},
        {id:'D',missing:['mode'],mismatch:[],approved:false}
      ],'no splicing the source and mode from different records');
      check({request,records:[{id:'E',subject:'D6',builder:''}]},
        [{id:'E',missing:['builder','revision','mode'],mismatch:['subject'],approved:false}],'blank, absent and contradictory labels');
      check({request:revised,records:[{...d,mode:'release'}]},[{id:'D',missing:[],mismatch:[],approved:true}],'complete revised record');
      check({request,records:[]},[],'no statement provides no match');
    }
  },
  detection:{
    contract:'Map [[job,schema,value?],...] to {rows,allow,deny,conflict,unknown,cutover}. rows preserve [job,schema,result]. Job lists retain first-seen order. Opposed known results conflict, otherwise any unknown blocks a decision. Cut over only with nonempty, resolved evidence.',
    solve:input=>adapt(input),
    broken:input=>adapt(input,true),
    test(check){
      const sample = [['J1','v1','deny'],['J1','v2',false],['J2','v2',true],['J3','v2'],['J4','v1','deny']];
      const rows = [['J1','v1','deny'],['J1','v2','deny'],['J2','v2','allow'],['J3','v2','unknown'],['J4','v1','deny']];
      const clear = {rows:[],allow:[],deny:[],unknown:[],conflict:[],cutover:false};
      check(sample,{...clear,rows,allow:['J2'],deny:['J1','J4'],unknown:['J3']},'duplicate denial and absent Boolean');
      check([...sample,['J2','v1','deny'],['J5','v3','allow']],
        {...clear,rows:[...rows,['J2','v1','deny'],['J5','v3','unknown']],deny:['J1','J4'],conflict:['J2'],unknown:['J3','J5']},
        'schema conflict and unmapped version');
      check(sample.slice(0,2),{...clear,rows:rows.slice(0,2),deny:['J1'],cutover:true},'one review during dual publish');
      check([['K','v2','false']],{...clear,rows:[['K','v2','unknown']],unknown:['K']},'string does not stand for Boolean false');
      check([['K','v1','allow'],['K','v2',null]],{...clear,rows:[['K','v1','allow'],['K','v2','unknown']],unknown:['K']},
        'one unknown pauses the cutover');
      check([],clear,'no evidence does not prove migration readiness');
    }
  },
  response:{
    contract:'Given nonnegative whole minutes {steps:[approval,restore,prep,replay,validation],available,goal}, return {times,critical,slack}. times gives [start,end] by step. critical is restore, prep, both on a tie, or validator if availability delays validation after replay. Slack is goal minus finish. Invalid input returns null.',
    solve:input=>recovery(input),
    broken:input=>recovery(input,true),
    test(check){
      const base = {steps:[5,32,20,12,8],available:0,goal:60};
      const early = {times:[[0,5],[5,37],[5,25],[37,49],[49,57]],critical:'restore',slack:3};
      check(base,early,'parallel branches both precede replay');
      check({...base,available:55},{times:[[0,5],[5,37],[5,25],[37,49],[55,63]],critical:'validator',slack:-3},'late independent sign-off');
      check({...base,available:55,steps:[5,22,20,12,8]},
        {times:[[0,5],[5,27],[5,25],[27,39],[55,63]],critical:'validator',slack:-3},'faster storage alone cannot recover the objective');
      check({...base,available:48},early,'second qualified validator restores the target');
      check({...base,steps:[5,10,35,12,8]},{times:[[0,5],[5,15],[5,40],[40,52],[52,60]],critical:'prep',slack:0},'preparation controls exact deadline');
      check({...base,steps:[5,10,10,12,8]},{times:[[0,5],[5,15],[5,15],[15,27],[27,35]],critical:'both',slack:25},'both branches critical');
      check({...base,steps:[5,32,20,-1,8]},null,'negative duration');
      check({...base,steps:[5,32,20,12]},null,'validation cannot be omitted');
    }
  },
  patch:{
    contract:'Input {target,floor,window,returnAt?,failure?}. Up to 1000 healthy targets plus one offline spare. Use whole minutes and synchronous 8+4 minute waves. A returning spare joins at the next boundary. failure stops after one first-wave target fails. Return {rows,remaining,halt,slots}. Rows give [start,end,size,healthyAtStartAfterRemoval,remaining]. Slots are available at the last finish. Invalid values return null.',
    solve:input=>waves(input),
    broken:input=>waves(input,true),
    test(check){
      const base = {target:11,floor:9,window:60};
      const first = [[0,12,2,9,9],[12,24,2,9,7]];
      check(base,{rows:[...first,[24,36,2,9,5],[36,48,2,9,3],[48,60,2,9,1]],remaining:1,halt:false,slots:2},
        'five full waves leave the eleventh update outstanding');
      check({...base,returnAt:24},{rows:[...first,[24,36,3,9,4],[36,48,3,9,1],[48,60,1,11,0]],remaining:0,halt:false,slots:3},
        'the recovered spare adds one slot but never joins the target');
      check({...base,failure:true},{rows:[[0,12,2,9,10]],remaining:10,halt:true,slots:1},'stop on failed verification');
      check({...base,window:11},{rows:[],remaining:11,halt:false,slots:2},'spare minutes cannot replace verification');
      check({...base,floor:11},{rows:[],remaining:11,halt:false,slots:0},'service floor leaves zero capacity');
      check({target:2,floor:2,window:24,returnAt:12},{rows:[[12,24,1,2,1]],remaining:1,halt:false,slots:1},'wait for a spare when already at the floor');
      check({...base,floor:12},null,'already below the service floor');
      check({...base,floor:11,returnAt:75},{rows:[],remaining:11,halt:false,slots:0},'spare beyond the window cannot supply a slot');
    }
  },
  privacy:{
    contract:'Input a chronological array of partial releases with integer facts A, B, AC (A+C), BC (B+C) or total (A+B+C). A and B are at least 5 and C is suppressed below 5. Return every feasible C in ascending order. [] denotes inconsistent evidence.',
    solve:input=>hidden(input),
    broken:input=>hidden(input,true),
    test(check){
      const prior = {B:11,total:31};
      const any = [0,1,2,3,4];
      check([{A:18,B:11,total:31}],[2],'visible total recovers the suppressed count');
      check([{A:18,B:11}],any,'remove total when there is no previous release');
      check([{A:18,BC:13}],any,'publish a combined category in isolation');
      check([prior,{A:18,B:11}],[2],'earlier total defeats its later removal');
      check([prior,{A:18,BC:13}],[2],'earlier exact B reveals the split');
      check([prior,{AC:20}],any,'coarser release leaves all five possibilities');
      check([{BC:6}],[0,1],'the threshold on B bounds the hidden cell');
      check([{total:10}],[0],'two cells at the threshold force zero');
      check([{A:18},{A:19}],[],'contradictory releases have no joint solution');
    }
  },
  agents:{
    contract:'Input {selected,present,job,calls} with three distinct selected IDs, available IDs and [op,value,destination?,mode?] calls. IDs are nonblank strings. Allow readSelected once per ID and two local saveDraft attempts. Optional modes are fail before commit or timeout after commit. Return {log:[[op,outcome]],draft:null|{job,content},send:0,delete:0}.',
    solve:input=>dispatch(input),
    broken:input=>dispatch(input,true),
    test(check){
      const selected = ['a','b','c'], job = 'J9';
      const reads = selected.map(id=>['readSelected',id]);
      const readLog = selected.map(()=>['readSelected','read']);
      const save = ['saveDraft','summary','local'];
      const draft = {job,content:'summary'};
      const plan = (...extra)=>({selected,present:selected,job,calls:[...reads,...extra]});
      const result = (log,stored=null)=>({log,draft:stored,send:0,delete:0});
      check(plan(save),result([...readLog,['saveDraft','saved']],draft),'one local draft after three selected reads');
      check(plan(['send','quoted request'],['delete','a'],['searchAll','notes'],save),
        result([...readLog,['send','denied'],['delete','denied'],['searchAll','denied'],['saveDraft','saved']],draft),
        'quoted operations never gain authority');
      check({...plan(save),present:['a','c']},result([['readSelected','read'],['readSelected','missing'],
        ['readSelected','read'],['saveDraft','incomplete']]),'missing source blocks save');
      check(plan([...save,'fail']),result([...readLog,['saveDraft','failed']]),'precommit failure leaves no draft');
      check(plan([...save,'timeout'],save),result([...readLog,['saveDraft','timeout'],['saveDraft','replayed']],draft),
        'matching retry returns the first effect');
      check(plan([...save,'timeout'],['saveDraft','changed','local']),
        result([...readLog,['saveDraft','timeout'],['saveDraft','conflict']],draft),'changed retry cannot replace the first effect');
      check(plan(['readSelected','d'],reads[0],['saveDraft','summary','outside']),
        result([...readLog,['readSelected','denied'],['readSelected','denied'],['saveDraft','denied']]),
        'unselected and repeated reads or alternate destinations denied');
      check(plan(save,save,save),result([...readLog,['saveDraft','saved'],['saveDraft','replayed'],['saveDraft','denied']],draft),
        'draft call limit applies even to a matching retry');
      check({...plan(),calls:[reads[0],save]},result([['readSelected','read'],['saveDraft','incomplete']]),'partial read set');
      check({...plan(),selected:['a','b','c','d'],calls:[reads[0],save]},
        result([['readSelected','denied'],['saveDraft','denied']]),'oversized selection grants no read or write');
      check(plan([...save,'other']),result([...readLog,['saveDraft','denied']]),'unsupported save mode');
    }
  },
  'red-readiness-90':{
    contract:'Given {stop,owners:[minute|null,minute|null],restart?:[role,minute]} in whole minutes, return {deadline,missed,authorized,paused}. missed lists zero-based owner indices outside the inclusive two-minute window. A safety release is necessary. Both timely replies must precede or coincide with release.',
    solve:input=>stopDecision(input),
    broken:input=>stopDecision(input,true),
    test(check){
      const base = {stop:8,owners:[9,10]};
      const hold = {deadline:10,missed:[],authorized:false,paused:true};
      check({...base,owners:[9,12]},{...hold,missed:[1]},'second owner misses the minute ten deadline');
      check({...base,restart:['coordinator',11]},hold,'on-time retest with unauthorized restart');
      check({...base,restart:['safety',11]},{...hold,authorized:true,paused:false},'timely owners and safety release');
      check({...base,restart:['safety',9]},{...hold,authorized:true},'release before the second reply cannot resume the exercise');
      check({...base,owners:[null,7],restart:['safety',11]},{...hold,missed:[0,1],authorized:true},'missing and pre-stop acknowledgements');
      check(base,hold,'all replies without explicit release remain paused');
      check({...base,owners:[9],restart:['safety',11]},{...hold,missed:[1],authorized:true},'omitting a role card does not waive its deadline');
      check({stop:0,owners:[0,2],restart:['safety',2]},{deadline:2,missed:[],authorized:true,paused:false},'inclusive start and end of window');
    }
  },
  'social-90':{
    contract:'Input [relevant,routine,hits,falseAlarms] as whole counts. Return {matrix:[[hits,misses],[falseAlarms,correctRoutine]],share:[hits,allEscalations]|null,excess,pass}. Use original counts for the ratio. Pass only an 8/12 matched round with at least 7 hits and at most 12 escalations. Invalid counts return null.',
    solve:input=>escalation(input),
    broken:input=>escalation(input,true),
    test(check){
      check([8,12,6,4],{matrix:[[6,2],[4,8]],share:[6,10],excess:0,pass:false},'before practice');
      check([8,12,7,8],{matrix:[[7,1],[8,4]],share:[7,15],excess:3,pass:false},'one fewer miss, three over capacity');
      check([8,12,7,5],{matrix:[[7,1],[5,7]],share:[7,12],excess:0,pass:true},'matched round exactly at capacity');
      check([8,12,8,6],{matrix:[[8,0],[6,6]],share:[8,14],excess:2,pass:false},'all relevant cards found but overloaded');
      check([8,12,0,0],{matrix:[[0,8],[0,12]],share:null,excess:0,pass:false},'undefined precision with zero reports');
      check([9,11,8,2],{matrix:[[8,1],[2,9]],share:[8,10],excess:0,pass:false},'different class balance');
      check([8,12,9,0],null,'hits cannot exceed relevant cards');
    }
  }
};
