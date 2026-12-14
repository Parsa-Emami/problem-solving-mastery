import { el,link } from './dom.mjs';

export function lessonGuide(track,item,recordHelp) {
  const box = el('details','','lesson-guide');
  const body = el('div');
  let loaded = false;
  box.append(el('summary','Study guide · opening counts as help'),body);
  box.addEventListener('toggle',async () => {
    if (!box.open || loaded) return;
    loaded = true;
    recordHelp();
    body.textContent = 'Loading example…';
    try {
      const {library,guideFor} = await import('./data/studio/lessons.mjs');
      const [key,example,variant] = guideFor(track,item);
      const cite = link(...library[key],'reference-link');
      cite.target = '_blank';
      cite.rel = 'noopener noreferrer';
      body.replaceChildren(el('h3',item.topic || 'Worked example'),el('p',example),
        el('h3','Try offline'),el('p',variant),
        el('h3','Go deeper online'),cite,
        el('p','Find the section that tests your assumption. Record its title, the claim you checked and what changed in your reasoning.'),
        el('p','Retest without help on a fresh case. Compare correctness, time and the first assumption you revised.','callout'));
    } catch {
      loaded = false;
      body.textContent = 'Example unavailable. Reconnect or refresh the offline copy, then reopen the guide.';
    }
  });
  return box;
}
