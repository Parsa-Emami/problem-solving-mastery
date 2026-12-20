// Pure models run identically in the browser and the offline kit.
function model(id,title,task,inputs,compute) {
  return [id,{id,title,task,inputs,compute}];
}

export const models = new Map([
  model('appsec/7','Batch admission','Find the largest legal batch. Change the owner count without changing the cost.',
    [['Items',3,1,20],['Authorized items',3,0,20],['Cost',8,0,50]],
    (n,owned,cost) => [n <= 3 && owned === n && cost <= 8,'Need 1–3 items, all authorized, with total cost at most 8.']),
  model('identity/6','Session clock','Find which deadline expires first. Try activity at the idle boundary.',
    [['Session age in minutes',45,0,120],['Idle minutes',8,0,120]],
    (age,idle) => [idle <= age && age < 50 && idle < 10,idle > age ? 'Idle time exceeds session age.' :
      'Minutes left before expiry · '+Math.max(0,Math.min(50-age,10-idle))]),
  model('cloud/8','Failover capacity','Test 30% demand growth. Keep lag within the five-minute objective.',
    [['Demand',70,1,500],['Surviving capacity',80,0,500],['Replica lag in minutes',4,0,60]],
    (n,capacity,lag) => [capacity >= n && lag <= 5,'Capacity margin · '+(capacity-n)+' units. Lag margin · '+(5-lag)+' min.']),
  model('containers/5','Pod placement','Budget for a sidecar and one surge replica on an otherwise empty node with 2 cores and 2048 MiB.',
    [['Replicas',3,1,20],['CPU per Pod in m',450,1,4000],['MiB per Pod',500,1,4096]],
    (n,cpu,mem) => [n*cpu <= 2000 && n*mem <= 2048,'Remaining · '+(2000-n*cpu)+'m CPU and '+(2048-n*mem)+' MiB.']),
  model('supply/8','Quarantine window','Builder B was uncertain from 12:00 through 14:00 UTC inclusive. Vary the start and build time. A match means hold the artifact.',
    [['Start hour',12,0,14],['Build hour',13,0,23],['Build minute',15,0,59]],
    (start,h,m) => [h < start || h*60+m > 840,'Compared minute '+(h*60+m)+' with the inclusive interval '+start*60+'–840. Outside still needs normal verification.']),
  model('detection/5','Tune a detection','Reach at least 70% precision and 60% recall. Compare removing a false alarm with finding a missed case.',
    [['True positives',6,0,500],['False positives',2,0,500],['False negatives',4,0,500]],
    (tp,fp,fn) => {
      const rate = n => n ? (100*tp/n).toFixed(1)+'%' : 'no denominator';
      return [tp > 0 && 10*tp >= 7*(tp+fp) && 10*tp >= 6*(tp+fn),'Precision · '+rate(tp+fp)+' · Recall · '+rate(tp+fn)];
    }),
  model('response/6','Recovery clock','Aim for usable service within 30 minutes and a data gap of at most 10. Include the client retest.',
    [['Restore minutes',25,0,180],['Retest minutes',7,0,60],['Snapshot age at outage',8,0,180]],
    (copy,test,age) => [copy+test <= 30 && age <= 10,'Service disruption · '+(copy+test)+' min. Data gap · '+age+' min.']),
  model('patch/6','Canary review','Require at least 100 checks, at most 1% failures and zero integrity issues. Try both sides of the threshold.',
    [['Checks',100,1,10000],['Failed checks',1,0,10000],['Integrity issues',0,0,100]],
    (n,bad,issues) => [n >= 100 && 100*bad <= n && !issues,bad > n ? 'Failed checks exceed sample size.' :
      'Failure rate · '+(bad*100/n).toFixed(2)+'%. Allowed failures · '+Math.floor(n/100)+'.']),
  model('privacy/5','Retention preview','Use a synthetic record. Find the first eligible day. Set hold to 1 to suspend expiry. This model never deletes records.',
    [['Age in days',30,0,365],['Retention in days',30,1,365],['Hold flag',0,0,1]],
    (age,days,hold) => [age >= days && !hold,hold ? 'Retention suspended by hold.' : 'Days until eligibility · '+Math.max(0,days-age)]),
  model('agents/7','Reserve a tool budget','The task has three calls and 40 credits. Include pending reservations before dispatch.',
    [['Calls',3,1,20],['Cost per call',12,1,100],['Reserved credits',0,0,40]],
    (n,cost,held) => [n <= 3 && n*cost+held <= 40,'Remaining · '+(3-n)+' calls and '+(40-held-n*cost)+' credits.']),
  model('DEVOPS-02','Creation modes','Use octal digits only. Compare masks 022 and 077 on a new regular file without default ACLs. Target mode 0600.',
    [['Mask hundreds',0,0,7],['Mask tens',2,0,7],['Mask units',2,0,7]],
    (a,b,c) => {
      const mode = 0o666 & ~(a*64+b*8+c);
      return [mode === 0o600,'Result · 0'+mode.toString(8).padStart(3,'0')];
    }),
  model('DEVOPS-08','Size a subnet','Find the smallest conventional IPv4 subnet with enough host addresses. Reserve network and broadcast.',
    [['Prefix length',27,16,30],['Hosts',31,1,65534]],
    (prefix,n) => [2**(32-prefix)-2 >= n,'Usable addresses · '+(2**(32-prefix)-2)]),
  model('DEVOPS-19','Startup deadline','A probe starts at time zero and repeats periodically. Find the first successful probe at or before the deadline.',
    [['Ready after seconds',13,0,300],['Probe period',5,1,60],['Deadline',14,0,300]],
    (ready,period,deadline) => [Math.ceil(ready/period)*period <= deadline,'First success opportunity · '+Math.ceil(ready/period)*period+' s.']),
  model('DEVOPS-22','Pipeline critical path','Tests and lint run together before packaging. Fit the pipeline into a ten-minute window.',
    [['Tests in minutes',7,1,30],['Lint in minutes',4,1,30],['Package in minutes',3,1,30]],
    (test,lint,pack) => [Math.max(test,lint)+pack <= 10,'Elapsed · '+(Math.max(test,lint)+pack)+' min. Runner consumption · '+(test+lint+pack)+' min.']),
  model('DEVOPS-34','Rolling availability','Preserve at least four ready replicas. Starting Pods do not yet receive traffic.',
    [['Desired',6,1,100],['Unavailable from desired',2,0,100],['Extra ready replicas',0,0,100]],
    (n,lost,extra) => [lost <= n && n-lost+extra >= 4,lost > n ? 'Unavailable exceeds desired.' : 'Ready · '+(n-lost+extra)]),
  model('DEVOPS-41','Reconciliation delay','After drift, wait for a poll, apply and verify through a client. Keep total time within 90 seconds.',
    [['Wait in seconds',60,0,300],['Apply seconds',20,0,300],['Client check seconds',12,0,300]],
    (wait,apply,verify) => [wait+apply+verify <= 90,'Recovery time · '+(wait+apply+verify)+' s.']),
  model('DEVOPS-49','Error budget','Try 10 and 11 failed events. Change eligible volume while keeping the target constant.',
    [['Eligible events',10000,1,1000000],['Bad events',13,0,1000000],['Target per thousand',999,1,1000]],
    (total,bad,target) => {
      const allowed = Math.floor(total*(1000-target)/1000);
      return [bad <= allowed,bad > total ? 'Bad events exceed total.' : 'Allowed · '+allowed+' · Remaining · '+(allowed-bad)];
    }),
  model('DEVOPS-53','Cost crossover','A costs 120 plus 0.2 per unit. B costs 40 plus 0.6 per unit. Find the smallest demand where A costs no more than B.',
    [['Monthly units',150,0,5000],['Extra monthly cost for A',0,0,500]],
    (n,extra) => [1200+2*n+10*extra <= 400+6*n,'A · '+(120+0.2*n+extra).toFixed(2)+' · B · '+(40+0.6*n).toFixed(2)]),
  model('DEVOPS-58','Incident budget','Restore within 20 minutes including verification. Explore the tradeoff between diagnosis and rollback.',
    [['Diagnosis',9,0,60],['Repair',8,0,60],['Verification',4,1,60]],
    (a,b,c) => [a+b+c <= 20,'Time margin · '+(20-a-b-c)+' min.']),
]);

export function simulate(model,values) {
  if (values.length !== model.inputs.length || values.some((n,i) =>
    !Number.isInteger(n) || n < model.inputs[i][2] || n > model.inputs[i][3])) {
    return 'Use whole numbers within the displayed ranges.';
  }
  const [passes,detail] = model.compute(...values);
  return (passes ? 'Meets rule' : 'Outside rule')+' · '+detail;
}
