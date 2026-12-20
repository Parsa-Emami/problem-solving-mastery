// Each changed requirement is a second oral problem. Keep the comparison folded until after the defense.
export const reviews={
  'architecture/10':[
    'The product owner wants receipts to scale separately next month. Which decision can wait? Give a two-minute answer, then draw what is running today.',
    'Trace POST through web.php to ReserveSeats and one database transaction. The row for delivery is durable at commit. The exercise invokes the handler directly. A separate worker deployment can wait until queue age, volume or ownership justifies it. Mark that worker as proposed. Keep delivery behind an interface and demonstrate replay before moving it.',
    'Add a direct HTTP to SQL dependency to the proposed graph. It breaks the rule even without a cycle. Describe a test that would catch the same drift in actual source imports.',
  ],
  'architecture/20':[
    'Delivery must now finish within 60 seconds. The external provider may accept a request just before the worker loses its connection. What can the application promise?',
    'The outbox makes the intent durable alongside the booking. It cannot make the provider available or prove what the provider accepted. Record the operation ID, delivery attempt and oldest pending age. Use provider deduplication or reconcile an ambiguous result before sending again. Agree on a target and escalation path for late messages.',
    'Show the difference between the local repeated-handler test and an external provider losing its acknowledgement. Name the missing integration test and its pass condition.',
  ],
  'architecture/30':[
    'A flash sale concentrates writes on one organization. A second region is available. Give the shortest safe sequence for moving ownership.',
    'Start with one writer per pool. Stop new writes for the affected key, drain active work, verify the transferred state and operation history, fence the old owner and then admit traffic on the new one. A stale route must fail closed. Reversing ownership requires another controlled handover.',
    'Draw the interval when a stale writer could still commit. Require evidence of fencing before resuming. Cite a latency or lock-wait observation that would make the extra complexity worthwhile.',
  ],
  'design/10':[
    'Keep the 120/s burst for 60 seconds and 60/s after it. First lose one of four workers. Then lose a second. Each serves 40/s. Storage serves 90/s. Compute both drain times.',
    'Three workers can serve 120/s and storage caps throughput at 90/s. The queue reaches 1,800 and drains in 60 seconds. Two workers cap throughput at 80/s. The backlog reaches 2,400 and the 20/s spare capacity drains it in 120 seconds. With only one worker the queue keeps growing after the burst.',
    'Change the after-burst arrival rate to 80/s. Show why two workers cannot clear existing work. Label rates as inputs to a deterministic model.',
  ],
  'design/20':[
    'A readiness probe is green and submissions still return 503. The outage began at 10:00, detection at 10:04, mitigation at 10:09 and a verified purchase at 10:12. Explain the incident timeline.',
    'Detection took four minutes. Five minutes elapsed from detection to mitigation and three more to verified recovery. The customer-visible window was twelve minutes under these assumptions. Compare a fresh write and its persisted receipt with the health signal. Check the lab.reserve.hold marker in the teaching log.',
    'If the latest replica has missing operation records, explain why reopening writes could repeat a completed operation. Give the integrity check needed before traffic returns.',
  ],
  'design/30':[
    'Assume a revised budget allows two workers. The measured database ceiling falls to 70/s. Can the 120/s burst drain within two minutes while 60/s continues?',
    'At 70/s the deficit is 50/s. A minute adds 3,000 requests. With 10/s spare the drain takes 300 seconds. For a two-minute drain at that service rate, backlog must stay at or below 1,200. Admit at most 90/s during the minute, or change service capacity. Define the user experience for the other 30/s.',
    'Run the changed numbers in the model and explain how a retried refusal can invalidate the offered-load estimate. Include one measured signal for cost and one for user impact.',
  ],
  'fullstack/10':[
    'A user reserves three of five seats. After reloading they request four, then change the input to one. State the visible result and persisted count after every action.',
    'The first request creates a receipt and leaves two seats. Four exceeds capacity and returns NO_CAPACITY with an editable form. No new reservation is stored. The corrected one-seat intent uses a fresh key and leaves one seat. Two reservations account for four seats.',
    'Demonstrate the corrected input with the keyboard. Point to the scoped query that prevents the second organization from reading the receipt even if the owner number is the same.',
  ],
  'fullstack/20':[
    'The request times out after the database commits. The remaining capacity is zero. How must this differ from a confirmed capacity refusal?',
    'Keep the original operation and unchanged units on retry. The server resolves a replay before applying the empty-pool rule and returns the existing receipt. A confirmed refusal allows a new intent. An operation reused with changed units is a conflict requiring reconciliation.',
    'Show the request keys and persisted counts. The teaching 503 happens before the write. Use the database replay test to support the separate post-commit claim, and explain how to simulate a lost response in a browser test.',
  ],
  'fullstack/30':[
    'A new organization starts with two seats. Two people request two each. The winning browser loses its response. Present one automated acceptance test and one accessible recovery flow.',
    'Seed a fresh pool and coordinate two requests with distinct owners. Require one creation, one refusal, zero remaining and one outbox row. Replaying the winner must return the same receipt. A readable status should distinguish uncertainty from refusal and expose a keyboard-operable retry using the original key.',
    'Trace one negative case from the UI to the stored row. State what a reload currently loses, how a scoped lookup would recover it and how to prevent stale state when membership changes.',
  ],
};
