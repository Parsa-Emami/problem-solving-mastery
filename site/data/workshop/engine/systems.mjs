// All times, accounts, records and policies are local examples. Each faulty
// implementation changes one behavior so that the independent fixtures can detect it.

function admit(minutes, ignoreAudit = false) {
  let urgent = 0, routine = 0;
  return minutes.map(([units, addUrgent, addRoutine, recording]) => {
    urgent += addUrgent;
    routine += addRoutine;
    const available = recording === true || ignoreAudit ? units : 0;
    const essentialDone = Math.min(urgent, Math.floor(available / 3));
    const routineDone = Math.min(routine, Math.floor((available - 3 * essentialDone) / 2));
    urgent -= essentialDone;
    routine -= routineDone;
    return [essentialDone, routineDone, urgent, routine, units - 3 * essentialDone - 2 * routineDone];
  });
}

function collect(requests, debugFailure = false) {
  const events = [];
  for (const request of requests) {
    const { operation, mode, ms } = request;
    const known = operation === 'read' || operation === 'write';
    const timed = Number.isFinite(ms) && ms >= 0;
    const elapsedBucket = !timed ? 'unknown' : ms < 100 ? 'fast' : 'slow';
    let outcome;
    try {
      if (mode === 'throw') throw request.error;
      outcome = known && timed && mode === 'ok' ? 'ok' : 'invalid';
    } catch (error) {
      outcome = 'internal_error';
      if (debugFailure) events.push({ diagnostic: error });
    }
    events.push({operation: known ? operation : 'unknown', outcome, elapsedBucket});
  }
  // Model exactly what a downstream reader of the serialized log sees.
  return JSON.parse(JSON.stringify(events));
}

function firstWord({text, replacement, archive}, aliasHistory = false) {
  // Unicode White_Space matches the Rust exercise, including U+0085.
  const word = value => value.match(/\P{White_Space}+/u)?.[0] ?? '';
  const preview = word(text);
  const history = archive ? (aliasHistory ? word(replacement) : preview) : null;
  return {preview, history, copies: archive && preview !== '' ? 1 : 0};
}

function evaluate({total, a, b, slots, penalty}, ignoreCapacity = false) {
  if (![total, slots, penalty, ...a, ...b].every(x => Number.isSafeInteger(x) && x >= 0)
      || total === 0 || [a, b].some(([answers, errors]) => answers > total || errors > answers)) return null;
  const metrics = ([answers, errors]) => {
    const deferred = total - answers;
    return [answers / total, answers ? errors / answers : null, errors * penalty + deferred,
      Math.max(0, deferred - slots)];
  };
  const A = metrics(a), B = metrics(b);
  const options = [['A', A], ['B', B]].filter(([, row]) => ignoreCapacity || row[3] === 0);
  const minimum = Math.min(...options.map(([, row]) => row[2]));
  const best = options.filter(([, row]) => row[2] === minimum).map(([id]) => id);
  const crossover = a[1] === b[1] ? null : (a[0] - b[0]) / (a[1] - b[1]);
  return {A, B, best, tie: crossover === null || crossover < 0 ? null : crossover || 0};
}

function translate([source, revision, delivery, code, proof]) {
  const kind = code === 'S' ? 'dispatched' : code === 'R' ? 'returned'
    : code === 'D' && proof === 'receipt' ? 'delivered'
    : code === 'D' && proof === 'disposal' ? 'discarded' : null;
  return kind ? {source, revision, delivery, kind} : null;
}

// Only a normalized domain event reaches this consumer.
function recordBill(event, seen, invoices, dedupByRevision) {
  const key = dedupByRevision ? JSON.stringify([event.source, event.revision]) : event.delivery;
  if (event.kind === 'delivered' && !seen.has(key)) {
    seen.add(key);
    invoices.push(event.delivery);
  }
}

function fulfillment(feed, dedupByRevision = false) {
  const last = new Map(), hold = new Map(), seen = new Set();
  const events = [], invoices = [];
  for (const record of feed) {
    const [source, revision] = record;
    if (last.has(source) && revision <= last.get(source)) continue;
    last.set(source, revision);
    const event = translate(record);
    if (!event) {
      hold.set(source, record);
      continue;
    }
    hold.delete(source);
    events.push([source, revision, event.delivery, event.kind]);
    recordBill(event, seen, invoices, dedupByRevision);
  }
  return {events, hold: [...hold.values()], invoices};
}

