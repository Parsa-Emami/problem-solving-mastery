export const trackId = 'principal-90';
export const contentVersion = 'principal-90.1';
export const budgets = [15,25,35];

export const competencies = [
  ['framing','Problem framing','Technical Depth',[]],
  ['algorithms','Algorithms and complexity','Technical Depth',['framing']],
  ['concurrency','OS and concurrency','Technical Depth',['algorithms']],
  ['networking','Networking','Systems Thinking',['concurrency']],
  ['database','Database internals','Technical Depth',['networking']],
  ['backend','Backend correctness','Technical Depth',['database']],
  ['distributed','Distributed systems','Systems Thinking',['backend','networking']],
  ['design','System design','Architectural Judgment',['distributed']],
  ['architecture','Software architecture','Architectural Judgment',['design']],
  ['reliability','Reliability and performance','Systems Thinking',['architecture']],
  ['security','Security architecture','Systems Thinking',['reliability']],
  ['platform','Cloud and platform','Systems Thinking',['security']],
  ['governance','Strategy and governance','Strategic Impact',['platform','architecture']],
  ['leadership','Technical leadership','Technical Leadership',['governance']],
  ['business','Product and business engineering','Strategic Impact',['leadership']],
  ['ai','AI-assisted verification','Technical Depth',['business']],
  ['measurement','Measurement and evidence','Technical Depth',['framing']],
  ['capstone','Principal capstone','Architectural Judgment',['ai','measurement']],
].map(([id,title,axis,requires]) => ({id,title,axis,requires}));

export const domains = [
  'algorithm','debugging','concurrency','networking','database','backend-correctness','distributed-systems',
  'system-design','reliability','performance','security','cloud-platform','architecture-kata','code-review',
  'leadership','strategy','business','ai-verification','capstone',
];

export const rubric = [
  ['theory','Theory and mental model',15,'Explains mechanisms, failure boundaries and when the model breaks.'],
  ['framing','Problem framing',15,'Defines constraints, acceptance criteria and the decision owner.'],
  ['design','Architecture and design',20,'Makes boundaries and invariants explicit and defends an alternative.'],
  ['implementation','Implementation and testing',15,'Provides reproducible checks with positive and adverse cases.'],
  ['measurement','Measurement and evidence',10,'Supplies a baseline, observations and sources of uncertainty.'],
  ['tradeoffs','Trade-offs and risk',15,'Quantifies trade-offs, residual risk and reversal triggers.'],
  ['communication','Communication and defense',10,'Communicates a decision the intended audience can review and act on.'],
];

export const artifactTypes = {
  adr:'ADR', rfc:'RFC', c4:'C4 diagrams', threat:'Threat model', capacity:'Capacity plan',
  slo:'SLO', runbook:'Runbook', postmortem:'Postmortem', migration:'Migration plan',
  strategy:'Technical strategy', cost:'Cost model', benchmark:'Benchmark report', verification:'Security verification matrix',
};

export const decisionFields = {
  decision:'Decision',context:'Context',alternatives:'Alternatives',evidence:'Evidence',tradeoffs:'Trade-offs',
  risk:'Risk',reversibility:'Reversibility',trigger:'Revisit trigger',outcome:'Outcome',
};

