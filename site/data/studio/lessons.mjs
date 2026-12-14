export const library = {
  algorithms:['MIT 6.006 · Algorithms, lectures and problem sets','https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/'],
  math:['MIT 6.042J · Proofs, counting and probability','https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-spring-2015/'],
  systems:['MIT 6.5840 · Distributed systems papers and labs','https://pdos.csail.mit.edu/6.824/'],
  os:['OSTEP · Virtualization, concurrency and persistence','https://pages.cs.wisc.edu/~remzi/OSTEP/'],
  data:['CMU 15-445 · Database systems','https://15445.courses.cs.cmu.edu/fall2024/'],
  plans:['PostgreSQL · Using EXPLAIN','https://www.postgresql.org/docs/current/using-explain.html'],
  sre:['Google SRE · Operations, incidents and capacity','https://sre.google/sre-book/table-of-contents/'],
  tools:['MIT · The Missing Semester','https://missing.csail.mit.edu/'],
  security:['OWASP ASVS · Verification requirements','https://asvs.owasp.org/'],
  writing:['Google · Technical Writing One','https://developers.google.com/tech-writing/one/'],
  interview:['MIT · Interviewing toolkit','https://capd.mit.edu/resources/career-toolkit-interviewing/'],
  review:['Google Engineering Practices · Code review','https://google.github.io/eng-practices/review/'],
  http:['RFC 9110 · HTTP semantics','https://www.rfc-editor.org/rfc/rfc9110'],
};

export const mastery = [
  [
    "math",
    "Forecast before collecting evidence. Expecting eight successes in ten and observing six gives a signed confidence gap of +20 percentage points.",
    "Separate assumption errors from execution errors and repeat with an unseen sample of equal size."
  ],
  [
    "writing",
    "Translate a vague goal into a contract. Faster reports could mean the first visible row in two seconds or a full file in ten. One favors streaming, the other may favor batching.",
    "Write two acceptance tests that choose different winners. Identify the promise the user needs."
  ],
  [
    "math",
    "A universal claim fails on a single counterexample. To refute “every connected graph has a cycle”, join two vertices with one edge.",
    "Restrict the graph to minimum degree two. Prove a claim for finite simple graphs using a longest path."
  ],
  [
    "algorithms",
    "State must retain every distinction that changes a future answer. Two $10 carts differ if only one contains a refundable item.",
    "Find histories with equal summaries and different legal next steps. Add the smallest separating field."
  ],
  [
    "algorithms",
    "Price a representation against the workload. A million lookups and ten inserts might justify shifts in a sorted array. Reversing those frequencies changes the cost.",
    "Benchmark skewed keys. Report worst operation, total time, storage and duplicate behavior."
  ],
  [
    "algorithms",
    "A pattern needs a reason to discard work. With positive weights, extending a window never lowers its sum. Adding −4 to 7 restores a budget of 5 and breaks that argument.",
    "Construct a counterexample to your first rule and compare the revision with a slower oracle."
  ],
  [
    "algorithms",
    "Tiling length n with tiles of size 1 or 2 yields F(n−1)+F(n−2) by the last tile, with F(0)=F(1)=1. The recurrence needs a complete state and decreasing argument.",
    "Forbid adjacent long tiles. Identify extra state and verify by enumerating n through 6."
  ],
  [
    "sre",
    "Queue delay predicts rising wait with stable service time. Slow execution predicts the reverse first. An end-to-end timer hides the distinction.",
    "Introduce synthetic clock skew and find a remaining discriminator."
  ],
  [
    "sre",
    "A trigger explains timing while contributing conditions explain impact. A deploy at 09:00 and backlog at 09:02 are correlated. A control group helps test causality.",
    "Remove one factor on paper. Predict residual failures and assign a measurable follow-up."
  ],
  [
    "plans",
    "Speeding up the 60% component by 3× leaves 40% + 20% of the original time for about 1.67× overall. Measure the fraction first.",
    "Repeat with a colder cache. Compare medians and tails and explain the changed fraction."
  ],
  [
    "sre",
    "At 110 arrivals and 100 completions per second a queue grows by 600 in a minute. Dropping arrivals to 90 needs another minute to drain that backlog.",
    "Add retries and a queue bound. Plot accepted work, losses and recovery time."
  ],
  [
    "systems",
    "Define the promise at acknowledgment. A write accepted in volatile memory can vanish on restart. Waiting for durable replication changes latency and tolerated failures.",
    "Lose a reply after commit. Defend what another reader may observe."
  ],
  [
    "security",
    "Bind protections to business rules. An editor can update a draft yet require another approver to publish. Resource state and role both matter.",
    "Change roles midway through a fictional workflow and specify expected decisions and redacted evidence."
  ],
  [
    "math",
    "A $200 pilot avoiding a $2,000 mistake in one case out of five has $400 expected gross benefit before other costs.",
    "Find the break-even probability and test a pessimistic estimate against a worst-case constraint."
  ],
  [
    "interview",
    "Lead with an invariant, show the simplest valid method and explain cost. A linear scan can beat index construction for one query.",
    "Introduce a million queries and changing records. Explain your revision in 90 seconds."
  ],
  [
    "review",
    "When two reviewers award 70 and 90, locate the disputed criterion before averaging. Missing reproduction evidence may be decisive.",
    "Submit a clean reproduction and failed assumption. Retest the weakest skill after a week."
  ]
];

