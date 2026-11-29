import { baseline } from './baseline.mjs';
import { phases, sources } from './curriculum.mjs';

const weeks = [
[0,'Baseline','Record your original attempt before grading it. Preserve time and unknowns for the comparison in week 24.',[
'First diagnostic|Take Q01–Q05 independently; begin with the final-seat booking analysis.|Five raw attempts, time per prompt, one uncertainty in each.',
'Signals and boundaries|Take Q06–Q10 independently.|Five raw attempts and a clear description of each test boundary.',
'Countermodels|Take Q11–Q15 independently.|Five raw attempts with a falsifier for each unsupported claim.',
'Correctness under pressure|Take Q16–Q20 independently.|Five raw attempts with visible assumptions and test cases.',
'Transfer across domains|Take Q21–Q25 independently.|Five raw attempts, including an edge case for each computational task.',
'Complete the baseline|Take Q26–Q30 and compute a baseline profile after all attempts are logged.|Full 30-prompt profile, three weakness hypotheses and a week-two focus.']],
[1,'First principles','Name the actual goal, distinguish assumptions from requirements and defer implementation until the model is testable.',[
'First principles|A library wants more returns on time without purchasing new software. Restate the objective and separate requirements from habits.|One testable outcome, five assumptions and two intervention options.',
'Model the same input twice|Represent a parcel pickup workflow both as events and as a finite state machine.|A cancellation trace, two invariants and a comparison of both representations.',
'Work backward|Specify what must be true for a weekly data report to be considered trustworthy, starting from the final figures.|A dependency tree, one missing validation and how you would detect it.',
'Change a constraint|Reframe a room allocation problem when accessibility and setup time become hard constraints.|A revised acceptance table and two schedules that distinguish the models.',
'Falsify your favorite option|A nightly build suddenly takes twice as long. Draft three causal models and give each one disconfirming test.|A test order justified by cost and information gained.',
'Week 2 gate|An internal queue has lost its owning team. Propose a safe operating model given five stakeholders with conflicting goals.|A model, alternatives, a 3-minute defence and a rubric score.']],
[2,'Logic and discrete math','Use explicit quantifiers, propositions and invariants, then validate with a small counterexample or enumerator.',[
'Quantifiers by hand|Formalize “every shipment has a checkpoint that every reviewer can see” and its negation.|Both formulas and a tiny model where swapping quantifiers changes truth.',
'Counting and probability|Five teams choose 2 of 8 topics independently and uniformly. Count coverage configurations for at least one repeated topic.|State your counting model; verify one smaller case by enumeration.',
'Induction and contradiction|Prove a tree with n vertices has n−1 edges, then prove why adding an edge introduces a cycle.|Two formal arguments and the connectedness assumption.',
'Modulo and recurrence|Choose a day-of-week representation and derive the runtime of a divide by three recurrence with linear merge cost.|Proof of wraparound behavior and a justified asymptotic bound.',
'Pigeonhole and Boolean algebra|Simplify (A∧B)∨(A∧¬B) and prove a collision in a finite dispatch pool using a different argument.|Truth table, algebra and an independent pigeonhole proof.',
'Week 3 gate|Given a finite string of lowercase letters, repeatedly delete adjacent equal pairs. Prove that every valid deletion order produces the same reduced result. Then assess a rule that also lets you delete adjacent distinct pairs.|Unseen proof, smallest counterexample and acceptance evidence.']],
[3,'Modeling computation','Specify state, transitions, invalid inputs and independently checkable acceptance criteria.',[
'Domain states|Model a trial subscription with activation, expiration, pause and renewal. Define ordering when two events share a timestamp.|Transition table plus valid and invalid traces.',
'From text to specification|Turn a CSV import brief into a contract for duplicates, malformed rows and partial failures.|Input/output examples, idempotency rule and a reference oracle.',
'One rule, two models|Model a game collision check first by bounding boxes and then by occupied grid cells.|A case where the outputs differ, a decision table and runtime implications.',
'Independent checks|Model a batch ledger transfer as commands. Define replay and invalid-balance behavior.|Six acceptance cases and one preserved invariant.',
'Decouple time|Design a shopping session expiry function that receives time as input.|Test the exact boundary, out-of-order events and deterministic replay.',
'Week 4 gate|Formalize a document review workflow with two approvals and a revocation deadline.|Two computable models, competing trade-offs and executable acceptance checks.']],
[4,'Linear and hashed structures','Implement small, focused structures and prove ownership, ordering or membership invariants.',[
'Packed records|Implement signed integer runs as count/value pairs with round-trip tests.|Time/space bounds, empty input and long-run handling.',
'Linked queues|Implement a singly linked queue with head, tail and length.|Alternate adds/removes to empty; compare with collections.deque.',
'Report reconciliation|Compare sets and frequency maps on two order lists with repeated IDs.|Find set-only and multiplicity differences, and compare memory costs.',
'Stack and deque|Validate balanced delimiter streams and compute window extrema with a deque.|Input contract and invariant for the deque order.',
'Bounded cache|Implement LRU get/put using a list and hash map, then compare with OrderedDict.|Stable eviction, update hit and zero-capacity behavior.',
'Week 5 gate|Choose structures for a live top-k inventory and a FIFO audit view under interleaved writes.|Two designs, tests for updates and ties, and asymptotic costs.']],
[4,'Trees and indexed structures','Connect API requirements to asymptotic and measured behavior.',[
'Heap under churn|Track top k changing counters with a heap and lazy deletion.|Bound valid entries and explain how obsolete entries are reclaimed.',
'Tree lookup|Implement BST insert/search and Trie prefix queries, comparing both to sorted arrays.|Use ordered and duplicate keys; report lookup and construction costs.',
'Merge groups|Use DSU to merge dynamically linked workspaces and query connectivity.|Path compression invariant and a comparison with graph traversal.',
'Indexed ranges|Implement Fenwick and segment queries over 0-based ranges with point updates.|Cross-check both against a vector oracle over random updates.',
'Probabilistic membership|Implement a Bloom filter with a deterministic toy hash family.|Test false negatives, measure false positives and report sample size.',
'Week 6 gate|Design and implement a workload with mixed range updates and queries.|Justify a representation and validate against a reference under repeated indexes.']],
[5,'Linear scan patterns','Derive the condition that allows a pointer to move without discarding a valid answer.',[
'Two pointers|Find the nearest pair across two sorted lists with a fixed total target.|Show why moving one pointer cannot skip a closer pair; define tie behavior.',
'Sliding window|Find the shortest substring containing at least k distinct labels, then handle a required multiset.|Invariant, counts and a failing example of set-only tracking.',
'Prefix sum|Answer up to 100,000 half-open range queries and count signed ranges with a fixed sum.|Compare running sum, direct query and prefix frequency arithmetic.',
'Hashing|Join two streams by normalized identifier, using the earliest record on ties.|State normalization, tie order and an alternative for limited memory.',
'Monotonic search|Find minimum feasible batch capacity assuming arrivals must keep order and fit d buckets.|Define the feasibility predicate and prove monotonicity.',
'Week 7 gate|Count non-empty contiguous ranges summing to k in an array of up to 100,000 signed integers. Compare an exhaustive reference and a prefix-frequency implementation. Test [-1, 2, -1, 1] with k = 1 and explain why a positive-only window invariant can fail.|A counterexample to the wrong assumption and two independently verified approaches.']],
[5,'Recursive and greedy patterns','Make the search space explicit before applying pruning or a greedy choice.',[
'Fast and slow|For a deterministic next-index map, detect a cycle and find its entry and length.|Trace disconnected states and a self-loop; bound pointer traversals.',
'Recursion|Flatten a nested labeled record stream while preserving depth and left-to-right order.|A depth stress case and an iterative equivalent.',
'Backtracking|Find all ways to schedule five labeled tasks with prerequisites and two resource conflicts.|A correct pruning rule and agreement with exhaustive enumeration.',
'Greedy exchange|Select the maximum number of non-overlapping half-open appointments.|Exchange argument and counterexample to earliest start.',
'Monotonic stack|For each item report its nearest strictly greater successor; handle duplicate values.|Stack invariant, amortized analysis and an equal-values test.',
'Week 8 gate|Assign jobs A, B and C to different workers. Costs for workers X, Y and Z respectively are A = [1, 2, 8], B = [1, 9, 8], C = [6, 1, 4]. Find the minimum-cost assignment and show how you would handle an unavailable worker.|Search tree, bounds, a witness and a monthly comparison.']],
[5,'Graph and priority patterns','Model dependencies, frontiers and eligibility explicitly.',[
'BFS|Route support tickets across unit-cost handoffs, including multiple starting teams.|Recover a path and test cycles, disconnected targets and ties.',
'DFS|Find bridges in a small undirected multigraph.|State parent edge handling and compare with a removal oracle.',
'Intervals|Select rooms for half-open bookings and return an optimal room assignment.|A capacity proof, deterministic tie handling and touching boundaries.',
'Topological scheduling|Determine a build order with lexicographic ties or return one cycle witness.|Implement Kahn and cross-check with DFS-based detection.',
'Heap and bit masks|Combine priority handling with a compact visited-set representation for a small state space.|Explain memory limits, test equal priorities and compare against sets.',
'Week 9 gate|Route handoffs with dependencies, local priority and an unreachable branch.|Use two patterns, prove their preconditions and show an alternative.']],
[6,'Dynamic programming','Choose the smallest state that still determines all future choices.',[
'Memoization and tabulation|Compute the number of routes through blocked grid cells in two ways.|Handle blocked endpoints and cross-check tables on tiny grids.',
'Knapsack|Given indivisible work items and a cost cap, maximize delivered value and recover the chosen items.|Explain iteration order and why an item cannot be reused.',
'Longest common subsequence|Compare two audit traces and return one longest common subsequence.|Test duplicates, ties, empty input and reconstruction.',
'Increasing subsequence|Compare quadratic and n log n approaches for longest strictly increasing subsequence.|Explain duplicates and prove the tail-array invariant.',
'State compression|Count schedules for up to 16 tasks with dependencies using a subset mask.|Explain transition eligibility, estimate memory and verify against enumeration.',
'Week 10 gate|Solve an unseen constrained sequence task after presenting state and a brute-force oracle.|Proof, reconstruction, complexity and rubric evidence.']],
[6,'Weighted graphs','Match algorithm assumptions to graph weights and failure modes.',[
'Dijkstra|Deliver a minimum-cost path on a directed graph with nonnegative weights.|Test stale heap entries, unreachable states and equal distances.',
'Bellman–Ford|Classify reachable negative cycles and report stable shortest paths elsewhere.|Construct a case with an unreachable negative cycle and state its effect.',
'Floyd–Warshall|Compute all-pairs paths and describe when an intermediate may shorten a route.|Trace one matrix update and cross-check on a small graph.',
'Minimum spanning forest|Implement Prim and Kruskal over a weighted disconnected graph.|Verify equal total weights, ties and isolated vertices.',
'SCC condensation|Group mutually reachable services and construct the condensation DAG.|Test self-loops, parallel edges and components with multiple exits.',
'Week 11 gate|Choose graph algorithms for an unusual mix of weights, connectivity and queries.|A decision table, proof assumptions and oracle comparison.']],
[6,'Strings, search and flow','Use small oracles to test sophisticated implementations.',[
'Exact string matching|Implement KMP and Rabin–Karp over repeated patterns in a streaming excerpt.|Test overlaps and enforce exact equality after a hash hit.',
'Flow and cuts|Maximize assignments in a skill-availability bipartite graph with per-team caps.|Give a flow, cut certificate and a tiny exhaustive check.',
'Meet in the middle|Find the best value sum ≤ budget from up to 36 independent items.|Compare half-state counts and check duplicate sums via brute force.',
'Amortization|Analyze the full cost of a resizable buffer under an append workload.|Give an aggregate argument and visualize measured resize operations.',
'Hybrid graph search|Solve a weighted route with a single optional discount and an exact path witness.|Compare state expansion with a two-pass method; test the no-discount case.',
'Week 12 gate|Choose a DP, graph or string formulation for a blind mixed problem.|Show a correctness certificate, comparison benchmark and monthly review.']],
[7,'Evidence-driven debugging','Make each hypothesis predictive. Keep reproduction and regression tests separate.',[
'Leak or cache|A batch tool grows only during burst traffic and plateaus after 2,000 unique items.|Design a heap sampling experiment and compare with bounded cache behavior.',
'Task order regression|Two workers sometimes report an inconsistent count under load; serial runs always pass.|Write a deterministic interleaving for a synthetic counter and a regression test.',
'Deadlock map|Workers A, B and C each hold one ordinary in-process lock while waiting for another.|Build the wait-for graph, diagnose the cycle, and test a global acquisition order.',
'Slow requests|p95 increased after fetching nested customer orders. Trace a fixture with 30 customers and 20 orders each.|Identify query-count evidence; compare batch fetch correctness and count.',
'Failures only in CI|A test passes locally and fails 1% of the time after dependency cache restore.|Construct environment and scheduling hypotheses and order tests by evidence gain.',
'Week 13 gate|At 12:00 a synthetic product cache holds version 7. The database commits version 8 at 12:01 and version 9 at 12:02. A consumer applies the version 9 refresh at 12:03, then applies the delayed version 8 refresh at 12:04. A warm read returns version 8 while a cache-bypassing read returns version 9. Explain why cache staleness persisted and how to distinguish event ordering from a database replica lag.|Minimal reproducer, falsified alternatives, cause and regression test.']],
[8,'Root cause analysis','Separate direct impact, trigger, failed safeguards and contributing conditions.',[
'Timeline before narrative|A synthetic checkout outage overlaps an unrelated deployment and a slow database migration.|Build a timeline with sources, clock confidence and unknowns.',
'Five Whys with evidence|Reports disappeared after a schema migration despite a passing release checklist.|Identify the missing invariant and justify each link with confirmable evidence.',
'Fishbone and fault tree|An importer silently drops some accepted rows in two regions.|Create tools, people, data and process branches, and label necessary conditions.',
'Bisect a regression|Given 128 ordered fixture builds and one flaky test, isolate the first confirmed regression.|Quantify uncertainty and define a classification strategy for the midpoint.',
'Corruption response|A fictional inventory shows negative counts after retries and replay.|Propose preservation, deterministic classification, repair validation and control monitoring.',
'Week 14 gate|At 09:00 a fictional billing queue grows from 120 to 2,000 jobs during a slowdown. At 09:03 workers retry every timed-out job with no cooldown. At 09:08 the intake cap rejects requests. Retry budgets are reduced at 09:12, the consumer pool recovers at 09:18, and queue age normalizes at 09:29. Write a blameless postmortem and identify which causal claims still need verification.|Include an owner, verification date and measurable acceptance criterion for each action.']],
[9,'Optimization engineering','Measure an unchanged baseline and include correctness checks alongside speedup claims.',[
'Build a baseline|Profile a Python join over synthetic rows with 1,000, 10,000 and 100,000 items.|Control dataset and environment, report repeated medians and preserve output.',
'SQL index choice|Using SQLite, compare query plans for a synthetic multi-column events filter.|Show plan shape, timings and write/space trade-offs on the same fixture.',
'Cache economics|Compare expensive function execution across a repeat-heavy versus high-cardinality trace.|Bound memory, measure hit ratio and test eviction semantics.',
'Parallel or sequential|Compare two worker strategies on CPU-shaped and I/O-shaped local synthetic jobs.|Record throughput, variability and the concurrency overhead at low load.',
'Load test a model|Simulate queue arrivals and service times locally using fixed seeds.|Compare p50, p95, queue age and warm versus steady-state results.',
'Week 15 gate|Choose one optimization for a slow synthetic report and prove output equivalence.|Baseline, ablation, reproducible commands, distributions and rollback threshold.']],
[10,'Systems thinking','Use a model to predict overload before changing policy.',[
'Feedback loops|Simulate retry-driven load around a service whose throughput falls after saturation.|Sketch the reinforcing loop and compare two retry budgets.',
'Backpressure|A producer offers 200 items/s and consumer handles 120/s with queue cap 800.|Compute overflow time, then verify with a discrete simulation.',
'Circuit breaker|Model closed, open and half-open states with simulated dependencies.|Check recovery and how probe count affects another overload.',
'Observability|Design metrics, logs and traces for lag across a three-stage pipeline.|Define a synthetic incident and the signals that distinguish its bottleneck.',
'Failure domains|Compare one shared queue with isolated queues per region under a disrupted consumer.|Model cross-region impact, utilization and the trade-off of partitioning.',
'Week 16 gate|Make an overload prediction for a two-stage system, then show evidence from a fixed-seed simulator.|State assumptions, residual uncertainty and monthly learning adjustment.']],
[11,'System design I','Start from product constraints, estimates, correctness and observability.',[
'Reservation platform|Design a limited-inventory booking system with timed holds and idempotent confirmation.|Specify ownership, expiry boundary, SLA and reconciliation.',
'Payment ledger|Design a fictional ledger accepting duplicate webhook deliveries with delayed settlement.|Define transaction boundaries, uniqueness and reconciliation; test repeated messages.',
'Chat fan-out|Design message delivery for rooms with very different audience sizes.|Estimate write and read costs and specify ordering and reconnect behavior.',
'Leaderboard|Support score updates and top 100 local reads with a bounded staleness SLA.|Give a schema, monotonic update rules and a recovery plan.',
'Event ingestion|Design a pipeline ingesting one million events per minute during peak periods.|Size partitions, retention and backpressure and verify a failure scenario.',
'Week 17 gate|Defend a design for high-volume reservations after a region becomes unavailable.|Trade-off memo, estimates, operational signals and 3-minute spoken defence.']],
[11,'System design II','Explain what a client observes when requests race, retry or cross a partition.',[
'Consistency choice|Design a multi-region preferences store with a stated conflict policy.|Give two consistency choices and trace an outage and reconciliation.',
'Event-driven orders|Replace a synchronous order pipeline with a queue and compensating transitions.|Trace duplicates, out-of-order events, client states and recovery.',
'Rate limits|Compare fixed window, token bucket and pooled quota for a fictional multi-tenant service.|Specify fairness, clock skew and observable quota policy.',
'High availability|Design an identity service for a fictional internal platform with centralized policy.|Define fail-closed operations, recovery and break-glass auditing.',
'Distributed transactions|Compare an outbox and saga for a shipment reservation with partial failure.|Explain replay, ordering and an auditable reconciliation report.',
'Week 18 gate|Defend a distributed change under inconsistent clocks and a partial partition.|Write a decision record with estimates, trade-offs, degradation and verification.']],
[12,'Defensive security reasoning','Connect assets, trust boundaries and defensive controls to acceptance tests using fictional systems.',[
'Asset and boundary map|Threat-model a fictional file-sharing service receiving untrusted uploads.|Document assets, trust boundaries, control owners, residual risks and tests.',
'Authorization rules|Review a synthetic role matrix for client, reviewer and administrator permissions.|Formalize deny-by-default policy and write server-side permission regression tests.',
'Identity design|Design session lifecycle, revocation and recovery for a fictional scheduling service.|Map risks to policy guarantees, event audit and recovery checks.',
'Business integrity|Design a coupon ledger with refund, stacking and single-use rules.|Write invariants, reconciliation signals and negative acceptance cases.',
'Cryptographic decisions|Compare managed encryption-at-rest and envelope encryption for a fictional backup system.|Document threat assumptions, rotation, recovery and audit design.',
'Week 19 gate|Review a synthetic privacy incident timeline and design a containment and validation plan.|Evidence provenance, remaining uncertainties, defensive checks and prioritized actions.']],
[13,'Creative and strategic thinking','Show the decision boundary at which your recommendation changes.',[
'Fermi estimate|Estimate the daily read capacity needed for a commuter app from three independent assumptions.|Show units, bounds and the assumption with the largest sensitivity.',
'Multi-criteria scoring|Choose among buying, building or delaying an internal scheduling feature.|Document weights, sensitivity and a reversible alternative.',
'Decision trees|An unusual failure appears twice a month. Compare waiting, measuring and immediate mitigation.|Show expected cost, uncertainty and whether more evidence is worth acquiring.',
'Inversion workshop|Design a migration so it fails as predictably as possible on paper, then invert the list into controls.|Prioritize preventions by consequence and validate one with a dry run.',
'Probabilistic judgement|Estimate whether a rehearsal defect predicts rollout failure with weak prior evidence.|Show prior, sensitivity and what evidence would change your conclusion.',
'Week 20 gate|Current capacity is 80 jobs per minute. Forecast demand is 65 with probability 0.6, 95 with probability 0.3, and 130 with probability 0.1. A six-month expansion costs 25,000 units. A one-week measurement costs 2,000 and could change your forecast. Recommend a decision, declare a penalty model for unmet load and show when your choice changes.|Reasoning memo, uncertainty interval, reversible choice and monthly review.']],
[14,'Interview studio I','Narrate decisions, state testable invariants and handle a mid-interview change.',[
'Coding mock: racing checkpoints|Two delivery routes have timed checkpoints. Find the nearest pair within a tolerance.|Record a 35-minute attempt with tie rules, complexity, tests and verbal narration.',
'Coding mock: dependency windows|Choose a valid order under prerequisites and per-job deadlines in a small instance.|Compare exact and heuristic approaches and identify when the heuristic fails.',
'Systems mock: status feed|Design a near-real-time status feed with a snapshot fallback.|Quantify staleness, burst traffic, degraded operation and user-visible behavior.',
'Engineering mock: slow reports|Diagnose a synthetic latency regression after a query and data-distribution change.|Time-box hypotheses, query plan observations and the regression experiment.',
'Communication mock|Defend an API decision while the interviewer changes scale and adds a strict consistency constraint.|Show what you would retain, revise and measure.',
'Week 21 gate|Ask a reviewer to choose an unseen question from the supplement and score your independent attempt.|Written feedback, acceptance results and action items.']],
[14,'Interview studio II','Work from unfamiliar inputs, test core claims and respond to feedback.',[
'Coding mock: allocation limits|Fit labeled jobs into a time budget with one mandatory dependency chain.|Give an exact solution for small n and explain an approach for large n.',
'Coding mock: weighted routing|Find least-cost paths with a bound on permitted handoffs.|Handle unreachable targets, negative-weight assumptions and path reconstruction.',
'Architecture mock: delayed exports|Design multi-tenant exports with a priority policy and obvious cancellation semantics.|Estimate capacity, isolation, SLOs and how cancellations propagate.',
'RCA mock: queue retry storm|Diagnose layered failures in a supplied synthetic timeline and propose a controlled rollback.|Give an evidence trail and a root-cause confidence rating.',
'Decision mock: incident trade-off|Prioritize communications and feature degradation during a fictional regional incident.|Explain uncertainty, reversible steps and escalation thresholds.',
'Week 22 gate|Combine a blind 35-minute coding question and a 30-minute system design defence.|Use a second scorer and compare rubric disagreements.']],
[15,'Final assessment I','Use blind prompts where possible. Freeze artifacts and score only after the attempt.',[
'Blind coding A|Have a reviewer pick a medium problem from the CSES set which you have never attempted.|Time, tests, correctness evidence and a fresh self-score after submission.',
'Blind proof|Have a reviewer select a proposition and ask you to prove or refute it using a previously unused example.|Formal claims, a proof or minimal countermodel and explanations of assumptions.',
'Failure investigation|Ask a reviewer to vary a prior synthetic RCA timeline while preserving one competing hypothesis.|Independent causal account, discriminator, postmortem and regression plan.',
'Architecture panel|Design a fairness-constrained scheduling service with expensive callbacks and partial regional outages.|Estimate load, state invariants, operational plan and trade-off defence.',
'Defensive review panel|Review a fictional document-retention policy with revocable access and regional rules.|Control tests, monitoring and residual risk explicitly tied to assets.',
'Week 23 gate|Score unfamiliar artifacts independently with a reviewer and choose one weakness for a deliberate retest.|Original and reviewer scores plus improvement hypotheses.']],
[15,'Final assessment II','Compare independent evidence with the baseline and choose what to practice next.',[
'Blind coding B|Have a reviewer choose a hard graph, DP or search problem you have never seen.|Time, exact tests, oracle where possible and post-attempt explanation.',
'Capstone implementation|Build a synthetic event queue with a bounded backlog, deterministic ordering and replay.|Correctness invariants, benchmarks, design memo and repeatable commands.',
'Capstone resilience|Inject an ordinary simulated worker outage and retry burst into your capstone.|Measure backlog and recovery, trace failures and verify replay semantics.',
'Baseline transfer|Have a reviewer assign a changed limited-inventory problem with deadlines and partial confirmation.|Compare raw evidence for Q01 and the new attempt using the same rubric.',
'Oral defence|Defend the capstone and explain alternative designs, assumptions and open defects.|Record reviewer questions, score disagreements and evidence for the final score.',
'Week 24 graduation|Run the final blind panel, reconcile evidence across tasks, summarize metrics and pick the next training cycle.|Complete final scorecard, feedback, 30-day focus and monthly assessment.']],
];