export const resources = [
  ['mit-alg','MIT 6.006 · Introduction to Algorithms','https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-fall-2011/','Lectures on asymptotic analysis, hashing, dynamic programming and graphs'],
  ['ostep','Operating Systems: Three Easy Pieces','https://pages.cs.wisc.edu/~remzi/OSTEP/','Processes, address spaces, threads, locks and concurrency bugs'],
  ['cs144','Stanford CS144 · Introduction to Computer Networking','https://cs144.github.io/','Byte stream and TCP sender/receiver checkpoints'],
  ['cmu-db','CMU 15-445 · Database Systems','https://15445.courses.cs.cmu.edu/fall2025/','Indexes, optimization, concurrency control, MVCC and recovery lectures'],
  ['postgres','PostgreSQL documentation','https://www.postgresql.org/docs/current/using-explain.html','Using EXPLAIN and interpreting measured query plans'],
  ['ddia','Designing Data-Intensive Applications, 2nd ed.','https://www.oreilly.com/library/view/designing-data-intensive-applications/9781098119058/','Storage, replication, partitioning, transactions and stream processing'],
  ['mit-ds','MIT 6.5840 · Distributed Systems','https://pdos.csail.mit.edu/6.5840/','Replication, fault tolerance and consistency lectures'],
  ['hard-parts','Software Architecture: The Hard Parts','https://www.oreilly.com/library/view/software-architecture-the/9781492086888/','Chapters 1–6 and 15 on coupling and trade-off analysis'],
  ['architecture','Fundamentals of Software Architecture, 2nd ed.','https://www.oreilly.com/library/view/fundamentals-of-software/9781098175504/','Chapters 2–8 on architectural thinking, modularity and characteristics'],
  ['c4','C4 model','https://c4model.com/','Context, container and component diagrams'],
  ['sre','Google SRE books','https://sre.google/books/','SLOs, error budgets, incident response and the SRE Workbook'],
  ['sre-resources','Google SRE resources','https://sre.google/resources/','Capacity, overload and operational case studies'],
  ['release-it','Release It!, 2nd ed.','https://pragprog.com/titles/mnee2/release-it-second-edition/','Stability patterns, integration points and cascading failure'],
  ['asvs','OWASP ASVS 5.0','https://asvs.owasp.org/','Version 5.0 authentication, authorization, tokens and logging requirements'],
  ['ssdf','NIST SSDF 1.1 · SP 800-218','https://csrc.nist.gov/pubs/sp/800/218/final','Final publication and PO, PS, PW and RV practice groups'],
  ['oidc','OpenID Connect Core 1.0','https://openid.net/specs/openid-connect-core-1_0.html','Token validation and identity claims'],
  ['aws','AWS Well-Architected Framework','https://docs.aws.amazon.com/wellarchitected/latest/framework/','Reliability, security and cost optimization pillars'],
  ['k8s','Kubernetes documentation','https://kubernetes.io/docs/','Workloads, services, probes, resource limits and rolling updates'],
  ['terraform','Terraform tutorials','https://developer.hashicorp.com/terraform/tutorials','Plan, state, drift and provider lifecycle'],
  ['otel','OpenTelemetry documentation','https://opentelemetry.io/docs/','Signals, context propagation and instrumentation'],
  ['staff-path','The Staff Engineer’s Path','https://www.oreilly.com/library/view/thestaffengineers/9781098118723/','Strategy, broad alignment and leading projects'],
  ['staff','Staff Engineer','https://staffeng.com/book/','Archetypes, sponsorship, mentoring and impact'],
  ['genai','NIST AI RMF · Generative AI Profile','https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence','Provenance, measurement and controls for confabulation'],
  ['laravel','Laravel documentation · Database','https://laravel.com/docs/12.x/database','Transactions, retry behavior and instrumentation'],
  ['go','Go memory model','https://go.dev/ref/mem','Happens-before relationships and synchronization'],
  ['java','Java concurrency','https://docs.oracle.com/en/java/javase/25/core/concurrency.html','Concurrency constructs and coordination'],
  ['kafka','Apache Kafka documentation','https://kafka.apache.org/documentation/','Partitioning, delivery guarantees and consumer groups'],
  ['rabbit','RabbitMQ documentation','https://www.rabbitmq.com/docs/confirms','Publisher confirms and consumer acknowledgements'],
  ['finops','FinOps Framework','https://www.finops.org/framework/','Unit economics, allocation and workload placement'],
].map(([id,title,url,section]) => ({id,title,url,section}));

export const capstoneDeliverables = [
  ['framing','Problem framing, business objectives and measurable quality-attribute scenarios'],
  ['boundaries','C4 context/container/component diagrams and domain/data boundaries','c4'],
  ['decisions','Five ADRs with alternatives and reversal criteria','adr',5],
  ['api','API error and idempotency semantics'],
  ['database','Schema, indexes and two measured query plans','benchmark'],
  ['capacity','Capacity plan and failure-mode analysis','capacity'],
  ['reliability','SLIs, SLOs, error budget and telemetry signals','slo'],
  ['security','Threat model with mitigations and residual risk','threat'],
  ['controls','ASVS verification, IAM/OIDC design and supply-chain controls','verification'],
  ['operations','Deployment, rollback, DR and restore evidence','runbook'],
  ['economics','Cost estimate, sensitivity and build-vs-buy analysis','cost'],
  ['migration','Staged migration strategy and stop conditions','migration'],
  ['incident','Failure-injection results and incident postmortem','postmortem'],
  ['rfc','RFC for a contested decision and review feedback','rfc'],
  ['strategy','Technical strategy memo and 30-minute defense package','strategy'],
].map(([id,title,type,minimum = 1]) => ({id,title,type,minimum}));
