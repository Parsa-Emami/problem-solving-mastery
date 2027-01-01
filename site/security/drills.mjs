// These are local decision exercises. Data, thresholds and policies are fictional.
// Expected answers are written independently of the reference functions.
const flag = x => typeof x === 'boolean';
const count = x => Number.isSafeInteger(x) && x >= 0;
const positive = x => count(x) && x > 0;
const oneOf = (...values) => x => values.includes(x);
const nullable = check => x => x === null || check(x);
const shape = schema => input => input !== null && typeof input === 'object' && !Array.isArray(input)
  && Object.keys(input).length === Object.keys(schema).length
  && Object.entries(schema).every(([key, check]) => Object.hasOwn(input, key) && check(input[key]));
const record = (input, expected, reason) => ({input, expected, reason});

function exercise(title, task, sample, schema, decide, examples) {
  const valid = shape(schema);
  return {
    title,
    task: task + ' Accept exactly the sample keys. Return invalid for missing or extra keys, wrong types and out-of-range values. All numbers must be safe JavaScript integers.',
    sample,
    cases: examples.map(([changes, expected, reason]) => record({...sample, ...changes}, expected, reason)),
    run: input => valid(input) ? decide(input) : 'invalid',
  };
}

const email = exercise(
  'Decide when to escalate a receipt',
  'scan is hold, clear or pending. matched is a boolean for sender alignment. seconds is nonnegative elapsed time since receipt. A hold always returns quarantine. A sender mismatch or more than 120 seconds returns review. Otherwise, clear returns deliver. For pending, return wait before second 120 and review at second 120.',
  {scan:'pending', matched:true, seconds:90},
  {scan:oneOf('hold','clear','pending'), matched:flag, seconds:count},
  ({scan, matched, seconds}) => {
    if (scan === 'hold') return 'quarantine';
    if (!matched || seconds > 120) return 'review';
    if (scan === 'clear') return 'deliver';
    return seconds === 120 ? 'review' : 'wait';
  },
  [
    [{}, 'wait', 'The verdict is pending with 30 seconds left.'],
    [{seconds:119}, 'wait', 'One second remains before the deadline.'],
    [{seconds:120}, 'review', 'At the deadline, escalate an unresolved receipt.'],
    [{scan:'clear', seconds:120}, 'deliver', 'Accept a clear verdict exactly at the deadline.'],
    [{scan:'clear', seconds:121}, 'review', 'A late verdict cannot close an escalated case automatically.'],
    [{scan:'clear', matched:false}, 'review', 'A clear scan still requires sender alignment.'],
    [{scan:'clear', seconds:0}, 'deliver', 'An immediate verdict needs no delay.'],
    [{scan:'hold', matched:false, seconds:180}, 'quarantine', 'A confirmed quarantine takes precedence.'],
    [{scan:'hold'}, 'quarantine', 'Only pending verdicts can wait.'],
    [{seconds:-1}, 'invalid', 'Elapsed time must be nonnegative.'],
    [{matched:'false'}, 'invalid', 'A string cannot stand in for a boolean.'],
    [{scan:'unseen'}, 'invalid', 'The contract excludes unknown scan states.'],
  ],
);

