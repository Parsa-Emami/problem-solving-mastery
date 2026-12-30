import {notebook,day,daysLater} from '../extension/common.mjs';
import {delay,recall} from './model.mjs';

export const {state,save} = notebook('mastery-ielts-v1',{
  track:'academic',lessons:{},active:{},history:[],bands:[],reviews:{},weekly:{}
});

export function schedule(key,skill,label,url,comment='') {
  state.reviews[key]={skill,label,url,comment,stage:0,due:daysLater(day(),delay[0])};
  save();
}

export function review(entry,success) {
  entry.stage=recall(entry,success);
  entry.due=entry.stage===delay.length ? null : daysLater(day(),delay[entry.stage]);
  save();
}