const weeklyModes = ['Learn & model', 'Algorithm practice', 'Mixed practice', 'Engineering case', 'Timed challenge', 'Assessment & review', 'Recovery & recall'];
const recovery = [
  'Write three things you remember without looking, then verify one using your notes.',
  'Revisit one mistake and explain in a sentence how to detect it earlier.',
  'Recall an invariant and find a new edge case before looking at a solution.',
  'Summarize one decision you would change and what evidence would change it.',
  'Close your notes and reconstruct the simplest model from memory.',
  'Check your review queue and choose the most important problem to retry.',
];

export const days = weeks.flatMap(([phase, topic, method, entries], weekIndex) => {
  const week = weekIndex + 1;
  const restPrompt = 'Take a rest day. If you want a light exercise, use this optional retrieval prompt: ' + recovery[weekIndex % recovery.length] + ' Connect it to ' + topic + '.';
  return [...entries, `Recovery and recall|${restPrompt}|One short note if you choose to practice.`].map((entry, dayIndex) => {
    const number = dayIndex + 1;
    const [title, prompt, evidence] = entry.split('|');
    const assessment = number === 6 ? (week % 4 === 0 ? 'Weekly + monthly' : 'Weekly') : null;
    const minutes = number === 7 ? 10 : 90;
    const sequence = weekIndex * 7 + number;
    return {
      id: 'day-' + String(sequence).padStart(3,'0'), sequence, week, number, phase, topic, method,
      title, prompt, evidence, minutes, mode: weeklyModes[dayIndex], assessment, reading: phases[phase].reading,
      questions: week === 1 && number <= 6 ? baseline.slice(dayIndex * 5, dayIndex * 5 + 5).map(({id}) => id) : [],
      interview: week >= 13 && number === 5,
    };
  });
});

export const supplemental = [
  { title: 'Algorithm problem bank', description: 'Use the CSES queue for unseen problems and record the unique external problem ID. The target is 250–300 independent algorithm attempts across core, patterns and supplement.', reading: sources.cses },
  { title: 'Pattern and transfer drills', description: 'Use the 16 pattern quotas as a lookup. Choose a problem without viewing its tags when testing transfer, then add one changed constraint to your retest.', reading: sources.usaco },
  { title: 'Mock interview bank', description: 'Select a different unfamiliar exercise for each of the 12 mock interviews. Ask a peer to keep time and use the same rubric.', reading: sources.interviews },
  { title: 'Engineering case studies', description: 'Keep ten portfolio-ready writeups from synthetic domains: games, workflows, booking, policy, operating systems, ledgers, multitenancy, service meshes, analytics and the capstone.', reading: sources.review },
];
