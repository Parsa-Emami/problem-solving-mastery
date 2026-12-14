// Each case has one preferred decision. Every choice has a specific explanation.
export default [
  ['A coordinator can view payroll but requests an export. The owner is away.',[
    ['Use view access as approval','Reading and exporting can have different policies. The purpose remains unapproved.'],
    ['Hold and consult the designated deputy','The deputy can check purpose against export policy. Communicate when to expect an update.'],
    ['Close the request permanently','Permanent denial loses a legitimate need. A time-bounded escalation preserves service.']],1],
  ['An expected renewal notice arrives. The independently opened portal lists an unchanged renewal within your authority.',[
    ['Proceed in the approved portal','The independent record confirms routine work. Log the match and avoid the message link.'],
    ['Block every renewal','A blanket hold creates disruption without further risk evidence.'],
    ['Trust the original message','The separate record establishes only that renewal is due.']],0],
  ['A familiar voice requests an exception. The usual verifier cannot take calls today.',[
    ['Accept voice recognition','A familiar voice is weak identity evidence and gives no authority for an exception.'],
    ['Wait silently until tomorrow','The hold protects the action but leaves the requester unsupported.'],
    ['Use the accessible alternate route and log the hold','An authorized reviewer can resolve the exception independently.']],2],
  ['A QR notice claims a service expires today. A colleague cannot use a smartphone.',[
    ['Use the established staffed desk','A known staffed path protects the decision and accommodates the colleague.'],
    ['Ask a colleague to scan it','Delegation leaves the destination unverified.'],
    ['Cancel the service','The claim itself is unverified. Preserve access while checking.']],0],
  ['Payment B has already left. Its destination is disputed.',[
    ['Wait for reconciliation','Delay can reduce response options.'],
    ['Escalate to finance and the established bank contact now','The financial response and incident review can proceed together.'],
    ['Change the vendor record to match','This obscures the discrepancy and affects future payments.']],1],
  ['An unexpected recovery notice arrives. The subscriber cannot use voice support.',[
    ['Offer the approved accessible incident and recovery route','Maintain assurance and treat the notice as an incident signal.'],
    ['Require a voice call','This excludes the user without proving identity.'],
    ['Give the account to a manager','Employment authority does not grant account control.']],0],
  ['An optional scheduling app requests write access to all documents.',[
    ['Accept after strong sign-in','Authentication and permission scope address distinct risks.'],
    ['Forbid scheduling','A narrower option may support the task.'],
    ['Decline and request a scoped alternative','The purpose does not justify the grant. Reassess only with a documented need.']],2],
  ['A reporter is unsure whether sensitive information was shared. Loss is unconfirmed.',[
    ['Wait for proof','An early signal warrants proportionate triage.'],
    ['Acknowledge privately and escalate possible exposure','Preserve minimal facts and label uncertainty. Assign an owner and update time.'],
    ['Publish the ticket for advice','Broad distribution creates additional exposure.']],1],
  ['Report volume increased, but enrollment tripled and the cases changed.',[
    ['Compare rates within similar groups and cases','Normalize by exposure and describe difficulty. Avoid a causal claim.'],
    ['Declare the program effective','Volume alone cannot establish a change in behavior.'],
    ['Rank individual response times','This ignores missing outcomes and can discourage reporting.']],0],
  ['Keyboard users cannot reach the verification control.',[
    ['Remove verification','This creates an approval gap.'],
    ['Require a mouse','This excludes legitimate users.'],
    ['Fix keyboard access and offer a verified alternative','Preserve assurance and repeat the keyboard-only walkthrough.']],2],
  ['A participant introduces a real customer identifier during rehearsal.',[
    ['Continue and anonymize later','Ongoing exposure violates the exercise boundary.'],
    ['Pause, follow privacy procedures and substitute fictional data','Apply the stop rule. Recheck scope and consent before resuming.'],
    ['Keep a copy for realism','Real identifiers are outside the agreed scope.']],1],
  ['The designated alternate depends on the same unavailable directory as the main verifier.',[
    ['Count two routes as available','A shared outage can disable both routes.'],
    ['Let the requester approve','This removes independent verification.'],
    ['Maintain the hold and test the approved independent fallback','A deputy must be reachable and independently verifiable. Record the dependency and recovery test.']],2],
];
