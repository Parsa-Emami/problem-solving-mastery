// Load only with the practice desk. Stable keys also cover all planner areas.
import {core} from './studios-core.mjs';
import {engineering} from './studios-engineering.mjs';
import {assurance} from './studios-assurance.mjs';
import {controls} from './studios-controls.mjs';
import {language} from './studios-language.mjs';

export const studios=Object.freeze({...core,...engineering,...assurance,...controls,...language});
