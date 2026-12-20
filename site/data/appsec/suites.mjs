import { validSettings } from './settings.mjs';
import { controls,policies } from './policies.mjs';
export { validSettings };

const session = {tenant:'A',subject:'A7',active:true};
const deny = status => ({status});
const sample = (label,input,expected,why) => ({label,input,expected,why});
const option = (label,...choices) => ({label,choices});
const suite = (name,goal,options,reference,cases) => ({name,goal,options,reference,cases});

const quote = (cart={},active=true) => ({
  session:{...session,active},catalog:{version:4,cents:350},
  cart:{qty:2,version:4,claimedCents:15,...cart},
});
const open = {id:'o1',tenant:'A',owner:'A7',active:true,cents:700,internal:'review'};
const publicOrder = {id:'o1',cents:700};
const list = (orders,limit=1,active=true) => ({session:{...session,active},orders,limit});
const visible = {status:200,total:1,items:[publicOrder]};
const empty = {status:200,total:0,items:[]};
const input = (body,type='application/json') => ({type,body});
const refund = (actor={},state='pending',version=3) => ({
  actor:{id:'M2',role:'manager',active:true,tenant:'A',...actor},
  refund:{tenant:'A',requester:'M1',state,version},expectedVersion:3,
});
const retry = (cart={},actor={},key='k9') => ({
  session:{...session,...actor},key,cart:{sku:'book',qty:2,...cart},
  prior:[{tenant:'A',owner:'A7',key:'k9',cart:{sku:'book',qty:2},receipt:'r17'}],
});
const created = {status:201,writes:1};
const fault = (sink=true,kind='storage') => ({id:'r17',kind,internal:'DEMO-PRIVATE',sink});
const error = {status:503,code:'ORDER_UNAVAILABLE',id:'r17'};
const batch = (costs,unowned=-1,destination='reports') => ({
  destination,items:costs.map((cost,i) => ({cost,owned:i !== unowned})),
});
const candidate = (overrides={}) => ({
  revision:'B',evidence:controls.map(name => ({name,revision:'B',result:'pass'})),
  rollback:true,openBlocker:false,...overrides,
});
const hold = (...missing) => ({decision:'hold',missing});

