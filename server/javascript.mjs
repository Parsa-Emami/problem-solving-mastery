import {newQuickJSWASMModuleFromVariant} from 'quickjs-emscripten-core';
import {QuickJSFFI} from '@jitl/quickjs-wasmfile-release-sync/ffi';
import createModule from './raw.mjs';
import instantiate from './qjs.mjs';

// The interpreter is compiled ahead of time. No guest bindings to the worker.
export async function createJS() {
  const engine=await newQuickJSWASMModuleFromVariant({
    type:'sync', importFFI:async()=>QuickJSFFI,
    importModuleLoader:async()=>options=>createModule({
      ...options,wasmMemory:{buffer:new ArrayBuffer(12*1024*1024)},
      instantiateWasm(imports,ready){
        const localtime=imports.a.m;
        imports.a.m=(low,high,ptr)=>localtime(high*4294967296+(low>>>0),ptr);
        ready({exports:instantiate(imports)});
      }
    })
  });
  return (source,input)=>{
    const ctx=engine.newContext();
    let ticks=0;
    ctx.runtime.setMemoryLimit(4*1024*1024);
    ctx.runtime.setMaxStackSize(48*1024);
    ctx.runtime.setInterruptHandler(()=>++ticks>60);
    try {
      const body=source.replace(/^(\s*)export\s+(?=function\s+solve\b)/m,'$1');
      const program='"use strict";\n'+body+'\n;JSON.stringify(solve('+JSON.stringify(input)+'))';
      const result=ctx.evalCode(program,'answer.js',{type:'global'});
      if(result.error){
        result.error.dispose();
        throw Error('execution');
      }
      const encoded=result.value.consume(v=>ctx.getString(v));
      if(encoded.length>32768)throw Error('output');
      return JSON.parse(encoded);
    } finally {
      ctx.dispose();
    }
  };
}
