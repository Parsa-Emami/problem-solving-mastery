import {inventory} from './pronunciation-alignment.mjs';

// One broad phonetic rendering for alignment. Other pronunciations can be valid.
// Slashes delimit the reference words. Each cue is an exercise, never an error diagnosis.
const prompts=[
  ['The train leaves the station at seven.',
    'DH AH/T R EY N/L IY V Z/DH AH/S T EY SH AH N/AE T/S EH V AH N',
    'عبارت leaves the station را آهسته و بعد پیوسته بگو. به صدای آخر leaves و شروع the گوش بده.'],
  ['Three friends walked across the bridge together.',
    'TH R IY/F R EH N D Z/W AO K T/AH K R AO S/DH AH/B R IH JH/T AH G EH DH ER',
    'در three و together به تفاوت دو صدای th گوش بده. در three هوا از بین زبان و دندان‌ها رد می‌شود و در together حنجره هم می‌لرزد.'],
  ['Please bring a glass of cold water.',
    'P L IY Z/B R IH NG/AH/G L AE S/AH V/K OW L D/W AO T ER',
    'یک بار glass of را به‌تنهایی و بار دوم در کل جمله بگو. بین دو واژه مکث اضافه نگذار.'],
  ['We booked a quiet room near the library.',
    'W IY/B UH K T/AH/K W AY AH T/R UW M/N IH R/DH AH/L AY B R EH R IY',
    'واژهٔ quiet را در دو هجا با تکیه روی هجای اول بگو. سپس عبارت a quiet room را دوباره ضبط کن.'],
  ['My brother works in a small village.',
    'M AY/B R AH DH ER/W ER K S/IH N/AH/S M AO L/V IH L IH JH',
    'برای تمرین پایان واژه، اول works و بعد works in را ضبط کن. به شنیده شدن خوشهٔ پایانی ks گوش بده.'],
  ['She wrote the shopping list before breakfast.',
    'SH IY/R OW T/DH AH/SH AA P IH NG/L IH S T/B IH F AO R/B R EH K F AH S T',
    'ابتدا shopping list را بگو. سپس در جمله به تفاوت شروع shopping و پایان list گوش بده.'],
  ['Our first meeting starts at nine tomorrow.',
    'AW ER/F ER S T/M IY T IH NG/S T AA R T S/AE T/N AY N/T AH M AA R OW',
    'عبارت starts at را پیوسته بخوان و به شروع و پایان starts گوش بده. برای تمرین زمان، واژهٔ nine را کمی برجسته کن.'],
  ['Can you open the window for a minute?',
    'K AE N/Y UW/OW P AH N/DH AH/W IH N D OW/F AO R/AH/M IH N AH T',
    'واژه‌های open و window را با تکیه روی هجای اول تمرین کن. سپس سؤال را با لحن طبیعی خودت بپرس.'],
  ['They finished the project before the weekend.',
    'DH EY/F IH N IH SH T/DH AH/P R AA JH EH K T/B IH F AO R/DH AH/W IY K EH N D',
    'روی finished تمرکز کن. پایان ed در این واژه صدای t دارد و یک هجای جدا نمی‌سازد. آن را در finished the project تکرار کن.'],
  ['I found a blue jacket on the beach.',
    'AY/F AW N D/AH/B L UW/JH AE K AH T/AA N/DH AH/B IY CH',
    'یک بار blue را برجسته کن و بار دوم beach را. هر دو ضبط را گوش بده و تغییر تأکید جمله را مقایسه کن.'],
  // Two references adapted from speechocean762 by Zhang et al. (2021).
  // https://openslr.org/101/ · https://creativecommons.org/licenses/by/4.0/
  ['I want to buy a new computer.',
    'AY/W AH N T/T UW/B AY/AH/N Y UW/K AH M P Y UW T ER',
    'روی هجای دوم computer تکیه بگذار. یک بار new computer را جدا بگو و بار دیگر در متن جمله بخوان.'],
  ['What is the best month of the year?',
    'W AH T/IH Z/DH AH/B EH S T/M AH N TH/AH V/DH AH/Y IH AH',
    'اول month و بعد month of را تمرین کن. هنگام پیوند دو واژه به عبور هوا در صدای آخر month گوش بده.']
];

export const pronunciationPrompts=Object.freeze(prompts.map(([text])=>text));
export const references=new Map(prompts.map(([text,sequence,cue])=>{
  const words=sequence.split('/').map(word=>word.split(' ').map(phone=>inventory.indexOf(phone)+1));
  return [text,{words,cue}];
}));
