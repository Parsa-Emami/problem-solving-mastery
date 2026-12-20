import { caseDesk,caseSummary } from './case-desk.mjs';
import { button,el,field,link } from './dom.mjs';
import { drawWorkspaceFrame,exerciseRow,pageHeading,panelCard,trackHref } from './curriculum-ui.mjs';
import { validSpecializationWeek } from './specialization-state.mjs';

const extensions = {
  'social-90':['Account recovery','identity/7','Rehearse a lost phone and an unavailable backup device. Keep an accessible verification route and document how to dispute an unexpected binding.'],
  'red-readiness-90':['Detection quality','detection/5','Recalculate precision and recall on held-out labels. Compare missed events with the cost of a false alarm.'],
  'reverse-90':['Build provenance','supply/4','Attach source, compiler revision, flags and output identity to your own toy build. Identify which observations a provenance statement can support.'],
};
const format = new Intl.NumberFormat('en');
const idFor = index => String(index+1).padStart(2,'0');
const sourceRoot = 'https://github.com/Parsa-Emami/problem-solving-mastery';
const weekHref = (track,id) => trackHref(track,'week/'+id);
const recorded = (state,id) => Object.hasOwn(state,id);

function list(items,ordered = false) {
  const root = el(ordered ? 'ol' : 'ul','','principal-list');
  root.append(...items.map(item => {
    const row = el('li');
    if (typeof item === 'string') row.textContent = item;
    else row.append(item);
    return row;
  }));
  return root;
}

