// These are local decision exercises. Data, thresholds and policies are fictional.
// Expected answers are written independently of the reference functions.
const flag = x => typeof x === 'boolean';
const count = x => Number.isSafeInteger(x) && x >= 0;
const positive = x => count(x) && x > 0;
const oneOf = (...values) => x => values.includes(x);
const nullable = check => x => x === null || check(x);
const shape = schema => input => input !== null && typeof input === 'object' && !Array.isArray(input)
  && Object.keys(input).length === Object.keys(schema).length
  && Object.entries(schema).every(([key, check]) => Object.hasOwn(input, key) && check(input[key]));
const record = (input, expected, reason) => ({input, expected, reason});

function exercise(title, task, sample, schema, decide, examples) {
  const valid = shape(schema);
  return {
    title,
    task: task + ' فقط کلیدهای نمونه را بپذیر. کلید اضافه، دادهٔ ناقص یا نوع و مقدار خارج از قرارداد، پاسخ invalid دارد. اعداد باید صحیح و در محدودهٔ امن جاوااسکریپت باشند.',
    sample,
    cases: examples.map(([changes, expected, reason]) => record({...sample, ...changes}, expected, reason)),
    run: input => valid(input) ? decide(input) : 'invalid',
  };
}

const email = exercise(
  'مهلت بررسی یک رسید',
  'وضعیت اسکن scan یکی از hold، clear و pending است. matched نشانگر منطقی تطبیق فرستنده و seconds زمان سپری‌شده از دریافت، به ثانیه و نامنفی است. رأی hold همیشه quarantine است. مغایرت فرستنده یا گذشت بیش از ۱۲۰ ثانیه به review می‌رود. در بقیهٔ موارد، clear یعنی deliver. برای pending پیش از ثانیهٔ ۱۲۰ پاسخ wait و در خود ثانیهٔ ۱۲۰ پاسخ review است.',
  {scan:'pending', matched:true, seconds:90},
  {scan:oneOf('hold','clear','pending'), matched:flag, seconds:count},
  ({scan, matched, seconds}) => {
    if (scan === 'hold') return 'quarantine';
    if (!matched || seconds > 120) return 'review';
    if (scan === 'clear') return 'deliver';
    return seconds === 120 ? 'review' : 'wait';
  },
  [
    [{}, 'wait', 'نتیجه هنوز نرسیده و ۳۰ ثانیه فرصت باقی است.'],
    [{seconds:119}, 'wait', 'مهلت در آخرین ثانیه هنوز تمام نشده است.'],
    [{seconds:120}, 'review', 'با پایان مهلت، رسید بلاتکلیف باید بررسی شود.'],
    [{scan:'clear', seconds:120}, 'deliver', 'رأی معتبر در خود مرز مهلت پذیرفته می‌شود.'],
    [{scan:'clear', seconds:121}, 'review', 'رأی دیررس پروندهٔ ارجاع‌شده را خودکار نمی‌بندد.'],
    [{scan:'clear', matched:false}, 'review', 'نتیجهٔ اسکن جای تطبیق فرستنده را نمی‌گیرد.'],
    [{scan:'clear', seconds:0}, 'deliver', 'رأی فوری نیازی به انتظار ندارد.'],
    [{scan:'hold', matched:false, seconds:180}, 'quarantine', 'رأی قطعی قرنطینه بر سایر شروط مقدم است.'],
    [{scan:'hold'}, 'quarantine', 'انتظار فقط به وضعیت معوق مربوط است.'],
    [{seconds:-1}, 'invalid', 'زمان سپری‌شده منفی نیست.'],
    [{matched:'false'}, 'invalid', 'رشتهٔ متنی مقدار منطقی نیست.'],
    [{scan:'unseen'}, 'invalid', 'وضعیت ناشناخته در قرارداد تعریف نشده است.'],
  ],
);

