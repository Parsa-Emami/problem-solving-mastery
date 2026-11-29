const source = (title, url) => ({ title, url });

export const sources = {
  algorithms: source('MIT 6.006 · Introduction to Algorithms', 'https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/'),
  math: source('MIT 6.042J · Mathematics for Computer Science', 'https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-spring-2015/'),
  cses: source('CSES Problem Set', 'https://cses.fi/problemset/'),
  usaco: source('USACO Guide', 'https://usaco.guide/'),
  interviews: source('LeetCode Top Interview 150', 'https://leetcode.com/studyplan/top-interview-150/'),
  sre: source('Google SRE · Effective Troubleshooting', 'https://sre.google/sre-book/effective-troubleshooting/'),
  postmortem: source('Google SRE · Postmortem Culture', 'https://sre.google/sre-book/postmortem-culture/'),
  systems: source('Google SRE · Handling Overload', 'https://sre.google/sre-book/handling-overload/'),
  review: source('Google Engineering Practices · Code Review', 'https://google.github.io/eng-practices/review/'),
  cs2023: source('ACM/IEEE-CS/AAAI · CS2023', 'https://csed.acm.org/'),
  threat: source('OWASP · Threat Modeling', 'https://owasp.org/www-community/Threat_Modeling'),
};

const phaseRows = [
  ['Baseline Assessment', '1', 'Establish a measured starting point.', 'Complete the 30 independent prompts and identify three weaknesses with evidence.', 'Logic, analysis, modeling, algorithms, debugging, architecture, security, decisions', 'cs2023'],
  ['Fundamental Thinking', '1–2', 'Turn ambiguity into a testable problem.', 'Model an unfamiliar problem and compare two credible solutions before implementing.', 'First principles, decomposition, abstraction, patterns, inversion, constraints, divide and conquer, falsification, second-order effects, metacognition', 'review'],
  ['Logic & Discrete Mathematics', '2–3', 'Build arguments you can prove.', 'Defend one invariant and prove an unseen proposition by two methods.', 'Propositional and predicate logic, sets, combinatorics, probability, graphs, induction, contradiction, number theory, modular arithmetic, recurrences, asymptotics, Boolean algebra, pigeonhole principle, modeling', 'math'],
  ['Computational Thinking', '3–4', 'Convert requirements into executable models.', 'Submit two models, acceptance tests and an argument for your choice.', 'Input, output, state, operations, constraints, acceptance, modeling trade-offs', 'algorithms'],
  ['Data Structures', '5–6', 'Choose a representation that fits the workload.', 'Implement and test a structure, compare it to the standard library and justify its complexity.', 'Array, string, linked list, hash map/set, stack, queue, deque, heap, tree, BST, trie, graph, DSU, segment tree, Fenwick tree, LRU, Bloom filter', 'algorithms'],
  ['Algorithmic Patterns', '7–9', 'Recognize patterns and prove when they apply.', 'Solve two blind pattern problems and explain why a plausible alternative fails.', 'Two pointers, window, prefix sums, hashing, binary search, fast/slow, recursion, backtracking, greedy, monotonic stack, BFS, DFS, intervals, topological sort, heap, bit manipulation', 'usaco'],
  ['Advanced Algorithms', '10–12', 'Find structure in expensive search spaces.', 'Solve an unseen advanced graph or DP task, with a proof and complexity bound.', 'DP, memoization, tabulation, knapsack, LCS, LIS, Dijkstra, Bellman–Ford, Floyd–Warshall, Kruskal, Prim, KMP, Rabin–Karp, SCC, flow, meet-in-the-middle, state compression, amortization', 'algorithms'],
  ['Debugging Mastery', '13', 'Collect evidence that distinguishes hypotheses.', 'Produce a minimal software defect reproducer, a confirmed hypothesis and a regression test.', 'Leaks, races, deadlocks, timeouts, slow APIs, N+1 queries, invalidation, CI/CD, flaky tests', 'sre'],
  ['Root Cause Analysis', '14', 'Explain how a failure became possible.', 'Write a timeline with contributing factors, verified root causes and owned actions.', 'Five Whys, fishbone, fault tree, bisection, incidents, corruption, postmortems', 'postmortem'],
  ['Optimization Engineering', '15', 'Measure before changing the system.', 'Report a reproducible before/after benchmark and its correctness trade-offs.', 'Time and space, profiling, benchmarking, SQL, caches, parallelism, concurrency, load testing, bottlenecks', 'sre'],
  ['Systems Thinking', '16', 'Follow feedback loops and failure propagation.', 'Model an overload loop, predict a result and compare it with a simulation.', 'Feedback, queues, backpressure, load shedding, availability, circuit breakers, observability', 'systems'],
  ['System Design', '17–18', 'Defend architecture under evolving constraints.', 'Present capacity estimates, failure semantics, trade-offs and an operational plan.', 'Distributed systems, consistency, availability, CAP, transactions, events, idempotency, queues, rate limits, observability', 'systems'],
  ['Security Problem Solving', '19', 'Translate threats into verifiable defensive controls.', 'Deliver a threat model, control matrix, defensive acceptance tests and residual risk.', 'Threat modeling, threat trees, authorization, identity, business rules, crypto decisions, secure design, incident analysis', 'threat'],
  ['Creative & Strategic Thinking', '20', 'Make uncertain choices explicit and reversible.', 'Make a multi-criteria recommendation and show what evidence would change it.', 'Fermi estimates, decision trees, lateral thinking, probability, risk and uncertainty', 'cs2023'],
  ['Engineering & Interview Challenges', '21–22', 'Explain your reasoning while constraints change.', 'Pass a timed unfamiliar coding prompt and an engineering interview with an independent reviewer.', 'Coding, design, troubleshooting, technical communication, trade-offs', 'interviews'],
  ['Final Mastery Assessment', '23–24', 'Demonstrate independent transfer across domains.', 'Complete the blind panel, verify acceptance and defend evidence across multiple unseen tasks.', 'Timed algorithms, proof, RCA, design, defensive security, capstone, retrospective', 'review'],
];