export const suites = [
  suite('Price a quote','Return a quote only for an active session and current catalog version. Compute the full total in cents.',[
    option('Session requirement','Presence alone','Active session','Refuse all sessions'),
    option('Amount source','Claimed subtotal','Catalog price × quantity','One unit price'),
    option('Catalog revision','Require exact match','Always request a refresh','Allow old versions'),
  ],[1,1,0],[
    sample('Two books',quote(),{status:200,tenant:'A',owner:'A7',cents:700},'Two units at 350 cents cost 700 cents. The client field is informational.'),
    sample('Five books',quote({qty:5}),{status:200,tenant:'A',owner:'A7',cents:1750},'The upper boundary still uses the catalog.'),
    sample('Inactive session',quote({},false),deny(401),'A session record may remain after expiry.'),
    sample('Earlier price',quote({version:3}),deny(409),'Present the current price for confirmation before making a new quote.'),
    sample('Empty cart',quote({qty:0}),deny(422),'Reject a zero quantity before computing a total.'),
  ]),
  suite('Return a private list','Expose only active orders belonging to the signed-in tenant and owner. Count eligible rows, then take a page.',[
    option('Visibility','Tenant only','Tenant and owner','Tenant, owner and active'),
    option('Page and count','Filter before both','Page before filtering','Count the full table'),
    option('Response fields','ID, cents and review note','ID and cents','ID alone'),
  ],[2,0,1],[
    sample('Visible item',list([open]),visible,'The client needs the price. The review note is private.'),
    sample('Different owner',list([{...open,owner:'A8'}]),empty,'A shared tenant does not make an order public.'),
    sample('Archived order',list([{...open,active:false}]),empty,'Archived items are out of scope for this route.'),
    sample('Another tenant first',list([{...open,id:'b2',tenant:'B'},open]),visible,'Filtering after a limit can produce an empty page despite a visible order.'),
    sample('Two accessible orders',list([open,{...open,id:'o2'}]),{...visible,total:2},'Total describes all eligible items before the page limit.'),
    sample('Expired reader',list([open],1,false),deny(401),'Require a current identity even for an empty list.'),
  ]),
  suite('Admit an update','Accept exactly one JSON field named qty with an integer value from one through five. The adapter has normalized the media type.',[
    option('Request format','Refuse every type','Accept any format','JSON only'),
    option('Body schema','Only qty','Ignore other keys','Require qty and label'),
    option('Quantity rule','Convert before checking','Integer 1–5 inclusive','Integer 1–4 inclusive'),
  ],[2,0,1],[
    sample('Lower boundary',input({qty:1}),{status:200,qty:1},'One is a valid quantity.'),
    sample('Upper boundary',input({qty:5}),{status:200,qty:5},'Five is included.'),
    sample('String value',input({qty:'3'}),deny(422),'Do not silently change the type of the input.'),
    sample('Boolean',input({qty:true}),deny(422),'A boolean is distinct from a JSON number.'),
    sample('Unexpected property',input({qty:1,paid:true}),deny(422),'Payment state has a different writer. Reject the whole update.'),
    sample('Wrong format',input({qty:2},'text/plain'),deny(415),'The declared media type is outside this contract.'),
    sample('Out of range',input({qty:6}),deny(422),'The business limit is independent of numeric syntax.'),
    sample('No value',input(null),deny(422),'Require an object with a quantity.'),
  ]),
  suite('Review a refund','An active manager in the same tenant must be distinct from the requester. Commit exactly one pending transition at the expected version.',[
    option('Eligible reviewers','Managers','Support only','Every member'),
    option('Reviewer independence','Suspend all approvals','Allow the requester','Require a different person'),
    option('Transition guard','Pending only','Pending and same version','Freeze all transitions'),
  ],[0,2,1],[
    sample('Independent manager',refund(),{status:200,state:'approved',version:4,reviewer:'M2'},'Record the reviewer and advance the version once.'),
    sample('Same requester',refund({id:'M1'}),deny(403),'A valid role cannot override separation of duties.'),
    sample('Role changed',refund({role:'support'}),deny(403),'Use current rights when committing the transition.'),
    sample('Different tenant',refund({tenant:'B'}),deny(404),'The lab treats an out-of-scope resource as unavailable.'),
    sample('Old review screen',refund({},'pending',4),deny(409),'A fresh review is needed after a version change.'),
    sample('Already decided',refund({},'approved'),deny(409),'An old approval cannot advance state twice.'),
    sample('Session ended',refund({active:false}),deny(401),'Re-check identity at dispatch.'),
  ]),
  suite('Reconcile a lost reply','Reuse a receipt only for the same tenant, buyer, operation key and payload. New operations write once. Conflicting retries write nothing.',[
    option('Operation identity','Key only','Tenant, buyer and key','Buyer and key'),
    option('Payload comparison','SKU and quantity','Reject all repeats','SKU alone'),
    option('Exact replay','Return saved receipt','Write again','Report conflict'),
  ],[1,0,0],[
    sample('Response lost',retry(),{status:200,receipt:'r17',writes:0},'The durable receipt is reused without another operation.'),
    sample('Quantity changed',retry({qty:3}),deny(409),'The existing key cannot name a different payload.'),
    sample('Item changed',retry({sku:'lamp'}),deny(409),'The item identity belongs to the canonical input.'),
    sample('Different user',retry({},{subject:'A8'}),created,'A different user has an independent operation namespace.'),
    sample('Different tenant',retry({},{tenant:'B'}),created,'Buyer identifiers can repeat across tenants.'),
    sample('Different key',retry({}, {},'k10'),created,'Equal cart contents can represent a new purchase.'),
    sample('Revoked session',retry({},{active:false}),deny(401),'Replays require authorization too.'),
  ]),
  suite('Split public errors and audit data','Keep only status, code and request ID public. Emit a minimal internal event. Count dropped events separately in the private result.',[
    option('Public response','Code without request ID','Include raw failure','Code and request ID'),
    option('Audit fields','ID and category','Include full details','Skip events'),
    option('Unavailable sink','Replace client error','Keep response and count loss','Silently discard'),
  ],[2,0,1],[
    sample('Storage unavailable',fault(),{...error,event:{id:'r17',kind:'storage'}},'Support can correlate a request without seeing internal details.'),
    sample('Cache unavailable',fault(true,'cache'),{...error,event:{id:'r17',kind:'cache'}},'Use the same client contract and distinguish causes internally.'),
    sample('Audit outage',fault(false),{...error,event:null,missingEvents:1},'The counter belongs to the service. Keep it out of the response.'),
    sample('New request',{...fault(),id:'r28'},{...error,id:'r28',event:{id:'r28',kind:'storage'}},'Correlate by the actual request rather than a constant.'),
  ]),
  suite('Schedule an export','Allow 1–3 owned items, at most eight work units and a registered destination named reports. Reject the entire batch on any failure.',[
    option('Destination','No destinations','Only reports','Every label'),
    option('Item check','At least one owned','No ownership check','Every item owned'),
    option('Maximum work units','8','7','12'),
  ],[1,2,0],[
    sample('At limit',batch([3,2,3]),{status:200,queued:3,cost:8},'The limit includes eight.'),
    sample('Too much work',batch([4,5]),deny(422),'Two items can already exceed the work budget.'),
    sample('Too many rows',batch([1,1,1,1]),deny(422),'Batch cardinality and work budget are independent.'),
    sample('Mixed ownership',batch([2,2],1),deny(403),'Do not queue a partial result.'),
    sample('Unregistered label',batch([1],-1,'archive'),deny(403),'The label must resolve within the approved destination registry.'),
    sample('Empty selection',batch([]),deny(422),'There is no work to authorize.'),
  ]),
  suite('Sign off a candidate','Require all seven passing controls on the target revision, no conflicting results, no open blocker and a tested rollback.',[
    option('Required evidence','First three controls','All seven controls','Seven plus an optional test'),
    option('Revision policy','Any pass on this revision','Any historical pass','All matching results pass'),
    option('Recovery plan','Require tested rollback','Record later','Never promote'),
  ],[1,2,0],[
    sample('Complete candidate',candidate(),{decision:'promote',missing:[]},'The complete candidate meets this small project policy.'),
    sample('Missing export',candidate({evidence:candidate().evidence.slice(0,6)}),hold('export'),'No export result means no release.'),
    sample('Different revision',candidate({revision:'C'}),hold(...controls),'Green results for B cannot establish readiness of C.'),
    sample('Mixed observations',candidate({evidence:[...candidate().evidence,{name:'read',revision:'B',result:'fail'}]}),hold('read'),'A conflicting failure requires investigation, even with an earlier pass.'),
    sample('Skipped approval',candidate({evidence:candidate().evidence.map(r => r.name === 'approval' ? {...r,result:'skip'} : r)}),hold('approval'),'A skipped control supplies no pass.'),
    sample('No fallback',candidate({rollback:false}),hold(),'A tested rollback is a separate requirement.'),
    sample('Unresolved finding',candidate({openBlocker:true}),hold(),'A blocker vetoes an otherwise complete release.'),
  ]),
];

export function grade(index,values,policy = policies[index]) {
  if (!Number.isInteger(index) || !suites[index] || !validSettings(values)) throw Error('Invalid exercise or policy choices.');
  const rows = suites[index].cases.map(test => {
    const actual = policy(structuredClone(test.input),values);
    const pass = equivalent(actual,test.expected);
    return {...test,actual,pass};
  });
  return {rows,passed:rows.filter(r => r.pass).length,complete:rows.every(r => r.pass)};
}

function equivalent(a,b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every(k => Object.hasOwn(b,k) && equivalent(a[k],b[k]));
}
