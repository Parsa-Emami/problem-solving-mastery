// Only the small planner index belongs in the application shell.
export const areas = {
  craft:'Software Engineer 1% · Engineering judgment',
  archlab:'Software Architecture · Evolution',
  stacklab:'Full Stack · Reliable delivery',
  ops:'DevOps · Platform operations',
  cloudlab:'Cloud Engineering · AWS, Azure and Google Cloud',
  devsecops:'DevSecOps · Release assurance',
  ceh:'CEH · Defensive companion',
  pen200:'PEN-200 · Assessment governance',
  pen210:'PEN-210 · Wireless assurance',
  web200:'WEB-200 · Web controls',
  soc200:'SOC-200 · Defensive analysis',
  th200:'TH-200 · Detection evaluation',
  ir200:'IR-200 · Incident response',
  pen300:'PEN-300 · Control resilience',
  web300:'WEB-300 · Secure code review',
  exp301:'EXP-301 · Memory safety',
  ai300:'AI-300 · AI assurance',
};
export const isAcademy=key=>Object.hasOwn(areas,key);
export const lengthFor=key=>key==='ceh'?28:/\d$/.test(key)?8:16;
export function validAcademyId(id) {
  const [key,n]=id.split('/');
  return isAcademy(key) && /^[1-9]\d?$/.test(n) && +n<=lengthFor(key) && id===key+'/'+n;
}
