// Local Unbabel GEC T5-small, Apache-2.0. See docs/ielts-rewrite.md for the
// pinned JonaWhisper INT8 export, tokenizer compatibility and decoding limits.
import {AutoTokenizer,AutoModelForSeq2SeqLM,env,Tensor} from './asr/transformers.min.js';

async function load(){
  env.allowRemoteModels=false;
  env.allowLocalModels=true;
  env.localModelPath=new URL('./asr/',import.meta.url).href;
  env.backends.onnx.wasm.wasmPaths=env.localModelPath;
  env.backends.onnx.wasm.numThreads=1;
  env.backends.onnx.wasm.proxy=false;
  const [tokenizer,model]=await Promise.all([
    AutoTokenizer.from_pretrained('gec'),
    AutoModelForSeq2SeqLM.from_pretrained('gec',{quantized:true})
  ]);

  // The newer SentencePiece JSON uses prepend_scheme=always. Transformers.js
  // 2.17 also needs the legacy flag or it silently joins neighbouring words.
  tokenizer.pre_tokenizer.tokenizers[1].addPrefixSpace=true;
  tokenizer.decoder.addPrefixSpace=true;
  if(tokenizer.decode(tokenizer.encode('I like swimming.'),{skip_special_tokens:true})!=='I like swimming.'){
    throw new Error('Incompatible tokenizer');
  }
  return {tokenizer,model};
}

async function correct({tokenizer,model},sentence){
  const {input_ids,attention_mask}=tokenizer('gec: '+sentence);
  if(input_ids.size>92||input_ids.data.includes(2n)) return null;
  const {last_hidden_state}=await model.session.run({input_ids,attention_mask});
  // The export has no past-key cache. The library's generate() would provide
  // only one token after step one. Re-submit the full prefix at each step.
  const tokens=[0n];
  for(let i=0;i<Math.min(96,input_ids.size+12);i++){
    const {logits}=await model.decoder_merged_session.run({
      input_ids:new Tensor('int64',BigInt64Array.from(tokens),[1,tokens.length]),
      encoder_hidden_states:last_hidden_state,encoder_attention_mask:attention_mask
    });
    const scores=logits.data.subarray(-logits.dims[2]);
    let top=0;
    for(let j=1;j<scores.length;j++) if(scores[j]>scores[top]) top=j;
    if(top===1) return tokenizer.decode(tokens.map(Number),{skip_special_tokens:true}).trim();
    if(top===0||top===2||top>=32000) return null;
    tokens.push(BigInt(top));
  }
  return null; // Never present a truncated sentence.
}

let engine;
self.onmessage=async ({data})=>{
  try {
    engine??=load();
    const model=await engine;
    for(const [index,sentence] of data.entries()){
      self.postMessage({index,revision:await correct(model,sentence)});
    }
    self.postMessage({done:true});
  } catch {
    self.postMessage({failed:true});
  }
};
