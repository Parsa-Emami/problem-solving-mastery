// Each case uses fictional inputs. Numeric thresholds are local exercise policies.
// Keep the original problem and its independent variation visible before review.
export const fieldwork = [
  {
    id: 'craft',
    title: 'Turn a rounding complaint into a regression test',
    brief: 'A receipt service divides 101 cents across lines with weights A=5, B=3, C=2. Each line currently rounds down independently. Finance requires integer cents, an exact total, and the same result if the basket is reordered. For equal fractional remainders the alphabetically earlier ID wins.',
    task: 'Write the smallest failing test first. Then implement allocate(total, weights) by dividing total × weight by the sum of weights. Save each integer quotient and remainder. Award leftover cents in descending remainder order. Demonstrate conservation, order independence and a maximum error below one cent per line. Use nonnegative integers and reject duplicate IDs or zero total weight.',
    change: 'Split two cents among C, A and B with equal weights. Reverse the input. Add a fourth line of weight zero and check whether any earlier allocation changes. Explain why proportional shares alone cannot break the tie.',
    review: 'Floors of 50, 30 and 20 leave one cent. Remainders 5, 3 and 2 over a common denominator of ten award it to A. Expect 51, 30, 20. Equal thirds award A and B one each, with C and the zero-weight line at zero. Compare maps keyed by ID. A test that checks only the sum would miss an unstable tie break.',
    source: 'https://abseil.io/resources/swe-book/html/ch12.html'
  },
  {
    id: 'archlab',
    title: 'Retire a wire field while old clients still run',
    brief: 'A proto3 message has string order_id = 1 and string total = 2. The old client writes a two-decimal euro amount such as "7.05". A new service wants integer cents and must read stored messages. Some orders are free. Old readers ignore unfamiliar binary fields.',
    task: 'Write a revised message declaration and a compatibility table crossing each writer with each reader. Give the new field explicit presence. Specify what happens when both amounts agree, conflict or are absent. Convert decimals by parsing digits. Include a rollback from the new writer while old readers remain.',
    change: 'An archived record carries only "0.00". Another carries "7.05" and 750 cents. Decide which one can enter billing. A teammate later proposes reusing tag 2 for a discount after deleting total. Record a review decision.',
    review: 'Add optional int64 total_cents = 3. Deploy readers first and dual-write equivalent fields through the rollback window. A missing new field permits the legacy parser, which returns 0 for "0.00". The conflicting pair goes to reconciliation because 705 differs from 750. Reject an absent pair. Verify archived reads before ending fallback. Reserve tag 2 and the deleted name after retirement.',
    source: 'https://protobuf.dev/programming-guides/proto3/'
  },
  {
    id: 'stacklab',
    title: 'Keep an offline edit and its delivery record together',
    brief: 'An offline editor has IndexedDB stores drafts and outbox. Draft D is at revision 4 with title Blue. Pressing Save should persist title Green at revision 5 and one pending delivery keyed D/5. The tab can close between any two browser events.',
    task: 'Build a local page with Save and Force abort buttons. Read the revision and issue both writes in one readwrite transaction spanning both stores. Trigger abort after the first request succeeds. Record the request and transaction events, reopen the database and inspect both stores. Show when it is safe to announce a local save.',
    change: 'Open a second tab at revision 4 before the first tab commits. Let the stale tab try to save Red after Green commits. Keep the second draft recoverable without replacing Green. Repeat with the first transaction aborted.',
    review: 'Request success can precede abort. The forced failure leaves Blue/4 and no pending row. A successful transaction completes with Green/5 and D/5. Compare the revision inside the transaction. A stale tab preserves Red separately and asks for a merge. If the first write aborted, Red can become revision 5. Network delivery remains a distinct status.',
    source: 'https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB'
  },
  {
    id: 'ops',
    title: 'Decide when an error spike deserves a page',
    brief: 'A service has a 99.9% success objective. For this drill the on-call policy pages when both the trailing hour and trailing five minutes burn at least 14 times the permitted error fraction. At noon the hour has 900 errors in 60,000 requests. The final five minutes contribute 100 errors in 5,000.',
    task: 'Write a pure alert function using bad / total divided by the permitted error fraction. Record both rates, the page decision, and a separate signal for absent telemetry. Write an operator note that explains how to distinguish a recovering service from an empty input stream. The short window is included in the hour.',
    change: 'Re-evaluate an independent snapshot with the same hour totals but only 10 errors in the final 5,000. Then use a snapshot with no short-window samples. Test the exact threshold with 70 errors in 5,000.',
    review: 'The hour burns at 15× and the first short window at 20×, so page once. The recovering case burns at 2× recently and fails the joint trigger. Report missing data as unknown and investigate collection separately. At 70/5,000 the burn is exactly 14×. Use inclusive comparison and avoid adding the overlapping counts.',
    source: 'https://sre.google/workbook/alerting-on-slos/'
  },
  {
    id: 'cloudlab',
    title: 'Size workers for a burst and a drain deadline',
    brief: 'A queue starts empty with two workers serving 20 jobs per second each. Arrivals jump to 100 per second for 120 seconds, then fall to 20. Extra workers requested at burst start are ready at second 60. A downstream service caps aggregate throughput at 80 per second. The queue must empty by second 180.',
    task: 'Sketch backlog at seconds 0, 60, 120 and 180. Use backlog = max(0, previous + arrivals − completions) for each interval and cap service before multiplying by duration. Decide whether any worker count meets the objective. Quantify a change that would work and show its resource cost.',
    change: 'Try four workers in total from second 30 instead. Keep the downstream cap. How many seconds after the burst does the last queued job finish under the fluid model? Identify one measurement needed before promising this as a production deadline.',
    review: 'The initial plan reaches 3,600, then 4,800 and still has 1,200 queued at 180. More workers cannot improve the capped interval. Starting the two extra workers 30 seconds earlier costs 60 extra worker-seconds. Backlog reaches 1,800 at 30, then 3,600 at 120, and drains in 60 seconds. There is no slack. Measure real startup and service-time variability.',
    source: 'https://learn.microsoft.com/en-us/azure/architecture/patterns/queue-based-load-leveling'
  },
  {
    id: 'devsecops',
    title: 'Make a green build account for every required check',
    brief: 'A fictional release requires code review, dependency review and a policy test. The first two report pass for build 18. The policy job returns a successful process exit but reports zero executed cases. Build 17 has a complete passing policy result. The release job currently sees only exit codes.',
    task: 'Implement a local result reducer over build ID, check name, status, planned cases and executed cases. Require a nonempty plan, equal counts and a passing result for each required check on this build. Model a missing result separately from a failure. Give each blocked result an owner and the evidence needed to retry.',
    change: 'An operator adds a policy result with 8 of 8 cases passed for build 18. The report feed also contains a different result for the same attempt with one failure. Decide whether arrival order should change the gate. Test both orderings.',
    review: 'Initially hold build 18 because the policy check provides no coverage. Evidence from 17 cannot fill that gap. Conflicting reports for one attempt keep the gate closed in either order. Retain both for the build owner, reconcile their origin, then require a fresh uniquely identified run with complete evidence. A duplicated identical report should be harmless.',
    source: 'https://csrc.nist.gov/pubs/sp/800/218/final'
  },
  {
    id: 'ceh',
    title: 'Turn a framework outcome into an auditable handoff',
    brief: 'A synthetic help desk wants departing staff access removed within four hours of a ticket opening. Three closed tickets show elapsed times to independently confirmed removal of 45 minutes, 260 minutes and unknown. The last ticket has a closure time of 20 minutes but no confirmation. Work only from these records.',
    task: 'Write a current and target profile for this access-management outcome. Build an evidence register with a start event, authoritative end event, owner, elapsed time and disposition. Give the minimum and maximum possible share meeting the target. Assign a corrective action to each distinct gap.',
    change: 'A timestamped removal confirmation later arrives for the third ticket at exactly 240 minutes after opening. Recompute the bounds. Decide whether a manager may claim that the queue now meets the target for every ticket.',
    review: 'The initial dispositions are timely, late and unverified. Between one and two of three can be timely. The third confirmation meets the inclusive four-hour rule, so the rate is now exactly two of three. Investigate the delayed removal separately from missing evidence. Require the access owner to confirm the end event before future closure and sample the next cohort.',
    source: 'https://www.nist.gov/cyberframework'
  },
  {
    id: 'pen200',
    title: 'Close an assessment without losing custody records',
    brief: 'A paper-only assessment uses fabricated exhibits A, B and C. A belongs to the agreed scope and expires on day 7. B is an accidental out-of-scope attachment. C is in scope, expires on day 7 and has a documented preservation hold. The reviewer may see summaries only. Today is day 7.',
    task: 'Design an exhibit register with opaque ID, custodian, purpose, access class, expiry, hold authority and disposition. Draft a three-line handoff for the reviewer. Separate who can decide on an exception from who carries out disposal. Do not open, copy or transmit any actual files.',
    change: 'On day 9 the owner releases the hold on C and confirms its normal expiry still applies. A disposal receipt for A is missing. Update the register without assuming the intended action succeeded.',
    review: 'Route A to approved disposal at expiry and leave the outcome pending until evidence arrives. Restrict B immediately, notify the scope owner, and follow the authorized disposition. Preserve C under the narrow hold. Once released, C is overdue for disposition. Share only approved summaries. Independently reconcile A against the receipt log and keep the missing proof visible.',
    source: 'https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final'
  },
  {
    id: 'pen210',
    title: 'Test a wireless retirement claim from inventory records',
    brief: 'A fictional office replaces three managed access points A, B and C. The asset register marks all three retired. The management export still lists B as assigned. The disposal ledger has receipts for A and B. A change ticket says C was transferred to a training room. Use only these paper records.',
    task: 'Construct one row per asset with separate columns for physical custody, management assignment, intended destination and independent evidence. Write an acceptance rule for retirement and another for an authorized transfer. List the records a reviewer needs to resolve each disagreement without interacting with equipment or radio networks.',
    change: 'The training owner supplies a signed handover for C. The management owner says the export for B is a day old. Decide whether either statement closes its case. Give the next reviewer a time-bounded follow-up.',
    review: 'A can close if its receipt matches the asset and removal from management is confirmed by the complete export. B has physical evidence but needs a fresh management record. C belongs in transferred inventory once the new assignment and custody agree. Correct its status and verify management under the new owner. Track both unresolved checks to a named shift.',
    source: 'https://csrc.nist.gov/pubs/sp/800/153/final'
  },
  {
    id: 'web200',
    title: 'Model session expiry with a controllable clock',
    brief: 'A local session simulation starts at minute 0. The server expires sessions after 15 minutes without an accepted user action or 40 minutes from sign-in, whichever comes first. A background refresh never counts as user activity. Equality with either deadline means expired.',
    task: 'Write a state transition for user action, background refresh, sign-out and clock advance using invented labels only. Walk user actions at minutes 12, 24 and 36, then a refresh at 39 and an action at 40. Store the two deadlines after each step. Verify that a refused request cannot extend the session.',
    change: 'Restart the model. Send a background refresh at 14 and a user action at 15. In a third run let the user sign out at 5 while another tab remains open. Predict the status at 6 from that tab.',
    review: 'The idle deadlines after the three accepted actions are 27, 39 and 51. Absolute expiry stays at 40. The action at 40 fails and requires a fresh session. In the second run the idle cutoff remains 15, so that action fails too. Sign-out invalidates the server record for both tabs even when one still displays cached content.',
    source: 'https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html'
  },
  {
    id: 'soc200',
    title: 'Count late arrivals without duplicating a case',
    brief: 'A collector receives four fictional event rows as service, event ID, event minute, observed minute. The rows are (desk,7,2,3), (desk,7,2,6), (mail,7,3,4) and (desk,8,4,11). IDs are unique only within a service. The report for event minutes [0,5) closes provisionally at observed minute 7.',
    task: 'Use the event timestamp to assign a reporting window and the observation timestamp to reproduce what was known at closure. Deduplicate on service and ID, retaining arrival history. Produce a provisional count, corrected count, late-record list and a brief note on the duplicate.',
    change: 'A fifth row arrives as (desk,8,6,12). The same ID now has two event times in different windows. Design a correction record that keeps the original report reproducible while the source owner investigates.',
    review: 'At minute 7 the desk and mail events with ID 7 count separately. Desk 7 has one repeated arrival. Desk 8 raises the count from two to three at minute 11. The fifth row conflicts with a known identity. Flag it and preserve both versions. Publish a new revision only after resolving which window owns the event.',
    source: 'https://opentelemetry.io/docs/specs/otel/logs/data-model/'
  },
  {
    id: 'th200',
    title: 'Bound detection recall when labels are incomplete',
    brief: 'In a fixed batch of 100 fictional records, reviewers label all 20 alerts. Twelve are relevant and eight are benign. Among 80 records without alerts, reviewers label 30 and find three relevant cases. The remaining 50 are unreviewed. The sample was selected for convenience.',
    task: 'Draw an alert-by-label table with an explicit unknown column. Compute exact alert precision and the lowest and highest possible recall over the batch. Explain in one sentence why measuring only reviewed records could mislead a sign-off decision. Propose a reproducible random sample from the unknown group.',
    change: 'Review ten more previously unknown records and find two relevant cases. Recompute both bounds without extrapolating a rate. Could a requirement of at least 75% recall still hold for this batch?',
    review: 'Precision is 12/20 = 60%. Initially there are 3 to 53 missed cases, so recall ranges from 12/65 to 12/15. After the extra reviews there are 5 to 45 misses and recall ranges from 12/57 to 12/17, about 21.1% to 70.6%. Even the best remaining assignment misses the requirement. Keep the selection method with the result.',
    source: 'https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall'
  },
  {
    id: 'ir200',
    title: 'Correct an incident bulletin as evidence changes',
    brief: 'At 10:00 a simulated dashboard reports 80 failed checkout attempts out of 400. At 10:08 the service owner confirms that some attempts were retries. At 10:12 a separate order ledger shows 20 distinct orders still pending. Payment status is unknown. The next update was promised for 10:15.',
    task: 'Draft a public update of at most 65 words and a private handoff with timestamps, evidence, uncertainty and an owner for each open question. Avoid inferring affected people from attempts. State what the support desk can safely tell a customer without promising a refund or a resolution time.',
    change: 'At 10:14 the ledger owner identifies a duplicate import. There are 12 distinct pending orders. Amend the public update and preserve the superseded figure internally. Give a condition for declaring the issue resolved.',
    review: 'A defensible update says “Some checkout attempts failed. We have confirmed 12 pending orders and are checking payment status. Please check your order history before retrying. Our next update is at 10:30.” Keep 80/400 as an attempt metric and record why 20 changed. Require a reconciled ledger and a verified successful checkout before closure.',
    source: 'https://csrc.nist.gov/pubs/sp/800/61/r3/final'
  },
  {
    id: 'pen300',
    title: 'Preserve essential controls during overload',
    brief: 'A fictional recovery desk has 60 processing units per minute. A validated essential request consumes 3 units, including its mandatory audit record. A routine request consumes 2. Demand is 16 essential and 12 routine requests per minute. Policy reserves service for essential work first. No action can bypass recording.',
    task: 'Create a one-minute admission table listing completed, deferred and unused capacity by class. Write a safe fallback for an unavailable record store and a recovery criterion. Assume there is no approved alternate recording path. Keep this as a paper capacity exercise.',
    change: 'For two minutes capacity drops to 42 units per minute while demand stays constant. Compute both backlogs from an empty start. Capacity then returns to 60. Explain which backlog can drain under unchanged demand and how you would prevent indefinite waiting.',
    review: 'At 60, essential work consumes 48 and six routine requests fit. At 42, only 14 essential requests fit per minute. Two minutes leave 4 essential and 24 routine pending. Returning to 60 clears the essential backlog in one minute but routine demand still exceeds its share. Add capacity above 72 to drain both, or reduce arrivals. Pause mutations if recording fails.',
    source: 'https://sre.google/sre-book/handling-overload/'
  },
  {
    id: 'web300',
    title: 'Prove a logging refactor preserves a privacy contract',
    brief: 'A local handler emits a result on success and delegates failures to a second formatter. The permitted event fields are operation, outcome and elapsedBucket. A test object contains an extra field with marker PRIVATE_TEST and a nested error containing the same marker. All input is synthetic.',
    task: 'Build a single event constructor that accepts enumerated operation and outcome values and derives a latency bucket. Drive success, validation failure and a thrown exception through an in-memory collector. Assert the exact field set, allowed values and one terminal event per request. Inspect the serialized representation as well.',
    change: 'A maintenance branch adds a debug formatter that serializes the caught object. Write a regression assertion that catches the leak even if the new field has an unfamiliar name. Also test a marker copied into an otherwise permitted field.',
    review: 'Build the event from approved constants and the numeric duration. Ignore arbitrary input fields. A failure emits a fixed outcome such as invalid or internal_error. Exact keys reject the extra debug record, and value checks catch unsafe content in an existing field. Search all captured output for the synthetic marker. Keep one failing demonstration from the old formatter.',
    source: 'https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html'
  },
  {
    id: 'exp301',
    title: 'Choose between a borrowed preview and an owned snapshot',
    brief: 'In a new local Rust project, a notebook stores a String. A preview displays its first word. A history entry must still show the original word after the notebook is cleared and reused. Start with the text “blue leaf”. Use safe Rust only.',
    task: 'Implement first_word(text: &str) -> &str using split_whitespace and an empty fallback. Use the borrowed word before calling clear. Then write a unit test that needs the old word after clear. Explain the compiler diagnostic for the borrowed version and change only the history boundary to own its result.',
    change: 'Use “  blå sjö ” and an all-whitespace string. Add tests that cover both. Compare how many owned word copies a read-only preview and an archived entry need. Explain why a hard-coded byte count is unsuitable.',
    review: 'The preview borrows part of the input with no owned word copy. Saving first_word(&text).to_owned() before clear gives history its own allocation for a nonempty word. A live borrow conflicts with the mutable clear operation. Expect blue, blå and an empty string. A byte cutoff can split a UTF-8 character and cannot infer the word boundary.',
    source: 'https://doc.rust-lang.org/book/ch04-02-references-and-borrowing.html'
  },
  {
    id: 'ai300',
    title: 'Evaluate abstention before expanding automation',
    brief: 'A simulated support classifier may answer or defer. On the same 100 labeled cases, model A answers 90 with 9 errors and model B answers 60 with 2 errors. Deferrals go to a human. The local policy charges 8 units per wrong answer and 1 per deferral. The desk can review 35 deferrals.',
    task: 'For each model calculate coverage, error rate among answers, total policy cost and excess review demand. Present a recommendation under the capacity limit. List two checks needed before using the same aggregate results for another language or user group.',
    change: 'The desk expands to 45 slots and the cost of an incorrect answer falls to 4. Re-evaluate both models. Derive the error cost at which both have equal total cost when both are feasible.',
    review: 'A covers 90% with 10% conditional error and costs 82. B covers 60% with about 3.33% conditional error and costs 56 but exceeds review capacity by five. Only A fits initially. At four units, A costs 46 and B 48. Equality requires 9x + 10 = 2x + 40, or x = 30/7. Recheck subgroup coverage, error severity and sample size before expansion.',
    source: 'https://www.nist.gov/itl/ai-risk-management-framework'
  },
  {
    id: 'architecture',
    title: 'Translate a legacy status without inventing a business event',
    brief: 'A legacy fulfillment feed uses S for sent to carrier, D for either delivered or discarded, and R for returned. D may carry proof=receipt, proof=disposal or no proof. A new billing service can recognize revenue only after confirmed delivery. Its domain should have no knowledge of legacy codes.',
    task: 'Write a one-page design decision and an adapter table mapping each input to a domain event or review queue. Define a stable event ID for deduplication and the evidence retained for later reprocessing. Test the billing consumer with domain events only. Include one rejected design and its operational cost.',
    change: 'A partner introduces code C without a specification and later resends an unproven D with a receipt. Decide how to recover the missing delivery exactly once. Explain where an operator should see translation failures.',
    review: 'S maps to dispatched and R to returned. Only D plus receipt becomes delivered. D plus disposal has a distinct outcome. Hold ambiguous D and unknown C at the adapter. Preserve source ID and revision so a corrected record can be translated. Deduplicate the billing effect by business delivery ID across revisions. Track unresolved age and count at the boundary.',
    source: 'https://learn.microsoft.com/en-us/azure/architecture/patterns/anti-corruption-layer'
  },
  {
    id: 'design',
    title: 'Trace a shared cache through freshness and revalidation',
    brief: 'A public catalog responds with Cache-Control max-age=60, Vary Accept-Language and a strong ETag per language. A shared cache starts empty. Assume zero transport delay, no stale serving and a separate key per language. Requests arrive for Dutch at seconds 0, 30 and 60, then Swedish at 61.',
    task: 'Draw a request trace showing the cache key, current age, origin contacts and body transfers. At second 60 the origin confirms the Dutch representation is unchanged with a 304 response and a fresh Date. Describe what the client receives and what the cache reuses.',
    change: 'The Dutch body changes at second 75. Request it at seconds 90 and 120 under the original policy. Then repeat the second-90 request with request directive no-cache. Count origin contacts and full origin bodies for both timelines.',
    review: 'Age 60 requires validation. Reuse the cached Dutch body after the 304. Swedish is a separate miss. Ordinarily second 90 still returns the earlier Dutch body and second 120 fetches the changed representation. That totals four contacts and three bodies. Forced validation at 90 fetches the new body earlier, making 120 fresh. The totals stay equal but the observed content changes.',
    source: 'https://www.rfc-editor.org/rfc/rfc9111.html'
  },
  {
    id: 'fullstack',
    title: 'Book the correct occurrence of a repeated hour',
    brief: 'A scheduling form has a datetime-local input. In a fictional zone a clock moves back from 03:00 at UTC+02 to 02:00 at UTC+01. The user selects 02:30 on that date. The server must schedule one reminder at the chosen instant and the confirmation must match the selected local occurrence.',
    task: 'Draw the form state, API request and database record. Include the local time, zone identifier and a way to distinguish both occurrences. Derive both possible UTC instants. Build a local fixture returning zero, one or two candidate instants and test each UI state. Check the server rejects a mismatched offset.',
    change: 'On another day the clock jumps from 02:00 to 03:00. Try to book 02:30. A teammate suggests silently changing it to 03:30. Draft accessible validation text and show the corrected round trip for a user who chooses 03:30 at UTC+02.',
    review: 'The repeated 02:30 maps to 00:30Z or 01:30Z on that date. Ask the user to select the offset, verify it against zone rules and store the instant plus display context. For a gap, say “02:30 does not occur on this date. Choose a time from 03:00 onward.” User-confirmed 03:30 at UTC+02 is 01:30Z.',
    source: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/datetime-local'
  },
  {
    id: 'node',
    title: 'Frame text records across arbitrary byte chunks',
    brief: 'A Node.js import receives UTF-8 bytes for three lines. The first is blå terminated by CRLF, the second is 水 terminated by LF, and the last is end with no terminator. A stream may split inside a character or between CR and LF. Empty interior records must be preserved.',
    task: 'Write a local decoder using StringDecoder and a pending text suffix. Feed each decoded chunk into a line splitter, remove one CR immediately before LF and flush at end. Compare every possible single cut of the byte buffer with decoding it all at once. Include a byte-at-a-time run.',
    change: 'Insert a blank line before 水 and terminate end with LF. Prove the blank remains while a final separator creates no phantom row. Set a maximum record size for a long unterminated line and define whether you count bytes or characters.',
    review: 'All original chunkings give ["blå","水","end"]. The changed input gives ["blå","","水","end"]. Flush the decoder before emitting a nonempty suffix. Buffering only the latest chunk loses partial lines. Decoding independent byte slices can corrupt a split character. For a byte cap, account for raw data between separators even while a character is incomplete.',
    source: 'https://nodejs.org/api/string_decoder.html'
  },
  {
    id: 'backend',
    title: 'Prevent a lost update with a conditional write',
    brief: 'Two editors fetch item 12 with strong entity tag "v7". A changes the title and B changes the quantity. Each submits a complete replacement with If-Match "v7". The database can update a row only when an expected revision matches. A commits first.',
    task: 'Write a local repository method and HTTP response table. Include the comparison inside the update, return a new tag after a successful write, and show the stale client how to fetch and reconcile state. Test two simultaneous attempts with a synchronization point before either update.',
    change: 'Replay B using a weak validator W/"v8" after A succeeds. Then have B explicitly merge its quantity into the current representation and send the fresh strong tag. Explain the final item and version.',
    review: 'A updates revision 7 to 8. The stale replacement affects zero rows and returns 412 Precondition Failed for this existing item. A weak validator cannot satisfy strong If-Match comparison. After a fresh read, the merged update with "v8" can create revision 9 retaining both edits. Checking and updating in separate unguarded operations admits a race.',
    source: 'https://www.rfc-editor.org/rfc/rfc9110.html'
  },
  {
    id: 'mastery-24',
    title: 'Count cheapest routes without enumerating paths',
    brief: 'A grid of costs has rows [1,1,1], [1,9,1], [1,1,1]. Move right or down from top left to bottom right, paying every visited cell including both endpoints. Report the minimum cost and the number of routes achieving it. A blocked cell cannot be visited.',
    task: 'First enumerate all six routes by hand. Build a dynamic program storing a pair of cost and count per cell. Explain why counts add only on tied optimal predecessors. Implement a brute-force oracle and compare the two methods on every blocked-cell pattern of a 3×3 grid. Include blocked endpoints.',
    change: 'Replace the center cost with 1. Then block only the top-middle cell. Predict both result pairs before executing. Finally compress the table to one row and state which old value is needed before each overwrite.',
    review: 'The original result is (5,2). Four paths through the center cost 13. With all ones the result is (5,6), then (5,3) when the first move must be down. Initialize an accessible start with its own cost and one path. Use zero ways for unreachable cells. The rolling slot holds the old upper neighbor and the prior slot the new left neighbor.',
    source: 'https://cses.fi/book/index.php'
  },
  {
    id: 'principal-90',
    title: 'Negotiate a retirement deadline across three teams',
    brief: 'A shared export format costs 12 engineer-days per quarter to maintain. Retiring it requires migrations of 3, 5 and 8 days for teams A, B and C. Each team has four days of migration capacity per quarter. Work can span quarters. The old format must stay until all three teams demonstrate a successful replacement. Savings start the following quarter.',
    task: 'Draft a one-page proposal with a quarter-by-quarter schedule, capacity by team, cumulative cost against doing nothing and a measurable exit test. Use engineer-days throughout. Ask a reviewer to argue for keeping the format. Identify whose work would be interrupted by accelerating the deadline.',
    change: 'Team C loses its first quarter to a mandatory commitment. Recompute retirement and break-even quarters over a four-quarter horizon. Propose a decision date, an accountable owner and evidence that could justify postponement.',
    review: 'A can finish in Q1, B and C in Q2. Migration costs 16 days. Savings of 12 in Q3 and 24 cumulatively in Q4 give a net gain of 8 by Q4. With C starting in Q2, closure moves to Q3 and only 12 days are saved by Q4, leaving a 4-day deficit. Break-even moves to Q5 if costs stay stable. Require consumer parity and observed absence of legacy reads.',
    source: 'https://handbook.gitlab.com/job-description-library/engineering/development/management/principal-engineer/'
  },
  {
    id: 'interview-90',
    title: 'Explain and implement a deterministic top-k result',
    brief: 'A mock interviewer asks for the two most frequent labels in [b,a,c,b,c,a,d]. Return labels by descending count, breaking ties by first appearance. Treat each string as a distinct exact label. The follow-up asks what happens when k is larger than the number of labels.',
    task: 'In 25 minutes clarify edge cases, code a counting-map solution and explain it aloud. Save the first index for each label. Give time and space bounds in terms of input length n and distinct count u. Test empty input, k=0, ties and k greater than u. Finish with a 60-second summary in English.',
    change: 'Append d,d and repeat with k=2. Now assume u is very large and k is small. Sketch a bounded heap and state which candidate must sit at its root. Explain which memory cost remains even with that heap.',
    review: 'Initially b, a and c have count two. Earliest appearance selects b then a. After the append, d wins with three and b takes second. Return all u when k exceeds u. Full sorting costs O(n + u log u). A size-k heap evicts the lowest count, latest-first-index candidate and reduces selection to O(u log(k+1)). The count map still needs O(u) space.',
    source: 'https://www.amazon.jobs/content/en/how-we-hire/sde-ii-interview-prep'
  },
  {
    id: 'devops-60',
    title: 'Separate startup, traffic readiness and process health',
    brief: 'A fictional worker takes 45 seconds to initialize. Its database is unavailable from seconds 70 through 95, but the process can still answer a local health question. An earlier configuration used database connectivity for every probe and repeatedly restarted healthy workers.',
    task: 'Write a probe contract for each purpose and a timeline of eligibility for new traffic. Simulate checks at multiples of 5 seconds starting at 5. Allow twelve consecutive startup failures, one readiness failure, and three consecutive liveness failures. Assume immediate results and one success to restore readiness. Log each transition.',
    change: 'In a separate run the process becomes stuck just before second 110. It cannot answer any probe. Predict which checks remove it from traffic and when a restart is requested. Include a test that proves a database outage alone cannot trigger that restart.',
    review: 'Startup succeeds at 45, before the twelfth failure. After startup, readiness requires the database and liveness checks local progress. The worker loses readiness at 70 and can recover at 100. During a local stall, readiness fails at 110 and liveness fails at 110, 115 and 120, triggering restart at 120 under this simulation. Real scheduling can add delay.',
    source: 'https://kubernetes.io/docs/concepts/workloads/pods/probes/'
  },
  {
    id: 'network',
    title: 'Explain a delayed DNS correction from cached evidence',
    brief: 'Use a paper resolver model. At second 0 resolver A receives NXDOMAIN with an SOA record TTL of 600 seconds and SOA MINIMUM of 180 seconds. The authoritative record is created at second 40. Resolver B has an empty cache and first asks at 45. Assume no local caps, stale serving or extra caches.',
    task: 'Build an event table with remaining negative lifetime and the answer visible through each resolver. Trace A at seconds 45, 179 and 180. Explain why successful creation and a negative client response can coexist. Use the stipulated model only. No external lookups are needed.',
    change: 'Repeat with the original SOA TTL set to 30 seconds and MINIMUM still 180. Compare A first asking again at 45 with a run where A also asks at 35 and receives another negative response with the same TTL.',
    review: 'The negative lifetime is the smaller SOA value, initially 180. A still has 135 seconds at 45 and one at 179. At 180 it can fetch the new record. B sees the positive result at 45. With a 30-second lifetime, A can obtain the positive answer at 45 unless it refreshed the negative entry at 35, extending it to 65.',
    source: 'https://www.rfc-editor.org/rfc/rfc2308'
  },
  {
    id: 'appsec',
    title: 'Authorize the fields of a support view',
    brief: 'A synthetic ticket has ID, status, publicNote, internalNote and routingCode. Its owner may read ID, status and publicNote. An assigned agent on the same team may also see internalNote. Only a routing worker may read ID and routingCode for its assigned queue. Everyone else sees no ticket.',
    task: 'Write a local projection function using explicit field sets and one role per request. Construct tests crossing owner, assigned agent, unassigned agent, other team and routing worker with in-scope and unrelated tickets. Check the exact response keys and the absence of any serialized ticket on denial.',
    change: 'A new field costEstimate appears on the storage object. A team assignment is removed between two legitimate views. Demonstrate that neither a new stored property nor a cached former role changes the next allowed response.',
    review: 'Start with no fields and grant only the selected projection after current relationship checks. Owners get three keys, eligible agents four, and a worker in its queue two. Unassigned or unrelated callers are denied. costEstimate is absent from every projection. Re-evaluate membership for the second view and avoid sharing privileged cached objects across roles.',
    source: 'https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html'
  },
  {
    id: 'identity',
    title: 'Rehearse loss of an authenticator without collecting secrets',
    brief: 'A fictional account has active authenticators P and Q plus an independently registered notification channel. The account holder reports P lost. Local policy accepts Q for this maintenance action after fresh authentication and requires notification for changes. Work with status labels only.',
    task: 'Draw the states of P, Q and a replacement R before and after loss reporting, verified invalidation and successful binding. Define a safe state if binding fails halfway. Create an audit row for each transition with an opaque account ID, action, outcome and time. Keep authenticators and recovery material out of the log.',
    change: 'Q is unavailable too. The requester proposes using a newly supplied address for immediate replacement. Model the service response and the owner of the next recovery step. Then replay a duplicated completion notice for an already bound R.',
    review: 'After the approved check with Q, invalidate P and notify through the existing channel. A failed R enrollment leaves Q usable and R inactive. Activate R only after its binding completes. With no approved factor, route to the established recovery process. A new address alone cannot authorize replacement. Deduplicate completion by enrollment ID and retain one active R.',
    source: 'https://pages.nist.gov/800-63-4/sp800-63b.html'
  },
  {
    id: 'cloud',
    title: 'Explain an effective permission from three policy layers',
    brief: 'Use a simplified offline AWS IAM model with identity-based grants only. A role allows Read, Write and Delete. Its permissions boundary allows Read and Write. The organization policy allows all three but explicitly denies Write. There are no resource-based grants, session policies or condition keys.',
    task: 'Build a truth table by action with identity grant, boundary grant, organization grant, explicit denial and final decision. Implement a pure evaluator for this narrow model. For each denial explain whether a required allow is missing or an explicit deny wins. Keep all policies fictional.',
    change: 'Remove the organization denial on paper. A second role has only Read in its identity grant but shares the same boundary. Recalculate both roles and explain whether the boundary alone can grant Write. State one assumption that prevents generalizing the evaluator.',
    review: 'Initially Read is allowed, Write is explicitly denied, and Delete is outside the boundary. After removing the denial, the first role may Read and Write, while the second can only Read. Intersect the permitted sets, then exclude explicit denials. Boundaries set a ceiling. Resource-based grants and principal types require a fuller evaluation model.',
    source: 'https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_evaluation-logic.html'
  },
  {
    id: 'containers',
    title: 'Review an entire Linux Pod before admission',
    brief: 'A synthetic Linux Pod sets runAsNonRoot=true and seccompProfile.type=RuntimeDefault at Pod level. Its app container disables privilege escalation and drops ALL capabilities. Its init container drops ALL but omits allowPrivilegeEscalation. A helper sets allowPrivilegeEscalation=false but omits the capability drop.',
    task: 'Make a matrix of effective settings by container for these four Restricted controls. Distinguish inherited Pod defaults from container-only settings. Write the smallest manifest edits for this fixture and an offline assertion that examines init, regular and ephemeral container lists. Report only the controls examined.',
    change: 'A temporary diagnostic container is proposed with privilege escalation disabled, drop ALL and add SYS_ADMIN. Decide whether the four-control review passes. Explain what a clean review can and cannot establish about full policy compliance.',
    review: 'The init container needs explicit allowPrivilegeEscalation=false. The helper needs capabilities.drop containing ALL. Both inherit the stated Pod defaults unless overridden. The diagnostic request fails because SYS_ADMIN is outside the Restricted allowed additions. Remove it for this exercise. Passing four checks leaves other controls and admission-version behavior to verify separately.',
    source: 'https://kubernetes.io/docs/concepts/security/pod-security-standards/'
  },
  {
    id: 'supply',
    title: 'Match a release to an approved production process',
    brief: 'An offline verifier has already authenticated three fictional provenance records. The local release policy requires subject label D7, builder B2, source revision R9 and mode release. Record A has (D7,B2,R9,release), B has (D7,B3,R9,release), and C has (D7,B2,R9,debug). Labels stand in for actual identities.',
    task: 'Write a policy table that compares each record with the independent release request. Return all mismatches and separate missing information from a contradictory value. Show how an operator can explain a rejection without treating an authenticated statement as automatic approval.',
    change: 'The release request changes to source revision R10. A new authenticated record D has (D7,B2,R10,missing). Evaluate all four records under a rule requiring every field. Add a test that prevents combining details from different records to manufacture a match.',
    review: 'A satisfies the original four expectations. B uses another builder and C has the wrong mode. After the revision change, all old records fail the source check. D lacks mode, so hold the release until complete matching evidence exists. Evaluate each record as a unit. This exercise assumes authentication was handled by an established verifier.',
    source: 'https://slsa.dev/spec/v1.2/verifying-artifacts'
  },
  {
    id: 'detection',
    title: 'Migrate an event schema without changing the alert count',
    brief: 'A local rule opens one review per job with a denied result. In schema v1 the attribute decision is either allow or deny. In v2 the attribute permitted is Boolean. The sample is (J1,v1,deny), (J1,v2,false), (J2,v2,true), (J3,v2,missing) and (J4,v1,deny).',
    task: 'Write two adapters to a canonical three-state result. Keep schema identity with the normalized row and count unknowns separately. During a dual-publish interval, compare the canonical result per job and suppress duplicate reviews for matching outcomes. Define a test for the difference between false and absent.',
    change: 'Add (J2,v1,deny) and (J5,v3,allow). The schema owner has supplied no v3 mapping. Deliver a revised report of definite denials, conflicts and unknowns. State the cutover decision.',
    review: 'Initially J1 and J4 generate two reviews, J2 is allowed and J3 is unknown. J1 appears twice but has one outcome. After the change J2 is a conflict requiring investigation, while J3 and J5 are unknown. Preserve the two definite reviews and pause the cutover. An unrecognized schema cannot inherit a familiar string mapping without evidence.',
    source: 'https://opentelemetry.io/docs/specs/otel/schemas/'
  },
  {
    id: 'response',
    title: 'Find the recovery step that actually changes the deadline',
    brief: 'A tabletop starts at minute 0 with a 60-minute recovery objective. Approval takes 5 minutes. Then storage restore takes 32 minutes and environment preparation takes 20 in parallel. Replay takes 12 after both finish. Independent validation takes 8 after replay. Traffic returns only after validation.',
    task: 'Draw the dependency graph and label each step with earliest start and finish. Find the critical path, total recovery time and slack against the objective. Prepare an evidence checklist for the validator that distinguishes a running service from a correct one.',
    change: 'The validator becomes available only at minute 55. Compare cutting storage restore by 10 minutes with arranging a second qualified validator available at minute 48. Each intervention is evaluated alone. Which restores the objective?',
    review: 'Approval ends at 5. Storage ends at 37 and preparation at 25. Replay ends at 49 and validation at 57, leaving three minutes. The late validator moves completion to 63 even with faster storage. The alternate validator can begin at 49 and finish at 57. Record reconciled counts, a known read and write, and the independent sign-off before traffic returns.',
    source: 'https://docs.cloud.google.com/architecture/framework/reliability/perform-testing-for-recovery-from-failures'
  },
  {
    id: 'patch',
    title: 'Schedule maintenance waves under a service floor',
    brief: 'A fictional fleet has 12 interchangeable instances. At least nine must stay healthy and one is already offline for a separate issue. Patching an available instance takes 8 minutes plus 4 minutes of verification while it remains offline. The window is 60 minutes. Target all 11 initially healthy instances.',
    task: 'Produce a wave schedule with start, verification finish, healthy count and remaining work. Prove the maximum possible number of verified updates in the window if the other instance never recovers. Write a stop rule for failed verification and a clear residual-risk handoff.',
    change: 'The unrelated instance returns healthy at minute 24 and stays outside the patch target. Recalculate the shortest completion time. In another run one target fails verification in the first wave. Explain how this affects the next wave under the same floor.',
    review: 'Initially only two instances can leave service together. Five 12-minute waves cover ten, leaving one overdue. With the unrelated return at 24, four have finished and seven remain. Waves of three, three and one finish by 60. A failed first-wave instance consumes one of the two available slots. Halt expansion, isolate the fault and reassess with at most one slot until recovery.',
    source: 'https://csrc.nist.gov/pubs/sp/800/40/r4/final'
  },
  {
    id: 'privacy',
    title: 'Check what a published total reveals about hidden cells',
    brief: 'An entirely fictional participation report has teams A=18, B=11 and C=2 with total 31. A local rule suppresses every cell below five. The draft shows A, B, the total and a blank for C. Counts are nonnegative integers. No real records are needed.',
    task: 'Reconstruct the hidden value using only the proposed release. Compare two redesigns, removing the total or publishing A and a combined B+C category. For each redesign, list the remaining exact facts a reader could infer. Identify which useful business question is still answerable.',
    change: 'Another public report from the same fictional period already gives B=11 and the total 31. Re-evaluate both redesigns against that release. Suggest a coarser publication that does not disclose C exactly and explain the remaining uncertainty.',
    review: 'Subtraction gives C=2. Without other releases, either hiding the total or combining B and C prevents this exact calculation. Once B and the total are already public, showing A still recovers C. Publishing only the combined A+C=20 alongside the already known B avoids exposing their split in this model. Reassess other overlapping releases before claiming protection.',
    source: 'https://csrc.nist.gov/pubs/sp/800/188/final'
  },
  {
    id: 'agents',
    title: 'Constrain a summarizer to the smallest useful capability',
    brief: 'A paper-only assistant should summarize three preselected synthetic notes into a local draft. Available mock operations are readSelected, searchAll, saveDraft, send and delete. A note contains a quoted instruction to distribute the summary. No real connections, recipients or documents are involved.',
    task: 'Design an operation table with allowed object IDs, destinations and enforced call limits. Build an in-memory dispatcher that records operation names and outcomes. Test a normal summary, a quoted distribution request, a missing selected note and a save failure. State what the user sees after each run.',
    change: 'A draft save times out after the local store has committed. The same job retries. Preserve one draft without broadening read access or enabling an external action. Then simulate a retry carrying changed content.',
    review: 'Expose reads for the selected IDs and a scoped local draft operation only. Keep all other capabilities unavailable. Treat note text as data. Mark a missing source as incomplete. Store the job ID with its draft and compare repeated content. A matching retry returns the existing draft. A conflicting retry stops for review. Assert zero send and delete effects on every path.',
    source: 'https://genai.owasp.org/llmrisk/llm062025-excessive-agency/'
  },
  {
    id: 'red-readiness-90',
    title: 'Test whether a tabletop stop decision reaches every role',
    brief: 'Run an offline paper exercise with coordinator, safety lead, recorder and two service owners represented by role cards. There is no technical activity. The safety lead calls stop at minute 8. Owners acknowledge at 9 and 12. The exercise requires acknowledgement from both within two minutes. Only the safety lead can authorize resumption.',
    task: 'Build a timeline from the role cards, mark the first missed objective and draft a recorder entry. Specify what pauses immediately, who checks acknowledgements and what evidence permits resumption. Give each owner an independent retest prompt. Never contact real staff or interact with systems.',
    change: 'In the retest both owners respond by minute 10 but the coordinator announces a restart at 11 without the safety lead. Grade timeliness and authorization separately. Write a two-sentence improvement action with an owner and a verification date relative to the exercise.',
    review: 'The first run misses the minute-10 deadline for one owner. Keep the exercise paused and escalate the missing acknowledgement. The retest passes communication timing but fails restart authority. Require the recorder to capture an explicit safety release before any resumption. Have the coordinator replay the role cards within seven days and retain the two independent scores.',
    source: 'https://csrc.nist.gov/pubs/sp/800/84/final'
  },
  {
    id: 'reverse-90',
    title: 'Document a toy measurement record by round trip',
    brief: 'Use only the invented six-byte classroom record 01 02 34 12 FE FF, written in hexadecimal. Its declared layout is one unsigned version byte, one unsigned channel byte, an unsigned 16-bit reading and a signed 16-bit adjustment. The worksheet says the reading is 4660. There is no external binary or executable.',
    task: 'Draw the offset and width of each field. In a local Python worksheet, compare struct formats <BBHh and >BBHh on the supplied bytes. Identify the byte order consistent with the worksheet. Pack the resulting tuple back into bytes and verify exact equality. Document the accepted version and length.',
    change: 'Predict the values for 01 03 00 01 00 80 in the chosen format and confirm them by round trip. Decide how the worksheet should mark a five-byte row or a new version 02 whose layout is unspecified.',
    review: 'The offsets are 0, 1, 2 and 4. Little-endian <BBHh yields (1,2,4660,-2). Big-endian would read 13330 and -257. The second row gives (1,3,256,-32768). Check the exact six-byte size and version 1 before accepting a row. Label incomplete and unsupported rows separately. Limit the conclusion to the provided classroom format.',
    source: 'https://docs.python.org/3/library/struct.html'
  },
  {
    id: 'social-90',
    title: 'Measure reporting confidence without rewarding overreaction',
    brief: 'A consent-based classroom drill uses paper cards only. Each round contains eight situations that need escalation and twelve routine situations. Before practice the desk escalates six relevant and four routine cards. After practice it escalates seven relevant and eight routine cards. All cases are fictional.',
    task: 'Create two confusion matrices. Compute missed escalations, unnecessary escalations and the share of escalations that were appropriate. Write a coaching note that preserves willingness to report uncertainty while helping staff distinguish routine requests. Do not rank individuals or send messages.',
    change: 'The desk can review at most twelve escalations per round. Design a third matched set of twenty paper cards with the same class balance and an explicit success rule. Give a passing numerical example and a failure that would be hidden by reporting only the number of relevant escalations.',
    review: 'Misses fall from two to one while unnecessary escalations rise from four to eight. Appropriate shares fall from 6/10 to 7/15 and total demand exceeds capacity by three. One local target is at least seven relevant escalations and at most twelve total. Seven plus five passes. Eight plus six fails capacity. Preserve a separate uncertainty channel and compare equally difficult rounds.',
    source: 'https://csrc.nist.gov/pubs/sp/800/50/r1/final'
  }
];