function cache(requests, ignoreVary = false) {
  const entries = new Map();
  let contacts = 0, bodies = 0;
  const trace = requests.map(([time, lang, current, bypass]) => {
    const key = ignoreVary ? 'catalog' : lang;
    const entry = entries.get(key);
    const age = entry ? time - entry.time : null;
    if (entry && !bypass && age < 60) return [lang, age, null, entry.etag];
    contacts++;
    const same = entry && current === entry.etag;
    if (!same) bodies++;
    entries.set(key, {time, etag: current});
    return [lang, age, same ? 304 : 200, current];
  });
  return {trace, contacts, bodies};
}

function schedule({local, zone, transition, offset}, forceFirst = false) {
  if (zone !== 'Demo/Desk' || !['back', 'forward'].includes(transition)
      || typeof local !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(local)) return null;
  // Treat the naive wall time as UTC only to do integer minute arithmetic.
  const naive = Date.parse(local + ':00Z');
  if (!Number.isFinite(naive) || new Date(naive).toISOString().slice(0, 16) !== local) return null;
  const hour = Number(local.slice(11, 13));
  const early = transition === 'back' ? 120 : 60;
  const offsets = hour < 2 ? [early] : hour >= 3 ? [180 - early] : early === 120 ? [120, 60] : [];
  const candidates = offsets.map(minutes => [
    minutes, new Date(naive - minutes * 60000).toISOString().slice(0, 16) + 'Z'
  ]);
  if (!candidates.length) return {state:'gap', candidates, booking:null};
  if (candidates.length > 1 && offset == null && !forceFirst) return {state:'choose', candidates, booking:null};
  const match = offset == null ? candidates[0] : candidates.find(([m]) => m === offset);
  if (!match) return {state:'mismatch', candidates, booking:null};
  return {state:'scheduled', candidates, booking:[local, zone, ...match]};
}