const checkVersion = nullable(count);
const release = exercise(
  'Validate release evidence for one build',
  'version is a positive build number. The sast, sca and dast fields represent static, dependency and dynamic checks. A positive value identifies the passing build, zero means failure and null indicates missing evidence. The booleans scoped, approved and incident indicate correct role scope, release approval and an open incident. In order, return deny for incorrect scope or missing approval, hold for an open incident, recheck for any check that differs from version and release otherwise.',
  {version:7, sast:7, sca:7, dast:7, scoped:true, approved:true, incident:false},
  {version:positive, sast:checkVersion, sca:checkVersion, dast:checkVersion, scoped:flag, approved:flag, incident:flag},
  ({version, sast, sca, dast, scoped, approved, incident}) => {
    if (!scoped || !approved) return 'deny';
    if (incident) return 'hold';
    return [sast, sca, dast].every(n => n === version) ? 'release' : 'recheck';
  },
  [
    [{}, 'release', 'All evidence belongs to this build.'],
    [{version:1, sast:1, sca:1, dast:1}, 'release', 'The smallest positive version is valid.'],
    [{scoped:false}, 'deny', 'Reject an overly broad role.'],
    [{approved:false, incident:true}, 'deny', 'Check approval before incident status.'],
    [{incident:true, sca:null}, 'hold', 'An open incident takes priority over a recheck.'],
    [{sast:6}, 'recheck', 'The previous build result cannot clear this release.'],
    [{sca:0}, 'recheck', 'A failed dependency check needs attention.'],
    [{dast:null}, 'recheck', 'Dynamic test evidence is missing.'],
    [{dast:8}, 'recheck', 'A newer build also fails to match.'],
    [{version:0}, 'invalid', 'Release numbers start at one.'],
    [{sca:-2}, 'invalid', 'A negative result code is invalid.'],
    [{approved:1}, 'invalid', 'Approval requires an explicit boolean.'],
  ],
);

const review = exercise(
  'Limit a review assistant’s authority',
  'actor is agent or reviewer. action is read, draft, rate, publish or merge. head is the positive revision number and signed is the positive revision with human approval or null. evidence is a boolean indicating available evidence. Return allow for read and draft for both roles. For all other actions return deny for an agent or inspect for a reviewer missing evidence. With evidence a reviewer can rate. Publishing and merging also require approval for the current revision, otherwise return resign. Return allow for any permitted action.',
  {actor:'agent', action:'publish', head:3, signed:3, evidence:true},
  {actor:oneOf('agent','reviewer'), action:oneOf('read','draft','rate','publish','merge'), head:positive,
    signed:nullable(positive), evidence:flag},
  ({actor, action, head, signed, evidence}) => {
    if (action === 'read' || action === 'draft') return 'allow';
    if (actor === 'agent') return 'deny';
    if (!evidence) return 'inspect';
    return action === 'rate' || signed === head ? 'allow' : 'resign';
  },
  [
    [{}, 'deny', 'Human approval gives the assistant no right to publish.'],
    [{action:'read', signed:null, evidence:false}, 'allow', 'The summary can be read before human review.'],
    [{action:'draft'}, 'allow', 'Drafting is within the scope of the assistant.'],
    [{action:'rate'}, 'deny', 'A person assigns final severity.'],
    [{action:'merge', evidence:false}, 'deny', 'The assistant can never merge.'],
    [{actor:'reviewer', action:'rate', signed:null}, 'allow', 'A reviewer with evidence can assign severity.'],
    [{actor:'reviewer', action:'merge', evidence:false}, 'inspect', 'The reviewer needs evidence before taking action.'],
    [{actor:'reviewer', signed:2}, 'resign', 'Prior approval does not cover new revisions.'],
    [{actor:'reviewer', action:'merge', signed:null}, 'resign', 'Approval and evidence are separate requirements.'],
    [{actor:'reviewer', action:'merge'}, 'allow', 'The reviewer has evidence and approval for this revision.'],
    [{actor:'owner'}, 'invalid', 'The contract excludes this role.'],
    [{head:1.5}, 'invalid', 'Revision numbers must be integers.'],
  ],
);

