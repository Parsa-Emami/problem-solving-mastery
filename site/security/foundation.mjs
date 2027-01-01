// Readings were checked on 2027-01-01. All scenarios and thresholds are instructional.
export const foundationSources = {
  fCsf: ['NIST CSF 2.0', 'https://www.nist.gov/cyberframework', 'Choose a service. Identify its decision owner and two observable outcomes under Identify and Protect.'],
  fZero: ['NIST SP 800-207', 'https://csrc.nist.gov/pubs/sp/800/207/final', 'Mark where an access decision is made and where it is enforced.'],
  fTls: ['IETF · RFC 9525', 'https://www.rfc-editor.org/rfc/rfc9525.html', 'Read Section 6 and compare the reference identifier with the identity presented by the service.'],
  fTransport: ['OWASP · Transport Layer Security', 'https://cheatsheetseries.owasp.org/cheatsheets/Transport_Layer_Security_Cheat_Sheet.html', 'Describe separate checks for the TLS connections on either side of a terminating proxy.'],
  fLinux: ['Linux · capabilities(7)', 'https://man7.org/linux/man-pages/man7/capabilities.7.html', 'Identify which privileges a process gains from capabilities and which follow from ordinary file ownership.'],
  fSystemd: ['systemd.exec', 'https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html', 'Explain how User, ProtectSystem, ReadWritePaths and NoNewPrivileges interact and what each leaves unchanged.'],
  fAuth: ['NIST SP 800-63B-4', 'https://pages.nist.gov/800-63-4/sp800-63b.html', 'Use the session management guidance to compare overall timeouts, inactivity limits and reauthentication.'],
  fCookie: ['OWASP · Session Management', 'https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html', 'Draw the lifecycle of a session from creation through identifier renewal and revocation.'],
  fHttp: ['IETF · RFC 9110', 'https://www.rfc-editor.org/rfc/rfc9110.html', 'Read Sections 9 and 15 to match HTTP methods and response codes to their intended semantics.'],
  fProblem: ['IETF · RFC 9457', 'https://www.rfc-editor.org/rfc/rfc9457.html', 'Use Sections 3 and 5 to write a machine-readable error response that protects internal details.'],
  fIso: ['PostgreSQL · Transaction isolation', 'https://www.postgresql.org/docs/current/transaction-iso.html', 'Trace two concurrent UPDATE statements. Identify when a serialization failure requires a complete transaction retry.'],
  fUnique: ['PostgreSQL · Constraints', 'https://www.postgresql.org/docs/current/ddl-constraints.html', 'Choose a composite unique key for the operation ledger and check how null values affect uniqueness.'],
  fQueue: ['AWS · Transactional outbox', 'https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html', 'Trace two failures between saving an order and publishing its event.'],
  fRetry: ['Amazon Builders’ Library · Timeouts, retries and backoff with jitter', 'https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/', 'Compare the number of attempts when every layer retries with the count when one layer owns retries.'],
  fSlo: ['Google SRE Workbook · Implementing SLOs', 'https://sre.google/workbook/implementing-slos/', 'Define good events and eligible events, then calculate the error budget.'],
  fTelemetry: ['OpenTelemetry · Handling sensitive data', 'https://opentelemetry.io/docs/security/handling-sensitive-data/', 'Remove unnecessary fields before collection and inspect each export destination independently.']
};

