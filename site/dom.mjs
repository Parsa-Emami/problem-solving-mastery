export const $ = selector => document.querySelector(selector);

export function el(tag,text = '',className = '') {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

export function button(label,action,className = 'button secondary') {
  const node = el('button',label,className);
  node.type = 'button';
  node.addEventListener('click',action);
  return node;
}

export function link(title,url,className = '') {
  const node = el('a',title,className);
  node.href = url;
  return node;
}

export function field(parent,label,tag,attributes = {}) {
  const wrapper = el('label',label);
  const input = el(tag);
  for (const [name,value] of Object.entries(attributes)) input[name] = value;
  wrapper.append(input);
  parent.append(wrapper);
  return input;
}

export function check(parent,label,active) {
  const wrapper = el('label','','check-row');
  const input = el('input');
  input.type = 'checkbox';
  input.checked = Boolean(active);
  wrapper.append(input,document.createTextNode(label));
  parent.append(wrapper);
  return input;
}

export function choice(select,value,title) {
  const option = el('option',title);
  option.value = value;
  select.append(option);
}
