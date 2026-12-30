import { fill, choose, fact, view } from './form-items.mjs'

export const listeningA = [{
  title: 'A boat for the weekend',
  script: `Sam: Low Bridge Boat Hire, Sam speaking. How can I help?
Rita: Hello. A neighbour suggested calling you. I’m organising a birthday outing for my father and we’d love to take a boat down the canal. I tried the website but it kept sending me back to the start.
Sam: Oh dear. You may have been trying to book a half day at the weekend. Our minimum then is a whole day, though you can return early. Can I take a name?
Rita: Yes, it’s Rita Fenner. That’s F, E, double N, E, R.
Sam: And is that the name to put on the welcome sign?
Rita: Sorry, I’m not sure what you mean.
Sam: For special occasions we put a message on a board by the wheel. It’s the first thing people see when they step aboard.
Rita: What a lovely idea. Could you just write happy birthday? If he sees his name in big letters he’ll want to know how many other people are coming.
Sam: Thanks. And which Saturday were you thinking of?
Rita: Actually his birthday’s on a Saturday, the ninth, but my sister works that day. Could we do Sunday instead?
Sam: The tenth? Certainly. I’ve got a small boat for six or a bigger one for twelve.
Rita: We were going to be eight, but my brother and his partner can’t come. Their two boys are still coming with us, so we’ll be six in all.
Sam: In that case I’d suggest the smaller one. Do you know how to handle a boat?
Rita: My father does. He used to work on the river, but we’d like someone to show the rest of us.
Sam: That’s included. Be here by quarter past nine to do the paperwork. Your lesson begins at half past nine. You’ll be off by ten.
Rita: Would it save time if I came in earlier in the week and signed everything myself?
Sam: I’m afraid we need everyone together. There’s a short safety briefing and we make sure that the children have life jackets that fit properly. If you can give us an idea of their height beforehand, we’ll have several sizes ready.
Rita: I’ll check with my brother this evening. Is the departure from the yard opposite the station?
Sam: That’s where we keep the boats in winter. Come to the jetty behind the bakery. There’s a blue sign just past the entrance to its car park.
Rita: Great. What about lunch? I remember a pub by the lock.
Sam: That’s closed for repairs, but we can order supplies. There’s a choice of soup with rolls or a picnic box with sandwiches and fruit.
Rita: Sandwiches sound easier. Could we get one box without cheese? My nephew hates it.
Sam: Of course. All the boats carry drinking water and mugs. There’s even a little cooker. You’ll need your own tea though.
Rita: I’ll bring some. We want a group photo. Is there somewhere we could moor with a nice view?
Sam: The meadow is popular, but it’s under water right now. Stop at the mill instead. From the bank you can get the old stone arches in the picture.
Rita: Can we get that far and still be back before dark?
Sam: Easily, if you turn round there. It’s people who go on through the next set of locks who sometimes struggle. They forget that they may have to wait in a queue coming home. There’s a good turning point immediately before those locks. It’s marked on the chart you’ll find in the cabin.
Rita: Lovely. How do I pay?
Sam: It’s a hundred and twenty pounds for the boat. We take thirty pounds now to hold it, then you pay the balance and the lunch bill when you arrive.
Rita: Fine. Can I use my card?
Sam: Yes. I’ll send you a link. The message also includes a map. Print that if you like. What we do need to see on the day is your booking reference. A copy on your phone will do.`,
  questions: [
    fill('Surname on the booking — Rita ___', 'Fenner', 'Rita spells the double N.'),
    fill('Day of the week for the hire — ___', 'Sunday', 'Saturday is the birthday. Her sister can only join the following day.'),
    fill('Final size of party — ___ people', ['6','six'], 'Two adults drop out of the original eight. The boys are still coming.', 'ONE WORD OR A NUMBER'),
    fill('Practical instruction starts at ___ a.m.', ['9:30','09:30','9.30','09.30'], 'Paperwork is at 9.15. Half past nine is the lesson.', 'A TIME IN DIGITS'),
    fill('Meeting point — jetty behind the ___', 'bakery', 'The station is near the winter yard.'),
    fill('Remove ___ from one lunch box.', 'cheese', 'The nephew dislikes this ingredient.'),
    fill('Hot drinks — bring your own ___', 'tea', 'Water and mugs are supplied. Sam identifies the missing item.'),
    fill('Photo stop — the ___', 'mill', 'The meadow is flooded. The mill has visible arches.'),
    fill('Amount to secure the reservation — £___', ['30','thirty'], 'The entire hire costs £120. Only £30 is due now.', 'ONE WORD OR A NUMBER'),
    fill('Show the booking ___ on arrival.', 'reference', 'Printing the map is optional. The booking reference is compulsory.')
  ]
}, {
  title: 'Opening the lantern walk',
  script: `Welcome, everyone. I’m Una, one of the people who started the lantern walk a decade ago. Before you collect your jackets, let me say a little about the evening you’ve volunteered to make possible.

People sometimes assume the walk began as a way of attracting visitors in the quiet season. The hotels have certainly benefited, and we now raise a reasonable sum for the rescue service. But it was a group of parents looking for an excuse to get their children out of doors after dark who first approached the council. I was one of them.

In those days the lanterns were made at home. I remember covering the kitchen floor with newspaper and still managing to get glue all over the table. Now that hundreds of people take part, the schools run workshops in the week before the event. Most of what you’ll see this evening was put together by groups of children who’d never met until they sat down to work.

The original route went right round the harbour. The wooden footbridge is quite safe again after last winter’s work, so you might wonder why we’re still turning back at the clock tower. We took sound readings outside the flats beyond it. Even with the band playing softly, the noise was enough to disturb people trying to sleep. We’ll keep the shorter walk for their sake.

We’ve changed the way we distribute lanterns. Every family used to get one at the entrance, which meant long queues. This time they can collect one at any of six local shops during the afternoon. We’ll hold a few in reserve for visitors who arrive by the evening train. Don’t promise people a choice of colours. We’ll give out whatever is left.

A word about your jackets. The reflective strip on the back makes it possible for us to count you as you leave. Please wear your bag underneath the jacket if you need to carry one. And check the little card in the top pocket. If you have a problem you can’t deal with yourself, the number on that card will put you straight through to me.

Now, picture yourself at the main gate looking north into the square. The bandstand is straight ahead in the middle. Follow the wall to your right and you’ll find a row of lockers for your bags in the corner. At the other end of that same wall, to the left of the gate, you’ll see the information tent. That’s where a parent looking for a missing child should go. Keep the centre clear for the musicians.

Walk up the west side, past that tent, until you reach the far corner. A van will be serving hot drinks there. Across from it, in the north-east corner, the school has set up a table where you can mend a torn lantern. The exit to the harbour is halfway along the east side, between that table and the lockers.

The people at the front set the pace for everyone. If that’s you, look back from time to time. It’s very easy for a gap to open where the path narrows beside the boat sheds. A gap is a good reason to slow down. Stopping abruptly in the narrow stretch, on the other hand, can make things quite uncomfortable for those behind you.

Once the last walkers have gone through, we need to pack up. Please leave the chairs where they are. The drama society collects those tomorrow. Fold the tables in pairs and stack them in the garage behind the square. Put any lanterns that visitors return in the purple bins, even if the paper is damaged. The art class wants the frames.

Finally, if you borrowed one of our radios, sign it back in at the library. That’s also where we’ll meet for supper. I know the poster says the hall, but there’s been a double booking. See you all later.`,
  questions: [
    choose('Why was the first walk organised?', 'C', 'Una links the idea to a group of parents. Tourism and fundraising came later.', 'To support a rescue charity', 'To fill hotel rooms', 'To give children an evening activity'),
    choose('Why does the route still end at the tower?', 'B', 'The bridge has reopened, but sound measurements showed a risk of disturbing residents.', 'The bridge requires maintenance', 'People live near the next stretch', 'The band finds the route too long'),
    choose('What should most families do this year?', 'A', 'Afternoon shop collection replaces the queue at the gate.', 'Pick up a lantern in town', 'Reserve a colour on arrival', 'Collect a lantern at the station'),
    ...[
      ['Bag storage','E','Following the south wall rightwards when facing north leads south-east.'],
      ['Lost child enquiries','D','The information tent is at the western end of the south wall.'],
      ['Refreshments','A','Following the west side to its far end leads north-west.'],
      ['Lantern repairs','B','The school table is opposite the drinks van on the north side.']
    ].map(([place,key,why]) => choose('Square plan, gate at south centre. Locate ' + place.toLowerCase() + '.', key, why, 'North-west corner', 'North-east corner', 'Centre', 'South-west corner', 'South-east corner')),
    fill('Stack folded tables in the ___', 'garage', 'Chairs stay in place. The garage takes tables.'),
    fill('Colour of bins for unwanted lanterns — ___', 'purple', 'Even damaged lanterns go to the purple bins for frame recovery.'),
    fill('Return radios to the ___', 'library', 'The hall booking changed. Supper and radio returns are at the library.')
  ]
}, {
  title: 'A field study of public seating',
  script: `Leo: Thanks for looking at my fieldwork proposal, Maya. Did you get as far as the maps?
Maya: Yes. They’re clear, but your research question seems to have changed. Weren’t you going to compare how long people sit in different parks?
Leo: I was. Then I tried timing people at West Park. Some were still there when I had to leave, and some had arrived before me. I could only time a very particular kind of visit.
Maya: Short ones. So now you’re asking which seats people choose when several are available. Why limit it to the market square?
Leo: Well, it’s close to campus, but what really matters is that all the benches there are identical. In the park the wooden ones have backs and the metal ones don’t. I’d never know what people were reacting to.
Maya: Have you thought about putting numbers on your plan? It would be much quicker than writing descriptions each time.
Leo: I’ve done that on my working copy. On the version for the presentation, though, I thought the numbers would look like results. Someone might assume that a bench marked five had been chosen five times.
Maya: Letters would solve that, wouldn’t they?
Leo: Of course. I’ll change those this afternoon.
Maya: Fair enough. I’d question your choice of observation point though. From a café window you can stay dry. The trouble is the stalls. Even with the awnings folded, you can’t see the bench by the fountain.
Leo: I’ll ask if I can use the balcony above the shops, then. I could take photographs every few minutes.
Maya: Would your supervisor approve?
Leo: She said she’d consider it if nobody could be recognised. But visitors might behave differently if they spotted a camera. Let’s stick to notes.
Maya: Does that leave you enough time to write everything down when several people turn up together?
Leo: I tried out a few shortcuts at the weekend. If I put a tick in a box instead of writing down a time for every single movement, I can usually keep up. I’m also going to put the sheets on a board so they won’t blow away.
Maya: Now, for that table of variables, we have to decide what to record at each arrival. You’ve already got whether a seat is in sunshine.
Leo: Yes, and there’s a column for wind speed. I can download that from the weather station at the airport.
Maya: The buildings create such odd currents that those figures would be misleading. I’d leave wind out completely.
Leo: Agreed. With noise I was going to ask the occupants to rate it.
Maya: That would interrupt them. We’ve got a little meter in the department. You could borrow it and take a reading yourself each time.
Leo: Good idea. How about distance from the nearest tree? I could measure that on site.
Maya: Why bother? The council survey has the trees and the benches marked to scale. Work it out from that before you start.
Leo: The copy they sent me is rather small. I can just about read the scale.
Maya: They’ve put the original files online now. You can enlarge any section without losing detail. I used them for my project last term. Remember to mention which edition you used, because some of the planting around the edge has changed.
Leo: Thanks. I’d have missed that. And I’ll count how many seats are already taken as each new person appears. There’s no way of getting that from a map.
Maya: Exactly. How will you deal with people who arrive together?
Leo: A family might fill a bench regardless of the view, so I’ll restrict the analysis to people arriving alone. The problem is that two strangers can arrive at once.
Maya: In your pilot, try a second observer. Ask them to decide independently who counts as a group. If you disagree very often, refine your definition.
Leo: I’ll ask Fran. I’ve left a slide at the end of the talk for a recommendation about where the council should put extra benches.
Maya: That goes beyond your evidence. You’re looking at one square for a week. Finish by saying how you’d repeat the study in other settings.
Leo: Yes, perhaps a street by the station where people are waiting for trains. I’ll move my slide on the limits of the study just before that.`,
  questions: [
    choose('What problem did Leo encounter in the park?', 'B', 'His observation window excluded longer visits at either end.', 'A clock was inaccurate', 'His sample favoured brief stays', 'Too few people sat down'),
    choose('What is the main advantage of the new site?', 'A', 'Convenience is secondary to keeping bench design constant.', 'The seating is uniform', 'It attracts more students', 'Visitors stay longer'),
    choose('Why does Maya doubt the suitability of the café?', 'C', 'Stalls block the view even with their awnings down.', 'Customers might complain', 'Its balcony is exposed', 'One seat is hidden'),
    choose('Why does Leo abandon photography?', 'B', 'His supervisor left the option open. His concern is its effect on behaviour.', 'His supervisor forbids it', 'It might influence visitors', 'Images would be hard to store'),
    ...[
      ['Wind speed','C','Local air currents make the airport figures unsuitable.'],
      ['Noise level','A','The departmental meter allows a direct reading.'],
      ['Distance to a tree','B','The scaled council survey already shows both positions.'],
      ['Number of occupied seats','A','Leo will count them as each person appears.']
    ].map(([variable,key,why]) => choose('What do they decide for ' + variable.toLowerCase() + '?',key,why,'Measure during observation','Derive from existing records','Exclude from the study','Ask visitors directly')),
    choose('Why involve Fran in the pilot?', 'A', 'Separate judgments reveal ambiguity in the definition of a group.', 'To check agreement over classification', 'To cover a longer period', 'To interview families'),
    choose('What will close the presentation?', 'C', 'Limits will come just before a proposal for replication elsewhere.', 'A seating recommendation', 'A list of limitations', 'A possible extension')
  ]
}, {
  title: 'What a boat log can tell us',
  script: `In studying the history of a river, there’s an obvious temptation to begin with the official record of its height. In the valley we’re considering this morning, however, permanent gauges were installed barely a century ago. We need evidence that takes us further back. The archives of a local firm that transported stone give us that opportunity.

The firm operated a fleet of barges. The captains had to record their progress, largely because the owners paid a bonus for finishing a trip without delays. The beautifully bound volumes that survive in the town hall contain figures copied out each month by an office clerk. Attractive as they are, these volumes have lost a good deal of the detail we need. The original diaries, discovered in a warehouse when it was converted to flats, are far richer.

If you look at the extract in front of you, the first thing you’ll notice is how little continuous writing there is. Much of a page consists of figures, with an occasional comment squeezed into a margin. Each captain had his own system of abbreviations. Fortunately there are longer entries on days when something went wrong and the owner might have expected an explanation. These gave us a way into the more abbreviated entries.

One might expect the most useful entries to be descriptions of rain. Yet a captain could write that it had poured all day when the river upstream had received almost no water. Far more informative is the weight of the cargo. As the river fell, a heavily loaded boat would begin to scrape the bed. Captains would unload some of the stone onto carts, particularly at one bend where a ridge of gravel stretched across the channel.

We can use these decisions to estimate the depth of water available. First, however, we have to establish the properties of each vessel. Two boats with the same load may sit at quite different depths. Where the owner’s drawings are missing, we use the dimensions recorded for insurance. We then take account of any substantial alterations to the hull. A new deck, for instance, could add considerable weight even when the hold was empty.

I should emphasise that none of this gives us an exact measurement at a particular hour. A decision to lighten a vessel tells us that conditions had crossed a threshold in the captain’s judgement. We can often put an upper and a lower limit on what those conditions might have been by looking for the last successful passage with a full load and the first passage for which a reduction was recorded.

There’s another complication. Some captains accepted a much narrower margin for error than others. We discovered this by comparing trips made on the same day by a pair of boats of identical design. The records of individual captains were remarkably consistent over time. We therefore treated the identity of the captain as a factor in our calculations.

How did we check the estimates? A mill downstream kept a separate account of the days on which its wheel had to stop for lack of water. The mill also closed for holidays and mechanical failures. Fortunately, the accounts distinguished these causes. Most periods of exceptionally shallow water in our estimates coincided with stoppages attributed to the river.

Before we saw that result, we’d agreed on the length of the period within which we would count two events as a match. It takes time for a change in river level to travel downstream. If we’d let ourselves adjust the length of that period after looking at the records, it would have been all too easy to make a poor fit look impressive.

There was a striking exception in the final decade. Boats were carrying much more stone, yet the mill was often idle. A local newspaper supplied the explanation. A programme of dredging had removed much of the material at the difficult bend. Dredging simply means taking sediment out of the channel. The same volume of water could now accommodate a deeper boat at that point.

So we ended our series just before the work began. The diaries still contain valuable evidence beyond that date, especially about the economics of transport. Extending our account of river conditions, though, would require a new model of the channel. An apparent improvement in a natural system may turn out to be a record of human intervention.`,
  questions: [
    fill('A payment for avoiding delays took the form of a ___', 'bonus', 'The reward for completing a trip promptly explains the detailed logs.'),
    fill('The original diaries turned up in a former ___', 'warehouse', 'The town hall holds the edited monthly copies.'),
    fill('A better indicator than local rainfall was the weight of the ___', 'cargo', 'The lecturer explicitly contrasts weather descriptions with load weight.'),
    fill('At a bend, a ridge of ___ made passage difficult.', 'gravel', 'Gravel is the obstruction. Stone was the cargo.'),
    fill('Missing boat plans could be replaced with measurements taken for ___', 'insurance', 'Insurance records contain vessel dimensions.'),
    fill('Even an empty vessel became heavier after fitting a new ___', 'deck', 'The example of an alteration is a new deck.'),
    fill('A personal difference in risk tolerance made the identity of the ___ relevant.', 'captain', 'Same-day trips with identical boats revealed individual habits.'),
    fill('Researchers checked the estimates against stoppages at a ___', 'mill', 'The downstream mill recorded the reasons why its wheel stopped.'),
    fill('A local ___ explained the late discrepancy.', 'newspaper', 'The press reported work on the channel.'),
    fill('The series ends before a programme of ___ changed the bend.', 'dredging', 'Removing sediment changed the relationship between load and water supply.')
  ]
}]

