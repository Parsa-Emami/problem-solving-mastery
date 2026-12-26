import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
const {runPy,runPython} = await import(process.argv[2] ? pathToFileURL(process.argv[2]).href : './run-python.mjs');
let tests = 0;
function eq(actual, expected) {
  assert.deepEqual(actual, expected);
  tests++;
}
const echo = 'def solve(data):\n return data\n';
const obj={ text: 'واژه 🐬 ñ ñ\n"\u0000', nested: [{a:true,b:null}, false, -123, 9007199254740991] };
eq(runPy(echo,obj),obj);
eq(runPy('def solve(data):\n return {"n":str(2**100),"tags":sorted(set(data))}', ['a','z','a']),
   {n:String(2n**100n),tags:['a','z']});
eq(await runPython('history=[]\ndef solve(data):\n history.append(data)\n return history', [1,2,3]), [[1],[2],[3]]);
eq(runPy('import struct, binascii\ndef solve(data):\n return list(struct.unpack(">HH",binascii.unhexlify(data)))','0001ffff'),[1,65535]);
eq(runPy('def solve(d):\n try:\n  return d["absent"]\n except KeyError:\n  return ["caught"]',{}),['caught']);
eq(runPy('def solve(d):\n return [len(d["w"]),str(d["w"].encode().decode())]',{w:'łآ🐬'}),[3,'łآ🐬']);
const integers = [Number.MIN_SAFE_INTEGER, -(2**32), -1, 0, 2**31, 2**32, Number.MAX_SAFE_INTEGER];
eq(runPy(echo,integers),integers);
const exact = ['é', 'e\u0301', '🪵', '𝟙', '中文', 'میوه', '\u2028\u2029', '\u0000', '\\u0012'];
eq(runPy(echo,exact),exact);
eq(runPy('import itertools\ndef solve(data): return list(itertools.accumulate(data))',[1,3]),[1,4]);
eq(runPy('def solve(data): return [sum(range(10000))]',{}),[49995000]);
const mustFail = [
  'import js\ndef solve(data): return []',
  'import socket\ndef solve(data): return []',
  'import os\ndef solve(data): return os.listdir("/")',
  'def solve(data): return open("test.txt").read()',
  'def solve(data): return ["x"*33000]',
  'def solve(data): return ["x"*5000000]',
  'def solve(data): return 1//0',
  'def solve(data): bad syntax',
  'def solve(data): print("extra")',
  'def solve(data):\n while True:\n  pass',
  'def solve(data): return solve(data)',
  'def solve(data): raise ValueError(data["private"])',
  'def wrong(data): return []',
];
for(const source of mustFail) {
  assert.throws(()=>runPy(source,{private:'unpublished'}),error=>error.message==='Python execution failed',source);
  tests++;
}
const start=performance.now();
const runs=await runPython(echo, Array(20).fill(obj));
eq(runs,Array(20).fill(obj));
console.log('PASS',tests,'checks. 20 cases elapsed ms',Math.round(performance.now()-start));
