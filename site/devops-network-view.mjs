import { button,el,link } from './dom.mjs';
import { devopsTrack,exerciseRow,pageHeading,panelCard,trackHref } from './curriculum-ui.mjs';
import { networkById,networkingRubric,networkLessons } from './data/devops/network.mjs';

const docs = 'https://github.com/Parsa-Emami/problem-solving-mastery/blob/main/docs/devops-networking.md';
const lab = 'https://github.com/Parsa-Emami/problem-solving-mastery/tree/main/labs/devops-network';
const phaseTitles = {core:'Networking core',extension:'Network engineering extension'};
export const networkHref = (id = '') => '#devops/network'+(id ? '/'+id : '');
export const networkCount = state => networkLessons.filter(lesson => state.network[lesson.id]?.complete).length;
export const networkLessonsFor = day => networkLessons.filter(lesson => lesson.days.includes(day));

function sequence(kind,values) {
  const result = el(kind,'','principal-list');
  result.append(...values.map(value => el('li',value)));
  return result;
}

function exercisePrompt(lesson) {
  const disclosure = el('details','','principal-details');
  disclosure.append(el('summary','Compare after answering independently'),el('p',lesson.answer));
  return panelCard('Transfer question',el('p',lesson.question),disclosure);
}

export function createNetworkView(logEvidence) {
  return function draw(root,state,id) {
    const selected = id && networkById.get(id);
    if (selected) {
      const index = networkLessons.indexOf(selected);
      root.append(pageHeading('devops-roadmap-title',selected.title,
        selected.id+' · '+phaseTitles[selected.level]+' · '+selected.minutes+' min suggested',
        link('All networking lessons',networkHref(),'button secondary')));
      root.append(panelCard('Mental model',el('p',selected.model),el('p','Common mistake · '+selected.trap,'muted')),
        panelCard('Hands-on lab',sequence('ol',selected.procedure),el('p','Deliver · '+selected.evidence),
          button(state.network[selected.id]?.complete ? 'Review network evidence' : 'Record network evidence',() => logEvidence(selected),'button primary')),
        exercisePrompt(selected));
      const readings = el('ul','','principal-list');
      selected.reading.forEach(item => {
        const row = el('li');
        row.append(link(item.label,item.url,'reference-link'));
        readings.append(row);
      });
      const days = el('ul','','principal-list');
      selected.days.forEach(day => {
        const row = el('li');
        row.append(link('Day '+day,'#devops/exercise/DEVOPS-'+String(day).padStart(2,'0'),'reference-link'));
        days.append(row);
      });
      root.append(panelCard('Primary sources and related labs',readings,days));
      if (index+1 < networkLessons.length) {
        const next = networkLessons[index+1];
        root.append(link('Next lesson · '+next.id,networkHref(next.id),'button secondary'));
      }
      return;
    }
    root.append(pageHeading('devops-roadmap-title','Networking Lab · DevOps 60',
      'Trace packets and troubleshoot Linux, Kubernetes and cloud networks.',
      link('DevOps roadmap',trackHref(devopsTrack,'roadmap'),'button secondary')));
    if (id) root.append(el('p','Unknown lesson. Choose one below.','notice'));
    root.append(panelCard('Lab scope',
      el('p','Nine core lessons cover service troubleshooting. Five extensions explore access and routing. Distinguish simulations from hardware observations.'),
      el('p',networkCount(state)+' / 14 lessons with evidence.'),
      link('Topology and assessment guide',docs,'reference-link'),
      link('Local lab and instructions',lab,'reference-link')));
    for (const level of ['core','extension']) {
      const entries = el('ul','','devops-list');
      for (const item of networkLessons.filter(lesson => lesson.level === level)) {
        entries.append(exerciseRow(item.title,item.id+' · '+item.minutes+' min · '+(state.network[item.id]?.complete ? 'Recorded' : 'Open'),
          link('Open '+item.id,networkHref(item.id),'button secondary')));
      }
      root.append(panelCard(phaseTitles[level],entries));
    }
    root.append(panelCard('Final assessment',
      sequence('ul',networkingRubric.map(([name,points]) => name+' · '+points+' points')),
      el('p','Target 80/100. Diagnose three unseen incidents on different layers, verify recovery and retest on a changed topology. Report peer and self-assessment separately.')));
  };
}
