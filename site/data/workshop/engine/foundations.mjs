// Fictional fixtures. The broken variants intentionally change one decision each.
// The teaching contracts operate on decoded JSON, with no network, files or timers.
const natural = n => Number.isSafeInteger(n) && n >= 0;
const maxCents = (1n << 63n) - 1n;

function readOrder(record, ignoreConflict = false) {
  if (record.reuse === 2 || record.reuse === 'total') return 'reserved';
  const legacy = Object.hasOwn(record, 'total');
  const modern = record.reader !== 'old' && Object.hasOwn(record, 'cents');
  if (!legacy && !modern) return 'reject';
  if (legacy && (typeof record.total !== 'string' || !/^\d+\.\d\d$/.test(record.total))) return 'reject';
  if (modern && (typeof record.cents !== 'string' || !/^\d+$/.test(record.cents))) return 'reject';
  const a = legacy ? BigInt(record.total.replace('.', '')) : null;
  const b = modern ? BigInt(record.cents) : null;
  if (a > maxCents || b > maxCents) return 'reject';
  if (!ignoreConflict && legacy && modern && a !== b) return 'reconcile';
  return String(b ?? a);
}

function saves(sequence, announceEarly = false) {
  const state = {draft:[4,'Blue'], outbox:[], conflicts:[], events:[]};
  for (const [base,title,abort] of sequence) {
    if (base !== state.draft[0]) {
      state.conflicts.push([base,title]);
      state.events.push('stale');
      continue;
    }
    const draft = [base + 1,title];
    state.events.push('draft');
    if (announceEarly) state.draft = draft;
    if (abort) {
      state.events.push('abort');
      continue;
    }
    state.events.push('outbox','complete');
    state.draft = draft;
    state.outbox.push('D/' + draft[0]);
  }
  return state;
}

function burst({ready,total,cap = 80}, ignoreCap = false) {
  if (!natural(ready) || ready > 120 || !natural(total) || total < 2 || !natural(cap)) return 'invalid';
  if (ignoreCap) cap = Infinity;
  const initial = Math.min(40,cap);
  const service = Math.min(20 * total,cap);
  const pending = t => Math.max(0, (100 - initial) * Math.min(t,ready)
    + (100 - service) * Math.max(0,t - ready));
  const jobs = pending(120);
  const drain = !jobs ? 0 : service > 20 ? jobs / (service - 20) : null;
  return {
    at:[0,pending(30),pending(60),jobs,Math.max(0,jobs + (20 - service) * 60)],
    drain, extra:(total - 2) * (180 - ready)
  };
}

// A build selects one attempt. Historical attempts cannot repair a selected run.
const owners = [['review','engineering'],['dependency','platform'],['policy','release']];
function gate({build,attempt,reports}, lastWins = false) {
  const blockers = [];
  for (const [name,owner] of owners) {
    const outcomes = new Set();
    for (const [id,run,job,status,plan,count] of reports) {
      if (id !== build || run !== attempt || job !== name) continue;
      if (lastWins) outcomes.clear();
      outcomes.add(JSON.stringify([status,plan,count]));
    }
    let problem;
    if (outcomes.size === 0) problem = 'missing';
    else if (outcomes.size > 1) problem = 'conflict';
    else {
      const [status,plan,count] = JSON.parse([...outcomes][0]);
      if (status !== 'pass') problem = 'failure';
      else if (!natural(plan) || plan === 0 || plan !== count) problem = 'coverage';
    }
    if (problem) blockers.push([name,problem,owner]);
  }
  return {release:blockers.length === 0,blockers};
}

function tickets(rows, useClosure = false) {
  let timely = 0, unknown = 0;
  const register = rows.map(([id,open,closed,confirmed]) => {
    const end = confirmed ?? (useClosure ? closed : null);
    if (!natural(open) || !natural(end) || end < open) {
      unknown++;
      return [id,null,'unverified','collect confirmation'];
    }
    const elapsed = end - open;
    if (elapsed > 240) return [id,elapsed,'late','investigate delay'];
    timely++;
    return [id,elapsed,'timely','retain evidence'];
  });
  return {register,bounds:[timely,timely + unknown,rows.length],all:rows.length > 0 && timely === rows.length};
}

