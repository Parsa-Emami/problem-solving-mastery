import { models,simulate } from '../../site/data/field/models.mjs';

const [key,...args] = process.argv.slice(2);
const model = models.get(key);
if (!model) {
  for (const [id,m] of models) console.log(id+' · '+m.title);
  if (key) process.exitCode = 1;
} else {
  console.log(model.task);
  const values = args.length ? args.map(Number) : model.inputs.map(input => input[1]);
  model.inputs.forEach(([name,,min,max],i) => console.log(name+' ('+min+'–'+max+') · '+values[i]));
  console.log(simulate(model,values));
}
