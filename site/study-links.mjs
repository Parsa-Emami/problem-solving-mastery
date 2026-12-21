import {isAcademy} from './academy-state.mjs';
import {isCourse} from './field-state.mjs';
import {titles} from './quarter-state.mjs';
import {trackHref} from './curriculum-ui.mjs';

export function origin(key){
  if(isAcademy(key)) return '#academy/course/'+key;
  if(isCourse(key)) return '#security/course/'+key;
  if(Object.hasOwn(titles,key)) return '#q1/course/'+key;
  if(key==='network') return '#devops/network';
  return trackHref(key,'practice');
}