function custody({day,exhibits}, assumeDisposal = false) {
  return exhibits.map(([id,scope,expiry,authority,receipt]) => {
    if (scope !== true) return [id,'restrict and notify scope owner'];
    if (!natural(day) || !natural(expiry)) return [id,'check dates'];
    if (receipt !== null) {
      return [id,!authority && natural(receipt) && receipt >= expiry && receipt <= day
        ? 'receipt verified' : 'reconcile receipt'];
    }
    if (authority) return [id,'preserve'];
    if (day < expiry) return [id,'retain'];
    if (assumeDisposal) return [id,'receipt verified'];
    return [id,day === expiry ? 'disposal pending' : 'overdue pending receipt'];
  });
}

function inventory(rows, skipAssignment = false) {
  return rows.map(([id,status,receipt,management,destination,handover,fresh,complete]) => {
    if (destination !== null) {
      if (receipt) return [id,'resolve conflicting custody'];
      if (handover !== destination) return [id,'get signed handover'];
      if (!fresh || !complete || management !== destination) return [id,'verify new assignment'];
      return [id,status === 'transferred' ? 'transferred' : 'correct register'];
    }
    if (!receipt || handover !== null) return [id,'verify custody'];
    if (!skipAssignment && (!fresh || !complete || management !== null)) return [id,'verify removal'];
    return [id,status === 'retired' ? 'retired' : 'correct register'];
  });
}

function clock(events, refreshCounts = false) {
  let idle = 15, previous = 0, state = 'active';
  const trace = [];
  for (const [minute,event] of events) {
    if (!natural(minute) || minute < previous || !['user','refresh','denied','tick','out'].includes(event)) return 'invalid';
    previous = minute;
    if (state === 'active' && minute >= Math.min(idle,40)) state = 'expired';
    const accepted = state === 'active' && event === 'user';
    if (accepted || (refreshCounts && state === 'active' && event === 'refresh')) idle = minute + 15;
    if (state === 'active' && event === 'out') state = 'signed-out';
    trace.push([state,accepted,idle,40]);
  }
  return trace;
}

// Sort a copy so transport order cannot rewrite what was known at the cutoff.
function arrivals(rows, globalIds = false) {
  const history = [...rows].sort((a,b) => a[3] - b[3] || a[2] - b[2]);
  const seen = new Map(), late = [], conflicts = [];
  let provisional = 0, repeats = 0;
  for (const row of history) {
    const [service,id,time,observed] = row;
    const key = JSON.stringify(globalIds ? id : [service,id]);
    const previous = seen.get(key);
    if (previous) {
      if (previous[2] === time) repeats++;
      else conflicts.push([previous,row]);
      continue;
    }
    seen.set(key,row);
    if (time >= 0 && time < 5) {
      if (observed <= 7) provisional++;
      else late.push([service,id]);
    }
  }
  return {provisional,corrected:provisional + late.length,late,repeats,history,conflicts,
    hold:conflicts.length > 0};
}

function recall([tp,fp,fn,tn,unknown], omitUnknown = false) {
  if (![tp,fp,fn,tn,unknown].every(natural)) return 'invalid';
  const detected = tp + fp;
  const fewest = tp + fn;
  const most = fewest + (omitUnknown ? 0 : unknown);
  const ratio = denominator => denominator ? [tp,denominator] : null;
  return {precision:ratio(detected),low:ratio(most),high:ratio(fewest),
    possible:fewest ? 4 * tp >= 3 * fewest : most ? false : null};
}

