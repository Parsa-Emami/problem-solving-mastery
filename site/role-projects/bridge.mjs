export const hosted=document.documentElement.hasAttribute('data-hosted');
export const server='https://mastery-lab-parsaaemm.solar-ant-6095.chatgpt.site';
export const campus='https://parsa-emami.github.io';
export const nonce=new URLSearchParams(location.search).get('bridge');

export function connect({direct,inform,onLinked,refresh,paths=['sample','grade','progress']}){
  const pending=new Map();
  let token,popup;
  async function api(path,data){
    const response=await fetch('/api/'+path,data?{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)
    }:{cache:'no-store'});
    const result=await response.json();
    if(!response.ok)throw Error(result.error);
    return result;
  }

  // A private top-level window keeps the login on the hosting origin. Neither code nor
  // session credentials go in links. No wildcard receivers or client-chosen endpoints.

  if(hosted&&window.opener&&/^[0-9a-f-]{36}$/.test(nonce)){
    onLinked();
    const send=payload=>window.opener?.postMessage({...payload,token:nonce},campus);
    addEventListener('message',async event=>{
      if(event.origin!==campus||event.source!==window.opener||event.data?.token!==nonce)return;
      const {id,path,data}=event.data;
      if(!paths.includes(path)||typeof id!=='string')return;
      try{
        const result=await api(path,path==='progress'?undefined:data);
        send({id,result});
        if(path==='grade')await refresh();
      }catch(err){send({id,error:err.message});}
    });
    send({ready:true});
  }
  if(!hosted)addEventListener('message',event=>{
    if(event.origin!==server||!popup||event.source!==popup||event.data?.token!==token)return;
    const {id,ready,result,error}=event.data;
    if(ready){
      for(const job of pending.values())job.send();
      return;
    }
    const job=pending.get(id);
    if(job)job.settle(error,result);
  });
  function call(path,data){
    if(hosted)return api(path,data);
    return new Promise((resolve,reject)=>{
      const id=crypto.randomUUID();
      const fresh=!popup||popup.closed;
      if(fresh){
        token=crypto.randomUUID();
        const url=new URL(direct());
        url.searchParams.set('bridge',token);
        popup=window.open(url.href,'_blank','popup,width=660,height=720');
        if(!popup){reject(Error('bridge'));return;}
        inform();
      }
      const timer=setTimeout(()=>settle('bridge'),fresh?90000:30000);
      function settle(error,result){
        clearTimeout(timer);
        pending.delete(id);
        if(error==='bridge')popup=null;
        if(error)reject(Error(error));else resolve(result);
      }
      let sent=false;
      function send(){
        if(sent)return;
        sent=true;
        popup.postMessage({id,path,data,token},server);
      }
      pending.set(id,{send,settle});
      if(!fresh)send();
    });
  }
  return call;
}
