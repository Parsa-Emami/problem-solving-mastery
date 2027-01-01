import {foundation,foundationSources} from './foundation.mjs';
import {product,productSources} from './product.mjs';
import {operations,operationsSources} from './operations.mjs';
import {enterprise,enterpriseSources} from './enterprise.mjs';
import {platform,platformSources} from './platform.mjs';
import {roles} from './roles.mjs';

export const weeks=[...foundation,...product,...operations].map(u=>({...u,id:String(u.week)}));
export const workshops=[...enterprise,...platform];
export const units=new Map([...weeks,...workshops].map(u=>[u.id,u]));
export const sources={...foundationSources,...productSources,...operationsSources,...enterpriseSources,...platformSources};
export const roleMap=new Map(roles.map(r=>[r.id,r]));
export const additions={
  cyber:['mail','trace'],engineer:['aws','pipeline'],senior:['pipeline','review','ml'],
  backend:['pipeline'],central:['aws','review','ml'],specialist:['mainframe','recert'],stores:['pipeline','review']
};
export const phases=['مبانی سیستم و بک‌اند','امنیت محصول و فروشگاه','امنیت سازمانی و عملیات','کارگاه‌های تخصصی'];
export const phase=u=>u.week?Math.floor((u.week-1)/8):3;
export function pathFor(id){
  const role=roleMap.get(id);
  return role?[...role.weeks.map(String),...additions[id]].map(key=>units.get(key)):[...units.values()];
}
export const training=[
  ['Harvard · CS50 Cybersecurity','https://cs50.harvard.edu/cybersecurity/','پیش از هفتهٔ ۱، بخش‌های حساب و داده را ببین. برای یک حساب فرضی، دارایی و روش بازیابی بنویس.'],
  ['Microsoft Learn · Security, compliance & identity','https://learn.microsoft.com/en-us/training/paths/describe-concepts-of-security-compliance-identity/','قبل از هفتهٔ ۴، تفاوت اعتبارسنجی هویت و تعیین مجوز را با مثال تیم پشتیبانی توضیح بده.'],
  ['Harvard · CS50 SQL','https://cs50.harvard.edu/sql/','کنار هفتهٔ ۶، درس‌های طراحی و نوشتن را کار کن و محدودیت موجودی را به آزمون تبدیل کن.'],
  ['MIT · Distributed Systems 6.5840','https://pdos.csail.mit.edu/6.824/','برای تعمیق هفتهٔ ۷، هنگام مطالعهٔ تحمل خطا وضعیت درخواست پس از قطع پاسخ را رسم کن.'],
  ['Google · Building Secure and Reliable Systems','https://google.github.io/building-secure-and-reliable-systems/','در هفته‌های ۸ و ۲۴، یک تصمیم دسترسی را در حالت عادی و زمان بازیابی مقایسه کن.'],
  ['OWASP Developer Guide','https://devguide.owasp.org/','در هفتهٔ ۱۰ یک قاعدهٔ کدنویسی امن را به بازخورد قابل اجرا در بازبینی تبدیل کن.'],
  ['OWASP Top 10 · 2025','https://owasp.org/www-project-top-ten/','در هفتهٔ ۱۶ یکی از دسته‌های ریسک را به الزام نسخه‌دار ASVS و آزمون مشخص وصل کن.'],
  ['Kubernetes Basics','https://kubernetes.io/docs/tutorials/kubernetes-basics/','برای هفتهٔ ۱۸، پیش از بررسی مجوز، رابطهٔ بار کاری، سرویس و نسخهٔ مستقر را ترسیم کن.'],
  ['Google SRE Workbook · Alerting on SLOs','https://sre.google/workbook/alerting-on-slos/','هفتهٔ ۱۹ را با مقایسهٔ حساسیت، دقت و زمان کشف دو سیاست تکمیل کن.']
];
export const rubric=[
  'دامنه و فرض‌ها را مشخص کرده‌ام و هر سه خروجی پروژه را تحویل داده‌ام.',
  'هر سه آزمون پذیرش را با ورودی، انتظار و نتیجهٔ واقعی قابل تکرار ثبت کرده‌ام.',
  'حالت شکست یا مرزی، روش توقف و بازگشت امن را آزمایش کرده‌ام.',
  'با تغییر شرط، پیش‌بینی قبلی و نتیجهٔ اجرای تازه را مقایسه کرده‌ام.',
  'تصمیم و هزینهٔ آن را برای یک بازبین توضیح داده‌ام و بازخورد و اصلاح را ثبت کرده‌ام.'
];
