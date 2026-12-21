import { areas } from './academy-state.mjs';
import { quarterAreas,overlap } from './quarter-state.mjs';
import { engineeringTracks } from './engineering-state.mjs';
import { courseNames } from './field-state.mjs';
import { isDate } from './data/calendar.mjs';

export const focusAreas = {
  ...courseNames,...engineeringTracks,...quarterAreas,...areas,
  'mastery-24':'Problem Solving','principal-90':'Principal 90','devops-60':'DevOps 60',
  network:'Networking Lab','red-readiness-90':'Red Team Readiness','reverse-90':'Reverse Engineering',
  'social-90':'Social Engineering','interview-90':'Interview 90',
};

const known = id => typeof id === 'string' && Object.hasOwn(focusAreas,id);
export function readPlan(value) {
  const main = known(value?.main) ? value.main : 'mastery-24';
  const secondary = known(value?.secondary) && !overlap(main,value.secondary) ? value.secondary : '';
  const days = Array.isArray(value?.days) ? [...new Set(value.days.filter(n => Number.isInteger(n) && n >= 0 && n <= 6))].sort() : [];
  return {
    main,secondary,days:days.length ? days : [0,1,2,3,4],
    minutes:Number.isInteger(value?.minutes) && value.minutes >= 15 && value.minutes <= 360 ? value.minutes : 90,
    mode:['local','online','hybrid'].includes(value?.mode) ? value.mode : 'hybrid',
    start:isDate(value?.start) && value.start >= '2000-01-01' && value.start <= '2100-12-31' ? value.start : '',
    updatedAt:Number.isSafeInteger(value?.updatedAt) && value.updatedAt >= 0 ? value.updatedAt : 0,
  };
}
