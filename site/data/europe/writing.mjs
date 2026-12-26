// Original practice, with a shared fictional case so bilingual reviewers can compare decisions.
export const prompts=[
  [4,15,'در گروه کلاس سلام کن، اسمت را بگو و نام یک نفر را بپرس.','سلام را از پرسش جدا کن. هم‌کلاسی باید بداند نوبت اوست.','حالا با مدرس رسمی صحبت کن.'],
  [30,50,'دوستت را برای شنبه ساعت ده به کتابخانه دعوت کن. محل دقیق و یک جایگزین در صورت بارش را بگو. پاسخ بخواه.','آیا مخاطب بدون تماس دوباره می‌داند در باران کجا برود؟ زمان و مکان را زیر خط بکش.','قرار یک ساعت دیرتر است و کتابخانه بسته است.'],
  [60,90,'دیروز دوچرخه‌ات را برای تعمیر ترمز بردی. روز تحویل را از سه‌شنبه به چهارشنبه عوض کن. علت، نشانی دوچرخه و سقف هزینه را بگو.','اتفاق گذشته، خواستهٔ فعلی و شرط تماس پیش از پرداخت بیشتر را جدا کن. واحد پول و عدد باید روشن باشند.','تعمیرگاه چهارشنبه بسته است. برای تحویل توسط دوستت راه‌حل بخواه.'],
  [120,160,'به همکاران توضیح بده چرا پیام یادآوری برخی کلاس‌ها دو بار ارسال شد. اثر را از حدس جدا کن. راه‌حل موقت، مسئول، زمان بررسی و راه برگشت را بنویس.','باید روشن باشد چه چیزی دوبار اتفاق افتاد، چه چیزی ثابت مانده و اگر مشکل برگشت چه کسی چه کاری می‌کند.','یک پیام کوتاه برای شرکت‌کننده‌ای بنویس که نگران پرداخت دوباره است. به اندازهٔ شواهدت اطمینان بده.'],
  [250,300,'برای شورای شهر دربارهٔ تعطیلی اتاق مطالعهٔ عصر نامه بنویس. در گزارش کتابخانه میانگین حضور در هر شب طی شش هفته از ۴۰ به ۲۸ نفر رسیده است. هم‌زمان آخرین اتوبوس یک ساعت جلو افتاده است. از ۲۰ پاسخ‌دهندهٔ نظرسنجی انجمن، ۱۴ نفر فقط عصر می‌توانند بیایند. هزینهٔ کارکنان باید ثابت بماند.','دو منبع و محدودیت هر یک، یک اعتراض منصفانه و پاسخش، هزینهٔ راه‌حل، موعد و معیار بازبینی را مشخص کن. از هم‌زمانی، علت قطعی نتیجه نگیر.','رئیس شورا می‌گوید سرویس اتوبوس برنمی‌گردد. در ۹۰ ثانیه از یک راه دیگر دفاع کن و به یک ایراد تازه جواب بده.'],
].map(([min,max,task,check,change])=>({min,max,task,check,change}));
export const models={
nl:[
'Hallo, ik heet Noor. Hoe heet jij?',
'Hoi Sam, ga je zaterdag mee naar de bibliotheek? Ik wacht om tien uur bij de grote boom voor de ingang. Als het regent, sta ik binnen bij de balie. Laat je me weten of je komt?',
'Goedemiddag, gisteren heb ik mijn blauwe fiets met een witte mand bij u gebracht omdat de remmen niet goed werken. We hadden afgesproken dat ik de fiets dinsdag zou ophalen. Ik moet die dag langer werken. Kan ik woensdag na vier uur langskomen? Als de reparatie meer dan zestig euro kost, wilt u mij dan eerst bellen? Alvast bedankt voor uw hulp.',
`Beste collega’s,

Gisteren kregen twaalf deelnemers twee herinneringen voor dezelfde les. In de agenda staat voor ieder van hen nog steeds maar één inschrijving. De les gaat dus gewoon door. We weten nog niet waarom het tweede bericht is verstuurd. Mogelijk is de verzending na een korte storing opnieuw gestart.

Ik heb de automatische herinneringen tijdelijk uitgezet. Tot morgen controleert Sara elke middag de lijst en stuurt ze de berichten met de hand. Meld nieuwe gevallen bij haar met het tijdstip en de naam van de les. Deel geen adressen van deelnemers.

Morgen om tien uur probeer ik het systeem opnieuw met drie testadressen. Krijgt iemand twee berichten, dan schakel ik het meteen weer uit en houden we de handmatige controle. Voor de lunch laat ik jullie weten hoe het is gegaan.`,
`Geachte leden van de gemeenteraad,

Toen ik dinsdag de leeszaal verliet, zat er nog één student aan mijn tafel. Hij bleek op zijn broer te wachten. De laatste bus was al vertrokken. Die avond zegt weinig over de hele wijk, maar laat wel zien welke vraag in het voorstel ontbreekt. Wie zou er nog komen als de terugreis eenvoudiger was?

Volgens de bibliotheek is het gemiddelde aantal bezoekers per avond in zes weken van veertig naar achtentwintig gedaald. In dezelfde periode is de laatste bus een uur vervroegd. Het is verleidelijk om de daling volledig aan de dienstregeling toe te schrijven. Daarvoor zouden we ook moeten weten hoe druk het vorig jaar rond deze tijd was.

De buurtvereniging meldt dat veertien van de twintig ondervraagden uitsluitend ’s avonds kunnen komen. Wie de leeszaal belangrijk vindt, vult zo’n vragenlijst misschien eerder in. Toch heeft een sluiting voor deze groep een concreet gevolg. Een vrije stoel om tien uur ’s ochtends helpt iemand die dan werkt immers weinig.

Ik begrijp het bezwaar dat een bijna lege zaal personeel kost. Daarom stel ik voor de zaal acht weken lang op twee avonden een uur eerder te openen en ook een uur eerder te sluiten. Het aantal betaalde uren blijft gelijk. Op de andere avonden verandert er niets.

Laat de bibliotheek per avond de bezoekers tellen en bijhouden hoeveel mensen na sluitingstijd voor een dichte deur staan. Bespreek na acht weken beide cijfers in het openbaar. Als er gemiddeld minder dan dertig bezoekers komen of meer mensen worden buitengesloten, herstel dan eerst de oude tijden voordat u een definitief besluit neemt.

Met vriendelijke groet,
Noor`],
sv:[
'Hej, jag heter Nora. Vad heter du?',
'Hej Sam! Vill du följa med till biblioteket på lördag? Vi ses klockan tio vid det stora trädet framför ingången. Om det regnar väntar jag inne vid lånedisken. Kan du svara i kväll?',
'Hej! Jag lämnade in min blå cykel med den vita korgen hos er i går för att få bromsarna lagade. Jag skulle hämta den på tisdag men nu måste jag jobba sent den dagen. Går det bra att jag kommer på onsdag efter klockan fyra i stället? Ring mig gärna innan ni börjar om det kostar mer än sexhundra kronor. Tack på förhand!',
`Hej allihop!

I går fick tolv deltagare två påminnelser om samma lektion. Jag har gått igenom listan och alla är fortfarande anmälda en enda gång. Lektionen blir av som planerat. Vi vet ännu inte varför det andra meddelandet skickades. Kanske började systemet om efter ett kort avbrott.

Jag har stängt av de automatiska påminnelserna tills vidare. Sara går igenom listan varje eftermiddag och skickar meddelandena själv. Om ni hör om fler fall får ni gärna berätta för henne vilken lektion det gäller och när meddelandena kom. Skicka inga personuppgifter.

I morgon klockan tio gör jag ett nytt försök med tre testadresser. Om någon får dubbla meddelanden stänger jag av funktionen igen och Sara fortsätter som i dag. Ni får besked om resultatet före lunch.`,
`Till ledamöterna i kommunfullmäktige

När jag gick hem från läsesalen i tisdags satt en student kvar vid mitt bord. Han väntade på sin bror eftersom den sista bussen redan hade gått. Ett sådant möte säger förstås inte hur alla besökare tar sig hem. Ändå väcker det en fråga som jag saknar i förslaget om att stänga på kvällarna. Vilka har redan slutat komma därför att resan hem har blivit svårare?

Enligt bibliotekets rapport har det genomsnittliga antalet besökare per kväll sjunkit från fyrtio till tjugoåtta på sex veckor. Under samma period började den sista bussen gå en timme tidigare. För att bedöma hur mycket tidtabellen påverkar besöken behöver vi även jämföra med motsvarande veckor förra året.

I den lokala föreningens enkät svarar fjorton av tjugo personer att de bara kan komma på kvällen. Den som använder salen ofta har kanske större anledning att svara. Vi kan alltså inte säga hur vanligt behovet är. För den som arbetar hela dagen spelar det däremot liten roll hur många platser som är lediga på förmiddagen.

Det är rimligt att fråga om vi har råd att bemanna en nästan tom sal. Mitt förslag är att under åtta veckor öppna och stänga en timme tidigare två kvällar i veckan. Behåll tiderna de övriga kvällarna och ändra inte antalet betalda arbetstimmar.

Be personalen räkna både besökarna och dem som får vända vid dörren. Redovisa resultatet efter åtta veckor. Om snittet fortfarande ligger under trettio eller om fler får vända bör vi återgå till de gamla tiderna innan vi fattar ett slutligt beslut.

Med vänlig hälsning
Nora`],
fr:[
'Bonjour, je m’appelle Nora. Et toi, comment tu t’appelles ?',
'Salut Sam, tu veux venir à la bibliothèque samedi ? Je t’attends à dix heures sous le grand arbre devant l’entrée. S’il pleut, on se retrouve à l’intérieur, près de l’accueil. Tu peux me répondre ce soir ?',
'Bonjour, je vous ai laissé hier mon vélo bleu avec un panier blanc pour faire réparer les freins. Je devais passer le prendre mardi, mais je termine le travail plus tard que prévu. Est-ce que je peux venir mercredi après seize heures ? Si la réparation coûte plus de septante euros, pourriez-vous me téléphoner avant de commencer les travaux ? Merci beaucoup et bonne journée.',
`Bonjour à tous,

Hier, douze personnes ont reçu deux rappels pour le même cours. Après vérification, chaque nom ne figure qu’une fois sur la liste. Le cours aura lieu comme prévu. Nous ignorons encore pourquoi le deuxième message est parti. Il est possible que le système ait repris l’envoi après une courte panne.

J’ai suspendu les rappels automatiques. En attendant, Sara vérifie la liste chaque après-midi et envoie les messages elle-même. Si vous apprenez que le problème se répète, communiquez-lui le nom du cours et les heures d’envoi sans transmettre les coordonnées des participants.

Demain à dix heures, je ferai un essai avec trois adresses de test. En cas de nouvel envoi en double, je désactiverai immédiatement la fonction et Sara gardera la main. Je vous écrirai avant midi pour vous dire où nous en sommes.`,
`Mesdames et Messieurs les membres du conseil communal,

Mardi soir, en quittant la salle de lecture, j’ai rencontré un étudiant qui attendait son frère. Le dernier bus était déjà parti. Cette rencontre ne suffit évidemment pas à expliquer la baisse de fréquentation. Elle invite cependant à poser une question avant de supprimer les ouvertures du soir. Combien de lecteurs ont renoncé à venir faute de pouvoir rentrer chez eux ?

Selon la bibliothèque, le nombre moyen de visiteurs par soirée est passé de quarante à vingt-huit en six semaines. Or, pendant cette période, le départ du dernier bus a été avancé d’une heure. Il faudrait au moins comparer ces chiffres avec ceux des mêmes semaines de l’année précédente avant de conclure que le nouvel horaire est en cause.

Parmi les vingt personnes interrogées par l’association de quartier, quatorze déclarent ne pouvoir venir que le soir. Les habitués ont sans doute davantage envie de répondre que les autres. Il reste que, pour une personne qui travaille toute la journée, une place libre à dix heures du matin ne résout rien.

Je comprends la difficulté de mobiliser du personnel pour une salle à moitié vide. Je propose donc, deux soirs par semaine, d’avancer d’une heure l’ouverture et la fermeture sans augmenter les dépenses de personnel. Les autres soirées resteraient inchangées.

Après huit semaines, publions la fréquentation moyenne et le nombre de personnes arrivées trop tard. Si la moyenne reste inférieure à trente ou si davantage de lecteurs trouvent porte close, rétablissons les anciens horaires avant de prendre une décision définitive.

Veuillez agréer, Mesdames et Messieurs, mes salutations distinguées.

Nora`],
de:[
'Hallo, ich heiße Nora. Wie heißt du?',
'Hallo Sam, hast du am Samstag Zeit? Wir könnten zusammen in die Bibliothek gehen. Ich warte um zehn Uhr unter dem großen Baum vor dem Eingang. Bei Regen treffen wir uns drinnen an der Ausleihe. Gibst du mir heute Abend Bescheid?',
'Guten Tag, gestern habe ich mein blaues Fahrrad mit dem weißen Korb zu Ihnen gebracht, weil die Bremsen nicht richtig funktionieren. Eigentlich wollte ich es am Dienstag abholen. Leider muss ich an diesem Tag länger arbeiten. Könnte ich stattdessen am Mittwoch nach vier Uhr vorbeikommen? Falls die Reparatur mehr als sechzig Euro kostet, rufen Sie mich bitte vorher an. Vielen Dank für Ihre Hilfe!',
`Hallo zusammen,

gestern haben zwölf Personen zwei Erinnerungen an denselben Kurs bekommen. Ich habe die Liste überprüft. Alle sind nur einmal angemeldet und der Kurs findet wie geplant statt. Warum die zweite Nachricht verschickt wurde, wissen wir noch nicht. Vielleicht hat das System nach einer kurzen Störung von vorn angefangen.

Ich habe den automatischen Versand vorerst ausgeschaltet. Sara prüft jeden Nachmittag die Liste und verschickt die Nachrichten selbst. Solltet ihr von weiteren Fällen erfahren, nennt ihr bitte den Kurs und die Uhrzeiten der beiden Nachrichten. Schickt keine persönlichen Daten mit.

Morgen um zehn Uhr starte ich einen Versuch mit drei Testadressen. Falls wieder eine Nachricht doppelt ankommt, schalte ich die Funktion sofort aus und Sara macht weiter wie bisher. Vor der Mittagspause gebe ich euch Bescheid, wie der Versuch gelaufen ist.`,
`Sehr geehrte Mitglieder des Gemeinderats,

als ich am Dienstagabend den Lesesaal verließ, saß noch ein Student an meinem Tisch. Er wartete auf seinen Bruder, weil der letzte Bus schon abgefahren war. Eine zufällige Begegnung erklärt natürlich keinen allgemeinen Rückgang. Sie wirft aber eine Frage auf, die in der Vorlage zur Schließung des Lesesaals am Abend fehlt. Wer bleibt inzwischen zu Hause, weil der Rückweg zu schwierig geworden ist?

Laut Bibliothek ist die durchschnittliche Zahl der Gäste pro Abend innerhalb von sechs Wochen von vierzig auf achtundzwanzig gesunken. Im selben Zeitraum wurde die letzte Busfahrt um eine Stunde vorverlegt. Ob beide Entwicklungen zusammenhängen, lässt sich aus diesen Zahlen allein kaum ableiten. Ein Vergleich mit den entsprechenden Wochen des Vorjahres wäre ein erster Schritt.

Bei einer Umfrage des Stadtteilvereins gaben vierzehn von zwanzig Befragten an, nur abends kommen zu können. Möglicherweise haben vor allem regelmäßige Gäste geantwortet. Für jemanden, der tagsüber arbeitet, bleibt ein freier Platz am Vormittag dennoch wertlos.

Ich verstehe den Einwand, dass die Betreuung eines fast leeren Saals Geld kostet. Deshalb schlage ich vor, den Saal an zwei Abenden pro Woche jeweils eine Stunde früher zu öffnen und zu schließen. Die Personalkosten dürfen dabei nicht steigen. An den übrigen Tagen gelten die bisherigen Zeiten.

Bitte lassen Sie acht Wochen lang sowohl die Gäste als auch die Personen zählen, die vor verschlossener Tür stehen. Veröffentlichen Sie anschließend beide Ergebnisse. Bleibt der Durchschnitt unter dreißig oder werden mehr Menschen abgewiesen, sollten zunächst die bisherigen Zeiten wieder gelten. Erst dann sollte der Rat endgültig entscheiden.

Mit freundlichen Grüßen
Nora`],
nb:[
'Hei, jeg heter Nora. Hva heter du?',
'Hei Sam! Vil du bli med på biblioteket på lørdag? Jeg venter ved det store treet foran inngangen klokka ti. Hvis det regner, møtes vi inne ved skranken. Kan du gi meg beskjed i kveld?',
'Hei! I går leverte jeg den blå sykkelen min med hvit kurv hos dere for å få reparert bremsene. Jeg skulle hente den på tirsdag, men nå må jeg jobbe sent den dagen. Passer det at jeg kommer på onsdag etter klokka fire i stedet? Hvis reparasjonen koster mer enn seks hundre kroner, kan dere ringe meg før dere begynner? Takk for hjelpen!',
`Hei alle sammen!

I går fikk tolv deltakere to påminnelser om det samme kurset. Jeg har gått gjennom lista og ser at alle er påmeldt bare én gang. Kurset går som planlagt. Vi vet ennå ikke hvorfor den andre meldingen ble sendt. Kanskje startet systemet på nytt etter et kort avbrudd.

Jeg har slått av de automatiske påminnelsene inntil videre. Sara går gjennom lista hver ettermiddag og sender meldingene selv. Hvis dere får høre om flere slike tilfeller, vil hun gjerne vite hvilket kurs det gjelder og når meldingene kom. Ikke send personopplysninger.

I morgen klokka ti gjør jeg et nytt forsøk med tre testadresser. Hvis en melding kommer to ganger, slår jeg av funksjonen igjen og Sara fortsetter som i dag. Dere får vite hvordan det gikk før lunsj.`,
`Til medlemmene av kommunestyret

Da jeg gikk fra lesesalen tirsdag kveld, satt en student igjen ved bordet mitt. Han ventet på broren sin fordi den siste bussen allerede hadde gått. Et tilfeldig møte forklarer selvsagt ikke hvorfor færre bruker lesesalen. Det reiser likevel et spørsmål som mangler i forslaget om å stenge om kvelden. Hvor mange har sluttet å komme fordi det har blitt vanskeligere å komme seg hjem?

Ifølge biblioteket har det gjennomsnittlige antallet besøkende per kveld falt fra førti til tjueåtte på seks uker. I samme periode ble den siste bussavgangen flyttet en time fram, slik at bussen nå går tidligere. Før vi gir rutetidene hele skylden, bør vi undersøke hvordan besøkstallene utviklet seg i de samme ukene i fjor.

I en undersøkelse fra velforeningen svarte fjorten av tjue personer at de bare kan komme om kvelden. De som bruker salen ofte, har kanskje størst interesse av å svare. For den som er på jobb hele dagen, er det likevel liten hjelp i en ledig plass klokka ti om morgenen.

Jeg forstår at det koster penger å holde en nesten tom sal åpen. Derfor foreslår jeg at vi to kvelder i uka åpner og stenger en time tidligere uten å øke lønnsutgiftene. De andre kveldene beholder vi dagens åpningstider.

Be biblioteket telle både dem som kommer inn og dem som møter en stengt dør. Legg fram tallene etter åtte uker. Dersom gjennomsnittet fortsatt er under tretti eller flere må snu i døra, bør vi gå tilbake til de gamle tidene før vi tar en endelig beslutning.

Med vennlig hilsen
Nora`],
};
export const wordCount=text=>text.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)?.length??0;

// Group changes by word. Long inputs still support plain comparison and export.
export function edits(before,after){
  const parts=s=>s.trim().split(/\s+/u).filter(Boolean);
  const a=parts(before),b=parts(after);
  if(a.length*b.length>640000)return null;
  const width=b.length+1,common=new Uint16Array((a.length+1)*width);
  for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--){
    const p=i*width+j;
    common[p]=a[i]===b[j]?common[p+width+1]+1:Math.max(common[p+1],common[p+width]);
  }
  const result=[];
  let i=0,j=0;
  while(i<a.length||j<b.length){
    const p=i*width+j;
    const op=a[i]===b[j]?'keep':j===b.length||i<a.length&&common[p+width]>=common[p+1]?'del':'ins';
    const text=op==='ins'?b[j++]:a[i++];
    if(op==='keep')j++;
    if(result.at(-1)?.op===op)result.at(-1).text+=' '+text;
    else result.push({op,text});
  }
  return result;
}