// The structured fields preserve the meaning while leaving the actual writing to the learner.
function bulletin({at,ledger,reconciled,checked,paid}, firstWins = false) {
  const known = ledger.filter(([minute]) => minute <= at).sort((a,b) => a[0] - b[0]);
  const latest = firstWins ? known[0] : known.at(-1);
  const pending = latest?.[1] ?? null;
  const confirmed = time => natural(time) && time <= at && latest && time >= latest[0];
  const open = [];
  if (pending !== 0 || !confirmed(reconciled)) open.push('ledger owner');
  if (!confirmed(checked)) open.push('checkout owner');
  if (!confirmed(paid)) open.push('payment owner');
  return {
    public:{pending,payment:confirmed(paid) ? 'confirmed' : 'unknown',resolved:open.length === 0,
      next:open.length === 0 ? null : at < 15 ? 15 : 30},
    private:{attempts:[80,400],retriesKnown:at >= 8,ledger:known,open}
  };
}

export const cases = {
  archlab:{
    contract:'Decoded proto fields {total?, cents?, reader?, reuse?}. Use unsigned decimal strings for euro total with exactly two fractional digits and integer cents up to signed int64 max. Old reader ignores cents. Return canonical cents as text, reject, reconcile, or reserved for reuse of tag 2 or name total.',
    solve:record => readOrder(record),
    broken:record => readOrder(record,true),
    test(check) {
      check({total:'7.05'},'705','New reader recovers old writer output');
      check({total:'0.00'},'0','Archived zero has a value');
      check({cents:'0'},'0','Explicit presence preserves zero');
      check({total:'7.05',cents:'705'},'705','Equivalent dual write');
      check({total:'7.05',cents:'750'},'reconcile','Disagreeing amounts stay out of billing');
      check({reader:'old',total:'7.05',cents:'705'},'705','Old reader accepts a dual write');
      check({reader:'old',total:'7.05'},'705','Rollback writer still serves an old reader');
      check({reader:'old',cents:'705'},'reject','New-only field cannot serve an old reader');
      check({},'reject','Absence is distinct from zero');
      check({total:'7.1'},'reject','Missing decimal digit');
      check({total:'92233720368547758.07'},'9223372036854775807','Preserve exact cents above safe floating point range');
      check({cents:'9223372036854775808'},'reject','Reject signed int64 overflow');
      check({reuse:2},'reserved','Deleted wire tag cannot be repurposed');
      check({reuse:'total'},'reserved','Deleted field name remains reserved');
    }
  },
  stacklab:{
    contract:'Model ordered [baseRevision,title,abortAfterDraft] saves of D starting at [4,"Blue"]. Return {draft:[revision,title],outbox:keys,conflicts:[base,title] pairs,events}. Log request successes draft then outbox then complete, or draft then abort. A stale save logs only stale. Validate the model separately in IndexedDB.',
    solve:sequence => saves(sequence),
    broken:sequence => saves(sequence,true),
    test(check) {
      const green = [4,'Green',false], abort = [4,'Green',true], red = [4,'Red',false];
      check([],{draft:[4,'Blue'],outbox:[],conflicts:[],events:[]},'Reopen before editing');
      check([green],{draft:[5,'Green'],outbox:['D/5'],conflicts:[],events:['draft','outbox','complete']},'Commit draft and delivery together');
      check([abort],{draft:[4,'Blue'],outbox:[],conflicts:[],events:['draft','abort']},'A request success cannot survive abort alone');
      check([green,red],{draft:[5,'Green'],outbox:['D/5'],conflicts:[[4,'Red']],events:['draft','outbox','complete','stale']},'Preserve the stale tab for merging');
      check([abort,red],{draft:[5,'Red'],outbox:['D/5'],conflicts:[],events:['draft','abort','draft','outbox','complete']},'An aborted writer did not consume a revision');
      check([green,[5,'Red',false]],{draft:[6,'Red'],outbox:['D/5','D/6'],conflicts:[],events:['draft','outbox','complete','draft','outbox','complete']},'Each committed revision has one delivery');
      check([[9,'Pink',false]],{draft:[4,'Blue'],outbox:[],conflicts:[[9,'Pink']],events:['stale']},'Reject a revision from the future');
    }
  },
  cloudlab:{
    contract:'{ready,total,cap=80} uses integer startup seconds 0–120, total workers ≥2 and cap in jobs/s. Workers stay through second 180. Return {at:queue depths at 0/30/60/120/180,drain:seconds after burst or null if impossible,extra:worker-seconds above baseline} or invalid for a bad plan.',
    solve:plan => burst(plan),
    broken:plan => burst(plan,true),
    test(check) {
      check({ready:60,total:4},{at:[0,1800,3600,4800,1200],drain:80,extra:240},'Original plan misses by twenty seconds');
      check({ready:60,total:10},{at:[0,1800,3600,4800,1200],drain:80,extra:960},'Additional workers cannot raise downstream capacity');
      check({ready:30,total:4},{at:[0,1800,2400,3600,0],drain:60,extra:300},'Earlier readiness costs sixty more worker seconds');
      check({ready:31,total:4},{at:[0,1800,2440,3640,40],drain:3640/60,extra:298},'One second late leaves forty jobs');
      check({ready:0,total:5,cap:100},{at:[0,0,0,0,0],drain:0,extra:540},'Immediate sufficient capacity');
      check({ready:60,total:4,cap:20},{at:[0,2400,4800,9600,9600],drain:null,extra:240},'No spare capacity after burst');
      check({ready:10,total:2},{at:[0,1800,3600,7200,6000],drain:360,extra:0},'No scale-up');
      check({ready:121,total:4},'invalid','Unsupported readiness outside the burst');
    }
  },
  devsecops:{
    contract:'{build,attempt,reports} selects one run across review, dependency and policy. Reports are [build,attempt,job,status,planned,executed]. Return {release,blockers} with [job,reason,owner] in that job order. Distinguish missing, conflict, failure and coverage. The respective owners are engineering, platform and release.',
    solve:feed => gate(feed),
    broken:feed => gate(feed,true),
    test(check) {
      const review = [18,1,'review','pass',1,1], dependency = [18,1,'dependency','pass',2,2];
      const policy = [18,1,'policy','pass',8,8], failed = [18,1,'policy','fail',8,8];
      const run = (...rest) => ({build:18,attempt:1,reports:[review,dependency,...rest]});
      const hold = reason => ({release:false,blockers:[['policy',reason,'release']]});
      check(run([17,1,'policy','pass',8,8],[18,1,'policy','pass',8,0]),hold('coverage'),'Prior build cannot cover a zero execution');
      check(run([18,1,'policy','pass',0,0]),hold('coverage'),'An empty plan cannot pass');
      check(run([18,2,'policy','pass',8,8]),hold('missing'),'A different attempt does not count');
      check(run(failed),hold('failure'),'Explicit failure is distinct from missing evidence');
      check(run(policy,failed),hold('conflict'),'Conflicting reports must be reconciled');
      check(run(failed,policy),hold('conflict'),'Later green report cannot suppress a failure');
      check(run(policy,[...policy]),{release:true,blockers:[]},'Exact duplicate has no effect');
      check({build:18,attempt:1,reports:[policy]},{release:false,blockers:[
        ['review','missing','engineering'],['dependency','missing','platform']
      ]},'List all missing owners in required order');
      check({build:18,attempt:2,reports:[failed,policy,[18,2,'review','pass',1,1],
        [18,2,'dependency','pass',2,2],[18,2,'policy','pass',8,8]]},
        {release:true,blockers:[]},'Select fresh complete evidence after reconciliation');
    }
  },
  ceh:{
    contract:'For the access owner, evaluate [id,opened,closed,confirmed] tickets in minutes. Absent, reversed or invalid confirmation means unknown. Return {register,bounds,all}. Register rows are [id,elapsedOrNull,disposition,action]. Bounds are [minimum timely,maximum timely,total]. Empty input cannot prove compliance.',
    solve:rows => tickets(rows),
    broken:rows => tickets(rows,true),
    test(check) {
      const first = ['A',0,50,45], second = ['B',0,280,260];
      const onTime = ['A',45,'timely','retain evidence'], late = ['B',260,'late','investigate delay'];
      const unverified = ['C',null,'unverified','collect confirmation'];
      check([first,second,['C',0,20,null]],{register:[onTime,late,unverified],bounds:[1,2,3],all:false},'Closure alone gives only an upper bound');
      check([first,second,['C',0,20,240]],{register:[onTime,late,['C',240,'timely','retain evidence']],bounds:[2,2,3],all:false},'Four hours is timely but B is still late');
      check([['A',60,115,105]],{register:[onTime],bounds:[1,1,1],all:true},'Measure elapsed time from opening');
      check([['C',5,8,4]],{register:[unverified],bounds:[0,1,1],all:false},'Confirmation cannot precede the start');
      check([],{register:[],bounds:[0,0,0],all:false},'No cohort to certify');
      check([['D',0,7,0]],{register:[['D',0,'timely','retain evidence']],bounds:[1,1,1],all:true},'Immediate confirmation has a duration of zero');
      check([['E',20,29,261]],{register:[['E',241,'late','investigate delay']],bounds:[0,0,1],all:false},'One minute over the limit');
    }
  },
  pen200:{
    contract:'Paper register {day,exhibits}. Rows [id,inScope,expiryDay,activeHoldAuthority,receiptDay] use null for missing hold or receipt. A release removes the hold without extending expiry. Return only [id,disposition] summaries in input order. Require receipts dated between expiry and today for completed disposal.',
    solve:records => custody(records),
    broken:records => custody(records,true),
    test(check) {
      const a = ['A',true,7,null,null], b = ['B',false,null,null,null], c = ['C',true,7,'counsel',null];
      check({day:7,exhibits:[a,b,c]},[['A','disposal pending'],['B','restrict and notify scope owner'],['C','preserve']],'Expiry is not evidence of disposal');
      check({day:9,exhibits:[a,['C',true,7,null,null]]},[['A','overdue pending receipt'],['C','overdue pending receipt']],'Released hold restores the original deadline');
      check({day:6,exhibits:[a]},[['A','retain']],'Do not dispose early');
      check({day:9,exhibits:[['A',true,7,null,8]]},[['A','receipt verified']],'A dated receipt resolves the missing record');
      check({day:8,exhibits:[['A',true,7,null,9]]},[['A','reconcile receipt']],'Future receipt cannot confirm a completed action');
      check({day:9,exhibits:[['C',true,7,'counsel',8]]},[['C','reconcile receipt']],'Escalate evidence of disposal under an active hold');
      check({day:9,exhibits:[['D',true,null,null,null]]},[['D','check dates']],'Unknown expiry is not day zero');
    }
  },
  pen210:{
    contract:'Map inventory rows [id,registerStatus,matchingDisposalReceipt,assignedOwner,transferTarget,signedReceiver,fresh,complete] to [id,decision] summaries. Receipt, fresh and complete are booleans. Missing owners or destinations use null. Closure requires matching custody, management and register status.',
    solve:rows => inventory(rows),
    broken:rows => inventory(rows,true),
    test(check) {
      const a = ['A','retired',true,null,null,null,true,true];
      const b = ['B','retired',true,'office',null,null,true,true];
      const c = ['C','retired',false,null,'training',null,true,true];
      check([a,b,c],[['A','retired'],['B','verify removal'],['C','get signed handover']],'Reconcile physical and management evidence separately');
      check([['B','retired',true,'office',null,null,false,true],
        ['C','retired',false,null,'training','training',true,true]],
        [['B','verify removal'],['C','verify new assignment']],'Stale export and signed custody leave management checks open');
      check([['C','retired',false,'training','training','training',true,true]],
        [['C','correct register']],'Management and recipient agree but the asset is still marked retired');
      check([['C','transferred',false,'training','training','training',true,true]],
        [['C','transferred']],'Confirmed transfer under new owner');
      check([['A','retired',true,null,null,null,true,false]],[['A','verify removal']],'Absence in a partial export is inconclusive');
      check([['A','retired',false,null,null,null,true,true]],[['A','verify custody']],'Require a matched physical receipt');
      check([['C','transferred',true,'training','training','training',true,true]],
        [['C','resolve conflicting custody']],'Disposal and transfer cannot both close an asset');
    }
  },
  web200:{
    contract:'Process [minute,event] pairs from sign-in at 0 in nondecreasing time. Events are user, refresh, denied, tick or out. Return [state,acceptedUserAction,idleDeadline,absoluteDeadline] per event. States are active, expired and signed-out. Return invalid for bad events or clocks. Terminal states persist.',
    solve:events => clock(events),
    broken:events => clock(events,true),
    test(check) {
      check([[12,'user'],[24,'user'],[36,'user'],[39,'refresh'],[40,'user']],[
        ['active',true,27,40],['active',true,39,40],['active',true,51,40],
        ['active',false,51,40],['expired',false,51,40]
      ],'The absolute deadline never slides');
      check([[14,'refresh'],[15,'user']],[['active',false,15,40],['expired',false,15,40]],'Background activity cannot renew the session');
      check([[5,'out'],[6,'user']],[['signed-out',false,15,40],['signed-out',false,15,40]],'Sign-out applies across tabs');
      check([[14,'denied'],[15,'tick'],[16,'user']],[
        ['active',false,15,40],['expired',false,15,40],['expired',false,15,40]
      ],'Denied requests and expired sessions cannot renew');
      check([[14,'user'],[28,'user']],[['active',true,29,40],['active',true,43,40]],'Accept actions one minute before idle expiry');
      check([[8,'tick'],[7,'user']],'invalid','Clock rollback fails closed');
      check([[3,'other']],'invalid','Reject unknown event labels');
    }
  },
  soc200:{
    contract:'Rows [service,id,eventMinute,observedMinute] with distinct observation times. Use the first version per service and ID for event window [0,5). Return {provisional,corrected,late,repeats,history,conflicts,hold}. Provisional includes observations through minute 7. Keep chronological history, late [service,id] keys and conflicting [first,row] pairs. Freeze publication on conflict.',
    solve:rows => arrivals(rows),
    broken:rows => arrivals(rows,true),
    test(check) {
      const a = ['desk',7,2,3], b = ['desk',7,2,6], c = ['mail',7,3,4], d = ['desk',8,4,11], e = ['desk',8,6,12];
      check([a,b,c,d],{provisional:2,corrected:3,late:[['desk',8]],repeats:1,
        history:[a,c,b,d],conflicts:[],hold:false},'Scope IDs by service and separate observation time from event time');
      check([e,d,b,c,a],{provisional:2,corrected:3,late:[['desk',8]],repeats:1,
        history:[a,c,b,d,e],conflicts:[[d,e]],hold:true},'An overlapping identity blocks a new revision even across windows');
      check([b,a],{provisional:1,corrected:1,late:[],repeats:1,history:[a,b],conflicts:[],hold:false},'Reordered duplicate keeps both arrivals');
      const first = ['desk',2,0,7], last = ['desk',3,5,8];
      check([first,last],{provisional:1,corrected:1,late:[],repeats:0,
        history:[first,last],conflicts:[],hold:false},'Include the cutoff observation and exclude the next event window');
      const retry = ['desk',8,4,13];
      check([retry,d],{provisional:0,corrected:1,late:[['desk',8]],repeats:1,
        history:[d,retry],conflicts:[],hold:false},'Late replay increments the duplicate count only');
      check([],{provisional:0,corrected:0,late:[],repeats:0,history:[],conflicts:[],hold:false},'Empty report has an empty audit trail');
    }
  },
  th200:{
    contract:'Input [relevantAlerts,benignAlerts,relevantSilent,benignSilent,unknownSilent] uses nonnegative whole counts. Return {precision,low,high,possible}. Use unreduced [numerator,denominator] pairs or null when the denominator is zero. Possible means any assignment with recall ≥75%, null if none has defined recall. Return invalid for bad counts.',
    solve:batch => recall(batch),
    broken:batch => recall(batch,true),
    test(check) {
      check([12,8,3,27,50],{precision:[12,20],low:[12,65],high:[12,15],possible:true},'Unknown labels span both sides of the threshold');
      check([12,8,5,35,40],{precision:[12,20],low:[12,57],high:[12,17],possible:false},'Ten more reviews rule out 75 percent');
      check([3,1,1,5,0],{precision:[3,4],low:[3,4],high:[3,4],possible:true},'Exact threshold with complete labels');
      check([0,0,2,7,0],{precision:null,low:[0,2],high:[0,2],possible:false},'No alerts with confirmed positives');
      check([0,4,0,6,0],{precision:[0,4],low:null,high:null,possible:null},'No relevant records leaves recall undefined');
      check([0,0,0,0,3],{precision:null,low:[0,3],high:null,possible:false},'Every defined assignment has zero recall');
      check([12,8,3,27,-1],'invalid','Reject negative unknown counts');
    }
  },
  ir200:{
    contract:'Model bulletin facts at minute at in [0,30) after 10:00. Ledger entries are [minute,pending,reason]. Optional minute stamps reconciled, checked and paid represent reconciliation, successful checkout and verified payment status. Only evidence at or after the latest known ledger entry counts. Return {public:{pending,payment,resolved,next},private:{attempts,retriesKnown,ledger,open}}. Keep the 15 then 30 minute cadence. Draft the actual prose separately.',
    solve:timeline => bulletin(timeline),
    broken:timeline => bulletin(timeline,true),
    test(check) {
      const initial = [12,20,'first import'], correction = [14,12,'duplicate removed'], clear = [18,0,'recount'];
      const ledger = [initial,correction], all = ['ledger owner','checkout owner','payment owner'];
      check({at:0,ledger},{
        public:{pending:null,payment:'unknown',resolved:false,next:15},
        private:{attempts:[80,400],retriesKnown:false,ledger:[],open:all}
      },'Attempt counts are private and future ledger snapshots are invisible');
      check({at:12,ledger},{
        public:{pending:20,payment:'unknown',resolved:false,next:15},
        private:{attempts:[80,400],retriesKnown:true,ledger:[initial],open:all}
      },'Publish the first order count without inferring payment status');
      check({at:14,ledger:[correction,initial]},{
        public:{pending:12,payment:'unknown',resolved:false,next:15},
        private:{attempts:[80,400],retriesKnown:true,ledger,open:all}
      },'A correction preserves the superseded figure and the promise to update at 10:15');
      check({at:15,ledger},{
        public:{pending:12,payment:'unknown',resolved:false,next:30},
        private:{attempts:[80,400],retriesKnown:true,ledger,open:all}
      },'The scheduled update gives the next checkpoint');
      check({at:18,ledger:[...ledger,clear],checked:17,reconciled:18,paid:22},{
        public:{pending:0,payment:'unknown',resolved:false,next:30},
        private:{attempts:[80,400],retriesKnown:true,ledger:[...ledger,clear],open:['checkout owner','payment owner']}
      },'A zero count cannot close a stale checkout or unconfirmed payments');
      check({at:21,ledger:[...ledger,clear],checked:21,reconciled:19,paid:20},{
        public:{pending:0,payment:'confirmed',resolved:true,next:null},
        private:{attempts:[80,400],retriesKnown:true,ledger:[...ledger,clear],open:[]}
      },'Reconciled zero balance with verified checkout and payment status');
      check({at:20,ledger,checked:20,reconciled:19,paid:18},{
        public:{pending:12,payment:'confirmed',resolved:false,next:30},
        private:{attempts:[80,400],retriesKnown:true,ledger,open:['ledger owner']}
      },'Pending orders still require an owner even when checks succeeded');
    }
  }
};
