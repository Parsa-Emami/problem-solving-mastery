export const specializationTracks = ['red-readiness-90','reverse-90','social-90'];
export const isSpecialization = track => specializationTracks.includes(track);
export const validSpecializationWeek = value => typeof value === 'string' && /^(0[1-9]|1[0-2])$/.test(value);
export const emptySpecializations = () => Object.fromEntries(specializationTracks.map(track => [track,{}]));

export function readSpecializations(raw) {
  const result = emptySpecializations();
  for (const track of specializationTracks) {
    for (let week=1; week<=12; week++) {
      const id = String(week).padStart(2,'0');
      const item = raw?.[track]?.[id];
      if (!item || typeof item.evidence !== 'string' || !Number.isSafeInteger(item.updatedAt) || item.updatedAt < 0) continue;
      const evidence = item.evidence.trim().slice(0,2000);
      if (!evidence) continue;
      const score = Number.isInteger(item.score) && item.score >= 0 && item.score <= 100 ? item.score : null;
      result[track][id] = {evidence,score,updatedAt:item.updatedAt};
    }
  }
  return result;
}

export function mergeSpecializations(current, backup) {
  const left = readSpecializations(current);
  const right = readSpecializations(backup);
  for (const track of specializationTracks) {
    for (const [key,item] of Object.entries(right[track])) {
      const old = left[track][key];
      if (!old || item.updatedAt > old.updatedAt ||
          (item.updatedAt === old.updatedAt && JSON.stringify(item) > JSON.stringify(old))) left[track][key] = item;
    }
  }
  return left;
}
