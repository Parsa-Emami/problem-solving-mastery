export const titles={
  architecture:'Software Architecture',
  design:'System Design',
  fullstack:'Full Stack Software Engineer',
};
export const quarterAreas={q1:'Q1 2027 · All three courses',...titles};
export const quarterStart='2027-01-01';
export const quarterEnd='2027-03-31';
export const quarterDefaults={main:'q1',minutes:120,start:quarterStart,days:[0,1,2,3,4,5,6]};
export const overlap=(a,b)=>a===b || a==='q1' && Object.hasOwn(titles,b) || b==='q1' && Object.hasOwn(titles,a);
export const isQuarter=key=>Object.hasOwn(quarterAreas,key);
