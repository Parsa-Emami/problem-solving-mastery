// Replace one function at a time. Each receives only the synthetic input.
// Return a plain object matching the contract. Keep these exercises offline.
// Inspect examples with: node labs/appsec/check.mjs 1 --show
function quote({session,catalog,cart}) {
  // Check the session, quantity and price version. Return the server total.
  return {status:501};
}

function read({session,orders,limit}) {
  // Filter by tenant, owner and activity, then count, slice and project.
  return {status:501};
}

function input({type,body}) {
  // Validate media type, exact object shape, integer type and bounds.
  return {status:501};
}

function approval({actor,refund,expectedVersion}) {
  // Check current role and requester before a versioned transition.
  return {status:501};
}

function retry({session,key,cart,prior}) {
  // Compare the operation scope and payload before deciding whether to write.
  return {status:501};
}

function errors({id,kind,internal,sink}) {
  // Construct public and private outputs independently.
  return {status:501};
}

function batch({destination,items}) {
  // Return a single decision after checking the entire selection and work cost.
  return {status:501};
}

function release({revision,evidence,rollback,openBlocker}) {
  // Return {decision,missing} for the current candidate. Keep control order.
  return {decision:'hold',missing:[]};
}

export default [quote,read,input,approval,retry,errors,batch,release];
