// Transfer starts with the exercise-specific change, then varies a second constraint
// and the required evidence. Retrying advances that second constraint.
const facets = {
  algorithms:[
    'Assume extreme skew: 80% of operations touch one key or one input class.',
    'Set usable memory to half of the original allowance.',
    'Assume stable ordering is required even when ranks or timestamps tie.',
    'Compare the original workload with a tenfold increase in input size.',
  ],
  runtime:[
    'Assume one worker can pause after reading shared state and resume after another worker commits.',
    'Assume every resource must be released correctly even when cancellation races with completion.',
    'Allow fewer workers or connections than the busiest part of the trace needs.',
    'Allow one stale observation per worker and show how you distinguish it from a valid result.',
  ],
  data:[
    'One tenant owns 80% of the data. Compare its behavior with the median tenant.',
    'Assume a read or diagnostic runs while a compatible schema change is rolled out.',
    'Limit the new evidence run to a realistic sample; explain what inference needs more observations.',
    'Assume retention is reduced by half and old events can arrive late.',
  ],
  systems:[
    'Assume one dependency times out after it may have committed its side effect.',
    'Reduce the capacity of one dependency by half while demand stays constant.',
    'Assume observability is delayed by one measurement interval.',
    'Assume parts of the rollout must be reversed while previous requests are still in flight.',
  ],
  assurance:[
    'Include a synthetic role that was revoked after the initial review.',
    'Assume one intended denied case produces incomplete audit evidence.',
    'Add a second tenant with a different policy version during a staged rollout.',
    'Require that one verification artifact can be reproduced with minimal synthetic data by a separate reviewer.',
  ],
  organization:[
    'Assume two affected stakeholders optimize different outcomes and both must agree to a pilot.',
    'Assume the team loses half of its implementation time.',
    'Assume the riskiest assumption stays uncertain until one cohort runs for a week.',
    'Assume the preferred vendor, owner or dependency changes after launch; specify what evidence survives the handoff.',
  ],
};

const domainFacets = {
  algorithm:'algorithms',debugging:'runtime',concurrency:'runtime',performance:'runtime',
  database:'data',networking:'systems','backend-correctness':'systems','distributed-systems':'systems',
  'system-design':'systems',reliability:'systems','cloud-platform':'systems','architecture-kata':'systems',
  security:'assurance','ai-verification':'assurance','code-review':'organization',
  leadership:'organization',strategy:'organization',business:'organization',capstone:'systems',
};

const evidenceByOffset = {
  1:'Reconstruct the key invariant from memory. Give the first concrete observation that would confirm or falsify it.',
  3:'Construct a counterexample to the original decision. Use it to distinguish two competing explanations.',
  7:'Propose a different approach. Compare both against a common fixture, measurement or decision criterion.',
  14:'Compare a failure and a recovery path. Defend a stop or rollback decision with an observable trigger.',
  30:'Derive the reasoning from first principles. Specify both a durable regression check and a signal for drift.',
};

export function transferChallenge(item,offset,sequence) {
  const deck = facets[domainFacets[item.domain]];
  const position = item.reviewIntervals.indexOf(offset)+sequence-1;
  return {
    scenario:deck[position%deck.length],
    evidence:evidenceByOffset[offset],
    revisit:sequence > deck.length ? 'Use a fresh example and compare it with your earlier failed check. Identify which assumption changes the prediction.' : '',
  };
}
