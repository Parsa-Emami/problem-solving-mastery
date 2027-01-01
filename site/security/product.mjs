// Product security · examples and exercises use fictional shops and records.
export const productSources = {
  pModel: ['OWASP · Threat Modeling', 'https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html', 'Locate trust boundaries and data flows in the model. Turn one flow into a validation test.'],
  pAsvs: ['OWASP · ASVS 5.0.0', 'https://asvs.owasp.org/downloads/', 'Choose an authorization requirement from release 5.0.0 and record its versioned identifier alongside a test.'],
  pReview: ['OWASP · Secure Code Review', 'https://cheatsheetseries.owasp.org/cheatsheets/Secure_Code_Review_Cheat_Sheet.html', 'Follow one small change from input to every output and write an actionable comment for the author.'],
  pLogging: ['OWASP · Logging', 'https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html', 'Compare the “Data to exclude” section with the fields you allow in your own event.'],
  pOauth: ['IETF · RFC 9700', 'https://www.rfc-editor.org/rfc/rfc9700.html', 'Read Sections 2.1 and 2.3. Separate the responsibilities of the OAuth client from those of the resource server.'],
  pObject: ['OWASP API1:2023 · Object Level Authorization', 'https://api-security.owasp.org/editions/2023/en/0xa1-broken-object-level-authorization/', 'Use the prevention guidance to design tests across roles, actions and orders.'],
  pSlsa: ['SLSA v1.2 · Verifying artifacts', 'https://slsa.dev/spec/v1.2/verifying-artifacts', 'For one package, distinguish validating build evidence from checking the consumer’s expectations.'],
  pBuild: ['GitHub Actions · Artifact attestations', 'https://docs.github.com/en/actions/concepts/security/artifact-attestations', 'Identify the workflow and origin details in a build attestation and the decisions your team still needs to make.'],
  pPage: ['PCI SSC · Payment Page Security', 'https://blog.pcisecuritystandards.org/new-information-supplement-payment-page-security-and-preventing-e-skimming', 'Compare script management with payment page change detection under requirements 6.4.3 and 11.6.1.'],
  pGateway: ['OWASP · Payment Gateway Integration', 'https://cheatsheetseries.owasp.org/cheatsheets/Third_Party_Payment_Gateway_Integration_Cheat_Sheet.html', 'Trace server-side verification, amount checks and late notifications through your order state machine.'],
  pLogic: ['OWASP · Business Logic Security', 'https://cheatsheetseries.owasp.org/cheatsheets/Business_Logic_Security_Cheat_Sheet.html', 'For a balance-dependent decision, mark which reads and writes must happen atomically.'],
  pRetry: ['Stripe · Idempotent requests', 'https://docs.stripe.com/api/idempotent_requests', 'Check how the provider handles reused keys and parameter changes. Note the retention window and exceptions.'],
  pMobile: ['OWASP · MASVS', 'https://mas.owasp.org/MASVS/', 'Choose one device storage criterion from STORAGE and one access control criterion from AUTH.'],
  pSync: ['Android Developers · Offline-first architecture', 'https://developer.android.com/topic/architecture/data-layer/offline-first', 'Compare write strategies and conflict resolution. Pick a store operation that requires a live server decision.'],
  pStrategy: ['OWASP SAMM · Strategy and Metrics', 'https://owaspsamm.org/model/governance/strategy-and-metrics/', 'Describe a business decision that changes when a metric changes. Review Measure and Improve against that decision.'],
  pMentor: ['OWASP SAMM · Education and Guidance', 'https://owaspsamm.org/model/governance/education-and-guidance/', 'Design a developer exercise using the training and culture guidance. Explain how to assess the skill on a new task.']
};

