// Short, independent checks. Archive recordings keep all four current papers unseen.
// IDs and item order are stable because the notebook stores IDs and item offsets.
const choose=(context,prompt,options,key,why)=>({context,prompt,options,key,why});
const gap=(context,prompt,accepted,why)=>({context,prompt,accepted:[].concat(accepted),why});
const heard=(clip,item)=>({...item,clip});
const facts=(text,claim,index,why)=>choose(text,claim,['TRUE','FALSE','NOT GIVEN'],index,why);
const views=(text,claim,index,why)=>choose(text,claim,['YES','NO','NOT GIVEN'],index,why);
const topic=(id,week,title,method,transfer,items,track)=>({id,week,title,method,transfer,items,track});

const listening=[
  topic('detail',7,'جای خالی و مرز واژه‌ها','اول نقش واژهٔ جاافتاده را پیدا کن. هنگام شنیدن، پایان واژه و حرف اضافهٔ بعدی را هم ثبت کن.',
    'یک بار دیگر همان بخش را بشنو. چهار واژهٔ اطراف پاسخ را از حافظه بازسازی کن و با متن بسنج.',[
    heard('c1',gap('','The first mixing tool is a metal or wooden ___. Write ONE WORD.','spoon',
      'عبارت metal or wooden جنس یک وسیله را مشخص می‌کند. bowl و pan ظرف‌های مرحلهٔ قبل‌اند.')),
    heard('d3',gap('','Warren wants to put the ___ of the ship into the stove. Write ONE WORD.','masts',
      'پرسش «با چه چیزی؟» را دنبال کن. نام بخش کشتی بلافاصله بعد از with the می‌آید. پایان جمع را نگه دار.')),
    heard('c3',gap('','One of the histories is about dancing, another is about ___. Write ONE WORD.','costume',
      'گوینده عبارت a history of را دو بار می‌گوید. پس از بار دوم واژهٔ مفرد را بنویس. نام‌های ادبی بعدتر معرفی می‌شوند.'))
  ]),
  topic('number',2,'عدد همراه واحد','قبل از پخش، واحدِ چاپ‌شده را خط بکش. عددهای مربوط به عنوان یا ترتیب را از مقدار خواسته‌شده جدا کن.',
    'روی یک برگه عدد و واحد را کنار هم بنویس. از روی صورت سؤال تعیین کن کدام بخش باید وارد شود.',[
    heard('d1',gap('','The opening time comparison refers to ___ seconds before a letter arrived. Write ONE WORD OR A NUMBER.',['3','three'],
      'بعد از عنوان فصل، گوینده فاصلهٔ زمانی را بر حسب ثانیه می‌گوید. چون واحد در سؤال هست، آن را دوباره وارد نکن.')),
    heard('d4',gap('','In the imagined scenario, the world came into existence ___ minutes ago. Write ONE WORD OR A NUMBER.',['five','5'],
      'در این فرض ذهنی به عبارت minutes ago گوش کن. گوینده از امکان منطقی حرف می‌زند و دربارهٔ سن واقعی جهان ادعایی نمی‌کند.'))
  ]),
  topic('purpose',4,'مقصود و تغییر جهت گوینده','دو گزینه را که واژگانشان در صدا هست نگه دار. سپس عبارتی را پیدا کن که ترجیح یا درجهٔ اطمینان را تغییر می‌دهد.',
    'در یک جمله توضیح بده کدام گزینه وسوسه‌کننده بود و کدام نشانه آن را رد کرد.',[
    heard('c4',choose('','What does the narrator recommend most strongly?',['Reaching the summit','Walking around the lower slopes','Testing climbing equipment'],1,
      'پس از توصیف جذابیت صعود، عبارت far better than گزینهٔ محبوب گوینده را معرفی می‌کند. گزینهٔ اول فقط موضوع مقایسه است.')),
    heard('c2',choose('','Which change does the narrator anticipate?',['A shift in the weather','An immediate end to evaporation','A brighter source of artificial light'],0,
      'به will change before long توجه کن. تبخیر و نور به توصیف شرایط موجود مربوط‌اند.')),
    heard('d2',choose('','What role does the opening question suggest for journalists?',['Protect the privacy of titled families','Arrange introductions to an earl','Draw attention to social pretension'],2,
      'گوینده با پرسشی بلاغی می‌پرسد چرا روزنامه‌نگار نباید توجه مردم را جلب کند. داستان لقب اشرافی مصداق رفتار است.'))
  ])
];