export const academicA = [{
  title: 'The second life of a city wall',
  text: `A
For more than a century after the last sentry left its walls, the town of Merewick treated the stonework as a convenient source of building materials. By the time an order protecting the surviving sections was issued, the outer faces had been stripped from much of the eastern side. The exposed interior, an untidy mixture of small stones and old mortar, caused considerable embarrassment when the town began promoting itself as a destination for visitors interested in history. A proposal to cover the whole length with a smooth layer of plaster came within a single vote of being adopted.

B
What saved the rough surface was a shortage of money. Repairs were restricted to areas where loose stones might endanger passers-by. On the remainder, plants that had occasionally been removed by hand were left undisturbed. It was a local illustrator making drawings for a guidebook who first remarked on the variety of leaves emerging from the cracks. Her drawings, intended to lend scale to the masonry, were sufficiently accurate for a visiting botanist to recognise a fern he had spent several seasons looking for in the surrounding hills.

C
The discovery prompted a survey. At first the botanist tried to count individual plants, but several apparently separate clumps might be linked by roots deep within the wall. Instead he laid a light frame divided into squares against the surface and recorded which species appeared in each square. He repeated the exercise every spring for six years. Although this technique could reveal changes in the area occupied by a species, it could tell him little about the fate of any particular specimen. The distinction proved important when a newspaper announced that some of the ferns were at least six years old.

D
The most obvious contrast was between the sunny southern stretch and the shaded eastern one. Much less predictable were differences recorded within a few centimetres of a single joint. Mortar made with lime absorbed rain and released it slowly, whereas a strip of more recent cement beside it dried rapidly at the surface. On the eastern wall, the fern was confined to the older material. This seemed to offer a simple prescription for future repairs until the team inspected a section beside the market, where even joints filled with lime were bare.

E
Traders there had complained that water from the wall stained the cloth covers of their stalls. In response, the council had fitted a narrow metal lip along the top of the stonework. Rain now fell clear of the wall. When the market moved, a short length of the lip was removed experimentally. Moisture readings beneath the gap increased immediately, although two growing seasons passed before a fern was recorded there. The material filling a crack could retain water only if water reached it in the first place.

F
These findings presented the engineers with a dilemma. Water entering the core could freeze in winter and force stones apart. Allowing the entire structure to become wet for the sake of a handful of plants was out of the question. The eventual design divided the wall into layers. An internal barrier protected the core while a shallow outer band of lime mortar caught water running down the face. Small trial panels were inserted near ground level where they could be inspected without scaffolding. The panels were individually numbered so that maintenance staff could report damage without disturbing neighbouring patches.

G
Today each proposed repair begins with a photograph taken from a fixed point. The photograph goes to both the council engineer and a volunteer who maintains a map of the vegetation. Where a rare plant is present, the pair arrange a visit before work starts. An urgent risk to the public still takes priority, and some colonies have been lost. Yet the repair records now offer something the early survey lacked. By aligning successive images, volunteers can follow the expansion and disappearance of recognisable clumps while checking whether a change in their outline coincided with work on the wall. The illustrator’s drawings are still displayed in the town museum, alongside a sample of the plaster that might once have hidden the subject of her careful observations.`,
  questions: [
    fact('the protection order predated all removal of stone from the wall.', 'FALSE', 'A says the eastern face had already been stripped in places.'),
    fact('the council approved the plan to plaster the entire wall.', 'FALSE', 'A says the proposal fell one vote short.'),
    fact('limited funds helped some plants escape disturbance.', 'TRUE', 'B connects the restricted repair budget to the untouched surface.'),
    fact('the illustrator had studied plant science formally.', 'NOT GIVEN', 'B establishes her accuracy without describing her education.'),
    fact('the botanist had previously searched for the fern outside the town.', 'TRUE', 'B mentions several seasons in the hills.'),
    fill('Survey method — possible hidden connections between clumps were their ___', 'roots', 'C explains why counts of individuals were unreliable.'),
    fill('The survey frame was subdivided into ___', 'squares', 'C records presence in each square.'),
    fill('Observations were repeated every ___', 'spring', 'C specifies a season, with six years of observations.'),
    fill('The newer joint material that lost surface moisture quickly was ___', 'cement', 'D contrasts cement with the moisture-retaining lime mortar.'),
    ...[
      ['a mistaken interpretation of plant age','C','The newspaper inferred longevity from repeated occupancy.'],
      ['a commercial complaint that changed local growing conditions','E','Stained stall covers led to installation of a metal lip.'],
      ['a way to separate two conflicting moisture requirements','F','The barrier protects the core while outer mortar collects water.'],
      ['a shared procedure for deciding whether a site visit is needed','G','Both volunteer and engineer receive the photograph.']
    ].map(([detail,key,why]) => fill('Which paragraph mentions ' + detail + '?',key,why,'ONE LETTER A–G'))
  ]
}, {
  title: 'Finding a voice in a crowded recording',
  text: `A
When a naturalist stands on a beach listening to a colony of nesting birds, the calls seem to come from every direction. A microphone fastened to a nearby post captures a formidable amount of sound, yet the resulting file may contain surprisingly little information about how many birds produced it. A bird that calls ten times can make much the same contribution to the recording as ten individuals that each call once. The distinction matters to conservation teams trying to establish whether a colony is growing.

B
One team at North Sound initially approached the problem by recruiting experienced listeners. Each listener heard a series of short extracts and marked the point at which a new voice appeared. Agreement was high for the first few seconds of each extract. It declined sharply whenever a voice returned after a long silence. Much as a person might recognise the voice of a friend on the telephone, listeners could pick out a distinctive individual if they had just heard it. Holding several unfamiliar voices in memory while following a rapidly changing sequence proved far harder.

C
An alternative came from an engineer who designed equipment for concert halls. Rather than deciding who was calling, she suggested establishing where each call began. A sound takes slightly longer to reach a distant microphone than a nearby one. With several microphones working to a common clock, the differences in arrival time can be used to locate a source. During the nesting season, when most adults return repeatedly to the same small patch of ground, a map of calling positions might therefore serve as a rough guide to the number of occupied nests.

D
In the first field trial, the map included a neat line of apparent nests stretching out to sea. The mystery was resolved by playing a series of clicks from a loudspeaker at a known position. Each click reached the microphones directly and then again after bouncing off a concrete sea wall. The software occasionally paired a direct signal at one microphone with a reflection at another. Simply discarding quiet sounds offered little help, since a reflected call from a nearby bird could be louder than the direct call of a distant one. Moving the equipment behind a low bank of sand brought a substantial improvement.

E
Even a perfectly accurate map, however, would leave an important question unanswered. A pair of adults may defend one nest, and one member of the pair may be away feeding for several hours. At other times an adult without a nest may wander through the colony. To discover how often a calling position corresponded to a nest, researchers mounted cameras overlooking a small part of the beach. Observers reviewed the pictures without seeing the acoustic results. For each period, they marked the nests they could see and noted visits by birds that appeared to be passing through.

F
The comparison exposed an unexpected effect of the tide. As the sea advanced, birds resting on the wet sand moved up the beach among the nesting pairs. The map then tended to suggest that more nests were occupied than the photographs indicated. Shortly after the tide turned, the visitors dispersed and the two estimates came closer together. The researchers now restrict comparisons between years to recordings made at equivalent stages of the tide. This reduces the amount of usable material, particularly in years when strong winds make several days of recording worthless, but it also removes a major source of systematic error.

G
A separate group has since returned to the question of identity. Using recordings of known birds, it has developed a program that compares the way in which the pitch of a call changes during its final fraction of a second. The program performs well on recordings from the colony in which it was developed. At another colony, where calls end in a less pronounced rise, performance falls. There may eventually be a case for combining position and voice. For the moment, a field team with limited resources faces a practical choice. A map can be useful for monitoring the use of nesting ground even when the number of individual adults remains uncertain. A study of whether the same partners return each season demands evidence that a map alone cannot supply.`,
  questions: [
    ...[
      ['B','D','Listeners struggled to retain multiple voices over a gap.'],
      ['C','B','Differences in arrival time provide geographical positions.'],
      ['D','E','A controlled click exposed false locations caused by reflections.'],
      ['E','A','Independent visual observations checked what each position represented.'],
      ['F','F','Restricting recordings to comparable tides reduces bias.']
    ].map(([p,key,why]) => choose('Select the best heading for paragraph ' + p + '. Use a heading once.',key,why,'An independent record of nest use','Locating birds through timing','The cost of camera repairs','The limits of human memory','Explaining impossible locations','Choosing comparable periods','Identifying lifelong partners')),
    choose('Why does the writer compare one bird with ten?', 'C', 'Call frequency does not uniquely determine the number of callers.', 'To illustrate changes in population', 'To challenge a claim about microphone range', 'To expose ambiguity in sound counts', 'To describe different nesting habits'),
    choose('What makes the position method promising during nesting?', 'A', 'Adults repeatedly visit a small patch, so positions can indicate occupied nests.', 'Many birds return to a particular spot', 'All calls have the same duration', 'Water reflects little sound', 'The adult birds remain silent while feeding'),
    choose('Why would a volume threshold be ineffective?', 'D', 'A reflection from close by can exceed the volume of a distant direct call.', 'Clicks are always too weak', 'Wind increases microphone sensitivity', 'Sea walls absorb every quiet call', 'Useful signals can be weaker than misleading ones'),
    fill('Placing equipment behind a bank of ___ reduced the error.', 'sand', 'D identifies the material of the low bank.'),
    fill('The second record of nest occupancy came from ___ mounted above part of the site.', 'cameras', 'E describes cameras overlooking the beach.'),
    fill('A source of lost recording days in some years is strong ___', 'winds', 'F mentions strong winds as an additional constraint.'),
    fill('The new program examines changes in ___ near the end of a call.', 'pitch', 'G identifies the acoustic feature and timing.'),
    choose('What caution emerges from the final paragraph?', 'B', 'The program transfers poorly to a colony with a different call ending.', 'All mapping should cease', 'Recognition performance may depend on the population', 'Field teams need only study breeding pairs', 'The program requires visual data')
  ]
}, {
  title: 'When an exhibition asks visitors to decide',
  text: `A
In the entrance hall of a new transport museum stands a model city with a river running through it. Each visitor receives a small wooden bridge and an invitation to place it wherever a new crossing seems most useful. By closing time the river has almost disappeared under a succession of improbable structures. A photograph of the scene has become a favourite illustration in reports about public participation. It is an attractive image. It is also a poor guide to what anyone has learnt.

B
The argument for such exhibits is often expressed in terms of time. Visitors who can move objects or register a vote linger longer than those who read a panel. That observation may be entirely sound, yet it invites an inference which few people would defend if it were made explicit. A visitor who spends five minutes working out how to release a jammed lever has certainly remained at the exhibit. A visitor who immediately notices that the proposed bridge would cut through a school playground may have understood a central difficulty in a matter of seconds. Duration is useful to someone deciding how wide an aisle should be. As evidence of understanding it needs an accompanying account of what took place.

C
A more persuasive defence of the model is that it allows a visitor to discover a conflict between two reasonable aims. In the earliest version, however, the city had no inhabitants. Streets were drawn with great care and each district had its own colour, but nothing indicated who might use a crossing or what would have to be removed to build one. An engineer saw a problem of distance. A child saw the chance to join two green patches. Both could complete the activity without ever encountering a reason to reconsider an initial choice.

D
In a subsequent version, visitors drew a card describing a resident’s daily journey. A second card, revealed after a location had been chosen, introduced the concerns of someone living beside the proposed approach road. A parent taking a child to hospital might welcome a shorter route. A shopkeeper facing the loss of a loading bay might have equally good grounds for objecting. The designers wisely resisted the temptation to assign points to the competing interests. A score would have turned an argument about whose inconvenience should count into a hunt for the location its authors happened to prefer.

E
What interested me most during a morning beside the revised model was the conversation between two strangers who eventually put their bridges back in the box. One had suggested improving the existing ferry instead. The other wondered whether running it more frequently would simply move the queue from one bank to the other. Neither registered a choice. Under a measure based on the proportion of visitors who completed the task, this exchange would count as two failures. I would be reluctant to declare the exhibit a success on the strength of one conversation, but equally reluctant to adopt a measure that made such an exchange invisible.

F
There is a reasonable objection to asking museum staff to listen to visitors. Detailed observation takes time, and recording a private conversation, even in a public gallery, raises questions of consent. Yet a museum need not choose between continuous surveillance and a mechanical count. On selected days an interviewer could invite people leaving the room to describe one difficulty raised by another person’s proposed crossing. Answers could be stripped of identifying details and assessed independently by two people using examples agreed in advance. Visitors travelling alone could be shown a proposal supplied by the museum. Such a procedure would still favour people willing to speak, a limitation that should accompany any published result.

G
Nor would this establish that the visitor could reason as carefully about a dispute beyond the museum. To investigate that larger claim, one might contact willing participants some weeks later and present a question about the use of a vacant building. Repeating the bridge exercise would risk rewarding familiarity with the model. A new setting would at least require participants to recognise the structure of a disagreement beneath quite different surface details. Even then a comparison group would be needed before any difference could confidently be attributed to the exhibition.

H
There is no disgrace in creating a model that gives pleasure for ten minutes. If that is the ambition, asking visitors whether they enjoyed themselves is a sensible beginning. The difficulty arises when a photograph of busy hands is made to support a claim about the quality of public reasoning. The more ambitious the claim, the further beyond the edge of the model our enquiries must go.`,
  questions: [
    view('The photograph offers convincing evidence of educational value.', 'NO', 'A calls it a poor guide to learning.'),
    view('Time spent at the model may help with planning the gallery space.', 'YES', 'B gives aisle width as a legitimate use.'),
    view('Children usually notice planning problems sooner than engineers.', 'NOT GIVEN', 'C gives different perspectives, without comparing speed.'),
    view('The first model gave too little reason to rethink a decision.', 'YES', 'C says both users could finish without reconsidering.'),
    view('The revised activity would be better if the interests were scored.', 'NO', 'D praises the decision to avoid points.'),
    view('The hospital journey is more important than access for deliveries.', 'NOT GIVEN', 'D recognises competing interests without ranking them.'),
    choose('What does the conversation in E illustrate?', 'C', 'A discussion of an alternative is missed by counting completed choices.', 'The ferry is the ideal solution', 'Strangers rarely agree on transport', 'A measure can miss valuable reasoning', 'The model discourages adults'),
    choose('Why is the writer cautious about this observation?', 'B', 'The writer resists drawing a general conclusion from one exchange.', 'The participants were staff', 'It is a single example', 'The discussion was inaudible', 'The bridge design was faulty'),
    fill('One ethical issue with recording conversations is ___', 'consent', 'F explicitly asks about consent in public galleries.'),
    fill('Before assessment, answers would lose identifying ___', 'details', 'F describes removing identifying details.'),
    fill('People visiting alone could respond to a proposal from the ___', 'museum', 'F supplies a substitute for another visitor’s idea.'),
    fill('A later task might concern the use of a vacant ___', 'building', 'G changes the setting to test reasoning beyond bridges.'),
    fill('Attributing a difference to the exhibit would require a ___ group.', 'comparison', 'G requires comparison before a causal claim.'),
    choose('What principle best summarises the argument?', 'D', 'H permits modest aims but asks for evidence appropriate to stronger claims.', 'Every exhibition should teach civic skills', 'Photographs should be banned', 'Enjoyment prevents serious learning', 'Evaluation should reflect the stated purpose')
  ]
}]

