// Pure models shared by the phone and the offline runner. Rates are whole requests per second.
export function capacity({arrivals,workers,perWorker,database,seconds,recovery}) {
  const values=[arrivals,workers,perWorker,database,seconds,recovery];
  if (!values.every(v=>Number.isInteger(v) && v>=0 && v<=100000) || workers>1000 || !seconds)
    throw RangeError('Use whole numbers from 0 to 100000, at most 1000 workers and a positive duration.');
  const service=workers*perWorker;
  const limit=Math.min(service,database);
  const backlog=Math.max(0,arrivals-limit)*seconds;
  const drain=backlog===0 ? 0 : limit>recovery ? Math.ceil(backlog/(limit-recovery)) : null;
  return {limit,backlog,drain,bottleneck:service===database?'Both':service<database?'Workers':'Database'};
}

export const allowed={
  HTTP:['Booking'], Booking:['Domain','StorePort'], Domain:[], StorePort:['Domain'],
  SQL:['StorePort'], Worker:['Booking'],
};
export function boundaries(edges) {
  const graph=new Map(Object.keys(allowed).map(name=>[name,[]]));
  const invalid=[];
  for(const pair of edges) {
    if(!Array.isArray(pair) || pair.length!==2 || !pair.every(node=>graph.has(node))) throw RangeError('Unknown module');
    const [from,to]=pair;
    graph.get(from).push(to);
    if(!allowed[from].includes(to)) invalid.push(from+' → '+to);
  }
  const active=new Set(),done=new Set();
  function cyclic(node) {
    if(active.has(node)) return true;
    if(done.has(node)) return false;
    active.add(node);
    if(graph.get(node).some(cyclic)) return true;
    active.delete(node);
    done.add(node);
    return false;
  }
  const cycle=[...graph.keys()].some(cyclic);
  return {invalid,cycle,pass:!cycle && !invalid.length};
}
export const baseEdges=[['HTTP','Booking'],['Booking','Domain'],['Booking','StorePort'],['SQL','StorePort']];
export const journeyStart={phase:'edit',key:0,requests:0};
export const transitions={
  edit:{Submit:'sending'},sending:{Timeout:'uncertain',Capacity:'edit',Success:'confirmed',Conflict:'reconcile'},
  uncertain:{Retry:'sending'},confirmed:{},reconcile:{},
};
export function journey(state,event) {
  const next=transitions[state.phase];
  if(!Object.hasOwn(transitions,state.phase) || !Object.hasOwn(next,event)) return state;
  return {phase:next[event],key:state.key+Number(event==='Submit'),
    requests:state.requests+Number(event==='Submit'||event==='Retry')};
}
export const burst={arrivals:120,workers:4,perWorker:40,database:90,seconds:60,recovery:60};