export const product = [
  {
    week: 9, title: 'Model address changes before dispatch', term: 'Threat modeling',
    objective: 'Map who can change a shipping address and identify the evidence needed to verify each decision.',
    lesson: [
      'Start a threat model with a testable promise. A customer can redirect their own order only before packing begins. Protect the privacy of the address and the accuracy of the destination. Draw the browser, order service, data store and dispatch queue separately. Label each arrow with the data, the initiating actor and the authority behind the change.',
      'A trust boundary marks a change in assumptions. Even an authenticated dispatch service can deliver a stale message. At each boundary, describe a failure, an observable signal, a control owner and a test. Put the decision where the service has current state and authority to change it. Record which assumptions still need evidence and what changes would invalidate the model.'
    ],
    example: 'The customer opens the form at version 8. Before submission, the warehouse starts packing and advances the order to version 9. One conditional update checks ownership, open status and expected version. Zero rows change, no address event is emitted and the customer needs a refreshed view.',
    fixture: `shop=iris   order=Q7   actor=U4   owner=U4
authoritative: state=OPEN   version=3
web -> orders: changeAddress(Q7, expected=3)
orders -> db: conditional update
orders -> dispatch: addressChanged(Q7, version=4)
dispatch: lastApplied=4
queue: addressChanged(Q7, version=3)`,
    steps: [
      'Draw the four flows in the fixture. Mark the sources of truth for ownership, state and version. Write a testable assumption at two boundaries.',
      'Trace the authorized update and the late message separately. Predict the final version, durable writes and recorded event for each.',
      'Repeat with a different owner, then with a closed order. For both denials, compare stored data and outgoing message counts before and after.'
    ],
    evidence: 'Submit a diagram, four test rows and the owner of each control. After version 4 takes effect, version 3 must leave the destination unchanged.',
    transfer: 'Two warehouses keep independent copies of the address. What proves both are current, and how should either recover from a gap in the event sequence?',
    question: 'Each dispatch message changes a single field. Version 6 arrives immediately after version 4. How should the consumer preserve the complete state?',
    options: [
      'Always apply the highest version immediately.',
      'Record the gap and retrieve the missing event or an authoritative snapshot before continuing.',
      'Discard version 6 permanently without recording the gap.'
    ],
    correct: 1,
    why: 'Version 5 might contain the only change to the apartment number. Version numbers reveal a gap, but a partial update cannot supply the missing value.',
    sources: ['pModel', 'pAsvs']
  },
  {
    week: 10, title: 'Review every path from input to logs', term: 'Secure code review',
    objective: 'Keep delivery failures traceable while limiting the data exported on success and error paths.',
    lesson: [
      'Start a code review with the user’s goal. Support needs to learn why a delivery was rejected. List the few fields that answer that question. Follow each input into the response, logs, distributed traces and error reports. Logging a whole object can silently expose new fields when the request model grows.',
      'Define a small event schema with an explicit field allowlist. Use a service-generated trace identifier, a closed set of outcomes and stable reason codes. Raw errors can contain submitted values or internal details. Check the final destination to catch fields added by middleware. Choose readers and a retention period based on the purpose of the event.'
    ],
    example: 'A nine-field request only needs four event fields for support to count and locate rejections. Adding a tenth request field should leave the same four keys at the destination. Map unrecognized errors to OTHER so support can count them safely.',
    fixture: `request = { address: "TEST-A", note: "TEST-N", extra: "TEST-X" }
ctx.trace = "R7"  // assigned by the service
try {
  saveDelivery(request)
  log({trace: ctx.trace, request, ok: true})
} catch (error) {
  log({trace: ctx.trace, message: error.message})
  throw error
}
fixtureError = {code: "CLOSED", message: "closed TEST-A"}`,
    steps: [
      'Mark both logging calls and the path where the error returns to the caller. Identify what support or the customer might receive along each path.',
      'Write a pure event mapper that allows only trace, action, result and reason. Produce examples for success, a known failure and an unknown failure.',
      'Capture the final log output and public error response. Check that all three TEST markers are absent. Add another request field and compare the resulting key sets again.'
    ],
    evidence: 'Submit a review comment and four test results. Every event must have exactly the four approved keys and failures must remain searchable by trace ID.',
    transfer: 'An automatic monitoring tool captures the request body independently. Where would you place the test and what configuration evidence would you request?',
    question: 'After the code change, TEST-N still appears in distributed traces alone. What should you do next?',
    options: [
      'Restrict trace collection and retest both export destinations.',
      'Reduce the application log retention period and close the review.',
      'Remove trace identifiers everywhere.'
    ],
    correct: 0,
    why: 'Traces have a separate destination. Shorter application log retention cannot prevent collection there. A service-generated ID can still support investigation.',
    sources: ['pReview', 'pLogging']
  },
  {
    week: 11, title: 'Enforce order access across stores', term: 'API authorization & OAuth',
    objective: 'Test a multi-store API at three levels of authorization, covering the receiving service, action and individual record.',
    lesson: [
      'For a public client, the authorization code flow with PKCE ties code redemption to the client that initiated the flow. The resource server still uses a trusted library and configuration to validate the access token, issuer, lifetime and audience. The exercise supplies validation results and requires no credentials.',
      'Scope limits the actions a caller can request. For each order, also check current store membership and the user’s relationship to the record. The policy here allows reading one’s own orders in the same store. Share the rule across individual reads, lists and exports. A denial must keep another customer’s order details and even its existence private.'
    ],
    example: 'U1 owns an order in store A. U2 presents valid credentials for the orders service with read scope. Audience and action checks pass, yet the ownership check fails. Return a generic denial and keep the precise reason in a restricted internal event.',
    fixture: `resource = { shop: "A", owner: "U1" }
# all rows request order.read, each shop is a verified membership
id  valid  aud      scope         shop  subject
a   yes    orders   order.read    A     U1
b   yes    billing  order.read    A     U1
c   yes    orders   order.write   A     U1
d   yes    orders   order.read    B     U1
e   yes    orders   order.read    A     U2
f   no     orders   order.read    A     U1`,
    steps: [
      'Predict each decision and record the first failed check separately. In this policy, write scope does not imply read scope.',
      'Implement the decision function with the synthetic rows. Remove each required field in turn and verify that missing data never grants access.',
      'Add one order from another user and one from another store. Apply the same filter before counting and exporting. Compare individual reads, totals and file contents.'
    ],
    evidence: 'Submit six decisions with exactly one grant, missing-field tests and evidence that list results, counts and file contents agree.',
    transfer: 'A support agent can only read one assigned case until the shift ends. Which relationship and time checks would you add?',
    question: 'Store membership ends before the token expires. Which design meets a requirement for immediate revocation?',
    options: [
      'Rely on the remaining token lifetime.',
      'Cache decisions under the order ID alone.',
      'Check current membership with an up-to-date authority and deny the read if no reliable answer is available.'
    ],
    correct: 2,
    why: 'Token lifetime and current membership are independent. Immediate revocation depends on fresh information. If the authority is unavailable, this policy can reduce availability.',
    sources: ['pOauth', 'pObject']
  },
  {
    week: 12, title: 'Verify build evidence before release', term: 'CI, SBOM & provenance',
    objective: 'Determine what the pipeline built, where it came from and whether each artifact meets release policy.',
    lesson: [
      'A software bill of materials (SBOM) lists components identified in a package. Build provenance describes the source and process that produced it. A release decision also needs the team’s policy and evidence tying both documents to the same artifact. A filename or version label can stay constant even when the content changes.',
      'Run proposed changes with limited permissions. Reserve publishing for a separate stage that checks the expected source and builder. That stage evaluates a trusted verifier’s result, content identity, approved revision and component inventory. Stop when required evidence is missing. A rollback artifact also needs to satisfy the current policy.'
    ],
    example: 'An approved builder produces a test package. The verifier confirms the attestation, but the source revision differs from the approved one. Keep the artifact in storage and block release with a revision mismatch. A rebuild from the approved revision requires fresh provenance and SBOM checks.',
    fixture: `policy: builder=prod   revision=r8   verified=yes
require: artifact == provenance.subject == sbom.subject
# abbreviated content IDs from a mock verifier
artifact  verified  builder  revision  provenance.subject  sbom.subject
B1        yes       prod     r8        B1                  B1
B2        yes       test     r8        B2                  B2
B3        yes       prod     r8        B3                  B1
B4        no        prod     r8        B4                  B4
B5        yes       prod     r7        B5                  B5`,
    steps: [
      'Decide each of the five cases and record a reason. Treat the identifiers as output from a trusted verifier with no direct input from an untrusted builder.',
      'Write a policy function and test three additional failures involving a missing document, a mismatched provenance subject and an unknown verified value.',
      'Draw the pipeline stage with permission to publish and label its inputs. Show how the approved artifact reaches its destination without a rebuild.'
    ],
    evidence: 'Submit five decisions with one approval, three negative tests and a diagram of privilege separation. Identify the evidence required to clear each block.',
    transfer: 'When moving builds to a new provider, how would you change the expected builder identity with independent approval and a rollback path?',
    question: 'All reported components are allowed, but the inventory describes a previous build. What should happen?',
    options: [
      'Approve because the release name is unchanged.',
      'Pause release until the SBOM matches the current artifact’s content identifier.',
      'Rename the previous report.'
    ],
    correct: 1,
    why: 'Two builds bearing the same version label can have different inputs. The inventory must describe the exact artifact about to ship.',
    sources: ['pSlsa', 'pBuild']
  },
  {
    week: 13, title: 'Protect checkout and fulfill each order once', term: 'Stores AppSec · Checkout',
    objective: 'Investigate a changed payment page and tie fulfillment to a verified payment for the correct order.',
    lesson: [
      'Inventory each payment page script, its owner, purpose, approval and integrity check. What a browser receives can differ from the repository output. Independently observe delivered content and security-relevant headers. Assign alerts and responders for deviations from the approved version. Actual PCI DSS scope depends on integration and environment assessment. This exercise provides practice only.',
      'When the browser returns from the provider, display the order’s current status. The server checks the order, amount and currency against an authoritative provider record. Once capture is confirmed, persist the state change and fulfillment request together. Deduplicate repeated event IDs and enforce uniqueness on the fulfillment obligation itself. Two distinct events can describe the same capture.'
    ],
    example: 'A buyer returns for a 4,800-cent order while capture is still pending. Show “Checking payment.” Verified capture of 4,800 cents in the expected currency for that order creates one fulfillment obligation. A second notification for the same capture leaves the count at one.',
    fixture: `approved scripts = [cart.v2, pay.v5]   headers = H2
observed scripts = [cart.v2, pay.v5, survey.v1]   headers = H1
order Q9 = 3200 EUR cents, PENDING, fulfillment=0
t1 browser return: success
t2 provider checked: E1 Q9 CAPTURED 3200 USD
t3 provider checked: E2 Q9 CAPTURED 3200 EUR payment=P8
t4 provider checked: E3 Q9 CAPTURED 3200 EUR payment=P8`,
    steps: [
      'Find two deviations on the page. For each, name an investigation owner, a containment step and evidence that the approved state has been restored.',
      'Independently process the four order events in sequence. After each row, record state, fulfillment count and any reason for financial reconciliation. Track the currency mismatch separately.',
      'Repeat with another E2 after E3. In a third run, reverse the order of the two matching notifications. Compare durable obligations and outstanding discrepancies.'
    ],
    evidence: 'Submit two documented page alerts and three order traces. Each run must leave one fulfillment obligation for Q9 and one currency discrepancy for finance.',
    transfer: 'A valid capture arrives after cancellation. How would you route it for financial reconciliation while keeping the cancelled order out of dispatch?',
    question: 'Two distinct notifications describe the same verified capture for a single-shipment order. What prevents duplicate shipping commitments?',
    options: [
      'Atomically record a unique fulfillment key per order together with the state change.',
      'Make only the provider notification ID unique.',
      'Close the success window after it first appears.'
    ],
    correct: 0,
    why: 'Both event IDs are new. The business rule limits shipments per order, so enforce uniqueness at that level. Split shipments would also require a fulfillment-part identifier.',
    sources: ['pPage', 'pGateway']
  },
  {
    week: 14, title: 'Protect refund limits and promotion quotas', term: 'Refunds & promotions',
    objective: 'Keep refunds within the paid amount and enforce coupon limits under concurrency and uncertain outcomes.',
    lesson: [
      'Store amounts in minor units of a single currency. Settled refunds plus pending reservations must stay within the amount collected after discounts. Check remaining capacity and reserve funds atomically. For a single-use coupon, commit quota consumption and the account’s redemption record together. A request ID alone only covers repetitions of that specific request.',
      'Scope the retry key to the store, operation and caller. Bind it to stable request content. A matching retry returns the original result or pending state. Changed content under the same key triggers a conflict without a new reservation. Keep funds reserved after a timeout. Reconciliation converts a confirmed success to a settled refund or releases capacity after a definitive failure.'
    ],
    example: 'A 10,000-unit order with a 2,000-unit discount collects 8,000. Subtract 3,000 settled refunds and 1,500 reserved to get 3,500 available. Only one of two new 2,500-unit requests can fit. Once accepted, it leaves 1,000 available even while the provider response is delayed.',
    fixture: `purchase Q2  list=9000  discount=1000  paid=8000
settledRefunds=1800  reserved=1200  currency=EUR-cent
r1: key=A amount=3000 -> provider timeout
r2: key=B amount=2500
r3: key=A amount=3000
r4: key=A amount=3100
campaign C4  remaining=1  maxUsesPerAccount=1
claims: (user7, order8), (user7, order9)`,
    steps: [
      'Calculate initial capacity. Process r1 before r2 with no provider response during the four requests. Record settled, reserved and available amounts after each row.',
      'Branch from the final ledger into confirmed success and confirmed failure for r1. In each branch, evaluate a new request for 2,500 units.',
      'Run both claim orders for the coupon. Show the account-campaign uniqueness check and positive quota condition in one transaction. A rejected second insert must leave quota unchanged.'
    ],
    evidence: 'Submit four ledger rows, two resolutions and both claim orders. After r4, 2,000 units remain available. C4 must have one redemption and zero remaining uses.',
    transfer: 'A store allows two payments in different currencies for one order. How would you scope balances, retry keys and reconciliation records?',
    question: 'The provider has not responded since the reservation was created. Which action preserves the limit and a way to follow up?',
    options: [
      'Release capacity immediately and generate a new key.',
      'Mark the refund settled after the first timeout.',
      'Keep the reservation pending and reconcile with the payment provider using the original identifier.'
    ],
    correct: 2,
    why: 'A timeout leaves the outcome unknown. Releasing funds could exceed the cap and claiming success could corrupt the ledger. Assign an owner and a deadline to unresolved cases.',
    sources: ['pLogic', 'pRetry']
  },
  {
    week: 15, title: 'Sync a shared store device safely', term: 'Mobile security & offline sync',
    objective: 'Design an offline queue that keeps each employee’s work separate as accounts and permissions change.',
    lesson: [
      'Offline, the local database supplies the last known state. Show when the device last synced and distinguish drafts, pending actions and confirmed results. Classify actions by the cost of stale data. A proposed inventory count can stay on the device. Under this store’s policy, a financial decision requires a live connection.',
      'Record the initiating account, store, operation, base version and idempotency key on every queued item. The server rechecks current grants and versions on reconnect. Isolate the previous account’s queue and data at sign-out. Remove unnecessary temporary data and protect retained items with storage controls and expiry times. A device timestamp alone cannot settle a conflict.'
    ],
    example: 'Employee A counts six units at version 10. The warehouse confirms five at version 11. On reconnect, the device should flag the discrepancy and request a recount. If B signs in before sync, A’s draft must stay out of B’s view.',
    fixture: `policy: counts need current grant and matching version
policy: refunds require an online decision, never queue them
device K3, current user=U5, store=S1, grants=[count]
server: sku1=v7, sku2=v9
intent  actor  store  action  item  base
D1      U5     S1     count   sku1  v7
D2      U5     S1     count   sku2  v8
D3      U4     S1     count   sku1  v7
D4      U5     S1     refund  Q10   -
D5      U5     S2     count   sku1  v7`,
    steps: [
      'Classify each intent as eligible, conflicting, out of scope or requiring a live decision. Check financial actions before queuing.',
      'Record the display state and server decision separately. Apply only the eligible change, reconnect and resubmit the same ID. Count durable changes.',
      'Start over and revoke the count grant between local entry and reconnect. Sign out, sign in as a colleague and compare visible items with the expected list.'
    ],
    evidence: 'Submit five decisions, evidence of one durable change in the first run and zero after revocation. Show that the new user sees none of the previous account’s data.',
    transfer: 'A device goes missing after a shift. How should local grant lifetime, data protection and server checks on reconnect work together?',
    question: 'A device saved an inventory count offline. Which message gives the shift lead enough information?',
    options: [
      'Inventory is final because the local write succeeded.',
      'Count saved on this device. Server confirmation pending. Last sync at 12:00.',
      'The latest device timestamp will win when the device reconnects.'
    ],
    correct: 1,
    why: 'The interface needs to convey storage location, freshness and confirmation status. The server must still verify current permissions and check for a version conflict.',
    sources: ['pMobile', 'pSync']
  },
  {
    week: 16, title: 'Lead a product security program', term: 'Senior AppSec · Program design',
    objective: 'Allocate limited time across incident containment, a shared fix and coaching. Measure the results with explicit denominators.',
    lesson: [
      'Describe the impact, affected operations and services, available evidence and current controls. Start the incident response process immediately when customer impact is confirmed. Prioritize remaining work and assign owners. A temporary exception needs an authorized decision maker, a reason, a compensating control, an expiry date and a test for closure.',
      'Address a recurring problem with a shared component that defaults to safe behavior and includes migration guidance. Pilot with one team. Ask a colleague to apply the same reasoning to a different service. Measure control coverage across eligible services, repeat issues per reviewed change and team waiting time. Changes to the mix of services or reviews can distort a comparison.'
    ],
    example: 'Coverage rises from six of ten services to nine of fifteen in absolute count. Both rates are 60%. Despite three more installations, uncovered services rise from four to six. To evaluate migration, report outcomes for the original ten separately from new arrivals.',
    fixture: `capacity=8 engineer-hours this week
A  verified customer exposure   containment=2h   owner=orders
B  shared authorization helper  pilot=4h         owner=platform
C  guided review + teach-back   effort=2h        owner=champion
D  low-risk documentation gap   effort=3h        owner=catalog
cohort     covered/in-scope   repeats/reviewed   medianWait
before     9/12               4/20               1 day
after      12/16              3/30               3 days`,
    steps: [
      'Plan the eight hours. Separate immediate containment from the time needed for full resolution. Give deferred work an owner, due date and trigger for reprioritization.',
      'Calculate all three measures before and after the pilot. Separate a direct observation, one possible explanation and the evidence needed to test it.',
      'Write a short review for a colleague. Ask them to explain an authorization rule and a denial test on a new service. Set a success measure and a wait-time ceiling for expanding the pilot.'
    ],
    evidence: 'Submit a one-page decision memo with total time, owners, recurrence rate, coverage, waiting cost and the next review criteria. Attach an independent test written by the colleague.',
    transfer: 'An AI tool proposes automatically closing low-risk findings. How would independent samples, human review and a record of missed issues inform your decision to continue the pilot?',
    question: 'Which pilot report can the table support?',
    options: [
      'Coverage stayed flat, observed recurrence halved and median wait rose by two days. The cause is still uncertain.',
      'Three more installations guarantee an increase in the coverage rate.',
      'One fewer repeat issue proves the training caused the improvement.'
    ],
    correct: 0,
    why: 'Both coverage rates are 75%. Recurrence fell from 20% to 10% and median wait rose from one to three days. Comparing review mix and difficulty would help assess any training effect.',
    sources: ['pStrategy', 'pMentor']
  }
];
