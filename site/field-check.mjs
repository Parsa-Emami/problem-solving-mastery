import { models,simulate } from './data/field/models.mjs';
import { button,el,field } from './dom.mjs';
import { fieldResult,recordChoice } from './field-state.mjs';

export const selectedRows = (item,mask) => item.rows.filter((_,i) => mask & (1 << i)).join(' · ');

export function fieldCheck(item,store) {
  const box = el('fieldset','','field-check');
  box.append(el('legend','Try it · Select all that apply'),el('p',item.question));
  const result = el('div','','check-response');
  result.setAttribute('aria-live','polite');
  const history = el('p','','muted');
  const updateHistory = () => {
    const {first,solved} = fieldResult(item,store.value.field[item.id]);
    history.textContent = first ? 'First try '+(first.mask === item.mask ? 'correct' : 'missed')+
      (solved ? ' · Solved' : ' · Try again')+' · '+selectedRows(item,first.mask) : 'Your first answer is saved separately from retries.';
  };
  const inputs = item.rows.map(text => {
    const label = el('label');
    const input = Object.assign(el('input'),{type:'checkbox'});
    input.onchange = () => result.replaceChildren();
    label.append(input,el('span',text));
    box.append(label);
    return input;
  });
  const check = button('Check selection',async () => {
    const mask = inputs.reduce((total,input,i) => input.checked ? total | (1 << i) : total,0);
    if (!mask) {
      result.textContent = 'Choose at least one row.';
      return;
    }
    check.disabled = true;
    const saved = await store.commit(state => recordChoice(state,item.id,mask),'draft');
    check.disabled = false;
    updateHistory();
    const correct = mask === item.mask;
    result.dataset.correct = String(correct);
    result.replaceChildren(el('strong',correct ? 'Correct selection' : 'Review your selection'),
      el('p',item.why),el('p','Expected · '+selectedRows(item,item.mask)));
    if (!saved) result.append(el('p','This tab only. Export progress before closing.'));
  },'button primary');
  box.append(check,result,history);
  updateHistory();
  return box;
}

export function simulation(id) {
  const model = models.get(id);
  if (!model) return [];
  const root = el('details','','lesson-guide simulator');
  root.append(el('summary','Try new inputs · '+model.title),el('p',model.task));
  const controls = el('div','','devops-controls');
  const fields = model.inputs.map(([name,value,min,max]) => field(controls,name+' ('+min+'–'+max+')','input',{
    type:'number',inputMode:'numeric',value,min,max,step:1,
  }));
  const output = el('p','','callout');
  output.setAttribute('aria-live','polite');
  const calculate = () => { output.textContent = simulate(model,fields.map(input => input.valueAsNumber)); };
  controls.addEventListener('input',calculate);
  root.append(controls,output,button('Reset inputs',() => {
    fields.forEach((input,i) => { input.value = model.inputs[i][1]; });
    calculate();
  }));
  calculate();
  return [root];
}
