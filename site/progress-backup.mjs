import { $,button,el,link } from './dom.mjs';
import { localDate } from './data/calendar.mjs';
import { contentVersion } from './data/principal/rules.mjs';
import { mergeState,readState } from './model.mjs';

const maxBackupBytes = 8_000_000;

async function checksum(value) {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  const result = await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(result),byte => byte.toString(16).padStart(2,'0')).join('');
}

export function mountProgressBackup(store,workbench) {
  $('#export').addEventListener('click',async () => {
    try {
      const backup = {...store.value,schemaVersion:2,contentVersion,exportedAt:new Date().toISOString()};
      backup.checksum = await checksum(backup);
      const url = URL.createObjectURL(new Blob([JSON.stringify(backup,null,2)],{type:'application/json'}));
      const file = link('',url);
      file.download = 'mastery-progress-'+localDate()+'.json';
      file.click();
      setTimeout(() => URL.revokeObjectURL(url),1000);
      $('#backup-status').textContent = 'Backup created.';
    } catch (error) {
      $('#backup-status').textContent = 'Could not export progress. '+String(error.message).slice(0,140);
    }
  });
  $('#import').addEventListener('click',() => $('#import-file').click());
  $('#import-file').addEventListener('change',async event => {
    const [file] = event.target.files;
    event.target.value = '';
    if (!file) return;
    try {
      if (file.size > maxBackupBytes) throw Error('Backup exceeds the 8 MB import limit.');
      const {checksum:expected,...raw} = JSON.parse(await file.text());
      if (expected !== undefined && (typeof expected !== 'string' || await checksum(raw) !== expected)) {
        throw Error('The backup checksum does not match.');
      }
      if (raw.schemaVersion !== undefined && raw.schemaVersion !== raw.version) throw Error('Unknown backup schema.');
      const incoming = readState(raw);
      const primary = store.value;
      const collections = [
        ['Applied exercises',primary.applied,incoming.applied],
        ['Engineering · Node.js, Backend 90 and Q1 2027 plus Academy',primary.engineering,incoming.engineering],
        ['Professional reviews and follow-ups',primary.professional,incoming.professional],
        ['Transfer labs and retests',primary.transfer,incoming.transfer],
        ['Languages, relocation and foundations',primary.europe,incoming.europe],
        ['Private role screens',primary.roles,incoming.roles],
        ['24-week attempts',primary.attempts,incoming.attempts],
        ['Calibration submissions',primary.calibration,incoming.calibration],
        ['Principal attempts',primary.principal.attempts,incoming.principal.attempts],
        ['Original Principal reviews',primary.principal.reviews,incoming.principal.reviews],
        ['Principal retest attempts',primary.principal.reviewAttempts,incoming.principal.reviewAttempts],
        ['Panel feedback',primary.principal.panelFeedback,incoming.principal.panelFeedback],
        ['Artifacts',primary.principal.artifacts,incoming.principal.artifacts],
        ['Decisions',primary.principal.decisions,incoming.principal.decisions],
        ['Interview attempts',primary.interview.attempts,incoming.interview.attempts],
        ['Interview retests',primary.interview.reviews,incoming.interview.reviews],
        ['Interview gate evidence',primary.interview.gates,incoming.interview.gates],
        ['DevOps day evidence',primary.devops.days,incoming.devops.days],
        ['DevOps gate evidence',primary.devops.gates,incoming.devops.gates],
        ['Networking lab evidence',primary.devops.network,incoming.devops.network],
        ['Red Team Readiness',primary.specializations['red-readiness-90'],incoming.specializations['red-readiness-90']],
        ['Security and DevOps field checks',primary.field,incoming.field],
        ['First case decisions',primary.caseDecisions,incoming.caseDecisions],
        ['Social Engineering Defense',primary.specializations['social-90'],incoming.specializations['social-90']],
        ['Reverse Engineering 90',primary.specializations['reverse-90'],incoming.specializations['reverse-90']],
      ];
      const preview = workbench.show('Preview backup merge','Portable progress');
      preview.append(el('p','Backup schema '+raw.version+(raw.exportedAt ? ' · '+String(raw.exportedAt).slice(0,28) : '')));
      const differences = el('ul','','principal-list');
      for (const [label,current,backup] of collections) {
        const ids = Object.keys(backup);
        const fresh = ids.filter(id => !Object.hasOwn(current,id)).length;
        differences.append(el('li',label+' · '+fresh+' new · '+(ids.length-fresh)+' existing'));
      }
      const labRuns = Object.values(incoming.field).filter(item => item.lastRun).length;
      if (labRuns) differences.append(el('li','Order API · '+labRuns+' weekly policies · first and latest runs merge independently'));
      if (incoming.plan.updatedAt) {
        const plan = incoming.plan;
        differences.append(el('li','Weekly plan · '+plan.days.length+' days × '+plan.minutes+' min · '+plan.mode));
      }
      preview.append(differences,el('p','First case decisions keep the earliest entry. Weekly evidence and the study plan keep the latest version. Professional reviews keep the newest baseline and its related notes. Settings, notes and drafts can also be updated.','muted'));
      preview.append(button('Merge backup',async event => {
        event.currentTarget.disabled = true;
        const saved = await store.commit(state => mergeState(state,incoming));
        workbench.dismiss();
        $('#backup-status').textContent = saved ? 'Backup merged into your progress.' : 'Backup restored in this tab. Local saving is blocked.';
      },'button primary'));
      preview.append(button('Cancel merge',workbench.dismiss));
    } catch (error) {
      $('#backup-status').textContent = error instanceof SyntaxError
        ? 'Choose a valid Mastery Lab JSON backup under 8 MB.'
        : String(error.message).slice(0,180);
    }
  });
}
