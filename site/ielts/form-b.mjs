import { fill, choose, fact, view } from './form-items.mjs'

export const listeningB = [{
  title: 'Booking a stall',
  script: `Ian: Good morning, this is Ian at Highfield Market. Are you calling about this week’s cancellation?
Zoe: Oh, has it been cancelled? I’m actually looking for a stall next month. I make things out of wool and I’d like to see how they sell locally.
Ian: Then you’re in luck. There’s room on the second and fourth Fridays. Have you traded with us before?
Zoe: Only as a helper at my aunt’s stall. I used to sell her pottery. I’m Zoe Kimble, by the way. K, I, M, B, L, E.
Ian: Thanks, Zoe. Shall I put you down for both dates?
Zoe: Just the fourth Friday, please. I’ve got a wedding earlier in the month.
Ian: I should mention that’s the day of the school concert. We put the stage up in the middle of the square and it can be quite busy. Some of the regulars find it hard to talk to customers while the concert’s on.
Zoe: I remember that from helping my aunt. We had a wonderful day. The audience started looking round the market as soon as the children finished.
Ian: That’s fine. What shall I put in the programme? We already have two people selling woollen scarves, so I hope you make something else.
Zoe: I make hats as well as scarves. I’ll leave the scarves at home this time.
Ian: Good. Now, the standard stall has a table two metres long. For another five pounds we can offer one that’s three metres.
Zoe: Two will be plenty. Can I put a little rack behind it?
Ian: Yes, provided it’s stable. The ground slopes by the fountain and I wouldn’t recommend a rack there. I’ll give you a spot under the clock instead. It’s sheltered too.
Zoe: Does the stall have a back? These racks look their best against a plain background.
Ian: There’s a frame but it’s open to the street. You could hang a piece of fabric over it, I suppose. Ask the steward to show you where to fasten it. People sometimes tie things to the cover, and then when it rains we get a puddle in the middle.
Zoe: Lovely. What will I owe you?
Ian: The normal rent is twenty pounds, but we give new traders a reduction of eight pounds on their first visit. So that’s twelve for you. Payment is due on arrival, in cash.
Zoe: I’ll bring the exact amount. Do you need to see any documents?
Ian: We have a copy of your aunt’s insurance but you’ll need a separate policy. Email us your certificate before Thursday. No need to bring it along.
Zoe: Will do. I have a van. How do I get into the square?
Ian: Use the east entrance. The west one looks wider, but they’re digging up the road there. You can drive in from seven. The public arrive at nine, but we need vehicles out by quarter past eight to give the cleaners time to sweep up.
Zoe: I suppose I can’t bring it back until everyone’s gone?
Ian: That’s right. Even if you’ve sold out, please wait for us to take the barriers away. There’s a café in the arcade where you can leave your empty boxes while you get a drink. They give a small discount if you show them the receipt for your stall.
Zoe: That sounds useful. My aunt used to leave hers with a neighbour who lived above the shops. Is there parking nearby?
Ian: There’s a free car park opposite the swimming pool. Leave the front row for the swimming club. You’ll need a permit from our steward. She’ll have a green umbrella so you can spot her.
Zoe: One last thing. Is there an electricity supply? I was thinking of taking a lamp.
Ian: Only for the food stalls, I’m afraid. Bring a battery if you want any lighting.`,
  questions: [
    fill('Trader’s surname — Zoe ___', 'Kimble', 'Zoe spells the final three letters B, L, E.'),
    fill('Booking — the ___ Friday of next month', ['fourth','4th'], 'Zoe rules out the earlier date because of a wedding.', 'ONE WORD OR AN ORDINAL'),
    fill('Goods for sale on this visit — ___', 'hats', 'The other traders already sell scarves. Zoe leaves hers at home.'),
    fill('Length of table required — ___ metres', ['two','2'], 'Zoe chooses the standard size over the longer upgrade.', 'ONE WORD OR A NUMBER'),
    fill('Location of stall — under the ___', 'clock', 'The ground by the fountain is unsuitable for the rack.'),
    fill('Rent payable this time — £___', ['12','twelve'], 'The discount is £8 off £20, leaving £12.', 'ONE WORD OR A NUMBER'),
    fill('Send the insurance ___ by email.', 'certificate', 'The certificate must arrive before Thursday.'),
    fill('Van access — use the ___ entrance.', 'east', 'Roadworks affect the wider west entrance.'),
    fill('All vehicles must leave the square by ___ a.m.', ['8:15','08:15','8.15','08.15'], 'Quarter past eight is the deadline before cleaning.', 'A TIME IN DIGITS'),
    fill('Obtain a parking ___ from the steward.', 'permit', 'The umbrella identifies the person who has the permits.')
  ]
}, {
  title: 'An introduction to the town pool',
  script: `Good evening. I’m Jan, and I run the adult programme at the town pool. Most of you have come straight from work and I know you’re keen to get into the water. I’ll just explain a few things first.

When we advertised a class for adults returning to swimming, we expected it to appeal mainly to people recovering from injury. We already offer sessions for complete beginners and a very successful racing club. In fact the great majority of applications came from parents who wanted to feel confident taking their children swimming on holiday. That’s helped us decide how to structure the next few weeks.

A number of you also wrote about bad memories of school swimming lessons. I was quite struck by how often people mentioned being the last to finish an exercise, or having to wait on the side while the rest of the class caught up. That’s why you’ll see several different activities going on together tonight. You’ll have a chance to try each of them in your own time.

For example, there’ll be very little emphasis on covering a particular distance. Our first priority is for you to be able to stop in deep water and rest comfortably. We’ll come to speed later if there’s interest. And although we can show you how to use the diving boards, that’s outside the course itself.

You may have seen a note about the changing rooms on the website. The showers are working again. The only inconvenience this evening is that the new lockers won’t accept coins. Collect a token from reception. You can hand it back on the way out. Towels are available to hire as usual.

Once you’ve changed, make your way to the benches under the big digital clock. You may find the usual route past the gym blocked by a line of children waiting to go home. If it is, take the passage next to the vending machines. Both routes come out on the same side of the building, exactly where we’ll be waiting to meet you.

Let me introduce the other members of the team. You’ll meet Pat in the water this evening. She’ll work with you individually to see how you move your arms and legs and suggest small adjustments. If you’ve been getting tired surprisingly quickly, she can often spot the reason. Ben usually does that job but he’s spending this term in the office arranging the sessions we run outside the building, including our trip to the lake.

Jo is the person to see if you need to swap to another evening. She has the attendance lists for all the groups and knows where there’s space. Finally, Sal, who joined us from a local sports shop, can advise you on buying goggles or choosing a suit. Nobody here works on commission and there’s absolutely no need to buy anything tonight.

If you’re curious about the coloured signs along the edge, those indicate where each activity begins. They can be seen from the water as well as from the side. You’ll also notice a white board on wheels. We’ll use that for drawing some of the movements we want to explain. It’s surprisingly difficult to demonstrate what your feet are doing when they’re a good distance below the surface.

After the session, please put the small floats back in the baskets by the steps. The large ones stay on the trolley. We’d appreciate a few comments about the lesson. There are cards in the café. If you’d rather write at home, a link to the same questions will be in tomorrow’s newsletter.

In the last week, friends and family can join us for a relaxed swim. The date is unchanged but we’ve moved it from the main pool to the teaching pool. That way we can have the whole space to ourselves. I’ll remind you nearer the time.`,
  questions: [
    choose('Most applicants wanted to swim more confidently with whom?', 'B', 'Parents preparing for family holidays outnumbered the expected rehabilitation group.', 'Club members', 'Their children', 'Other beginners'),
    choose('What will the course concentrate on first?', 'C', 'Jan prioritises resting comfortably where the water is deep.', 'Increasing speed', 'Reaching a distance target', 'Managing a pause in deep water'),
    choose('What is different tonight?', 'A', 'Showers work again and towels remain available. Lockers now take tokens.', 'How to operate a locker', 'Where to take a shower', 'The price of towel hire'),
    ...[
      ['Advice on movement','C','Pat watches arms and legs. Ben previously did this.'],
      ['Organising off-site activities','A','Ben now arranges the lake trip.'],
      ['Changing an attendance day','B','Jo has all the lists and can check capacity.'],
      ['Selecting equipment','D','Sal can advise on goggles and suits.']
    ].map(([d,key,why])=>choose('Who is responsible this term? ' + d,key,why,'Ben','Jo','Pat','Sal')),
    fill('Put the smaller floats in the ___', 'baskets', 'The trolley is for larger floats.'),
    fill('A link for feedback will appear in tomorrow’s ___', 'newsletter', 'The café has physical cards. The link is sent the following day.'),
    fill('Final family session — the ___ pool', 'teaching', 'The teaching pool replaces the original main pool booking.')
  ]
}, {
  title: 'Rehearsing a research presentation',
  script: `Nina: Have you got your slides, Yusuf? The tutor’s given us ten minutes between us. I thought we could run through our work on food labels and decide which bits to cut.
Yusuf: Sure. I’ve opened with those old advertisements we found in the city archive. They look fantastic blown up.
Nina: They do, but I’m worried we’ll spend too long talking about packaging history. The tutor specifically asked us to explain why people overlook information that’s right in front of them.
Yusuf: What if we show the audience two packets for a few seconds and then ask them which one has less salt?
Nina: Perfect. That lets them experience the problem themselves. We can put the old adverts on the handout.
Yusuf: I’m not sure how well they’ll see the packets from the back of the room. Last week I couldn’t read a thing on that chart someone held up.
Nina: There’s a camera on the lecturer’s desk that puts whatever you place underneath it onto the big screen. I’ve tried it with these, and even the ingredients are quite clear.
Yusuf: Does that mean we have to get there early to set it up?
Nina: No, the tutor can switch it on for us.
Yusuf: Now, the pilot. We recruited twelve students from the design department. I thought they’d find the small print easy to read, but half of them said it was hard to make out.
Nina: The print was fine when I checked it. Do you remember the sun coming through that huge window? It was bouncing straight off the plastic. We moved the table for the main study and nobody mentioned it again.
Yusuf: We’d better explain that. We also changed the order of the samples.
Nina: Yes. In the pilot almost everyone examined the first packet very carefully. By the last one they were barely looking. Rotating the order meant that every design had a chance to be first.
Yusuf: That reminds me, have we still got those sheets showing which order each person had? Somebody might want to see how we did it.
Nina: They’re in my folder. I’ve taken the names off, so if anyone asks we can hand round a couple of examples. We’ll have to explain that the letters refer to the designs and the numbers to the positions.
Yusuf: We kept the same brand name across the designs, though. A made-up one, so nobody could have any favourite product in mind.
Nina: That was worth doing. Shall we mention the extra interviews?
Yusuf: Definitely. I’d expected people to talk about colour, but several said the picture of a farm made them assume the food was healthy. That explains a result we couldn’t make sense of from the numbers alone.
Nina: Did anyone pick up on the little banner across the top?
Yusuf: One person remembered seeing it but couldn’t say what it was for. I was rather pleased, in a way. We spent ages trying to make the packets look like the sort of thing you see in a real shop, and most of us probably walk past dozens of those banners without taking them in.
Nina: We have to be careful. Only six people stayed for those interviews, and they all volunteered. We can suggest an explanation without saying it applies to everyone.
Yusuf: Agreed. For the results, I was going to show the full table with the correct responses for all eight designs.
Nina: The numbers will be tiny. Let’s use a bar chart for the three designs that best illustrate the point, and make the table available afterwards.
Yusuf: Fine. There’s also that recording of the participant thinking aloud. It’s interesting, but there’s traffic noise throughout.
Nina: We’ve got permission to quote her anonymously. Use a sentence from the transcript instead.
Yusuf: Good. And the final slide? My suggestion was to repeat the experiment with professional chefs.
Nina: That’s quite a specialised group. Our volunteers were all under twenty-five. I’d start by recruiting some older shoppers.
Yusuf: Fair enough. I’ll put that first. Could you handle questions about how we chose participants? I’ll take anything about the statistics.
Nina: Yes. I’ll bring the packets too.`,
  questions: [
    choose('How will the pair start their talk?', 'B', 'They choose an audience task. Advertisements go in the handout.', 'By tracing the history of labels', 'By asking listeners to compare products', 'By summarising the tutor’s comments'),
    choose('What was the likely cause of reading difficulty in the pilot?', 'C', 'Moving the table removed complaints about glare from plastic.', 'Insufficient design experience', 'Poor print quality', 'Light reflected from packaging'),
    choose('Why rotate samples?', 'A', 'Careful examination fell away after the first packet.', 'Attention varied with position', 'Participants remembered the prices', 'The researchers wanted shorter sessions'),
    choose('Why invent a brand?', 'C', 'Yusuf wanted to remove pre-existing preferences.', 'To make the packaging realistic', 'To avoid mentioning the city', 'To reduce the effect of loyalty'),
    choose('What surprised Yusuf in the interviews?', 'B', 'An image of a farm affected judgments of healthiness.', 'The strength of colour preferences', 'The meaning attached to an illustration', 'The time needed to read labels'),
    choose('What does Nina caution against?', 'A', 'Only six self-selected participants stayed, limiting generalisation.', 'Extending interview findings to everyone', 'Using numbers at all', 'Giving reasons for the results'),
    fill('Display three examples in a bar ___', 'chart', 'The complete table would be hard to read on screen.'),
    fill('Use a sentence from the ___ in place of noisy audio.', 'transcript', 'The recording contains traffic. A permitted quotation is clearer.'),
    fill('Recruit older ___ for the next study.', 'shoppers', 'Nina prioritises age diversity over a specialist group.'),
    fill('Yusuf will answer questions about the ___', 'statistics', 'Nina covers recruitment while Yusuf handles the figures.')
  ]
}, {
  title: 'Measuring darkness over the countryside',
  script: `A photograph of the night sky can be deceptive. Adjust your camera, leave the shutter open for longer, and a scene that looked black to you can turn a rather lovely shade of orange. To compare conditions at different places, our rural survey needed something more consistent than photographs taken by visitors. Today I’ll explain how we built up a picture of artificial light across the county.

The first instrument we tried was a small electronic meter designed to point vertically upwards. It was inexpensive and gave a reading in seconds. In preliminary trials, however, two apparently identical units placed side by side gave increasingly different readings as the temperature fell. We therefore tested every unit in a refrigerated chamber before sending it out. That allowed us to apply a correction to each instrument.

Calibration, as the process is called, was quite a substantial part of the work. The little devices arrived in batches over several months and it would have been convenient to assume that all the units in a batch behaved alike. In fact, some of the biggest differences we found were between units with neighbouring serial numbers. A label fixed to the back of each device made it possible to match every reading to the appropriate correction later.

The volunteers were recruited through walking clubs. We’d initially considered schools, but a surprising number of the sites were a long way from the nearest road. Route planning was more important to us than familiarity with astronomy. The volunteers received a short training session in daylight and then spent an evening practising together in a field.

Each team was assigned a square on the county map. We asked them to start at the centre, unless an obstacle such as a building blocked their view. In that case they could move a short distance and record the new position. We also asked them to wait until the moon had set. Even a thin crescent could affect readings at our darkest sites.

You might reasonably ask why we didn’t simply do the whole job from the top of a hill. Certainly the great domes of light over the larger towns can be seen from a considerable distance on a clear night. But someone standing on a hill looking towards the horizon is measuring something quite different from someone looking straight up in a valley. We were interested in the conditions a person would experience from the ground at a particular place.

A difficulty we hadn’t anticipated came from the volunteers themselves. Many used a phone to check the instructions just before making an observation. Light from the screen occasionally reached the instrument. We replaced the electronic checklist with a card printed in large letters and asked people to keep the phone in a pocket until the measurement was complete.

When we mapped the results, the brightest patch outside the towns surrounded a complex of greenhouses. The owners were experimenting with longer growing days for a particular crop. They already used curtains along the sides of the buildings. From the road you could barely see a glow. A considerable amount of light, however, was escaping through the roof.

On cloudy nights that glow spread over a much wider area. Our volunteers were tempted to leave these observations out, because clouds can hide the stars. For the question we were asking, the observations were essential. The underside of a cloud can send light from the ground back towards an observer. A rural location some distance from the source could therefore become brighter even as the number of visible stars fell.

To give you a sense of how this worked in practice, imagine looking out of a train window as you approach a town at night. You can sometimes see a pale patch on the clouds well before you see a single street. As the train moves closer, the patch seems to grow. Now imagine standing still and watching a bank of clouds drift in from the direction of the town. This is the sort of change the observers were describing in their field notes.

In the second winter the owners installed movable blinds above the crop. The effect at nearby sites was encouraging. Yet during the same period the council replaced many lamps along the main road. We had no way of separating the contribution of the two changes in the original survey. The next stage will involve taking measurements while the growers open and close the blinds at agreed intervals on a single night. That should allow us to hold the contribution from the road approximately constant.`,
  questions: [
    fill('Differences between meters increased with falling ___', 'temperature', 'The readings diverged as conditions became colder.'),
    fill('Every unit was checked in a refrigerated ___', 'chamber', 'The controlled cold test allowed individual corrections.'),
    fill('The survey obtained volunteers from walking ___', 'clubs', 'Schools were considered, but remote access favoured walkers.'),
    fill('The preferred starting position in each square was its ___', ['centre','center'], 'Only obstacles justified moving away from the centre.'),
    fill('Take readings after the ___ has set.', 'moon', 'Even a crescent could affect the darkest sites.'),
    fill('A printed ___ replaced instructions on a phone.', 'card', 'Screens emitted unwanted light. The team supplied a large-print card.'),
    fill('The brightest rural area contained a complex of ___', 'greenhouses', 'The growers extended the growing day using artificial lighting.'),
    fill('Light escaped upwards through the ___', 'roof', 'Side curtains hid the glow from road users while light escaped above.'),
    choose('Why retain measurements made under cloud?', 'A', 'Clouds can redirect artificial light towards a distant observer.', 'They show how light returns to the ground', 'They reveal more faint stars', 'They are less affected by growers'),
    choose('What is the purpose of the proposed single-night experiment?', 'C', 'Changing the blinds over short intervals limits confounding by road improvements.', 'To compare two crops', 'To test new lamps', 'To isolate the influence of the blinds')
  ]
}]