const checkVersion = nullable(count);
const release = exercise(
  'شواهد انتشار کدام نسخه معتبرند؟',
  'version شمارهٔ مثبت نسخه است. برای هر بررسی ایستا، وابستگی و پویا در sast و sca و dast، عدد مثبت نسخهٔ موفق، صفر شکست و null نبود شاهد است. سه نشانگر منطقی scoped و approved و incident به‌ترتیب محدودهٔ درست نقش، تأیید انتشار و وجود رخداد باز هستند. به ترتیب اولویت، نقش خارج از محدوده یا نبود تأیید یعنی deny، رخداد باز یعنی hold، هر شاهد نامنطبق با نسخه یعنی recheck و در غیر این صورت release.',
  {version:7, sast:7, sca:7, dast:7, scoped:true, approved:true, incident:false},
  {version:positive, sast:checkVersion, sca:checkVersion, dast:checkVersion, scoped:flag, approved:flag, incident:flag},
  ({version, sast, sca, dast, scoped, approved, incident}) => {
    if (!scoped || !approved) return 'deny';
    if (incident) return 'hold';
    return [sast, sca, dast].every(n => n === version) ? 'release' : 'recheck';
  },
  [
    [{}, 'release', 'همهٔ شواهد به نسخهٔ درخواستی مربوط‌اند.'],
    [{version:1, sast:1, sca:1, dast:1}, 'release', 'کوچک‌ترین شمارهٔ مثبت نیز معتبر است.'],
    [{scoped:false}, 'deny', 'مجوز بیش از حد گسترده پذیرفته نیست.'],
    [{approved:false, incident:true}, 'deny', 'تأیید انتشار پیش از وضعیت رخداد بررسی می‌شود.'],
    [{incident:true, sca:null}, 'hold', 'رخداد باز بر درخواست بازسنجی مقدم است.'],
    [{sast:6}, 'recheck', 'نتیجهٔ نسخهٔ قبلی برای این انتشار کافی نیست.'],
    [{sca:0}, 'recheck', 'شکست بررسی وابستگی نیازمند رسیدگی است.'],
    [{dast:null}, 'recheck', 'شاهد آزمون پویا موجود نیست.'],
    [{dast:8}, 'recheck', 'شاهد نسخهٔ جدیدتر نیز به این نسخه تعلق ندارد.'],
    [{version:0}, 'invalid', 'صفر شمارهٔ انتشار نیست.'],
    [{sca:-2}, 'invalid', 'عدد منفی کد معتبر نتیجه نیست.'],
    [{approved:1}, 'invalid', 'تأیید باید مقدار منطقی صریح داشته باشد.'],
  ],
);

const review = exercise(
  'مرز اختیار دستیار بازبینی',
  'actor یکی از agent یا reviewer است. action یکی از read، draft، rate، publish یا merge است. head نسخهٔ مثبت تغییر و signed نسخهٔ مثبت دارای تأیید انسانی یا null است. evidence مقدار منطقی وجود شاهد است. خواندن و پیش‌نویس برای هر دو نقش allow است. سه عمل دیگر برای عامل همیشه deny هستند. برای بازبین انسانی این سه عمل بدون شاهد به inspect می‌روند. با شاهد، تعیین شدت مجاز است. انتشار و ادغام علاوه بر شاهد به تأیید همین نسخه نیاز دارند و بدون آن پاسخ resign است. هر مجوز موفق allow است.',
  {actor:'agent', action:'publish', head:3, signed:3, evidence:true},
  {actor:oneOf('agent','reviewer'), action:oneOf('read','draft','rate','publish','merge'), head:positive,
    signed:nullable(positive), evidence:flag},
  ({actor, action, head, signed, evidence}) => {
    if (action === 'read' || action === 'draft') return 'allow';
    if (actor === 'agent') return 'deny';
    if (!evidence) return 'inspect';
    return action === 'rate' || signed === head ? 'allow' : 'resign';
  },
  [
    [{}, 'deny', 'تأیید انسان به دستیار اختیار انتشار نمی‌دهد.'],
    [{action:'read', signed:null, evidence:false}, 'allow', 'خواندن خلاصه پیش از تصمیم انسانی ممکن است.'],
    [{action:'draft'}, 'allow', 'نوشتن پیش‌نویس در محدودهٔ عامل است.'],
    [{action:'rate'}, 'deny', 'شدت نهایی را انسان تعیین می‌کند.'],
    [{action:'merge', evidence:false}, 'deny', 'ممنوعیت ادغام برای عامل همیشه برقرار است.'],
    [{actor:'reviewer', action:'rate', signed:null}, 'allow', 'بازبین با وجود شاهد می‌تواند شدت را تعیین کند.'],
    [{actor:'reviewer', action:'merge', evidence:false}, 'inspect', 'بازبین پیش از اقدام به شاهد نیاز دارد.'],
    [{actor:'reviewer', signed:2}, 'resign', 'تأیید قبلی به تغییر تازه تعمیم ندارد.'],
    [{actor:'reviewer', action:'merge', signed:null}, 'resign', 'نبود تأیید با نبود مدرک فرق دارد.'],
    [{actor:'reviewer', action:'merge'}, 'allow', 'بازبین برای همین نسخه شاهد و تأیید دارد.'],
    [{actor:'owner'}, 'invalid', 'نقش در صورت تمرین تعریف نشده است.'],
    [{head:1.5}, 'invalid', 'شناسهٔ نسخهٔ کسری پذیرفته نمی‌شود.'],
  ],
);

