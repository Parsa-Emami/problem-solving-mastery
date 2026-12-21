import {el,button,field} from './dom.mjs';
import {actions,code,fold,status} from './session-view.mjs';
import {normalizeAnswer} from './transfer-state.mjs';
import {assignments} from './data/transfer/cases.mjs';
import {makeInput,parseSeed} from './data/drills/generate.mjs';
import {reference} from './data/drills/oracles.mjs';

export function practiceBox(key,initial=42){
  const task=assignments[key];
  const box=el('div','','eng-form seed-practice');
  const seed=field(box,'Practice seed','input',{inputMode:'numeric',maxLength:10,dir:'ltr',value:String(initial)});
  const data=code(''),command=code(''),notice=status();
  const next=button('Next case',()=>{
    seed.value=String((parseSeed(seed.value)+1)>>>0);
    reset();
  });
  box.append(next,data);
  const answer=field(box,'Your practice output','input',{maxLength:512,dir:'ltr',spellcheck:false,autocomplete:'off'});
  const check=button('Check practice case',()=>{
    const value=normalizeAnswer(answer.value);
    notice.textContent=value===null?'Enter an integer or JSON array.':value===expected?
      'Correct · '+task.why:'Review each step or reveal the result for this seed.';
  });
  const reveal=button('Reveal practice result',()=>{notice.textContent='Expected · '+expected+' · '+task.why;});
  let expected;
  function reset(){
    answer.value=notice.textContent=data.textContent=command.textContent='';
    const number=parseSeed(seed.value);
    check.disabled=next.disabled=reveal.disabled=answer.disabled=number===null;
    if(number===null){notice.textContent='Use a whole number from 0 through 4294967295 with no leading zeros.';return;}
    const input=makeInput(key,number);
    data.textContent=JSON.stringify(input);
    expected=JSON.stringify(reference[key](input));
    command.textContent='node labs/transfer/practice.mjs '+key+' '+number+' --mine';
  }
  seed.oninput=reset;
  answer.oninput=()=>{notice.textContent='';};
  reset();
  box.append(actions(check,reveal),notice,el('p','Run your own implementation in the downloaded lab kit with Node 24.'),command);
  return fold('Extra practice · '+task.title,el('p','Unscored area practice. Reuse a seed to reproduce the same case. This exercise does not affect lesson checks or the seven-day retest.'),
    el('p',task.contract),box);
}
