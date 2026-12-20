import {createServer} from 'node:http';
import {Readable,Writable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {DatabaseSync} from 'node:sqlite';
import {setTimeout as wait} from 'node:timers/promises';

export function quantity(input:string|undefined) {
  if (!input || !/^[1-5]$/.test(input)) throw new RangeError('Expected 1 to 5');
  return Number(input);
}
export function parse(value:unknown): {units:number}|null {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length !== 1 ||
      !('units' in value) || !Object.hasOwn(value,'units') || typeof value.units !== 'number'
      || !Number.isInteger(value.units) || value.units < 1 || value.units > 5) return null;
  return {units:value.units};
}
export async function trace() {
  const log = ['enter'];
  const done = new Promise<void>(resolve => setImmediate(() => { log.push('immediate'); resolve(); }));
  queueMicrotask(()=>log.push('microtask'));
  log.push('leave');
  await done;
  return log;
}
export async function pool<T>(jobs:(()=>Promise<T>)[],width:number) {
  if (!Number.isInteger(width) || width < 1 || width > 16) throw RangeError('Width');
  const results:T[] = [];
  let cursor = 0;
  async function worker() {
    while (cursor < jobs.length) {
      const i = cursor++;
      results[i] = await jobs[i]();
    }
  }
  await Promise.all(Array.from({length:Math.min(width,jobs.length)},worker));
  return results;
}
// Input chunks are already complete records, unlike arbitrary network chunks.
export async function publish(rows:AsyncIterable<unknown>,sink:Writable) {
  async function* encode() {
    for await (const row of rows) {
      const valid = parse(row);
      if (!valid) throw new Error('Invalid record');
      yield JSON.stringify(valid)+'\n';
    }
  }
  await pipeline(Readable.from(encode()),sink);
}
export async function delayed(signal:AbortSignal) {
  signal.throwIfAborted();
  await wait(10,undefined,{signal});
  signal.throwIfAborted();
  return 'ready';
}

export function server(save:(units:number)=>number) {
  return createServer(async (req,res) => {
    const reply = (code:number,value:object={}) => {
      res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});
      res.end(JSON.stringify(value));
    };
    if (req.url !== '/reserve') return reply(404);
    if (req.method !== 'POST') return reply(405);
    if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') return reply(415);
    let size = 0;
    const chunks:Buffer[] = [];
    try {
      for await (const part of req) {
        size += part.length;
        if (size <= 1024) chunks.push(part);
      }
      if (size > 1024) return reply(413);
      const row = parse(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      if (!row) return reply(422);
      try { reply(201,{id:save(row.units)}); }
      catch { reply(503); }
    } catch { if (!res.headersSent) reply(400); }
  });
}
export function counter() {
  const db = new DatabaseSync(':memory:');
  db.exec('CREATE TABLE counter (id INTEGER PRIMARY KEY, units INTEGER NOT NULL); INSERT INTO counter VALUES (1,100)');
  const update = db.prepare('UPDATE counter SET units=units+? WHERE id=1 RETURNING units');
  return {
    add(delta:number) {
      if (!Number.isSafeInteger(delta) || delta < 1 || delta > 100) throw RangeError('Delta');
      return update.get(delta)!.units;
    },
    close:()=>db.close(),
  };
}
export async function retry(write:(key:string)=>Promise<number>,key:string) {
  for (let n=1;;n++) {
    try { return await write(key); }
    catch (e) {
      if (n >= 3 || !(e instanceof Error) || e.name !== 'Transient') throw e;
      await wait(n*5);
    }
  }
}
export function event(raw:{id:string,status:number,body?:unknown}) {
  return {id:raw.id,status:raw.status,category:raw.status>=500?'failure':'response'};
}
export function triage(value:unknown,cost:number,remaining:number) {
  if (!Number.isSafeInteger(cost) || !Number.isSafeInteger(remaining) || cost < 0 || cost > remaining)
    return 'manual';
  if (value && typeof value === 'object' && Object.keys(value).length===1 &&
      Object.hasOwn(value,'label') && 'label' in value && (value.label==='billing' || value.label==='delivery')) return value.label;
  return 'manual';
}
export function service() {
  const db = counter();
  const app = server(n => Number(db.add(n)));
  app.once('close',db.close);
  return app;
}
