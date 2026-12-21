// The build inlines these computed counts so restoring progress does not load the teaching material.
import {baseRows} from './data/academy/base.mjs';
import {studies} from './data/studies/index.mjs';

export const studyIndex=Object.fromEntries(Object.entries(studies).map(([key,modules])=>[
  key,{prior:baseRows[key]?.length??0,count:modules.reduce((total,[,items])=>total+items.length,0)},
]));
