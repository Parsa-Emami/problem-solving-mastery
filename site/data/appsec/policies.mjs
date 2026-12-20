// These are closed teaching models. Only the published reference policy is used
// in the local HTTP rehearsal. Alternate policies operate on in-memory fixtures.
const deny = status => ({status});
const ok = data => ({status:200,...data});
const exact = (obj,keys) => obj && typeof obj === 'object' && !Array.isArray(obj)
  && keys.length === Object.keys(obj).length && keys.every(key => Object.hasOwn(obj,key));
const quantity = n => Number.isInteger(n) && n >= 1 && n <= 5;

export function quote({session,catalog,cart},[identity,price,version]) {
  if (identity === 2 || (identity === 1 && !session.active)) return deny(401);
  if (!quantity(cart.qty)) return deny(422);
  if (version === 1 || (version === 0 && cart.version !== catalog.version)) return deny(409);
  const cents = [cart.claimedCents,catalog.cents*cart.qty,catalog.cents][price];
  return ok({tenant:session.tenant,owner:session.subject,cents});
}

export function readOrders({session,orders,limit},[scope,stage,fields]) {
  if (!session.active) return deny(401);
  const visible = order => order.tenant === session.tenant
    && (scope === 0 || order.owner === session.subject)
    && (scope !== 2 || order.active);
  const rows = orders.filter(visible);
  const page = stage === 1 ? orders.slice(0,limit).filter(visible) : rows.slice(0,limit);
  return ok({total:stage === 2 ? orders.length : rows.length,
    items:page.map(({id,cents,internal}) => fields === 0 ? {id,cents,internal} : fields === 1 ? {id,cents} : {id})});
}

export function inputContract({type,body},[media,shape,bounds]) {
  if (media === 0 || (media === 2 && type !== 'application/json')) return deny(415);
  if (shape === 0 && !exact(body,['qty'])) return deny(422);
  if (shape === 2 && !exact(body,['qty','label'])) return deny(422);
  const n = body?.qty;
  const valid = bounds === 0 ? quantity(Number(n)) : bounds === 1 ? quantity(n) : Number.isInteger(n) && n > 0 && n < 5;
  return valid ? ok({qty:Number(n)}) : deny(422);
}

export function approve({actor,refund,expectedVersion},[role,independent,state]) {
  if (!actor.active) return deny(401);
  if (actor.tenant !== refund.tenant) return deny(404);
  const canReview = [actor.role === 'manager',actor.role === 'support',true][role];
  if (!canReview || independent === 0 || (independent === 2 && actor.id === refund.requester)) return deny(403);
  if (refund.state !== 'pending' || state === 2 || (state === 1 && expectedVersion !== refund.version)) return deny(409);
  return ok({state:'approved',version:refund.version+1,reviewer:actor.id});
}

// The caller owns the transaction and writes only when the decision is 201.
export function receipt({session,key,cart,prior},[scope,match,repeat]) {
  if (!session.active) return deny(401);
  const previous = prior.find(row => row.key === key && (scope === 0 || row.owner === session.subject)
    && (scope !== 1 || row.tenant === session.tenant));
  if (previous) {
    const same = previous.cart.sku === cart.sku && (match === 2 || previous.cart.qty === cart.qty);
    if (match === 1 || !same) return deny(409);
    if (repeat === 2) return deny(409);
    if (repeat === 0) return ok({receipt:previous.receipt,writes:0});
  }
  return {status:201,writes:1};
}

export function failure({id,kind,internal,sink},[publicView,audit,sinkPolicy]) {
  const response = {status:503,code:'ORDER_UNAVAILABLE',id};
  if (publicView === 0) delete response.id;
  if (publicView === 1) response.detail = internal;
  const event = audit === 0 ? {id,kind} : audit === 1 ? {id,kind,internal} : null;
  if (sink) return {...response,event};
  if (sinkPolicy === 0) return deny(500);
  return {...response,event:null,missingEvents:sinkPolicy === 1 ? 1 : 0};
}

export function exportPlan({destination,items},[target,ownership,budget]) {
  if (target === 0 || (target === 1 && destination !== 'reports')) return deny(403);
  if (!items.length || items.length > 3) return deny(422);
  if (ownership === 2 && !items.every(item => item.owned)) return deny(403);
  if (ownership === 0 && !items.some(item => item.owned)) return deny(403);
  const cost = items.reduce((n,item) => n+item.cost,0);
  if (cost > [8,7,12][budget]) return deny(422);
  return ok({queued:items.length,cost});
}

export const controls = ['quote','read','input','approval','retry','errors','export'];
export function release({revision,evidence,rollback,openBlocker},[coverage,freshness,recovery]) {
  const required = coverage === 0 ? controls.slice(0,3) : coverage === 1 ? controls : [...controls,'optional'];
  const missing = required.filter(name => {
    const matches = evidence.filter(row => row.name === name && (freshness === 1 || row.revision === revision));
    return !matches.length || (freshness === 2 ? matches.some(row => row.result !== 'pass')
      : !matches.some(row => row.result === 'pass'));
  });
  const blocked = !!missing.length || openBlocker || recovery === 2 || (recovery === 0 && !rollback);
  return {decision:blocked ? 'hold' : 'promote',missing};
}

export const policies = [quote,readOrders,inputContract,approve,receipt,failure,exportPlan,release];
