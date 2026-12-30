// Original practice. The places, projects, researchers and data are fictional.
import {fill, choose, fact, view} from './form-items.mjs'

export const formD = {
  id: 'd', title: 'D · Summit',
  writing: {
    academic: `The two floor plans below show a mountain visitor centre in 2010 and 2025. Read each group of three columns as a separate plan. North is at the top. Each cell represents an area of the same size. Repeated labels in adjoining cells indicate a single larger space. Summarise the main features and make relevant comparisons. Write at least 150 words in about 20 minutes.

Row | 2010 West | 2010 Centre | 2010 East | 2025 West | 2025 Centre | 2025 East
North | Office | Exhibition | Exhibition | Café | Café | Terrace
Middle | Storage | Exhibition | Exhibition | Kitchen | Exhibition | Exhibition
South | Toilets | Entrance | Shop | Toilets | Entrance | Information desk`,
    general: `You borrowed some camping equipment from a neighbour for a weekend away. When you returned home, you discovered that one item was missing. Write a letter to your neighbour.
• Thank your neighbour and describe how the equipment helped you.
• Explain which item is missing and what you think happened to it.
• Apologise and say what you will do about the loss.
Begin “Dear Robin,”. Omit postal addresses. Write at least 150 words in about 20 minutes.`,
    task2: `Every secondary school student should spend some time working in a local organisation as part of their education. To what extent do you agree or disagree? Give reasons for your answer and include any relevant examples from your own knowledge or experience. Write at least 250 words in about 40 minutes.`
  },
  speaking: [
    `Interview · 4–5 minutes
How much time do you spend outdoors on a normal day? Is there a season when you go out more? Where did you play outside as a child?
What kind of clothes do you usually wear at weekends? Do you enjoy choosing clothes for other people? Have your tastes changed recently?
How do you keep in touch with relatives who live far away? When would you prefer to meet in person?`,
    `Long turn · Prepare for 1 minute, then speak for 1–2 minutes.
Describe an object you kept for a long time even though you rarely used it. Say what it was, how you got it, where you kept it and why you held on to it. Explain how you feel about that decision now.
Short follow-up — Have other people in your family kept similar things?`,
    `Discussion · 4–5 minutes
What makes an everyday object important to a family? How might different generations disagree about what to keep?
Who should decide which objects from ordinary homes belong in a museum? Can a digital copy serve the same purpose as the original?
If a collection has grown too large, what factors should guide the decision to give some of it away?`
  ],
  academic: [{
    title: 'Harvesting winter on Mount Arin',
    text: `A
High above the last village on the eastern slope of Mount Arin, a line of circular hollows crosses an open stretch of grass. For decades walkers assumed that the hollows were the remains of huts once occupied by shepherds. A few years ago a landslip exposed part of a carefully built stone wall below the lip of one depression. At the invitation of the village council, a team of archaeologists began to investigate. Their findings have brought to light a business that once linked the mountain with the restaurants of a distant coastal town.

B
The first clue came from the arrangement of the stonework. The wall continued down for nearly six metres, narrowing gradually towards a floor of loose gravel. There were no steps and no opening wide enough for a person to enter at ground level. A shallow channel cut into the rock beneath the floor ran down the slope and emerged beside a path. It could have carried water away very efficiently. For a community which had to collect drinking water from a spring some distance away, such an arrangement would have made little sense in a storage tank.

C
A layer of straw trapped between two stones suggested a different possibility. In a neighbouring valley, written accounts describe the practice of packing snow into deep pits during the coldest months. Workers pressed it down with heavy wooden tools and spread straw between successive layers. In summer, solid blocks could be separated along these divisions and lifted out on ropes. Any water produced as the snow melted had to escape quickly, since the presence of liquid water could accelerate the loss of the remaining stock.

D
Evidence of what happened to the blocks came from an unexpected quarter. A student working on the history of roads found a bundle of receipts in a box labelled ‘Bridge repairs’. These recorded payments made at a toll house halfway between the mountain and the coast. Among the goods on which a charge was levied was ‘mountain snow’. The receipts included the names of carriers and the number of animals in each party. Most of the journeys took place between June and August. A few were made in early autumn, when stocks might have been expected to run low.

E
The carriers travelled after sunset. According to a letter from one of them, the animals were loaded with a pair of baskets balanced across their backs. The baskets were lined with leaves and wrapped in coarse cloth. Carriers who reached the town before the gates opened at dawn faced a considerable inconvenience. They could either wait in the growing warmth or pay a guard to admit them through a small door normally reserved for the early delivery of bread.

F
In town, the blocks passed into the hands of dealers. The records of one dealer show that several restaurants placed regular orders during the summer. An order was sometimes accompanied by a request for a particular delivery time, suggesting that the kitchens themselves had limited means of keeping the blocks cool. A popular account of the trade claims that one restaurant employed a boy solely to drive flies away from the snow. No reference to such a post has come to light in the surviving wage books.

G
How much snow could a single pit supply? Simply calculating its capacity would give an exaggerated impression of the amount available for sale. Space had to be left for the straw partitions and a thick covering of branches at the top. The team built a small working model on the same slope to examine the effect of these materials. By late July the snow at the sides had retreated from the stonework, leaving a gap almost wide enough to admit a hand. At the centre, however, the outline of each compressed layer could still be seen.

H
The next phase of research will examine the distribution of the pits. Those nearest the old road might have offered the cheapest transport, while hollows in the shade of a ridge might have retained their contents for longer. The team has placed temperature sensors at both kinds of site. Meanwhile the village council has altered the sign beside the path. It now invites walkers to imagine the departure of a summer caravan at dusk, carrying a small portion of the previous winter down to the sea.`,
    questions: [
      fact('visitors once associated the hollows on Mount Arin with people keeping sheep.', 'TRUE', 'A reports an earlier interpretation of the depressions as shepherds’ huts.'),
      fact('the village council opposed the archaeological investigation.', 'FALSE', 'The council invited the team to investigate the exposed wall in A.'),
      fact('the landslip that exposed the wall occurred during winter.', 'NOT GIVEN', 'A places the discovery a few years earlier without naming a season.'),
      fact('the excavated structure widened towards its base.', 'FALSE', 'B describes the walls narrowing as they approach the gravel floor.'),
      fact('there are written descriptions of snow storage in another valley.', 'TRUE', 'C draws on accounts from a neighbouring valley to interpret the straw.'),
      fill('Complete the notes using words from the passage. Material forming the floor — loose ___', 'gravel', 'B identifies loose gravel at the foot of the stonework.'),
      fill('Material used to divide the pressed snow into layers — ___', 'straw', 'C explains that straw allowed blocks to be separated later.'),
      fill('Equipment used to lift the snow blocks from the pit — ___', 'ropes', 'The workers lifted separated blocks out on ropes in C.'),
      fill('Documents relating to fees discovered by a student — ___', 'receipts', 'The bundle in D recorded payments at the toll house.'),
      fill('Material inside the baskets, next to the snow — ___', 'leaves', 'E distinguishes the lining of leaves from the outer cloth.'),
      choose('Why did some carriers pay a guard?', 'A', 'E describes a way of avoiding a wait outside the closed town gates.', 'To enter the town before its main gates opened', 'To reserve a place at the toll house', 'To hire extra animals for a difficult stretch', 'To protect their loads from theft'),
      choose('What do the restaurant orders suggest about the kitchens?', 'C', 'Requests for delivery at specific times imply limited storage for a perishable product.', 'They offered a delivery service of their own', 'They employed children to look after supplies', 'They could not easily keep the snow cool for long', 'They wanted larger blocks in autumn'),
      choose('Why are sensors being used at two types of site?', 'D', 'H raises a possible trade-off between easy access and cooler conditions at shaded sites.', 'To calculate the number of baskets needed', 'To identify the busiest part of the old road', 'To decide which blocks contained more straw', 'To compare the conditions for preserving snow in different locations')
    ]
  }, {
    title: 'Who benefits when a diagram is rotated?',
    text: `A
Ask a group of passengers emerging from a railway station to point towards their destination on a street map and several will first turn the paper in their hands. Aligning the street on the page with the one directly in front of them appears to make the next step easier. The managers of a large exhibition ground applied this principle when they installed new information panels. At every junction, the top of the diagram corresponded to the direction faced by a visitor standing in front of it. Within weeks the complaints began.

B
Many complaints came from people who had visited the grounds several times before. They could remember that the main restaurant was in the upper left corner of the old diagram. On one of the new panels it appeared at the bottom right. Another objection came from staff answering telephone enquiries. A caller standing at a panel would ask about the building on the left, while the member of staff was looking at a copy of the original plan in the office. Clarifying which building the caller meant sometimes took longer than giving directions.

C
A group of researchers led by Nina Alves set out to separate the immediate advantage of a diagram aligned with the viewer from the possible cost of a changing orientation. They created a computer model of an unfamiliar exhibition ground. Volunteers were assigned at random to one of two groups. Both groups encountered a diagram at each of eight junctions. For one group the diagram was always shown with north at the top. For the other it was turned to match the direction in which the volunteer was facing.

D
Each volunteer first followed a route through the grounds, collecting a virtual stamp at each of four named buildings. On reaching a junction, a volunteer could consult the diagram for as long as necessary. The computer recorded the time spent looking at it and the first direction chosen afterwards. Of particular interest were the junctions approached from the north, where a fixed diagram would show the route ahead running down the page. Here, volunteers with an aligned diagram chose the correct direction more frequently and made their decisions more quickly.

E
After completing the route, volunteers were shown pairs of buildings and asked to indicate the direction of one from the other. No diagrams were provided. Some pairs had been visible together during the walk. Others had appeared at widely separated points. For buildings previously seen together, there was little difference between the groups. For the remaining pairs, volunteers who had used fixed diagrams were more accurate, suggesting that a consistent orientation had helped them combine information obtained at different junctions.

F
Statistician Carl Lin proposed an alternative explanation. The volunteers who found the first task more difficult had spent longer looking at the diagrams. Perhaps the additional study time had helped them in the second task. In a further experiment each diagram appeared for exactly twelve seconds before a volunteer could move on. The advantage of a fixed orientation for the widely separated buildings became smaller, but it did not disappear. Some of the extra accuracy could plausibly be attributed to time spent studying the diagrams.

G
Designer Ema Lee questioned the assumption that a visitor had to choose between the two systems. She prepared a panel with a fixed plan of the whole site and a smaller diagram showing the immediate surroundings aligned with the viewer. In an initial trial, several volunteers overlooked the small diagram. Enlarging it attracted attention but reduced the space available for names on the main plan. Lee eventually moved the local diagram to a separate strip below the main panel and connected the two views with a matching orange circle around the visitor’s position.

H
The exhibition managers agreed to test the combined design at one entrance for a month. They counted requests for help and invited visitors to describe any difficulties on leaving. Fewer people asked for directions than in the previous month. However, a popular display had moved to a building visible from the entrance during the same period. A visitor walking straight towards it had little need of any map. The researchers proposed a further comparison in which two designs would alternate at the same entrance while the attractions remained in the same places. This would also allow them to examine whether visitors returning on a second day made different use of the panels.`,
    questions: [
      ...[
        ['A','D','A describes the decision to align the panels and the unexpected reaction.', 'A method of recruiting passengers', 'An exhibition about the history of transport', 'The cost of replacing damaged signs', 'A practical idea meets unexpected resistance'],
        ['B','B','B links earlier visitors’ visual memories and telephone staff’s fixed plans to difficulties.', 'Why first-time visitors were the only ones affected', 'Difficulties caused by familiar points of reference', 'An effective system for telephone bookings', 'New instructions for drawing building symbols'],
        ['E','C','E measures how well volunteers connected locations after leaving the route.', 'Counting mistakes while approaching from the north', 'Dividing volunteers according to their experience', 'Testing relationships between places from memory', 'Selecting a new venue for the trial'],
        ['G','A','Lee’s panel combines a stable overview and a local view aligned with the user.', 'A design that offers two perspectives', 'Reducing the number of destinations', 'Evidence that bright colours confuse visitors', 'The case for removing detailed plans']
      ].map(([paragraph,key,why,...labels])=>choose('Choose the best heading for paragraph '+paragraph+' of the diagram study.',key,why,...labels)),
      ...[
        ['led the study using a simulated venue','A','Alves led the group that built the computer model in C.'],
        ['suggested that extra exposure could account for better recall','B','Lin identified viewing time as a competing explanation in F.'],
        ['relocated part of a panel to retain the space for labels','C','Lee placed the smaller view on a strip below the main map in G.']
      ].map(([detail,key,why])=>choose('Which person '+detail+'?',key,why,'Nina Alves','Carl Lin','Ema Lee')),
      fill('On the virtual walk, participants collected a ___ at each specified building. Use one word from D.', 'stamp', 'Four buildings on the route each provided a virtual stamp.'),
      fill('A fixed diagram was particularly awkward when approaching a junction from the ___. Use one word from D.', 'north', 'In this direction the path ahead appeared to run down the fixed diagram.'),
      fill('In the follow-up experiment each diagram remained visible for ___ seconds. Copy the word from F.', 'twelve', 'The second experiment kept the viewing time at twelve seconds.'),
      fill('An orange ___ identified the same position on the two views. Use one word from G.', 'circle', 'G describes identical circles linking the visitor’s position on each view.'),
      choose('How did the results for buildings visible together compare with the other pairs?', 'D', 'E reports little difference for co-visible buildings and an advantage for fixed maps on the rest.', 'Both groups failed to recall buildings visible together', 'Aligned diagrams helped equally with both types of pair', 'Fixed diagrams helped only with buildings visible together', 'A clear group difference appeared only for buildings seen far apart'),
      choose('What happened when the researchers controlled viewing time?', 'B', 'F reports a smaller advantage for the fixed group, which still performed better on separated pairs.', 'All advantages reversed', 'One performance gap narrowed but persisted', 'Visitors stopped consulting diagrams', 'Both groups had to take different routes'),
      choose('What made the one-month entrance trial difficult to interpret?', 'A', 'H reports that a popular attraction had become easy to see without consulting a diagram.', 'Another change might have reduced the need for directions', 'Visitors were forbidden to ask for help', 'The entrance was closed for part of the month', 'Staff had misplaced the original figures')
    ]
  }, {
    title: 'What can we learn from an unfinished building?',
    text: `A
In the architectural collection of a university I visit occasionally there is a model of a market hall that was never built. The roof is missing from one end and several tiny columns lie loose in a box beside it. A visitor might reasonably assume that the missing pieces had been lost in storage. In fact, the architect had been experimenting with the spacing of the supports when the client abandoned the project. The model was put away exactly as it stood. For anyone interested in how a design takes shape, this may be the most revealing object in the room.

B
The catalogue gives it a single line. By contrast, the town hall designed by the same architect occupies six pages, complete with photographs of the opening ceremony. The imbalance is hardly surprising. A completed building can be visited, measured and compared with its neighbours. People who use it can describe the unexpected pleasures and practical inconveniences of the place. An unfinished project offers no such testimony. Yet a history assembled exclusively from completed work risks confusing what designers intended with what clients happened to approve.

C
Consider the market hall. The surviving correspondence shows that the stallholders wanted a clear view from one end of the building to the other. The engineer believed that the proposed roof would require additional supports. A succession of drawings records an attempt to satisfy both parties by placing the columns within the stalls themselves. One drawing even shows where a fruit seller might arrange crates around a support. Such details make it difficult to sustain the familiar account of the architect as a person indifferent to the daily activities of traders.

D
There is an obvious temptation here. Admirers who regret the loss of a project can use a handsome drawing to claim that the town missed out on a masterpiece. The drawing may show a light interior filled with happy customers, but whether a trader could have opened a shutter on a windy morning is quite another matter. A picture prepared to persuade a committee tells us something about what its members were expected to admire. It offers a poor basis for estimating how the finished structure would have performed.

E
The same caution applies to reasons for abandonment. A brief report in the local newspaper attributed the cancellation of the market hall to objections from nearby residents. The minutes of a private meeting reveal that the client had already been advised of a steep increase in the cost of borrowing. Faced with these two accounts, it is easy to prefer the apparently confidential one. Financial anxiety and opposition from neighbours may, however, have reinforced each other. Neither document establishes which consideration finally determined the outcome.

F
My preference is for exhibitions that allow visitors to encounter the sequence of decisions for themselves. In a recent display of designs for a riverside hotel, visitors could slide transparent sheets over a single plan. Each sheet represented a revision requested by a different department. Adding the turning space required for delivery vehicles removed the garden outside the dining room. Shifting the dining room to recover the view left the kitchen at an awkward distance. After a few minutes I found myself looking with considerable sympathy at the architect’s final request for a larger site.

G
The most useful item in that display was a blank sheet. It marked a period of eight months for which no drawings had survived. Without it, a change from a rectangular building to a group of smaller structures would have appeared to be the outcome of a single bold decision. The gap left room for the possibility that numerous alternatives had been explored. It also gave the curator an opportunity to explain how easily working papers disappear once a project has ceased to interest a client.

H
Preserving every scrap produced in an architect’s office would soon overwhelm even a well-funded archive. A more practical starting point would be to retain examples of the questions a design team was trying to answer, together with some evidence of how the answers changed. For a completed building, the public can often inspect the final choice in person. For a project that went no further than a model on a table, a handful of loose columns and the notes that explain them may be all we have.`,
    questions: [
      view('The model’s incomplete state increases its value as evidence of the design process.', 'YES', 'A treats the loose components as unusually revealing evidence of work in progress.'),
      view('The lack of space given to the model in the catalogue is difficult to understand.', 'NO', 'B describes the difference in coverage as hardly surprising.'),
      view('The architect received a larger fee for the town hall than for the market hall.', 'NOT GIVEN', 'B compares catalogue coverage without discussing payment.'),
      view('The market drawings challenge a common judgement about the architect’s attitude to traders.', 'YES', 'C uses the layout of crates to question the claim of indifference.'),
      view('An attractive proposal drawing provides reliable evidence of how a completed building would function.', 'NO', 'D warns against inferring daily performance from a persuasive image.'),
      view('The private minutes prove that the cost of borrowing was decisive.', 'NO', 'E says neither source establishes which factor determined cancellation.'),
      view('The riverside hotel display attracted more visitors than other exhibitions at the venue.', 'NOT GIVEN', 'F evaluates the experience without comparing attendance figures.'),
      choose('Why does the writer mention a shutter on a windy morning?', 'C', 'D contrasts the idealised interior with a practical issue a user might encounter.', 'To explain a neighbour’s objection to the project', 'To demonstrate how the market roof was tested', 'To illustrate a question a promotional image cannot settle', 'To show why a particular trader complained'),
      choose('What did the transparent sheets in the hotel exhibition allow visitors to appreciate?', 'B', 'F shows how meeting delivery requirements affected dining and kitchen arrangements.', 'The changes in local traffic over a century', 'How a solution to one problem could create another', 'The cost of acquiring additional land', 'Why the hotel was eventually demolished'),
      choose('What conclusion might a visitor have drawn in the absence of the blank sheet?', 'D', 'G explains that the gaps between surviving plans might otherwise look like a single design leap.', 'The original garden had never been proposed', 'The exhibition covered several unrelated sites', 'The client rejected every proposal in writing', 'An important redesign had happened in a single step'),
      fill('Complete the market hall notes with words from C. The engineer anticipated a need for extra ___.', 'supports', 'The proposed roof was the engineer’s reason for requiring more supports.'),
      fill('The drawings put columns inside the ___ to maintain the view. Use one word from C.', 'stalls', 'Placing the columns within the stalls was intended to meet both requests.'),
      fill('A drawing showed the proposed position of a fruit seller’s ___. Use one word from C.', 'crates', 'The individual example in C shows crates arranged around a column.')
    ]
  }],
  general: [
  {
    title: 'Visiting the West Ridge gardens',
    text: `Choose a garden for your day out
All gardens on this list are open from April to October.

A · Mill Gate
A working waterwheel dominates the entrance to this former mill. Beyond it is a collection of plants once used for colouring cloth. Every second Sunday a volunteer demonstrates the whole process, from picking the leaves to hanging the finished fabric on a line. Places on the demonstration must be booked in advance, although ordinary visits require no reservation. The old grain store now houses a café serving lunch until two.

B · Bell Cottage
Space is limited in this tiny garden, where the owners grow enough vegetables to supply their household for much of the year. If you have a balcony or a small yard, you will find plenty of ideas to take home. The owners answer questions for half an hour at the end of each morning. There is no charge for entry. Surplus produce is sold at the gate to raise funds for the village school.

C · Grey Steps
The upper terraces give excellent views across the valley. Visitors who prefer to avoid the steep climb can take a small electric vehicle from the ticket office to the highest point and walk down at their own pace. The vehicle makes its last trip an hour before closing. A single ticket covers both the garden and the neighbouring collection of historic farm machinery. Each collection takes about an hour to explore.

D · Orchard Lane
The family who planted this hillside garden kept detailed notebooks about the trees they bought and the places where they grew best. Copies are available to read in the shelter at the centre of the garden. In September, staff offer a daily tasting of several varieties of pear, including some rarely seen in shops. Visitors may buy fruit to take home but are asked to leave all picking to the gardeners.

E · Glassfield
The main attraction is a series of covered gardens linked by a glass corridor. You can complete the entire visitor route without going outside, even to reach the picnic tables. A small exhibition explains how heat from a nearby factory is used to keep the buildings warm in winter. Please leave large bags in the lockers at the entrance. A coin is required and is returned when the locker is opened.

West Ridge garden bus

If you plan to visit several gardens on the same day, you can collect a free pocket guide from any of the ticket desks. Alongside the departure times it gives details of footpaths linking gardens that are close to one another. Some of these paths cross private fields and are open only during the main visiting season.

On Saturdays and Sundays the garden bus operates a circular route from the railway station. All five gardens are served in the order listed above. A complete circuit takes seventy minutes, and the first service leaves the station at nine. The morning bus stops opposite the station entrance. From midday onwards buses leave from the square behind the station because delivery vehicles need access to the main road.

Buy a day ticket from the driver using a payment card. Cash is accepted only at the station information desk. A day ticket allows any number of journeys on the garden bus, but admission charges at individual gardens are separate. Children under five travel free when accompanied by an adult. The family ticket is intended for two adults and up to three children aged five to fifteen.

If you intend to take the last bus back to the station, check the departure time displayed at your garden. The time printed in large figures on the front of the leaflet is the time the last service leaves the station to begin its circuit. There is no later collection. Passengers wishing to get off between gardens should speak to the driver when boarding. Stops can be made only at the marked village shelters, even when the road appears quiet.`,
    questions: [
      ...[
        ['can visitors examine records of the original owners’ planting decisions','D','Copies of the family notebooks are kept in the Orchard Lane shelter.'],
        ['can people find advice on growing food in a very restricted space','B','Bell Cottage offers ideas for balconies and small yards.'],
        ['can a visitor eat a packed meal without leaving the covered route','E','The connected buildings at Glassfield include the picnic tables.'],
        ['can visitors see how plants were used to change the appearance of a material','A','The Mill Gate demonstration covers the process of dyeing cloth with plants.'],
        ['does the sale of spare vegetables benefit an educational institution','B','Bell Cottage sells surplus produce for the village school.'],
        ['can visitors use their admission ticket for a second attraction involving old equipment','C','The farm machinery collection shares a ticket with Grey Steps.']
      ].map(([detail,key,why])=>fill('At which garden '+detail+'? Letters may be used more than once.',key,why,'ONE LETTER A–E')),
      fact('the garden bus follows a different order of stops on Sundays.', 'FALSE', 'The same listed order applies throughout the weekend service.'),
      fact('the bus company offers a discount to passengers who arrive by train.', 'NOT GIVEN', 'The railway station is the starting point, but a train-passenger discount is never mentioned.'),
      fact('the day ticket includes the cost of entering all five gardens.', 'FALSE', 'Garden admission is charged separately from transport.'),
      fact('a four-year-old travelling with an adult can use the bus without paying.', 'TRUE', 'Accompanied children below five are covered by the free travel rule.'),
      fill('Bus timetable notes. After midday, board in the ___ behind the station. Copy one word.', 'square', 'The stop moves from the front of the station to the square at midday.'),
      fill('At the station, passengers paying cash should use the ___. Copy two words.', 'information desk', 'The desk is the only place where cash payments are accepted.', 'TWO WORDS'),
      fill('Intermediate stops are possible only at marked village ___. Copy one word.', 'shelters', 'The driver can use marked shelters between the garden stops.')
    ]
  }, {
    title: 'Starting work with Arrow Parcel Services',
    text: `Your first month at the distribution centre

New starters attend a welcome meeting at the training office on their first morning. You should arrive through the pedestrian entrance beside the bicycle racks. The larger gate on the opposite side of the yard is used by delivery vehicles. The training office will issue a temporary pass with your photograph on it. Your permanent pass will be sent to your team leader once your first month is complete. Until then, show the temporary one to the attendant each time you enter.

For the first three shifts you will work alongside an experienced colleague known as your guide. Your guide may be from a different team and will have a copy of the list of tasks you need to practise. Tick each task on your own copy after you have performed it under observation. Watching your guide do the work does not count. If you still have tasks outstanding at the end of the third shift, take your list to the training office to arrange an additional session.

You will have a short meeting with your team leader at the end of the second week. Bring the list even if it is complete. Think of one example of a procedure that was easy to follow and another that could be explained more clearly. The meeting is also an opportunity to discuss the pattern of shifts you would prefer next month. Requests for particular days off must still be made through the staff website.

If you are travelling to work by bus, you can apply for a contribution towards a monthly ticket once you have completed ten shifts. Submit a copy of the receipt showing the dates covered by the ticket. A statement showing a payment to the bus company without the travel dates is insufficient. Applications received by the last Friday of the month are normally included in the next salary payment.

Handling parcels returned to the centre

All the work described below takes place in the rear sorting room. During your first month, complete these steps with a member of the returns team present. A plan of the room is displayed on the wall beside the printer.

Check the coloured sticker attached by the driver before scanning the parcel. An orange sticker indicates that the customer was unavailable. A green one means that the driver was unable to find the address. A purple one indicates that the customer refused the parcel. If the sticker is missing or difficult to read, put the parcel on the inspection bench and ask the shift coordinator to contact the driver. Do not guess the reason for return from comments written on the box.

For an orange sticker, check the number of previous delivery attempts on the screen. If this was the first attempt, place the parcel on the shelf for the next working day. After a second unsuccessful visit, put it in the collection area, where it will be held for the customer. The system sends a message automatically when you scan the collection location. There is no need to call the customer yourself.

For a green sticker, compare the address on the label with the information on the order. If they differ, print a corrected label from the order and send the parcel for another attempt. If the two versions agree, place the parcel in the enquiries area. Staff there will contact the sender for directions. Do not add a house number yourself, even if you recognise the street.

Parcels with a purple sticker go directly to the returns desk. The desk closes one hour before the end of the evening shift. After that time, use the locked cabinet beside the desk. Record each parcel separately in the evening register. The morning team will check the contents against the register before opening the desk for business.`,
    questions: [
      fact('new employees receive their permanent pass at the welcome meeting.', 'FALSE', 'The training office issues a temporary pass first and the permanent one arrives after a month.'),
      fact('the person assigned as a guide can belong to another team.', 'TRUE', 'The first three shifts may be supervised by someone from a different team.'),
      fact('guides are paid an additional allowance for training new colleagues.', 'NOT GIVEN', 'The description of guides covers duties and task lists without discussing pay.'),
      fact('a trainee may mark a task complete immediately after watching a demonstration.', 'FALSE', 'The trainee must carry out the task under observation before ticking it.'),
      fact('even a fully completed list should be taken to the second-week meeting.', 'TRUE', 'The team leader wants the list regardless of whether it has outstanding tasks.'),
      fill('Induction notes. The entrance for people on foot is beside the ___. Use two words from the text.', 'bicycle racks', 'The pedestrian entrance is identified by its position next to the bicycle racks.', 'TWO WORDS'),
      fill('After three shifts, arrange extra practice through the ___. Copy two words.', 'training office', 'Anyone with incomplete tasks takes their list back to the training office.', 'TWO WORDS'),
      fill('To request a particular day off, use the staff ___. Copy one word.', 'website', 'Preferences can be discussed at the meeting but specific requests must go through the website.'),
      fill('A contribution to bus travel becomes available after ___ shifts. Copy the word from the text.', 'ten', 'The travel benefit requires ten completed shifts.'),
      choose('What should happen to a box whose sticker is unreadable?', 'D', 'An unclear sticker must be investigated through the coordinator and driver.', 'Send it straight to the returns desk', 'Use the handwriting on the box to classify it', 'Print another address label immediately', 'Place it on the inspection bench'),
      choose('What is the normal destination of a parcel after two visits when the customer was absent?', 'B', 'The second unsuccessful orange-sticker delivery leads to collection by the customer.', 'The shelf for the next working day', 'The collection area', 'The inspection bench', 'The enquiries area'),
      choose('A driver cannot locate an address that exactly matches the order. Who should be asked for directions?', 'A', 'The green-sticker procedure sends matching addresses to enquiries for contact with the sender.', 'The sender', 'The morning team leader', 'The gate attendant', 'The training guide'),
      choose('Where should a refused parcel go during the last half-hour of the evening shift?', 'C', 'A purple-sticker parcel arrives after the returns desk has closed during that period.', 'On the next-day shelf', 'In the yard', 'In the locked cabinet', 'In the training office')
    ]
  }, {
    title: 'The chess club at platform four',
    text: `A
When the evening train to North Lea became an hourly service, a group of college students found themselves with fifty minutes to spare at the end of each day. They could have stayed at college a little longer, but the last bus from the campus to the station left ten minutes after their final class. In winter the only warm place at the station was a waiting room beside platform four, where the students soon got to know the regular passengers by sight.

B
One of the students, Mari Bell, began bringing a small chess set with magnetic pieces. She and a friend played on the windowsill until a passenger offered them the use of a folding table that he carried to work for street surveys. A week later he brought a second board and challenged the winner of the first game. By the end of the month more people were waiting to play than there were seats in the room. Some of them had tickets for trains leaving from quite different platforms.

C
The station manager was pleased to see people making use of the waiting room. She was less pleased to receive a complaint from a passenger who had been unable to sit down with two heavy bags. She suggested that the players move to a former newspaper kiosk on the platform. Its windows had been boarded up since the last tenant left, but the lights still worked and there was a heater under the counter. In return for the use of the space, the students agreed to clear out several years’ worth of old packaging.

D
Once the boards were in place, the students discovered a difficulty they had not faced in the waiting room. It was impossible to hear the station announcements inside the kiosk. One player missed his train after the departure platform was changed at the last minute. A portable radio was suggested, until somebody pointed out that station announcements were not broadcast on local radio. The players eventually arranged a rota. One person would spend ten minutes outside the kiosk keeping an eye on the departure board before handing over to the next.

E
Games had to fit into the time available before a train arrived. The most experienced players wanted to use clocks to limit the time each opponent had for making moves. Some of the beginners found the ticking distracting, especially when a small group was standing behind them offering advice. A retired teacher, Sol Dean, proposed that players should be able to leave a game unfinished and resume it another day. He produced a stack of cards printed with a blank chessboard on one side and space for the players’ names on the other.

F
The cards had an effect Dean had not anticipated. Copying the position of the pieces forced players to look carefully at the whole board. On the train home they often noticed a move that had escaped them during play. A few began carrying the cards to college and showing them to classmates at lunchtime. When two players returned to the kiosk to finish a game, each might have spent several days discussing the position with half a dozen friends. The more competitive members felt this gave an unfair advantage to anyone with an expert in the family.

G
The club decided to run two types of game. A match recorded in the league table had to be completed in a single visit without outside advice. For all other games the cards were available and discussion was encouraged. A chalk mark on the edge of each table indicated which rules applied. Visitors who wanted to watch were asked to check the mark before making suggestions. The teacher also began a short lesson on Monday evenings, using one of the unfinished games to illustrate a move that a beginner might find useful.

H
News of the club reached a local business owner who offered to pay for a competition with a cash prize. The offer came with a condition. The final would have to take place in his shop on a Saturday afternoon as part of a promotion. The students knew that several regular players worked on Saturdays. They suggested holding the final in the kiosk on a weekday instead. The owner declined, but he did send a box of notebooks which the club used to record league results.

I
The greatest threat to the club came two years later, when the college arranged an extra evening bus. Students could now work in the library until shortly before their train was due. Attendance at the kiosk fell sharply. Mari, by then in her final year, put a notice on the door asking anyone interested in keeping the club open to attend a meeting. She expected to see the handful of friends who had played with her at the beginning. To her surprise, most of those who arrived had never studied at the college.

J
A group of hospital employees returning home between shifts took charge of the rota and persuaded the manager to let them open at lunchtime as well. The folding table has gone back to its owner and the magnetic set is now so worn that two of the pieces are held together with tape. The club still keeps a supply of Dean’s cards by the door. On the back of the newest ones, below the spaces for the players’ names, is a question added by the hospital staff. It asks when the two players are next likely to be at the station at the same time.`,
    questions: [
      ...[
        ['a suggestion based on a misunderstanding about a source of information','D','The portable radio proposal assumed that local radio carried platform announcements.'],
        ['a complaint related to the needs of a traveller with luggage','C','A passenger carrying heavy bags could find no seat in the waiting room.'],
        ['an offer that regular players might have been unable to benefit from because of their jobs','H','A shop promotion required Saturday attendance when several regulars were working.'],
        ['an improvement in transport that reduced the number of players','I','The additional college bus allowed students to stay in the library longer.']
      ].map(([detail,key,why])=>fill('Which paragraph of the chess article contains '+detail+'?',key,why,'ONE LETTER A–J')),
      choose('Why did the students originally arrive at the station so early?', 'B', 'A ties their arrival to the departure of the last campus bus soon after class.', 'They wanted to reserve seats on a crowded train', 'The bus timetable left them little choice', 'The station provided free evening meals', 'Their final class was held at the station'),
      choose('What did the passenger who carried a folding table do on a subsequent visit?', 'D', 'B says he brought an extra board and offered to face the winner.', 'He asked for payment for the table', 'He repaired a broken windowsill', 'He arranged a survey of all passengers', 'He supplied another board and offered to play'),
      choose('Why did Dean first introduce the cards?', 'A', 'E explains the need to preserve a position between visits.', 'To allow a game to continue on another day', 'To help the manager identify people without tickets', 'To keep records of late-running trains', 'To select a team for a competition'),
      choose('What concern did some players express about the use of the cards?', 'C', 'F identifies unequal access to strong players who could advise on an unfinished game.', 'Diagrams were too small to read on the train', 'The college would charge for printing them', 'Some opponents could obtain better advice than others', 'Players would lose interest in meeting in person'),
      choose('What surprised Mari about the meeting to discuss the future of the club?', 'B', 'I contrasts the friends she expected with the majority who had no connection with the college as students.', 'Only former league winners came', 'Most people present had never been students at her college', 'The station manager refused to attend', 'All the original members had stopped playing'),
      fill('For access to the kiosk, the students agreed to remove old ___. Copy one word from C.', 'packaging', 'The exchange in C was use of the space for clearing accumulated packaging.'),
      fill('The sound that some beginners disliked was the ___ of the clocks. Copy one word from E.', 'ticking', 'E names the particular noise that interfered with concentration.'),
      fill('Spectators were asked to check a ___ mark to identify the rules at a table. Copy one word from G.', 'chalk', 'The club marked each table with chalk to distinguish the two formats.'),
      fill('A gift of ___ was used to keep track of results. Copy one word from H.', 'notebooks', 'The business owner supplied notebooks despite declining the suggested weekday final.'),
      fill('The new organisers obtained permission to open at ___ too. Copy one word from J.', 'lunchtime', 'J describes the additional opening period arranged by the hospital employees.')
    ]
  }]
}