const reading=[
  topic('facts',2,'تضاد یا نبود شاهد','برای TRUE همان معنا را پیدا کن. برای FALSE به شاهدی نیاز داری که خلاف گزاره را ثابت کند. نبود شواهد کافی به NOT GIVEN می‌رسد.',
    'یک قید در گزاره عوض کن تا برچسب عوض شود. برای برچسب تازه هم دلیل بیاور.',[
    facts('The museum charged adults for entry until May. From June, adults entered free on Tuesdays. School parties continued to book in advance.',
      'School parties were admitted free on Tuesdays in June.',2,
      'رزرو قبلی دربارهٔ قیمت چیزی نمی‌گوید. قاعدهٔ بزرگسالان برای تمام اعضای گروه مدرسه کافی نیست.'),
    facts('Two rooms were due to reopen on 1 August. A leak kept the larger room closed until September, but the smaller one reopened on schedule.',
      'Both rooms reopened on 1 August.',1,
      'برای رد هر دو، یک نمونهٔ نقض کافی است. زمان بازگشایی اتاق بزرگ صریحاً به سپتامبر منتقل شده است.'),
    facts('Exactly 28 of the 40 volunteers finished both walks. The other volunteers completed just the first walk.',
      'More than half the volunteers completed both walks.',0,
      'نصف کل گروه ۲۰ نفر است و ۲۸ بیشتر از ۲۰ است. مخرج را از کل گروه بگیر.')
  ]),
  topic('claims',4,'نظر نویسنده و حدود ادعا','نقل‌قول را از نظر نویسنده جدا کن. به واژه‌هایی مثل may و only و نسبت دادن علت دقت کن.',
    'با همان فاعل و همان شدت ادعا، نظر نویسنده را در یک جملهٔ تازه بازنویسی کن.',[
    views('Several retailers credit the new tram line with the rise in sales. In my view, a simultaneous festival makes that conclusion premature.',
      'The writer is convinced that the tram caused the rise in sales.',1,
      'این نظر فروشندگان است. نویسنده با واژهٔ premature از نتیجه‌گیری قطعی فاصله می‌گیرد.'),
    views('The trial was too short to justify a national programme. It did, however, show that flexible hours can help a small clinic retain its nurses.',
      'The writer sees some value in flexible hours for retaining staff in a small clinic.',0,
      'قید some و مکان محدود ادعا را حفظ می‌کنند. نقد برنامهٔ ملی مخالفت با اثر محلی نیست.'),
    views('I welcome the decision to keep the public gardens open later on summer evenings. More benches would make a further difference.',
      'The writer believes entrance fees should pay for the new benches.',2,
      'پیشنهاد نیمکت با روش تأمین بودجه دو ادعای متفاوت‌اند. متن دربارهٔ پرداخت ورودی ساکت است.')
  ]),
  topic('main',3,'انتخاب عنوان و تمایز گزینه‌ها','خلاصه‌ای بنویس که هم ابتدای بند و هم نتیجه‌اش را توضیح بدهد. تکرار یک اسم در متن و گزینه کافی نیست.',
    'عنوان نادرست را به یک جملهٔ درست دربارهٔ فقط یکی از جزئیات تبدیل کن.',[
    choose('The harbour team fitted brighter lights and added signs. Complaints fell slightly. Only after the ferry timetable was simplified did missed connections become rare.',
      'Which heading best captures the whole paragraph?',['A cheaper lighting system','How passengers complained','An effective change after limited gains'],2,
      'دو مداخلهٔ اول اثر کمی داشتند. پیام بند مقایسهٔ آن‌ها با تغییر مؤثر برنامهٔ حرکت است.'),
    choose('Tourists value the dunes for their views. Local farmers see a barrier against salt spray, while ecologists prize the nesting grounds.',
      'What unites the three examples?',['One landscape with several roles','How tourists damage crops','Rival proposals to fence the dunes'],0,
      'سه گروه برای یک مکان ارزش‌های متفاوتی قائل‌اند. نشانی از خسارت یا طرح حصار نیست.'),
    choose('A sensor tracks soil moisture every hour. A second device records the weight of pots. If either fails, researchers can still estimate water loss from the remaining data.',
      'Why is a second measurement described?',['To reveal how much the sensors weigh','To show how the study can continue after a failure','To establish a link between hourly rainfall and growth'],1,
      'بند شرطی پایانی دلیل وجود دو اندازه‌گیری را روشن می‌کند. وزن مربوط به گلدان‌هاست.')
  ]),
  topic('summary',6,'تکمیل خلاصه با واژهٔ متن','نوع واژه و محدودیت تعداد را مشخص کن. به‌جای جایگزین کردن مترادف، همان واژهٔ متن را با صورت درستش بردار.',
    'اطراف واژهٔ پاسخ یک هم‌معنی پیدا کن که در سؤال با عبارت دیگری بیان شده است.',[
    gap('The maps were placed in sleeves before storage. Cotton gloves remained optional, but a pencil was essential for notes.',
      'Staff had to use a ___ to make notes. Write ONE WORD from the passage.','pencil',
      'واژهٔ essential با had to بازنویسی شده است. وسایل اختیاری را کنار بگذار.'),
    gap('The builders filled a trench with gravel. Water passed through it into a tank, from which it was pumped to the roof.',
      'After passing through the gravel, the water collected in a ___. Write ONE WORD from the passage.','tank',
      'ترتیب مسیر را حفظ کن. roof مقصد پس از پمپاژ است.'),
    gap('Only residents who register by Friday can collect vouchers. Visitors may still purchase tickets at the door.',
      'The people eligible for vouchers are registered ___. Write ONE WORD from the passage.','residents',
      'اشاره به واجدان شرایط، جمع بودن پاسخ و تمایز visitors از residents سه نشانهٔ هم‌زمان هستند.')
  ])
];

