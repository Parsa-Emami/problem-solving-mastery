import test from 'node:test';
import assert from 'node:assert/strict';
import {drills} from '../site/ielts/coach-drills.mjs';
import {agenda,eligible,evidence,itemAt,mark,topicsFor} from '../site/ielts/coach-model.mjs';
import {forms} from '../site/ielts/forms.mjs';
import {lessons} from '../site/ielts/lessons.mjs';
import {skills,tracks} from '../site/ielts/model.mjs';

const day='2026-12-30';
const state=()=>({track:'academic',lessons:{},active:{},history:[],bands:[],reviews:{},weekly:{}});
const topic=id=>drills.find(t=>t.id===id);
const record=(skill,extra)=>({id:'101',form:'a',track:'academic',skill,date:day,answers:[],...extra});
const answer=q=>q.options?q.key:q.accepted[0];

test('all short checks use unique prompts, answer keys, linked lessons and distinct human archive tracks',()=>{
  assert.equal(drills.length,17);
  assert.equal(new Set(drills.map(t=>t.id)).size,17);
  const prompts=new Set(),audio=new Set();
  for(const t of drills){
    assert.ok(lessons.some(l=>l.week===t.week&&l.skill===t.skill));
    assert.ok(t.method.length>35&&t.transfer.length>35&&t.items.length>=2);
    t.items.forEach((q,index)=>{
      assert.ok(q.why.length>35&&q.prompt.length>10);
      prompts.add(q.context+'\n'+q.prompt);
      if(t.skill==='listening'){
        const archive=forms.flatMap(f=>f.original).find(p=>p.audio?.file===q.clip+'.mp3');
        assert.ok(archive);
        assert.ok(forms.flatMap(f=>f.listening).every(p=>p.audio.file!==archive.audio.file));
        if(q.accepted) assert.ok(q.accepted.some(a=>archive.script.slice(0,450).toLowerCase().includes(a)));
        audio.add(q.clip);
      }
      if(q.options){
        assert.equal(q.options.length,3);
        assert.equal(new Set(q.options).size,3);
      }
      const earlier=index?{attempts:index,last:'2026-12-29',due:day}:null;
      const result=mark(t,earlier,day,answer(q),'sure');
      assert.ok(result.ok&&result.tracked&&result.key);
      assert.equal(mark(t,earlier,day,q.options?(q.key+1)%3:answer(q)+' extra','sure').ok,false);
      assert.equal(mark(t,earlier,day,q.options?-1:'  ','sure'),null);
      assert.equal(mark(t,earlier,day,answer(q),''),null);
    });
  }
  assert.equal(prompts.size,44);
  assert.equal(audio.size,8);
  for(const track of Object.keys(tracks)) for(const skill of Object.keys(skills)){
    const list=topicsFor(skill,track);
    assert.ok(list.length>=3);
    assert.ok(list.every(t=>!t.track||t.track===track));
  }
});

test('a miss or a hesitant answer schedules next day and free retries cannot advance or reveal the next check',()=>{
  const t=topic('detail');
  const missed=mark(t,null,day,'bowl','sure');
  assert.equal(missed.outcome,'surprise');
  const {entry}=missed;
  assert.equal(entry.due,'2026-12-31');
  assert.equal(itemAt(t,entry,day),t.items[0]);
  assert.equal(itemAt(t,entry,entry.due),t.items[1]);
  const retry=mark(t,entry,day,'SPOON','sure');
  assert.equal(retry.ok,true);
  assert.equal(retry.tracked,false);
  assert.equal(retry.entry,entry);
  const hesitant=mark(t,entry,entry.due,' MASTS ','guess');
  assert.equal(hesitant.outcome,'guess');
  assert.equal(hesitant.entry.correct,1);
  assert.equal(hesitant.entry.stage,0);
  assert.equal(hesitant.entry.due,'2027-01-01');
  assert.ok(!JSON.stringify(entry).includes('bowl'));
});

test('independent confident recalls expand after 3, 7 and 14 days with reset on a late miss',()=>{
  const t=topic('claims');
  let entry;
  let date=day;
  for(const next of ['2027-01-02','2027-01-09','2027-01-23',null]){
    const item=itemAt(t,entry,date);
    const result=mark(t,entry,date,answer(item),'sure');
    entry=result.entry;
    assert.equal(entry.due,next);
    if(next){
      const other=itemAt(t,entry,next);
      const reset=mark(t,entry,next,(other.key+1)%3,'guess');
      assert.equal(reset.entry.stage,0);
      assert.equal(Date.parse(reset.entry.due)-Date.parse(next),86400000);
    }
    date=next;
  }
  assert.equal(entry.attempts,4);
  assert.equal(entry.correct,4);
  assert.equal(eligible(entry,'2028-01-01'),false);
});

