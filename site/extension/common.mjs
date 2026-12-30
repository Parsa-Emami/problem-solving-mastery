import { $,el,button,link,field,choice } from '../dom.mjs';
export { $,el,button,link,field };
export const main = $('#main');
export const fa = n => n.toLocaleString('fa-IR');
export const day = (date=new Date()) => new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tehran'}).format(date);
export const daysLater = (date,n) => new Date(Date.parse(date)+n*86400000).toISOString().slice(0,10);

export function block(type,classes,...children) {
  const node = el(type,'',classes);
  node.append(...children);
  return node;
}
export const card = (...children) => block('section','card stack',...children);
export const row = (...children) => block('div','row',...children);
export const grid = (...children) => block('div','grid',...children);
export const fold = (title,...children) => block('details','stack',el('summary',title),...children);
export const p = (s,c='') => Object.assign(el('p',s,c),{dir:'auto'});
export const en = (s,c='') => Object.assign(p(s,c),{lang:'en',dir:'ltr'});
export const action = (s,url,primary=false) => link(s,url,'action'+(primary?' primary':''));
export const submit = (s,fn) => button(s,fn,'primary');
export function select(parent,title,items,current,change) {
  const input = field(parent,title,'select');
  for (const [value,label] of items) choice(input,value,label);
  input.value = current;
  if(change) input.onchange = () => change(input.value);
  return input;
}
export function note(parent,title,value,update,attrs={}) {
  const input = field(parent,title,'textarea',{rows:3,maxLength:4000,dir:'auto',value:value||'',...attrs});
  input.oninput = () => update(input.value);
  return input;
}
export function screen(tab,title,...children) {
  main.replaceChildren(...children);
  document.title = title+' · Mastery Lab';
  for(const a of document.querySelectorAll('nav a')) {
    if(a.hash.split('/')[0]==='#'+tab) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  window.scrollTo(0,0);
  main.focus({preventScroll:true});
}

function warn(text) {
  $('#alert').hidden = false;
  $('#alert').textContent = text;
}

// Never replace unreadable or more recent records. Keep the in-memory copy exportable.
export function notebook(key,initial) {
  let latest = null, writable = true, state = initial;
  try {
    latest = localStorage.getItem(key);
    if(latest !== null) {
      const parsed = JSON.parse(latest);
      if (!parsed || Object.keys(initial).some(k => !Object.hasOwn(parsed,k) ||
          parsed[k]===null || typeof parsed[k]!==typeof initial[k] || Array.isArray(parsed[k])!==Array.isArray(initial[k]))) throw Error();
      state = parsed;
    }
  } catch {
    writable = false;
    warn('دفتر محلی خوانده نشد. تغییرات فقط در این صفحه می‌مانند. پیش از خروج، یادداشت‌ها را بگیر.');
  }
  function save() {
    if(!writable) return;
    try {
      if(latest!==localStorage.getItem(key)) {
        writable = false;
        warn('دفتر در پنجرهٔ دیگری تغییر کرده است. از این پنجره خروجی بگیر و صفحه را تازه کن تا دادهٔ قبلی حفظ شود.');
        return;
      }
      const next = JSON.stringify(state);
      localStorage.setItem(key,next);
      latest = next;
    } catch {
      writable = false;
      warn('ذخیره در این مرورگر ممکن نیست. پیش از خروج، یادداشت‌ها را بگیر.');
    }
  }
  $('#backup').onclick = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));
    const download = link('',url);
    download.download = key+'-'+day()+'.json';
    download.click();
    setTimeout(()=>URL.revokeObjectURL(url),5000);
  };
  return {state,save};
}

export function route(render) {
  const show = () => {
    if (location.hash==='#main') {
      main.focus();
      return;
    }
    render(...location.hash.slice(1).split('/'));
  };
  // Keep the route in the URL when using the skip link.
  $('.skip').onclick = e => {e.preventDefault();main.focus();};
  window.addEventListener('hashchange',show);
  show();
}
