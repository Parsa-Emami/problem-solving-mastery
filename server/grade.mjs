export const bands=['baseline','boundary','conflict','recovery','transfer'];

function equal(a,b) {
  if (a===b) return true;
  if (!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b)) return false;
  const keys=Object.keys(a);
  return keys.length===Object.keys(b).length && keys.every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k]));
}

export function validateExam(catalog,exam,count=40){
  if(Object.keys(catalog).length!==count||Object.keys(exam).length!==count)throw Error('Incorrect project count');
  for(const [area,{sample}] of Object.entries(catalog)){
    const rows=exam[area];
    if(rows?.length!==20||bands.some(b=>rows.filter(([k])=>k===b).length!==4))
      throw Error('Invalid project distribution');
    for(const [i,row] of rows.entries()){
      if(row.length!==3||equal(sample,row[1])||rows.slice(0,i).some(r=>equal(r[1],row[1])))
        throw Error('Missing answer, duplicate or public input');
    }
  }
}

// The VM receives just one input at a time. Never return its output or error in grade mode.
export function grade(run,code,rows){
  const scores=Object.fromEntries(bands.map(k=>[k,0]));
  let points=0, stable=true;
  for(const [band,input,expected] of rows){
    try {
      const result=run(code,input);
      if(!equal(result,expected)) continue;
      if(!equal(run(code,input),expected)){
        stable=false;
        continue;
      }
      scores[band]++;
      points+=5;
    } catch {stable=false;}
  }
  return {points,bands:scores,target:stable&&points>=95&&scores.conflict===4&&scores.recovery===4};
}