export const principal = [
  [
    "writing",
    "For every hundred tasks accepted and 95 completed, five remain pending unless work is discarded. Reconcile counts before explaining the gap.",
    "Introduce late reports. Define the observation window in which your claim is valid."
  ],
  [
    "algorithms",
    "A potential function pays for expensive operations. A stack that occasionally empties can charge each removal to an earlier insertion. No element pays twice.",
    "Add a snapshot after every update. Recalculate total work."
  ],
  [
    "os",
    "Two workers reading a counter of 4 and both writing 5 lose an increment despite valid individual operations. Define the indivisible transition.",
    "Compare locking and a single-owner queue. Include cancellation during a wait."
  ],
  [
    "http",
    "A 300 ms deadline with 40 ms reserved for response handling leaves at most 260 ms for attempts and backoff.",
    "Lose a reply after a side effect and identify which requests are safe to repeat."
  ],
  [
    "data",
    "Indexes may save scans but add random reads and writes. Estimating ten rows when there are 50000 can reverse a join choice.",
    "Compare two plans on skewed synthetic data. Locate the first estimation error and its downstream effects."
  ],
  [
    "systems",
    "Two sets of three among five replicas overlap in at least one member. This alone cannot establish ordering, persistence or conflict resolution.",
    "Change membership during a write and name the extra protocol guarantee required."
  ],
  [
    "systems",
    "A consumer that commits work before its offset risks duplicate effects after a crash. Committing the offset first risks lost work.",
    "Enumerate crash points and design an idempotent projection. Repeat with a late event."
  ],
  [
    "writing",
    "A boundary owns a decision. If two services compute invoice eligibility independently, a policy change can produce inconsistent results.",
    "Write a migration ADR with rollback, version skew and a criterion for removing the old path."
  ],
  [
    "sre",
    "At 99.95% success, 200000 eligible requests allow 100 failures. A burst of 40 consumes 40% of the budget regardless of duration.",
    "Design short-term warning and long-term action rules. Test two bursts and a quiet period."
  ],
  [
    "security",
    "A billing worker may need an order total while support needs order state. Copying the entire record increases exposure.",
    "Design minimal contracts and evidence of deletion after the retention window."
  ],
  [
    "os",
    "A host can have spare CPU while a constrained workload experiences throttling. Host averages hide per-workload limits.",
    "Compare a noisy neighbor and tight quota in disposable workloads. Predict which metric separates them."
  ],
  [
    "review",
    "Two early adopters can inform rollout to ten teams only if their constraints represent the rest. Explicitly document exceptions.",
    "Identify the least represented team, negotiate a stop rule and plan a reversible rehearsal."
  ],
  [
    "math",
    "Saving 200 minutes while adding three errors requiring 90 minutes each loses 70 minutes before review costs.",
    "Estimate break-even error frequency. Test a holdout stratified by difficulty."
  ],
  [
    "sre",
    "An API can return 200 while its newest record is two hours old. Track freshness separately from availability.",
    "Design a replay check that detects duplicate effects and proves the recovered cutoff."
  ],
  [
    "systems",
    "A testable decision memo assigns a failure model, observable outcome and owner to each promise. Trace one invariant through storage, retries and user messaging.",
    "Defend your architecture with a dependency unavailable and half the operating budget."
  ]
];

