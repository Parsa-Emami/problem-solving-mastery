import { addDays,daysBetween } from './data/calendar.mjs';
import { artifactTypes,capstoneDeliverables,competencies,rubric } from './data/principal/catalog.mjs';
import { capstoneGate,exerciseById,exercises,sections,weeks } from './data/principal/index.mjs';
import { principalScore } from './principal-state.mjs';

export { emptyPrincipal,mergePrincipal,principalScore,readPrincipal,reviewerRoles } from './principal-state.mjs';

export function meetsRubric(scores) {
  return principalScore(scores) >= 85 && rubric.every(([id,,max]) => scores[id] >= Math.ceil(max*0.7));
}

export function qualifies(attempt) {
  return attempt?.verified === true && !attempt.aided && !attempt.hint && !attempt.repeated
    && attempt.evidence.trim().length >= 8 && meetsRubric(attempt.scores);
}

function compareDate(a,b) {
  return a.date.localeCompare(b.date) || (a.submittedAt ?? a.updatedAt)-(b.submittedAt ?? b.updatedAt) || a.id.localeCompare(b.id);
}

export function hasGateEvidence(result) {
  return Boolean(result?.verified.length && (result.original || result.verified.length >= 2));
}

export function reportPrincipal(state,today,budget = state.settings.budget) {
  const byExercise = new Map();
  const reviews = new Map();
  for (const [id,attempt] of Object.entries(state.attempts)) {
    if (attempt.date > today) continue;
    const group = byExercise.get(attempt.exerciseId) ?? [];
    group.push({...attempt,id});
    byExercise.set(attempt.exerciseId,group);
  }
  for (const group of byExercise.values()) {
    group.sort((a,b) => Number(Boolean(a.repeated))-Number(Boolean(b.repeated)) || compareDate(a,b));
    group.slice(1).forEach(attempt => { attempt.repeated = true; });
  }
  for (const [id,review] of Object.entries({...state.reviews,...state.reviewAttempts})) {
    if (review.date > today) continue;
    const group = reviews.get(review.attemptId) ?? [];
    group.push({...review,id,exerciseId:state.attempts[review.attemptId].exerciseId});
    reviews.set(review.attemptId,group);
  }

  for (const group of reviews.values()) group.sort(compareDate);
  const evidenceByExercise = new Map();
  const due = [];
  for (const [exerciseId,attempts] of byExercise) {
    const item = exerciseById.get(exerciseId);
    const original = attempts.find(qualifies);
    const anchor = original ?? attempts[0];
    let lastDate = anchor.date;
    const verified = [];
    for (const offset of item.reviewIntervals) {
      const entries = reviews.get(anchor.id)?.filter(review => review.offset === offset) ?? [];
      const target = addDays(anchor.date,offset);
      const nextDay = addDays(lastDate,1);
      const date = target > nextDay ? target : nextDay;
      const entry = entries.find(review => review.date >= date && qualifies(review));
      if (entry) {
        verified.push(entry);
        lastDate = entry.date;
      } else {
        const latest = entries.at(-1);
        const retry = latest ? addDays(latest.date,1) : date;
        const eligible = retry > date ? retry : date;
        if (eligible <= today) due.push({item,attemptId:anchor.id,offset,due:eligible,sequence:entries.length+1});
        break;
      }
    }
    const first = attempts[0];
    const independent = original ?? (verified.length >= 2 ? verified[0] : undefined);
    const observed = independent ?? (first.verified && !first.aided && !first.hint && !first.repeated ? first : undefined);
    evidenceByExercise.set(exerciseId,{original,anchor,verified,first,independent,observed});
  }
  due.sort((a,b) => a.due.localeCompare(b.due) || Number(b.item.core)-Number(a.item.core) || a.item.day-b.item.day);
  const selected = exercises.filter(item => item.stretch <= budget);
  const core = exercises.filter(item => item.core);
  const covered = item => evidenceByExercise.has(item.id);
  const artifacts = Object.values(state.artifacts).filter(item => item.verified);
  const deliverables = capstoneDeliverables.map(item => ({
    ...item,count:artifacts.filter(artifact => artifact.deliverables.includes(item.id) && (!item.type || artifact.type === item.type)).length,
  }));
  const documented = deliverables.filter(item => item.count >= item.minimum).length;
  const gate = id => hasGateEvidence(evidenceByExercise.get(id));
  const passed = new Set(weeks.filter(week => gate(week.gate)
    && artifacts.some(artifact => artifact.type === week.artifact && artifact.exerciseId === week.gate)).map(week => week.id));
  const competencyScores = competencies.map(competency => {
    const relevant = core.filter(item => item.competencies.includes(competency.id));
    const outcomes = relevant.map(item => evidenceByExercise.get(item.id)).filter(Boolean);
    const qualified = outcomes.filter(item => item.independent);
    const observed = outcomes.filter(item => item.observed);
    return {...competency,count:qualified.length,total:relevant.length,
      score:Math.round(mean(relevant.map(item => principalScore(evidenceByExercise.get(item.id)?.independent?.scores)))),
      average:observed.length ? Math.round(mean(observed.map(item => principalScore(item.observed.scores)))) : null,
    };
  }).sort((a,b) => a.score-b.score || b.total-a.total || a.title.localeCompare(b.title));

  const assessments = core.filter(item => item.assessment);
  const independentPoints = items => mean(items.map(item => principalScore(evidenceByExercise.get(item.id)?.independent?.scores)));
  const coreRetention = mean(core.map(item => principalScore(evidenceByExercise.get(item.id)?.verified.at(-1)?.scores)));
  const expectedTypes = Object.keys(artifactTypes);
  const artifactCoverage = 100*expectedTypes.filter(type => artifacts.some(item => item.type === type)).length/expectedTypes.length;
  const independent = core.filter(item => evidenceByExercise.get(item.id)?.independent);
  const dimensions = keys => mean(core.map(item => {
    const scores = evidenceByExercise.get(item.id)?.independent?.scores;
    return mean(rubric.filter(([id]) => keys.includes(id)).map(([id,,max]) => 100*(scores?.[id] ?? 0)/max));
  }));
  const implementation = dimensions(['implementation']);
  const tradeoffs = dimensions(['tradeoffs','communication']);
  const quality = dimensions(['measurement']);
  const consistency = 100*independent.filter(item => {
    const evidence = evidenceByExercise.get(item.id);
    return evidence.independent.artifactIds.some(id => state.artifacts[id]?.verified) || evidence.verified.length > 0;
  }).length/core.length;
  const attempts = [...byExercise.values()].flat();
  const calibration = [...evidenceByExercise.values()].filter(({first}) => !first.aided && !first.hint)
    .map(({first}) => Math.abs(first.confidenceBefore-principalScore(first.scores)));
  const capstoneMilestones = core.filter(item => item.domain === 'capstone' && item.id !== capstoneGate);
  const ready = passed.size === weeks.length && gate(sections.at(-2).gate)
    && documented === deliverables.length && capstoneMilestones.every(item => evidenceByExercise.get(item.id)?.independent)
    && gate(capstoneGate);
  const stretch = selected.filter(item => !item.core);
  return {
    byExercise,evidenceByExercise,due,passed,competencyScores,selected,deliverables,documented,ready,
    coreTotal:core.length,coreCompleted:core.filter(covered).length,stretchTotal:stretch.length,stretchCompleted:stretch.filter(covered).length,
    coverage:Math.round(100*core.filter(covered).length/core.length),
    independent:Math.round(independentPoints(core)),retention:Math.round(coreRetention),quality:Math.round(quality),
    artifactCoverage:Math.round(artifactCoverage),calibration:calibration.length ? Math.round(mean(calibration)) : null,
    minutes:attempts.reduce((sum,value) => sum+value.minutes,0)+[...reviews.values()].flat().reduce((sum,value) => sum+value.minutes,0),
    attempts:attempts.sort((a,b) => compareDate(b,a)),
    reviewHistory:[...reviews.values()].flat().sort((a,b) => compareDate(b,a)),
    defenses:byExercise.get(capstoneGate) ?? [],
    panelFeedback:Object.entries(state.panelFeedback).filter(([,item]) => item.date <= today)
      .map(([id,item]) => ({...item,id})).sort((a,b) => compareDate(b,a)),
    mastery:Math.round(.30*independentPoints(assessments)+.20*coreRetention+.20*artifactCoverage+.15*implementation+.10*tradeoffs+.05*consistency),
  };
}

