import { $,button,el,field,link } from './dom.mjs';
import { localDate } from './data/calendar.mjs';
import { calibrationTopics,forms,questionsFor } from './data/calibration.mjs';
import { calibrationDue,canSubmitCalibration,readCalibration,scoreCalibration } from './calibration-model.mjs';

const submitButton = label => Object.assign(el('button',label,'button primary'),{type:'submit'});

export function createCalibrationView(store,workbench) {
  function feedback(form,submission,principal) {
    const report = scoreCalibration(form,submission);
    const root = workbench.show('Calibration results',forms[form]);
    const score = el('h3',report.correct+' / '+report.total+' correct');
    score.tabIndex = -1;
    root.append(score,el('p','Forecast '+report.forecast+'% · actual '+report.percent+'% · confidence error '+report.error+' points.','muted'));
    for (const band of report.bands) root.append(el('p',band.label+' · '+band.correct+' / '+band.total));
    const items = [...report.results].sort((a,b) => Number(a.passed)-Number(b.passed));
    for (const item of items) {
      const topic = calibrationTopics.find(value => value.id === item.id);
      const [scenario,reasoning,prompt] = topic.worked;
      const panel = el('details','','calibration-item');
      panel.append(
        el('summary',item.title+' · '+(item.passed ? 'Correct' : 'Revisit')),
        el('p',item.prompt),
        el('p','Your answer: '+item.options[item.chosen]),
        el('p','Expected answer: '+item.options[item.correct]),
        el('p',item.why),
        el('h4','Worked example'),
        el('p',scenario),
        el('p',reasoning),
        el('p','Explain from memory: '+prompt,'callout'),
        link('Practice '+item.title,'#exercise/'+(principal ? topic.practice : topic.legacy),'reference-link'),
      );
      root.append(panel);
    }
    score.focus();
  }

  function open(form,principal) {
    const saved = store.value.calibration[form];
    if (saved) return feedback(form,saved,principal);
    if (!canSubmitCalibration(store.value.calibration,form,localDate())) return;
    const root = workbench.show(forms[form],'Calibration Lab');
    const intro = el('p','Answer 12 scenario questions independently. Explanations unlock when you submit; the first submission is retained.');
    const start = el('form','','form');
    const prediction = field(start,'Predict your score (0–100%)','input',{type:'number',min:0,max:100,step:1,required:true});
    start.append(submitButton('Begin questions'));
    root.append(intro,start);
    start.addEventListener('submit',event => {
      event.preventDefault();
      const forecast = prediction.valueAsNumber;
      const formRoot = el('form','','form calibration-questions');
      const heading = el('h3','Choose one answer for each scenario');
      heading.tabIndex = -1;
      formRoot.append(heading,el('p','Score forecast: '+forecast+'%.','muted'));
      const questions = questionsFor(form);
      for (const item of questions) {
        const group = el('fieldset');
        group.append(el('legend',item.title));
        const prompt = el('p',item.prompt);
        prompt.id = 'question-'+item.id;
        group.setAttribute('aria-describedby',prompt.id);
        group.append(prompt);
        item.options.forEach((option,index) => {
          const label = el('label','','calibration-option');
          const radio = Object.assign(el('input'),{type:'radio',name:item.id,value:index,required:true});
          label.append(radio,document.createTextNode(option));
          group.append(label);
        });
        formRoot.append(group);
      }
      const submit = submitButton('Score my answers');
      formRoot.append(submit);
      formRoot.addEventListener('submit',async event => {
        event.preventDefault();
        submit.disabled = true;
        try {
          const values = new FormData(formRoot);
          const date = localDate();
          const answers = Object.fromEntries(questions.map(item => [item.id,Number(values.get(item.id) ?? NaN)]));
          const persisted = await store.commit(state => {
            if (!canSubmitCalibration(state.calibration,form,date)) return;
            state.calibration = readCalibration({...state.calibration,[form]:{date,answers,forecast,updatedAt:Date.now()}});
          });
          const submission = store.value.calibration[form];
          if (submission) {
            feedback(form,submission,principal);
            if (!persisted) root.append(el('p','Progress is available in this tab. Export a backup to keep it.','notice'));
          }
        } finally {
          submit.disabled = false;
        }
      });
      intro.remove();
      start.replaceWith(formRoot);
      heading.focus();
    });
  }

  function draw(view,entries,today,principal) {
    if (view !== 'practice' && view !== 'progress') return;
    const root = $(view === 'practice' ? '#calibration' : '#calibration-progress');
    const due = calibrationDue(entries);
    const baseline = scoreCalibration('baseline',entries.baseline);
    const transfer = scoreCalibration('transfer',entries.transfer);
    root.replaceChildren(el('h2','Calibration Lab'));
    if (view === 'practice') {
      root.append(el('p','Compare a scored baseline with an unseen transfer form after seven days. Each covers six problem-solving and six Principal engineering scenarios.','muted'));
      const repository = $('[data-repository]').href;
      root.append(link('Local implementation drills',repository+'/blob/main/labs/foundations/README.md','reference-link'));
    }
    for (const [form,report] of [['baseline',baseline],['transfer',transfer]]) {
      if (report) {
        const summary = el('p',forms[form]+' · '+report.correct+' / '+report.total+' · confidence error '+report.error+' points.');
        root.append(summary);
      }
    }
    if (transfer) {
      const delta = transfer.correct-baseline.correct;
      root.append(el('p','Change across forms: '+(delta > 0 ? '+' : '')+delta+' correct. This compares the two practice forms.','muted'));
    } else if (due && due > today) {
      root.append(el('p','Delayed transfer opens '+due+' (Tehran date). Use the worked examples and practice links in the meantime.','muted'));
    }
    if (view === 'progress' && !baseline) root.append(link('Open Calibration Lab','#calibration','button secondary'));
    else {
      const actions = el('div','','utility-actions');
      for (const form of Object.keys(forms)) {
        const saved = entries[form];
        if (saved || canSubmitCalibration(entries,form,today)) {
          const label = saved ? 'Review '+forms[form] : 'Start '+forms[form];
          const control = button(label,() => open(form,principal));
          control.dataset.dialogReturn = 'calibration-'+view+'-'+form;
          actions.append(control);
        }
      }
      root.append(actions);
    }
  }

  return {draw};
}