export const interview = {
  "algorithm": [
    "algorithms",
    "Specify a state, transition and termination argument. Compare against a slow correct baseline on a small domain.",
    "Double input size and justify the expected cost ratio."
  ],
  "coding": [
    "tools",
    "Write a small failing case first. For a parser, include an empty, valid and truncated record. Make errors observable at the API boundary.",
    "Request a fourth case. Explain what the tests cannot establish."
  ],
  "fundamentals": [
    "os",
    "A virtual address identifies memory within a process. Equal virtual addresses in two processes may map to different physical pages.",
    "Explain a change in implementation that preserves the abstraction."
  ],
  "backend": [
    "http",
    "If a reservation is accepted but its reply is lost, a timeout alone cannot reveal the result. Specify a retry contract.",
    "Choose an identity, expiry policy and reconciliation strategy for delayed duplicates."
  ],
  "design": [
    "systems",
    "864000 requests daily average ten per second. A 20× peak changes the capacity question to 200 per second.",
    "Include a downstream limit and define graceful degradation."
  ],
  "architecture": [
    "writing",
    "A shared database simplifies local transactions but can couple releases. A service boundary introduces new failure cases.",
    "Write an ADR and state a measurable reversal condition."
  ],
  "security": [
    "security",
    "Specify which subject may perform which action on which resource. A guest reader and publishing editor have different contracts.",
    "Use synthetic decisions for expired grants and missing context."
  ],
  "debugging": [
    "sre",
    "A timeout describes a symptom. Compare queue, connection and execution durations before considering retries.",
    "Select the cheapest observation that removes a hypothesis. Give a rollback trigger."
  ],
  "review": [
    "review",
    "A second delivery charging the same order twice is testable. A vague concern about reliability leaves the owner guessing.",
    "Separate a blocking defect from a style suggestion and add a regression check."
  ],
  "quality": [
    "sre",
    "A unit test can validate a conversion while a smoke test detects whether a packaged service exposes it.",
    "Remove a dependency on paper and identify the first failing check and a remaining gap."
  ],
  "sql": [
    "plans",
    "One order with two payments and three shipments can yield six rows after joins. Define result grain before aggregation.",
    "Use the SQLite fixture with a tie and missing child. Check cardinality after each join."
  ],
  "recovery": [
    "data",
    "A 09:55 snapshot and 10:10 outage leave a possible fifteen-minute gap without replay. Recovery objectives bound acceptable loss.",
    "Identify the latest proven record and verify counts and business invariants."
  ],
  "english": [
    "writing",
    "Name the actor and decision. Replace “Delays increased” with “Queue wait doubled after the release. We paused rollout.”",
    "Explain the same fact to an operator and product owner in 30 seconds each."
  ],
  "behavioral": [
    "interview",
    "Anchor a true story in one decision you owned. Identify the constraint, your action, measurable outcome and remaining uncertainty.",
    "Defend an alternative you declined and identify evidence that would change your mind."
  ],
  "hr": [
    "interview",
    "Distinguish confirmed facts from preferences. Explain your actual availability window and unresolved dependencies clearly.",
    "Prepare a clarification question and practice a follow-up without making unsupported commitments."
  ],
  "leadership": [
    "review",
    "Explain how disagreement became a decision. Compare proposals on a shared criterion and appoint a decision owner with a review date.",
    "Present the dissenting case fairly before defending the trade-off."
  ],
  "portfolio": [
    "writing",
    "Tie a performance claim to a benchmark command, workload, baseline, candidate and raw results. Separate your contribution from team work.",
    "Reproduce one number from a clean checkout and explain variance."
  ],
  "mock": [
    "interview",
    "In a forty-minute rehearsal reserve the last eight for testing and a changed constraint. Include time for clarification and defense.",
    "Request a concrete observation before sharing your score. Label solo work."
  ],
  "capstone": [
    "systems",
    "Trace intent to durable state and back. At each asynchronous handoff describe retry and duplicate effects.",
    "Rehearse a partial outage under a changed consistency requirement and defend recovery."
  ],
  "benchmark": [
    "interview",
    "Compare equivalent conditions across attempts. Capture elapsed time, prior exposure, help and outcomes before consulting solutions.",
    "Reassess the weakest dimension with a fresh prompt and retain the first measurement."
  ]
};

