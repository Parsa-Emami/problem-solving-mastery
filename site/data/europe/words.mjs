// Stable row numbers are part of the private review history. Append, never reorder.
const data=`
سلام|Hallo|Hej|Bonjour|Hallo|Hei
صبح بخیر|Goedemorgen|God morgon|Bonjour|Guten Morgen|God morgen
خداحافظ|Tot ziens|Hej då|Au revoir|Auf Wiedersehen|Ha det
ممنون|Bedankt|Tack|Merci|Danke|Takk
بله|ja|ja|oui|ja|ja
خیر|nee|nej|non|nein|nei
من|ik|jag|je|ich|jeg
تو|jij|du|tu|du|du
ما|wij|vi|nous|wir|vi
نام|de naam|ett namn|le nom|der Name|et navn
زبان|de taal|ett språk|la langue|die Sprache|et språk
تکرار کردن|herhalen|upprepa|répéter|wiederholen|gjenta
فهمیدن|begrijpen|förstå|comprendre|verstehen|forstå
آهسته‌تر|langzamer|långsammare|plus lentement|langsamer|saktere
صفر|nul|noll|zéro|null|null
یک (در شمارش)|een|ett|un|eins|én
دو|twee|två|deux|zwei|to
سه|drie|tre|trois|drei|tre
چهار|vier|fyra|quatre|vier|fire
پنج|vijf|fem|cinq|fünf|fem
شش|zes|sex|six|sechs|seks
هفت|zeven|sju|sept|sieben|sju
هشت|acht|åtta|huit|acht|åtte
نه (عدد)|negen|nio|neuf|neun|ni
ده|tien|tio|dix|zehn|ti
یازده|elf|elva|onze|elf|elleve
دوازده|twaalf|tolv|douze|zwölf|tolv
بیست|twintig|tjugo|vingt|zwanzig|tjue
بیست و یک|eenentwintig|tjugoett|vingt et un|einundzwanzig|tjueen
سی|dertig|trettio|trente|dreißig|tretti
هفتاد|zeventig|sjuttio|septante|siebzig|sytti
نود|negentig|nittio|nonante|neunzig|nitti
صد|honderd|hundra|cent|hundert|hundre
دوشنبه|maandag|måndag|lundi|Montag|mandag
سه‌شنبه|dinsdag|tisdag|mardi|Dienstag|tirsdag
چهارشنبه|woensdag|onsdag|mercredi|Mittwoch|onsdag
پنجشنبه|donderdag|torsdag|jeudi|Donnerstag|torsdag
جمعه|vrijdag|fredag|vendredi|Freitag|fredag
شنبه|zaterdag|lördag|samedi|Samstag|lørdag
یکشنبه|zondag|söndag|dimanche|Sonntag|søndag
امروز|vandaag|i dag|aujourd’hui|heute|i dag
فردا|morgen|i morgon|demain|morgen|i morgen
دیروز|gisteren|i går|hier|gestern|i går
اکنون|nu|nu|maintenant|jetzt|nå
کجا|waar|var|où|wo|hvor
چه زمانی|wanneer|när|quand|wann|når
چرا|waarom|varför|pourquoi|warum|hvorfor
چگونه|hoe|hur|comment|wie|hvordan
چقدر|hoeveel|hur mycket|combien|wie viel|hvor mye
چپ|links|vänster|à gauche|links|venstre
راست|rechts|höger|à droite|rechts|høyre
قطار|de trein|ett tåg|le train|der Zug|et tog
آب|het water|vatten|l’eau|das Wasser|vann
نان|het brood|bröd|le pain|das Brot|brød
پول|het geld|pengar|l’argent|das Geld|penger
آدرس|het adres|en adress|l’adresse|die Adresse|en adresse
کلید|de sleutel|en nyckel|la clé|der Schlüssel|en nøkkel
اجاره‌بها|de huur|en hyra|le loyer|die Miete|en husleie
قرارداد|het contract|ett avtal|le contrat|der Vertrag|en kontrakt
وقت ملاقات|de afspraak|ett möte|le rendez-vous|der Termin|en avtale
به کمک نیاز دارم.|Ik heb hulp nodig.|Jag behöver hjälp.|J’ai besoin d’aide.|Ich brauche Hilfe.|Jeg trenger hjelp.
می‌شود بنویسید؟|Kunt u dat opschrijven?|Kan du skriva ner det?|Pouvez-vous l’écrire ?|Können Sie das aufschreiben?|Kan du skrive det ned?
پیشنهاد شغلی|het aanbod van een baan|ett jobberbjudande|l’offre d’emploi|das Stellenangebot|et jobbtilbud
حقوق ماهانه|het maandsalaris|en månadslön|le salaire mensuel|das Monatsgehalt|en månedslønn
اجازهٔ کار|de werkvergunning|ett arbetstillstånd|le permis de travail|die Arbeitserlaubnis|en arbeidstillatelse
مهلت|de termijn|en tidsfrist|le délai|die Frist|en frist
مسئولیت|de verantwoordelijkheid|ett ansvar|la responsabilité|die Verantwortung|et ansvar
مزیت|het voordeel|en fördel|l’avantage|der Vorteil|en fordel
عیب یا جنبهٔ منفی|het nadeel|en nackdel|l’inconvénient|der Nachteil|en ulempe
به همین دلیل|daarom|därför|c’est pourquoi|deshalb|derfor
با وجود اینکه|hoewel|trots att|bien que|obwohl|selv om
از یک طرف|enerzijds|å ena sidan|d’une part|einerseits|på den ene siden
از طرف دیگر|anderzijds|å andra sidan|d’autre part|andererseits|på den andre siden
به عبارت دیگر|met andere woorden|med andra ord|autrement dit|mit anderen Worten|med andre ord
تا جایی که می‌دانم|voor zover ik weet|så vitt jag vet|à ma connaissance|soweit ich weiß|så vidt jeg vet
در بلندمدت|op lange termijn|på lång sikt|à long terme|auf lange Sicht|på lang sikt
`.trim().split('\n').map(row=>row.split('|'));
export const words=Object.fromEntries(['nl','sv','fr','de','nb'].map((lang,k)=>[lang,
  data.map((row,i)=>({n:i+1,hint:row[0],word:row[k+1]}))]));
