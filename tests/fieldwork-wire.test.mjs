import test from 'node:test';
import assert from 'node:assert/strict';
import {cases} from '../site/data/workshop/engine/foundations.mjs';

// Restricted wire worksheet for a single fictional Order. These records use
// two short strings and one optional nonnegative int64. Never parse general
// Protocol Buffers input with this fixture.
// https://protobuf.dev/programming-guides/encoding/
function decode(bytes,reader){
  let offset=0;
  function take(){
    if(offset>=bytes.length)throw RangeError('truncated fixture');
    return bytes[offset++];
  }
  function amount(){
    let result=0n;
    for(let shift=0n;shift<63n;shift+=7n){
      const byte=take();
      result|=BigInt(byte&127)<<shift;
      if(byte<128)return result.toString();
    }
    throw RangeError('exceeds the billing range');
  }
  const order={reader};
  while(offset<bytes.length){
    const tag=take();
    if(tag===0x18){
      const cents=amount();
      if(reader!=='old')order.cents=cents;
    }else if(tag===0x0a||tag===0x12){
      const length=take();
      if(length>127||offset+length>bytes.length)throw RangeError('invalid classroom string');
      const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(offset,offset+length));
      order[tag===0x0a?'order_id':'total']=text;
      offset+=length;
    }else throw RangeError('unexpected classroom field');
  }
  return order;
}

test('archlab · compare readers from independent binary rows and replay a legacy relay',()=>{
  // Order ID A is common to every row. The last two columns are manually
  // computed invoices for legacy and upgraded clients respectively.
  const id='0a0141';
  for(const [suffix,oldBill,newBill] of [
    ['','reject','reject'],
    ['1204302e3030','0','0'],
    ['1800','reject','0'],
    ['1204372e303518c105','705','705'],
    ['18c1051204372e3035','705','705'],
    ['1204372e303518ee05','705','reconcile'],
    ['18ffffffffffffffff7f','reject','9223372036854775807'],
  ]){
    const bytes=Buffer.from(id+suffix,'hex');
    const old=decode(bytes,'old'), current=decode(bytes,'new');
    assert.equal(old.order_id,'A');
    assert.equal(current.order_id,'A');
    assert.equal(cases.archlab.solve(old),oldBill,suffix);
    assert.equal(cases.archlab.solve(current),newBill,suffix);
    // A relay rebuilding known fields may lose the optional billing field.
    assert.equal(cases.archlab.solve({...old,reader:'new'}),oldBill);
    assert.equal(cases.archlab.solve(decode(Buffer.from(bytes),'new')),newBill);
  }
  for(const bad of ['12','120437','18c1','1880808080808080808001','20'])
    assert.throws(()=>decode(Buffer.from(id+bad,'hex'),'new'),RangeError);
});
