const byId=id=>document.getElementById(id);
const title=byId('title'), notice=byId('notice'), log=byId('log');
const seed=run=>({run,revision:4,title:'Blue'});
let base, latest;

if (/\/assets\/[a-f0-9]{16}\//.test(location.pathname))
  byId('back').href='../../#academy/europe/field/stacklab';

function record(text){
  const item=document.createElement('li');
  item.textContent=text;
  log.append(item);
}

// Each inspection opens a fresh connection. All requests run within IDB callbacks.
function access(mode,work){
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open('mastery:fieldwork:editor',1);
    open.onupgradeneeded=()=>{
      const db=open.result;
      db.createObjectStore('drafts').add(seed(1),'D');
      db.createObjectStore('outbox',{keyPath:'key'});
      db.createObjectStore('conflicts',{autoIncrement:true});
    };
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
      const db=open.result;
      try {
        const tx=db.transaction(['drafts','outbox','conflicts'],mode);
        const result={};
        tx.oncomplete=()=>resolve(result);
        tx.onabort=()=>result.forced ? resolve(result) : reject(tx.error || Error('Transaction aborted'));
        work(tx,tx.objectStore('drafts'),tx.objectStore('outbox'),tx.objectStore('conflicts'),result);
      } catch(error){ reject(error); }
      finally { db.close(); } // Pending transactions finish before the connection closes.
    };
  });
}

async function inspect(){
  const {draft,outbox,conflicts}=await access('readonly',(_,drafts,queue,copies,result)=>{
    result.draft=drafts.get('D');
    result.outbox=queue.getAll();
    result.conflicts=copies.getAll();
  });
  latest=draft.result;
  if(!base){
    base=latest;
    title.value=latest.revision===4 ? 'Green' : latest.title;
  }
  byId('base').textContent='base revision '+base.revision;
  byId('merge').hidden=base.revision===latest.revision && base.run===latest.run;
  byId('draft').textContent='D/'+latest.revision+' · '+latest.title;
  const lines=(request,format)=>request.result.filter(row=>row.doc==='D').map(format).join('\n')||'Empty';
  byId('queue').textContent=lines(outbox,row=>row.key+' · '+row.title+' · '+row.status);
  byId('copies').textContent=lines(conflicts,row=>'Base '+row.revision+' · '+row.title);
}

async function save(forced){
  const proposed=title.value.trim();
  if(!proposed)return 'Enter a title before saving.';
  log.replaceChildren();
  const outcome=await access('readwrite',(tx,drafts,queue,copies,result)=>{
    const read=drafts.get('D');
    read.onsuccess=()=>{
      const current=read.result;
      record('Read D/'+current.revision+' in readwrite transaction');
      if(current.revision!==base.revision || current.run!==base.run){
        result.stale=true;
        copies.add({...base,doc:'D',title:proposed}).onsuccess=()=>record('Stale base · conflict copy request succeeded');
        return;
      }
      const next={...current,revision:current.revision+1,title:proposed};
      result.next=next;
      const key='D/'+next.revision;
      drafts.put(next,'D').onsuccess=()=>{
        record('Draft request succeeded');
        if(forced){
          result.forced=true;
          tx.abort();
          return;
        }
        queue.add({key,doc:'D',title:proposed,status:'pending'}).onsuccess=()=>record('Outbox request succeeded · '+key);
      };
    };
  });
  if(outcome.forced){
    record('Transaction aborted');
    return 'Aborted. Neither write committed.';
  }
  record('Transaction complete');
  if(outcome.stale)return 'Conflict copy retained. Merge with the current draft before saving.';
  base=outcome.next;
  return 'Saved locally at revision '+base.revision+'. Delivery pending.';
}

async function reset(){
  await access('readwrite',(_,drafts,queue,copies)=>{
    const read=drafts.get('D');
    read.onsuccess=()=>drafts.put(seed(read.result.run+1),'D');
    for(const store of [queue,copies]){
      const scan=store.openCursor();
      scan.onsuccess=()=>{
        const cursor=scan.result;
        if(!cursor)return;
        if(cursor.value.doc==='D')cursor.delete();
        cursor.continue();
      };
    }
  });
  base=null;
  log.replaceChildren();
  return 'Draft D reset. Open a fresh second tab.';
}

async function run(action){
  const actions=byId('actions'), resetButton=byId('reset');
  const focused=document.activeElement;
  actions.disabled=resetButton.disabled=true;
  notice.textContent='Working…';
  let message;
  try { message=await action(); }
  catch(error){
    record('Write failed · '+error.name);
    message='Could not commit. Your proposed title is still in this tab.';
  }
  try {
    await inspect();
    notice.textContent=message;
    actions.disabled=resetButton.disabled=false;
    if(document.activeElement===document.body && (actions.contains(focused)||focused===resetButton))
      (focused.hidden ? title : focused).focus({preventScroll:true});
  } catch(error){
    notice.textContent=message+' Unable to reopen IndexedDB ('+error.name+'). Reload to retry.';
  }
}

byId('save').onclick=()=>run(()=>save(false));
byId('abort').onclick=()=>run(()=>save(true));
byId('inspect').onclick=()=>run(()=>'Snapshot refreshed. Your base is unchanged.');
byId('merge').onclick=()=>run(()=>{
  base=latest;
  return 'Base updated. Edit your merged title before saving.';
});
byId('reset').onclick=()=>{
  if(confirm('Reset D to Blue/4 and delete its pending deliveries and conflict copies in this browser?'))run(reset);
};
run(()=>'Use a fictional title to test local saves.');
