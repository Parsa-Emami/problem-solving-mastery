import {briefs,readings,reviewed,readingKeys} from '../site/data/reviews/index.mjs';
import {catalog,vendorSources,version} from '../site/data/academy/index.mjs';
import {sources} from '../site/data/academy/sources.mjs';

const lessons=catalog.flatMap(c=>c.items);

// Print a local review queue. Never follow URLs supplied by a pull request.
const inventory=Object.entries(sources).map(([key,source])=>{
  const [title,url]=source;
  const ids=lessons.filter(i=>i.reading===source).map(i=>i.id);
  if(vendorSources.includes(source)) ids.push('catalog');
  if(!ids.length || new URL(url).protocol!=='https:') throw Error('Unmapped or invalid source '+key);
  return {key,title,url,ids};
});
for(const [id,[kind,title,url,note,task]] of Object.entries(readings)){
  const ids=Object.keys(briefs).filter(key=>readingKeys(key).includes(id)).map(key=>'review/'+key);
  if(!ids.length||new URL(url).protocol!=='https:') throw Error('Invalid review source '+id);
  inventory.push({key:'review/'+id,kind,title,url,note,task,reviewed,ids});
}
console.log(JSON.stringify({reviewed:version,inventory},null,2));