export const phases = phaseRows.map(([title, weeks, description, gate, topics, reading], index) => ({
  id: 'PSM-' + String(index).padStart(2, '0'), title, weeks, description, gate, topics: topics.split(', '), reading: sources[reading],
}));

export const rubric = [
  ['Understanding', 10], ['Decomposition & modeling', 15], ['Solution design', 20], ['Correctness', 20],
  ['Complexity & optimization', 10], ['Edge cases', 10], ['Independence', 10], ['Explanation', 5],
];

export const levels = [[0,'Untrained'],[20,'Beginner'],[40,'Foundation'],[55,'Intermediate'],[70,'Advanced'],[80,'Expert'],[90,'Master'],[96,'Elite']];
export const skills = [
  ['Analytical Thinking',10],['Logical Reasoning',10],['Computational Thinking',10],['First Principles Thinking',10],
  ['Problem Decomposition',10],['Algorithmic Thinking',10],['Data Structures & Algorithms',10],['Pattern Recognition',10],
  ['Debugging & Root Cause Analysis',10],['Critical Thinking',10],['Systems Thinking',10],['System Design',9],
  ['Mathematical Thinking',9],['Optimization',9],['Decision Making',9],['Security Problem Solving',9],['Creative Thinking',9],
  ['Technical Communication',9],['Competitive Programming',9],['Metacognition',10],
];

export const protocol = [
  'Restate the problem and list unknowns.', 'Specify inputs, outputs, constraints and assumptions.', 'Decompose the problem and model its state.',
  'Write a simple baseline and compare alternatives.', 'Choose an approach and explain its invariant or hypothesis.',
  'Implement or diagram it, then verify it against normal, boundary and adversarial-to-correctness inputs.',
  'Measure before optimizing. Record limitations, mistakes and reusable patterns.', 'Repeat independently on a changed formulation.',
];

export const session = [['Recall',10],['New technique',15],['Independent solve',35],['Implementation & tests',15],['Error analysis',10],['Log evidence',5]];
export const reviewIntervals = [1,3,7,14,30];
export const patternTargets = [
  ['Two pointers',15],['Sliding window',15],['Prefix sum',10],['Hashing',15],['Binary search',15],['Fast & slow pointers',10],['Recursion',10],['Backtracking',15],
  ['Greedy',15],['Monotonic stack',10],['BFS',15],['DFS',15],['Intervals',10],['Topological sort',10],['Heap patterns',10],['Bit manipulation',10],
];
