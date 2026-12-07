// The site build serializes this validation index without importing either catalog in the browser.
import { capstoneGate,exercises as principal } from './principal/index.mjs';
import { exercises as interview } from './interview/index.mjs';

export { capstoneGate };
export const principalExerciseRefs = new Map(principal.map(item => [item.id,item.reviewIntervals]));
export const interviewExerciseRefs = new Map(interview.map(item => [item.id,item.kind]));
