// The ID, not the label, is the durable key for routes, notebooks and studio sessions.
export const names=Object.freeze({
  "mastery-24": "Problem Solving & Algorithms",
  "principal-90": "Principal Engineering",
  "devops-60": "DevOps & Reliability",
  "backend": "Backend Systems",
  "q1": "Architecture & Full Stack",
  "academy": "Engineering Projects",
  "node": "Node.js Fundamentals",
  "security": "Security Engineering",
  "red-readiness-90": "Red Team Readiness & Defense",
  "reverse-90": "Reverse Engineering Foundations",
  "social-90": "Social Engineering Defense",
  "interview-90": "Technical Interviews"
});
export const length=Object.freeze({
  'mastery-24':'24 weeks','principal-90':'90 days','devops-60':'60 days',backend:'90 days',
  q1:'Q1 2027 · 90 days',academy:'17 courses',node:'12 sessions',security:'2027 · 10 courses',
  'red-readiness-90':'12 weeks','reverse-90':'12 weeks','social-90':'12 weeks','interview-90':'90 days'
});
export const languages={nl:'Dutch',sv:'Swedish',fr:'French',de:'German',nb:'Norwegian'};
export const languageKey=route=>{
  const [area,key,part]=route.split('/');
  if(area!=='europe') return;
  const id=['talk','start'].includes(key)?part:key;
  return Object.hasOwn(languages,id)?id:undefined;
};
