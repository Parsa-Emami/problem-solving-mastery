// The browser fetches static files from this release. PCM never leaves the Worker.
let engine;
async function load() {
  const {env,pipeline}=await import('./asr/transformers.min.js');
  env.allowRemoteModels=false;
  env.allowLocalModels=true;
  env.localModelPath=new URL('./asr/',import.meta.url).href;
  env.backends.onnx.wasm.wasmPaths=env.localModelPath;
  env.backends.onnx.wasm.numThreads=1;
  env.backends.onnx.wasm.proxy=false;
  return pipeline('automatic-speech-recognition','tiny.en',{quantized:true});
}

self.onmessage=async ({data})=>{
  try {
    engine??=load();
    const transcribe=await engine;
    self.postMessage({status:'working'});
    const result=await transcribe(data.samples,{
      chunk_length_s:24,stride_length_s:4,return_timestamps:true,
      chunk_callback:chunk=>self.postMessage({status:'chunk',seconds:chunk?.stride?.[0]})
    });
    self.postMessage({status:'done',text:result.text.trim()});
  } catch {
    self.postMessage({status:'failed'});
  }
};