export const generalA = [{
  title: 'Local activities and shared equipment',
  text: `Weekend workshops in Clayford

A · The Print Room
Bring a photograph of a building you know well. Our tutor will show you how to turn its outline into a simple print using a sheet of card. All the materials are included, even the paper for a second impression to give to a friend. Wear clothes you can get dirty. The ink takes a day to dry, so you will have to come back during the week to collect your work. The room is above the bank and can only be reached by stairs.

B · Mill Lane Kitchen
Our Sunday morning bread class is suitable for absolute beginners. When you book, tell us about any ingredients you need to avoid. We can sometimes change a recipe if we know in advance. Please bring a container large enough for two loaves. While your bread rises, you will have a chance to look through the original handwritten recipes of the family who once ran the bakery. A lift is available from the side entrance.

C · The Garden Shed
Learn to repair a chair with a loose joint. Bring your own chair or practise on one of ours. We provide tools and spare timber. Each participant must be accompanied by a second person who can hold the pieces steady. There is no charge for this helper, who must be at least sixteen. Work takes place outside under a roof, so dress warmly. A local bus stops at the gate on request.

D · Street Sounds
Make a short audio guide to a street in the old town. We lend you a recorder and headphones and show you how to edit the results. You can take a copy home on a memory stick. A short evening walk forms part of the session. If heavy rain prevents the walk, you can choose between a later session and getting your money back. Participants must be comfortable using a computer.

To reserve a workshop, phone the centre and give the name of the activity and the number of people taking part. If a session is full, we can take your number and let you know if somebody drops out. Please return our call within two hours or we will offer the place to the next person on the list.

Borrowing from the neighbourhood tool store

Anyone aged eighteen or over who lives in the district can join. On your first visit bring a document showing your address, dated within the last three months. A digital copy is acceptable. Membership lasts twelve months from the date of payment. You will receive a reminder a fortnight before it expires. We will never charge you for a second year without asking.

You may borrow two items at once. A set of tools in a single case counts as one item. Most loans last seven days. Demand for carpet cleaners is high, so these must come back within three days. A loan can be extended once if nobody else has reserved the item. Ring us before noon on the day it is due. We cannot process extensions by email.

Check the case against the list inside the lid before leaving. If a part is missing, speak to a volunteer at once. When you return a tool, wipe off any dirt and leave the case open on the inspection bench. Wait for a volunteer to issue a receipt. Items placed in the box outside the building remain your responsibility until a volunteer checks them the next morning.

If a tool stops working, please do not attempt a repair. Write the date and a brief description of the problem on a yellow label and attach it to the handle. We keep labels by the door. There is no fee for ordinary wear. A volunteer will contact you if the committee believes an item has been used for a purpose for which it was never designed.`,
  questions: [
    ...[
      ['requires you to bring another person','C','The chair repair needs a helper.'],
      ['offers a refund if weather affects the activity','D','Heavy rain permits a refund or a later walk.'],
      ['lets you see documents linked to a former business','B','The former bakery family’s handwritten recipes are on view.'],
      ['requires a later visit to pick up what you make','A','The ink must dry for a day.'],
      ['expects previous digital skills','D','Editing requires familiarity with a computer.'],
      ['may adapt materials for dietary needs','B','The kitchen can change recipes after advance notice.']
    ].map(([detail,key,why]) => fill('Which workshop ' + detail + '? Letters may repeat.',key,why,'ONE LETTER A–D')),
    fact('new members must present a paper document.', 'FALSE', 'The store accepts a digital copy.'),
    fact('members are warned before their membership ends.', 'TRUE', 'The reminder arrives a fortnight before expiry.'),
    fact('the store offers a lower annual fee to students.', 'NOT GIVEN', 'No student pricing is specified.'),
    fill('Maximum initial loan of a carpet cleaner — ___ days', ['3','three'], 'Carpet cleaners have a shorter period than the usual seven days.', 'ONE WORD OR A NUMBER'),
    fill('For an extension, call before ___ on the due date.', 'noon', 'Email requests are excluded and the phone deadline is noon.'),
    fill('Leave an open case on the inspection ___', 'bench', 'This is the staffed return procedure.'),
    fill('Collect a ___ as evidence of return.', 'receipt', 'A volunteer issues the receipt.'),
    fill('Attach a yellow label to the ___ of a faulty tool.', 'handle', 'The door is where labels are stored. They go on the handle.')
  ]
}, {
  title: 'Working at the district theatre',
  text: `Front of house · Shift exchanges

The duty manager publishes next month’s rota on the staff portal on the twentieth. Before then, use the availability page to mark any dates you cannot work. An entry there is a request. Only an absence confirmed by the manager counts as approved leave. If you have not received a reply within five working days, contact the office. Do not assume that silence means your request has been granted.

Once the rota is published you may arrange an exchange with another member of staff. The person taking your place must be qualified for the same duty. Someone who has worked at the ticket desk for several seasons may still be unable to lead an evacuation from the balcony. Check the current register on the portal before approaching a colleague. It is updated after each practical assessment.

The person giving up the original shift should open an exchange request, enter both staff numbers and identify the performance concerned. The other person must then sign in separately and accept the proposed change. This sends the request to the duty manager, who checks the length of the break between shifts. Until both names appear in their new positions on the rota, the original arrangement stands. Save the confirmation for your records.

If you become ill on the day of a performance, the exchange procedure does not apply. Telephone the stage office as soon as it opens and speak to the person on duty. If you reach a recorded message, call the alternative number on your staff card. The office will find cover. You should never delay reporting an illness while you look for somebody willing to work.

Staff development · Joining a production team

Each season the theatre offers a small number of paid placements behind the scenes. Applications are welcome from employees in any department who have completed their first three months with us. You may apply again if you were unsuccessful last season. People who have already held a placement must wait two full seasons before applying for another one.

The three available areas are costume, lighting and sound. Choose one area on your application and explain what you hope to learn by the end of six rehearsals. We particularly welcome examples of a difficulty you encountered in your current role that a better understanding of another department might help you resolve. There is no advantage in submitting a long list of qualifications. The panel does not see your name or the department in which you work until it has drawn up a shortlist.

Shortlisted staff spend half an hour with a supervisor to discuss the rehearsal schedule and any adjustments they may need. Bring a copy of your normal timetable. Although you will be paid at your usual rate, any travel to the rehearsal building is at your own expense. An accessible shuttle is available from the main theatre on request. Seats should be booked through reception at least two working days before your visit.

Successful applicants are assigned a mentor from the production team. At the first rehearsal, agree on a small task that you can carry out under supervision. Keep a brief diary of decisions you observe and questions you want to ask. The diary is for your own use. At the final rehearsal your mentor will watch you repeat the task and provide written feedback. You should then prepare a short demonstration for colleagues in your usual department, showing how one thing you have learnt might change the way the team works.

If a performance is cancelled, the placement coordinator will offer a replacement date. Contact the coordinator directly if this clashes with your normal duties. Your mentor can advise you on technical matters but cannot authorise changes to the staff rota.`,
  questions: [
    fact('an unanswered availability request automatically becomes leave after five working days.', 'FALSE', 'Five days triggers a follow-up with the office, without granting leave.'),
    fact('the register changes after every practical assessment.', 'TRUE', 'The exchange instructions state the update schedule explicitly.'),
    fact('the theatre runs practical assessments monthly.', 'NOT GIVEN', 'The monthly rota does not establish the assessment frequency.'),
    fill('The original shift holder enters both staff ___', 'numbers', 'The first person enters both numbers before the colleague signs in.'),
    fill('The manager checks the duration of the ___ between shifts.', 'break', 'Acceptance triggers a check on time off between shifts.'),
    fill('A revised exchange takes effect when both names move on the ___', 'rota', 'The original shift remains binding until the rota changes.'),
    fill('For same-day sickness, first call the ___', 'stage office', 'The alternative number is used only after a recorded message.', 'TWO WORDS'),
    fill('Employees must have completed at least ___ months before a first placement.', ['three','3'], 'The two-season rule applies only to past placement holders.', 'ONE WORD OR A NUMBER'),
    choose('What would strengthen an application?', 'C', 'The panel wants a connection between work difficulties and cross-department learning.', 'Giving several placement preferences', 'Listing every certificate', 'Describing a relevant workplace problem'),
    fill('Bring the usual ___ to the shortlist meeting.', 'timetable', 'The supervisor needs it to discuss scheduling.'),
    fill('Reserve a shuttle seat through ___', 'reception', 'The booking is made through reception at least two working days ahead.'),
    choose('Which item must be shared with the home department?', 'B', 'The diary stays private. Colleagues see a practical demonstration.', 'A personal diary', 'A short demonstration', 'The mentor’s written comments'),
    fill('Report a clash with a replacement date to the placement ___', 'coordinator', 'The mentor cannot change the rota.')
  ]
}, {
  title: 'The town that borrowed its own photographs',
  text: `A
In the back room of a former shoe shop, a librarian called Nell Barker once spent a wet afternoon trying to identify a procession. There were flags in the photograph and a row of children dressed as flowers. A man holding a bicycle was leaning out from the crowd as if he expected to recognise someone. The writing on the back gave the name of the town, East Rill, and nothing else. When Barker showed it to an elderly customer, he turned the picture round and pointed to a tiny rectangle above a shop window. The local watchmaker, he explained, had advertised a new repair service there for precisely one summer. He knew because he had painted the sign.

B
The date he supplied proved correct. A search of the weekly paper brought up a description of the procession and a list of prize winners. For Barker the incident raised an uncomfortable question. How many of the library’s unidentified photographs could be dated by details that would mean absolutely nothing to a professional cataloguer from another town? More urgently, how many people capable of reading those details would still be available when the library finally had time to organise its collection?

C
Her first thought was to invite residents to a public meeting. The library could project photographs onto a screen while a member of staff took notes. When she tried this with a local history group, however, the results were disappointing. People sitting at the back could barely see the details that mattered. Those at the front were inclined to offer confident answers before anyone else had spoken. By the end of the evening there was a strong impression of agreement, but very little indication of how many people had arrived at the same conclusion independently.

D
A different opportunity came when the town’s last commercial photographic studio closed. The owner was prepared to give the library several cupboards of negatives, the strips of film from which prints were made. Most were portraits commissioned by local families. The library could scarcely afford to print them all, and the studio’s order books identified customers by a number that meant little without a separate index. The index, according to the owner, had disappeared during a move between premises many years earlier.

E
Barker suggested reversing the usual arrangement. Instead of asking the public to come and inspect the library’s pictures, she would ask families to lend the library their own studio prints for a day. The studio had stamped the order number on the back of each print. A family able to name the people in a portrait could therefore supply a link between a number and a name. Once the link was established, other photographs taken during the same sitting could be located among the negatives. Some of these were pictures the family had decided against buying and had never seen in finished form.

F
A Saturday collection point opened in the covered market. A member of staff copied each picture while its owner waited. Another recorded names, the relationship of the owner to the people shown and the reason for any suggested date. Owners could choose whether their copies might be displayed or used only for identification. The number of people who selected the second option surprised the organisers. One woman was happy to discuss her grandfather’s career as a musician at length but felt that a portrait he had sent privately to his future wife belonged within the family.

G
In the first month a pattern began to emerge. Several apparently unrelated families brought in photographs carrying the same order number. At first the volunteers suspected mistakes in copying. Then somebody noticed that the backgrounds differed. One set showed a painted garden with a stone bench, another a curtain with a particularly elaborate fringe. Further enquiries established that the studio had started numbering its orders from the beginning each time it changed ownership. A retired assistant remembered which of the successive owners had bought the curtain. The volunteers now recorded details of the furniture and scenery as carefully as the numbers.

H
Word of the project travelled well beyond East Rill. Packages arrived from people whose parents had left the town as children. A few contained letters describing the journey to the studio, the clothes borrowed for the occasion or the argument over which pose to choose. These accounts were filed separately from the facts used to identify each photograph. They were too valuable to discard, but Barker was anxious that a story told many years later should remain distinguishable from a date written on a receipt at the time.

I
The most popular event in the library calendar is now a small exhibition of portraits for which two different accounts survive. Visitors are invited to examine the evidence before reading the volunteers’ conclusions. In one case a girl standing beside an empty chair had been described by two branches of a family as a different relative. A school report eventually settled the matter by placing one of the girls in another country that year. Other disputes remain open, and their labels explain what sort of discovery might help resolve them.

J
The original procession photograph hangs near the exit. Beside it is an enlargement of the watchmaker’s sign and a cutting from the newspaper that confirmed the date. Barker likes to show visitors the crowd before drawing their attention to the sign. Asked what they would investigate first, most people choose the flags or the costumes. A few, perhaps influenced by the exhibition they have just seen, look towards the edges of the picture, where the photographer had apparently intended them to see very little at all.`,
  questions: [
    choose('What enabled the customer to date the procession?', 'C', 'He had painted a short-lived sign above a shop.', 'A prize he had received', 'His own bicycle in the crowd', 'An advertisement he had made', 'The design of the costumes'),
    choose('Why did Barker feel a sense of urgency?', 'A', 'She feared losing access to residents who could recognise details.', 'People with local knowledge might become unavailable', 'Her building was being sold', 'A cataloguer was about to arrive', 'The pictures were fading'),
    choose('What made the apparent agreement at the meeting unreliable?', 'B', 'Early confident answers could shape responses from others.', 'Notes were destroyed', 'Some speakers might have influenced others', 'People voted on different images', 'The projector stopped'),
    fill('The studio owner said the missing ___ had been lost during a move.', 'index', 'D distinguishes the surviving order books from their missing key.'),
    fill('On family prints a stamped order ___ connected people with studio records.', 'number', 'E explains the route from an identified print to related negatives.'),
    fill('The collection point was in the covered ___', 'market', 'F locates the Saturday service.'),
    fill('One owner wanted to keep a portrait of a ___ private because of its original purpose.', 'musician', 'F describes a musician’s personal gift to his future wife.'),
    fact('the volunteers initially believed duplicate numbers might be transcription errors.', 'TRUE', 'G says they suspected mistakes in copying.'),
    fact('each new studio owner continued the existing numbering sequence.', 'FALSE', 'G says numbering began again after each change.'),
    fact('the retired assistant had designed the curtain.', 'NOT GIVEN', 'G says the assistant knew who bought it. Its designer is unknown.'),
    fact('Barker stored later recollections together with the identification facts in the same file.', 'FALSE', 'H states that the accounts were filed separately.'),
    fill('A school ___ resolved a disagreement about the girl near a chair.', 'report', 'I places one candidate overseas using this document.'),
    choose('Why is the procession picture especially effective near the exit?', 'D', 'J connects the original discovery with a possible change in how visitors look.', 'It is the largest portrait', 'A relative greets visitors there', 'It is the only item with a date', 'It lets visitors try spotting overlooked clues')
  ]
}]
