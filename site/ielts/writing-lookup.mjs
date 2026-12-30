// Six probes into a compact spelling index. A match can be a false positive.
// Treat missing words as review candidates, never as established errors.
export function probe(word,bytes,insert=false){
  let a=2166136261,b=5381;
  for(let j=0;j<word.length;j++){
    const x=word.charCodeAt(j);
    a=Math.imul(a^x,16777619);
    b=Math.imul(b,33)^x;
  }
  const mask=bytes.length*8-1;
  for(let i=0;i<6;i++){
    const p=(a+i*(b|1))&mask;
    if(insert)bytes[p>>3]|=1<<(p&7);
    else if(!(bytes[p>>3]&(1<<(p&7))))return false;
  }
  return true;
}