const transfer = shape({tenant:positive, key:positive, amount:positive});
const history = rows => Array.isArray(rows) && rows.length <= 100 && rows.every(transfer);
const ledger = exercise(
  'انتقال تازه، تکراری یا متعارض؟',
  'request یک انتقال و ledger آرایهٔ حداکثر ۱۰۰ انتقال قبلی است. هر انتقال فقط سه عدد مثبت دارد. tenant شناسهٔ مشتری، key کلید درخواست و amount مبلغ صحیح است. در دفتر فقط ردیف‌های همان مشتری و همان کلید را در نظر بگیر. اگر حتی یک مبلغ متفاوت وجود دارد conflict بده. اگر تطابق وجود دارد و همهٔ مبلغ‌ها برابرند replay بده. بدون تطابق پاسخ create است. پیش از تصمیم همهٔ ردیف‌ها را اعتبارسنجی کن.',
  {request:{tenant:1, key:9, amount:25}, ledger:[{tenant:1, key:9, amount:25}]},
  {request:transfer, ledger:history},
  ({request, ledger}) => {
    const matches = ledger.filter(row => row.tenant === request.tenant && row.key === request.key);
    if (matches.some(row => row.amount !== request.amount)) return 'conflict';
    return matches.length ? 'replay' : 'create';
  },
  [
    [{}, 'replay', 'تکرار درخواست یکسان اثر مالی تازه ندارد.'],
    [{ledger:[]}, 'create', 'دفتر خالی است.'],
    [{request:{tenant:2, key:9, amount:25}}, 'create', 'دو مشتری می‌توانند کلید عددی یکسان داشته باشند.'],
    [{request:{tenant:1, key:8, amount:25}}, 'create', 'مبلغ یکسان به‌تنهایی تکرار نیست.'],
    [{request:{tenant:1, key:9, amount:30}}, 'conflict', 'کلید قبلی نمی‌تواند مبلغ دیگری ثبت کند.'],
    [{ledger:[{tenant:1, key:9, amount:25},{tenant:1, key:9, amount:26}]}, 'conflict', 'تطابق اول نباید ناسازگاری بعدی را پنهان کند.'],
    [{ledger:[{tenant:2, key:9, amount:2},{tenant:1, key:9, amount:25}]}, 'replay', 'ردیف سازمان دیگر به تصمیم مربوط نیست.'],
    [{ledger:[{tenant:1, key:9, amount:25},{tenant:1, key:9, amount:25}]}, 'replay', 'دو ثبت همسان نیز مجوز انتقال تازه نیستند.'],
    [{ledger:[{tenant:1, key:9, amount:25},null]}, 'invalid', 'دفتر ناقص حتی با تطابق اولیه قابل‌پذیرش نیست.'],
    [{request:{tenant:1, key:9, amount:0}}, 'invalid', 'انتقال صفر خارج از قرارداد است.'],
    [{request:{tenant:1, key:'9', amount:25}}, 'invalid', 'کلید متنی قابل تبدیل خودکار نیست.'],
    [{ledger:{}}, 'invalid', 'دفتر باید آرایه باشد.'],
  ],
);