export const foundation = [
  {
    week: 1, title: 'Follow an order across trust boundaries', term: 'Assets & trust boundaries',
    objective: 'Identify who decides which data each caller can access at every step of an order.',
    lesson: [
      'Start with a promise you can test. A buyer may only read receipts for their own account. Protect both the receipt and the link to its owner. Trace copies through queues, reports and backups. For each copy, record who creates it, how long it persists and how the service owner can verify deletion.',
      'A request crosses a trust boundary when it moves from a browser to an API. A queue can introduce another boundary when the consumer runs under a different identity. Record the caller, requested action and permitted scope at each crossing. Even an internal caller must establish its identity. If verification fails, stop the sensitive operation and record enough context for review.'
    ],
    example: 'Of four read paths, two check account ownership and a third restricts support staff to an assigned case. The reporting path has no evidence. Record review coverage as 3/4 and mark the fourth path unknown. Assign an owner and a test before enabling exports.',
    fixture: `edge       actor       data                owner
web→api    buyer-7     order-8             orders
api→queue  order-svc   order-8,email       orders
queue→BI   report-svc  daily count         analytics
api→audit  order-svc   actor,order,reason  ?`,
    steps: [
      'Map each of the four edges to its sender, receiver, control and accountable owner. Mark missing information explicitly.',
      'Limit the reporting output to an order count. Show the event before and after removing the email address from that flow.',
      'Compare a buyer requesting their own receipt with another buyer requesting it. Locate the check and predict what each request contributes to the report.'
    ],
    evidence: 'Submit a four-edge map, one open question with a follow-up owner and two access decisions with reasons.',
    transfer: 'A contractor takes over receipt delivery. What data does the contractor need and how would you revoke access?',
    question: 'A reporting consumer only calculates daily totals. Which design best limits its access?',
    options: [
      'Send the complete order over the internal network.',
      'Publish a minimal event and restrict the consumer to that stream.',
      'Send the email address and hide it in the final report.'
    ],
    correct: 1,
    why: 'The count requires no email address. Hiding it during rendering still leaves a copy in the queue.',
    sources: ['fCsf', 'fZero']
  },
  {
    week: 2, title: 'Diagnose a failed connection', term: 'DNS, TCP & TLS',
    objective: 'Find the earliest unconfirmed step in a connection trace and design a recovery test.',
    lesson: [
      'This exercise uses HTTP over TLS over TCP. DNS resolves a name to an address. A successful TCP connection establishes that a listener is reachable. TLS verifies the service identity before application data is exchanged. An HTTP response on this path gives evidence of the preceding steps on that connection. A DNS result alone says little about service health.',
      'Compare the hostname the client intended to reach with the identity in the certificate. Check issuer trust, validity dates and hostname matching independently. A reverse proxy can open a separate upstream connection, so test both hops. Preserve the failed check as evidence and restore the approved configuration with verification enabled.'
    ],
    example: 'The gateway for shop.example responds in 40 ms. Its upstream connection expects api.example, yet the certificate only covers test.example. Stop that connection and reconcile the target and certificate with the approved configuration. A longer timeout cannot fix the name mismatch.',
    fixture: `hop  host             dns  tcp  chain  date  SAN                HTTP
a    cart.example     ok   ok   ok     ok    cart.example       200
b    stock.example    ok   ok   ok     ok    old-stock.example  -
c    mail.example     ok   -    -      -     -                  -
d    order.example    ok   ok   ok     ok    order.example      503
"-" = no success recorded`,
    steps: [
      'Mark the last confirmed success on each row. Separate missing evidence from an observed failure.',
      'Route b and d to the appropriate owners and list the evidence each needs.',
      'For b, describe a fresh connection after rollback and a control using an incorrect hostname. Predict both outcomes.'
    ],
    evidence: 'Submit four diagnoses by stage, a successful hostname test and a negative control.',
    transfer: 'The gateway keeps a connection pool. What new connection must you establish to verify a renewed upstream certificate?',
    question: 'Which conclusion does row d directly support?',
    options: [
      'Certificate name validation failed.',
      'The database is definitely down.',
      'The client received HTTP 503. The cause still needs investigation.'
    ],
    correct: 2,
    why: 'The recorded response confirms an HTTP exchange. A 503 alone cannot identify which layer or dependency failed.',
    sources: ['fTls', 'fTransport']
  },
  {
    week: 3, title: 'Limit a worker’s file access', term: 'Linux service isolation',
    objective: 'Give a report worker the permissions its job requires and check that it still runs after the change.',
    lesson: [
      'Start with the effective user, groups, ownership and mode bits. Traversing a path requires search permission on each directory. Reading a file depends on its permissions, while removing its name depends on the parent directory. Capabilities, access control lists and mandatory policies can change the result of this simplified model.',
      'A report worker reads input and creates output. Keep configuration and binaries outside its writable area. In systemd, combine a dedicated identity with filesystem restrictions and limits on acquiring new privileges. A writable path exception in the service sandbox still requires ordinary filesystem permission to write there.'
    ],
    example: 'The report user belongs to jobs and can read a root:jobs file with mode 0640. To replace the file by creating a new directory entry, inspect the parent directory. Group permissions of r-x prevent that creation.',
    fixture: `uid=report groups=jobs   capabilities=none
# owner:group   mode   path
root:jobs       0750   /in
root:jobs       0640   /in/a
root:jobs       0750   /out
root:root       0644   /settings
# ordinary Unix permissions, no ACL, no other constraints`,
    steps: [
      'Use the permission bits to predict reading /in/a, editing /settings, creating /out/b and deleting /in/a.',
      'Change ownership or permissions on /out so only report gains the required write access. Explain why the other paths stay restricted.',
      'Trace a service restart and an output write under the updated policy. Define a condition that would trigger rollback.'
    ],
    evidence: 'Submit a before-and-after table for all four operations, the minimal change and a rollback condition.',
    transfer: 'A second worker joins jobs. Which group-level change would let both workers write, and how could you keep their outputs separate?',
    question: 'Under the stated assumptions, which change limits output creation to the report worker among ordinary users?',
    options: [
      'Make report the owner of /out and set mode 0700.',
      'Run the entire worker as root.',
      'Set the input file to mode 0666.'
    ],
    correct: 0,
    why: 'Only the worker needs to create entries in /out. Changing the input file leaves the output directory unchanged, and running as root grants much broader privileges.',
    sources: ['fLinux', 'fSystemd']
  },
  {
    week: 4, title: 'Trace session renewal and access revocation', term: 'Authentication & sessions',
    objective: 'Build a session timeline and evaluate identity and current permissions separately.',
    lesson: [
      'Authentication verifies control of an authenticator. A session carries that identity into later requests. For each action, evaluate the current role, target resource and request context. Rotate the session identifier after a privilege increase and invalidate the old identifier on the server. Sensitive changes can also require recent authentication.',
      'The idle deadline runs from the last qualifying activity. The absolute deadline runs from a defined starting point. In this exercise the earlier deadline wins and the session expires at that instant. Secure limits cookie transmission to secure connections. HttpOnly restricts script access to the cookie. Clearing one browser’s cookie gives no proof of server-side revocation on other devices.'
    ],
    example: 'A session created at minute 0 remains active through minute 27. With a 10-minute idle limit and a 30-minute absolute limit, the next deadline is the earlier of minutes 37 and 30. A request at minute 30 must authenticate again.',
    fixture: `idle=10m  absolute=30m  [start,end)
00 login A, role=support
07 read using A
12 step-up, replace A with B (same absolute deadline)
15 remove support role
16 read ticket with B (requires support)
17 read ticket with A
22 check B (denied reads do not refresh idle)`,
    steps: [
      'Start B’s idle timer at minute 12. Mark the last qualifying activity for each identifier.',
      'For the last three events, evaluate session validity and permission to read a ticket independently.',
      'Specify a test for signing out on all devices and choose a non-sensitive identifier to correlate the results.'
    ],
    evidence: 'Submit the timeline, the reason for each denial, B’s expiry time and a test that rejects the old identifier.',
    transfer: 'Permissions can stay cached for five minutes. How would you measure the delay between identity-system revocation and enforcement by the application?',
    question: 'What happens at minute 16 if the application checks the current role immediately?',
    options: [
      'Ticket access continues until B expires.',
      'B remains valid, but the user has lost permission to read the ticket.',
      'A becomes active again.'
    ],
    correct: 1,
    why: 'The role removal changes the authorization decision for the ticket even while B remains within its time limits.',
    sources: ['fAuth', 'fCookie']
  },
  {
    week: 5, title: 'Define an order API contract', term: 'HTTP contracts & errors',
    objective: 'Turn input validation, successful creation, conflicts and traceable errors into contract tests.',
    lesson: [
      'For this endpoint the buyer supplies a product identifier and quantity. The service reads the trusted unit price and computes the total in integer minor units. Specify types, ranges, body size and how to handle unknown fields. Enforce the contract in the service so every client follows the same rules.',
      'Choose the HTTP status that describes the outcome. Use 201 once a resource exists and 202 for accepted work that may still fail. Distinguish malformed input from a conflict with existing state, such as a duplicate order reference. Return a stable problem type and a non-sensitive tracking identifier in a Problem Details response. Keep internal diagnostics private.'
    ],
    example: 'Three items at 125 cents cost 375 cents. If the client also supplies a total of 3, this strict contract rejects the unexpected field with 422. A service that ignores extra fields needs a documented policy and tests for that behavior.',
    fixture: `POST /orders  {sku: string, qty: integer 1..5}
catalog A=240 cents | unknown fields rejected | sync create
R1 {"sku":"A","qty":5}
R2 {"sku":"A","qty":"2"}
R3 {"sku":"A","qty":1,"price":1}
R4 {"sku":"A","qty":0}
R5 {"sku":"A","qty":2`,
    steps: [
      'Predict the response for each row. Use 201 for valid orders, 422 for schema violations and 400 for incomplete JSON.',
      'Write a local function that maps input to a result. Add tests for quantities of 1, 6 and a Boolean.',
      'Write a Problem Details body for R3 and check that only successful requests create durable orders.'
    ],
    evidence: 'Submit expected and actual outcomes for eight tests, the R1 total and an error response that keeps internal data private.',
    transfer: 'If order creation becomes asynchronous, where can a buyer check progress and how will the service enforce ownership there?',
    question: 'The queue accepted the request and the order has yet to be created. Which response best describes the outcome?',
    options: [
      '202 with the current status and a way to track progress.',
      '201 with an identifier for the future order.',
      '500 because processing is incomplete.'
    ],
    correct: 0,
    why: 'Acceptance leaves the outcome open. A status resource lets the caller discover later success or failure.',
    sources: ['fHttp', 'fProblem']
  },
  {
    week: 6, title: 'Make order retries safe under concurrency', term: 'Concurrency & idempotency',
    objective: 'Keep inventory accurate when orders race or a response disappears after commit.',
    lesson: [
      'If two buyers read stock and write back their own totals independently, both can purchase the same last unit. Use a conditional update that checks available stock and decrements it in a single statement. Inspect the affected row count. Commit the change and corresponding order together so a rollback undoes the entire operation.',
      'Scope each idempotency key to its tenant and operation. Require a non-null value for every part of the unique key. Save the normalized, validated input and final result alongside the change. A matching retry gets the original result. Reusing the key with changed input causes a conflict. When transactions race, visibility of the winner’s result depends on commit timing and isolation.'
    ],
    example: 'Two independent orders each request two of the three available units. After the first commits, one remains. The second fails the stock check. If the first response disappears, a retry with the same key and input returns the existing receipt and leaves stock at one.',
    fixture: `initial stock[A]=4, shared across tenants
tenant  key  qty    order of arrival
red     k1    2     commit, response lost
red     k1    2     retry
red     k1    1     changed request
blue    k1    1     independent tenant
red     k2    2     new request`,
    steps: [
      'For each row, record the response, receipt, remaining stock and cumulative number of stock changes.',
      'In a local database with synthetic data, implement the composite unique constraint and transactional stock check.',
      'Race two local connections for the last unit. Record both results. On a serialization failure, retry the entire transaction with a fixed attempt limit.'
    ],
    evidence: 'Submit the five sequential outcomes, two concurrent traces, total sales and evidence that each receipt affected inventory only once.',
    transfer: 'Keys expire after one day and queue delivery can take two. How could you prevent a late duplicate from taking effect after its record expires?',
    question: 'How much stock remains after row four?',
    options: [
      'Zero, because the changed quantity counts as a new order.',
      'Two, because both tenants use the same key string.',
      'One, because each tenant has its own key scope.'
    ],
    correct: 2,
    why: 'The first red order removes two units. Its retry and conflicting request leave stock unchanged. The independent blue order removes one more unit.',
    sources: ['fIso', 'fUnique']
  },
  {
    week: 7, title: 'Recover from duplicate delivery and backlog', term: 'Outbox & backpressure',
    objective: 'Plan recovery when publishing fails after commit and estimate how long a queue takes to drain.',
    lesson: [
      'Separate order writes and message sends create a failure window. One can succeed while the other fails. A transactional outbox saves the event and order in one local transaction. A publisher sends pending events and marks them sent. A crash after delivery and before that update can cause another delivery of the same event.',
      'At the consumer, record each event ID atomically with its local effect. External effects require an idempotency agreement with the recipient or a reconciliation process. Limit retries for transient failures and add jitter to the delay. Monitor the age of the oldest message and the spare processing capacity. An unbounded queue can conceal growing delays.'
    ],
    example: 'At a steady 70 arrivals and 100 completions per second, 30 messages per second of capacity remain. A backlog of 900 clears in 30 seconds. If two nested layers each make up to three attempts, a single operation can generate nine downstream attempts.',
    fixture: `commit order=40 event=E1
publish E1 → delivered, publisher stops before marking sent
restart → publish E1 again
commit order=41 event=E2
consumer sees E1, E1, E2
backlog=1200, incoming=90/s, processing=110/s`,
    steps: [
      'Track deliveries and distinct effects after each message. Repeat with a consumer crash between committing the effect and acknowledging delivery.',
      'Estimate drain time at 90, 110 and 120 arrivals per second, initially ignoring retry costs. State when a backlog cannot drain.',
      'At 120 arrivals per second and a queue limit of 1,500, calculate time to capacity. Propose a load limit that protects critical work.'
    ],
    evidence: 'Submit a trace of three deliveries and two effects, all three capacity estimates and a trigger for intervention before the queue fills.',
    transfer: 'A cancellation arrives before its creation event. How could the consumer use order versions to prevent a stale update?',
    question: 'What happens when arrivals and processing both stay at 110 messages per second?',
    options: [
      'The queue empties in about 11 seconds.',
      'The backlog stays at 1,200 in the steady-state model.',
      'Processing stops.'
    ],
    correct: 1,
    why: 'New arrivals use all available capacity. Reducing existing backlog requires an effective processing rate above the arrival rate.',
    sources: ['fQueue', 'fRetry']
  },
  {
    week: 8, title: 'Measure customer experience with minimal telemetry', term: 'SLIs, SLOs & telemetry',
    objective: 'Calculate an error budget from a precise service objective and limit the data exported for diagnosis.',
    lesson: [
      'A service level indicator (SLI) here measures the fraction of eligible events that are good. A service level objective (SLO) sets a target over a time window. If a good request must succeed in under 300 ms, count each request that fails or runs slowly once, including those that do both. Define eligibility before looking at results.',
      'Use metrics to spot a trend, a distributed trace to follow the request and structured logs to investigate local causes. A correlation ID links logs and spans. Connect a metric to a trace through a shared route and time window or a linked exemplar. Per-order metric labels are expensive and can disclose identifiers. Choose permitted fields before exporting data.'
    ],
    example: 'Among 10,000 eligible requests, 24 failed, 18 ran slowly and six did both. That gives 36 bad requests and 99.64% good. A 99.5% target allows 50 bad requests, leaving a budget of 14.',
    fixture: `window=7d eligible=20000 target=99.9%
errors=14 slow=11 both=4
good = successful AND latency_ms < 300
trace fields: route_template, duration, result, request_id,
              authorization, buyer_email, full_url`,
    steps: [
      'Calculate distinct bad events, the good percentage, the budget and the difference from the limit.',
      'Choose separate allowlists for metrics and traces. Use synthetic values to verify that unapproved fields disappear before export.',
      'Suppose 100 additional eligible requests are missing from both the measurements and the denominator. Recalculate the best and worst cases.'
    ],
    evidence: 'Submit the calculation without double counting, a release pause rule, a minimal export sample and bounds on uncertainty.',
    transfer: 'Only mobile checkout appears slow. Suggest two low-cardinality breakdowns that can test this observation without recording identities.',
    question: 'What does the observed data show before considering missing events?',
    options: [
      'The service exceeded its budget by one event.',
      'Four events remain in the budget.',
      'The service met its target exactly.'
    ],
    correct: 0,
    why: 'Count 14 + 11 − 4 = 21 distinct bad events. The budget allows 20. Rounding the percentage before comparing it with the target can hide the extra event.',
    sources: ['fSlo', 'fTelemetry']
  }
];
