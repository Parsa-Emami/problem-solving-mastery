// Replace one function at a time. Keep the named exports. See the tests in run.mjs.
// Start with a failing test. Record it before you consult reference.mts.
import type {Writable} from 'node:stream';
function todo():never { throw Error('Implement this session in student.mts'); }

export function quantity(input:string|undefined):number { return todo(); }
export function parse(value:unknown):{units:number}|null { return todo(); }
export async function trace():Promise<string[]> { return todo(); }
export async function pool<T>(jobs:(()=>Promise<T>)[],width:number):Promise<T[]> { return todo(); }
export async function publish(rows:AsyncIterable<unknown>,sink:Writable):Promise<void> { return todo(); }
export async function delayed(signal:AbortSignal):Promise<string> { return todo(); }
export function server(save:(units:number)=>number):import('node:http').Server { return todo(); }
export function counter():{add:(delta:number)=>number,close:()=>void} { return todo(); }
export async function retry(write:(key:string)=>Promise<number>,key:string):Promise<number> { return todo(); }
export function event(raw:{id:string,status:number,body?:unknown}):object { return todo(); }
export function triage(value:unknown,cost:number,remaining:number):string { return todo(); }
export function service():import('node:http').Server { return todo(); }
