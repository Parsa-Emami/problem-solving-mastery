import {deepen} from './reading-depth.mjs';
import {rebalance} from './editions.mjs';
// Independent practice. See docs/ielts-listening.md and docs/ielts-monologues.md for the new recordings.
// Both tracks share Listening, Speaking and the essay prompt within each form.
import { listeningA, academicA, generalA } from './form-a.mjs'
import { listeningB, academicB, generalB } from './form-b.mjs'

import {formC} from './extra-c.mjs'
import {formD} from './extra-d.mjs'
import {heardC} from './heard-c.mjs'
import {heardD} from './heard-d.mjs'
import {conversations} from './conversations.mjs';
import {monologues} from './monologues.mjs';
import {sources} from './audio-sources.mjs'

function recorded(form,parts) {
  const listening=parts.map((part,i)=>{
    const key=form.id+(i+1);
    return {...part,audio:{...sources[key],file:key+'.mp3'}};
  });
  return {...form,listening};
}

const previous = [
  {
    id: 'a', title: 'A · Harbour',
    listening: listeningA, academic: academicA, general: generalA,
    writing: {
      academic: `The table shows the percentage of journeys to work made by each main mode of travel in two cities. Summarise the main features and make relevant comparisons. Write at least 150 words in about 20 minutes.

Mode | Fellport 2005 | Fellport 2025 | Linwick 2005 | Linwick 2025
Car | 56% | 36% | 45% | 49%
Public transport | 28% | 32% | 30% | 26%
Bicycle | 6% | 19% | 10% | 12%
On foot | 10% | 13% | 15% | 13%`,
      general: `You booked a room at a community centre for a weekly study group. The centre has just changed your booking. Write a letter to the centre manager.
• Describe your original arrangement.
• Explain why the new arrangement is difficult for your group.
• Suggest two ways the manager could resolve the problem.
Begin “Dear Sir or Madam,”. Omit postal addresses. Write at least 150 words in about 20 minutes.`,
      task2: `Some people believe that public libraries should spend most of their budget on books. Others think that providing places for people to learn together is more important. Discuss both views and give your own opinion. Support your argument with reasons and relevant examples. Write at least 250 words in about 40 minutes.`
    },
    speaking: [
      `Interview · 4–5 minutes
Where do you live? Which room do you use most, and why? What would you change about your neighbourhood?
When do you usually read? How did you choose books as a child? Do you ever recommend books to friends?
How do you remember appointments? Have you ever been very early for one? How do you feel when someone keeps you waiting?`,
      `Long turn · Prepare for 1 minute, then speak for 1–2 minutes.
Describe a practical skill you learnt from someone outside school. Say who the person was, what you were trying to do and how they taught you. Explain why you still remember the experience.
Short follow-up — Have you passed the skill on to anyone else?`,
      `Discussion · 4–5 minutes
Which skills are particularly difficult to learn alone? How much does the relationship between a teacher and learner matter?
Should employers pay for training that might help workers move elsewhere? Would a small business see this differently?
How could a city preserve a local craft when few people want to practise it professionally? At what point should support end?`
    ]
  },
  {
    id: 'b', title: 'B · Orchard',
    listening: listeningB, academic: academicB, general: generalB,
    writing: {
      academic: `A factory tested three systems for packing fruit. The table gives the results of one eight-hour shift on each system. Summarise the main features and compare the systems where appropriate. Write at least 150 words in about 20 minutes.

Measure | Manual | Assisted | Automated
Workers on shift | 12 | 7 | 3
Boxes packed | 960 | 1,400 | 1,800
Boxes rejected at inspection | 2% | 1% | 4%
Electricity used (kWh) | 24 | 63 | 153
Minutes lost to stoppages | 5 | 15 | 45`,
      general: `A friend is considering a short course in the town where you studied last summer and has asked for advice. Write a letter to your friend.
• Describe a part of your course that helped you.
• Suggest where to stay and explain why.
• Offer to help your friend prepare for the trip.
Begin “Dear Alex,”. Omit postal addresses. Write at least 150 words in about 20 minutes.`,
      task2: `In some towns, shops are staying open much later in the evening than they once did. Do the advantages of this change for the community outweigh the disadvantages? Use reasons and examples to support your position. Write at least 250 words in about 40 minutes.`
    },
    speaking: [
      `Interview · 4–5 minutes
What do you do on a typical weekday? Which part takes most concentration? How would you like your routine to change?
Do you prefer shopping alone? Where do you buy fresh food? Has the way you shop changed recently?
What do you usually photograph? How do you decide which photos to keep? Do you enjoy looking at old photos with other people?`,
      `Long turn · Prepare for 1 minute, then speak for 1–2 minutes.
Describe a time when a journey went differently from what you expected. Say where you were going, what changed and how you responded. Explain how you felt when the journey ended.
Short follow-up — Would you take the same route again?`,
      `Discussion · 4–5 minutes
Why might a tourist and a commuter judge the same journey differently? How should travel companies deal with uncertainty in their timetables?
Should public money go first to faster intercity travel or to reliable local routes? Who should have a say?
If more people worked from home, how might smaller communities change? Would everyone benefit equally?`
    ]
  },
  recorded(formC,heardC),
  recorded(formD,heardD)
]


// Historical answers must always be checked against the bank actually heard.
export const forms = previous.map(f=>{
  const firstRelease=[conversations[f.id+1],monologues[f.id+2],conversations[f.id+3],monologues[f.id+4]]
    .map(part=>({...part,audio:{...part.audio,file:'full/'+part.audio.file}}));
  return {...f,firstAcademic:f.academic,academic:deepen(f.id,f.academic),original:f.listening,firstRelease,listening:rebalance(f.id,firstRelease)};
});
