// This file ships to learners. Keep every private case outside the checkout.
export const projects = {
  backend: {
    title: 'Transfer ledger', role: 'Backend Engineer',
    mission: 'Post transfers once, even when a caller never receives the response.',
    rules: [
      'Start with accounts as [tenant, source, destination]. Process transfers [tenant, key, amount] in input order. Amounts are integer units. Return the final accounts in original order, one status per request and an outbox of newly posted transfers.',
      'Reject unknown tenants and nonpositive amounts as invalid. For a previously posted (tenant, key), return replay for the same amount or conflict for a different amount. Check this before checking funds.',
      'If the source cannot cover a new transfer, return funds. Failures never reserve a key. On posted, move the units atomically and append the original triple to the outbox once. A replay never creates a second entry.',
    ],
    sample: {accounts:[['east',100,0],['west',60,5]],transfers:[['east','k1',25],['west','k1',60],['east','k1',25],['east','k1',30],['west','k2',5]]},
    expected: {accounts:[['east',75,25],['west',0,65]],status:['posted','posted','replay','conflict','funds'],outbox:[['east','k1',25],['west','k1',60]]},
    next: 'Replay an entire batch after reopening the database. The receipt and outbox must survive the restart.',
  },
  stores: {
    title: 'Cross-channel refunds', role: 'Security Engineer II · Stores AppSec',
    mission: 'Settle returns against the original sale and prevent duplicate credit across tills and mobile.',
    rules: [
      'Each sale is [store, order, owner, prices, coupon]. Prices are positive integers in original item order. The coupon is between zero and the sum. Requests are [store, order, actor, itemIndex, online, currentPrice]. Indexes start at zero. Ignore current prices.',
      'Match store and order, check owner and index first. Return denied on any failure. Otherwise offline means draft, even for an already settled item. A draft never reserves credit. On reconnect an online request must pass all checks again.',
      'Credit each (store, order, itemIndex) once. Later online attempts return duplicate. Split the coupon in proportion to prices, floor each share and distribute leftover units by descending fractional remainder, lower index first on ties. Compute with integer remainders before any returns.',
      'Return rows of [status, credit] in request order and the total credited. Only paid rows carry nonzero credit, unless the coupon covers the entire price.',
    ],
    sample: {sales:[['a','o1','pat',[600,400],101]],requests:[['a','o1','pat',1,false,460],['a','o1','pat',1,true,460],['a','o1','kim',0,true,600],['a','o1','pat',0,true,800],['a','o1','pat',0,true,710]]},
    expected: {rows:[['draft',0],['paid',360],['denied',0],['paid',539],['duplicate',0]],total:899},
    next: 'Send two different batch IDs for the same entitlement. Explain how you would serialize claims across batches.',
  },
  engineer: {
    title: 'Release gate', role: 'Security Engineer',
    mission: 'Produce an auditable release decision from pipeline and remediation records.',
    rules: [
      'Target is [environment, service, build]. Grant must equal [environment, service, build, "deploy"] exactly. Return scope as a boolean.',
      'Checks are [build, kind, passed]. For static, dependency and dynamic, use the last row for this build and kind. Return every missing or failing kind in that fixed order as gaps. Ignore other kinds.',
      'Reports are [environment, service, sourceId, revision, state]. Only consider this environment and service. Keep the highest revision for each source. At equal revision an open report wins. Only verified clears a blocker. Return sorted unique blocker IDs.',
      'Allow only with matching scope, no gaps and no blockers. A test record can never override a production record.',
    ],
    sample: {target:['prod','orders','b7'],grant:['prod','orders','b7','deploy'],checks:[['b7','static',true],['b7','dependency',true],['b6','dynamic',true]],reports:[['prod','orders','f1',2,'verified'],['prod','orders','f1',1,'open'],['prod','orders','f2',1,'open']]},
    expected: {scope:true,gaps:['dynamic'],blockers:['f2'],allow:false},
    next: 'Use the exported JSON as a CI decision. Fail the step if the result is missing, malformed or allow is false.',
  },
  cyber: {
    title: 'Mail trace processor', role: 'Cyber Security Engineer',
    mission: 'Reconcile delayed verdicts and issue a support queue without retaining message bodies.',
    rules: [
      'Each trace is [cohort, id, aligned, verdict, seconds]. Verdict is clean, blocked or pending. Treat a result after 120 seconds as unresolved. Only approved cohorts listed in rollout use the new rule. approved=false always restores the old rule.',
      'Check sender alignment first. Misalignment means quarantine at time 0. The old rule quarantines any delay or pending result at time 0. Otherwise it applies the immediate verdict.',
      'The new rule sends a pending or late result to review at second 120. For an in-time result deliver clean and quarantine blocked at the supplied second. The deadline is inclusive.',
      'Return rows [cohort, id, decision, time] in input order. Include a count for all three decisions, including zero counts.',
    ],
    sample: {approved:true,rollout:['a'],traces:[['a','m1',true,'clean',90],['a','m2',true,'pending',0],['b','m1',true,'clean',90],['a','m3',false,'clean',1]]},
    expected: {rows:[['a','m1','deliver',90],['a','m2','review',120],['b','m1','quarantine',0],['a','m3','quarantine',0]],counts:{deliver:1,quarantine:2,review:1}},
    next: 'Compare a canary with an all-cohort run and a rollback. Check both the escalation queue and the delivery limit.',
  },
  specialist: {
    title: 'Payroll recertification', role: 'Security Specialist',
    mission: 'Reconstruct access from a register backup and report drift before restoring payroll permissions.',
    rules: [
      'Each grant is [register, user, resource, expiryDay, approved]. Keys are the first three columns. Apply changes [register, user, resource, approved] in sequence. A change updates only an existing key.',
      'For departed [register, user] pairs revoke every grant in that register. Also revoke when expiryDay is at or before today. Otherwise keep approved grants and suspend the rest. Approval never overrides expiry or departure.',
      'Return rows [register, user, resource, decision] in grant order. Compare with the expected snapshot (same format). Return drift as unique key triples for changed, absent or additional rows sorted lexicographically by register, user, resource.',
    ],
    sample: {today:10,grants:[['ACF2','sam','TSO',12,true],['RACF','sam','TSO',12,false],['RACF','lee','IMS',10,true]],changes:[['RACF','sam','TSO',true]],departed:[['ACF2','sam']],snapshot:[['ACF2','sam','TSO','keep'],['RACF','sam','TSO','keep'],['RACF','lee','IMS','revoke']]},
    expected: {rows:[['ACF2','sam','TSO','revoke'],['RACF','sam','TSO','keep'],['RACF','lee','IMS','revoke']],drift:[['ACF2','sam','TSO']]},
    next: 'Restore yesterday’s file to a new namespace. Reapply departures and inspect every changed entitlement.',
  },
  central: {
    title: 'Access review queue', role: 'Central Security Engineer',
    mission: 'Rank cases for a human reviewer while keeping permission decisions independent of model availability.',
    rules: [
      'Events are [service, id, authorized, score, needsReview]. Deduplicate by (service, id). Preserve first-seen order. Any false permission for a key makes deny final. needsReview is a stable reference label used only for measurement.',
      'A missing score is null. Keep the last non-null score. Authorized requests with no score stay pending. Otherwise classify review at or above threshold and clear below. Return rows [service, id, decision].',
      'Return queue as review key pairs in descending score order with first-seen order breaking ties. Denied and pending requests never enter the queue.',
      'For each observed service return [service, truePositives, falsePositives, falseNegatives, trueNegatives] in service name order. Count only review and clear outcomes. Roll out only with at least one service, no pending rows, and each service meeting minTP and maxFP inclusively.',
    ],
    sample: {threshold:70,minTP:1,maxFP:0,events:[['api','1',true,null,true],['api','2',false,80,false],['api','1',true,70,true],['web','1',true,40,false]]},
    expected: {rows:[['api','1','review'],['api','2','deny'],['web','1','clear']],queue:[['api','1']],metrics:[['api',1,0,0,0],['web',0,0,0,1]],rollout:false},
    next: 'Compare two thresholds with the same evaluation set. Identify which service prevents rollout and why.',
  },
  senior: {
    title: 'Review assistant audit', role: 'Senior Application Security Engineer',
    mission: 'Measure review quality against independent labels and enforce separation of duties.',
    rules: [
      'Changes are unique [team, id, warning, confirmed] rows. Count warnings against confirmed labels before human review. Return matrix as [true positives, false positives, false negatives, true negatives]. Return precision and recall as unreduced [numerator, denominator] pairs. Keep zero denominators.',
      'Actions are [team, id, actor, operation, rationale]. Allow read and draft for human or assistant on known changes. Only a human can set severity with a nonblank rationale, publish after severity or merge after publication. Deny unknown changes, actors and operations.',
      'Process actions in order. Denied actions have no effect. Keep separate state per team and ID. Return zero-based denied action indexes and missing as [team, id] pairs for confirmed findings without valid human severity, in change order.',
    ],
    sample: {changes:[['blue','1',true,true],['red','1',false,true],['red','2',true,false]],actions:[['blue','1','assistant','publish',''],['red','1','human','severity','Owner verified'],['blue','1','human','merge','']]},
    expected: {matrix:[1,1,1,0],precision:[1,2],recall:[1,2],denied:[0,2],missing:[['blue','1']]},
    next: 'Review false negatives and export an approval log. Explain why the unflagged changes still need sampling.',
  },
};
export const order = Object.keys(projects);
export const areaFor = id => 'role-' + id;
