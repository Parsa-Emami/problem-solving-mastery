// All records below are synthetic. The tables model decisions, not vendor APIs.
export const enterpriseSources = {
  eDmarc: ['IETF · RFC 9989 (DMARC)', 'https://www.rfc-editor.org/rfc/rfc9989.html', 'Read section 4.4. Give each mechanism a column and record the identity it authenticates. Compare strict alignment with organizational-domain alignment.'],
  eForward: ['IETF · RFC 7960 (Indirect email flows)', 'https://www.rfc-editor.org/rfc/rfc7960.html', 'Compare forwarding with mailing lists. Explain how changes by an intermediary affect authentication.'],
  eFlow: ['Proofpoint Essentials · Mail flow', 'https://help.proofpoint.com/Essentials/Support/Support_Knowledge_Base/Email_Security/KB_Understanding_Mail_Flow_with_Proofpoint_Essentials', 'Compare inbound and outbound processing. For each stage, note the product license and configuration details needed to interpret it.'],
  eTriage: ['Proofpoint Essentials · False positives and negatives', 'https://help.proofpoint.com/Essentials/Support/Support_Knowledge_Base/Email_Security/KB%3A_How_to_Report_a_False_Positive_or_False_Negative', 'Compare the two error types and review what access a vendor may receive to message content. Keep the report local for this exercise.'],
  eProofpoint: ['Proofpoint Cybersecurity Academy · Technical training', 'https://www.proofpoint.com/us/cybersecurityacademy/technical-training', 'Compare the administrator syllabus with the duties of the support team. Check customer or partner eligibility for academy access.'],
  eXplore: ['IBM Z Xplore · Fundamentals & Extended', 'https://www.ibm.com/products/z/resources/zxplore', 'For extra practice, begin with data sets and JCL, then move to TSO/ISPF and Db2 in the free exercises.'],
  eAcf: ['Broadcom · ACF2', 'https://www.broadcom.com/products/mainframe/security/acf2', 'Review the scope of access management and version dependencies. Identify which report to request from the local administrator for a data set review.'],
  eTop: ['Broadcom · Top Secret', 'https://www.broadcom.com/products/mainframe/security/top-secret', 'Review permission management and the product documentation. Record direct account rights and profile-derived rights separately.'],
  eRacf: ['IBM · RACF', 'https://www.ibm.com/products/resource-access-control-facility', 'Review how the product enforces and logs decisions. Specify the evidence needed for a denied request.'],
  eJob: ['IBM z/OS · Job submission and output', 'https://www.ibm.com/docs/en/zos/3.1.0?topic=processing-customizing-how-users-submit-jobs-process-output', 'In the RACF example, identify which tasks involve JESJOBS and which involve JESSPOOL.'],
  eDb: ['IBM Db2 13 · Table and view privileges', 'https://www.ibm.com/docs/en/db2-for-zos/13.0.0?topic=privileges-explicit-table-view', 'Distinguish permission to read a view from permission to change its underlying table.'],
  eIms: ['IBM IMS · Resource access security', 'https://www.ibm.com/docs/en/ims/15.6.0?topic=resources-securing-dependent-regions-using-resource-access-security', 'For application access to a transaction, distinguish the execution region identity from the end user ID.'],
  eControl: ['NIST SP 800-53 Rev. 5 · Security and privacy controls', 'https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final', 'Look for termination evidence in AC-2 and PS-4 and change and recovery evidence in CM-3 and CP-10. Record local implementation conditions separately.'],
  eCert: ['NIST SP 1800-16 · TLS server certificate management', 'https://csrc.nist.gov/pubs/sp/1800/16/final', 'Use the server certificate guide to identify inventory fields, ownership, renewal deadlines and post-installation checks.']
};

