// Reproducible public practice. No use of assessment records or learner data.
export function parseSeed(value){
  return typeof value==='string'&&/^(0|[1-9]\d{0,9})$/.test(value)&&Number(value)<=0xffffffff?Number(value):null;
}

export function makeInput(key,seed){
  if(!Number.isInteger(seed)||seed<0||seed>0xffffffff) throw RangeError('Seed outside uint32');
  // A mixed starting state keeps neighboring practice numbers distinct.
  let s=Math.imul(seed^0x9e3779b9,0x85ebca6b);
  const rand=max=>{
    s=(Math.imul(1664525,s)+1013904223)>>>0;
    return Math.floor(s/4294967296*max);
  };
  const bit=()=>rand(2);
  const rows=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
  const id=()=>1+rand(6);
  const ids=n=>rows(n,id);
  const pair=()=>[id(),id()];
  const span=()=>{const a=rand(10);return [a,a+1+rand(6)];};
  const verdicts=()=>rows(6,i=>[i+1,bit()]).filter(bit);
  const n=4+rand(5);
  switch(key){
    case 'craft': return rows(n,()=>{const a=rand(10);return [a,a+rand(7)];});
    case 'archlab': return [id(),rows(n,pair)];
    case 'stacklab': {
      const base=ids(n);
      const edit=()=>base.map(x=>bit()?x:id());
      return [base,edit(),edit()];
    }
    case 'ops': return [id(),8+rand(10),rows(n,()=>[rand(6),rand(6),rand(3)])];
    case 'cloudlab': return [rand(21),1+rand(15),rows(2+rand(3),()=>[rand(18),rand(8)])];
    case 'devsecops': return [5,rows(n,i=>[i+1,bit()?i+1:id(),id(),id(),3+rand(7),bit()])];
    case 'ceh': return [ids(n),rows(n,()=>[id(),bit()])];
    case 'pen200': return [rows(n,()=>[id(),...span()]),rows(n,()=>[id(),rand(13)])];
    case 'pen210': return [2,4,rand(6),ids(n),rows(n,()=>[id(),bit()+1,rand(11)])];
    case 'web200': {
      const orders=rows(n,i=>[i+1,1+bit(),bit()]);
      const eligible=orders.filter(([,t,ok])=>t===1&&ok).map(([i])=>i);
      return [1,eligible.length&&bit()?eligible:ids(1+rand(3)),orders];
    }
    case 'soc200': return [n,[rand(n)],rows(n+2,()=>rand(n+2))];
    case 'th200': return [3+rand(10),id(),rows(n,()=>[rand(9),rand(6),rand(5)])];
    case 'ir200': {
      const early=rand(5),late=early+rand(4),restore=late+rand(8);
      return [early,late,restore,restore+rand(5),rows(3,i=>[i*6,i*6+id()])];
    }
    case 'pen300': return rows(2+rand(3),()=>ids(1+rand(5)));
    case 'web300': return [rand(20),rows(n,()=>[id(),rand(10)-2])];
    case 'exp301': return [rand(129),rand(24),rand(9),rand(6)];
    case 'ai300': return [1+rand(15),rows(n,()=>[id(),bit()?id():0])];
    case 'architecture': return [ids(5),rows(n,()=>[rand(5),rand(5),rand(16)])];
    case 'design': return [rand(13),rows(n,()=>[rand(9),rand(8)])];
    case 'fullstack': {
      let generation=0;
      return rows(n+2,()=>!generation||rand(3)===0?[++generation,-1]:
        [bit()?generation:1+rand(generation),rand(30)]);
    }
    case 'node': return [1+rand(4),rows(n,()=>1+rand(10))];
    case 'backend': {
      const records=rows(n,i=>[rand(4),i+1]);
      return [records,bit()?records[rand(n)].slice():[],id()];
    }
    case 'mastery-24': return [1+rand(22),rows(n,()=>rand(7))];
    case 'principal-90': return [rand(16),rows(n,()=>[id(),rand(15)])];
    case 'interview-90': return rows(n,span);
    case 'devops-60': return [1+rand(4),50+rand(600),rows(n,()=>{
      const total=rand(21);
      return [total,rand(total+1)];
    })];
    case 'network': return [rand(25),rows(n,()=>[rand(9),rand(3)?1:0])];
    case 'red-readiness-90': return [ids(n),verdicts(),verdicts()];
    case 'reverse-90': return rows(n,()=>rand(33));
    case 'social-90': return [10,id(),rows(n,i=>[i+1,bit(),bit(),rand(13)])];
    case 'appsec': return [id(),2,rows(n,()=>[id(),1+bit(),bit()])];
    case 'identity': return [id(),rows(n,span)];
    case 'cloud': return [ids(3),rows(3,()=>ids(n))];
    case 'containers': return [2,1+bit(),rows(4,()=>rows(n,()=>[1+bit(),bit(),bit()]))];
    case 'supply': return [rows(n,pair),rows(n,pair)];
    case 'detection': return [ids(n),ids(n+2)];
    case 'response': return [12,id(),id(),rows(n,()=>[rand(15),id(),bit()])];
    case 'patch': return [6,rows(n,i=>{
      const installed=id();
      return [i+1,rand(12),id(),installed,1+rand(installed)];
    })];
    case 'privacy': return [ids(2),rows(n,pair),ids(2)];
    case 'agents': return [2,ids(n),rows(n,()=>[id(),1+bit()]),ids(n)];
    default: throw RangeError('Unknown practice area');
  }
}
