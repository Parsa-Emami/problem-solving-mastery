import nl from './nl.mjs';
import sv from './sv.mjs';
import fr from './fr.mjs';
import de from './de.mjs';
import nb from './nb.mjs';

export const languages={
  nl:{name:'هلندی',native:'Nederlands',locale:'nl-NL',lessons:nl,region:'هلند، فلاندر و بروکسل',
    sound:'از صدا به املا برو. در man و maan به تفاوت a و aa گوش کن. در huis و tuin واکهٔ ui را از گوینده تقلید کن. در groot و goed شدت g بسته به گوینده فرق می‌کند. صدای گفتاری و نوشتار استاندارد را از هم جدا نگه دار.',
    input:['NT2 TaalMenu · afspraak','https://nt2taalmenu.nl/nt2-a1-luisteren-afspraak/'],
    model:['Staatsexamen Nt2 · Programma II (B2)','https://www.staatsexamensnt2.nl/voorbereiden/hoe-ziet-het-examen-eruit'],
    more:['NedBox · Vlaanderen','https://www.nedbox.be/'],
    path:['اسم را با de یا het و جمع ثبت کن. اعداد ۰ تا ۱۰۰ را از روی قیمت بشنو و تلفظ کن.','حال، وارونگی در سؤال، geen و niet، زمان، ضمایر و فعل‌های وجهی را با یک روز عادی تمرین کن.','فعل‌های جداشدنی، صفات، er، نقل گذشته با hebben و zijn و ترتیب دو فعل را در پیام صاحبخانه بساز.','ترتیب بند فرعی، رابطهٔ die و dat، علت و نتیجه و نقل غیرمستقیم را در یک یادداشت جلسه کنترل کن.','مجهول، شرط‌های mits و tenzij، قیدهای ضمیری و تغییر لحن را در یک پیشنهاد مستدل و بازنویسی غیرتخصصی نشان بده.']},
  sv:{name:'سوئدی',native:'Svenska',locale:'sv-SE',lessons:sv,region:'سوئد',
    sound:'å و ä و ö را از روی نام شهرها تشخیص بده. برای فرق طول واکه به glas و glass گوش کن. در شروع، تکیهٔ واژه و طول واکه را تقلید کن. صدای sj در گویش‌ها یکسان نیست. یک گویندهٔ ثابت را الگو بگیر و بعد گوینده را عوض کن.',
    input:['Hej svenska','https://www.informationsverige.se/en/jag-ar-asylsokande/lar-dig-svenska/ova-svenska-med-hej-svenska.html'],
    more:['Klartext · Sveriges Radio','https://www.sverigesradio.se/klartext'],
    model:['Swedex · A2/B1 & B2/C1','https://www.folkuniversitetet.se/mer-om-sprak/sprakexamina-och-sprakprov/swedex-swedish-examinations/modelltest/'],
    path:['اعداد، صدای واکه‌ها و ضمایر را با نام و ساعت تمرین کن.','هر اسم را با en یا ett، جمع و شکل معین بگو. در سه سؤال، ترتیب فعل و قید را تغییر بده.','تطابق صفت، افعال کمکی، preteritum و perfekt و تفاوت sin و hans را در روایت کوتاه تمرین کن.','جای inte در بند اصلی و وابسته، نقل قول و فعل‌های عبارتی را با خلاصهٔ مصاحبهٔ رادیویی بسنج.','مجهول با s، شرط، سبک رسمی، پیوستگی متن و لحن مخالف را در یک گزارش و مناظره تمرین کن.']},
  fr:{name:'فرانسوی',native:'Français',locale:'fr-BE',lessons:fr,region:'والونی فرانسوی‌زبان و بروکسل',
    sound:'rue و roue را برای u و ou و سپس bon، banc و bain را برای واکه‌های خیشومی مقایسه کن. در vous avez به پیوند z گوش کن. در حروف آخر واژه از روی املا حدس نزن. برای بلژیک عدد شنیده‌شده را دوباره به رقم بگو.',
    input:['TV5MONDE · Première classe','https://apprendre.tv5monde.com/fr/exercices/premiere-classe'],
    more:['TV5MONDE · A1–B2','https://apprendre.tv5monde.com/fr'],
    model:['DELF B2 · tout public','https://www.france-education-international.fr/en/diplome/delf-tout-public/niveau-b2'],
    path:['هجی، جنس اسم و تمایز tu و vous را در دو معرفی ضبط کن.','être، avoir، افعال er، پرسش، نفی، ساعت و حرف تعریف معین و نامعین را در خرید تمرین کن.','مقدار با du و de la، توافق صفت، گذشتهٔ نقلی، آیندهٔ نزدیک و ضمایر مفعولی را در تغییر نوبت بساز.','روایت با imparfait و passé composé، ضمایر y و en، شرط و نقل غیرمستقیم را در گزارش کار کنترل کن.','وجه التزامی، شرط فرضی، امتیازدهی و رد استدلال، ساخت مجهول و تفاوت نامهٔ رسمی و گفتار را تمرین کن.']},
  de:{name:'آلمانی',native:'Deutsch',locale:'de-DE',lessons:de,region:'جامعهٔ آلمانی‌زبان شرق بلژیک',
    sound:'با schön و schon، Tür و Tier و ich و ach تمرین تمایز کن. ei در mein و ie در mein Lieblingslied را بشنو. در واژه‌های مرکب ابتدا اجزا را جدا کن و سپس کل واژه را با تکیهٔ طبیعی بگو.',
    input:['Goethe · Deutsch üben','https://www.goethe.de/prj/dlp/de/unterrichtsmaterial/deutsch_ueben_mit_vergnuegen'],
    model:['Goethe-Zertifikat B2 · training','https://www.goethe.de/ins/gb/en/spr/prf/ueb/pb2.html'],
    path:['نام، هجی، رسمیت و اعداد وارونه مثل einundzwanzig را تمرین کن.','اسم با جنس و جمع، حالت فاعلی و مفعولی، فعل دوم، نفی و فعل وجهی را در خرید نشان بده.','داتیو و جهت، فعل جداشدنی، گذشتهٔ نقلی و صفت تفضیلی را در پیدا کردن خانه به کار ببر.','بند وابسته با weil و dass و wenn، صرف صفت، ضمایر موصولی و روایت گذشته را بازبینی کن.','تفاوت نقل و فرض در دو صورت Konjunktiv، مجهول، مصدر با zu و لحن اداری را در یادداشت مکتوب نشان بده.']},
  nb:{name:'نروژی بوکمول',native:'Norsk · Bokmål',locale:'nb-NO',lessons:nb,region:'مسیر اختیاری نروژ',
    sound:'بوکمول معیار نوشتاری است. æ و ø و å را با lærer و øst و gå تمرین کن. در tak و takk به طول واکه دقت کن. ابتدا با یک گوینده و سپس دو گویش مختلف همان پیام را بشنو.',
    input:['NTNU · Norwegian on the Web','https://www.ntnu.edu/now/'],
    more:['HK-dir · listening','https://prove.hkdir.no/en/norwegian-language-test-a1-b2/practice-for-test-norwegian-language-a1-b2/practise-for-the-listening-test'],
    model:['Norskprøven · A1–B2','https://prove.hkdir.no/en/norwegian-language-test-a1-b2/practice-for-test-norwegian-language-a1-b2'],
    path:['حر‌وف ویژه، هجی، روزها و اعداد را به گوش تشخیص بده.','en و ei و et، پسوند معین، جای فعل و قید و مصدری با یا بدون å را تمرین کن.','مالکیت، مجهول مقدماتی، گذشتهٔ ساده و نقلی و مقایسهٔ دو آگهی را تمرین کن.','جای ikke در بند وابسته، نقل، جمله‌های موصولی و زمان قبل از گذشته را در گزارش کنترل کن.','استدلال، فرض، مجهول، عبارت‌های ثابت و خلاصهٔ بی‌طرفانهٔ دو گویش را با بازخورد مستقل بسنج.']},
};
export const flemish=[
  ['Pre-A1','Goeiedag, mag ik uw naam?','در باجه با u شروع کن. یک سلام محاوره‌ای و سپس شکل نوشتاری رسمی Goedendag را امتحان کن.'],
  ['A1','Kan ik met mijn bankkaart betalen?','در بلژیک bankkaart و در هلند bankpas یا pinpas را تشخیص بده. درخواست یکسان را با دو گوینده تمرین کن.'],
  ['A2','Kan het in de voormiddag? Bedoelt u om tien uur?','در کاربرد رایج بلژیکی حدود ۹ تا ۱۲ و در کاربرد هلندی حدود ۱۲ تا ۱۴ است. یک هم‌تمرین زمان را نامشخص بخواند. بپرس «Hoe laat precies?» و فقط پس از پاسخ، ساعت را بازگو کن. کلید نمونهٔ بالا «Om tien uur» است. بار دوم «Om één uur ’s middags» را بشنو و ساعت ۱۳ را ثبت کن.'],
  ['B1','Ik bel u straks terug. Op welk gsm-nummer kan ik u bereiken?','در مکالمهٔ فلاندری gsm را تشخیص بده و با mobiel بازگو کن. بعد یک پیام رسمی با زمان مشخص بنویس.'],
  ['B2','U stelde een proefperiode voor. Welke criteria bepalen of we doorgaan?','یک گزارش NedBox را برای همکار هلندی بازگو کن. سه تفاوت در تلفظ و انتخاب واژه را با شاهد زمانی ثبت کن و به نقد او پاسخ بده. در نوشتار از استاندارد استفاده کن.'],
];
export const method=[
  ['Vlaanderen · voormiddag / namiddag','https://www.vlaanderen.be/team-taaladvies/taaladviezen/voormiddag-namiddag-middag'],
  ['CEFR · Companion Volume','https://rm.coe.int/common-european-frameworkof-reference-for-languages-learning-teaching/16809ea0d4'],
  ['Kim & Webb · Spaced practice','https://onlinelibrary.wiley.com/doi/abs/10.1111/lang.12479'],
  ['Lyster & Saito · Oral feedback','https://www.cambridge.org/core/journals/studies-in-second-language-acquisition/article/abs/oral-feedback-in-classroom-sla/4999EE1C8379B2BF026B148EAF373CA1'],
];