const writing=[
  topic('report',3,'نمای کلی و مقایسهٔ داده‌ها','روندهای اصلی را دسته‌بندی کن. تغییر واحد، مقایسهٔ درصد با واحد درصد و نتیجه‌گیری علّی را جدا بررسی کن.',
    'دربارهٔ همین داده‌ها دو جملهٔ انگلیسی بنویس. یکی نمای کلی و دیگری مقایسهٔ عددی با واحد درست باشد.',[
    choose('Trips by rail rose from 25% to 40% of all trips. The share for buses fell from 35% to 30%.',
      'Which overview is supported by the figures?',['The rail share overtook the bus share.','Cheaper tickets caused a switch to rail.','The number of bus passengers fell.'],0,
      'سهم قطار ابتدا کمتر و در پایان بیشتر بود. تعداد کل سفرها و قیمت‌ها داده نشده‌اند.'),
    choose('The percentage of households with a garden fell from 60% to 45%.',
      'Which sentence states the size of the decline accurately?',['The share fell by 15%.','The share fell to 15%.','The share fell by 15 percentage points.'],2,
      'تفاضل دو سهم ۱۵ واحد درصد است. کاهش نسبی ۱۵ تقسیم بر ۶۰، یعنی ۲۵ درصد است.'),
    choose('A village plan shows 8 houses and a small park in 2000. In 2025 the houses remain, but a clinic occupies the former park.',
      'Which summary stays within the evidence?',['Residents demanded a new clinic.','The park gave way to a clinic while the housing count stayed the same.','All green space disappeared from the region.'],1,
      'دو نقشه کاربری زمین و تعداد خانه‌ها را نشان می‌دهند. انگیزهٔ اهالی و کل منطقه در داده‌ها نیستند.')
  ],'academic'),
  topic('letter',4,'هدف نامه، مخاطب و اقدام','نسبت خودت با مخاطب، علت نوشتن و اقدام موردانتظار را مشخص کن. یک درخواست به‌اندازهٔ کافی دقیق بنویس.',
    'دو یا سه جملهٔ انگلیسی برای همین نامه بنویس. مخاطب، علت و اقدام موردانتظار را با هم سازگار نگه دار.',[
    choose('You received a broken desk lamp. Write to the shop manager, whom you have never met.',
      'Which opening gives a clear purpose in a suitable tone?',['Hey, this thing is a mess.','I am writing to request a replacement for a lamp that arrived damaged.','I hope to discuss various matters concerning shops.'],1,
      'گزینهٔ دوم هم مشکل را مشخص می‌کند و هم درخواست را. اولی خودمانی و مبهم است و سومی هدف مشخصی ندارد.'),
    choose('A close friend offered to collect your keys while you are away. Give a collection time and thank them.',
      'Which closing covers both points naturally?',['Thanks so much. Could you pick them up after six on Friday?','I hereby acknowledge receipt of your proposal.','Thanks again for your help with everything.'],0,
      'ذکر جمعه پس از ساعت شش با قدردانی همراه شده است. جملهٔ آخر لحن مناسبی دارد ولی زمان را حذف می‌کند.'),
    choose('You have explained why you must miss a class. Now ask your tutor for a specific alternative.',
      'Which line completes this request?',['That is why I cannot attend.','I look forward to a solution.','Could I attend the Tuesday evening group instead?'],2,
      'به گزینهٔ جایگزین عملی نیاز داریم. توضیح دوبارهٔ علت یا انتظار عمومی راهکاری پیشنهاد نمی‌دهد.')
  ],'general'),
  topic('argument',6,'پاسخ به همهٔ اجزای سؤال','فعل‌های دستوری سؤال را جدا کن و برای هر یک در طرح مقاله جایی بگذار. بعد دنبال نمونه‌ای با دامنهٔ مناسب بگرد.',
    'دربارهٔ همین موضوع سه جملهٔ انگلیسی بنویس. ادعا، سازوکار و یک مثال مشخص را به هم وصل کن.',[
    choose('Should cities charge drivers to enter busy districts? Discuss both views and give your own opinion.',
      'Which outline addresses all three instructions?',['Two reasons to support charges and a summary','A history of urban traffic and a list of current fees','The congestion argument, the cost to workers and my conditional support'],2,
      'دو دیدگاه و موضع نویسنده هر سه لازم‌اند. دو دلیل هم‌جهت جای پرداختن به دیدگاه دیگر را نمی‌گیرند.'),
    choose('Many rural schools struggle to retain teachers. Why does this happen and what could be done?',
      'Which plan links a remedy to an identified cause?',['Compare two school subjects and evaluate their popularity','Explain housing shortages and assess subsidised rentals for teachers','List low salaries and limited transport, then restate both causes'],1,
      'پاسخ به بخش دوم به اقدامی واقعی نیاز دارد. اجارهٔ یارانه‌ای مستقیماً به مشکل کمبود مسکن مرتبط است.'),
    choose('An essay argues that evening libraries can help shift workers.',
      'Which development explains how?',['A nurse on an early shift can use a quiet desk after dinner when daytime sites are closed.','Libraries have always been important in many countries.','Anyone who studies at night will always earn more.'],0,
      'مثال پرستار ارتباط محدودیت ساعت کار و دسترسی به میز مطالعه را نشان می‌دهد. ادعای درآمد قطعی فراتر از موضوع است.')
  ]),
  topic('cohesion',9,'ارتباط منطقی جمله‌ها','پیش از انتخاب رابط، رابطه را با یک کلمه نام‌گذاری کن. برای هر ضمیر فقط یک مرجع روشن باقی بگذار.',
    'دو جملهٔ تازه دربارهٔ همین موقعیت بنویس. یک بار رابط را حذف کن و بررسی کن رابطه هنوز روشن است یا نه.',[
    choose('The new route is shorter. ___, the steep climb makes the journey slower.',
      'Which connector signals the unexpected contrast?',['However','For instance','As a result'],0,
      'انتظار معمول از مسیر کوتاه‌تر رسیدن سریع‌تر است. شیب این انتظار را نقض می‌کند.'),
    choose('The council told the museum that it would fund the repairs. The council will pay.',
      'Which revision keeps the payer explicit?',['It promised that it would pay.','The council agreed to pay for the museum repairs.','The museum agreed to pay for the council repairs.'],1,
      'تکرار اسم مسئول پرداخت ابهام it را برطرف می‌کند. گزینهٔ آخر نقش طرفین را تغییر می‌دهد.')
  ]),
  topic('precision',11,'دقت واژگان در نوشته','ترکیب طبیعی فعل و اسم و شدت ادعا را کنترل کن. واژهٔ دشوارتر لزوماً معنای دقیق‌تری ندارد.',
    'دو جمله دربارهٔ یک تصمیم روزمره بنویس. یک ترکیب طبیعی با اسم و یک قید برای محدودکردن ادعا به کار ببر.',[
    choose('One small survey found an association between daily walking and sleep duration.',
      'Which description reflects the strength of this evidence?',['Walking guarantees longer sleep.','Sleep duration determines whether everyone walks.','Walking may be associated with sleep duration in this sample.'],2,
      'نمونه کوچک است و جهت علت مشخص نشده. may و in this sample حدود یافته را حفظ می‌کنند.'),
    gap('Public investment could ___ a role in reducing delays.','Complete the standard collocation with ONE WORD.','play',
      'ترکیب متداول play a role است. پس از could شکل پایهٔ فعل را به کار ببر.')
  ]),
  topic('editing',2,'دستور و تطابق در جمله','هستهٔ فاعل و زمان فعل را مشخص کن. عبارت توضیحی میان فاعل و فعل را موقتاً حذف کن.',
    'یک جمله با فاعل مفرد و یک جمله با فاعل جمع دربارهٔ همین موضوع بنویس. در هر کدام فعل اصلی را پیدا کن.',[
    gap('The number of passengers on these routes ___ increased since April.',
      'Complete the present perfect with ONE auxiliary verb.','has',
      'هستهٔ فاعل number است. passengers در عبارت وابسته قرار دارد و فعل را جمع نمی‌کند.'),
    gap('Several studies of the new timetable ___ shown similar results.',
      'Complete the present perfect with ONE auxiliary verb.','have',
      'هستهٔ فاعل studies جمع است. timetable نزدیک‌تر است اما هستهٔ فاعل نیست.')
  ])
];