const ranking = exercise(
  'صف بررسی در زمان اختلال مدل',
  'grant یکی از allow یا deny یا null برای مجوز نامعلوم است. score امتیاز صحیح ۰ تا ۱۰۰ یا null هنگام قطع مدل است. age سن رویداد به دقیقه و نامنفی و queued نشانگر منطقی وجود در صف است. به ترتیب، هر مجوز غیر از allow یعنی deny، پروندهٔ از پیش صف‌شده یعنی duplicate، سن ۱۵ دقیقه یا بیشتر یعنی urgent، امتیاز غایب یعنی deferred، امتیاز ۸۰ یا بالاتر یعنی urgent و بقیه routine. این تصمیم فقط اولویت صف را تعیین می‌کند.',
  {grant:'allow', score:null, age:4, queued:false},
  {grant:oneOf('allow','deny',null), score:nullable(x => count(x) && x <= 100), age:count, queued:flag},
  ({grant, score, age, queued}) => {
    if (grant !== 'allow') return 'deny';
    if (queued) return 'duplicate';
    if (age >= 15) return 'urgent';
    if (score === null) return 'deferred';
    return score >= 80 ? 'urgent' : 'routine';
  },
  [
    [{}, 'deferred', 'پرونده در انتظار پردازش با مدل باقی می‌ماند.'],
    [{grant:null, score:0}, 'deny', 'امتیاز پایین جای مدرک مجوز را نمی‌گیرد.'],
    [{grant:'deny', age:20, queued:true}, 'deny', 'کنترل مجوز به صف وابسته نیست.'],
    [{age:15}, 'urgent', 'در مرز مهلت، حتی بدون مدل پرونده به بررسی فوری می‌رود.'],
    [{age:14, score:79}, 'routine', 'هنوز هیچ‌کدام از دو آستانه نرسیده است.'],
    [{score:80}, 'urgent', 'خود آستانه نیز فوری است.'],
    [{score:100, queued:true}, 'duplicate', 'امتیاز بالا پروندهٔ موجود را تکرار نمی‌کند.'],
    [{age:16, score:0}, 'urgent', 'سن زیاد با امتیاز پایین نادیده گرفته نمی‌شود.'],
    [{score:0}, 'routine', 'امتیاز صفر دادهٔ معتبر است.'],
    [{score:101}, 'invalid', 'این امتیاز خارج از بازه است.'],
    [{score:-1}, 'invalid', 'قطع مدل با مقدار تهی مشخص می‌شود.'],
    [{grant:'unknown'}, 'invalid', 'برای مجوز نامعلوم باید مقدار تهی داد.'],
  ],
);

const system = oneOf('ACF2','RACF');
const recertify = exercise(
  'بازیابی یک مجوز پس از بازبینی فصلی',
  'source و target نام دفتر مبدأ و مقصد و هر یک ACF2 یا RACF است. resource یکی از TSO، JCL، DB2 و IMS است. active نشانگر منطقی عضویت جاری، approved تأیید منطقی مالک یا null و day و expires شمارهٔ نامنفی روز جاری و نخستین روز انقضا هستند. به ترتیب، اختلاف دفتر یعنی isolate، خروج از تیم یا رسیدن به انقضا یا رد صریح مالک یعنی revoke، نبود تأیید یعنی suspend و در بقیهٔ موارد retain. این مدل فقط برای دادهٔ ساختگی تمرین است.',
  {source:'RACF', target:'RACF', resource:'TSO', active:true, approved:true, day:29, expires:30},
  {source:system, target:system, resource:oneOf('TSO','JCL','DB2','IMS'), active:flag,
    approved:nullable(flag), day:count, expires:count},
  ({source, target, active, approved, day, expires}) => {
    if (source !== target) return 'isolate';
    if (!active || day >= expires || approved === false) return 'revoke';
    return approved === null ? 'suspend' : 'retain';
  },
  [
    [{}, 'retain', 'مجوز تا پایان روز پیش از انقضا معتبر است.'],
    [{source:'ACF2'}, 'isolate', 'حساب هم‌نام در دفتر دیگر مستقل است.'],
    [{target:'ACF2', active:false}, 'isolate', 'ابتدا باید دفتر صحیح مشخص شود.'],
    [{day:30}, 'revoke', 'روز انقضا داخل دورهٔ اعتبار نیست.'],
    [{day:31, approved:null}, 'revoke', 'انقضای قطعی بر نبود شاهد مقدم است.'],
    [{resource:'JCL', approved:null}, 'suspend', 'انتظار برای تأیید مالک با مجوز فعال متفاوت است.'],
    [{resource:'DB2', approved:false}, 'revoke', 'رد صریح مالک به لغو می‌انجامد.'],
    [{resource:'IMS', active:false}, 'revoke', 'نسخهٔ پشتیبان نباید عضویت سابق را برگرداند.'],
    [{source:'ACF2', target:'ACF2', day:0}, 'retain', 'یک دفتر همسان و روز صفر معتبر است.'],
    [{resource:'other'}, 'invalid', 'نوع منبع در دامنهٔ تمرین نیست.'],
    [{approved:'yes'}, 'invalid', 'تأیید مالک با رشته قابل اثبات نیست.'],
    [{expires:-1}, 'invalid', 'شمارهٔ روز منفی معتبر نیست.'],
  ],
);