const transfer = shape({tenant:positive, key:positive, amount:positive});
const history = rows => Array.isArray(rows) && rows.length <= 100 && rows.every(transfer);
const ledger = exercise(
  'Classify a new, repeated or conflicting transfer',
  'request is a transfer. ledger is an array of up to 100 earlier transfers. Each transfer contains exactly three positive numbers representing tenant ID (tenant), request key (key) and amount (amount). Validate every row before deciding. Consider only matching tenant and key pairs. Return conflict if any matching row has a different amount, replay if matches exist and all amounts agree, or create if none match.',
  {request:{tenant:1, key:9, amount:25}, ledger:[{tenant:1, key:9, amount:25}]},
  {request:transfer, ledger:history},
  ({request, ledger}) => {
    const matches = ledger.filter(row => row.tenant === request.tenant && row.key === request.key);
    if (matches.some(row => row.amount !== request.amount)) return 'conflict';
    return matches.length ? 'replay' : 'create';
  },
  [
    [{}, 'replay', 'Repeating the same request creates no financial effect.'],
    [{ledger:[]}, 'create', 'An empty ledger has no matching request.'],
    [{request:{tenant:2, key:9, amount:25}}, 'create', 'Two tenants may share a numeric key.'],
    [{request:{tenant:1, key:8, amount:25}}, 'create', 'An equal amount alone cannot establish a retry.'],
    [{request:{tenant:1, key:9, amount:30}}, 'conflict', 'A previously used key cannot record a different amount.'],
    [{ledger:[{tenant:1, key:9, amount:25},{tenant:1, key:9, amount:26}]}, 'conflict', 'An early match must never hide a later conflict.'],
    [{ledger:[{tenant:2, key:9, amount:2},{tenant:1, key:9, amount:25}]}, 'replay', 'Ignore another tenant when checking for conflicts.'],
    [{ledger:[{tenant:1, key:9, amount:25},{tenant:1, key:9, amount:25}]}, 'replay', 'Even two identical records cannot authorize a new transfer.'],
    [{ledger:[{tenant:1, key:9, amount:25},null]}, 'invalid', 'An incomplete ledger row invalidates the input despite an early match.'],
    [{request:{tenant:1, key:9, amount:0}}, 'invalid', 'The contract excludes zero-value transfers.'],
    [{request:{tenant:1, key:'9', amount:25}}, 'invalid', 'Do not coerce a string key to a number.'],
    [{ledger:{}}, 'invalid', 'The ledger must be an array.'],
  ],
);

const ranking = exercise(
  'Prioritize reviews during a model outage',
  'grant is allow, deny or null for unknown authorization. score is an integer from 0 to 100 or null for an unavailable model. age is the nonnegative event age in minutes and queued is a boolean indicating queue membership. In order, return deny unless grant is allow, duplicate for an existing case, urgent for age at least 15, deferred for missing score, urgent for score at least 80 and routine otherwise. A score only sets review priority.',
  {grant:'allow', score:null, age:4, queued:false},
  {grant:oneOf('allow','deny',null), score:nullable(x => count(x) && x <= 100), age:count, queued:flag},
  ({grant, score, age, queued}) => {
    if (grant !== 'allow') return 'deny';
    if (queued) return 'duplicate';
    if (age >= 15) return 'urgent';
    if (score === null) return 'deferred';
    return score >= 80 ? 'urgent' : 'routine';
  },
  [
    [{}, 'deferred', 'Hold the case for model recovery.'],
    [{grant:null, score:0}, 'deny', 'A low score cannot establish permission.'],
    [{grant:'deny', age:20, queued:true}, 'deny', 'Check authorization independently of the queue.'],
    [{age:15}, 'urgent', 'At the deadline, request urgent review even during a model outage.'],
    [{age:14, score:79}, 'routine', 'Neither threshold has been reached.'],
    [{score:80}, 'urgent', 'The score threshold itself is urgent.'],
    [{score:100, queued:true}, 'duplicate', 'A high score cannot duplicate an existing case.'],
    [{age:16, score:0}, 'urgent', 'A low score cannot override the age limit.'],
    [{score:0}, 'routine', 'Zero is a valid score.'],
    [{score:101}, 'invalid', 'This score falls outside the allowed range.'],
    [{score:-1}, 'invalid', 'Use null to signal a model outage.'],
    [{grant:'unknown'}, 'invalid', 'Use null for unknown authorization.'],
  ],
);