export const byTopic = {
  "Arrays & strings": [
    "algorithms",
    "Define your unit of traversal. One visible character may contain several Unicode code points. Index arithmetic depends on the representation.",
    "Compare combining marks, empty input and a very long token."
  ],
  "Hash maps & sets": [
    "algorithms",
    "Sets preserve membership while counters retain multiplicity. [a,a,b] and [a,b] have identical sets but distinct frequency maps.",
    "Test your equality rule on duplicates under a strict memory bound."
  ],
  "Two pointers": [
    "algorithms",
    "In sorted values the smallest plus largest bounds any pair containing the smallest. Use this to justify discarding a candidate.",
    "Find an unsorted input invalidating the discard."
  ],
  "Sliding window": [
    "algorithms",
    "Fixed-width sums remove one term and add one. Variable-width windows need a monotone feasibility rule.",
    "Try signed inputs and state which proof steps survive."
  ],
  "Prefix sums": [
    "algorithms",
    "With P[0]=0 and P[i+1]=P[i]+a[i], the sum over [l,r) equals P[r]−P[l]. Empty ranges follow immediately.",
    "Add point updates. Compare rebuilding and a tree of partial sums."
  ],
  "Binary search": [
    "algorithms",
    "Keep a false and true boundary. Each step must reduce the distance even for two remaining candidates.",
    "Test all-true and all-false predicates and explain sentinel choice."
  ],
  "Linked lists": [
    "algorithms",
    "Links express reachability. Replacing a link before retaining the suffix can lose the rest of the structure.",
    "Draw empty, singleton and two-node cases. Verify object identity after mutation."
  ],
  "Stacks & queues": [
    "algorithms",
    "A stack returns the newest pending item while a queue returns the oldest. Insert A then B to distinguish them.",
    "Show which invariant fails if removal order reverses."
  ],
  "Monotonic stack": [
    "algorithms",
    "A monotone stack stores unresolved candidates in value order. Each index enters and leaves at most once, giving linear total work.",
    "Use equal neighbors to justify strict or non-strict comparisons."
  ],
  "Recursion": [
    "algorithms",
    "Prove that a measure falls on every recursive call. Correct subcalls still require a valid combination step.",
    "Estimate maximum stack depth and try explicit frames."
  ],
  "Backtracking": [
    "algorithms",
    "A branch owns temporary decisions. Undoing them restores parent state. Only prune when no descendant can be valid.",
    "Compare full output sets with pruning disabled on tiny cases."
  ],
  "Binary trees": [
    "algorithms",
    "A postorder traversal can combine two child summaries in constant work per node if the summaries retain sufficient information.",
    "Compare maximum live stack depth on a chain and a balanced tree."
  ],
  "Binary search trees": [
    "algorithms",
    "A node can satisfy its parent yet violate an ancestor bound. Maintain inherited limits and an explicit duplicate policy.",
    "Construct a three-level violation and compare lookup costs after sorted insertion."
  ],
  "Heaps & priority queues": [
    "algorithms",
    "A heap root certifies an extremum. Siblings need no ordering. Repeated removals reveal more order at a cost.",
    "Include tied priorities and stale items. Define deterministic ordering."
  ],
  "Graphs": [
    "algorithms",
    "State direction, repetition and weights. A sparse adjacency list stores vertices and edges while a matrix reserves all pairs.",
    "Add isolated vertices and a self-loop and compare costs."
  ],
  "BFS & DFS": [
    "algorithms",
    "A FIFO frontier visits unit-cost distances in layers. Depth-first traversal can reach the destination along a longer route first.",
    "Assign one edge cost two and identify the broken argument."
  ],
  "Topological sort": [
    "algorithms",
    "Removing a zero-indegree vertex updates only outgoing neighbors. An unfinished graph without such a vertex contains a cycle.",
    "Try two valid orders and a cycle beside an unrelated component."
  ],
  "Shortest path": [
    "algorithms",
    "Finalizing the cheapest tentative distance needs a lower bound on future paths. Nonnegative weights supply it for Dijkstra.",
    "Introduce a late negative edge and compare repeated relaxation."
  ],
  "Union find": [
    "algorithms",
    "A component has a representative. Joining vertices with the same representative leaves component count unchanged.",
    "Explain why simple unions cannot undo arbitrary edge removal."
  ],
  "Greedy algorithms": [
    "algorithms",
    "An exchange proof replaces part of an optimum with the greedy choice without worsening the objective.",
    "Change a cost and enumerate the smallest counterexample."
  ],
  "Dynamic programming": [
    "algorithms",
    "Histories can merge when all future choices and costs depend only on the stored summary. Enumerate tiny cases before filling a table.",
    "Add a constraint on the previous choice. Recalculate state and memory."
  ],
  "Bit manipulation": [
    "algorithms",
    "Bit masks select positions. Width matters for complements. In four bits the complement of 0011 is 1100.",
    "Test zero, the highest allowed bit and one beyond the width."
  ],
  "Intervals": [
    "algorithms",
    "Half-open intervals [1,3) and [3,5) never overlap. Processing endings before starts at an equal point preserves that rule.",
    "Derive a new event order for closed intervals."
  ],
  "Time & space complexity": [
    "algorithms",
    "Two consecutive linear passes stay linear. Nested cost depends on total inner iterations and can be less than the product of bounds.",
    "Count operations for n and 2n. Separate output, recursion and auxiliary storage."
  ]
};

export function guideFor(track,item) {
  if (track === 'mastery') return mastery[item.phase];
  if (track === 'principal') return principal[item.week];
  if (item.kind === 'algorithm') {
    const [source,example,variant] = byTopic[item.topic];
    return [source,example+' '+interview.algorithm[1],variant+' '+interview.algorithm[2]];
  }
  return interview[item.kind];
}
