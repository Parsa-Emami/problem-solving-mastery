// Original practice. The places, projects, researchers and data are fictional.
import {fill, choose, fact, view} from './form-items.mjs'

export const formC = {
  id: 'c', title: 'C · Estuary',
  writing: {
    academic: `The table gives the percentage of households using each of four services at least once a month in a coastal region. Households could use several services. Summarise the main features and make relevant comparisons. Write at least 150 words in about 20 minutes.

Service | 2008 | 2013 | 2018 | 2023
Local bus | 68% | 62% | 51% | 54%
Home delivery | 12% | 17% | 38% | 71%
Shared car | 4% | 11% | 22% | 24%
Passenger ferry | 31% | 34% | 33% | 31%`,
    general: `You recently attended a training day at a different branch of the company where you work. Your manager has asked what could be improved for future visits. Write a letter to your manager.
• Describe what you found most useful.
• Explain a difficulty you experienced during the visit.
• Recommend a change and say how it would help other staff.
Begin “Dear Ms Patel,”. Omit postal addresses. Write at least 150 words in about 20 minutes.`,
    task2: `In some places, people throw away household items even when these could be repaired. Why does this happen? What could be done to encourage people to repair more of their possessions? Give reasons for your answers and include relevant examples. Write at least 250 words in about 40 minutes.`
  },
  speaking: [
    `Interview · 4–5 minutes
What is the first thing you normally do when you get home? Do you prefer a quiet or a busy house? Has this changed over time?
When do you use a pen rather than a keyboard? What sort of things do you write by hand? Does anyone else ever read them?
Where do you like to have lunch? How often do you try a new dish? Is there a meal you remember from childhood?`,
    `Long turn · Prepare for 1 minute, then speak for 1–2 minutes.
Describe a time when somebody made you feel welcome in an unfamiliar place. Say where you went, why you went there, who you met and what that person did. Explain how this affected the rest of your visit.
Short follow-up — Have you returned to that place?`,
    `Discussion · 4–5 minutes
What can a school do to help a new pupil settle in? Should another pupil be responsible for showing them around?
How might a company judge whether its arrangements for new employees are effective? Could too much assistance be a disadvantage?
When a town attracts many newcomers, which local organisations can help people meet one another? Who should cover the cost?`
  ],
  academic: [{
    title: 'The missing bends of the Orrel',
    text: `A
At high tide an observer looking across the Orrel estuary sees a modest expanse of water broken by tufts of grass. At low tide the same view reveals a complicated arrangement of channels. Small boats can use some of them, although anyone relying on an old chart risks a long wait on a bank of soft mud. When a proposal to reopen a landing place at Fen End was announced, the harbour office asked a surveyor to establish how often the approach to it had shifted in the past.

B
The obvious starting point was a set of maps prepared for a dispute over fishing rights in the nineteenth century. Each showed the channels in brown ink and the boundaries between fishing grounds in red. On the earliest sheet a broad curve carried the largest channel almost to the door of a warehouse. By the time of the second survey it apparently ran straight past a row of cottages on the opposite bank. A local account claimed that a storm had diverted the flow in a single night, carrying several fishing boats out to sea.

C
Surveyor Beth Coll first tried to align the maps by matching the tips of the islands. The result was improbable. A stone tower appeared to have travelled several hundred metres inland. The edges of the islands themselves must have changed. Coll identified five features on firm ground that appeared on every sheet and whose positions could be checked on foot. Among them were the tower and the centre of a courtyard. Using these reference points to adjust the scale and orientation of each sheet reduced the apparent change in the position of the channel by half.

D
A second difficulty concerned the meaning of a brown line. The instructions issued to the first survey party required them to follow the deepest water. Their successors had been asked to mark the route most frequently taken by fishermen. A boat returning with a light load might take a shortcut over a shallow patch rather than follow a long bend. If most boats did so, the bend would disappear from the later map even if it remained plainly visible from the shore. The papers contained no record of the time of day at which the crews had been observed.

E
An independent source of evidence arrived in the form of bills for the hire of horses. To unload heavy materials from a vessel at anchor, carriers took carts across the mud at low water. Their charges increased with the distance from the warehouse to the ship. A sudden rise in the bills might therefore indicate that deep water had moved away. The difficulty was separating changes in distance from changes in the cost of keeping horses. Coll obtained a second series of bills covering a route of fixed length between two farms and used it to estimate the latter effect.

F
The adjusted figures showed a gradual increase spread over fourteen years. Within that period there was no unusual jump in the year of the celebrated storm. Carriers could, of course, have chosen a longer route across the mud for reasons unrelated to the position of the ship. The owner of a recently established oyster bed might have forbidden carts to cross it. Coll therefore looked for agreements restricting access and found one for another part of the estuary. Whether similar arrangements had been made informally at Fen End remained an open question.

G
What the harbour office received was a series of maps with a shaded band around each proposed course of the channel. The width of the band reflected the uncertainty of the reconstruction. In one period it was so wide that two apparently different courses could equally well describe the same channel. A committee member asked for a single clean line to put in a public information leaflet. Coll supplied one for the present survey and declined to draw its historical equivalents.

H
For the landing place itself, the committee settled on a floating platform that could be moved along the shore. Its first location was chosen after a season of observations from a fixed camera on the tower. Copies of the new surveys now carry a short description of what each line represents, the water level at the time and the name of the person who made the observations. If a future surveyor disagrees with the route shown, at least the nature of the disagreement should be easier to establish.`,
    questions: [
      fact('the harbour office wanted information on the frequency of past changes near Fen End.', 'TRUE', 'A describes the question put to the surveyor about the approach to the landing place.'),
      fact('the nineteenth-century maps were originally commissioned to select a landing site.', 'FALSE', 'B places their origin in a disagreement about fishing rights.'),
      fact('the fishing boats mentioned in the local account were eventually recovered.', 'NOT GIVEN', 'B reports their loss at sea without describing their subsequent fate.'),
      fact('Coll initially assumed that the ends of the islands could serve as reference points.', 'TRUE', 'C describes her first attempt to match island tips.'),
      fact('the second group of surveyors had instructions identical to those of the first group.', 'FALSE', 'D contrasts a measurement of depth with observations of route choice.'),
      fill('The five stable features included the middle of a ___. Use a word from the text.', 'courtyard', 'C gives the courtyard centre as an example of a point on firm ground.'),
      fill('A lightly loaded vessel could omit a bend by taking a ___. Use a word from the text.', 'shortcut', 'D explains how a shorter passage could be used in shallow water.'),
      fill('Expenses for a journey between two ___ provided a way to correct the historical charges. Use a word from the text.', 'farms', 'E describes a fixed-distance comparison for the cost of keeping horses.'),
      fill('The increase in the corrected charges lasted ___ years. Use a word from the text.', 'fourteen', 'F states the duration of the gradual rise in words.'),
      choose('Which possibility is illustrated by the oyster bed?', 'B', 'F considers whether carriers had to go around a restricted area.', 'The warehouse had begun receiving a new product', 'An apparent change in distance could have another cause', 'A new source of income made horse hire cheaper', 'The landowner had documented a diversion at Fen End'),
      choose('What aspect of the historical reconstruction did the shaded bands communicate?', 'D', 'G links variation in band width to how confidently the course could be located.', 'The volume of river traffic', 'How deep the mud was', 'The distance a cart could travel in an hour', 'The degree of doubt about a location'),
      choose('What did Coll agree to provide for the leaflet?', 'A', 'G specifies a single line for the current survey only.', 'A simple representation of the current course', 'A choice of two equally probable historical routes', 'A photograph of each island', 'A separate historical chart for every decade'),
      choose('What is the main purpose of the additional records in H?', 'C', 'H explains how recording the survey conditions will aid interpretation in later comparisons.', 'To assign responsibility for boat damage', 'To forecast the next violent storm', 'To help later readers interpret differences between surveys', 'To determine the price of access to the platform')
    ]
  }, {
    title: 'Reading a pattern with the fingertips',
    text: `A
When the cloth samples arrived at the design school, the labels identifying their makers had been removed. The commission was to devise a set of signs that a customer could feel along the edge of a garment to discover how it should be cared for. Six companies had submitted designs, and each claimed that its signs were easy to tell apart. The school had expected to select a winner in an afternoon. A year later the students were still arguing about what a fair comparison would involve.

B
One group, led by Peta Roy, began by cutting the signs out of the samples and mounting them on identical boards. Volunteers reached behind a screen and felt two signs in succession. They indicated whether the signs were the same or different by pressing one of two pedals. Keeping their hands in place reduced the need to locate the second sign afresh. Accuracy was high for all but one design. The exception consisted of short raised lines at different angles. Volunteers often confused a line running diagonally to the right with one running diagonally to the left.

C
Meanwhile Omar Dee had sewn the same signs into the side seams of a collection of shirts. His volunteers received a shirt folded inside out and had to find the sign before deciding which of three washing programmes to select. Even the best designs produced frequent errors. Interviews revealed that several volunteers could distinguish all the signs but had difficulty recalling the instructions associated with them. One could describe a raised circle on a shirt in considerable detail while being quite unable to remember whether it allowed a hot wash.

D
A proposal to supply an accompanying card prompted another disagreement. A customer consulting a card could hardly be said to have learnt the signs, Roy argued. Dee pointed out that people routinely consult printed instructions when faced with unfamiliar materials. If the intention was to make it possible for somebody to wash a shirt correctly, allowing access to a card seemed entirely reasonable. The two groups eventually agreed to report separate results for decisions made with and without such assistance.

E
It was a technician, Ana Yu, who noticed a further complication. The samples delivered to the school had never been worn. During an evening spent attaching them to shirts, she had managed to flatten one of the raised circles under an iron. She began to compare signs before and after repeated laundering. To keep track of changes, she took impressions in soft clay at regular intervals and photographed them under a lamp fixed at a low angle. The length of the shadow cast by a ridge gave her an indication of its height.

F
Surprisingly, a reduction in height sometimes improved performance. On a sign consisting of three closely spaced bumps, the original projections were so tall that a fingertip moving lightly across them tended to bridge the gaps. Once the bumps had worn down, the skin could follow the surface more closely. This advantage was temporary. Eventually the middle bump became almost impossible to detect. A single comparison between a new shirt and one at the end of its useful life would have missed the intervening improvement.

G
Further trials were conducted in volunteers’ homes. Two signs that had performed similarly at the school produced sharply different reports from one household. The explanation became apparent when a student visited. A family member had learnt to recognise a sign by the feel of the stiff cloth around it. When the family received another garment made of a softer material, the familiar sign seemed to have vanished. From then on, volunteers were given each sign on several fabrics, including at least one they had not encountered in an earlier session.

H
The final report listed separate measures of how readily a sign could be located, distinguished from its neighbours, associated with an instruction and recognised after use. The manufacturers had hoped to see their designs arranged in order of merit. Instead, they received a chart that could be read in several ways. A company producing uniforms for a small group of regular users might be willing to spend time teaching an initially puzzling sign if it proved exceptionally durable. A supplier of clothing for occasional hire might choose quite differently. The school offered to repeat its comparisons once each manufacturer had specified the circumstances in which its garments would be used.`,
    questions: [
      ...[
        ['an unusually slow selection process','A','A contrasts a proposed afternoon of judging with a year of discussion.'],
        ['one participant who could describe a sign without acting on it','C','C mentions the raised circle and the forgotten washing temperature.'],
        ['different interpretations of the value of outside help','D','D presents the dispute about a reference card.'],
        ['a benefit that would be invisible if only the beginning and end were tested','F','F describes a short-lived gain as the bumps wore down.'],
        ['a change to testing prompted by accidental use of a clue','G','G shows that stiffness around the sign had been used for recognition.']
      ].map(([detail,key,why])=>fill('Which paragraph describes '+detail+'?',key,why,'ONE LETTER A–H')),
      ...[
        ['asked people to compare pairs without seeing them','A','Roy placed the board behind a screen in B.'],
        ['defended checking a reference when choosing a programme','B','Dee appealed to common practice in D.'],
        ['explored the effects of cleaning on the physical shape of the signs','C','Yu made successive impressions during laundering in E.']
      ].map(([detail,key,why])=>choose('Who '+detail+'?',key,why,'Peta Roy','Omar Dee','Ana Yu')),
      fill('In the board experiment, participants responded with their feet by operating ___. Copy one word.', 'pedals', 'B specifies two pedals for the two possible judgements.'),
      fill('Dee attached the samples to the side ___ of shirts. Copy one word.', 'seams', 'C identifies the position of the signs on the garments.'),
      fill('The impressions of the signs were made in soft ___. Copy one word.', 'clay', 'E identifies the material used to capture the shape.'),
      fill('A ridge was measured indirectly using the length of its ___. Copy one word.', 'shadow', 'The fixed lighting in E allowed relative height to be inferred from the shadow.'),
      choose('What determines which design is preferable in the examples in H?', 'C', 'Uniform users could receive training that might be impractical for occasional customers.', 'The colour of the material', 'How many companies submit samples', 'The intended pattern of garment use', 'Whether the company has visited the school')
    ]
  }, {
    title: 'A case for keeping the second entrance',
    text: `A
A town in which I once worked had a station with two entrances. One opened on to a square full of shops and the other on to a lane behind a row of houses. A count conducted on an ordinary Wednesday established that fewer than one passenger in twenty used the lane. When the cost of repairing its gate appeared in the annual budget, a councillor understandably wondered whether the town could manage with a single entrance. The debate that followed illustrates a difficulty with the way we value facilities that are rarely used.

B
The lane served a small group of regular passengers extremely well. In particular, it saved residents of a nearby estate a long walk round a retaining wall. The case made by these residents was persuasive enough to secure a postponement of the decision. Yet the incident that finally secured the future of the gate concerned people who had never previously used it. During work on a water main, part of the square was closed for three weeks. The lane became the principal route to the platforms.

C
One could object that the incident was exceptional. Had the councillor known the date of the work, a temporary opening could have been arranged. This argument deserves more attention than it generally receives from enthusiasts for preserving every feature of an old building. A permanent facility carries a continuing obligation to maintain it. Occasionally cutting a new opening in a fence might cost very little by comparison. The calculation changes, however, if the fence has been replaced by a building whose owner has no reason to agree to a passage through it.

D
The crucial issue is how readily a decision can be reversed. Some years ago a concert hall in a neighbouring district sold its spare chairs and signed an agreement with a hire company. It can obtain additional seating with a few days’ notice, which is usually ample for a concert booked months ahead. The same district sold a narrow strip of land connecting two parks. When a new school opened, the council tried to buy the strip back to provide a route for children. Three separate owners now had to agree to the transaction. One declined even to discuss it.

E
There is a further distinction between having two ways of doing something and having two ways that are unlikely to fail together. A theatre that stores its spare programmes beside the first batch may be well prepared for a larger audience than expected. If a pipe bursts above the cupboard, both piles will be soaked. To decide whether a second provision is worthwhile, we have to specify the difficulty against which it is supposed to offer protection. Counting the number of copies gives us very little idea of that protection.

F
In practice it can be hard to persuade a committee to examine a situation that has never occurred. An exercise devised by the manager of a public garden offers a promising approach. At the annual meeting she handed each member a map and a slip naming a different feature of the garden. Members had to plan a Saturday event on the assumption that the feature on their slip was unavailable. The member who lost the lawn moved the event to a terrace. The member who lost the only wide gate discovered that the equipment needed for either location could no longer be brought in.

G
Such exercises cannot tell us how likely a closure is. Their attraction is that they reveal dependencies which are difficult to spot in a list of annual visitor figures. They can also show where a modest alteration would be enough. Widening a second gate might allow access for equipment as well as provide a useful exit after an event. A proposal to build another terrace would have little bearing on the difficulty exposed by the exercise.

H
I would like to see a short account of alternatives attached to any proposal to withdraw a public service or dispose of a public asset. It should indicate who relies on it now, what would take its place during a disruption and how long it would take to restore it. A decision to close a little-used facility might survive all three questions. If it does, the people who pay for the service will at least know which risks they have agreed to accept. I suspect the station gate would have survived even without the timely intervention of the water company.`,
    questions: [
      view('The councillor was unreasonable to ask whether the gate was worth repairing.', 'NO', 'A explicitly describes the question as understandable in view of the figures.'),
      view('The estate residents had a convincing argument for keeping the entrance.', 'YES', 'B credits their persuasive case with delaying the decision.'),
      view('The contractor responsible for the water main should have paid for repairs to the gate.', 'NOT GIVEN', 'B discusses the consequences of the work without assigning financial responsibility.'),
      view('The cost of keeping a permanent feature deserves consideration.', 'YES', 'C takes the continuing maintenance obligation seriously.'),
      view('The council should have paid a higher price to regain the land between the parks.', 'NOT GIVEN', 'D records the refusal to negotiate without recommending a price.'),
      view('Simply having duplicate supplies provides adequate information about protection from disruption.', 'NO', 'E says that counting copies reveals very little about the protection they offer.'),
      choose('Why does the writer mention the possible replacement of a fence by a building?', 'D', 'C shows how a later change can remove the option of making a temporary opening.', 'To explain the cost of building a station', 'To identify the owner of the square', 'To support the preservation of every historic feature', 'To show how an apparently simple alternative could become unavailable'),
      choose('What makes hiring chairs practical for the concert hall?', 'A', 'The booking period in D generally exceeds the notice required by the supplier.', 'Additional demand can generally be anticipated early enough', 'All nearby halls share the same seats', 'The supplier charges less than the hall expected', 'The concerts are all held on the same day'),
      choose('In paragraph E, what problem could the extra programmes as stored deal with?', 'C', 'E distinguishes a shortage caused by attendance from water damage to both piles.', 'Damage to a cupboard', 'An incorrect date printed on every copy', 'Unexpectedly high attendance', 'A cancellation by performers'),
      choose('What did the two members in F discover about the event?', 'B', 'They could change locations but could not supply either one without equipment access.', 'The terrace could be used only in bad weather', 'Both possible sites depended on a single point of access for equipment', 'Visitors disliked the larger of the two sites', 'A second terrace would allow more equipment to be stored'),
      fill('Complete the summary from G. The exercise reveals hidden ___ between facilities.', 'dependencies', 'G names the relationships that visitor figures can conceal.'),
      fill('Complete the summary from H. The proposed account of ___ would accompany plans to withdraw a service.', 'alternatives', 'H specifies what should be attached to a proposal for withdrawal.'),
      fill('Complete the summary from H. The public should understand the ___ it has accepted.', 'risks', 'H identifies the information owed to those paying for the service.'),
      choose('Which heading best captures the article as a whole?', 'B', 'The examples test necessity, replaceability and shared vulnerabilities before a decision is made.', 'The unexpected benefits of selling public property', 'What to ask before removing a seldom-used resource', 'How station design determines passenger numbers', 'Why every service needs a permanent duplicate')
    ]
  }],
  general: [
  {
    title: 'Getting active in Bridge End',
    text: `Bridge End Sports Partnership
Activities for adults this spring

A · First Serve
The indoor courts are open to beginners on Tuesday mornings. Each session starts with fifteen minutes of individual advice, followed by short games with several different partners. There is no need to bring somebody to play against. We supply balls and rackets for the first four visits. After that you will need a racket of your own. Please arrive in clean shoes with pale soles. The booking fee covers a drink in the café after the session.

B · Park Circuit
If you have been running regularly and would like to improve your speed, join us on the measured path around the lake. A coach will record your time at the start and end of the six-week programme. You must already be able to run five kilometres without stopping. We meet outside the café at seven on Friday mornings, whatever the weather. There is a covered area for bags but no secure storage, so please leave valuables at home.

C · Walking Football
This is a slower version of the popular game, with smaller teams and a rule that one foot must always remain on the ground. Our Thursday afternoon meetings take place on the school field. The school has made its changing rooms available to us, although the showers are currently being repaired. We are particularly keen to hear from people returning to team sport after a long break. Your first session is free, and you pay for subsequent visits as you go.

D · The Early Crew
Our boats take four people at a time. Sign up individually and we will put you into a crew for the whole term. Everyone needs to attend a compulsory introduction on land before going out on the river. This includes people with rowing experience at other clubs. Sessions start at six on Wednesday mornings and finish in time for the first bus into town. Membership includes the use of a locker throughout the term.

E · Moving Together
Our Saturday dance class takes place in the upstairs hall of the arts centre. There is a lift from the entrance lobby. Each week we learn a short routine from a different part of the world. The final ten minutes are filmed with the teacher dancing alone, so you can practise at home without appearing in a recording yourself. Members receive a link the next morning. No previous experience is expected.

Using your Bridge End activity voucher

If you live in the district and are aged eighteen or over, you can apply for a voucher towards one of the activities listed above. A separate scheme for younger residents will open in September. To apply online, upload a recent bill showing your home address. If all the bills for your household are in somebody else’s name, bring your tenancy agreement to the reception desk instead. Staff can inspect this document but will not keep a copy.

Successful applicants receive a code by text message. Give the code to your chosen club when you make your first paid booking. If the club is offering a free trial, wait until you decide to continue. The club will deduct the value of the voucher from the amount due. If the booking costs less than the voucher, the balance cannot be used elsewhere or refunded in cash.

A code remains valid for eight weeks from the date of issue. If the club cancels an activity after taking your code and cannot offer an alternative date, contact the partnership with the cancellation email. We will send a replacement code. The scheme does not cover changes of mind, and a code cannot be passed to another member of your household.`,
    questions: [
      ...[
        ['provides a record of the instructor’s movements for use at home','E','The dance teacher demonstrates the routine alone for the video link.'],
        ['requires participants to be able to cover a set distance without a break before joining','B','Runners must manage five kilometres continuously before taking part.'],
        ['requires even experienced newcomers to attend an initial session before taking to the water','D','Every rower must complete the introduction on land.'],
        ['sets a deadline after which participants must provide a particular piece of sporting equipment','A','First Serve lends rackets for four visits only.'],
        ['encourages former team players to become active again','C','Walking Football welcomes people returning after a long interval.'],
        ['lets members keep belongings in an individual storage space for a full term','D','The Early Crew includes a locker with membership.']
      ].map(([detail,key,why])=>fill('Which activity '+detail+'? You may use a letter more than once.',key,why,'ONE LETTER A–E')),
      fact('sixteen-year-olds can apply for the spring activity voucher.', 'FALSE', 'The current scheme starts at eighteen and the younger group must wait until September.'),
      fact('the partnership limits the number of vouchers issued to each street.', 'NOT GIVEN', 'The eligibility rules mention age and residence without any quota by street.'),
      fact('the partnership retains a photocopy of each tenancy agreement it checks.', 'FALSE', 'Reception staff inspect the agreement without keeping a copy.'),
      fact('a participant taking a free trial should save the code for the first paid visit.', 'TRUE', 'The free trial instructions say to wait until deciding to continue.'),
      fill('Complete the voucher notes from the notice. A recent ___ can be uploaded as proof of address.', 'bill', 'The online application specifically requires a bill showing the home address.'),
      fill('The code for a successful applicant arrives in a ___. Copy two words.', 'text message', 'The partnership sends the original code by text message.', 'TWO WORDS'),
      fill('A new code must normally be used within ___ weeks. Copy the word from the notice.', 'eight', 'Validity runs for eight weeks from issue.'),
      fill('When no new date is available, submit the cancellation ___ as evidence. Copy one word.', 'email', 'The replacement procedure requires the email from the cancelling club.')
    ]
  }, {
    title: 'Information for staff at the Greystone Hotel',
    text: `Working at reception
Arrangements for the summer season

The duty list is published on the staff website at noon each Monday and covers the fortnight beginning the following Monday. As a result, the second week on your present list will also appear as the first week on the new one. Please compare the two versions. A change to a shift already published must be agreed with the person affected before it is entered on the new list. Changes are highlighted in blue for the first twenty-four hours after publication.

When a guest has arranged to arrive before the normal check-in time, the night receptionist should put a yellow card in the arrivals folder. Write the guest’s surname and expected arrival time on the card. Do not include the room number, which may change before the guest arrives. At the start of the morning shift, contact housekeeping to check which of these rooms are ready. A promise to look after luggage is separate from an agreement to provide a room early.

The receptionist finishing a shift is responsible for counting the cash with the incoming receptionist present. If the total differs from the figure on the screen, count it again before asking the duty manager to investigate. Both receptionists should sign the handover sheet even when a difference remains. The manager will enter the result of the investigation on a separate page. Please use the desk telephone for urgent requests during this process so that one of you can continue to serve guests.

A guest who reports lost property after leaving the building will normally speak to reception first. Ask for a description and the dates of the stay. Housekeeping keeps a list of items found in bedrooms, while the restaurant supervisor holds a separate list for the dining room and bar. Record the enquiry in the shared register before contacting either department. If the guest does not know where the item was last seen, check both lists.

Uniform exchange service

A complete uniform is issued at your first appointment with the clothing assistant. Appointments last twenty minutes and are held in the sewing room on the ground floor. Bring the shoes you expect to wear at work so that the assistant can adjust the length of your trousers. If your size is unavailable, you will be given a temporary outfit and asked to return when the replacement is ready. There is no deposit for this service.

For routine cleaning, put used garments in the cloth bag supplied at your appointment. Fasten the bag and attach a label showing your employee number. Leave it in the collection trolley by the staff entrance before nine on a weekday morning. Clean clothing can be collected from the numbered shelves inside the laundry from three in the afternoon on the next working day. A bag left after the morning collection will be processed with the following working day’s delivery.

If a button has come off, place it in the small envelope inside the bag and mark the repair box on the label. A loose seam can be reported in the same box. Garments needing major alterations should be taken directly to the clothing assistant on a Wednesday afternoon. No appointment is needed for this visit. The laundry staff cannot approve a permanent change of size.

When your employment ends, return all garments, including any temporary items, to the clothing assistant. You may hand them in after your final shift without having them cleaned first. The assistant will give you a receipt to show the personnel office. If your final shift ends when the sewing room is closed, arrange a return appointment in advance. Leaving clothing in the collection trolley will not complete the return procedure.`,
    questions: [
      fact('the new duty list repeats part of the period shown on the previous list.', 'TRUE', 'The overlapping week moves from second place on the current list to first on the new list.'),
      fact('the duty manager may change an existing shift without the agreement of the employee concerned.', 'FALSE', 'Consent is required before an already published shift is altered.'),
      fact('staff receive an automatic reminder shortly before the blue highlighting disappears.', 'NOT GIVEN', 'Only the length of time the colour remains is given.'),
      fact('a guest whose luggage the hotel has agreed to store is automatically entitled to an early room.', 'FALSE', 'The policy separates luggage storage from early room access.'),
      choose('Why is a room number omitted from a yellow card?', 'B', 'The room allocation is still subject to change before arrival.', 'The guest must write it personally', 'It may be different later', 'It is held only by the restaurant', 'It always appears on the folder cover'),
      choose('What should the two receptionists do immediately after discovering a cash difference?', 'A', 'A second count precedes referral to the duty manager.', 'Repeat the count', 'Alter the screen figure', 'Write the investigation report', 'Wait for the next shift'),
      choose('What is the correct procedure for an unresolved difference at handover?', 'C', 'Both staff members must sign even if the amount is disputed.', 'Delay the handover sheet until the manager has reported', 'Ask only the incoming member to sign', 'Collect both signatures on the handover sheet', 'Use the shared lost property register'),
      choose('What must happen before reception contacts a department about a missing item?', 'D', 'The shared register must contain the enquiry first.', 'The room must be searched a second time', 'The guest must identify the exact location', 'The supervisor must approve the call', 'The enquiry must be logged centrally'),
      fill('Uniform notes. To help the assistant fit the trousers, take your work ___. Use a word from the text.', 'shoes', 'The appointment instructions connect the shoes with trouser length.'),
      fill('Identify a laundry bag by writing your employee ___ on the label. Use a word from the text.', 'number', 'The hotel uses the employee number rather than the guest surname for laundry.'),
      fill('Look on the numbered ___ for garments ready to collect. Use a word from the text.', 'shelves', 'The clean clothing is inside the laundry on numbered shelves.'),
      fill('If you still have a detached button, put it in the small ___. Use a word from the text.', 'envelope', 'The repair instructions identify a separate envelope inside the bag.'),
      fill('At the end of employment, obtain a ___ for the personnel office. Use a word from the text.', 'receipt', 'The clothing assistant issues the document once the uniform is handed in.')
    ]
  }, {
    title: 'A dictionary you can listen to',
    text: `A
The word that started the whole enterprise was a name for a narrow gap in a hedge. Lena Moss had used it all her life. One afternoon she asked a visitor to leave a parcel beside the gap and was rewarded with a blank look. In trying to explain what she meant, she discovered that her younger brother, brought up in the same house, had never used the word either. She began to wonder how many expressions familiar to her neighbours would puzzle other residents of the district.

B
Moss was then working in a small printing business. She used some sheets left over from a job to make a few hundred cards with space for a word, its meaning and an example. She took them to the post office, the swimming baths and the weekly cattle market. Rather to her surprise, the cards collected at the baths produced the largest number of different entries. Parents regularly spent an hour there waiting for their children and had taken to comparing the words they remembered from home.

C
The cards presented an immediate problem. Several contributors had written what appeared to be different words for an old wooden stool. When Moss visited them, each pronounced the word in much the same way. They simply disagreed about how to spell it. The opposite could happen too. Two neighbours had supplied the same spelling for a term used in gardening, yet the sounds they made were quite distinct. Putting the collection into alphabetical order was going to require decisions that Moss felt poorly equipped to make.

D
She approached a lecturer at the local college, who suggested making a recording of each contributor using the word in conversation. A retired radio producer offered to lend her a recorder and demonstrated how to get a clear sound in an ordinary kitchen. The first few visitors to her house spoke very carefully into the microphone. Their examples sounded like announcements at a railway station. Moss found she got more natural results when she asked two people who knew each other to discuss an old photograph. A picture of a crowded workbench produced almost an entire list of the tools once used by local carpenters.

E
Not every conversation could be made public. Some included stories about people still living in the district. Before placing an extract in the collection, Moss arranged for the speakers to hear it and decide whether they wanted their names attached. They could also request the removal of particular sentences or refuse permission altogether. One man approved a long account of his first job but asked her to remove the name of a dog. He explained that his brother had always insisted the dog belonged to him, and he had no wish to start the argument again.

F
By then the printing business had agreed to produce a booklet at cost. Moss imagined that it would be possible to list most of the words in forty pages. A trial layout made it clear that examples of use would fill more than twice that space. Cutting the examples seemed an obvious economy until she showed a sample to a group of schoolchildren. They knew what a wooden stool looked like, but wanted to know whether they could use the local word for the plastic one in their classroom. A recorded exchange between two furniture makers gave them a much better idea of the limits of the term than the short definition did.

G
The college offered to host an online collection. Each entry would have a short description and a sound clip. Visitors could search for a word using any of the spellings that had appeared on a card. They could also start with a subject such as clothing or garden work and listen to all the relevant examples in turn. This second route proved especially popular with older visitors who recognised an expression as soon as they heard it but had forgotten how it began. A much shorter printed guide was distributed to explain how to use the service at the public library.

H
An unexpected difficulty arose when a group of amateur actors approached Moss for help with a play set in the district in the 1930s. They wanted to hear the most typical local way of speaking. Moss could offer a choice of speakers of different ages from different villages, but she had no reliable means of deciding how common a particular pronunciation had been ninety years earlier. Even the oldest contributors had recorded their examples in the present day. The actors eventually agreed to base each character’s speech on that of a different individual, with a note in the printed programme explaining their choice.

I
Today Moss spends one Saturday a month listening to new contributions with a group of volunteers. Their latest project is to invite young people to record the words they use with friends. A few older members were alarmed by the prospect of including expressions that had first been heard on television. Others pointed out that the original cards included words brought into the district by families who had moved there to build the railway. Attempts to decide which words were genuinely local could keep the group occupied for years.

J
The solution they have adopted is to ask where and when the contributor remembers using a word, and with whom. Each new entry carries this information where the speaker has agreed to share it. Anyone hoping to find a final judgement on the correct way to speak in the district will be disappointed. A visitor curious about the language of a particular family, workplace or generation can now spend an absorbing afternoon in the company of voices they might otherwise never hear.`,
    questions: [
      ...[
        ['an unexpected difference between members of one family','A','The gap in the hedge was familiar to Moss, but her brother did not use her word for it.'],
        ['the need to protect a speaker from a renewed dispute','E','The story of the dog explains a request to omit a name.'],
        ['a suggested reduction in printing costs that would make meanings harder to understand','F','The children needed examples to judge whether a plastic stool counted.'],
        ['a creative use of the collection that required knowledge of an earlier period','H','The amateur company wanted to reproduce speech from the 1930s.']
      ].map(([detail,key,why])=>fill('Which paragraph of the dictionary article mentions '+detail+'?',key,why,'ONE LETTER A–J')),
      choose('Why did the swimming baths produce so many different entries?', 'C', 'Parents had time to compare familiar expressions while waiting for their children.', 'The staff had received training in collecting words', 'Moss handed out more cards there than elsewhere', 'Adults waiting there exchanged memories of words', 'Children were given prizes for filling in cards'),
      choose('What was the challenge illustrated by the names for a stool and a gardening term?', 'A', 'C gives examples of a single pronunciation with several spellings and the reverse.', 'Spelling alone could give a misleading impression of speech', 'The examples were too technical for adults', 'The original cards contained no space for definitions', 'The same gardening tool had several different uses'),
      choose('How did Moss improve the quality of the speech samples in D?', 'D', 'Discussion between acquaintances produced language closer to ordinary conversation.', 'She invited professional announcers to read the cards', 'She moved into a purpose-built studio', 'She asked everyone to speak as slowly as possible', 'She gave familiar pairs a shared subject to talk about'),
      choose('Why did some older visitors prefer to search by subject?', 'B', 'G describes recognition on hearing a term whose beginning could no longer be recalled.', 'They wanted to use only the printed guide', 'They could recognise words they could not recall unaided', 'The website accepted a single spelling of each term', 'They had recorded all the clips in one category'),
      fact('the public library charged a fee for each listening session.', 'NOT GIVEN', 'G mentions using the collection in the library but supplies no fee information.'),
      fact('the theatre group explained its approach to speech in a printed programme.', 'TRUE', 'H describes a note in the programme about selecting a speaker for each character.'),
      fact('every older volunteer was opposed to collecting language from television.', 'FALSE', 'I says a few were alarmed and others drew attention to earlier outside influences.'),
      fill('The first set of cards included words introduced by workers who came to build the ___. Copy one word.', 'railway', 'I traces older contributions to families involved in railway construction.'),
      fill('The collection welcomes exploration of the speech of a family, a workplace or a ___. Copy one word.', 'generation', 'J gives generation as the last of three possible areas of interest.')
    ]
  }]
}