const price = n => positive(n) && n <= 1_000_000;
const refund = exercise(
  'تسویهٔ دو قلم با تخفیف مشترک',
  'first و second قیمت زمان خرید، هر یک از ۱ تا یک میلیون است. coupon تخفیف صحیح از صفر تا جمع دو قیمت است. item شمارهٔ ۱ یا ۲ است. سه نشانگر منطقی owner و refunded و online را به ترتیب بررسی کن. مالک نامعتبر یعنی deny، قلم بازپرداخت‌شده یعنی duplicate و صندوق آفلاین یعنی pending. در غیر این صورت سهم تخفیف قلم اول را متناسب با قیمت، رو به پایین گرد کن و باقی تخفیف را به قلم دوم بده. مبلغ خالص قلم درخواستی را به شکل رشتهٔ refund:N برگردان که N عدد ده‌دهی با ارقام انگلیسی است.',
  {first:600, second:400, coupon:101, item:1, owner:true, refunded:false, online:true},
  {first:price, second:price, coupon:count, item:oneOf(1,2), owner:flag, refunded:flag, online:flag},
  ({first, second, coupon, item, owner, refunded, online}) => {
    if (coupon > first + second) return 'invalid';
    if (!owner) return 'deny';
    if (refunded) return 'duplicate';
    if (!online) return 'pending';
    const share = Math.floor(coupon * first / (first + second));
    return 'refund:' + (item === 1 ? first - share : second - (coupon - share));
  },
  [
    [{}, 'refund:540', 'از ۱۰۱ واحد تخفیف، سهم اول ۶۰ واحد است.'],
    [{item:2}, 'refund:359', 'سهم دوم ۴۱ واحد است و جمع بازپرداخت ۸۹۹ می‌شود.'],
    [{coupon:100, item:2}, 'refund:360', 'تقسیم دقیق ۱۰۰ واحد ماندهٔ کسری ندارد.'],
    [{coupon:0}, 'refund:600', 'بدون کوپن کل مبلغ قلم بازمی‌گردد.'],
    [{coupon:1000}, 'refund:0', 'تخفیف کامل به مبلغ خالص صفر می‌انجامد.'],
    [{first:1, second:1, item:2, coupon:1}, 'refund:0', 'واحد تقسیم‌ناپذیر تخفیف به قلم دوم می‌رسد.'],
    [{owner:false, refunded:true}, 'deny', 'پیش از اعلام وضعیت قلم باید مالکیت سنجیده شود.'],
    [{refunded:true, online:false}, 'duplicate', 'مرجوعی ثبت‌شده دوباره در صف نمی‌رود.'],
    [{online:false}, 'pending', 'صندوق آفلاین مبلغ قطعی صادر نمی‌کند.'],
    [{coupon:1001}, 'invalid', 'تخفیف بیشتر از جمع قیمت معتبر نیست.'],
    [{item:3}, 'invalid', 'این سفارش دو قلم دارد.'],
    [{first:1_000_001}, 'invalid', 'قیمت از دامنهٔ محاسبات تمرین بیرون است.'],
  ],
);

export const drills = {
  cyber: email,
  engineer: release,
  senior: review,
  backend: ledger,
  central: ranking,
  specialist: recertify,
  stores: refund,
};
