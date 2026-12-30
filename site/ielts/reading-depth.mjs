import {choose} from './form-items.mjs';

// New writing for the same fictional settings. Each anchor identifies a
// sentence on the original paper. Drift must trigger an editorial review.
const revisions={
  a:{
    passages:[
      [
        ['He repeated the exercise every spring for six years.',
          'Suppose that on two successive visits he marked twelve squares on his sheet. A line drawn round the marked squares might enclose almost the same patch on both occasions. Alternatively, every one of the marks on the second sheet might fall outside the original boundary. Anyone interested in the spread of vegetation towards a vulnerable arch would want to see both sheets before consulting the totals.']
      ],
      [
        ['Holding several unfamiliar voices in memory while following a rapidly changing sequence proved far harder.',
          'To appreciate the difficulty, imagine dividing an extract between two people, each entrusted with half of it. Both might do their job faultlessly. Their combined list would nevertheless be too long if a bird prominent in the opening seconds fell silent and resumed calling only towards the end. Giving the listeners a few seconds of material in common at the join would do little to resolve a disagreement of this kind.'],
        ['For each period, they marked the nests they could see and noted visits by birds that appeared to be passing through.',
          'The researchers could now lay one transparent sheet over another. In a simplified example, imagine a photograph showing six occupied sites and a sheet bearing six clusters of calls. Slide the sheets into register, using the same two rocks as landmarks, and only four clusters coincide with occupied sites. Near one edge of the photograph are two unmarked nests. On the opposite edge, calls have been assigned to two patches of bare sand. A report giving the difference between the totals for this period would record a zero.']
      ],
      [
        ['Such a procedure would still favour people willing to speak, a limitation that should accompany any published result.',
          'Consider what would happen if, on a particularly busy day, the interviewer could approach only those waiting for their companions. The people who had slipped out quickly would have had no opportunity to refuse. A conscientious researcher might record the number of invitations declined and be delighted by how few there were. I would be more interested in the position of the interviewer, the route to the exit and the occasions on which the interviewer was already occupied when a visitor passed.']
      ]
    ],
    replace:[9,'The second record of nest occupancy',choose(
      'What would a comparison of the two totals conceal in the example with the transparent sheets?',
      'B','E gives equal totals of six but only four shared positions. The two missed sites and the two extra locations cancel when counted.',
      'A difference in the length of the observation periods',
      'Errors in opposite directions at different locations',
      'A disagreement over the positions of the landmarks',
      'The movement of two nests between photographs')]
  },
  b:{
    passages:[
      [
        ['The microscope could narrow the possibilities but could take the identification no further.',
          'This left a curious imbalance in the evidence. A single fragment from the waterlogged corner might tell the excavators more about the trees than a bucketful of soil taken a little farther inland. Plotting the identifiable finds alone on a plan would have given the impression that planting had been concentrated beside the water, precisely where the chances of recovering anything were greatest.']
      ],
      [
        ['A difference in elapsed time provided a clue to the activity taking place during an otherwise silent interval.',
          'An unusually long interval, taken in isolation, would have been almost impossible to interpret. Even at a familiar instrument one pianist might linger over a sequence that another was inclined to hurry through. The revealing comparison was between the two intervals recorded for a particular player. A musician could be the quickest in the room on both occasions and still show considerable sensitivity to the change in the instrument.'],
        ['Lake recorded both the number of contacts and the time taken to reach the far end.',
          'A small detail of this arrangement is worth considering. The tone indicated that the ring had touched the wire. It gave no indication of how far the ring had travelled while in contact with it. On a particularly awkward bend, a volunteer might brush the wire once and then slide along it, keeping the circuit closed until the bend was safely negotiated. Someone who repeatedly lifted the ring clear, only to touch the wire again, would register a fresh error on each occasion. Counting the occasions on which the circuit closed and timing the resulting sounds would therefore reward quite different performances.']
      ],
      [
        ['A park with six very noisy minutes in every hour and another with a steady murmur could be assigned similar values on a conventional map.',
          'Even the first description leaves a reader with a puzzle. Suppose that all six minutes coincide with a train shunting in a nearby siding shortly before the hour. Arrive just after it has gone and there is time to finish a chapter. Divide the disturbance into a succession of equally spaced bursts lasting half a minute each and the longest available interval for uninterrupted reading shrinks to less than five minutes. Both descriptions would fit the same entry in a table of noisy minutes per hour.']
      ]
    ],
    replace:[8,'The follow-up attempt occurred',choose(
      'Two volunteers spend the same total time touching the wire. What would give one a better score on Lake’s error measure?',
      'D','D distinguishes how often the circuit closes from how long it stays closed. A single sustained contact counts once, while breaking contact and touching again adds another error.',
      'Finishing the course in less time with the same number of touches',
      'Making several brief contacts instead of sliding continuously',
      'Touching the straight section rather than the awkward bend',
      'Keeping the contact unbroken while the other repeatedly loses and regains it')]
  },
  c:{
    passages:[
      [
        ['Using these reference points to adjust the scale and orientation of each sheet reduced the apparent change in the position of the channel by half.',
          'A useful check would be to leave one of the five features out of the calculation and see where the adjusted sheet placed it. Agreement at a point used to position the sheet would hardly be surprising. Agreement at a point deliberately set aside would give rather more reason to trust the reconstruction in its neighbourhood.']
      ],
      [
        ['Volunteers often confused a line running diagonally to the right with one running diagonally to the left.',
          'There is a trap in interpreting even a very impressive proportion of right answers in such an exercise. If the school presented nine unlike pairs for every identical pair, a volunteer who pressed the pedal for “different” on every occasion would be right nine times out of ten. A designer would learn more by asking how often the volunteer rejected a genuine match and how often two distinct signs were accepted as identical.'],
        ['The length of the shadow cast by a ridge gave her an indication of its height.',
          'The angle of the lamp mattered as much as the position of the camera. Consider the shadow thrown by a fence as the sun rises. What changes during the morning is the direction in which the light strikes the posts. A similar alteration between photographs could make a ridge appear to have worn down even if the impressions were indistinguishable. Including a piece of unchanging relief beside each impression would provide a convenient warning of such a change.']
      ],
      [
        ['One declined even to discuss it.',
          'Imagine that, at the time of the sale, the council had retained permission to cross the strip on foot. A future committee might then have been able to meet the needs of the schoolchildren without purchasing a single square metre. For an ambulance service requiring a route between the parks, precisely the same concession would have been of little use. Even a promise that access will be preserved is difficult to value until we know who may cross, by what means and for what purpose.']
      ]
    ],
    replace:[12,'What determines which design is preferable',choose(
      'Suppose the shadow of the additional relief proposed in paragraph E also became shorter. What would this suggest?',
      'A','E proposes a stable object as a check on illumination. When its shadow shortens too, the apparent wear could be an artefact of the photographic setup.',
      'A change in the lighting could account for some apparent wear',
      'The ridge must have flattened before the first photograph',
      'Both samples had been subjected to repeated washing',
      'The reduction in height must have improved recognition')]
  },
  d:{
    passages:[
      [
        ['The receipts included the names of carriers and the number of animals in each party.',
          'The appearance of the same name on two slips of paper could therefore be quite misleading. A carrier accompanied by a single animal on one journey might have led a considerable train on the next. Even a list of the animals would leave the historian uncertain about the weight of snow delivered to a customer at the end of the journey.']
      ],
      [
        ['For the other it was turned to match the direction in which the volunteer was facing.',
          'There were places along the route where the distinction between the two arrangements disappeared. A visitor facing due north would see the same picture whichever group the computer had assigned them to. By contrast, after a right turn from this position the top of the next aligned diagram would represent east. A building due north of that junction would now appear to the visitor’s left on the panel, even though its position relative to the compass had remained unchanged.'],
        ['Some of the extra accuracy could plausibly be attributed to time spent studying the diagrams.',
          'Equal periods of exposure still left the volunteers considerable freedom over what to examine. Twelve seconds spent tracing a path with a finger might yield very different information from twelve seconds spent searching the margins for a familiar building. One way of investigating this possibility would be to let a viewer uncover a small portion of the diagram at a time and keep a record of the areas revealed. The restriction itself might, of course, discourage anyone who usually relied on taking in the whole arrangement at a glance.']
      ],
      [
        ['Neither document establishes which consideration finally determined the outcome.',
          'There is a further question I would ask before citing the newspaper as independent confirmation of anything said at the meeting. Who supplied the reporter with the information? A committee member explaining an unpopular decision might have found it convenient to emphasise the wishes of the neighbours. Had the journalist spoken to residents directly, we might at least have had a separate account of their objections. In the absence of a named informant the apparent distance between a newspaper office and a committee room tells us very little.']
      ]
    ],
    replace:[9,'In the follow-up experiment each diagram',choose(
      'What difficulty might arise in the proposed investigation of how volunteers use their viewing time?',
      'C','F suggests recording which regions are uncovered. Concealing the rest could prevent an overview, changing the very behaviour under investigation.',
      'Viewers could choose to spend different lengths of time at a junction',
      'The computer could record the route but no information about regions inspected',
      'The method of observation could interfere with an existing viewing strategy',
      'Some participants would already know the actual exhibition ground')]
  }
};

export function deepen(id,parts){
  const plan=Object.hasOwn(revisions,id)&&revisions[id];
  if(!plan||parts?.length!==3)throw Error('Unknown Academic Reading form');
  const result=structuredClone(parts);
  for(const [section,edits] of plan.passages.entries()){
    const part=result[section];
    for(const [anchor,addition] of edits){
      const split=part.text.split(anchor);
      if(split.length!==2||part.text.includes(addition))throw Error('Review Academic Reading anchor '+id+'-'+(section+1));
      part.text=split[0]+anchor+' '+addition+split[1];
    }
  }
  const [index,previous,question]=plan.replace;
  if(!result[1].questions[index]?.prompt.startsWith(previous))throw Error('Review Academic Reading item '+id);
  result[1].questions[index]=structuredClone(question);
  return result;
}
