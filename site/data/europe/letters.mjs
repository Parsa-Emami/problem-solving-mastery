const latin='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const samples={
  nl:['الفبای هلندی','Noor, IJssel, Daan','N, O, O, R. I, J, S, S, E, L. D, A, A, N.',
    'Noor با دو o و Daan با دو a نوشته می‌شود. در نام IJssel هر دو حرف آغازین بزرگ‌اند. ij و y را روی کاغذ جدا نگه دار. نام حرف j را با صدای آغاز ja مقایسه کن.',
    'Hoe spel je dat? Kunt u dat opschrijven?','چطور هجی می‌کنی؟ می‌توانید آن را بنویسید؟','https://www.busuu.com/en/dutch/alphabet'],
  sv:['الفبای سوئدی','Åsa, Ängelholm, Örebro','Å, S, A. Ä, N, G, E, L, H, O, L, M. Ö, R, E, B, R, O.',
    'بعد از Z سه حرف مستقل به ترتیب Å، Ä و Ö آمده‌اند. برای نوشتن Åsa حلقه را نگه دار. یک بار Örebro را از روی متن و بار دیگر از روی صدا بنویس.',
    'Hur stavas det? Kan du skriva det?','املایش چیست؟ می‌توانی آن را بنویسی؟','https://www.clozemaster.com/blog/swedish-alphabet/'],
  fr:['الفبای فرانسوی','Éva, Lille, Zoé','E accent aigu, V, A. L, I, deux L, E. Z, O, E accent aigu.',
    'در Éva نشانهٔ روی E را با عبارت accent aigu مشخص کن. در Lille دو l پشت سر هم را در وسط کلمه بشمار. é را با è و ç را با c در نوشتار مقایسه کن.',
    'Comment ça s’écrit ? Vous pouvez l’épeler ?','چطور نوشته می‌شود؟ می‌توانید هجی کنید؟','https://apprendre.tv5monde.com/fr/aides/prononciation-comment-prononcer-lalphabet'],
  de:['الفبای آلمانی','Jörg, Köln, Müller','J, Ö, R, G. K, Ö, L, N. M, Ü, L, L, E, R.',
    'در Köln شکل ö و در Müller شکل ü را نگه دار. در نشانی Straße حرف ß را پیدا کن. صدای آغاز ja را با نام حرف J مقایسه کن.',
    'Wie schreibt man das? Können Sie das buchstabieren?','چطور نوشته می‌شود؟ می‌توانید هجی کنید؟','https://deutsch.info/grammar/phonetics'],
  nb:['الفبای نروژی','Åse, Sætre, Bodø','Å, S, E. S, Æ, T, R, E. B, O, D, Ø.',
    'سه حرف پس از Z به ترتیب Æ، Ø و Å هستند. در Bodø آخرین واکه را با Ø بنویس. برای کنترل جای حرف‌ها Åse و Sætre را یک‌بار جدا و یک‌بار پیوسته بنویس.',
    'Hvordan staves det? Kan du skrive det ned?','املایش چیست؟ می‌توانی آن را بنویسی؟','https://www.ntnu.edu/nowin/1/pronunciation'],
};
export const starters=Object.fromEntries(Object.entries(samples).map(([id,[name,names,spelling,hint,ask,meaning,source]])=>{
  const letters=Array.from(latin+({sv:'ÅÄÖ',nb:'ÆØÅ'}[id]??''));
  return [id,{name,names,spelling,hint,ask,meaning,source,
    alphabet:letters.map(x=>x+' '+x.toLowerCase()).join('   ·   '),
    audio:letters.join(', ')+'.',extra:({fr:'é è ê ë à â î ï ô ù û ü ç œ',de:'Ä ä · Ö ö · Ü ü · ß',nl:'ij · IJ · ei · ui · oe · eu'}[id]??''),
  }];
}));
export const dictation='ابتدا حروف بزرگ و کوچک را جفت کن. برای هر گروه پنج‌حرفی، صدا را بشنو، تکرار کن، متن را بپوشان و دوباره بنویس. صدای مصنوعی گاهی حرف تنها را مثل کلمه می‌خواند. تلفظ را با منبع آموزشی یا گوینده کنترل کن. سه نام را از هجی بنویس، با کلید مقایسه کن و فردا سه نام تازه را از یک نفر بپرس. اگر اشتباه شد فقط همان بخش را دوباره هجی کن.';

// The last reply makes this a two-person exchange. Switch roles on the next pass.
export const greetings={
  nl:['Goedemorgen!','Ik heet Noor.','Hoe heet jij?','Ik heet Sam.','Leuk je te ontmoeten!'],
  sv:['God morgon!','Jag heter Liv.','Vad heter du?','Jag heter Sam.','Trevligt att träffas!'],
  fr:['Bonjour !','Je m’appelle Inès.','Et vous, comment vous appelez-vous ?','Je m’appelle Sam.','Enchantée de vous rencontrer !'],
  de:['Guten Morgen!','Ich heiße Lea.','Wie heißen Sie?','Ich heiße Sam.','Schön, Sie kennenzulernen!'],
  nb:['God morgen!','Jeg heter Liv.','Hva heter du?','Jeg heter Sam.','Hyggelig å møte deg!'],
};
export const firstDay={
  intro:'A0-01 · بیست واژه و عبارت، پنج جمله و ده سؤال',
  how:'صبح بخیر، اسم من … است، نام شما چیست، من سام هستم، از آشنایی خوش‌وقتم. یک بار گوش کن. پنج جمله را یکی‌یکی تکرار کن. نفر اول سه جملهٔ نخست و جملهٔ آخر را می‌گوید. نقش‌ها و اسم‌ها را عوض کن. واژه‌ها را در چهار گروه پنج‌تایی بخوان و سپس فهرست را ببند.',
  quiz:'هر ده پاسخ را از حافظه بنویس. املای عبارت‌های همین درس سنجیده می‌شود. معادل دیگری هم ممکن است درست باشد. فردا ابتدا کارت‌های خطادار و بعد درخواست تکرار در واحد ۲ را تمرین کن.',
  indexes:[1,3,4,7,11,12,14,16,18,20],
};
