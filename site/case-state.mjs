import { validSpecializationWeek } from './specialization-state.mjs';

// First decisions are practice observations, independent of weekly portfolio evidence.
// A backup cannot convert a later correction into an earlier correct answer.
export function readCases(...snapshots) {
  const result = {};
  for (const snapshot of snapshots) {
    for (const [week,item] of Object.entries(snapshot ?? {})) {
      if (!validSpecializationWeek(week) || ![0,1,2].includes(item?.choice)
          || !Number.isSafeInteger(item.updatedAt) || item.updatedAt <= 0) continue;
      const confidence = [40,60,80,95].includes(item.confidence) ? item.confidence : null;
      const row = {choice:item.choice,confidence,updatedAt:item.updatedAt};
      const old = result[week];
      if (!old || row.updatedAt < old.updatedAt ||
          (row.updatedAt === old.updatedAt && JSON.stringify(row) < JSON.stringify(old))) result[week] = row;
    }
  }
  return result;
}

export function caseReport(records,cases) {
  const rows = Object.entries(readCases(records)).map(([id,row]) => ({
    ...row,id,correct:row.choice === cases[Number(id)-1][2],
  }));
  const predictions = rows.filter(row => row.confidence !== null);
  const gap = predictions.reduce((sum,row) => sum+row.confidence-(row.correct ? 100 : 0),0);
  return {
    total:rows.length,correct:rows.filter(row => row.correct).length,
    missed:rows.filter(row => !row.correct).map(row => row.id).sort(),
    predicted:predictions.length,gap:predictions.length ? Math.round(gap/predictions.length) : null,
  };
}
