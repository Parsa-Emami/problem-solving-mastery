export function allocate(total, lines, arrivalTies=false) {
  // BigInt keeps intermediate products exact even near MAX_SAFE_INTEGER.
  if (!Number.isSafeInteger(total) || total < 0 ||
      lines.some(([id,w]) => typeof id !== 'string' || !Number.isSafeInteger(w) || w < 0) ||
      new Set(lines.map(([id]) => id)).size !== lines.length) throw RangeError('Invalid lines');
  const divisor = lines.reduce((n,[,w]) => n + BigInt(w), 0n);
  if (!divisor) throw RangeError('Positive total weight required');
  const rows = lines.map(([id,w]) => {
    const product = BigInt(w) * BigInt(total);
    return {id, cents: Number(product / divisor), remainder: product % divisor};
  });
  rows.sort((a,b) => a.remainder === b.remainder
    ? arrivalTies ? 0 : (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
    : (a.remainder > b.remainder ? -1 : 1));
  const left = total - rows.reduce((n,r) => n + r.cents, 0);
  return Object.fromEntries(rows.map(({id,cents},i) => [id, cents + Number(i < left)]));
}

export function cheapest(grid, loseTies=false) {
  const unreachable = [Infinity,0];
  const row = Array(grid[0].length).fill(unreachable);
  row[0] = [0,1]; // Virtual predecessor supplies the start exactly once.
  for (const costs of grid) {
    for (const [x,price] of costs.entries()) {
      if (price === null) {
        row[x] = unreachable;
        continue;
      }
      const [up,upCount] = row[x];
      const [left,leftCount] = row[x-1] ?? unreachable;
      const best = Math.min(up,left);
      row[x] = [best + price, (up === best ? upCount : 0) + (left === best && !(loseTies && up === best) ? leftCount : 0)];
    }
  }
  return row.at(-1);
}

export function topK(labels,k,lexical=false) {
  const counts = new Map();
  for (const [index,label] of labels.entries()) {
    if (!counts.has(label)) counts.set(label,{label,first:index,count:0});
    counts.get(label).count++;
  }
  return [...counts.values()].sort((a,b) => b.count-a.count || (lexical ? (a.label < b.label ? -1 : 1) : a.first-b.first))
    .slice(0,k).map(entry => entry.label);
}

function receipt({total,lines}, arrivalTies=false) {
  try { return allocate(total,lines,arrivalTies); }
  catch (error) {
    if (error instanceof RangeError) return null;
    throw error;
  }
}

function alerts(windows,strict=false) {
  const burn=windows.map(([bad,total])=>total===0?null:1000*bad/total);
  const missing=burn.map(x=>x===null);
  const decision=missing.some(Boolean)?'unknown':
    burn.every(x=>strict?x>14:x>=14)?'page':'observe';
  return {burn,missing,decision};
}

function records({chunks,limit},reset=false) {
  const decoder=new TextDecoder('utf-8',{ignoreBOM:true});
  const rows=[];
  let pending='',bytes=0;
  for(const chunk of chunks){
    for(const byte of chunk){
      if(byte===10)bytes=0;
      else if(++bytes>limit)return null;
    }
    const lines=(pending+decoder.decode(Uint8Array.from(chunk),{stream:!reset})).split('\n');
    pending=lines.pop();
    for(const line of lines)rows.push(line.endsWith('\r')?line.slice(0,-1):line);
  }
  pending+=decoder.decode();
  if(pending)rows.push(pending);
  return rows;
}

function routes(grid,loseTies=false){
  const [cost,n]=cheapest(grid,loseTies);
  return n?[cost,n]:[null,0];
}

function measurement(hex,unsigned=false) {
  if(!/^[0-9a-f]{12}$/i.test(hex))return null;
  const view=new DataView(Uint8Array.from(hex.match(/../g),s=>parseInt(s,16)).buffer);
  if(view.getUint8(0)!==1)return null;
  return [1,view.getUint8(1),view.getUint16(2,true),unsigned?view.getUint16(4,true):view.getInt16(4,true)];
}

export const cases={
  craft:{
    contract:'Input {total,lines} in cents with [ID,weight] rows. Unique string IDs, nonnegative safe integers and a positive weight sum. Return a map of ID to cents using largest remainder then ascending ID, or null for invalid values.',
    solve:receipt,broken:x=>receipt(x,true),
    test(check){
      check({total:101,lines:[['A',5],['B',3],['C',2]]},{A:51,B:30,C:20},'Uneven shares');
      check({total:2,lines:[['C',1],['A',1],['B',1],['D',0]]},{A:1,B:1,C:0,D:0},'Ties with a zero weight');
      check({total:2,lines:[['D',0],['B',1],['A',1],['C',1]]},{A:1,B:1,C:0,D:0},'Reversed basket');
      check({total:0,lines:[['A',1]]},{A:0},'Free order');
      check({total:3,lines:[['A',1],['A',2]]},null,'Duplicate ID');
      check({total:1,lines:[['A',0]]},null,'No positive weight');
      check({total:-1,lines:[['A',1]]},null,'Negative total');
      check({total:9007199254740991,lines:[['B',5],['A',5]]},{A:4503599627370496,B:4503599627370495},'Exact large product');
    }
  },
  ops:{
    contract:'Input [[bad,total],[bad,total]] for 60 and 5 minutes. Output {burn,missing,decision}. The two arrays contain 1000 × bad / total or null, and absence flags. Return unknown if any denominator is zero, page at or above 14 in both windows, otherwise observe.',
    solve:alerts,broken:x=>alerts(x,true),
    test(check){
      const hour=[900,60000], missing=[false,false];
      check([hour,[100,5000]],{burn:[15,20],missing,decision:'page'},'Sustained errors');
      check([hour,[10,5000]],{burn:[15,2],missing,decision:'observe'},'Recovery');
      check([hour,[0,0]],{burn:[15,null],missing:[false,true],decision:'unknown'},'No short window');
      check([[0,0],[0,0]],{burn:[null,null],missing:[true,true],decision:'unknown'},'No samples');
      check([hour,[70,5000]],{burn:[15,14],missing,decision:'page'},'Short boundary');
      check([[840,60000],[70,5000]],{burn:[14,14],missing,decision:'page'},'Both boundaries');
      check([[780,60000],[100,5000]],{burn:[13,20],missing,decision:'observe'},'Short spike');
    }
  },
  node:{
    contract:'Input {chunks,limit}. Each chunk is an array of bytes. The combined stream is valid UTF-8. Return LF-delimited strings, stripping one CR just before LF. Keep a nonempty final fragment. Return null if any row exceeds limit raw bytes before LF, including CR.',
    solve:records,broken:x=>records(x,true),
    test(check){
      check({chunks:[[98,108,195],[165,13],[10,230],[176,180,10,101,110,100]],limit:5},['blå','水','end'],'Split UTF-8 and CRLF');
      check({chunks:[[98,108,195,165,13,10,10,230,176,180,10,101,110,100,10]],limit:5},['blå','','水','end'],'Interior blank and final LF');
      check({chunks:[[230,176,180]],limit:2},null,'Long unterminated row');
      check({chunks:[[65,13,10]],limit:1},null,'CR counts toward limit');
      check({chunks:[[],[13],[]],limit:1},['\r'],'Bare CR');
      check({chunks:[],limit:0},[],'Empty source');
      check({chunks:[[10],[10]],limit:0},['',''],'Two empty rows');
      check({chunks:[[240],[159],[146],[161]],limit:4},['💡'],'One byte per chunk');
    }
  },
  'mastery-24':{
    contract:'Input is a nonempty rectangular array of integer costs or null walls. Move right or down. Return [minimum cost including endpoints, optimal path count] or [null,0] if unreachable. Assume safe integer sums and counts.',
    solve:routes,broken:x=>routes(x,true),
    test(check){
      check([[1,1,1],[1,9,1],[1,1,1]],[5,2],'Expensive middle');
      check([[1,1,1],[1,1,1],[1,1,1]],[5,6],'Equal costs');
      check([[1,null,1],[1,1,1],[1,1,1]],[5,3],'Top middle wall');
      check([[0]],[0,1],'Single free cell');
      check([[null,2]],[null,0],'Start wall');
      check([[2],[null]],[null,0],'End wall');
      check([[1,null],[null,1]],[null,0],'Isolated goal');
      check([[2,-1,0],[2,1,3]],[4,1],'Rectangular with rebate');
    }
  },
  'interview-90':{
    contract:'Input {labels,k} with an array of exact strings and a nonnegative integer k. Return at most k distinct labels ordered by descending frequency then earliest occurrence.',
    solve:({labels,k})=>topK(labels,k),broken:({labels,k})=>topK(labels,k,true),
    test(check){
      const labels=['b','a','c','b','c','a','d'];
      check({labels,k:2},['b','a'],'Tie at cutoff');
      check({labels:[...labels,'d','d'],k:2},['d','b'],'New leader');
      check({labels,k:20},['b','a','c','d'],'Excess capacity');
      check({labels,k:0},[],'Zero capacity');
      check({labels:[],k:2},[],'No input');
      check({labels:['X','x','x','X'],k:2},['X','x'],'Case matters');
      check({labels:['toString','','','__proto__'],k:3},['','toString','__proto__'],'Exact string keys');
    }
  },
  'reverse-90':{
    contract:'Input is an unspaced hex string for the invented six-byte record. Return [version,channel,reading,adjustment] with two bytes followed by little-endian unsigned and signed 16-bit integers. Return null for malformed hex, wrong length or versions other than 1.',
    solve:measurement,broken:x=>measurement(x,true),
    test(check){
      check('01023412feff',[1,2,4660,-2],'Worksheet row');
      check('010300010080',[1,3,256,-32768],'Smallest signed adjustment');
      check('01FFFFFFFF7F',[1,255,65535,32767],'Upper bounds');
      check('010000000000',[1,0,0,0],'Zero reading');
      check('01023412FE',null,'Short row');
      check('02023412FEFF',null,'Future version');
      check('01023412FEGG',null,'Malformed byte');
    }
  }
};