export const enterprise = [
  {
    id: 'mail', title: 'Trace an email from sender to corporate mailbox', term: 'Email flow · SPF, DKIM & DMARC',
    objective: 'Identify the authenticated identity at each hop and its relationship to the visible sender domain.',
    lesson: [
      'Sketch the route of a purchase receipt from the store app through the sending service and receiving gateway to the mailbox. At each handoff, retain the time, local queue ID and result for that recipient. Gateway acceptance confirms arrival at that stage. Mailbox delivery and the user seeing the message each require separate evidence. Take authentication results from the trusted receiver.',
      'For the ordinary messages in this exercise, SPF checks whether the sending server is authorized for the SMTP envelope sender domain. For DKIM, record the signature verification result and signing domain. DMARC compares these identities with the From header domain. One passing, aligned mechanism suffices. Strict alignment requires identical domains. Relaxed alignment uses a common organizational domain determined by the standard. The receipt content and final filter decision still need separate checks.',
      'Forwarding may change the delivering server and affect SPF. When the signed content survives, a valid aligned DKIM signature can still suffice. A mailing list footer can change that result too. Preserve separate results from the first and final receivers and verify the chain of intermediaries with trusted records.'
    ],
    example: 'The From domain is store.example. SPF passes for relay.example and DKIM validates for store.example. Under strict alignment, DKIM alone aligns and DMARC passes. If a second receiver sees only a passing SPF result for relay.example, no aligned pass remains.',
    fixture: `From domain = iris.example  |  strict SPF and DKIM alignment
# trusted receiver summaries, one valid From, policy available
id  route       MAIL FROM domain   SPF    DKIM d=          DKIM
A   direct      iris.example       pass   vendor.example   fail
B   platform    vendor.example     pass   vendor.example   pass
C   forwarded   iris.example       fail   iris.example     pass
D   list        list.example       pass   iris.example     fail
E   receipts    b.iris.example     pass   -                none
# For relaxed SPF in E, both organizational domains = iris.example`,
    steps: [
      'For each row, record whether each check passed, then whether the authenticated domain aligned. A result of none supplies no valid signature for the decision.',
      'Compute DMARC outcomes for all five rows. Change only row E to relaxed SPF alignment and explain the new result using the given organizational domain.',
      'Sketch possible delivery paths for C and D. For each hypothesis, identify an intermediary event or trusted first and last receiver reports that would confirm it. Leave message content safety undecided.'
    ],
    evidence: 'Provide a five-row matrix with two passes under strict alignment and one more after changing E. Include two testable hypotheses about intermediaries.',
    transfer: 'If two valid DKIM signatures have different domains, how would you identify which contributed to the DMARC outcome for the From domain?',
    question: 'A gateway records a DMARC pass, but the user cannot find the message. What should you check?',
    options: ['Treat the domain check as proof that the user saw the message.', 'Conclude that sender authentication caused the delay.', 'Compare the queue record, filter verdict and destination response for that recipient and time window.'],
    correct: 2,
    why: 'Domain authentication is one stage of receipt. Following each recipient through subsequent events distinguishes quarantine, transfer queue delays and destination problems.',
    sources: ['eDmarc', 'eForward', 'eFlow']
  },
  {
    id: 'trace', title: 'Investigate false quarantines and test a rule change', term: 'Proofpoint · Message trace & triage',
    objective: 'Turn a report of a missing receipt into a traceable decision, an approved pilot and a rollback criterion.',
    lesson: [
      'Start with the approximate time and time zone, direction, recipient and trace ID. Sort message search events for one recipient by time. Record the policy name, reason and latest status for each stage. If records are absent, check clock differences, query scope and retention limits. The Proofpoint Essentials article describes one product. Use documentation for your own environment to confirm field names, processing order and available features.',
      'A legitimate message blocked in error is a false positive. Delivery of a prohibited message is a false negative. Obtain labels from an independent review and keep unresolved cases separate. Divide false positives by all reviewed legitimate messages. Divide false negatives by all reviewed prohibited messages. Measure verdict time separately from delivery time when analyzing delays.',
      'Replay the proposed change on labeled data. Before the pilot, name its scope, approver, stop threshold and rollback version. For escalation, summarize times, decision codes, impact and test results. Sending a real message to support may expose its contents to the vendor and requires the appropriate organizational permission. Use only the synthetic table here.'
    ],
    example: 'Two of 40 legitimate messages were incorrectly quarantined, a 5% false positive rate. Keep three unlabeled cases separate. If a new policy fixes both errors but delivers one prohibited message, it violates the zero-delivery rule for prohibited messages. Stop the rollout.',
    fixture: `# Simulated trace. Times are seconds after receipt. All other checks complete.
id  cohort  independentLabel  verdict@second  oldAction   rule
M1  A       good              clean@4         deliver     R1
M2  A       good              clean@75        quarantine  R2
M3  A       bad               block@2         quarantine  R3
M4  A       unknown           pending         hold        R2
M5  B       good              clean@60        quarantine  R2
M6  B       bad               block@7         quarantine  R3
# Candidate R2 only: wait up to 90s, refer unresolved, keep confirmed blocks`,
    steps: [
      'Build timelines for M2 and M4. Distinguish the reason for the hold from the time of the verdict. Compute both baseline error rates and count unresolved cases.',
      'Assume the change owner approved a pilot for cohort A only. Replay the proposal and report the new status and difference for all six rows. Stop if any prohibited or unresolved message is delivered.',
      'Escalate M4 to the shift lead at second 90 with minimal evidence. Restore the previous version on the same table and compare decisions. Leave all real messages untouched.'
    ],
    evidence: 'Provide six decisions, one escalation record and a rollback report. Across the sample, false positives fall from 2/3 to 1/3. No prohibited or unresolved message is delivered. Cohort B stays unchanged.',
    transfer: 'Finance says a late receipt costs as much as a missing one. Which latency metric and minimum sample size would you use to compare policies?',
    question: 'The destination reports a temporary transfer delay. The filter issued no hold. What should you do?',
    options: ['Inspect the transfer queue and subsequent destination response. Escalate to the delivery owner if the deadline passes.', 'Count it as a filter false positive.', 'Use gateway acceptance as the time the user saw the receipt without checking destination evidence.'],
    correct: 0,
    why: 'The evidence points to the transfer stage. Classifying this as a filter error distorts performance metrics and sends the case to the wrong team.',
    sources: ['eFlow', 'eTriage', 'eProofpoint']
  },
  {
    id: 'mainframe', title: 'Identify effective permissions in batch jobs and data systems', term: 'z/OS · ACF2, RACF & Top Secret',
    objective: 'Determine the identity, action and resource required at each layer to run a business report.',
    lesson: [
      'On z/OS an application can request a security decision through SAF. Before interpreting a report, identify the active security manager and local configuration. For RACF, examine the resource profile, class and account or group access. For ACF2, examine the Logonid record, UID and data set or resource rules. For Top Secret, look for ACIDs, resource ownership and permissions assigned directly or via profiles. Compare effective authority even when account names match across environments.',
      'TSO/E provides an interactive work environment. JCL describes batch steps, inputs and outputs. Reading the file containing the job description, submitting to JES, reading an input data set at runtime and viewing spooled output are four separate decisions. A RACF installation may use JESJOBS for job operations and JESSPOOL for output. Confirm the effective identity for each stage from its records.',
      'In Db2 check permission to read a view separately from authority to change a base table. Depending on IMS configuration, a user invoking a transaction and a program using resources in an execution region may face distinct checks. Here the business need covers running a report and reading its summary. Ask each owner to justify any additional access individually.'
    ],
    example: 'An analyst requests a report through TSO. The scheduler uses identity B7 to read the input and prepare a summary. The analyst can read only the summary. If B7 lacks input access, granting access to the human account leaves the runtime problem unresolved and exposes more data.',
    fixture: `# Normalized policy report, not native product syntax
actor   layer     action    object            approved  effective
H2      TSO       login     interactive       yes       yes
H2      JES       submit    SUMMARY           yes       yes
RUN7    DATASET   read      INPUT.Q1          yes       no
H2      SPOOL     read      RUN7.raw          no        yes
RUN7    Db2       select    SUMMARY_VIEW      yes       yes
H2      Db2       update    PAY_TABLE         no        no
H2      IMS       invoke    LOOKUP            yes       yes
REG3    IMS       use       LOOKUP            yes       no`,
    steps: [
      'Separate human, job execution and region identities. Classify each row by comparing approved need with effective authority. Use match, excess or missing.',
      'For each of three discrepancies record the layer, review owner and evidence needed after the fix. Verify that fixing input access for the job keeps raw data hidden from the human account.',
      'For one discrepancy prepare separate RACF, ACF2 and Top Secret review sheets. Identify the relevant record or rule type and one question for each administrator. Use paper records only.'
    ],
    evidence: 'Provide an eight-row matrix with five matches, two missing permissions and one excess grant. Include a successful execution test and a denial test for raw output.',
    transfer: 'Suppose H2 has a separate right to read the spooled summary. Which permission would you revoke and which would you add if the summary moved to a dedicated data set?',
    question: 'Submission succeeds, but the job stops while reading its input. Where should you begin?',
    options: ['Check whether the user can view raw output.', 'Match the actual runtime identity, data set name and read decision at that step.', 'Assume submission proves all job permissions are valid.'],
    correct: 1,
    why: 'JES submission and reading an input at runtime are independent decisions. The execution identity and exact resource guide the investigation. Validate any change against approved need.',
    sources: ['eXplore', 'eRacf', 'eAcf', 'eTop', 'eJob', 'eDb', 'eIms']
  },
  {
    id: 'recert', title: 'Recertify access and verify recovery after an upgrade', term: 'Access recertification & recovery',
    objective: 'After an employee leaves and a system upgrade takes place, prove that only valid grants and expected certificates remain active.',
    lesson: [
      'This organization requires a request signed by an authorized agency representative and approval from the resource owner. Record the representative’s scope, account, resource, action, reason and expiry with the request ID. At review time, compare direct and inherited access against that approval. Assign an independent reviewer to check the work of the person who applies the change.',
      'When employment ends, disable the individual account, sessions and personal credentials within the approved scope. Transfer scheduled jobs and service certificate ownership to a new owner. Inventory each certificate’s dependencies, expiry, deployment locations and renewal owner. After renewal verify the certificate presented by every serving node. Keep keys and private material out of the report.',
      'Before upgrading, prepare a versioned rule set, confirm the restore procedure is compatible and have a tested backup with a log of subsequent changes. In isolation, reconstruct the latest approved state. Compare effective decisions for each identity and action with the current reference. Preserve subsequent revocations and valid certificate renewals even during rollback. Present recovery time and unresolved differences to an independent reviewer.'
    ],
    example: 'A snapshot taken at 08:00 predates a revocation at 09:00. At 10:00 a restore without the change log revives an extra grant. Replay the revocation and test the group path to confirm denial both directly and through inheritance. Record readiness only after verifying these results.',
    fixture: `# Day 20. Expiry day is exclusive. Both approvals are required.
grant  actor  resource   agency  owner  until  snapshot@08
G1     H1     SUMMARY    yes     yes    40     allow
G2     H2     REVIEW     yes     no     35     allow
G3     H3     ARCHIVE    yes     yes    20     allow
G4     H4     REPORT     yes     yes    30     allow
09:00  H1 employment ends, H1 also inherits SUMMARY via group
09:10  service certificate C2 replaces C1 on approved nodes N1,N2
10:00  upgrade rehearsal restores snapshot. N1 shows C2, N2 shows C1
10:08  grants reconciled. 10:16 both nodes show C2 and review passes
target: service ready within 15 min of restore start`,
    steps: [
      'Determine the current status of each grant. Revoke departures and expired grants, suspend incomplete approvals and retain valid grants. Include the H1 group path in your test.',
      'Restore the 08:00 snapshot into an empty table. Apply later events in order. For each change record the grant ID, reason, previous and new status, operator and independent reviewer.',
      'Compare both nodes at the start of recovery and 16 minutes later. Measure readiness from the start. If the target was missed, record a plausible reason for the delay and an acceptance criterion for the next rehearsal.'
    ],
    evidence: 'Show two revocations, one suspension and one retained grant. Verify denial for both H1 paths and matching certificates on both nodes. Final verification takes 16 minutes, one minute over target.',
    transfer: 'An agency representative can approve reads only. How would you return a write request for fresh approval while keeping the decision trail?',
    question: 'After recovery the rule count matches the approved version, but the report omits a group membership revocation. What should you do?',
    options: ['Accept the recovery based on the matching count.', 'Assume all access remains valid until the next quarterly review.', 'Pause acceptance, reconcile the revocation log and verify effective access with a second reviewer.'],
    correct: 2,
    why: 'Equal rule counts cannot establish current membership or validity. Show that the departed identity has no remaining path to the resource.',
    sources: ['eControl', 'eCert', 'eRacf']
  }
];
