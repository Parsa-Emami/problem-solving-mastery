import test from 'node:test';
import assert from 'node:assert/strict';
import {sentences,checkedEdit,localEdit} from '../site/ielts/rewrite-check.mjs';
import {rewriteCoach,disposeRewrite} from '../site/ielts/rewrite.mjs';

const source='Many people is using the library today.';
const corrected='Many people are using the library today.';
const prompt='Which library do you use?';
const sample={answer:source,prompt,skill:'writing'};

test('selects whole unique learner sentences within the model budget',()=>{
  const amounts='The figure rose by 4.7% in 2019.';
  assert.deepEqual(sentences([source,amounts,source,'Yes.', 'My answer '.repeat(50),'Visit https://example.org for more.'].join('\n')),[source,amounts]);
  assert.deepEqual(sentences('این یک جمله فارسی است.'),[]);
  assert.deepEqual(sentences(null),[]);
});

test('edits are grounded, small and applicable to the skill',()=>{
  const edit=checkedEdit(source,corrected);
  assert.equal(edit.original,source);
  assert.equal(edit.revision,corrected);
  assert.deepEqual(edit.changes[0].before,['is']);
  assert.deepEqual(edit.changes[0].after,['are']);
  assert.match(edit.changes[0].note,/فعل/);
  const time=checkedEdit('When I was child, I have visited my grandparents every summer.',
    'When I was a child, I visited my grandparents every summer.','speaking');
  assert.equal(time.changes.length,2);
  assert.deepEqual(time.changes[0].after,['a']);
  assert.deepEqual(time.changes[1].before,['have']);
  assert.ok(checkedEdit('I like to swimming','I like swimming.'));
  assert.ok(checkedEdit('She go to school every day.','She goes to school every day.'));
  assert.ok(checkedEdit('The sales of books has rose by 10% in 2023.','The sales of books rose by 10% in 2023.'));
  assert.ok(checkedEdit('i like swimming','I like swimming.'));
  assert.equal(checkedEdit('i like swimming','I like swimming.','speaking'),null);
  assert.equal(checkedEdit(source,source),null);
});

test('rejects changed quantities, topic, modality, injected content and incomplete model output',()=>{
  const claim='I can never visit James in London for 3.5% of the price.';
  for(const target of [
    null,'<img onerror=alert(1)>','www.test.com','I like books.',claim.replace('3.5%','3.5'),claim.replace('3.5%','5.3%'),
    claim.replace('never ',''),claim.replace('can','could'),claim.replace('James','Richard'),
    claim.replace('London','Leeds'),claim.replace('price','cost'),claim+'\u202e']){
    assert.equal(checkedEdit(claim,target),null,target);
  }
  assert.equal(checkedEdit('The value fell by 15%.','The value fell to 15%.'),null);
  assert.equal(checkedEdit('The value fell by 15%.','The value rose by 15%.'),null);
  assert.equal(checkedEdit('I have went to the store yesterday.','I went to the pharmacy yesterday.'),null);
  assert.equal(checkedEdit('I like to go swimming.','Iliketogoswimming.'),null);
});

test('offline patterns propose one concrete revision without claiming correctness',()=>{
  assert.equal(localEdit(source).revision,corrected);
  assert.equal(localEdit('I have went to school yesterday.').revision,'I went to school yesterday.');
  assert.equal(localEdit('He have went to school.').revision,'He has gone to school.');
  assert.equal(localEdit('I suggest he go to school.'),null);
  assert.equal(localEdit('I should went to school.').revision,'I should go to school.');
  assert.equal(localEdit('We discussed about the problem.').revision,'We discussed the problem.');
  assert.equal(localEdit(corrected),null);
});

function browser(t){
  const previous={document:globalThis.document,Worker:globalThis.Worker};
  const workers=[];
  globalThis.document={createElement:tag=>({
    tag,children:[],textContent:'',value:'',
    append(...items){
      this.children.push(...items);
      if(tag==='select'&&!this.value) this.value=items[0].value;
    },
    get childElementCount(){return this.children.length;},
    replaceChildren(...children){this.children=children;},
    setAttribute(name,value){this[name]=value;},
    addEventListener(name,listener){this[name]=listener;},
    set innerHTML(_){assert.fail('No HTML insertion');}
  })};
  globalThis.Worker=class {
    constructor(url,options){
      assert.match(url.pathname,/rewrite-worker\.mjs$/);
      assert.equal(options.type,'module');
      workers.push(this);
    }
    postMessage(lines){this.sent=lines;}
    terminate(){this.closed=true;}
    emit(data){this.onmessage({data});}
  };
  t.after(()=>{
    disposeRewrite();
    for(const [name,value] of Object.entries(previous)){
      if(value===undefined) delete globalThis[name];
      else globalThis[name]=value;
    }
  });
  return workers;
}
const nodes=box=>[box,...box.children.flatMap(nodes)];
const text=box=>nodes(box).map(x=>x.textContent).join(' ');
const action=(box,pattern)=>nodes(box).find(x=>x.tag==='button'&&pattern.test(x.textContent));

test('an explicit click runs one batch in a worker with just the selected text',t=>{
  const workers=browser(t);
  const box=rewriteCoach({...sample,answer:'My name is Leo. I live in Paris. It is sunny. '+source});
  assert.match(text(box),/مگابایت/);
  assert.equal(workers.length,0);
  const select=nodes(box).find(x=>x.tag==='select');
  select.value='3';
  select.change();
  const start=action(box,/T5/);
  start.click();
  const [worker]=workers;
  assert.deepEqual(worker.sent,[source]);
  assert.ok(start.disabled);
  worker.emit({index:0,revision:corrected});
  worker.emit({done:true});
  assert.ok(worker.closed);
  assert.equal(start.disabled,false);
  assert.match(text(box),/پیشنهاد مدل/);
  assert.ok(text(box).includes(corrected));
  assert.ok(!text(box).includes(prompt));
});

test('navigation, cancellation and failed loads keep the learner in control',t=>{
  const workers=browser(t);
  const box=rewriteCoach({...sample,skill:'speaking'});
  action(box,/بدون دانلود/).click();
  assert.match(text(box),/پیشنهاد قاعده/);
  assert.equal(workers.length,0);
  const start=action(box,/T5/);
  start.click();
  action(box,/لغو/).click();
  assert.ok(workers[0].closed);
  start.click();
  workers[0].emit({index:0,revision:corrected});
  assert.ok(!text(box).includes(corrected));
  workers[1].emit({failed:true});
  assert.match(text(box),/ممکن نشد/);
  assert.ok(text(box).includes(corrected));
  start.click();
  disposeRewrite();
  assert.ok(workers[2].closed);
  workers[2].emit({index:0,revision:corrected});
  assert.ok(!text(box).includes(corrected));
  delete globalThis.Worker;
  start.click();
  assert.ok(text(box).includes(corrected));
});

test('two Writing tasks share the worker limit, and rejected edits never leak into the report',t=>{
  const workers=browser(t);
  const first=rewriteCoach(sample),second=rewriteCoach({...sample,answer:'The price fell by 15% last year.'});
  action(first,/T5/).click();
  action(second,/T5/).click();
  assert.ok(workers[0].closed);
  assert.equal(action(first,/T5/).disabled,false);
  assert.equal(action(second,/T5/).disabled,true);
  workers[1].emit({index:0,revision:'The price fell by 19% last year.'});
  workers[1].emit({done:true});
  assert.doesNotMatch(text(second),/19%/);
  assert.match(text(second),/نامطمئن/);
  assert.ok(workers[1].closed);
  assert.equal(action(second,/T5/).disabled,false);
});