const speaking=[
  topic('flow',1,'پاسخ مستقیم و بسط طبیعی','برای پاسخ کوتاه، اول نظر یا تجربهٔ خودت را بگو و بعد یک دلیل یا جزئیات بده. لازم نیست مقدمهٔ حفظ‌شده بسازی.',
    'به همان سؤال در ۲۰ تا ۳۰ ثانیه با یک مثال شخصی پاسخ بده. ضبط را گوش کن و محل تغییر ایده را مشخص کن.',[
    choose('Do you like cooking at home?','Which answer is direct and gives a personal reason?',['Cooking is an important part of every culture.','Yes, especially on Fridays, because I can try a new recipe with my brother.','I believe that this is a very interesting question.'],1,
      'پاسخ دوم از همان ابتدا موضع دارد و با زمان و فعالیت خانوادگی ادامه پیدا می‌کند. دو پاسخ دیگر هنوز دربارهٔ تجربهٔ شخصی حرفی نزده‌اند.'),
    choose('Has the way you travel to work changed?','Which reply gives a relevant contrast?',['Trains and buses are forms of transport.','People may work at different hours.','I used to drive, but since May I have taken the train to save money.'],2,
      'گذشته و حال همراه با علت تغییر بیان شده است. دسته‌بندی وسایل نقلیه پاسخی به تغییر شخصی نمی‌دهد.'),
    choose('Should all museums be free?','Which reply makes a claim and acknowledges a practical limit?',['Free entry helps families, but small museums may need a subsidy first.','There is one museum near my old school.','A museum is a building that contains objects.'],0,
      'پاسخ اول اثر دسترسی و محدودیت بودجه را کنار هم قرار می‌دهد. برای گسترش، منبع احتمالی یارانه را توضیح بده.')
  ]),
  topic('paraphrase',7,'عبور از واژهٔ فراموش‌شده','به‌جای توقف طولانی، دستهٔ وسیله و کارکردش را با واژه‌های ساده توضیح بده. بعد به روایت برگرد.',
    '۳۰ ثانیه از یک وسیلهٔ دیگر حرف بزن. نامش را نگو و از شنونده بخواه حدس بزند چیست.',[
    choose('You forget the word “thermostat”.','Which description would help a listener recover the meaning?',['A device that switches heating on or off to keep a room at a chosen temperature','An instrument that only shows the outdoor temperature','A machine that measures wind speed'],0,
      'ویژگی متمایز، تنظیم دما از راه کنترل گرمایش است. فقط نشان دادن دما کارکرد دیگری دارد.'),
    choose('You want to explain “a detour” without using the word.','Which explanation preserves its meaning?',['A card that reduces the fare','A shorter name for a destination','A different route taken to avoid a blocked road'],2,
      'مسیر جایگزین و دلیل استفاده از آن به شنونده کمک می‌کند. تعریف‌های دیگر به هزینه و نام مربوط‌اند.')
  ]),
  topic('timeline',8,'کنترل زمان در روایت','یک نشانهٔ زمانی پیدا کن. رویداد پایان‌یافته را از وضعیتی که تا امروز ادامه دارد جدا کن.',
    'یک خاطرهٔ واقعی را در سه جمله بگو. از گذشته شروع کن و با چیزی که هنوز انجام می‌دهی به پایان برسان.',[
    gap('Last summer, I ___ the night train to the coast.','Use the correct past form of TAKE. Write ONE WORD.','took',
      'last summer بازه‌ای پایان‌یافته است. شکل سادهٔ گذشتهٔ take را به کار ببر.'),
    gap('I have ___ in the same flat since 2021.','Use the correct form of LIVE. Write ONE WORD.','lived',
      'بعد از have برای ساخت حال کامل به قسمت سوم فعل نیاز داریم. since زمان شروع را معرفی می‌کند.')
  ]),
  topic('stress',3,'تکیه برای اصلاح برداشت شنونده','جمله را با دو تکیهٔ متفاوت بگو و هر بار دقت کن شنونده برداشت قبلی‌اش را دربارهٔ کدام بخش عوض می‌کند.',
    'جملهٔ اصلاحی را دوبار ضبط کن. بار دوم تکیه را جابه‌جا کن و از شنونده بپرس فکر می‌کند چه چیزی را اصلاح کرده‌ای.',[
    choose('A friend asks, “Did you order the blue chair?” You ordered the green chair.',
      'In “I ordered the green chair”, which word best corrects the colour?',['ordered','green','chair'],1,
      'در هر دو جمله عمل خرید و نوع وسیله ثابت‌اند. تکیهٔ تقابلی روی رنگ، تفاوت را روشن می‌کند. این تمرین شنیدن تلفظ تو را ارزیابی نمی‌کند.'),
    choose('A colleague says your meeting is on Thursday morning. It is actually on Thursday afternoon.',
      'In “We are meeting on Thursday afternoon”, which word corrects the misunderstanding?',['meeting','Thursday','afternoon'],2,
      'روز ثابت است و فقط بازهٔ زمانی عوض می‌شود. این انتخاب تشخیص محل تکیه است. تلفظ را با شنونده بررسی کن.')
  ])
];

export const drills=[...listening,...reading,...writing,...speaking];
for(const [skill,group] of Object.entries({listening,reading,writing,speaking})){
  for(const item of group) item.skill=skill;
}
