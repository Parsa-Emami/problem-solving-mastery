import {choose,fill} from './form-items.mjs';

// Rebalance recognition vs recall using three public reference papers. Each
// replacement owns its evidence cue, since the old choice may test a different detail.
const replacements={
  a1:{
    3:['The traveller left the bank because there were too many ___ inside.','people',
       '[01:37] The traveller describes a crowd inside the bank and decides to come back later.'],
    4:['Although the traveller had a number, someone else had taken the traveller’s ___ in the queue.','place',
       '[02:00] On returning to the bank, the traveller discovered that the original place in line had been taken.'],
    6:['The hotels wanted advance payment for at least one ___ before issuing the paperwork.','day',
       '[03:04] Seven or eight is the number of hotels contacted. The minimum payment covered one day.'],
    7:['The traveller names ___ as the social network whose groups offered advice about accommodation.','Facebook',
       '[03:16] The traveller mentions the Internet generally, then names Facebook as the site hosting the groups.'],
    8:['Which website did the traveller use to arrange the stay? ___',['Booking.com','www.booking.com'],
       '[03:37] The traveller used Booking.com after getting advice through social media.','ONE WEB ADDRESS']
  },
  a2:{
    4:['The wood on the hillside is made up of just one type of tree, namely ___.','beech',
       '[01:15] The narrator says the hill is covered entirely in beech, then describes the bark and leaves.'],
    7:['The local freestone beneath the houses can withstand extreme ___.','heat',
       '[02:43] The narrator contrasts the stone’s appearance with its ability to endure extreme heat.']
  },
  a3:{
    6:['After suggesting that teams might rent a track, the speaker says they may be able to ___ it.','borrow',
       '[01:56] The speaker offers two possibilities for teams without their own track, first renting and then borrowing.'],
    10:['The speaker praises the pit crew for developing exceptionally good ___.',['reflexes','reactions'],
        '[05:22] The speaker says “reactions” and then “reflexes” to describe the crew’s skill. Both words fit.']
  },
  a4:{
    3:['The estimate for Whitney rested on fewer ___ than the one for Shasta.','observations',
       '[01:11] The survey figures are elevations. The comparison concerns how many observations supported each estimate.'],
    10:['Dwarf daisies grow at elevations up to 11,000 feet in warm nooks of the ___.','rocks',
        '[05:26] The narrator distinguishes lichens on cliff faces from dwarf daisies sheltered among rocks.']
  },
  b1:{
    1:['One friend thinks food is worth enjoying because it is a ___.','necessity',
       '[00:08] The friend calls food a necessity and explains that eating is something everyone has to do daily.'],
    3:['The New York food that surprises some people combines Cuban and ___ cooking.','Chinese',
       '[01:03] The speaker recalls the reaction to the combination of Cuban and Chinese food.'],
    6:['On some occasions the asparagus stays too ___ instead of wilting.','hard',
       '[02:07] The cook wants a texture between two extremes, too hard and too wilted.'],
    10:['According to the speaker, a person under the blanket falls asleep within ___ minutes.',['five','5'],
        '[04:28] The speaker gives a five-minute estimate and then recalls how well the blanket worked for the nephews.','ONE WORD OR A NUMBER']
  },
  b2:{
    8:['More light for reading would have given the visitor access to valuable ___.','information',
       '[03:59] The narrator argues that the information gained by reading would outweigh the cost of extra candles.'],
    10:['The buyer of a cheap herring then hired a ___ to transport the fish home.','coach',
        '[05:22] The expensive part of this purchase was hiring a coach to take home a fish that cost only a penny.']
  },
  b3:{
    3:['An easy way to show interest in someone is to address them by their first ___.','name',
       '[01:01] The speaker suggests remembering a person’s first name and using it when speaking to them.']
  },
  b4:{
    4:['The station at Appleton began operating about ___ weeks before the Pearl Street station.',['three','3'],
       '[01:05] The date refers to Appleton’s opening. The narrator then gives its lead over Pearl Street as about three weeks.','ONE WORD OR A NUMBER']
  },
  c1:{
    1:['Some items are on sale, while others are inexpensive because they have a ___.','defect',
       '[00:37] The shopper mentions two possible explanations for low prices, a sale or a defect in the item.'],
    3:['The free lip mask was the full-sized ___ variety.','matcha',
       '[01:29] The speaker identifies the free item as the matcha version of the lip mask and mentions its usual price.'],
    4:['New users should follow people in the product ___ that interest them.','categories',
       '[01:43] The shopper suggests following people in favourite categories and gives clothing as an example.'],
    6:['Besides a free gift, winners can get a reduction in the cost of ___.','shipping',
       '[02:48] The seller offers reduced shipping as an incentive to buy something after winning.'],
    8:['Spending five dollars with one seller helps to feed a ___.','family',
       '[03:48] The speaker buys second-hand clothes here because every five dollars spent helps feed a family.']
  },
  c2:{
    2:['In the first method, ___ the mixture rapidly without stopping as the chocolate dissolves.','stir',
       '[00:18] After adding the chocolate, the cook must stir constantly and quickly until it dissolves.'],
    8:['When preparing more essence, use the weak coffee in place of plain ___.','water',
       '[03:27] The cook reuses the weak coffee for the next batch, pouring it over the grounds instead of plain water.']
  },
  c3:{
    3:['The developer says that marketing the apps takes a lot of ___.','money',
       '[01:58] The developer first mentions potential earnings, then explains why marketing requires a large budget.']
  },
  c4:{
    4:['To explain the gradual differences between groups of artists, the lecturer draws a comparison with species of ___.','animals',
       '[01:16] The lecturer compares the gradations between artistic schools with those between animal species.'],
    5:['The lecturer describes the ideal of Greek art as ___ action.','tranquil',
       '[01:41] The lecturer associates Greek art with tranquil action and Gothic art with passionate rest.']
  },
  d1:{
    1:['The fan contrasts the separate area for spectators here with arrangements at a ___.','rally',
       '[01:02] The fan explains that spectators have their own space and compares this with a rally.'],
    4:['Camera coverage can switch between teams or from one individual ___ to another.','driver',
       '[01:48] The fan first mentions switching between teams, then between individual drivers.'],
    6:['The visitor had watched parts of several ___ showing spectators at the race.','videos',
       '[02:16] Videos showing the crowd made the visitor wonder how much of the circuit spectators could see.'],
    8:['The fan cites the Grand Prix in ___ as an example of a particularly tight circuit.','Monaco',
       '[03:39] The fan names Monaco, then describes the tight circuit and how close spectators are to the track.'],
    10:['The fan would attend the event if offered a free ___.','ticket',
        '[04:58] High ticket prices put the fan off attending, but a free ticket would change that decision.']
  },
  d2:{
    3:['Before returning to the burned district to start a business, Phil Tyson had been one of Thompson’s ___.','waiters',
       '[01:10] The narrator identifies Tyson as one of Thompson’s waiters before describing his attempt to open the Del Monte.'],
    7:['As well as rooms, the hotel associated with the Poodle Dog has entire ___ available.','apartments',
       '[03:27] The attached hotel offers a choice between individual rooms and full apartments.'],
    10:['The barn-style restaurant uses old-fashioned ___ as a source of light.','lanterns',
        '[05:24] After describing the furniture, the narrator says the restaurant uses old-time lanterns for lighting.']
  },
  d3:{
    9:['After giving “jaw” as the quiz answer, the questioner concedes that ___ might also count.','mouth',
       '[03:53] The questioner repeats “jaw” and then allows that “mouth” could be an alternative answer.']
  },
  d4:{
    8:['Like Fernham, the place called Oxbridge is an ___ of the lecturer.','invention',
       '[03:22] The lecturer calls Oxbridge an invention and says the same applies to Fernham.'],
    10:['The lecturer compares a small thought to a fish that a good ___ would return to the water.','fisherman',
        '[05:28] The lecturer imagines a fisherman releasing a small fish so it can grow, just as a thought can develop.']
  }
};

