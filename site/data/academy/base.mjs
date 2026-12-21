import * as depth from '../depth/index.mjs';
import craft from './craft.mjs';
import archlab from './archlab.mjs';
import stacklab from './stacklab.mjs';
import ops from './ops.mjs';
import cloudlab from './cloudlab.mjs';
import devsecops from './devsecops.mjs';
import ceh from './ceh.mjs';
import * as foundations from './foundations.mjs';
import * as advanced from './advanced.mjs';

export const rows={craft,archlab,stacklab,ops,cloudlab,devsecops,ceh,...foundations,...advanced};
export const baseRows=Object.fromEntries(Object.entries(rows).map(([key,core])=>[key,[...core,...depth[key]]]));
export const groupFor=key=>Object.hasOwn(foundations,key)?2:Object.hasOwn(advanced,key)?3:key==='ceh'?1:0;
