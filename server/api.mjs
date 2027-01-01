import { grade } from './grade.mjs';

const headers={
  'Cache-Control':'private, no-store',
  'X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'no-referrer',
  'Content-Security-Policy':"default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"
};
const json=(body,status=200)=>Response.json(body,{status,headers});
const error=(status,reason)=>json({error:reason},status);
const limit=bytes=>new TransformStream({
  transform(chunk,controller){
    bytes-=chunk.byteLength;
    if(bytes<0)throw Error('size');
    controller.enqueue(chunk);
  }
});

async function history(db,owner){
  const {results}=await db.prepare(
    'WITH ranked AS (SELECT area,lang,created,points,target,bands,id,'+
    ' ROW_NUMBER() OVER (PARTITION BY area ORDER BY id DESC) AS place,'+
    ' COUNT(*) OVER (PARTITION BY area) AS total,'+
    ' MAX(points) OVER (PARTITION BY area) AS best,'+
    ' MAX(target) OVER (PARTITION BY area) AS passed FROM attempts WHERE owner=?)'+
    ' SELECT area,lang,created,points,target,bands,total,best,passed FROM ranked WHERE place<=5 ORDER BY id DESC'
  ).bind(owner).all();
  return json({attempts:results.map(r=>({...r,bands:JSON.parse(r.bands),target:Boolean(r.target),passed:Boolean(r.passed)}))});
}

export function createService({assets,catalog,exam,interpreters,references={}}){
  async function dispatch(req,env){
    const {origin,pathname}=new URL(req.url);
    if(req.method==='GET'&&Object.hasOwn(assets,pathname)){
      const [type,body]=assets[pathname];
      return new Response(body,{headers:{...headers,'Content-Type':type+'; charset=utf-8'}});
    }
    const owner=req.headers.get('oai-authenticated-user-id');
    if(!owner)return error(401,'signin');
    if(pathname==='/api/progress'&&req.method==='GET')return history(env.DB,owner);
    if(!['/api/sample','/api/grade','/api/demo','/api/reference'].includes(pathname))return error(404,'missing');
    if(req.method!=='POST')return error(405,'method');
    if(req.headers.get('Origin')!==origin)return error(403,'origin');
    if(req.headers.get('Content-Type')?.split(';')[0]!=='application/json')return error(415,'format');
    if(!req.body||Number(req.headers.get('Content-Length'))>65536)return error(413,'size');
    let body;
    try{
      body=await new Response(req.body.pipeThrough(limit(65536))).json();
    }catch{return error(400,'format');}
    const {area,lang}=body||{};
    const demo=pathname==='/api/demo';
    const download=pathname==='/api/reference';
    const role=typeof area==='string'&&Object.hasOwn(references,area);
    if((demo||download)&&!role)return error(400,'submission');
    const code=demo||download?references[area][lang]:body?.code;
    if(typeof area!=='string'||!Object.hasOwn(catalog,area)||!['js','py'].includes(lang)||
       typeof code!=='string'||!code.trim()||code.includes('\0')||new TextEncoder().encode(code).length>24576)
      return error(400,'submission');

    const created=Date.now();
    const quota=await env.DB.prepare(
      'INSERT INTO usage(owner,minute,hits) VALUES (?,?,1) ON CONFLICT(owner) DO UPDATE SET '+
      'hits=CASE WHEN minute=excluded.minute THEN hits+1 ELSE 1 END, minute=excluded.minute RETURNING hits'
    ).bind(owner,Math.floor(created/60000)).first();
    if(quota.hits>12)return error(429,'quota');

    if(download){
      const passed=await env.DB.prepare('SELECT 1 AS ok FROM attempts WHERE owner=? AND area=? AND target=1 LIMIT 1')
        .bind(owner,area).first();
      if(!passed)return error(403,'locked');
      return json({code});
    }
    const run=await interpreters[lang]();
    if(demo||pathname==='/api/sample'){
      const input=Object.hasOwn(body,'input')?body.input:catalog[area].sample;
      if(new TextEncoder().encode(JSON.stringify(input)).length>16384)return error(413,'size');
      try{
        const output=run(code,input);
        if(new TextEncoder().encode(JSON.stringify(output)).length>32768)return error(413,'size');
        return json({output});
      }
      catch{return error(422,'execution');}
    }
    const result=grade(run,code,exam[area]);
    await env.DB.prepare('INSERT INTO attempts(owner,area,lang,created,points,target,bands) VALUES(?,?,?,?,?,?,?)')
      .bind(owner,area,lang,created,result.points,Number(result.target),JSON.stringify(result.bands)).run();
    return json(result);
  }
  return {async fetch(req,env){
    try{return await dispatch(req,env);}
    catch{return error(503,'unavailable');}
  }};
}