test('only attempted misses influence question-type routing, old listening answers cannot contaminate current forms',()=>{
  assert.equal(evidence(record('listening',{answers:['Fenner']}),forms),null);
  const blank=evidence(record('reading'),forms);
  assert.deepEqual(blank.targets,[]);
  const item=record('listening',{programme:2,answers:['seven']});
  const signal=evidence(item,forms);
  assert.deepEqual(signal.targets,['number']);
  assert.match(signal.reasons[0],/۳۹ سؤال بی‌پاسخ/);
  assert.deepEqual(evidence(record('reading',{answers:['incorrect']}),forms).targets,['facts']);
  assert.equal(evidence(undefined,forms),null);
  assert.equal(evidence(record('speaking',{form:'unrecognised'}),forms),null);
  const clean=state();
  clean.history.push({...item,track:'general'});
  assert.equal(agenda(clean,forms,day).first.candidate.topic.id,'number');
  clean.history=[record('reading',{track:'general',answers:['bad']})];
  assert.equal(agenda(clean,forms,day).rows[1].signal,null);
});

test('learners with too little material are invited to submit, speech transcripts cannot diagnose pronunciation',()=>{
  for(const skill of ['writing','speaking']) assert.equal(evidence(record(skill),forms).targets.length,0);
  const transcript='Last winter I drove up into the mountains with my older sister. When we stopped to have a look at the snow, a little fox appeared by the side of the road and approached us. I was worried at first, but then it disappeared.';
  const spoken=evidence(record('speaking',{spoken:{1:{transcript}}}),forms);
  assert.ok(spoken.targets.length);
  assert.ok(spoken.targets.every(id=>['paraphrase','timeline'].includes(id)));
  const sample=lessons.find(l=>l.week===8&&l.skill==='writing').solution.split(/\p{Script=Arabic}/u)[0];
  const writing=evidence(record('writing',{answers:['',sample]}),forms);
  assert.ok(writing.targets.includes('argument'));
  assert.ok(writing.reasons.every(reason=>reason.includes('Task 2')&&!reason.includes('undefined')));
});

test('agenda is read-only, accounts for dated evidence and highlights the oldest due topic and unfinished timed section',()=>{
  const db=state();
  const primary=agenda(db,forms,day);
  assert.equal(primary.first.skill,'listening');
  db.bands.push({track:'academic',sourceType:'self',label:'Self',timed:true,fresh:true,scores:[8,8,4,9]});
  assert.equal(agenda(db,forms,day).first.skill,'listening');
  db.bands.push({track:'academic',sourceType:'practice',label:'New',timed:true,fresh:true,scores:[8,8,6.5,7]});
  assert.equal(agenda(db,forms,day).first.skill,'writing');
  db.history.push(record('reading',{answers:['bad']}));
  assert.equal(agenda(db,forms,day).first.skill,'reading');
  db.coach={
    detail:{attempts:1,correct:0,last:'2026-12-28',due:'2026-12-29',stage:0,outcome:'miss'},
    stress:{attempts:1,correct:0,last:'2026-12-28',due:'2026-12-29',stage:0,outcome:'surprise'}
  };
  db.reviews={a:{due:day},b:{due:null},c:{due:'2026-12-31'}};
  db.active={a:record('reading',{timed:false}),b:record('writing',{timed:true,deadline:1})};
  const before=JSON.stringify(db);
  const plan=agenda(db,forms,day);
  assert.equal(JSON.stringify(db),before);
  assert.equal(plan.active.skill,'writing');
  assert.equal(plan.reviews,1);
  assert.equal(plan.first.skill,'speaking');
  db.coach.detail.due='2026-12-28';
  assert.equal(agenda(db,forms,day).first.skill,'listening');
});

test('changing track never hides a ticking deadline behind a different expired or untimed attempt',()=>{
  const db=state();
  db.track='general';
  db.active={
    earlier:record('writing',{track:'general',timed:true,deadline:50}),
    active:record('reading',{track:'academic',timed:true,deadline:130}),
    free:record('reading',{track:'general',timed:false,deadline:null}),
    later:record('listening',{track:'general',timed:true,deadline:300})
  };
  const live=agenda(db,forms,day,100);
  assert.equal(live.active,db.active.active);
  assert.equal(live.rows[1].signal,null);
  assert.equal(agenda(db,forms,day,135).active,db.active.later);
  assert.equal(agenda(db,forms,day,350).active,db.active.earlier);
});