export function createSpecializationViews(track,course,store,workbench,notify) {
  const refs = keys => list(keys.map(key => link(...course.resources[key],'reference-link')));
  const detail = id => course.weeks[Number(id)-1];
  const heading = (view,title,description,...actions) => pageHeading('specialization-'+view+'-title',title,description,...actions);
  const curriculumLink = link('Project and lab guide',sourceRoot+'/blob/main/docs/specializations-90.md','reference-link status-link');

  function editEvidence(id) {
    const existing = store.value.specializations[track][id];
    const content = workbench.show(detail(id)[0],course.title+' · '+id);
    const form = el('form','','devops-evidence');
    form.append(el('p','Enter a fictional case ID, decision and anonymized outcome. Omit sensitive data and binary files.'));
    const evidence = field(form,'Evidence and outcome','textarea',{required:true,minLength:20,maxLength:2000,rows:6,value:existing?.evidence ?? ''});
    const score = field(form,'Self-score out of 100 (optional)','input',{type:'number',min:0,max:100,step:1,value:existing?.score ?? ''});
    const submit = el('button','Save evidence','button primary');
    submit.type = 'submit';
    form.append(submit,button('Cancel',workbench.dismiss));
    form.addEventListener('submit',async event => {
      event.preventDefault();
      const note = evidence.value.trim();
      if (note.length < 20) {
        notify('Write at least 20 characters describing the outcome and supporting evidence.');
        evidence.focus();
        return;
      }
      submit.disabled = true;
      const saved = await store.commit(state => {
        state.specializations[track][id] = {evidence:note,score:score.value === '' ? null : Number(score.value),updatedAt:Date.now()};
      });
      workbench.dismiss();
      notify(saved ? 'Evidence saved as a self-assessment.' : 'Saved in this tab. Export a backup from Progress.');
    });
    content.append(form);
  }

  function weekList(root,state,roadmap) {
    for (const [phase,title] of course.stages.entries()) {
      const entries = el('ul','','devops-list');
      for (const [index,week] of course.weeks.entries()) {
        if (Math.floor(index/4) !== phase) continue;
        const id = idFor(index);
        const title = 'Week '+format.format(index+1)+' · '+week[0];
        const subtitle = (recorded(state,id) ? 'Evidence recorded · ' : '')+(roadmap ? week[1] : week[4]);
        entries.append(exerciseRow(title,subtitle,link('Open week '+format.format(index+1),weekHref(track,id),'button secondary')));
      }
      root.append(panelCard(title,entries));
    }
  }

  function lesson(root,state,id) {
    const [title,model,build,verify,artifact,question,answer,sources] = detail(id);
    const index = Number(id);
    const reveal = el('details','','principal-details');
    reveal.append(el('summary','Compare after answering independently'),el('p',answer));
    const previous = index > 1 ? [link('Previous week',weekHref(track,idFor(index-2)),'button secondary')] : [];
    const next = index < 12 ? [link('Next week',weekHref(track,idFor(index)),'button secondary')] : [];
    const evidenceButton = button(recorded(state,id) ? 'Edit evidence' : 'Record evidence',() => editEvidence(id),'button primary');
    evidenceButton.dataset.dialogReturn = track+'-week-'+id;
    root.append(heading('practice','Week '+format.format(index)+' · '+title,course.title,
      link('All weeks',trackHref(track,'practice'),'button secondary')),
      ...(course.cases ? [caseDesk(course.cases[index-1],id,store)] : []),
      panelCard('Concept and boundaries',el('p',model),el('p',course.scope,'muted')),
      panelCard('Practical assignment',list([build,verify],true),el('p','Deliver · '+artifact),
        evidenceButton),
      panelCard('Retrieval practice',el('p',question),reveal),
      panelCard('Primary sources for this week',refs(sources)),
      panelCard('Transfer lab',el('p','Offline · Close the reference answer. Apply the model to a new case and write the observation that would change your decision.'),
        el('p','Online · Compare your artifact with one linked section. Cite the section, explain one disagreement and repeat the check with a consenting peer.')),
      ...previous,...next);
  }

  return {
    draw(view,target,state,today,{route}) {
      target.replaceChildren();
      if (view === 'workspace') {
        const count = Object.keys(state).length;
        const next = course.weeks.findIndex((_,index) => !recorded(state,idFor(index)));
        drawWorkspaceFrame({title:course.hero[0],accent:course.hero[1],context:'12 weeks · Evidence-based practice',
          description:course.intro,
          action:{label:next < 0 ? 'Review the roadmap' : 'Open next week',
            run:() => { location.hash = next < 0 ? trackHref(track,'roadmap') : weekHref(track,idFor(next)); }},
          stats:[
            {label:'Weeks',value:12,detail:'Three four-week stages',destination:'roadmap'},
            {label:'Practice hours',value:'96–120',detail:'8–10 hours per week',destination:'practice'},
            {label:'Evidence recorded',value:count+'/12',detail:'Self-reported work',destination:'progress',meter:{total:12,completed:count}},
          ]},track,today);
        target.append(panelCard('Start here',el('p',course.intro),el('p',course.scope),el('p',course.prerequisites),
          el('p','Use twelve practice weeks and six flexible days for recovery and retesting. Seek independent review before drawing conclusions about proficiency.'),
          curriculumLink,
          link('Take the baseline',weekHref(track,'01'),'button secondary')));
        const stages = el('div','','stage-grid');
        course.stages.forEach((name,i) => {
          const stage = link('',weekHref(track,idFor(i*4)),'stage-tile');
          const count = course.weeks.slice(i*4,i*4+4).filter((_,j) => recorded(state,idFor(i*4+j))).length;
          stage.append(el('span','Weeks '+(i*4+1)+'–'+(i*4+4),'mono'),el('strong',name),el('span',count+' of 4 recorded'));
          stages.append(stage);
        });
        const [name,path,task] = extensions[track];
        target.append(panelCard('2027 practice · '+name,el('p',task),
          link('Open related case','#security/course/'+path,'button secondary')));
        target.prepend(stages);
        return;
      }
      if (view === 'practice') {
        const id = route.startsWith('week/') ? route.slice(5) : '';
        if (validSpecializationWeek(id)) return lesson(target,state,id);
        target.append(heading(view,'Weekly practice · '+course.title,'Two tasks, a transfer question and a reviewable artifact each week.'));
        if (id) target.append(el('p','Unknown week. Choose one below.','notice'));
        weekList(target,state,false);
        return;
      }
      if (view === 'roadmap') {
        target.append(heading(view,'Roadmap · '+course.title,'12 weeks, three evidence gates and six reserve days.'),
          panelCard('Weekly rhythm',list(['Spend two hours on a baseline and primary sources. Begin from memory.',
            'Spend four hours building or analyzing offline. Record predictions before revealing explanations.',
            'Use two hours for measurement and counterexamples. Add up to two hours of peer review.',
            'Test fresh inputs after 1, 7 and 21 days. Record which assumptions changed.'],true),el('p',course.tools),curriculumLink),
          panelCard('Final assessment',list(course.rubric.map(([name,points]) => name+' · '+format.format(points))),
            el('p','Aim for 80/100 and one independent reproduction. Browser scores are self-reported.'),
            link('Open capstone',weekHref(track,'12'),'button secondary')));
        weekList(target,state,true);
        target.append(panelCard('Primary source library',refs(Object.keys(course.resources))));
        return;
      }
      target.append(heading(view,'Progress · '+course.title,'Work stays in this browser. Use the shared backup to move between devices.'),
        ...(course.cases ? [caseSummary(course,store.value.caseDecisions)] : []),
        panelCard('Evidence gates',list([4,8,12].map(week => {
          const id = idFor(week-1);
          const record = state[id];
          const label = 'Week '+format.format(week)+(record
            ? ' · Evidence recorded'+(record.score === null ? '' : ' · '+format.format(record.score)+'/100 self-score')
            : ' · No evidence yet');
          return link(label,weekHref(track,id),'reference-link');
        })),el('p','Keep reviewer observations, date and limitations separate from self-scores.')),
        panelCard('Evidence log',list(course.weeks.map(([title],index) => {
          const id = idFor(index);
          const record = state[id];
          return link(format.format(index+1)+' · '+title+(record ? ' · Recorded' : ' · Open'),weekHref(track,id),'reference-link');
        }))));
    },
  };
}
