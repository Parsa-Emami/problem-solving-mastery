# آزمایشگاه شبکهٔ DevOps 60

[باز کردن آزمایشگاه در Mastery Lab](https://parsa-emami.github.io/problem-solving-mastery/#devops/network) · [تمرین اجرایی بدون نیاز به root](../labs/devops-network/) · [مسیر اصلی ۶۰ روز](devops-60.md)

## واقعاً به چه سطحی می‌رسی؟

با تکمیل مستقل درس‌های اصلی، باید بتوانی مسیر درخواست را از کلاینت تا backend توضیح بدهی، بین مشکل DNS، TCP، TLS، HTTP و upstream فرق بگذاری، عیب شبکهٔ سرویس در Kubernetes را دنبال کنی و بازیابی را با شاهد ثبت کنی. این هدف **شبکهٔ کاربردی DevOps در محدودهٔ جونیور** است؛ سطح با کار مستقل و آزمون نادیده سنجیده می‌شود، نه تعداد ساعت و نه زدن تیک.

درس‌های تکمیلی تمرین روی VLAN، IPv6، routing، MTU و شبکهٔ سازمانی را اضافه می‌کنند. این برنامه جای کار با روتر و سوئیچ واقعی، change window، on-call، شبکهٔ بی‌سیم سازمانی، طراحی BGP تولید یا گواهی CCNA نیست. برای ورود به مسیر Network Engineer، بعد از دوره تمرین بیشتر را بر اساس [سرفصل رسمی CCNA](https://learningnetwork.cisco.com/s/ccna-exam-topics) و بازبینی یک مربی برنامه‌ریزی کن.

### زمان‌بندی پیشنهادی

| مرحله | در دوره | خروجی |
| --- | --- | --- |
| شروع | روزهای ۳ و ۸ تا ۱۴ | نقشهٔ مسیر، subnetting، TCP، DNS و TLS |
| انتقال به پروژه | روزهای ۱۸، ۲۹ تا ۳۹ | شبکهٔ کانتینر، Service، EndpointSlice، policy |
| عملیات | روزهای ۴۳ تا ۵۶ | اندازه‌گیری، route و مجوز VPC، بازیابی |
| سنجش نهایی | روزهای ۵۷ تا ۶۰ | بازسازی، سه رخداد نادیده، postmortem |
| تکمیل مهندسی شبکه | موازی در مسیر کامل یا ۴ تا ۶ هفته پس از دوره | VLAN/STP، IPv6، OSPF، MTU و شبکهٔ سازمانی |

اگر روزی ۲ تا ۳ ساعت وقت داری، ابتدا ۹ درس هسته را در روزهای مرتبط جا بده؛ درس‌های تکمیلی بعد از روز ۶۰ مجازند. مجموع زمان‌ها تخمینی است. برای هر درس: یک بار پیش‌بینی کن، آزمایش را انجام بده، مشاهده را ثبت کن و بعد معیار تصحیح را باز کن. ۱، ۷ و ۱۴ روز بعد، بدون نگاه به گزارش قبلی سناریو را با یک prefix، ابزار یا نقطهٔ مشاهدهٔ متفاوت تکرار کن.

## توپولوژی و ساختار شواهد

```text
Client (10.42.8.10, VLAN 10) ── Gateway ── Reverse proxy / ingress
                                        └─ API segment (10.42.8.64/26)
                                            └─ DB segment (10.42.8.128/26)
Management segment (10.42.8.192/27) ── only explicit management paths
```

این نقشه برای مثال آموزشی است. قبل از شروع، subnet واقعی VM یا شبیه‌ساز خودت را ثبت کن و اگر overlap دارد آن را تغییر بده. هیچ CIDR واقعی سازمان را منتشر نکن. برای هر جریان، **مبدأ، مقصد، name resolution، مسیر رفت، پورت، مرز دسترسی و مسیر برگشت** را ثبت کن. نمونهٔ ساختار در پروژهٔ شخصی:

```text
network-lab/
  topology.md
  address-plan.md
  baseline/
  incidents/INC-01.md
  rubric.md
  retest.md
  cleanup.md
```

حداقل اطلاعات شواهد: نسخه یا commit، زمان و نقطهٔ مشاهده، انتظار، مشاهدهٔ کوتاه، فرضیهٔ ردشده، تغییر، rollback و تأیید از دید کلاینت. خروجی‌های خصوصی، PCAP واقعی، IPهای سازمان و credentials را داخل سایت یا ریپو وارد نکن.

## آزمایشگاه A: مشاهدهٔ TCP و HTTP، بدون دسترسی ویژه

از checkout محلی:

```sh
python3 labs/devops-network/lab.py transport
python3 labs/devops-network/lab.py refused
python3 labs/devops-network/lab.py timeout
python3 labs/devops-network/lab.py unhealthy
python3 labs/devops-network/lab.py upstream
python3 labs/devops-network/lab.py routes
```

قبل از اجرا، پیش‌بینی کن هر حالت TCP connect، خواندن پاسخ HTTP یا انتخاب route را نشان می‌دهد. مورد `timeout` بعد از اتصال واقعی رخ می‌دهد؛ اگر آن را «connect timeout» تشخیص داده‌ای، تحلیل را اصلاح کن. HTTP 502 و 503 خروجی‌های واقعی HTTP با **علت ساختگی** هستند؛ در این fixture، reverse proxy و DB واقعی نداریم. DNS و routing، مدل‌های in-memory هستند. برای اثبات رفتار واقعی، تمرین‌های B تا E را در محیط خودت انجام بده.

## آزمایشگاه B: مسیر لایهٔ ۲ و ۳ در محیط شخصی

### کار ۱: VLAN و مسیر برگشت

در [Cisco Packet Tracer](https://www.netacad.com/cisco-packet-tracer) یا یک شبیه‌ساز مورد تأیید خودت، دو سوئیچ، یک روتر و یک کلاینت در هر VLAN بساز. هر دو پورت access را از روی نقشه ثبت کن. ابتدا دو کلاینت هم‌VLAN را تست کن؛ سپس با routing فعال فقط جریان مورد انتظار میان دو VLAN را تست کن. MAC table و ARP را در دو جهت ثبت کن. یک VLAN مجاز را فقط در توپولوژی تمرینی از trunk بردار، وضعیت تازه و نتیجهٔ بازگردانی را ثبت کن. اگر شبیه‌ساز فیچر خاصی را پشتیبانی نمی‌کند، سناریو را «تحلیل روی کاغذ» علامت بزن، نه «تست شد».

**معیار عبور:** برای چهار جریان (دو مجاز، دو نامجاز)، نتیجه و مکان دقیق شکست را گزارش کن. نشان بده چرا لینک روشن، به‌تنهایی membership درست VLAN را ثابت نمی‌کند.

### کار ۲: مسیریابی و IPv6

در Linux آزمایشگاهی این فرمان‌ها فقط وضعیت را نمایش می‌دهند؛ مقصد `192.0.2.8` یک آدرس مستنداتی است و `ip route get` lookup محلی انجام می‌دهد:

```sh
ip -br address
ip route
ip route get 192.0.2.8
ip -6 route
ip neigh
ip -6 neigh
ss -lnt
```

روی نقشهٔ سه‌روتر، ابتدا static route و بعد OSPF تک‌ناحیه‌ای را تمرین کن. یک لینک متعلق به توپولوژی را از مدار خارج و زمان همگرایی و مسیر برگشت را ثبت کن. در سناریوی IPv6، scope آدرس link-local و router advertisement را توضیح بده. برای BGP، فقط روی نقشهٔ دو AS بگو کدام prefix باید پذیرفته یا رد شود و چرا؛ تنظیم تولید یا certificate-level expertise از این تمرین نتیجه نمی‌شود.

## آزمایشگاه C: DNS، TLS و HTTP

فقط با resolver آزمونگاه، نه سرویس اشتراکی. نام `api.lab.invalid` رزروشدهٔ مستنداتی است؛ وقتی resolver محلی را تنظیم نکرده‌ای، انتظار پاسخ عمومی موفق نداشته باش. `dig` مستقیم به DNS می‌زند، اما `getent` از مسیر حل نام سیستم استفاده می‌کند. پاسخ، TTL، سرور واقعی و نام کوتاه در برابر نام کامل را قبل از تغییر بنویس.

برای آزمایش TLS در ماشین آزمایشگاه، یک زوج کلید موقت بساز و هیچ‌وقت آن را commit نکن:

```sh
work_dir="$(mktemp -d)"
cd "$work_dir"
umask 077
openssl req -x509 -newkey rsa:2048 -nodes -days 1 \
  -subj '/CN=localhost' -addext 'subjectAltName=DNS:localhost' \
  -keyout key.pem -out cert.pem
openssl s_server -accept 127.0.0.1:8443 -cert cert.pem -key key.pem -www
```

در ترمینال دوم، از همان دایرکتوری:

```sh
curl --noproxy '*' --cacert cert.pem https://localhost:8443/
curl --noproxy '*' --cacert cert.pem https://127.0.0.1:8443/
```

دومی باید mismatch نام گزارش کند، چون گواهی SANِ IP ندارد. اگر اولی خطا داد، اول bind، resolve localhost و مسیر فایل گواهی را بررسی کن. با Ctrl-C سرور را متوقف کن و کلید موقتی را طبق رویهٔ ماشین آزمایشی پاک کن. از `-k` برای اعلام قبولی TLS استفاده نکن.

**معیار عبور:** برای «نام پیدا نشد»، «TCP رد شد»، «TLS نام نادرست» و «HTTP upstream failure»، یک خطا، نقطهٔ مشاهده و تست تأیید مجزا داشته باش.

## آزمایشگاه D: Container و Kubernetes

در کلاستر تمرینی خودت ابتدا context را تأیید کن. اگر هر نشانه‌ای از environment واقعی دیدی، توقف کن. وضعیت را با این ترتیب بخوان:

```sh
kubectl config current-context
kubectl get pods,svc -n devops60-lab
kubectl get endpointslice -n devops60-lab
kubectl get events -n devops60-lab --sort-by=.lastTimestamp
```

1. از نقطهٔ آزمایشی مشخص ابتدا endpoint، بعد Service و بعد ورودی را مقایسه کن.
2. برای یک Service تمرینی selector اشتباه در شیء متعلق به آزمایشگاه قرار بده؛ تعداد endpointها را قبل و بعد ببین.
3. تنظیم را از نسخهٔ کنترل یا GitOps بازگردان و همان آزمون را تکرار کن.
4. اگر CNI از NetworkPolicy پشتیبانی می‌کند، دو جریان مثبت و منفی برای direction و namespace تست کن. اگر enforce نمی‌کند، فقط «محدودیت محیط» ثبت کن.

**معیار عبور:** تفاوت Pod Running، readiness و route سالم به Service را با شاهد توضیح بده. تمام تنظیمات در namespace آزمایشی، نه default یا production.

## آزمایشگاه E: Cloud، NAT، شبکهٔ بی‌سیم و تاب‌آوری

برای ساخت نقشهٔ AWS نیازی به حساب ابری نیست. در دو AZ، subnetهای عمومی و خصوصی، route table و مسیر رفت‌وبرگشت LB→API→DB را مشخص کن. ماتریس SG و NACL را جدا بنویس؛ NACL stateless است و برگشت باید جداگانه مجاز باشد. مدل NAT و قطع یک مسیر را با جدول و تمرین positive/negative مستند کن. اگر بعداً از LocalStack استفاده کردی، خروجی را شبیه‌سازی بنام، نه اندازه‌گیری VPC واقعی.

برای شاخهٔ شبکهٔ سازمانی، SSID، VLAN، authentication و DHCP را در نقشه جدا کن. با شبیه‌ساز یا تجهیزات شخصی و ایزوله کار کن. اگر حدود ابزار اجازهٔ آزمایش 802.1X، رادیو یا بار واقعی نمی‌دهد، نتیجه را «مفهومی» ثبت کن. تمرین RF و on-call باید در برنامهٔ بعد از روز ۶۰ پوشش داده شوند.

## آزمون نهایی و معیار بازخورد

یک هم‌تمرینی سه مشکل از **سه لایهٔ متفاوت** در محیط owned انتخاب کند. اگر تنها هستی، از یک نقشهٔ ناآشنا و مواردی که قبلاً تمرین نکرده‌ای استفاده کن و خودارزیابی بودن را بنویس. جدول زیر راهنمای انتخاب است؛ پیش از آزمون ستون «شاهد و بازیابی» را نخوان.

| مشکل | شاهد و بازیابیِ مورد انتظار |
| --- | --- |
| prefix اختصاصی اشتباه | lookup روی هر دو جهت، حذف یا اصلاح فقط route آزمایشگاهی، بازآزمایی |
| یک VLAN از trunk عبور نمی‌کند | مقایسهٔ VLAN list و MAC learning، بازگردانی VLAN آزمایشی |
| DNS search suffix اشتباه | تفاوت نام کوتاه و FQDN از همان محیط، بازگردانی config |
| listener فقط روی loopback | مقایسهٔ bind و مسیر کلاینت؛ در lab آدرس امن مورد انتظار را برگردان |
| TLS hostname mismatch | ثبت SAN و نام درخواستی، اصلاح گواهی/نام، تأیید بدون خاموش‌کردن validation |
| Service بدون endpoint | بررسی selector، readiness و EndpointSlice قبل از restart |
| deny از NetworkPolicy | تأیید CNI و تست جداگانهٔ درخواست مجاز و غیرمجاز |
| اتصال برقرار ولی پاسخ کند | شکستن زمان DNS/connect/TTFB؛ مقایسهٔ baseline و مشاهدهٔ مسیر downstream |

| معیار | امتیاز |
| --- | ---: |
| نقشه، مسیر رفت‌وبرگشت و baseline | ۲۰ |
| تشخیص با شواهد و رد فرضیه‌های جایگزین | ۳۰ |
| رفع کم‌خطر و rollback قابل تکرار | ۲۰ |
| تأیید از دید کاربر و بازآزمایی | ۲۰ |
| مستندات قابل بازسازی | ۱۰ |

**معیار آمادگی پیشنهادی:** ۸۰/۱۰۰، بازسازی از محیط تازه، حل سه خرابی نادیده در سه لایه بدون تغییر حدسی، و بازآزمایی مستقل پس از یک هفته. این امتیاز گواهی نیست. اگر تشخیص بدون راهنما سخت بود، یک ماژول را عمیق‌تر تکرار کن و بعد برگرد سر آزمون. تکمیل واقعی مسیر به مشاهدهٔ ترافیک و خروجی آزمایش خودت وابسته است.

## منابع و مسیر ادامه

- [Cisco CCNA Blueprint](https://learningnetwork.cisco.com/s/ccna-exam-topics): مرجع تشخیص پوشش و شکاف، نه ادعای پوشش کامل.
- [Wireshark User Guide](https://www.wireshark.org/docs/wsug_html_chunked/): روش خواندن capture؛ فقط ترافیک owned.
- [Linux ip-route](https://man7.org/linux/man-pages/man8/ip-route.8.html) و [ip-netns](https://man7.org/linux/man-pages/man8/ip-netns.8.html): مرز ابزار و namespace.
- [TCP RFC 9293](https://www.rfc-editor.org/rfc/rfc9293)، [DNS RFC 1034](https://www.rfc-editor.org/rfc/rfc1034)، [HTTP RFC 9110](https://www.rfc-editor.org/rfc/rfc9110) و [TLS RFC 8446](https://www.rfc-editor.org/rfc/rfc8446): تعریف رفتار پروتکل‌ها.
- [Kubernetes: Debug Services](https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/)، [DNS Debugging](https://kubernetes.io/docs/tasks/administer-cluster/dns-debugging-resolution/) و [NetworkPolicy](https://kubernetes.io/docs/concepts/services-networking/network-policies/): آزمایش روی پشتهٔ واقعی.
- [AWS VPC route tables](https://docs.aws.amazon.com/vpc/latest/userguide/VPC_Route_Tables.html) و [VPC Network ACLs](https://docs.aws.amazon.com/vpc/latest/userguide/vpc-network-acls.html): تفکیک مسیریابی و کنترل ترافیک.
- [Google SRE Workbook: SLOs](https://sre.google/workbook/implementing-slos/): اندازه‌گیری رفتار سرویس از نگاه کاربر.

برای مسیر **DevOps/SRE** بعد از دوره: شبکهٔ چند محیط، observability، incident واقعی با نظارت و حداقل یک change با rollback. برای مسیر **Network Engineer**: تمرین دستگاه واقعی یا CML/Packet Tracer، مدیریت VLAN/STP/LACP، مسیریابی چندمسیره، WLAN، سیاست‌های شبکه، مستندسازی پیکربندی و یک پروژهٔ بازبینی‌شدهٔ مستقل. برای هر دو مسیر، مسئلهٔ ناآشنا و بازخورد مهندس دیگر ارزشمندتر از افزودن فهرست ابزارهاست.