export const academicB = [{
  title: 'An orchard beneath the streets',
  text: `A
A redevelopment project in the port of Densley gave archaeologists a rare opportunity to examine the ground beneath an entire street. Old maps showed a row of warehouses, demolished when a railway was extended towards the docks. The team expected to uncover foundations and perhaps the remains of a drain shown on a plan drawn up by the railway company. Instead, below the floor of the first warehouse, they encountered a series of dark circles in the pale sandy soil. Each circle was approximately a metre across. Seen from above, the marks formed two almost perfectly straight lines.

B
At first the excavators interpreted the circles as holes for the posts of an earlier wooden structure. Such holes are common on sites where successive generations have built on the same narrow strip of land. Two observations made them reconsider. The marks extended well beyond the boundary of the warehouse, continuing under what had once been an open yard. More significantly, narrow dark streaks ran outwards from several circles, dividing repeatedly as they grew thinner. When a section was cut through one mark, the streaks could be followed down into the sand. They looked remarkably like the traces left by decayed roots.

C
A specialist in plant remains was invited to take samples. Most of the soil was dry and contained little that she could identify. Near the former shoreline, however, an unusually high water table had kept the lowest layers wet. In this environment the supply of oxygen was limited and fragments of organic material had survived. Among them were several pieces of wood with a pattern of tiny internal passages characteristic of a group of trees that includes both apples and pears. The microscope could narrow the possibilities but could take the identification no further.

D
The search then moved to the town records. A list of rents collected on behalf of a local school mentioned a piece of ground described as the lower orchard. For decades historians had assumed this referred to land on the opposite bank of the river, where fruit trees still grew within living memory. An overlooked detail in a later agreement placed the orchard next to a public well. Only one well appeared in the surviving accounts for the maintenance of the waterfront, and its position could be established from a dispute about access between two neighbouring merchants.

E
The documentary evidence was appealing, but the dates presented a difficulty. The rent list was compiled almost eighty years before the earliest warehouse was built. The trees in the list might have been removed and replaced several times during that interval. To establish a closer connection, the archaeologists examined the material used to fill the circular holes. One contained fragments of a decorated bowl of a type that reached the port only in the final years before construction. The fragments suggested when that particular hole had been filled, although they offered no direct indication of when the tree first took root.

F
A further discovery came from a ditch running parallel to the rows. In its lowest layer were hundreds of fruit seeds, most of them from apples, mixed with small pieces of crushed skin. The mixture resembled the residue left after pressing fruit for juice. It was tempting to conclude that the trees had supplied a commercial press on the site. Yet waste from the market was regularly carried to the waterfront to raise the level of low ground. A load of material deposited for this purpose could have produced much the same concentration of seeds.

G
The reconstruction now displayed in the town hall makes these differences in certainty unusually visible. The positions of the excavated circles are marked on the floor in solid lines. Above them hang outlines of trees made from thin wire. A visitor standing at one end of the room sees rows of overlapping branches. From the side, the same trees almost disappear. Labels describe the evidence permitting each stage of the reconstruction, and an empty space at the far end invites visitors to consider where a press might have stood. No machinery has been added. For the designers, leaving a gap in a display was preferable to giving an attractive possibility the appearance of a discovery.`,
  questions: [
    fact('excavators knew about a possible drain before digging began.', 'TRUE', 'A mentions a railway plan showing the drain.'),
    fact('the circles were initially thought to be connected with trees.', 'FALSE', 'B gives wooden building posts as the first explanation.'),
    fact('all the marks lay within the former warehouse.', 'FALSE', 'B traces them under an open yard as well.'),
    fact('the specialist had worked on a previous excavation in Densley.', 'NOT GIVEN', 'C identifies her role without giving a work history.'),
    fill('Preservation near the shoreline benefited from restricted ___', 'oxygen', 'C links saturated lower layers with a limited oxygen supply.'),
    fill('The structure of the wood was consistent with apples or ___', 'pears', 'C says microscopic examination could not separate the two.'),
    fill('The rent list was drawn up for a local ___', 'school', 'D identifies the institution on whose behalf rents were collected.'),
    fill('A later agreement located the orchard beside a public ___', 'well', 'D connects this feature with a dispute between merchants.'),
    fill('Dating one filled hole depended on pieces of a decorated ___', 'bowl', 'E dates the fill using a recently imported type of vessel.'),
    choose('Which question remains open after the discovery in E?', 'A', 'The bowl helps date filling, leaving the initial planting unresolved.', 'When the tree was planted', 'Whether the holes formed rows', 'What lay above the holes', 'Which feature helped locate the orchard'),
    choose('Why mention work to raise the ground level?', 'D', 'Market waste could have been brought in as fill.', 'To explain the shape of the ditch', 'To date the earliest warehouse', 'To prove that the soil was fertile', 'To offer a different origin for the seeds'),
    fill('The exhibition represents branches with thin ___', 'wire', 'G describes suspended outlines made of wire.'),
    choose('What does the missing press communicate?', 'B', 'An empty space avoids presenting an attractive possibility as fact.', 'The equipment was sold', 'There is insufficient evidence to depict it confidently', 'The room is too short', 'The exhibition is unfinished')
  ]
}, {
  title: 'Practising a movement without moving',
  text: `A
A pianist waiting to go on stage may appear to be resting while silently rehearsing the opening bars of a difficult piece. Some performers describe hearing the music internally. Others report a vivid sensation of the distance between successive keys and the effort involved in moving from one to another. Both activities are commonly described as mental practice. For researchers interested in the acquisition of movement, the breadth of that term creates a problem. Two volunteers who say they have followed an instruction to imagine playing may have spent the interval doing quite different things.

B
In one investigation, Lina Moss tried to make the distinction observable by varying the imaginary instrument. Experienced players learnt a short sequence on a standard keyboard. They were then asked to imagine repeating it on an instrument with unusually wide keys, pressing a pedal at the beginning and end of the imagined performance. Those instructed to concentrate on the sensation in their hands took longer on the wider keyboard. Those asked to concentrate on the sound showed little change. The melody, of course, was identical in both cases. A difference in elapsed time provided a clue to the activity taking place during an otherwise silent interval.

C
Felix Rao approached the question from the opposite direction. Instead of altering the imagined setting, he altered the physical position of the person doing the imagining. Participants sat with one hand either resting naturally on a table or tucked awkwardly behind the back. They viewed pictures of a hand holding an everyday object and decided whether it was a left or a right hand. Responses slowed when the pictured posture was particularly difficult to reach from the participant’s actual position. Rao argued that people sometimes arrive at a visual judgement by mentally moving part of their own body.

D
Neither study established whether imagining an action improved later performance. To investigate that issue, Mina Lake taught volunteers to guide a metal ring along a winding wire without touching it. Contact completed an electrical circuit and produced a brief tone. After an initial attempt, some volunteers practised with the apparatus and some imagined working their way along the wire. Others spent the same interval reading a description of the construction of the apparatus. All returned the next day for a further attempt. Lake recorded both the number of contacts and the time taken to reach the far end.

E
The first analysis appeared to put the imagination group ahead of the readers. Its members made fewer contacts on their return. They also took considerably longer to finish. When Lake compared attempts of similar duration, much of the apparent benefit disappeared. Those who had physically practised, by contrast, generally made fewer contacts even when moving at the same speed as the readers. It is possible that mental rehearsal had simply encouraged a cautious approach. In a task where a single mistake would be expensive, increased caution could itself be useful, but it is a different outcome from improved control at a given speed.

F
A colleague, Arlo Eden, wondered whether the novices had possessed enough information to imagine the task accurately. In a second experiment everyone first practised with the wire until they could complete three consecutive runs within a specified time and with no more than two contacts per run. Only then were the volunteers divided into groups. This time the advantage of imagined practice over reading was still visible when speed was taken into account. Eden suggested that physical experience might supply details of the resistance and weight of the ring that an observer could hardly be expected to invent.

G
The second experiment has sometimes been presented as showing exactly how much physical practice is necessary before mental rehearsal becomes worthwhile. That goes well beyond the comparison. A single entry requirement was tested, and some volunteers had needed many more attempts than others to satisfy it. Moreover, the people who never reached the requirement were absent from the final analysis. A trainer deciding how to spend an hour with a mixed group would reasonably want to know what happened to them. The next useful comparison might therefore begin with a fixed period of physical practice for everyone and retain the results of even the least successful participants.`,
  questions: [
    ...[
      ['changed the actual posture of people in a study','B','C describes a hand on a table or behind the back.'],
      ['added a performance requirement before assigning groups','D','F requires three qualifying runs before allocation.'],
      ['used a pedal to time an imagined sequence','A','B records the start and end of silent playing.'],
      ['identified a possible trade-off between caution and speed in beginners','C','E reanalyses the first wire study led by Lake.']
    ].map(([claim,key,why])=>choose('Who ' + claim + '? Names may repeat.',key,why,'Lina Moss','Felix Rao','Mina Lake','Arlo Eden')),
    choose('Why was the melody kept constant?', 'A', 'A change in reach could be considered separately from changes in sound.', 'To isolate the effect of imagined key spacing', 'To test memory for familiar tunes', 'To prevent foot movement', 'To recruit less experienced musicians'),
    choose('How did Rao explain the delay?', 'C', 'C links judgment to a simulated move from the current posture.', 'Objects were hard to name', 'Volunteers had to lift heavy objects', 'A movement was mentally simulated', 'The pictures changed rapidly'),
    fill('An error on the wire closed an electrical ___', 'circuit', 'D describes how contact triggered a sound.'),
    fill('The comparison group read about the ___ of the apparatus.', 'construction', 'D specifies the subject of their reading.'),
    fill('The follow-up attempt occurred the next ___', 'day', 'D gives the delay before retesting.'),
    fill('In the second experiment each qualifying run allowed at most ___ contacts.', ['two','2'], 'F requires three runs but permits only two contacts on each.', 'ONE WORD OR A NUMBER'),
    view('Greater caution may have practical value where errors are costly.', 'YES', 'E distinguishes useful caution from improved control.'),
    view('Eden established the minimum useful amount of physical rehearsal.', 'NO', 'G rejects a precise threshold based on one entry criterion.'),
    view('Most excluded volunteers were younger than those retained.', 'NOT GIVEN', 'G discusses exclusion without any age breakdown.'),
    view('Future work should retain data from poorer performers.', 'YES', 'G proposes keeping the least successful participants in the comparison.')
  ]
}, {
  title: 'Who gets to draw a quiet place?',
  text: `A
A map issued by a municipal authority carries a particular kind of authority of its own. Draw a green boundary around a patch of ground, label it quiet and a reader can be forgiven for expecting a peaceful lunch there. If the patch in question lies beneath the flight path of a busy airport, complaints will follow. The official response may be that, averaged across the whole year, the recorded sound at that location falls below a published limit. Both the lunch party and the authority could be entirely accurate in their descriptions. They are answering different questions.

B
The attraction of a single sound limit is considerable. It gives a planning committee a rule that can be applied to a proposal without first deciding whether the people most likely to object are particularly sensitive. It also allows a resident to challenge a development using evidence that a tribunal can examine. Those who would abandon measurement altogether in favour of personal impressions should consider which parties can afford to turn their impressions into persuasive public testimony. A standard instrument, imperfect though it may be, can sometimes give a relatively powerless group a means of being heard.

C
The difficulty comes when a figure devised for one administrative purpose is made to serve another. An annual average may be a useful starting point for investigating long exposure to traffic. A person looking for somewhere to read during a lunch break needs to know how likely it is that the next half hour will be interrupted. A park with six very noisy minutes in every hour and another with a steady murmur could be assigned similar values on a conventional map. To the reader, the distribution of the noise may matter as much as its total amount.

D
One response has been to send residents out with a phone application that allows them to mark places they find restful. This brings a welcome range of experience into the discussion. It also brings the familiar difficulty that an area may appear on the resulting map because many volunteers pass through it. The white space beside a housing estate may indicate a shortage of peaceful corners, a shortage of volunteers or a shortage of mobile data. Treating it as a statement about the quality of the estate would be particularly unfortunate if the map were then used to direct investment towards sites already popular with contributors.

E
A less obvious problem is hidden in the instruction to identify a restful place. During a survey I observed, several participants nominated a busy public fountain. Its continuous splashing made a conversation at the next bench difficult to follow. For those participants, freedom from the obligation to listen to strangers was an important part of relaxation. A man who had come to watch birds avoided the same fountain because it covered the calls he wanted to hear. Averaging their ratings would erase precisely the distinction that might help the next visitor make a choice.

F
An alternative would be to invite contributors to describe an activity, a time and a limiting event. A person might report having read for twenty minutes on a weekday morning before a delivery vehicle arrived. Another might have talked comfortably with a friend at the same spot during the afternoon. Such entries could be grouped without requiring anyone to declare the place itself quiet or noisy. To make the accounts comparable, a small set of activities could be suggested, with room for contributors to describe others in their own words.

G
This would still leave parts of the city unvisited. Here the authority has a responsibility that cannot reasonably be passed to a volunteer network. It could select a sample of neglected locations, send trained observers at different hours and publish the resulting accounts alongside the volunteered ones, clearly indicating the source of each. An occasional comparison between an observer’s description and a simultaneous instrument reading would also help explain why two kinds of evidence sometimes diverge. The object would be to learn when each is useful, rather than to appoint one as the permanent judge of the other.

H
The resulting map would undoubtedly be harder to print on a single sheet. A paper edition could still show the measured values and a small selection of accounts, with a fuller version available in libraries as well as online. What matters is that a blank area should be recognisable as a gap in knowledge and that a recommendation should reveal the circumstances in which it was earned. A map worth consulting before lunch may have to admit that it knows very little about the same place after dark.`,
  questions: [
    view('The lunch party and the officials could both be giving accurate accounts.', 'YES', 'A distinguishes immediate experience and annual averages.'),
    view('A common limit can help people challenge a planning decision.', 'YES', 'B describes testable evidence for a tribunal.'),
    view('Personal testimony alone would necessarily make planning fairer.', 'NO', 'B warns that persuasive testimony can require unequal resources.'),
    view('The city should relocate its airport.', 'NOT GIVEN', 'The flight path illustrates a problem of interpretation. No relocation is proposed.'),
    view('Annual averages have no legitimate use in noise studies.', 'NO', 'C allows a role in investigating prolonged exposure.'),
    choose('What do the two parks in C illustrate?', 'B', 'Similar summaries can conceal different patterns of interruption.', 'Visitors dislike all steady sounds', 'Timing may differentiate similar averages', 'A minute is too short for measurement', 'Both parks require investment'),
    choose('What risk does the writer see in a volunteer map?', 'A', 'D warns that spending may favour places already visited by contributors.', 'Existing popularity could attract further resources', 'Every volunteer would submit too many reports', 'Phone readings might damage equipment', 'Residents might stop visiting parks'),
    choose('Why was the fountain restful for several people?', 'D', 'E explains that splashing masked nearby conversations.', 'It attracted rare birds', 'The benches were usually empty', 'It was distant from traffic', 'It obscured other people’s speech'),
    fill('The writer suggests reporting an activity, a time and a limiting ___', 'event', 'F uses the arrival of a delivery vehicle as an example.'),
    fill('For less visited places the authority could employ trained ___', 'observers', 'G gives the authority a role in filling coverage gaps.'),
    fill('Each account should clearly display its ___', 'source', 'G asks that readers can distinguish contributors from assigned observers.'),
    fill('In addition to the internet, fuller information could be offered in ___', 'libraries', 'H proposes an alternative access point for the fuller version.'),
    choose('Which map would best reflect the writer’s priorities?', 'C', 'H asks for visible uncertainty and context for each recommendation.', 'One ranking every district by popularity', 'One omitting all measured levels', 'One identifying gaps and conditions of observations', 'One labelling every space permanently')
  ]
}]

