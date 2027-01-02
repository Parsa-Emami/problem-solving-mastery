// Each project joins five areas. Fixtures use only synthetic, bounded inputs.
export const projects={
  strategy:{
    title:'Choose a migration portfolio',
    keys:['mastery-24','craft','architecture','principal-90','interview-90'],
    problem:'Three teams want a shared platform. One team needs a fallback that does not depend on the new service. Spend the smallest reversible amount that can establish or refute the business case.',
    delivery:'Deliver a subset solver, a one-page investment decision, a boundary diagram and a recorded English defense. Compare cases 2 and 5. In case 5, reserve one day for rollback before solving. Record the runner outputs, the cost in modeled value and who can release the reserve. Compare against the independent adapter. Have a reviewer choose a different reserve and reproduce the decision. Record any actual adoption separately.',
    contract:'Input [budget,jobs]. Each row [days,value,requires] is a one-time job. IDs start at 1 in row order. Requirement 0 means no dependency, otherwise select the named earlier job too. Maximize total value within budget, then minimize effort, then choose the lexicographically smallest sorted ID list. Return [value,effort,IDs]. At most 12 jobs.',
    tests:[
      [[6,[[4,7,0],[3,5,0],[3,5,0]]],[10,6,[2,3]],'Taking the highest density first loses the compatible pair.'],
      [[7,[[3,1,0],[4,10,1],[4,9,0]]],[11,7,[1,2]],'The low-value prerequisite unlocks a more valuable pair.'],
      [[5,[[5,9,0],[4,9,0],[4,9,0]]],[9,4,[2]],'Less effort wins first, then the smaller ID.'],
      [[4,[[2,2,0],[2,4,1],[1,30,2],[4,7,0]]],[7,4,[4]],'The transitive chain costs five days. Job 3 cannot stand alone.'],
      [[6,[[3,1,0],[4,10,1],[4,9,0]]],[9,4,[3]],'Reserving one rollback day leaves six spendable days. Jobs 1 and 2 need seven together, so the independent adapter wins at two fewer points of modeled value.'],
    ],
    extension:'Add a risk reserve and mutual exclusion. Prove a tiny oracle correct before measuring a faster solver. State how an unknown dependency changes the investment decision.'
  },
  migration:{
    title:'Move a live ledger without losing history',
    keys:['design','archlab','backend','node','web300'],
    problem:'A tenant moves to a new writer. Corrections can arrive late, the old reader supports fewer types and the rollback window is closing. Matching row counts can conceal a missing event replaced by a duplicate. After logical replication, matching rows can also coexist with an unsafe next identity on the new writer.',
    delivery:'Deliver a local ledger, an ordered replay trace and a cutover record. Bound buffered work. Interrupt the relay after commit, resume it, then demonstrate that a late adjustment cannot result in two refunds.',
    contract:'Input [checkpoint,target,supportedTypes,rows]. Each row [sequence,type] is a delivered event. Replays always keep their type. Consider only checkpoint < sequence <= target. Return [largest contiguous received sequence,missing sequences,received sequences with unsupported types,cutover allowed bit]. Both lists are sorted and unique. Require complete receipt and compatibility. Sequence span at most 50.',
    tests:[
      [[5,9,[1,2],[[6,1],[8,2],[9,3],[6,1]]],[6,[7],[9],0],'A gap stops the prefix even when a later row exists. A separate incompatible type remains.'],
      [[5,9,[1,2,3],[[9,3],[7,2],[6,1],[8,1],[10,4]]],[9,[],[],1],'Reordering is harmless once complete. Ignore the next window.'],
      [[10,12,[2],[[10,1],[12,3],[11,2],[12,3]]],[12,[],[12],0],'A complete prefix does not guarantee rollback compatibility.'],
      [[8,8,[],[]],[8,[],[],1],'An empty interval is already covered.'],
    ],
    extension:'Keep the replay check and writer readiness separate. With replicated IDs 1–50 and a subscriber next ID of 43, hold cutover even if the output bit is 1. Prepare the sequence and demonstrate a new unique ID under the agreed writer fence. Change the publisher to PostgreSQL 18 and describe a manual sequence preparation path. Record the commands, a clean rerun and a peer observation.'
  },
  product:{
    title:'Deliver one accessible receipt',
    keys:['fullstack','stacklab','web200','appsec','privacy'],
    problem:'A browser retries checkout and receives replies after the active tenant changes. Support needs to reconcile the durable receipts without presenting another account’s information.',
    delivery:'Deliver a minimal browser flow, a ledger query and a keyboard recording. Show that retries do not duplicate effects, only the current view announces success and late private data is excluded from both the page and its cache.',
    contract:'Input [currentTenant,currentGeneration,replies]. Each reply [tenant,intent,generation,receipt] confirms a durable effect. Multiple replies for a (tenant,intent) pair share a receipt. Count unique effects across all tenants. Announce only the first matching reply for each current-tenant intent at the current generation. Return [effect count,receipt IDs announced in arrival order,zero-based ignored reply indexes].',
    tests:[
      [[1,3,[[1,4,1,40],[1,4,3,40],[1,4,3,40],[2,4,3,80]]],[2,[40],[0,2,3]],'A retry can supply the first visible result. Tenant 2 owns a separate effect.'],
      [[2,9,[[2,7,9,65],[2,8,9,66],[2,7,9,65]]],[2,[65,66],[2]],'Announcement identity includes intent.'],
      [[2,2,[[1,1,2,90],[2,1,1,91]]],[2,[],[0,1]],'No reply belongs to the active view. History still has two effects.'],
      [[1,2,[]],[0,[],[]],'Silence alone cannot establish that an operation failed.'],
    ],
    extension:'Introduce explicit rejection and an ambiguous timeout. Add reconciliation without treating unknown as cancelled. Test focus restoration when an error summary opens over a sticky footer.'
  },
  platform:{
    title:'Operate through a regional capacity loss',
    keys:['network','containers','devops-60','ops','cloudlab'],
    problem:'A platform deploys one new release as a zone becomes unavailable. Capacity, tail latency, rollback reserve and cost per successful request compete. Choose an admission ceiling and the first reversible intervention.',
    delivery:'Deliver a network timeline, a placement table, an admission decision, a rollback command for your local model and a unit-cost estimate. Reconcile platform metrics with completed customer requests and the slowest cohort.',
    contract:'Input [sharedLimit,zoneRates,queueLimit,initialQueue,seconds]. Each second [unavailableZone,arrivals] uses a zero-based zone or -1 for no loss. Serve up to the smaller of surviving and shared rates from waiting plus arriving work. Then drop any excess over the queue limit. Return [total served,final queue,total dropped,first zero-based second with a drop or -1].',
    tests:[
      [[10,[6,6],3,1,[[0,10],[0,8],[-1,5]]],[20,0,4,0],'Queue starts at one, loses two in each of the first two seconds and drains in the third.'],
      [[8,[10,7],2,0,[[-1,10],[-1,8]]],[16,2,0,-1],'A full buffer can be exactly on the boundary without a drop.'],
      [[12,[5],1,1,[[0,2],[-1,0]]],[1,0,2,0],'One zone lost can mean zero serving capacity.'],
      [[5,[4,4],0,0,[[-1,5],[1,5],[0,6]]],[13,0,3,1],'No waiting room means overload is immediately visible.'],
    ],
    extension:'Add retries with a bounded budget. Measure unique customer completions separately from attempts. Hold any change that meets throughput by silently increasing lost work.'
  },
  assurance:{
    title:'Trace a release through every installation',
    keys:['devsecops','supply','patch','cloud','ceh'],
    problem:'An emergency rebuild reused a version label. The release manager needs to know which installations received the tested artifact and which cases still require a human decision.',
    delivery:'Produce a release ledger, a current-runtime inventory, a recovery-role test, a restricted technical appendix and a short decision memo. Identify a person responsible for determining any external obligations. Use a fictional product only.',
    contract:'Input [requiredArtifact,fleet,tested,approved,observations]. Fleet contains unique installation IDs. Each observation [installation,activeArtifact] replaces any earlier row for that installation. Return [verified IDs,different active artifact IDs,unobserved IDs,release allowed bit] in ascending order. Verified here means exact active ID. Release additionally requires the required artifact in both tested and approved, with a nonempty fully verified fleet. Ignore other installations.',
    tests:[
      [[7,[1,2,3],[7],[7],[[1,7],[2,6],[1,5],[4,7]]],[[],[1,2],[3],0],'A late rollback invalidates a previous match. Missing evidence is a separate class.'],
      [[7,[2,1],[7],[6],[[1,7],[2,7]]],[[1,2],[],[],0],'Deployment identity matches but approval applies to a different build.'],
      [[8,[1,4],[7,8],[8],[[4,7],[1,8],[4,8]]],[[1,4],[],[],1],'The last observation for 4 closes the only remaining gap.'],
      [[7,[],[7],[7],[]],[[],[],[],0],'An empty inventory cannot establish a rollout.'],
    ],
    extension:'Add observation expiry and a late correction. Preserve what was knowable at the release decision and draft a revision-specific hold for the next shift.'
  },
  incident:{
    title:'Make a recovery decision with incomplete telemetry',
    keys:['soc200','th200','detection','ir200','response'],
    problem:'Two detectors disagree during recovery. The alert feed has duplicates and late records. An owner wants to close the incident and retire the old rule in the same meeting.',
    delivery:'Deliver an as-of timeline, a paired comparison, the set of lost critical cases, and two independent decisions on restoration and detector retirement. Explain the risk of incomplete labels and compare staffing with queue size.',
    contract:'Input [cutoff,critical,oldHits,newRows,businessCheck]. Critical IDs are unique. Each new row [ID,arrival] counts only through cutoff inclusive. BusinessCheck is the minute of the first verified recovery or -1. Return [unique new alerts by cutoff,lost critical IDs formerly found by oldHits,newly covered critical IDs,verified recovery by cutoff bit]. Lists sorted and unique. Absence of an earlier detector hit does not prove a true negative.',
    tests:[
      [[10,[1,2,3],[1,2],[[1,3],[1,4],[3,9],[2,11],[4,10]],12],[3,[2],[3],0],'Only IDs 1,3,4 arrived in time. Recovery is still unconfirmed.'],
      [[11,[1,2,3],[1,2],[[1,3],[1,4],[3,9],[2,11],[4,10]],11],[4,[],[3],1],'A late event changes coverage at minute 11. Keep the earlier report.'],
      [[6,[4,5],[4,4],[],-1],[0,[4],[],0],'Duplicates do not create multiple losses.'],
      [[6,[1,3],[1,3],[[3,2],[7,2]],5],[2,[1],[],1],'Verified service recovery can coexist with lost detector coverage.'],
    ],
    extension:'Vary the labels and backlog. Give separate precision bounds for unresolved events and preserve the original knowledge cutoff. Ask a second person to classify disputed cases.'
  },
  continuity:{
    title:'Restore a versioned access decision',
    keys:['reverse-90','exp301','identity','pen210','pen300'],
    problem:'A managed fleet reports an old authorization snapshot after a restart. Establish which devices are currently safe to use when the previous generation has expired. Use a small owned binary representation and synthetic records.',
    delivery:'Deliver a safe two-byte reader, a generation trace and a degraded-service decision. Show how a truncated observation, a valid but stale record and missing evidence lead to different responses. Record one shared dependency in the recovery path.',
    contract:'Input [generation,requiredIDs,observations]. An observation [ID,bytes,ready] replaces any earlier one in arrival order. Only exactly two bytes encode a generation, high byte first, with values from 0 to 255. An invalid or absent final record is unknown. A readable record qualifies only at the specified generation with ready=1. Return [qualified IDs,readable but unqualified IDs,unknown IDs] sorted for unique required IDs.',
    tests:[
      [[258,[1,2,3,4],[[1,[1,2],1],[2,[2,1],1],[3,[1],1]]],[[1],[2],[3,4]],'Swapping the bytes changes 258 to 513. A missing byte supplies no generation.'],
      [[9,[1,2],[[1,[0,9],1],[1,[0,8],1],[2,[0,9],0]]],[[],[1,2],[]],'One device regressed and the other lacks service readiness.'],
      [[0,[1,2],[[1,[0,0],1],[1,[],1],[2,[0,256],1]]],[[],[],[1,2]],'An invalid latest record cannot inherit the earlier success.'],
      [[65535,[3,3,1],[[1,[255,255],1],[3,[255,255],1],[4,[0,0],0]]],[[1,3],[],[]],'Check the upper boundary and ignore extra devices.'],
    ],
    extension:'Add a monotone sequence field and contrast a stale delivery with an actual restart. Document how you treat an invalid newest observation without silently reinstating old authority.'
  },
  evaluation:{
    title:'Price an AI-assisted engineering pilot',
    keys:['pen200','red-readiness-90','social-90','agents','ai300'],
    problem:'An assistant speeds up drafting but creates review work. A few completed tasks have inconsistent results across trials. Decide whether to expand, limit or stop a fictional pilot. All inputs are local observations. No external model is needed.',
    delivery:'Deliver a frozen task set, an authorization charter, two grader disagreements, an accessible manual path and a full cost estimate. Identify omitted populations and at least one decision a human must still own.',
    contract:'Input [fixedCost,capacityMinutes,trials]. A trial [task,correct,authorized,minutes,cost] uses binary flags and integer cost including labor. A task qualifies only if every observed trial for it is correct and authorized. Return [sorted qualifying IDs,total cost,review minutes,ceiling cost per qualifying task or -1 when none,expand bit]. Expansion in this toy policy requires every observed task to qualify, at least two distinct tasks and minutes within capacity.',
    tests:[
      [[6,20,[[1,1,1,4,3],[1,0,1,5,4],[2,1,1,4,5]]],[[2],18,13,18,0],'One failed trial invalidates task 1. Its cost still counts.'],
      [[5,10,[[4,1,1,5,3],[2,1,1,5,3]]],[[2,4],11,10,6,1],'Exactly at capacity is allowed. Round per-task cost upward.'],
      [[4,10,[[1,1,0,1,1],[2,0,1,2,3]]],[[],8,3,-1,0],'An unauthorized correct answer still fails. No qualified denominator exists.'],
      [[0,5,[[1,1,1,3,1],[2,1,1,3,1]]],[[1,2],2,6,1,0],'Accuracy alone cannot create a review slot.'],
    ],
    extension:'Require minimum observations per family and compare against an unaided baseline on matched work. Compute the effect of declined tasks and grade final state even when a summary says success.'
  }
};
export const projectFor=Object.fromEntries(Object.entries(projects).flatMap(([id,p])=>p.keys.map(k=>[k,id])));