const system = oneOf('ACF2','RACF');
const recertify = exercise(
  'Restore a grant after quarterly review',
  'source and target each identify an ACF2 or RACF register. resource is TSO, JCL, DB2 or IMS. active is a boolean for current membership. approved is a boolean for owner approval or null. day and expires are nonnegative numbers for today and the first expired day. In order, return isolate for mismatched registers, revoke for a departure, expiry or explicit rejection, suspend for missing approval and retain otherwise. These rules apply only to the synthetic exercise.',
  {source:'RACF', target:'RACF', resource:'TSO', active:true, approved:true, day:29, expires:30},
  {source:system, target:system, resource:oneOf('TSO','JCL','DB2','IMS'), active:flag,
    approved:nullable(flag), day:count, expires:count},
  ({source, target, active, approved, day, expires}) => {
    if (source !== target) return 'isolate';
    if (!active || day >= expires || approved === false) return 'revoke';
    return approved === null ? 'suspend' : 'retain';
  },
  [
    [{}, 'retain', 'The grant is valid through the day before expiry.'],
    [{source:'ACF2'}, 'isolate', 'An identically named account in another register is independent.'],
    [{target:'ACF2', active:false}, 'isolate', 'Identify the correct register first.'],
    [{day:30}, 'revoke', 'The grant has expired on the expiry date itself.'],
    [{day:31, approved:null}, 'revoke', 'Confirmed expiry takes priority over missing evidence.'],
    [{resource:'JCL', approved:null}, 'suspend', 'Keep the grant suspended pending approval.'],
    [{resource:'DB2', approved:false}, 'revoke', 'Explicit rejection requires revocation.'],
    [{resource:'IMS', active:false}, 'revoke', 'Restoring a backup must never revive former membership.'],
    [{source:'ACF2', target:'ACF2', day:0}, 'retain', 'Matching registers and day zero are valid.'],
    [{resource:'other'}, 'invalid', 'This resource type is outside the exercise.'],
    [{approved:'yes'}, 'invalid', 'A string cannot establish owner approval.'],
    [{expires:-1}, 'invalid', 'Day numbers must be nonnegative.'],
  ],
);

const price = n => positive(n) && n <= 1_000_000;
const refund = exercise(
  'Refund two items with a shared coupon',
  'This two-item drill assigns the leftover discount to item 2. The capstone uses the largest fractional remainder. Here, first and second are original prices, each from 1 to 1,000,000. coupon is an integer discount from zero to the sum of the prices. item is 1 or 2. Check the booleans owner, refunded and online in that order. Return deny for an invalid owner, duplicate for a refunded item and pending for an offline register. Otherwise round the first proportional discount share down and assign the remaining discount to the second item. Return the requested net amount as refund:N using decimal digits for N.',
  {first:600, second:400, coupon:101, item:1, owner:true, refunded:false, online:true},
  {first:price, second:price, coupon:count, item:oneOf(1,2), owner:flag, refunded:flag, online:flag},
  ({first, second, coupon, item, owner, refunded, online}) => {
    if (coupon > first + second) return 'invalid';
    if (!owner) return 'deny';
    if (refunded) return 'duplicate';
    if (!online) return 'pending';
    const share = Math.floor(coupon * first / (first + second));
    return 'refund:' + (item === 1 ? first - share : second - (coupon - share));
  },
  [
    [{}, 'refund:540', 'The first item gets 60 units of a 101-unit discount.'],
    [{item:2}, 'refund:359', 'The second gets 41, leaving a total refund of 899.'],
    [{coupon:100, item:2}, 'refund:360', 'A 100-unit coupon divides exactly.'],
    [{coupon:0}, 'refund:600', 'Without a coupon, refund the full item price.'],
    [{coupon:1000}, 'refund:0', 'A full discount leaves zero to refund.'],
    [{first:1, second:1, item:2, coupon:1}, 'refund:0', 'The second item receives the indivisible discount unit.'],
    [{owner:false, refunded:true}, 'deny', 'Check ownership before revealing refund status.'],
    [{refunded:true, online:false}, 'duplicate', 'A completed return never goes back into the queue.'],
    [{online:false}, 'pending', 'An offline register cannot issue a final credit.'],
    [{coupon:1001}, 'invalid', 'The discount cannot exceed the order total.'],
    [{item:3}, 'invalid', 'This order has only two items.'],
    [{first:1_000_001}, 'invalid', 'The price exceeds the exercise limits.'],
  ],
);

export const drills = {
  cyber: email,
  engineer: release,
  senior: review,
  backend: ledger,
  central: ranking,
  specialist: recertify,
  stores: refund,
};