export const generalB = [{
  title: 'Travel and accommodation on Fell Island',
  text: `Finding a place to stay

A · The Old Ferry House
Our six rooms overlook the harbour. Rates include a cooked breakfast served from seven in the dining room. For guests leaving on the first boat, we can leave a breakfast bag outside the room the previous evening. Let us know by four in the afternoon. We accept bookings for a single night throughout the season, except during the sailing festival in June when the minimum stay is three nights.

B · Spring Farm
Two cottages share a sheltered garden and a laundry room. There is a small extra charge for use of the dryer. We are happy to deliver a box of vegetables from the farm on your arrival day. Guests who would like to help with feeding the animals should speak to the farmer at breakfast time. Children are welcome but must have an adult with them whenever they enter the farm buildings.

C · West Ridge Hostel
Beds in shared rooms are available to walkers and cyclists. We do not take private vehicles and the last kilometre from the bus stop is along a steep footpath. A locked shed beside the kitchen is available for bicycles at no charge. You can hire a sleeping bag if you want to travel light. The hostel supplies pillows and clean covers. Please bring your own food as the nearest shop closes before the afternoon bus arrives.

D · Gull Cottage
This former post office has been converted into a holiday home for four. One well-behaved dog can stay by arrangement. There are no steps between the parking space and the ground-floor bedroom, which has its own bathroom. An adapted taxi can be booked through the owner. A returnable deposit is required when collecting the keys and will be refunded within a week of departure, provided nothing is damaged.

Booking enquiries
All four properties accept enquiries through the island visitor centre. If you have a particular date in mind, ask the centre to check availability before buying your ferry ticket. A reply from the centre gives you an indication of vacancies only. To secure a room or a bed you need a confirmation from the property itself. Quote your reference when contacting the owner about a change of plan.

Island buses · Summer timetable notes

Route 1 links the ferry terminal to the village every thirty minutes between eight in the morning and six in the evening. On Sundays the service starts an hour later. If the last ferry arrives late, the driver of the final bus will wait for up to twenty minutes. Call the ferry office while you are still on board if you think you will need a taxi instead.

Route 2 is a circular service from the village to the western beaches and back through the hills. There are three departures each day, at 9.15, 12.45 and 16.30. The first bus runs in the opposite direction on Wednesdays to take passengers to the hill market before it gets crowded. Outside the village, raise a hand clearly if you want a bus to stop. Drivers cannot pick you up on bends.

A day ticket covers both routes until the end of service on the date of purchase. It is sold on board and at the village shop. Drivers take cards but cannot give change for cash payments. Up to two children under five can travel free with each paying adult. Fold pushchairs before boarding if the wheelchair space is required.

Space for bicycles is available only on Route 2. Reserve a place at the ferry office by five on the previous day. The driver will check your reservation before fitting the bicycle to the rack. A reservation guarantees room for the bicycle, but you must still buy a ticket for yourself. If you cancel your journey, tell the office so that another cyclist can use the space.`,
  questions: [
    ...[
      ['allows guests to take part in looking after animals','B','Spring Farm invites guests to help at feeding time.'],
      ['offers a meal for an early departure','A','The Ferry House can leave a breakfast bag overnight.'],
      ['requires a walk uphill to reach it by public transport','C','The hostel is a steep kilometre from the bus stop.'],
      ['was once used for a public service','D','Gull Cottage used to be a post office.'],
      ['charges separately for drying clothes','B','The farm adds a dryer fee.'],
      ['can arrange transport adapted for accessibility','D','The cottage owner can book an adapted taxi.']
    ].map(([detail,key,why])=>fill('Which accommodation ' + detail + '? Letters may repeat.',key,why,'ONE LETTER A–D')),
    fact('Route 1 begins at the same time every day.', 'FALSE', 'It starts an hour later on Sundays.'),
    fact('a delayed evening ferry may be met by a bus after its scheduled departure time.', 'TRUE', 'The final driver can wait up to twenty minutes.'),
    fact('the hill market closes at midday on Wednesdays.', 'NOT GIVEN', 'The text explains the changed direction without giving closing time.'),
    fact('drivers are permitted to collect passengers on bends.', 'FALSE', 'The timetable rules explicitly prohibit this.'),
    fill('Drivers taking cash cannot provide ___', 'change', 'Cards are accepted, but exact cash is needed.'),
    fill('Maximum number of children under five travelling free per paying adult — ___', ['two','2'], 'The allowance applies to each paying adult.', 'ONE WORD OR A NUMBER'),
    fill('Book bicycle space through the ferry ___', 'office', 'The previous-day reservation must be made at the ferry office.'),
    fill('The driver places the bicycle on a ___', 'rack', 'The reservation is checked before the bicycle is attached.')
  ]
}, {
  title: 'At work in a furniture company',
  text: `New employees · The sample room

The sample room holds pieces of fabric, wood and metal that our sales staff use to show customers the range of finishes available. It opens at eight and closes at four, an hour before the main office. Staff working later can collect previously reserved samples from the security desk until six. The security officer cannot accept returns or issue a sample that has not been reserved.

On your first visit the room assistant will show you how to search the catalogue. Each sample has a code printed on a white strip along its edge. Always use this code when placing an order. The names of colours can change between seasons, even when the material itself remains exactly the same. If the strip has come loose, put the sample in the tray marked for checking. Please do not try to match it by eye with another piece.

Small samples may leave the building for up to five working days. Larger display panels can be used in the meeting rooms only. When a customer wishes to take a panel away, offer to arrange a visit by a representative instead. For visits further than forty kilometres from the showroom, obtain written approval from the regional manager before suggesting a date to the customer.

Return each item to the assistant, who will scan it and check for damage. If a customer has kept a sample beyond the loan period, report the delay using the online form. The system will continue to list the item against your name until it is physically returned. Sending the form prevents an automatic reminder being posted to your home address. It does not renew the loan.

Internal vacancies · Working on a product launch

For each new collection we invite staff from across the company to join a temporary launch team. Team members spend one day a week on the project for eight weeks while continuing their usual jobs on the other days. The project day is normally Thursday, though the final public event takes place on a Saturday. Staff working at that event receive a day off the following week.

You may apply as soon as you have completed your induction. Your line manager must first confirm that your normal duties can be covered on the project days. A blank confirmation form is available on the shared drive. Attach the completed form and a brief statement of interest to your application. Do not include a photograph or a copy of your original job application.

Applicants are invited to a group exercise in which they decide how to display a range of products within a limited space. There is no single correct layout. The assessors pay particular attention to how people draw quieter colleagues into the discussion and respond when somebody questions a suggestion. Previous experience of arranging displays is useful but does not attract separate marks.

If appointed, you will work with a colleague from another branch. Each pair receives a small budget for testing possible display materials. Purchases above fifty pounds require advance permission from the project leader, even when there is enough money left in the budget. Keep all receipts and submit them together with the expenses sheet on the last working day of each month. The company cannot reimburse items bought with a personal discount voucher.

At the end of the project, pairs present one successful idea and one that failed. Explain what you changed after testing and what you would do differently with more time. The project leader will send your line manager a written account of your contribution. You can request a copy for your own development record and discuss it at your next regular review.`,
  questions: [
    fill('Collect reserved materials after closing at the ___ desk.', 'security', 'The officer can issue previously reserved items until six.'),
    fill('Identify a sample when ordering by its ___', 'code', 'Colour names can change across seasons. The printed code is required.'),
    fill('Place a sample with a detached strip in the checking ___', 'tray', 'The tray replaces attempts to match colours by eye.'),
    fill('Small samples can be taken out for up to ___ working days.', ['5','five'], 'The five-day limit is for small pieces only.', 'ONE WORD OR A NUMBER'),
    fill('An alternative to lending a panel is a visit from a ___', 'representative', 'Display panels must remain in meeting rooms.'),
    choose('What does reporting a late sample achieve?', 'B', 'The form stops a posted reminder while responsibility and deadline remain unchanged.', 'It extends the loan', 'It stops a letter being sent home', 'It removes the employee’s name'),
    fact('participating staff are released from all their normal duties for eight weeks.', 'FALSE', 'They work on the launch one day a week and continue their usual duties.'),
    fact('staff at the Saturday event receive time off the next week.', 'TRUE', 'The event earns a compensatory day.'),
    fact('the company limits the number of applicants from each branch.', 'NOT GIVEN', 'Pairing involves different branches, but application quotas are unspecified.'),
    fill('The line manager must confirm that normal ___ can be covered.', 'duties', 'The confirmation concerns coverage on project days.'),
    choose('What is particularly important during the exercise?', 'C', 'Assessors look for inclusive discussion and responses to questions.', 'Following a standard layout', 'Describing previous displays', 'Involving less vocal team members'),
    fill('The project leader must approve individual purchases above £___ in advance.', ['50','fifty'], 'Budget availability does not remove the approval threshold.', 'ONE WORD OR A NUMBER'),
    fill('Send receipts with the expenses ___', 'sheet', 'The sheet and receipts go together on the final working day of each month.')
  ]
}, {
  title: 'When the town clock went on tour',
  text: `A
For nearly a hundred years the residents of Bellcross set their watches by a clock high above the corn exchange. When the building was sold for conversion into apartments, the sales agreement protected the clock face but made no mention of the machinery behind it. The developer offered to install an electric movement that would keep excellent time and take up less room than a kitchen cupboard. The original mechanism, a complicated arrangement of wheels and weights standing on an iron frame, would be available to anyone prepared to take it away.

B
The local museum wanted it. The problem was where to put it. A surveyor who examined the gallery floor advised against bringing anything so heavy into the building. Storage in a council depot was possible, though it seemed a pity to hide a machine that most of the population had heard every day without ever seeing it. Then a retired bus driver called Elsie Carr pointed out that the town owned a vehicle designed to carry several tonnes and equipped with windows on both sides. It had recently finished its working life as a mobile library.

C
The idea of a travelling exhibition appealed to the villages around Bellcross. Many had lost their regular bus service and a visit to the museum could involve an expensive taxi ride. Seven village committees promised to provide a parking space and help publicise a visit. A small grant paid for the removal of the bookshelves and the installation of a platform that spread the load across the floor of the vehicle. A local engineering firm agreed to move the clock in exchange for permission to film the operation for its apprentices.

D
Getting the mechanism down from the tower proved easier than expected. Behind a layer of modern plaster the engineers discovered a wide opening through which the clock had originally been lifted. The difficulty came when they measured the distance from the platform to the roof of the library van. The machinery would fit with several centimetres to spare, but there was nowhere for the weights to descend. In the tower they had travelled almost the full height of the building before the caretaker had to wind them back again.

E
An apprentice suggested digging a hole beneath the van at each stop. This raised a laugh until somebody realised that there was already a suitable space below the floor, between the rear wheels. A metal box was fitted there, with an inspection window through which visitors could see the weights. Their journey was now so short that the clock needed winding several times during a single afternoon. For the volunteers this turned out to be an advantage. The winding process attracted a larger crowd than almost any other part of the demonstration.

F
On the first trip a different problem appeared. The van was parked on a village green that looked level until a guide tried to set the clock going. The pendulum swung for a minute or two and then stopped. A carpenter from a neighbouring stall brought over a spirit level and some wooden blocks. Once the platform was horizontal the pendulum settled into a regular rhythm. The blocks became a permanent part of the travelling equipment, along with a notebook in which the driver recorded the most suitable position at each destination.

G
Inside the van visitors could follow the path of the power from the hanging weights to the hands of a small replacement dial. The original face, of course, remained on the corn exchange. A coloured ribbon marked one tooth on a slow wheel, enabling people to see movement that was otherwise almost impossible to detect during a brief visit. For children there was a separate wooden model that could be taken apart and assembled again. Several adults spent so long working on it that a second model had to be made.

H
At the third village an elderly man arrived carrying a tin of coins. He explained that his father had been responsible for adjusting the clock and had kept the coins in a drawer in the tower. Adding a small weight to a particular point on the pendulum, he recalled, had altered the rate at which the clock ran. The museum already possessed a set of instructions describing the adjustment, but nobody had known what the caretaker actually used. The coins went on display beside a copy of the relevant page, with a note identifying the source of the story.

I
After two summers the vehicle needed extensive repairs. The museum had meanwhile acquired a former workshop with a solid concrete floor, and the committee voted to give the clock a permanent home there. Some volunteers worried that village audiences would once again be left out. The solution was to keep the smaller models on the road. They could travel in an ordinary car with a box of photographs and a short film showing the weights descending beneath the van. The museum also arranged a monthly minibus from a different village each time.

J
The clock now runs for much longer between windings, thanks to a narrow shaft in the workshop floor. On exhibition days, however, a guide winds it at exactly three in the afternoon even when the weights have barely begun their descent. A notice explains why. On the last journey of the old library van a child had written in the visitors’ book that the best thing about watching a clock being wound was finding out that keeping time was somebody’s job. The committee thought the point too good to lose.`,
  questions: [
    fact('the sale required the developer to preserve the original machinery.', 'FALSE', 'A distinguishes the protected face from the unspecified movement.'),
    fact('the museum gallery presented a potential problem because of the clock’s weight.', 'TRUE', 'B reports the surveyor’s warning about the floor.'),
    fact('Elsie had previously driven the mobile library herself.', 'NOT GIVEN', 'B identifies her former job as a bus driver without linking her to this vehicle.'),
    fill('How many village committees offered parking?', ['seven','7'], 'C records seven commitments.', 'ONE WORD OR A NUMBER'),
    fill('The engineering firm wanted a film to train its ___', 'apprentices', 'C explains the exchange for moving the mechanism.'),
    fill('An opening in the tower was hidden behind modern ___', 'plaster', 'D describes the discovery that helped the removal.'),
    fill('The weights descended into a box between the rear ___', 'wheels', 'E places the box beneath the floor.'),
    choose('What was an unexpected benefit of limited space for the weights?', 'B', 'Frequent winding drew particularly large crowds.', 'The machine ran faster', 'Visitors saw a popular process more often', 'Volunteers worked shorter shifts', 'The original dial could be included'),
    choose('Why did the driver start keeping a notebook?', 'D', 'F records where the vehicle could best be positioned for level operation.', 'To track ticket income', 'To record volunteer attendance', 'To list replacement parts', 'To remember suitable parking positions'),
    fill('What coloured object made slow movement easier to notice?', 'ribbon', 'G describes marking a single tooth on a wheel.'),
    fill('The visitor’s story identified ___ as the objects once used for adjustment.', 'coins', 'H contrasts a known procedure with the previously unknown objects.'),
    choose('How did the museum continue bringing exhibits to villages?', 'A', 'Models, photographs and a film could travel by car.', 'It used portable material', 'It bought a heavier library van', 'It lent out the original mechanism', 'It moved the workshop annually'),
    choose('Why is the clock wound at three on exhibition days?', 'C', 'J uses a child’s comment to explain the value of showing the work involved.', 'The weights reach the floor then', 'A town regulation requires it', 'It shows the human effort involved', 'The minibus always arrives then')
  ]
}]