const selections={
  a2:{
    6:['How does the village street follow the landscape?','C',
       '[02:26] The street runs parallel with the Hanger in a sheltered valley at the foot of the hill.',
       'It climbs the hillside towards the uplands.',
       'It cuts through the wood at right angles.',
       'It follows the line of the wood in the valley.']
  },
  a3:{
    3:['What does the respondent know about the practice facilities of McLaren and Red Bull?','B',
       '[00:43] The respondent only supposes McLaren has a track but identifies Red Bull’s circuit in Austria.',
       'Both teams are known to use the same circuit.',
       'Red Bull has its own track, but McLaren’s position is less clear.',
       'McLaren has a circuit, but Red Bull’s plans are uncertain.'],
    9:['What does the respondent say about the facilities needed for a pit crew to practise?','C',
       '[04:52] The crew can train with the car at the factory. Hiring a circuit was discussed earlier for another purpose.',
       'The team must hire a full circuit for a day.',
       'The crew can rehearse with a simulator alone.',
       'The team’s own factory can provide enough space.']
  },
  b3:{
    8:['What extra benefit persuaded the second speaker to value books more?','A',
       '[04:25] As well as learning about a subject, the reader becomes more familiar with difficult words.',
       'Meeting unfamiliar vocabulary helps build language skills.',
       'Chapter headings make it easier to locate a particular fact.',
       'Shorter texts make it possible to cover more subjects.'],
    10:['What does the second speaker see as a limitation of AI answers?','C',
        '[05:43] The speaker links the quality of the reply to the accuracy of the information the system draws on.',
        'The system takes too long to answer simple questions.',
        'Long explanations are often cut short.',
        'Unreliable source material can undermine the response.']
  },
  c3:{
    5:['What does the second speaker say about permission to fly different aircraft?','B',
       '[03:30] The speaker explains that different aircraft types need separate permits.',
       'One qualification covers all types of plane.',
       'The licence needed depends on the aircraft.',
       'A separate permit is needed for each journey.'],
    8:['What was expected of the speaker in the previous year’s exam?','C',
       '[04:44] The speaker compares the exam with the present conversation and recalls being expected to speak naturally.',
       'To deliver a talk prepared in advance',
       'To give technical definitions from memory',
       'To respond naturally as the conversation developed'],
    9:['Why did the question about travelling into space leave the speaker speechless?','B',
       '[05:15] At the time, the speaker had little background in the subject beyond what films had shown.',
       'It called for details of a trip already taken.',
       'The speaker knew little beyond films about the subject.',
       'The speaker had prepared only for questions about aviation.']
  },
  d3:{
    6:['How is the discussion of the element finally resolved?','A',
       '[02:22] Titanium is an early suggestion. The leader confirms iron and the participant repeats it.',
       'Iron is accepted after titanium is suggested.',
       'The initial answer of titanium is accepted.',
       'The leader accepts the general term “metal”.'],
    7:['What actually caused the unexpected interruption after the question about matter?','C',
       '[02:50] The partner wonders if the leader fell. The leader explains that a haircut has made the headset slip.',
       'The quiz leader lost balance and fell.',
       'The participants lost their place in the quiz.',
       'The leader’s headset slipped out of position.'],
    8:['What change does the leader announce after the answer about evaporation?','B',
       '[03:14] The leader announces the medium round, moving on from the easier questions.',
       'They will repeat the opening level.',
       'They will move to an intermediate level.',
       'They will skip straight to the hardest level.']
  }
};

export const edition='profile-2026-12';
export function rebalance(id,parts){
  return parts.map((part,index)=>{
    const key=id+(index+1);
    return {...part,questions:part.questions.map((question,i)=>{
      const selection=selections[key]?.[i+1];
      if(selection)return choose(...selection);
      const revision=replacements[key]?.[i+1];
      return revision?fill(...revision):question;
    })};
  });
}

// Existing attempts, including ones still on the clock at deployment, keep
// the text and key they first saw. A rehearsal has no attempt ID yet.
export function priorEdition(r){
  return Boolean(r.id&&r.edition!==edition&&(r.skill==='listening'||(r.skill==='reading'&&r.track==='academic')));
}
export function partsFor(form,r){
  if(r.skill==='listening'){
    if(r.id&&!r.programme)return form.original;
    return priorEdition(r)?form.firstRelease:form.listening;
  }
  if(r.skill==='reading')return priorEdition(r)?form.firstAcademic:form[r.track];
  return form[r.skill];
}