function mean(values) {
  return values.reduce((sum,value) => sum+value,0)/Math.max(1,values.length);
}

export function dailyPlan(state,today,report = reportPrincipal(state,today)) {
  const start = state.settings.start && state.settings.start <= today ? state.settings.start : today;
  const elapsed = daysBetween(start,today)+1;
  const day = Math.min(90,elapsed);
  const milestone = sections.find(section => day <= section.lastDay);
  const eligible = item => item.day <= day && !report.byExercise.has(item.id)
    && item.prerequisites.every(id => report.passed.has(id));
  const competencyScore = item => mean(item.competencies.map(id => report.competencyScores.find(entry => entry.id === id).score));
  const candidates = report.selected.filter(eligible).sort((a,b) => Number(b.core)-Number(a.core)
    || competencyScore(a)-competencyScore(b) || a.day-b.day);
  return {day,milestone,core:candidates.filter(item => item.core).slice(0,2),stretch:candidates.find(item => !item.core),
    blocked:report.selected.filter(item => item.core && item.day <= day && !report.byExercise.has(item.id) && !eligible(item)).length,
    reviews:report.due.slice(0,3),
  };
}

export function availableReview(state,today,attemptId,offset,sequence) {
  return reportPrincipal(state,today).due.some(item => item.attemptId === attemptId && item.offset === offset
    && (sequence === undefined || item.sequence === sequence));
}
