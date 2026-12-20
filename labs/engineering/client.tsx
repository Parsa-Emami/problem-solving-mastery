import {useState,useRef} from 'react';
import type {FormEvent} from 'react';
import {createRoot} from 'react-dom/client';

function Reserve() {
  const [quantity,setQuantity] = useState('1');
  const [status,setStatus] = useState('Choose 1 to 5 seats.');
  const [phase,setPhase] = useState<'edit'|'sending'|'retry'|'done'>('edit');
  const operation = useRef<string | null>(null);
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (phase === 'sending' || phase === 'done') return;
    const units = Number(quantity);
    if (!Number.isInteger(units) || units < 1 || units > 5) return setStatus('Choose 1 to 5 seats.');
    operation.current ??= crypto.randomUUID();
    setStatus('Saving…');
    setPhase('sending');
    try {
      const result = await fetch('/reservations',{method:'POST',signal:AbortSignal.timeout(5000),
        headers:{'Content-Type':'application/json','Accept':'application/json',
          'X-CSRF-TOKEN':document.querySelector<HTMLMetaElement>('meta[name=csrf-token]')!.content},
        body:JSON.stringify({units,operation:operation.current})});
      if (result.status === 409) {
        const problem:unknown = await result.json();
        if (problem && typeof problem === 'object' && 'code' in problem && problem.code === 'NO_CAPACITY') {
          operation.current = null;
          setPhase('edit');
          return setStatus('Insufficient seats. Choose fewer seats for a new request.');
        }
        setPhase('done');
        return setStatus('Conflicting request. Verify the original receipt.');
      }
      if (result.status === 403 || result.status === 419 || result.status === 422) {
        setPhase('done');
        return setStatus('Stop and verify the session or prior receipt before another operation.');
      }
      if (!result.ok) throw Error('Not confirmed');
      const receipt:unknown = await result.json();
      if (!receipt || typeof receipt !== 'object' || !('id' in receipt) || !Number.isSafeInteger(receipt.id)
        || !('units' in receipt) || receipt.units !== units) throw Error('Invalid receipt');
      setStatus('Reserved '+units+(units===1?' seat':' seats')+' · receipt '+receipt.id);
      setPhase('done');
    } catch {
      setStatus('No confirmation. Retry the same request.');
      setPhase('retry');
    }
  }
  return <form onSubmit={submit}><h1>Reserve seats</h1>
    <label>Seats<input type="number" min={1} max={5} step={1} required value={quantity}
      disabled={phase !== 'edit'} onChange={e=>setQuantity(e.target.value)} /></label>
    <button disabled={phase === 'sending'||phase === 'done'}>{phase==='retry'?'Retry':'Reserve'}</button>
    <p role="status">{status}</p>
  </form>;
}
createRoot(document.getElementById('root')!).render(<Reserve/>);