function replace({item, writes}, allowWeak = false) {
  let [version, title, quantity] = item;
  const responses = writes.map(([tag, nextTitle, nextQuantity]) => {
    const supplied = allowWeak && typeof tag === 'string' ? tag.replace(/^W\//, '') : tag;
    if (supplied !== '"v' + version + '"') return [412, '"v' + version + '"'];
    [version, title, quantity] = [version + 1, nextTitle, nextQuantity];
    return [200, '"v' + version + '"'];
  });
  return {responses, item:[version, title, quantity]};
}

function sunset({work, start, proof, cost}, countEarlySavings = false) {
  // Each team's migration is independently capped at four days per quarter.
  const complete = work.map((days, i) => days === 0 ? 0 : start[i] - 1 + Math.ceil(days / 4));
  const retired = proof.some(q => q === null) ? null : Math.max(...complete, ...proof);
  const total = work.reduce((n, d) => n + d, 0);
  const breakEven = retired === null || cost === 0 ? null : retired + Math.ceil(total / cost);
  let spent = 0;
  const timeline = [1, 2, 3, 4].map(q => {
    const days = work.map((d, i) => q < start[i] ? 0 : Math.min(4, Math.max(0, d - 4 * (q - start[i]))));
    const saved = retired !== null && (countEarlySavings ? q >= retired : q > retired);
    spent += days.reduce((n, x) => n + x, 0) + (saved ? 0 : cost);
    return [days, spent, q * cost - spent];
  });
  return {retired, breakEven, timeline};
}

function probes({init, outage, stall, end}, restartForDatabase = false) {
  const events = [];
  let started = false, ready = false, failures = 0;
  const offline = (window, t) => window && window[0] <= t && t <= window[1];
  for (let t = 5; t <= end; t += 5) {
    const local = !offline(stall, t);
    const database = !offline(outage, t);
    if (!started) {
      if (t < init || !local) {
        if (++failures === 12) { events.push([t, 'restart']); break; }
        continue;
      }
      started = true;
      failures = 0;
      events.push([t, 'started']);
    }
    if (ready !== (local && database)) {
      ready = local && database;
      events.push([t, ready ? 'ready' : 'removed']);
    }
    failures = local && (database || !restartForDatabase) ? 0 : failures + 1;
    if (failures === 3) { events.push([t, 'restart']); break; }
  }
  return events;
}

function resolve({ttl, minimum, created, asks}, renewOnHit = false) {
  const expires = new Map();
  const lifetime = Math.min(ttl, minimum);
  return asks.map(([time, name]) => {
    const expiry = expires.get(name) ?? 0;
    if (expiry > time) {
      if (renewOnHit) expires.set(name, time + lifetime);
      return ['NXDOMAIN', expiry - time, false];
    }
    if (time >= created) return ['present', 0, true];
    expires.set(name, time + lifetime);
    return ['NXDOMAIN', lifetime, true];
  });
}

export const cases = {
  pen300: {
    contract: 'Input is a list of minutes [capacity, essential arrivals, routine arrivals, recording boolean]. Return [essential done, routine done, essential waiting, routine waiting, units unused] per minute. Carry queues forward. Spend leftover units on whole routine requests only after essential admissions. Pause both classes unless recording is true.',
    solve: input => admit(input),
    broken: input => admit(input, true),
    test(check) {
      const normal = [60,16,12,true], reduced = [42,16,12,true];
      check([normal], [[16,6,0,6,0]], 'Steady overload leaves six routine requests');
      check([reduced,reduced,normal], [[14,0,2,12,0],[14,0,4,24,0],[20,0,0,36,0]], 'Restoring capacity clears only essential debt');
      check([[60,16,12,false],normal], [[0,0,16,12,60],[20,0,12,24,0]], 'Never mutate without an audit record');
      check([normal,[72,16,12,true],[84,16,12,true]], [[16,6,0,6,0],[16,12,0,6,0],[16,18,0,0,0]], 'Exact demand capacity stalls an existing queue');
      check([[5,2,3,true]], [[1,1,1,2,0]], 'A remaining pair can serve a whole routine request');
      check([[1,1,1,true],[6,0,0,true]], [[0,0,1,1,1],[1,1,0,0,1]], 'Unused units expire and queued work survives');
      check([[4,1,1,null]], [[0,0,1,1,4]], 'Unknown recording status blocks admission');
      check([], [], 'An empty timeline has no admissions');
    }
  },
  web300: {
    contract: 'Request array of {operation, mode, ms, ...extra} to an event array with only {operation, outcome, elapsedBucket}. Allow read or write, else unknown. Nonnegative numeric ms below 100 is fast, otherwise slow, malformed is unknown. A throw mode gives internal_error. Only ok mode with valid fields gives ok, else invalid.',
    solve: input => collect(input),
    broken: input => collect(input, true),
    test(check) {
      const ok = {operation:'read', mode:'ok', ms:99, secret:'PRIVATE_TEST'};
      const invalid = {operation:'write', mode:'invalid', ms:100};
      const failure = {operation:'write', mode:'throw', ms:1, error:{nested:{other:'PRIVATE_TEST'}}};
      const read = {operation:'read',outcome:'ok',elapsedBucket:'fast'};
      const bad = {operation:'write',outcome:'invalid',elapsedBucket:'slow'};
      const err = {operation:'write',outcome:'internal_error',elapsedBucket:'fast'};
      check([ok,invalid,failure], [read,bad,err], 'Exactly one sanitized event per terminal path');
      check([failure], [err], 'A nested exception cannot become a second debug event');
      check([{...ok, operation:'PRIVATE_TEST'}], [{operation:'unknown',outcome:'invalid',elapsedBucket:'fast'}], 'A permitted key cannot carry arbitrary text');
      check([{...ok, mode:'PRIVATE_TEST'}], [{...read,outcome:'invalid'}], 'Unknown mode becomes a fixed outcome');
      check([{...ok, ms:'PRIVATE_TEST'}], [{...read,outcome:'invalid',elapsedBucket:'unknown'}], 'A latency marker cannot be serialized');
      check([{...ok, ms:100}], [{...read,elapsedBucket:'slow'}], 'The slow bucket includes exactly 100 ms');
      check([{...ok, ms:0}], [read], 'A zero duration is valid');
      check([], [], 'No request produces no event');
    }
  },
  exp301: {
    contract: 'JSON behavior model of safe Rust. Given {text, replacement, archive}, return {preview, history, copies}. Preview the first Unicode whitespace-delimited word or empty string. After replacing the text, history holds the original word if archived, else null. Count owned nonempty word copies only. Compiler evidence is separate.',
    solve: input => firstWord(input),
    broken: input => firstWord(input, true),
    test(check) {
      check({text:'blue leaf',replacement:'green',archive:true}, {preview:'blue',history:'blue',copies:1}, 'History pre-dates reuse');
      check({text:'  blå sjö ',replacement:'',archive:true}, {preview:'blå',history:'blå',copies:1}, 'Unicode survives clear');
      check({text:' \t\n ',replacement:'new',archive:true}, {preview:'',history:'',copies:0}, 'Whitespace-only history allocates no nonempty word');
      check({text:'blue leaf',replacement:'new',archive:false}, {preview:'blue',history:null,copies:0}, 'Preview does not allocate an owned word');
      check({text:'水\u0085stone',replacement:'水',archive:true}, {preview:'水',history:'水',copies:1}, 'Next-line is Unicode whitespace');
      check({text:'',replacement:'',archive:false}, {preview:'',history:null,copies:0}, 'An empty preview is valid');
      check({text:'🌱abc\t💬',replacement:'x',archive:true}, {preview:'🌱abc',history:'🌱abc',copies:1}, 'Never truncate UTF-8 at a fixed byte offset');
    }
  },
  ai300: {
    contract: 'Input {total, a, b, slots, penalty} with a and b each [answers, errors]. Use nonnegative integer counts, positive total and one unit per deferral. Invalid counts return null. Return {A,B,best,tie} where A and B are [coverage fraction, conditional error fraction or null, cost, excess]. best lists cheapest feasible IDs in A,B order. tie is the unique nonnegative equal-cost error price, otherwise null, independent of capacity.',
    solve: input => evaluate(input),
    broken: input => evaluate(input, true),
    test(check) {
      const original = {total:100,a:[90,9],b:[60,2],slots:35,penalty:8};
      check(original, {A:[0.9,0.1,82,0],B:[0.6,1/30,56,5],best:['A'],tie:30/7}, 'Capacity excludes the lower-cost option');
      check({...original,slots:45,penalty:4}, {A:[0.9,0.1,46,0],B:[0.6,1/30,48,0],best:['A'],tie:30/7}, 'Cheaper errors reverse the cost order');
      check({...original,slots:40}, {A:[0.9,0.1,82,0],B:[0.6,1/30,56,0],best:['B'],tie:30/7}, 'A full review desk is still feasible');
      check({...original,slots:0}, {A:[0.9,0.1,82,10],B:[0.6,1/30,56,40],best:[],tie:30/7}, 'Both candidates exceed the queue limit');
      check({total:8,a:[8,2],b:[0,0],slots:8,penalty:4}, {A:[1,0.25,8,0],B:[0,null,8,0],best:['A','B'],tie:4}, 'No answers means undefined conditional error');
      check({total:4,a:[3,1],b:[2,1],slots:3,penalty:7}, {A:[0.75,1/3,8,0],B:[0.5,0.5,9,0],best:['A'],tie:null}, 'Parallel cost lines never meet');
      check({...original,b:[1,2]}, null, 'Errors cannot outnumber answers');
      check({...original,total:0}, null, 'Reject an empty evaluation sample');
    }
  },
  architecture: {
    contract: 'Feed of [source, revision, delivery, code, proof] with integer revisions. Keep increasing revisions per source. Return {events,hold,invoices}. Emit [source,revision,delivery,kind] for each accepted translation. Preserve latest unresolved raw records in insertion order until corrected. Deduplicate invoices by delivery ID in first billing order.',
    solve: input => fulfillment(input),
    broken: input => fulfillment(input, true),
    test(check) {
      const sent = ['s',1,'p','S',null], returned = ['r',1,'p','R',null], unknown = ['c',1,'q','C',null];
      const missing = ['d',1,'p','D',null], delivered = ['d',2,'p','D','receipt'];
      const event = ['d',2,'p','delivered'];
      check([sent,returned], {events:[['s',1,'p','dispatched'],['r',1,'p','returned']],hold:[],invoices:[]}, 'Only confirmed deliveries can bill');
      check([missing,unknown], {events:[],hold:[missing,unknown],invoices:[]}, 'Ambiguous and unknown records keep evidence');
      check([['x',1,'p','D','disposal']], {events:[['x',1,'p','discarded']],hold:[],invoices:[]}, 'Disposal is distinct from delivery');
      check([missing,unknown,delivered,delivered,missing], {events:[event],hold:[unknown],invoices:['p']}, 'A correction clears its hold and a stale replay stays silent');
      check([delivered,['d',3,'p','D','receipt']], {events:[event,['d',3,'p','delivered']],hold:[],invoices:['p']}, 'New evidence revisions cannot charge twice');
      check([delivered,['z',1,'p','D','receipt']], {events:[event,['z',1,'p','delivered']],hold:[],invoices:['p']}, 'Independent sources can describe a single delivery');
      check([delivered,['z',1,'q','D','receipt']], {events:[event,['z',1,'q','delivered']],hold:[],invoices:['p','q']}, 'Two distinct deliveries both bill');
    }
  },
  design: {
    contract: 'One resource, 60-second freshness. Input is chronological [second, language, current ETag, noCache boolean] requests. Return {trace, contacts, bodies}. Trace rows are [language, prior age in seconds or null, origin status 200/304 or null on local hit, ETag of served body]. A validated or fetched response resets age. Count bodies from origin only.',
    solve: input => cache(input),
    broken: input => cache(input, true),
    test(check) {
      const requests = [[0,'nl','n1',false],[30,'nl','n1',false],[60,'nl','n1',false],[61,'sv','s1',false]];
      const prefix = [['nl',null,200,'n1'],['nl',30,null,'n1'],['nl',60,304,'n1'],['sv',null,200,'s1']];
      const last = [120,'nl','n2',false];
      check(requests, {trace:prefix,contacts:3,bodies:2}, 'Expiry at age 60 and a separate language miss');
      check([...requests,[90,'nl','n2',false],last], {trace:[...prefix,['nl',30,null,'n1'],['nl',60,200,'n2']],contacts:4,bodies:3}, 'An updated origin does not invalidate a fresh copy');
      check([...requests,[90,'nl','n2',true],last], {trace:[...prefix,['nl',30,200,'n2'],['nl',30,null,'n2']],contacts:4,bodies:3}, 'Forced validation moves the transfer to second 90');
      check([[5,'sv','a',false],[6,'sv','a',true],[65,'sv','b',false]], {trace:[['sv',null,200,'a'],['sv',1,304,'a'],['sv',59,null,'a']],contacts:2,bodies:1}, 'An unchanged response renews freshness');
      check([[0,'fr','e',true],[0,'de','e',false]], {trace:[['fr',null,200,'e'],['de',null,200,'e']],contacts:2,bodies:2}, 'Even equal tags do not merge variant keys');
      check([[1,'fr','a',false],[61,'fr','b',false]], {trace:[['fr',null,200,'a'],['fr',60,200,'b']],contacts:2,bodies:2}, 'Expired representation receives a changed body');
      check([], {trace:[],contacts:0,bodies:0}, 'No requests need origin contact');
    }
  },
  fullstack: {
    contract: 'Input {local, zone:"Demo/Desk", transition:"back"|"forward", offset?}. Local is YYYY-MM-DDTHH:mm. Offset is minutes east of UTC. Return {state,candidates,booking}. Chronological candidates are [offset,UTC string ending HH:mmZ]. State is gap, choose, mismatch or scheduled. Booking is [local,zone,offset,UTC] only if scheduled, otherwise null. A unique offset can be inferred. Invalid date or zone returns null.',
    solve: input => schedule(input),
    broken: input => schedule(input, true),
    test(check) {
      const zone = 'Demo/Desk';
      const back = {zone,local:'2027-10-31T02:30',transition:'back'};
      const forward = {zone,local:'2027-03-28T02:30',transition:'forward'};
      const pair = [[120,'2027-10-31T00:30Z'],[60,'2027-10-31T01:30Z']];
      check(back, {state:'choose',candidates:pair,booking:null}, 'A repeated hour requires explicit selection');
      check({...back,offset:120}, {state:'scheduled',candidates:pair,booking:[back.local,zone,120,'2027-10-31T00:30Z']}, 'Book the earlier occurrence');
      check({...back,offset:60}, {state:'scheduled',candidates:pair,booking:[back.local,zone,60,'2027-10-31T01:30Z']}, 'Book the later occurrence');
      check({...back,offset:180}, {state:'mismatch',candidates:pair,booking:null}, 'A forged offset cannot select an instant');
      check({...forward,offset:120}, {state:'gap',candidates:[],booking:null}, 'No offset can repair a nonexistent time silently');
      check({...forward,local:'2027-03-28T03:30',offset:120}, {state:'scheduled',candidates:[[120,'2027-03-28T01:30Z']],booking:['2027-03-28T03:30',zone,120,'2027-03-28T01:30Z']}, 'User-confirmed correction round trips');
      check({...back,local:'2027-10-31T00:15'}, {state:'scheduled',candidates:[[120,'2027-10-30T22:15Z']],booking:['2027-10-31T00:15',zone,120,'2027-10-30T22:15Z']}, 'UTC conversion crosses midnight');
      check({...back,local:'2027-10-31T03:00',offset:120}, {state:'mismatch',candidates:[[60,'2027-10-31T02:00Z']],booking:null}, 'A stale offset is rejected at the end of the repeated hour');
      check({...back,local:'2027-02-29T01:30'}, null, 'The fixture refuses calendar rollover');
      check({...back,zone:'Other'}, null, 'An unrelated zone cannot reuse the transition rule');
    }
  },
  backend: {
    contract: 'For one existing item, input {item:[integer revision,title,quantity], writes:[[If-Match tag,title,quantity], ...]} in commit order. Represent strong tags as quoted strings such as "v7". Return {responses:[[200 or 412,current quoted tag], ...],item:[final revision,title,quantity]}. Compare one strong tag per request and replace the whole row atomically. This is a serial trace of contenders.',
    solve: input => replace(input),
    broken: input => replace(input, true),
    test(check) {
      const item = [7,'old',1], a = ['"v7"','new',1], b = ['"v7"','old',2];
      const weak = ['W/"v8"','old',2], merged = ['"v8"','new',2];
      const aWon = [8,'new',1], reject = [412,'"v8"'], success = [200,'"v8"'];
      check({item,writes:[a,b]}, {responses:[success,reject],item:aWon}, 'Two writers started on v7 and A committed first');
      check({item,writes:[b,a]}, {responses:[success,reject],item:[8,'old',2]}, 'Reversing commit order preserves the other winning row');
      check({item,writes:[a,b,weak,merged]}, {responses:[success,reject,reject,[200,'"v9"']],item:[9,'new',2]}, 'Reconcile both edits with a fresh strong tag');
      check({item,writes:[['W/"v7"','unsafe',5]]}, {responses:[[412,'"v7"']],item}, 'Matching opaque text in a weak validator is insufficient');
      check({item,writes:[['v7','unsafe',5]]}, {responses:[[412,'"v7"']],item}, 'Unquoted text fails this single-validator contract');
      check({item,writes:[a,a]}, {responses:[success,reject],item:aWon}, 'Replaying the same tag cannot advance twice');
      check({item,writes:[]}, {responses:[],item}, 'A read-only trace preserves the revision');
    }
  },
  'principal-90': {
    contract: 'Input {work, start, proof, cost}. Per team give positive engineer-days, first eligible quarter (1-based), and earliest parity approval quarter or null for missing approval. cost is positive legacy engineer-days per quarter. Each team can spend 4 days per quarter. Return {retired,breakEven,timeline}. The first two are quarter numbers or null. Q1–Q4 rows are [work by team, cumulative spend including legacy, cumulative net savings].',
    solve: input => sunset(input),
    broken: input => sunset(input, true),
    test(check) {
      const base = {work:[3,5,8],start:[1,1,1],proof:[1,2,2],cost:12};
      const q1 = [[3,4,4],23,-11], q2 = [[0,1,4],40,-16], none = [0,0,0];
      check(base, {retired:2,breakEven:4,timeline:[q1,q2,[none,40,-4],[none,40,8]]}, 'All migrations finish before savings begin');
      check({...base,start:[1,1,2],proof:[1,2,3]}, {retired:3,breakEven:5,timeline:[[[3,4,0],19,-7],[[0,1,4],36,-12],[[0,0,4],52,-16],[none,52,-4]]}, 'C starts in Q2 and pushes break-even beyond the horizon');
      check({...base,proof:[1,2,4]}, {retired:4,breakEven:6,timeline:[q1,q2,[none,52,-16],[none,64,-16]]}, 'Consumer approval can delay retirement after all coding ends');
      check({...base,proof:[1,null,2]}, {retired:null,breakEven:null,timeline:[q1,q2,[none,52,-16],[none,64,-16]]}, 'Missing approval leaves no committed retirement date');
      check({...base,start:[1,1,2]}, {retired:3,breakEven:5,timeline:[[[3,4,0],19,-7],[[0,1,4],36,-12],[[0,0,4],52,-16],[none,52,-4]]}, 'Early approval cannot retire unfinished work');
      check({work:[4],start:[1],proof:[1],cost:4}, {retired:1,breakEven:2,timeline:[[[4],8,-4],[[0],8,0],[[0],8,4],[[0],8,8]]}, 'Exactly zero net savings counts as break-even');
      check({work:[1],start:[5],proof:[5],cost:2}, {retired:5,breakEven:6,timeline:[[[0],2,0],[[0],4,0],[[0],6,0],[[0],8,0]]}, 'No progress during the planning horizon');
    }
  },
  'devops-60': {
    contract: 'Input {init, outage, stall, end} in seconds. Windows are inclusive [from,to] or null, for database outage and local stall. Check at 5-second multiples through end. Emit [second, event] transitions from unready. Events are started, ready, removed, restart. Probe readiness and liveness immediately on startup success. Stop at first restart after 12 consecutive startup or 3 consecutive local liveness failures.',
    solve: input => probes(input),
    broken: input => probes(input, true),
    test(check) {
      const main = {init:45,outage:[70,95],stall:null,end:125};
      const normal = [[45,'started'],[45,'ready'],[70,'removed'],[100,'ready']];
      check(main, normal, 'The database outage removes traffic without a restart');
      check({...main,stall:[110,130]}, [...normal,[110,'removed'],[120,'restart']], 'A local stall restarts on the third failed check');
      check({...main,stall:[110,119]}, [...normal,[110,'removed'],[120,'ready']], 'Two liveness failures recover on the next success');
      check({...main,init:61}, [[60,'restart']], 'Twelve startup failures prevent traffic');
      check({...main,init:60,outage:null}, [[60,'started'],[60,'ready']], 'The twelfth startup check may still succeed');
      check({...main,outage:[30,95]}, [[45,'started'],[100,'ready']], 'Local startup does not wait for the database');
      check({...main,stall:[70,95]}, [[45,'started'],[45,'ready'],[70,'removed'],[80,'restart']], 'A coincident stall still triggers restart');
      check({...main,end:4}, [], 'A run shorter than the first probe has no events');
    }
  },
  network: {
    contract: 'Input {ttl,minimum,created,asks} with nonnegative seconds and chronological [second,resolver ID] pairs. Return [answer, remaining negative seconds, contacted authority boolean] for every ask. Only NXDOMAIN is cached. The record is present from created onward. Expire negatives at the smaller SOA value. Cache hits leave the expiration time unchanged.',
    solve: input => resolve(input),
    broken: input => resolve(input, true),
    test(check) {
      const base = {ttl:600,minimum:180,created:40};
      const miss = ['NXDOMAIN',180,true], found = ['present',0,true], short = ['NXDOMAIN',30,true];
      check({...base,asks:[[0,'A'],[45,'A'],[45,'B'],[179,'A'],[180,'A']]},
        [miss,['NXDOMAIN',135,false],found,['NXDOMAIN',1,false],found], 'A retains a negative while B sees the new record');
      check({...base,ttl:30,asks:[[0,'A'],[45,'A']]}, [short,found], 'An expired negative can discover a new record');
      check({...base,ttl:30,asks:[[0,'A'],[35,'A'],[45,'A'],[65,'A']]},
        [short,short,['NXDOMAIN',20,false],found], 'A genuine refresh at second 35 extends the negative to 65');
      check({...base,ttl:30,asks:[[0,'A'],[29,'A'],[30,'A']]},
        [short,['NXDOMAIN',1,false],short], 'A hit at second 29 cannot extend the first lifetime');
      check({...base,minimum:0,asks:[[1,'A'],[1,'A'],[40,'A']]},
        [['NXDOMAIN',0,true],['NXDOMAIN',0,true],found], 'A zero lifetime never produces a negative hit');
      check({...base,created:0,asks:[[0,'A'],[1,'A']]}, [found,found], 'This model intentionally excludes positive caching');
      check({...base,asks:[]}, [], 'An empty resolver schedule emits no rows');
    }
  }
};
