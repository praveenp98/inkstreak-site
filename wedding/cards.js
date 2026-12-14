/* Inkstreak Create: wedding card templates and the canvas renderer (no AI, works offline).
   Cards.render(canvas, state) draws one card. Everything is drawn here: no stock images. */
(function () {
  const FORMATS = {
    story: { w: 1080, h: 1920, en: "Status", hi: "स्टेटस", note: "9:16" },
    card: { w: 1080, h: 1350, en: "Card", hi: "कार्ड", note: "4:5" },
    square: { w: 1080, h: 1080, en: "Square", hi: "चौकोर", note: "1:1" },
  };

  // layout: couple = title + names + details; greeting = big wish + names; countdown = big number.
  const TYPES = [
    { id: "invitation", en: "Wedding invitation", hi: "शादी का निमंत्रण", layout: "couple", format: "card", icon: "💌" },
    { id: "mubarak", en: "Shaadi Mubarak", hi: "शादी मुबारक", layout: "greeting", format: "square", icon: "🎊" },
    { id: "congrats", en: "Congratulations", hi: "बधाई कार्ड", layout: "greeting", format: "square", icon: "🥂" },
    { id: "announce", en: "Bride & groom poster", hi: "दूल्हा-दुल्हन पोस्टर", layout: "couple", format: "card", icon: "👰" },
    { id: "countdown", en: "Countdown status", hi: "उलटी गिनती", layout: "countdown", format: "story", icon: "⏳" },
    { id: "haldi", en: "Haldi invitation", hi: "हल्दी निमंत्रण", layout: "couple", format: "card", icon: "🌼" },
    { id: "mehendi", en: "Mehendi invitation", hi: "मेहंदी निमंत्रण", layout: "couple", format: "card", icon: "🌿" },
    { id: "sangeet", en: "Sangeet invitation", hi: "संगीत निमंत्रण", layout: "couple", format: "card", icon: "🎶" },
    { id: "reception", en: "Reception invitation", hi: "रिसेप्शन निमंत्रण", layout: "couple", format: "card", icon: "✨" },
    { id: "engagement", en: "Engagement", hi: "सगाई", layout: "couple", format: "card", icon: "💍" },
    { id: "anniversary", en: "Anniversary wishes", hi: "सालगिरह", layout: "greeting", format: "square", icon: "💞" },
    { id: "family", en: "Family announcement", hi: "परिवार की ओर से", layout: "couple", format: "card", icon: "🏡" },
    { id: "thankyou", en: "Thank-you card", hi: "धन्यवाद कार्ड", layout: "greeting", format: "square", icon: "🙏" },
    { id: "status", en: "WhatsApp status", hi: "व्हाट्सऐप स्टेटस", layout: "couple", format: "story", icon: "📱" },
  ];

  // Copy: every list is [option1, option2...]; "{x}" is filled from the form. Lines needing a value
  // that's empty are skipped. Languages: en, hi (Devanagari), hinglish (Roman Hindi).
  const C = (en, hi, hinglish) => ({ en, hi, hinglish });
  const COPY = {
    invitation: {
      title: C(["Wedding Invitation", "Save the Date"], ["शुभ विवाह", "विवाह निमंत्रण"], ["Shubh Vivah", "Shaadi ka Nimantran"]),
      kicker: C(["Together with their families", "With joy in our hearts, we invite you to the wedding of"], ["सपरिवार सादर आमंत्रण", "हर्ष के साथ आपको आमंत्रित करते हैं"], ["Aap sabhi ko saadar aamantran", "Badi khushi ke saath aapko bulate hain"]),
      message: C(["request the honour of your presence as they begin their life together.", "Your blessings will make our day complete."], ["के शुभ विवाह पर आपकी उपस्थिति प्रार्थनीय है।", "आपका आशीर्वाद हमारे लिए अनमोल है।"], ["ki shaadi mein aapka aana hamare liye sabse bada tohfa hoga.", "Aapke aashirwaad ke bina yeh din adhoora hai."]),
    },
    mubarak: {
      title: C(["Shaadi Mubarak!", "Happy Wedding Day!"], ["शादी मुबारक!", "शुभ विवाह की बधाई!"], ["Shaadi Mubarak!", "Shaadi ki dher saari badhaiyan!"]),
      message: C(["Wishing you a lifetime of love, laughter and togetherness.", "May your journey together be filled with joy and blessings."], ["आपकी जोड़ी सदा सलामत रहे, जीवन खुशियों से भरा रहे।", "नए जीवन की ढेरों शुभकामनाएँ।"], ["Aapki jodi hamesha salamat rahe, zindagi khushiyon se bhari rahe.", "Nayi zindagi ki dher saari shubhkaamnayein!"]),
    },
    congrats: {
      title: C(["Congratulations!", "Many Congratulations"], ["हार्दिक बधाई!", "बहुत-बहुत बधाई"], ["Bahut Bahut Badhai!", "Congratulations!"]),
      message: C(["To two wonderful people on their wedding. Here's to forever.", "Two hearts, one beautiful journey. So happy for you both!"], ["आप दोनों को विवाह की हार्दिक शुभकामनाएँ।", "दो दिल, एक खूबसूरत सफ़र। ढेरों शुभकामनाएँ!"], ["Aap dono ko shaadi ki dher saari shubhkaamnayein!", "Do dil, ek khoobsurat safar. Bahut khushi hui!"]),
    },
    announce: {
      title: C(["We're getting married!", "Bride & Groom"], ["हमारी शादी है!", "दूल्हा-दुल्हन"], ["Hum shaadi kar rahe hain!", "Dulha-Dulhan"]),
      message: C(["Save the date and celebrate with us.", "The countdown to forever begins."], ["तारीख़ याद रखिए, जश्न में ज़रूर आइए।", "हमेशा के सफ़र की उलटी गिनती शुरू।"], ["Date yaad rakhna, jashn mein zaroor aana!", "Hamesha ke safar ki countdown shuru!"]),
    },
    countdown: {
      title: C(["The countdown has begun", "Almost there!"], ["उलटी गिनती शुरू", "बस कुछ ही दिन!"], ["Countdown shuru!", "Bas kuch hi din!"]),
      message: C(["until we say forever", "until the big day"], ["शुभ विवाह में", "हमारे खास दिन में"], ["shaadi mein", "hamare special din mein"]),
    },
    haldi: {
      title: C(["Haldi Ceremony"], ["हल्दी रस्म"], ["Haldi Ceremony"]),
      kicker: C(["Come, add a splash of yellow", "Join us for the Haldi of"], ["आइए, हल्दी की रस्म में रंग भरिए", "हल्दी रस्म में आप सादर आमंत्रित हैं"], ["Aaiye, haldi ki rasm mein rang bhariye", "Haldi mein aap sab aamantrit hain"]),
      message: C(["Wear yellow, bring smiles!", "Your presence will make it brighter."], ["पीले कपड़े पहनकर आइए, खुशियाँ साथ लाइए!", "आपकी उपस्थिति से रौनक बढ़ेगी।"], ["Peele kapde pehen kar aaiye, khushiyan saath laaiye!", "Aapke aane se raunak badhegi."]),
    },
    mehendi: {
      title: C(["Mehendi Ceremony", "Mehendi Night"], ["मेहंदी रस्म", "मेहंदी की रात"], ["Mehendi Raat", "Mehendi Ceremony"]),
      kicker: C(["An evening of henna, music and dance for", "Join us for the Mehendi of"], ["मेहंदी, गीत और नृत्य की शाम", "मेहंदी रस्म में आप सादर आमंत्रित हैं"], ["Mehendi, gaane aur dance ki shaam", "Mehendi mein aap sab aamantrit hain"]),
      message: C(["Come with your dancing shoes on!", "Your presence will make it special."], ["नाचते-गाते ज़रूर आइए!", "आपकी उपस्थिति से शाम खास बनेगी।"], ["Naachte-gaate zaroor aaiye!", "Aapke aane se shaam special banegi."]),
    },
    sangeet: {
      title: C(["Sangeet Night"], ["संगीत संध्या"], ["Sangeet Night"]),
      kicker: C(["Let's dance the night away with", "Music, dance and celebration for"], ["गीत-संगीत की शाम", "नाच-गाने की महफ़िल"], ["Naach gaane ki raat", "Chalo dhoom machaayein"]),
      message: C(["Come ready to dance!", "An evening of music and memories."], ["नाचने के लिए तैयार होकर आइए!", "गीत, संगीत और यादों की शाम।"], ["Naachne ke liye taiyaar ho kar aana!", "Gaane, dance aur yaadon ki shaam."]),
    },
    reception: {
      title: C(["Wedding Reception"], ["स्वागत समारोह"], ["Reception"]),
      kicker: C(["Please join us to celebrate the newlyweds", "Dinner and celebration in honour of"], ["नवदंपति के स्वागत समारोह में", "प्रीतिभोज में आप सादर आमंत्रित हैं"], ["Naye joode ke swagat mein", "Reception dinner mein aap aamantrit hain"]),
      message: C(["Dinner, music and blessings.", "Your presence is the best gift."], ["आपकी उपस्थिति प्रार्थनीय है।", "आपका आना ही सबसे बड़ा उपहार है।"], ["Aapka aana hi sabse bada tohfa hai.", "Dinner, music aur aashirwaad."]),
    },
    engagement: {
      title: C(["Engagement", "We said yes!"], ["सगाई", "शुभ सगाई"], ["Sagaai", "Engagement"]),
      kicker: C(["Join us at the engagement of", "Two families, one celebration"], ["सगाई समारोह में आपका स्वागत है", "दो परिवार, एक जश्न"], ["Sagaai mein aap sab aamantrit hain", "Do parivaar, ek jashn"]),
      message: C(["Your blessings mean the world to us.", "The first step to forever."], ["आपका आशीर्वाद हमारे लिए अनमोल है।", "हमेशा के सफ़र का पहला कदम।"], ["Aapka aashirwaad bahut zaroori hai.", "Hamesha ke safar ka pehla kadam."]),
    },
    anniversary: {
      title: C(["Happy Anniversary!", "Happy {years} Years Together"], ["शादी की सालगिरह मुबारक!", "{years} साल साथ के, मुबारक!"], ["Happy Anniversary!", "{years} saal saath ke, Mubarak!"]),
      message: C(["Wishing you endless love and many more years of happiness.", "Here's to love that grows stronger every year."], ["आपका साथ यूँ ही बना रहे, प्यार हर साल बढ़ता रहे।", "सालगिरह की ढेरों शुभकामनाएँ।"], ["Aapka saath yun hi bana rahe, pyaar har saal badhta rahe.", "Anniversary ki dher saari shubhkaamnayein!"]),
    },
    family: {
      title: C(["Shubh Vivah", "Our Family Wedding"], ["शुभ विवाह", "हमारे घर शादी है"], ["Shubh Vivah", "Hamare ghar shaadi hai!"]),
      kicker: C(["With great joy, the {from} family announces the wedding of", "With great joy, our family announces the wedding of"], ["हर्ष के साथ {from} परिवार सूचित करता है", "हर्ष के साथ हमारा परिवार सूचित करता है"], ["Badi khushi ke saath {from} parivaar ki taraf se", "Badi khushi ke saath hamare parivaar ki taraf se"]),
      message: C(["Your presence and blessings are requested.", "Come, be a part of our joy."], ["आपकी उपस्थिति एवं आशीर्वाद प्रार्थनीय है।", "हमारी खुशी में शामिल होइए।"], ["Aapka aana aur aashirwaad dena zaroori hai.", "Hamari khushi mein shaamil hoiye."]),
    },
    thankyou: {
      title: C(["Thank You!", "With Gratitude"], ["धन्यवाद!", "हृदय से आभार"], ["Dil se Shukriya!", "Thank You!"]),
      message: C(["Thank you for your love, blessings and for being part of our special day.", "Your presence made our day unforgettable."], ["हमारे खास दिन का हिस्सा बनने और आशीर्वाद देने के लिए धन्यवाद।", "आपकी उपस्थिति ने हमारा दिन यादगार बना दिया।"], ["Hamare special din ka hissa banne aur aashirwaad dene ke liye shukriya.", "Aapke aane se hamara din yaadgaar ban gaya."]),
    },
    status: {
      title: C(["It's wedding week!", "Shaadi Season"], ["शादी का हफ़्ता!", "घर में शादी है!"], ["Shaadi wala week!", "Ghar mein shaadi hai!"]),
      message: C(["Can't wait to celebrate with you all.", "Get your dancing shoes ready!"], ["आप सबके साथ जश्न का इंतज़ार है।", "नाचने की तैयारी कर लीजिए!"], ["Aap sabke saath jashn ka intezaar hai!", "Dance ki taiyaari kar lo!"]),
    },
  };

  // Marathi, Bengali and Tamil: the same cards in each language's own wedding words (written for families
  // in each language, not word for word). Merged into COPY, CONNECTOR, COUNT_UNIT and FROM below.
  const REGIONAL = /*REGIONAL*/{"copy":{"invitation":{"title":{"mr":["शुभविवाह","तारीख लक्षात ठेवा!"],"bn":["শুভ বিবাহ","তারিখটা মনে রাখবেন"],"ta":["திருமண அழைப்பிதழ்","தேதியைக் குறித்துக்கொள்ளுங்கள்"]},"kicker":{"mr":["सहकुटुंब सहपरिवार सस्नेह निमंत्रण","मोठ्या आनंदाने आपणास आमंत्रित करीत आहोत"],"bn":["সপরিবারে সাদর আমন্ত্রণ","সানন্দে আপনাকে আমন্ত্রণ জানাই"],"ta":["இரு வீட்டாரும் இணைந்து","மகிழ்ச்சியுடன் தங்களை அழைக்கிறோம்"]},"message":{"mr":["यांच्या शुभविवाहास आपली उपस्थिती प्रार्थनीय आहे.","आपल्या आशीर्वादानेच आमचा दिवस पूर्ण होईल."],"bn":["এর শুভ পরিণয়ে আপনার উপস্থিতি একান্ত কাম্য।","আপনার আশীর্বাদেই আমাদের দিনটি পূর্ণ হবে।"],"ta":["இவர்களின் திருமணத்திற்கு தங்கள் வருகையை அன்புடன் வேண்டுகிறோம்.","தங்கள் ஆசீர்வாதமே எங்கள் நாளை நிறைவாக்கும்."]}},"mubarak":{"title":{"mr":["लग्नाच्या हार्दिक शुभेच्छा!","शुभविवाहाच्या शुभेच्छा!"],"bn":["শুভ বিবাহের অভিনন্দন!","বিয়ের দিনের শুভেচ্ছা!"],"ta":["திருமண வாழ்த்துகள்!","இனிய திருமண நல்வாழ்த்துகள்!"]},"message":{"mr":["आयुष्यभर प्रेम, हास्य आणि सहवास लाभो, हीच सदिच्छा.","तुमचा सहप्रवास आनंदाने आणि आशीर्वादांनी भरलेला असो."],"bn":["সারাজীবন ভালোবাসা, হাসি আর একসাথে থাকার শুভকামনা।","তোমাদের পথচলা আনন্দ আর আশীর্বাদে ভরে উঠুক।"],"ta":["வாழ்நாள் முழுவதும் அன்பும் சிரிப்பும் ஒற்றுமையும் நிறைந்திருக்க வாழ்த்துகள்.","உங்கள் இல்லறப் பயணம் மகிழ்ச்சியும் ஆசீர்வாதமும் நிறைந்ததாக அமையட்டும்."]}},"congrats":{"title":{"mr":["हार्दिक अभिनंदन!","मनःपूर्वक अभिनंदन"],"bn":["অভিনন্দন!","অনেক অনেক অভিনন্দন"],"ta":["வாழ்த்துகள்!","மனமார்ந்த வாழ்த்துகள்"]},"message":{"mr":["दोन सुंदर मनांना लग्नाच्या हार्दिक शुभेच्छा. अशीच साथ कायम राहो.","दोन मनं, एक सुंदर प्रवास. तुम्हा दोघांसाठी खूप आनंद झाला!"],"bn":["দুই চমৎকার মানুষকে বিয়ের শুভেচ্ছা। চিরকাল এভাবেই পাশে থেকো।","দুটি মন, একটি সুন্দর পথচলা। তোমাদের জন্য ভীষণ খুশি!"],"ta":["இரு அழகிய உள்ளங்களுக்கு திருமண வாழ்த்துகள். என்றென்றும் இணைந்திருங்கள்.","இரு மனங்கள், ஒரு அழகான பயணம். உங்கள் இருவருக்காகவும் மிக்க மகிழ்ச்சி!"]}},"announce":{"title":{"mr":["आमचं लग्न ठरलंय!","वधू-वर"],"bn":["আমাদের বিয়ে!","বর-কনে"],"ta":["எங்களுக்குத் திருமணம்!","மணமக்கள்"]},"message":{"mr":["तारीख लक्षात ठेवा आणि आमच्या आनंदात सहभागी व्हा.","आयुष्यभराच्या साथीची उलटगणती सुरू."],"bn":["তারিখটা মনে রাখুন, আমাদের আনন্দে সামিল হোন।","চিরসাথী হওয়ার দিন গোনা শুরু।"],"ta":["தேதியைக் குறித்துக்கொண்டு எங்களுடன் கொண்டாட வாருங்கள்.","என்றென்றும் இணையும் நாளுக்காக நாட்களை எண்ணத் தொடங்கிவிட்டோம்."]}},"countdown":{"title":{"mr":["उलटगणती सुरू झाली","आता फक्त काही दिवस!"],"bn":["দিন গোনা শুরু","আর মাত্র কয়েকটা দিন!"],"ta":["நாட்களை எண்ணத் தொடங்கிவிட்டோம்","இன்னும் சில நாட்களே!"]},"message":{"mr":["शुभविवाहाला","आमच्या खास दिवसाला"],"bn":["শুভ বিবাহের অপেক্ষায়","বিশেষ দিনটির অপেক্ষায়"],"ta":["திருமண நாளுக்கு","எங்கள் சிறப்பு நாளுக்கு"]}},"haldi":{"title":{"mr":["हळदी समारंभ"],"bn":["গায়ে হলুদ"],"ta":["ஹல்தி விழா"]},"kicker":{"mr":["या, हळदीचा रंग उधळूया","हळदी समारंभास आपले सस्नेह निमंत्रण"],"bn":["এসো, হলুদের রঙে রাঙাই","গায়ে হলুদে আপনার সাদর আমন্ত্রণ"],"ta":["வாருங்கள், மஞ்சள் வண்ணம் சேர்ப்போம்","ஹல்தி விழாவிற்கு அன்புடன் அழைக்கிறோம்"]},"message":{"mr":["पिवळे कपडे घाला, हसू घेऊन या!","आपल्या उपस्थितीने सोहळा अधिक रंगतदार होईल."],"bn":["হলুদ পরে আসুন, সঙ্গে আনুন হাসি!","আপনার উপস্থিতিতে অনুষ্ঠান আরও উজ্জ্বল হবে।"],"ta":["மஞ்சள் உடை அணிந்து, புன்னகையுடன் வாருங்கள்!","தங்கள் வருகை விழாவை மேலும் சிறப்பாக்கும்."]}},"mehendi":{"title":{"mr":["मेहंदी सोहळा","मेहंदीची रात्र"],"bn":["মেহেন্দি অনুষ্ঠান","মেহেন্দি সন্ধ্যা"],"ta":["மெஹந்தி விழா","மெஹந்தி இரவு"]},"kicker":{"mr":["मेहंदी, गाणी आणि नाचाची संध्याकाळ","मेहंदी सोहळ्यास आपले सस्नेह निमंत्रण"],"bn":["মেহেন্দি, গান আর নাচের সন্ধ্যা","মেহেন্দি অনুষ্ঠানে আপনার সাদর আমন্ত্রণ"],"ta":["மெஹந்தி, இசை, நடனம் நிறைந்த மாலை","மெஹந்தி விழாவிற்கு அன்புடன் அழைக்கிறோம்"]},"message":{"mr":["नाचायच्या तयारीनेच या!","आपल्या उपस्थितीने संध्याकाळ खास होईल."],"bn":["নাচের জন্য তৈরি হয়ে আসুন!","আপনার উপস্থিতিতে সন্ধ্যাটা বিশেষ হয়ে উঠবে।"],"ta":["ஆடத் தயாராக வாருங்கள்!","தங்கள் வருகை இந்த மாலையைச் சிறப்பாக்கும்."]}},"sangeet":{"title":{"mr":["संगीत संध्या"],"bn":["সংগীত সন্ধ্যা"],"ta":["சங்கீத் இரவு"]},"kicker":{"mr":["गाणी-नाचाची धमाल रात्र","संगीत, नृत्य आणि जल्लोष"],"bn":["গানে-নাচে মাতোয়ারা রাত","গান, নাচ আর উৎসব"],"ta":["ஆடல் பாடலுடன் ஒரு இனிய இரவு","இசை, நடனம், கொண்டாட்டம்"]},"message":{"mr":["ठेका धरायला तयार होऊनच या!","गाणी, संगीत आणि आठवणींची संध्याकाळ."],"bn":["নাচতে তৈরি হয়ে আসুন!","গান আর স্মৃতিতে ভরা এক সন্ধ্যা।"],"ta":["நடனமாடத் தயாராக வாருங்கள்!","இசையும் இனிய நினைவுகளும் நிறைந்த மாலை."]}},"reception":{"title":{"mr":["स्वागत समारंभ"],"bn":["প্রীতিভোজ"],"ta":["திருமண வரவேற்பு"]},"kicker":{"mr":["नवदांपत्याच्या स्वागत समारंभास आपण अवश्य यावे","स्नेहभोजनास आपले सस्नेह निमंत्रण"],"bn":["নবদম্পতিকে আশীর্বাদ জানাতে আসুন","প্রীতিভোজে আপনার সাদর আমন্ত্রণ"],"ta":["மணமக்களை வாழ்த்த வருகை தாருங்கள்","விருந்துடன் கூடிய வரவேற்பு விழா"]},"message":{"mr":["स्नेहभोजन, संगीत आणि शुभाशीर्वाद.","आपली उपस्थिती हाच आमचा आहेर."],"bn":["ভূরিভোজ, গান আর আশীর্বাদ।","আপনার উপস্থিতিই আমাদের শ্রেষ্ঠ উপহার।"],"ta":["விருந்து, இசை, ஆசீர்வாதம்.","தங்கள் வருகையே எங்களுக்குச் சிறந்த பரிசு."]}},"engagement":{"title":{"mr":["साखरपुडा","आमचं ठरलं!"],"bn":["বাগদান","পাকা কথা হয়ে গেল!"],"ta":["நிச்சயதார்த்தம்","நிச்சயம் ஆயிற்று!"]},"kicker":{"mr":["साखरपुड्यास आपले सस्नेह निमंत्रण","दोन कुटुंबे, एक सोहळा"],"bn":["বাগদান অনুষ্ঠানে আপনার সাদর আমন্ত্রণ","দুই পরিবার, এক উৎসব"],"ta":["நிச்சயதார்த்த விழாவிற்கு அன்புடன் அழைக்கிறோம்","இரு குடும்பங்கள், ஒரு கொண்டாட்டம்"]},"message":{"mr":["आपले आशीर्वाद आमच्यासाठी अनमोल आहेत.","आयुष्यभराच्या साथीचं पहिलं पाऊल."],"bn":["আপনার আশীর্বাদ আমাদের কাছে অমূল্য।","চিরদিনের পথে প্রথম পা।"],"ta":["தங்கள் ஆசீர்வாதம் எங்களுக்கு விலைமதிப்பற்றது.","என்றென்றும் இணையும் பயணத்தின் முதல் அடி."]}},"anniversary":{"title":{"mr":["लग्नाच्या वाढदिवसाच्या शुभेच्छा!","{years} वर्षांच्या सहजीवनाच्या शुभेच्छा!"],"bn":["শুভ বিবাহবার্ষিকী!","একসাথে {years} বছর, শুভেচ্ছা!"],"ta":["இனிய திருமண நாள் வாழ்த்துகள்!","இணைந்த {years} ஆண்டுகள், வாழ்த்துகள்!"]},"message":{"mr":["तुमचं प्रेम असंच वाढत राहो, अनेक वर्षे आनंदात जावोत.","दरवर्षी अधिक घट्ट होणाऱ्या नात्याला शुभेच्छा."],"bn":["অফুরন্ত ভালোবাসা আর আরও অনেক সুখের বছরের শুভকামনা।","প্রতি বছর আরও গভীর হোক তোমাদের ভালোবাসা।"],"ta":["முடிவில்லா அன்பும் இன்னும் பல மகிழ்ச்சியான ஆண்டுகளும் அமைய வாழ்த்துகள்.","ஒவ்வொரு ஆண்டும் உங்கள் அன்பு மேலும் வலுப்பெறட்டும்."]}},"family":{"title":{"mr":["शुभविवाह","आमच्याकडे लग्न आहे!"],"bn":["শুভ বিবাহ","আমাদের বাড়িতে বিয়ে"],"ta":["சுப முகூர்த்தம்","எங்கள் இல்லத் திருமணம்"]},"kicker":{"mr":["{from} कुटुंबीय मोठ्या आनंदाने कळवीत आहेत","आमचे कुटुंब मोठ्या आनंदाने कळवीत आहे"],"bn":["পরম আনন্দের সঙ্গে {from} পরিবার জানাচ্ছে","পরম আনন্দের সঙ্গে আমাদের পরিবার জানাচ্ছে"],"ta":["மிக்க மகிழ்ச்சியுடன் {from} குடும்பத்தினர் அறிவிக்கின்றனர்","மிக்க மகிழ்ச்சியுடன் எங்கள் குடும்பம் அறிவிக்கிறது"]},"message":{"mr":["आपली उपस्थिती व आशीर्वाद प्रार्थनीय आहेत.","या, आमच्या आनंदात सहभागी व्हा."],"bn":["আপনার উপস্থিতি ও আশীর্বাদ একান্ত কাম্য।","আসুন, আমাদের আনন্দে সামিল হোন।"],"ta":["தங்கள் வருகையையும் ஆசீர்வாதத்தையும் வேண்டுகிறோம்.","வாருங்கள், எங்கள் மகிழ்ச்சியில் பங்கு கொள்ளுங்கள்."]}},"thankyou":{"title":{"mr":["धन्यवाद!","मनःपूर्वक आभार"],"bn":["ধন্যবাদ!","আন্তরিক কৃতজ্ঞতা"],"ta":["நன்றி!","மனமார்ந்த நன்றி"]},"message":{"mr":["आमच्या खास दिवसात सहभागी होऊन प्रेम व आशीर्वाद दिल्याबद्दल मनःपूर्वक धन्यवाद.","आपल्या उपस्थितीमुळे आमचा दिवस अविस्मरणीय झाला."],"bn":["আমাদের বিশেষ দিনে পাশে থেকে ভালোবাসা ও আশীর্বাদ দেওয়ার জন্য ধন্যবাদ।","আপনার উপস্থিতি আমাদের দিনটাকে অবিস্মরণীয় করে তুলেছে।"],"ta":["எங்கள் சிறப்பு நாளில் பங்கேற்று அன்பும் ஆசீர்வாதமும் வழங்கியதற்கு நன்றி.","தங்கள் வருகை எங்கள் நாளை மறக்க முடியாததாக்கியது."]}},"status":{"title":{"mr":["लग्नाचा आठवडा सुरू!","लगीनघाई सुरू!"],"bn":["বিয়ের সপ্তাহ শুরু!","বিয়েবাড়ি জমজমাট!"],"ta":["திருமண வாரம் வந்தாச்சு!","வீட்டில் கல்யாணக் களை!"]},"message":{"mr":["तुम्हा सगळ्यांसोबत धमाल करायची आतुरता!","नाचायची तयारी करून ठेवा!"],"bn":["সবার সঙ্গে আনন্দ করার অপেক্ষায়!","নাচের জন্য তৈরি থাকুন!"],"ta":["உங்கள் அனைவருடனும் கொண்டாட ஆவலாக இருக்கிறோம்!","ஆடத் தயாராகுங்கள்!"]}}},"connector":{"mr":"आणि","bn":"ও","ta":"&"},"count":{"mr":{"today":"आज शुभविवाह!","days":"दिवस बाकी","day":"दिवस बाकी"},"bn":{"today":"আজ শুভ বিবাহ!","days":"দিন বাকি","day":"দিন বাকি"},"ta":{"today":"இன்று திருமணம்!","days":"நாட்கள் உள்ளன","day":"நாள் உள்ளது"}},"from":{"mr":{"greeting":"शुभेच्छुक: {from}","invite":"निमंत्रक: {from}"},"bn":{"greeting":"শুভেচ্ছাসহ, {from}","invite":"বিনীত: {from}"},"ta":{"greeting":"அன்புடன், {from}","invite":"அன்புடன் அழைக்கும் {from}"}}}/*END*/;
  for (const [type, slots] of Object.entries(REGIONAL.copy)) for (const [slot, by] of Object.entries(slots)) if (COPY[type]?.[slot]) Object.assign(COPY[type][slot], by);
  const LANGS = ["en", "hi", "hinglish", "mr", "bn", "ta"];

  const CONNECTOR = { en: "&", hi: "संग", hinglish: "weds", ...REGIONAL.connector };
  const COUNT_UNIT = {
    en: (d) => (d === 0 ? "Today is the day!" : d === 1 ? "day to go" : "days to go"),
    hi: (d) => (d === 0 ? "आज शादी है!" : "दिन बाकी"),
    hinglish: (d) => (d === 0 ? "Aaj shaadi hai!" : "din baaki"),
  };
  for (const [l, c] of Object.entries(REGIONAL.count)) COUNT_UNIT[l] = (d) => (d === 0 ? c.today : d === 1 ? c.day || c.days : c.days);
  // The sign-off with the sender's name: "greeting" cards (wishes) and "invite" cards (the inviting family).
  const FROM = {
    en: { greeting: "With love, {from}", invite: "With love, {from}" },
    hi: { greeting: "शुभेच्छु: {from}", invite: "निवेदक: {from}" },
    hinglish: { greeting: "With love, {from}", invite: "Nivedak: {from}" },
    ...REGIONAL.from,
  };
  const fromLine = (lang, kind, from) => (FROM[lang] || FROM.en)[kind].replace("{from}", from);

  // Optional blessing line: the person chooses one that fits their family. Nothing religious by default.
  const BLESSINGS = {
    none: { en: "None", hi: "कोई नहीं", text: "" },
    ganesh: { en: "Shri Ganeshaya Namah", hi: "श्री गणेशाय नमः", text: "॥ श्री गणेशाय नमः ॥" },
    bismillah: { en: "Bismillah", hi: "बिस्मिल्लाह", text: "بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ" },
    ikonkar: { en: "Ik Onkar", hi: "इक ओंकार", text: "ੴ ਸਤਿ ਨਾਮੁ" },
    church: { en: "With God's blessings", hi: "ईश्वर की कृपा से", text: "With God's blessings" },
    jain: { en: "Jai Jinendra", hi: "जय जिनेन्द्र", text: "॥ जय जिनेन्द्र ॥" },
  };

  // Styles: colours, fonts and the ornament painter. "inkFill" may be a gradient factory.
  const STYLES = {
    traditional: { en: "Traditional", hi: "पारंपरिक", bg: ["#86202F", "#4A0C16"], ink: "#F8E9C6", accent: "#E2B95B", soft: "rgba(226,185,91,.35)", display: "Cormorant Garamond", script: "Great Vibes", body: "Mukta", hiDisplay: "Rozha One", hiBody: "Tiro Devanagari Hindi" },
    rajasthani: { en: "Royal Rajasthani", hi: "राजस्थानी शाही", bg: ["#A3174F", "#5E0A2D"], ink: "#FCE9C8", accent: "#F2BE4C", soft: "rgba(242,190,76,.35)", display: "Cinzel", script: "Great Vibes", body: "Mukta", hiDisplay: "Yatra One", hiBody: "Tiro Devanagari Hindi" },
    minimal: { en: "Minimal modern", hi: "सादा आधुनिक", bg: ["#FCF9F3", "#F3ECE0"], ink: "#2A1A16", accent: "#B8893A", soft: "rgba(184,137,58,.35)", display: "Cormorant Garamond", script: "Cormorant Garamond", scriptItalic: true, body: "Mukta", hiDisplay: "Tiro Devanagari Hindi", hiBody: "Mukta" },
    floral: { en: "Floral", hi: "फूलों वाला", bg: ["#FDF1EC", "#F7DCD5"], ink: "#5A2A31", accent: "#C26A78", soft: "rgba(194,106,120,.3)", display: "Playfair Display", script: "Great Vibes", body: "Mukta", hiDisplay: "Rozha One", hiBody: "Mukta" },
    gold: { en: "Luxury gold", hi: "शाही सुनहरा", bg: ["#1D1813", "#0C0A08"], ink: "#E9CD82", accent: "#D4AF37", soft: "rgba(212,175,55,.3)", display: "Cinzel", script: "Great Vibes", body: "Mukta", hiDisplay: "Rozha One", hiBody: "Tiro Devanagari Hindi", goldText: true },
    south: { en: "South Indian", hi: "दक्षिण भारतीय", bg: ["#0F4A36", "#083024"], ink: "#FBEFD2", accent: "#E5B94E", soft: "rgba(229,185,78,.35)", display: "Cormorant Garamond", script: "Great Vibes", body: "Mukta", hiDisplay: "Rozha One", hiBody: "Tiro Devanagari Hindi" },
    punjabi: { en: "Punjabi", hi: "पंजाबी", bg: ["#FFF3DE", "#FBE3BC"], ink: "#7A1F2B", accent: "#E4572E", soft: "rgba(228,87,46,.3)", display: "Playfair Display", script: "Great Vibes", body: "Mukta", hiDisplay: "Yatra One", hiBody: "Mukta" },
    muslim: { en: "Nikah / Muslim", hi: "निकाह", bg: ["#0F4640", "#082B27"], ink: "#F5E7C6", accent: "#D9B45E", soft: "rgba(217,180,94,.32)", display: "Cormorant Garamond", script: "Great Vibes", body: "Mukta", hiDisplay: "Rozha One", hiBody: "Tiro Devanagari Hindi" },
    pastel: { en: "Contemporary pastel", hi: "पेस्टल", bg: ["#F4EFFA", "#EAF5F1"], ink: "#3B2F4A", accent: "#9B7BC6", soft: "rgba(155,123,198,.3)", display: "Playfair Display", script: "Great Vibes", body: "Poppins", hiDisplay: "Poppins", hiBody: "Poppins" },
  };

  const DEVANAGARI = /[ऀ-ॿ]/;
  const BENGALI = /[\u0980-\u09FF]/;
  const TAMIL = /[\u0B80-\u0BFF]/;
  const INDIC = /[\u0900-\u0DFF]/; // any Indian script: no capitals, no letter spacing
  const ARABIC = /[؀-ۿ]/;
  const GURMUKHI = /[਀-੿]/;

  function fontFor(style, role, text) {
    if (ARABIC.test(text)) return "Amiri";
    if (GURMUKHI.test(text)) return "Noto Sans Gurmukhi";
    if (DEVANAGARI.test(text)) return role === "body" ? style.hiBody : style.hiDisplay;
    if (BENGALI.test(text)) return role === "body" ? "Hind Siliguri" : role === "script" ? "Galada" : "Tiro Bangla";
    if (TAMIL.test(text)) return role === "body" ? "Hind Madurai" : "Tiro Tamil";
    return role === "script" ? style.script : role === "display" ? style.display : style.body;
  }

  function fill(text, s) {
    return text.replace(/\{(\w+)\}/g, (_, k) => (s[k] == null ? "" : String(s[k]).trim()));
  }
  function needs(text, s) {
    return (text.match(/\{(\w+)\}/g) || []).every((m) => String(s[m.slice(1, -1)] || "").trim());
  }
  /// Options for one copy slot, filled in, skipping ones that need a missing value.
  function options(type, slot, lang, s = {}) {
    const list = COPY[type]?.[slot]?.[lang] || COPY[type]?.[slot]?.en || [];
    return list.filter((t) => needs(t, s)).map((t) => fill(t, s));
  }

  function daysUntil(iso) {
    if (!iso) return null;
    const target = new Date(`${iso}T00:00:00`);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    return Math.round((target - today) / 86400000);
  }

  function dateLine(s) {
    const lang = ["hi", "mr", "bn", "ta"].includes(s.lang) ? s.lang : "en";
    const W = window.Wedding;
    const d = W ? W.formatDate(s.date, lang) : s.date;
    const t = W ? W.formatTime(s.time, lang) : s.time;
    return [d, t].filter(Boolean).join(" · ");
  }

  // ---------- drawing helpers ----------
  function wrap(ctx, text, maxW) {
    const words = String(text).split(/\s+/).filter(Boolean);
    const lines = [];
    let line = "";
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width <= maxW || !line) line = test;
      else { lines.push(line); line = w; }
    }
    if (line) lines.push(line);
    return lines;
  }

  const SINGLE_WEIGHT = ["Rozha One", "Yatra One", "Tiro Devanagari Hindi", "Great Vibes", "Amiri", "Galada", "Tiro Bangla", "Tiro Tamil"];
  function setFont(ctx, b, size) {
    const weight = SINGLE_WEIGHT.includes(b.family) ? 400 : b.weight || 400;
    ctx.font = `${b.italic ? "italic " : ""}${weight} ${size}px "${b.family}", "Mukta", serif`;
    // letter-spacing breaks Devanagari/Gurmukhi/Arabic joins, so it's only used on Latin text
    const track = b.tracking && !/[\u0600-\u06FF\u0900-\u0DFF]/.test(b.text || "");
    try { ctx.letterSpacing = track ? `${b.tracking * size}px` : "0px"; } catch {}
  }

  /// Lays out blocks; shrinks everything until it fits the height.
  function layout(ctx, blocks, maxW, maxH) {
    let scale = 1;
    for (let pass = 0; pass < 14; pass++) {
      let total = 0;
      const laid = blocks.map((b) => {
        if (b.kind === "photo" || b.kind === "gap" || b.kind === "rule") {
          const h = (b.size || 0) * scale;
          total += h + (b.after || 0) * scale;
          return { ...b, h: h };
        }
        let size = b.size * scale;
        setFont(ctx, b, size);
        let lines = b.noWrap ? [b.text] : wrap(ctx, b.upper ? b.text.toUpperCase() : b.text, maxW);
        // a single long word, or a no-wrap line, shrinks to fit the width
        let widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
        while (widest > maxW && size > 14) { size *= 0.94; setFont(ctx, b, size); widest = Math.max(...lines.map((l) => ctx.measureText(l).width)); }
        if (b.maxLines && lines.length > b.maxLines) {
          lines = lines.slice(0, b.maxLines);
          lines[lines.length - 1] = lines[lines.length - 1].replace(/\s*\S*$/, "…");
        }
        const lh = size * (b.leading || 1.25);
        const h = lines.length * lh;
        total += h + (b.after || 0) * scale;
        return { ...b, lines, size, lh, h };
      });
      if (total <= maxH || pass === 13) return { laid, total, scale };
      scale *= 0.93;
    }
  }

  function textFill(ctx, style, color, y, h, W) {
    if (style.goldText && color === "ink") {
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, "#F6E3A6"); g.addColorStop(0.5, "#D4AF37"); g.addColorStop(1, "#A97C22");
      return g;
    }
    return color === "accent" ? style.accent : color === "soft" ? style.soft : style.ink;
  }

  function drawBlocks(ctx, style, laid, cx, top, W) {
    let y = top;
    for (const b of laid) {
      if (b.kind === "gap") { y += b.h + (b.after || 0); continue; }
      if (b.kind === "rule") {
        drawDivider(ctx, style, cx, y + b.h / 2, Math.min(W * 0.36, 300));
        y += b.h + (b.after || 0);
        continue;
      }
      if (b.kind === "photo") {
        drawPhoto(ctx, style, b.image, cx, y + b.h / 2, b.h / 2, b.shape);
        y += b.h + (b.after || 0);
        continue;
      }
      setFont(ctx, b, b.size);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = textFill(ctx, style, b.color || "ink", y, b.h, W);
      b.lines.forEach((line, i) => ctx.fillText(line, cx, y + b.lh * (i + 0.5)));
      y += b.h + (b.after || 0);
    }
  }

  function drawDivider(ctx, style, cx, y, w) {
    ctx.save();
    ctx.strokeStyle = style.accent; ctx.fillStyle = style.accent; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - w / 2, y); ctx.lineTo(cx - 18, y); ctx.moveTo(cx + 18, y); ctx.lineTo(cx + w / 2, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, y - 10); ctx.lineTo(cx + 10, y); ctx.lineTo(cx, y + 10); ctx.lineTo(cx - 10, y); ctx.closePath(); ctx.fill();
    [-1, 1].forEach((d) => { ctx.beginPath(); ctx.arc(cx + d * (w / 2 + 8), y, 4, 0, Math.PI * 2); ctx.fill(); });
    ctx.restore();
  }

  function drawPhoto(ctx, style, img, cx, cy, r, shape = "circle") {
    ctx.save();
    ctx.beginPath();
    if (shape === "arch") {
      const w = r * 1.6, h = r * 2;
      ctx.moveTo(cx - w / 2, cy + h / 2); ctx.lineTo(cx - w / 2, cy - h / 2 + w / 2);
      ctx.arc(cx, cy - h / 2 + w / 2, w / 2, Math.PI, 0); ctx.lineTo(cx + w / 2, cy + h / 2); ctx.closePath();
    } else ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.save(); ctx.clip();
    const box = shape === "arch" ? { w: r * 1.6, h: r * 2 } : { w: r * 2, h: r * 2 };
    const s = Math.max(box.w / img.width, box.h / img.height);
    const iw = img.width * s, ih = img.height * s;
    ctx.drawImage(img, cx - iw / 2, cy - ih / 2 - (shape === "arch" ? 0 : ih * 0.04), iw, ih);
    ctx.restore();
    ctx.lineWidth = 8; ctx.strokeStyle = style.accent; ctx.stroke();
    ctx.lineWidth = 2; ctx.strokeStyle = style.soft;
    ctx.beginPath();
    if (shape === "arch") { /* single ring is enough for the arch */ } else { ctx.arc(cx, cy, r + 14, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
  }

  // ---------- ornaments, one per style ----------
  function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

  function background(ctx, st, W, H) {
    const g = ctx.createRadialGradient(W / 2, H * 0.38, 40, W / 2, H * 0.5, Math.max(W, H) * 0.8);
    g.addColorStop(0, st.bg[0]); g.addColorStop(1, st.bg[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  function frame(ctx, color, inset, W, H, lw = 3, radius = 0) {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw;
    ctx.beginPath();
    if (ctx.roundRect && radius) ctx.roundRect(inset, inset, W - inset * 2, H - inset * 2, radius);
    else ctx.rect(inset, inset, W - inset * 2, H - inset * 2);
    ctx.stroke(); ctx.restore();
  }

  function paisleyCorner(ctx, st, x, y, sx, sy, size) {
    ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy);
    ctx.strokeStyle = st.accent; ctx.fillStyle = st.accent; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, size); ctx.quadraticCurveTo(0, 0, size, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(size * 0.25, size * 0.25);
    ctx.bezierCurveTo(size * 0.7, size * 0.05, size * 0.75, size * 0.55, size * 0.42, size * 0.5);
    ctx.bezierCurveTo(size * 0.2, size * 0.46, size * 0.28, size * 0.3, size * 0.4, size * 0.34);
    ctx.stroke();
    [[0.12, 0.62], [0.62, 0.12], [0.2, 0.85], [0.85, 0.2]].forEach(([a, b]) => { ctx.beginPath(); ctx.arc(size * a, size * b, 5, 0, Math.PI * 2); ctx.fill(); });
    ctx.restore();
  }

  function toran(ctx, st, W, y, count) {
    const step = W / count;
    ctx.save();
    ctx.strokeStyle = st.accent; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, y);
    for (let i = 0; i <= count; i++) ctx.quadraticCurveTo(i * step - step / 2, y + 26, i * step, y);
    ctx.stroke();
    for (let i = 0; i < count; i++) {
      const x = i * step + step / 2;
      const len = 40 + (i % 2) * 30;
      ctx.beginPath(); ctx.moveTo(x, y + 12); ctx.lineTo(x, y + len); ctx.stroke();
      ["#F4A62A", "#F7C948", "#E8702A"].forEach((c, k) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y + len + k * 16, 9 - k, 0, Math.PI * 2); ctx.fill(); });
      ctx.fillStyle = "#3E7D3A"; ctx.beginPath(); ctx.ellipse(x, y + len + 50, 7, 14, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function mandala(ctx, st, cx, cy, r) {
    ctx.save(); ctx.translate(cx, cy); ctx.strokeStyle = st.accent; ctx.lineWidth = 2;
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(0, 0, r * (0.35 + k * 0.3), 0, Math.PI * 2); ctx.stroke(); }
    for (let i = 0; i < 16; i++) {
      ctx.rotate(Math.PI / 8);
      ctx.beginPath(); ctx.ellipse(0, -r * 0.8, r * 0.09, r * 0.22, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  function arch(ctx, color, cx, top, w, bottom, lw = 3) {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(cx - w / 2, bottom); ctx.lineTo(cx - w / 2, top + w * 0.45);
    ctx.quadraticCurveTo(cx - w / 2, top + w * 0.12, cx, top); ctx.quadraticCurveTo(cx + w / 2, top + w * 0.12, cx + w / 2, top + w * 0.45);
    ctx.lineTo(cx + w / 2, bottom); ctx.stroke(); ctx.restore();
  }

  function flower(ctx, x, y, r, petal, center, rot = 0) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = petal;
    for (let i = 0; i < 5; i++) { ctx.rotate((Math.PI * 2) / 5); ctx.beginPath(); ctx.ellipse(0, -r * 0.55, r * 0.38, r * 0.6, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = center; ctx.beginPath(); ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function leaf(ctx, x, y, len, rot, color) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * 0.5, -len * 0.3, len, 0); ctx.quadraticCurveTo(len * 0.5, len * 0.3, 0, 0); ctx.fill(); ctx.restore();
  }
  function bouquet(ctx, x, y, scale, seed) {
    const r = rng(seed);
    for (let i = 0; i < 7; i++) leaf(ctx, x + (r() - 0.5) * 160 * scale, y + (r() - 0.5) * 160 * scale, 90 * scale, r() * Math.PI * 2, i % 2 ? "#8BAA7E" : "#6E9466");
    const cols = [["#E8A0A8", "#F6D27A"], ["#F3C1C6", "#E8A0A8"], ["#FFFFFF", "#F6D27A"], ["#D97C8A", "#FCE7A6"]];
    for (let i = 0; i < 6; i++) { const c = cols[i % cols.length]; flower(ctx, x + (r() - 0.5) * 190 * scale, y + (r() - 0.5) * 190 * scale, (38 + r() * 30) * scale, c[0], c[1], r() * 3); }
  }

  function starPattern(ctx, color, cx, cy, r) {
    ctx.save(); ctx.translate(cx, cy); ctx.strokeStyle = color; ctx.lineWidth = 2;
    for (let k = 0; k < 2; k++) { ctx.save(); ctx.rotate(k * Math.PI / 4); ctx.strokeRect(-r / 2, -r / 2, r, r); ctx.restore(); }
    ctx.restore();
  }

  function band(ctx, y, h, W, colors, pattern) {
    ctx.save(); ctx.fillStyle = colors[0]; ctx.fillRect(0, y, W, h);
    const n = Math.ceil(W / h) + 1;
    for (let i = 0; i < n; i++) pattern(i * h + h / 2, y + h / 2, h, i);
    ctx.restore();
  }

  const ORNAMENT = {
    traditional(ctx, st, W, H) {
      frame(ctx, st.accent, 34, W, H, 3); frame(ctx, st.soft, 50, W, H, 1.5);
      const s = Math.min(W, H) * 0.16;
      paisleyCorner(ctx, st, 62, 62, 1, 1, s); paisleyCorner(ctx, st, W - 62, 62, -1, 1, s);
      paisleyCorner(ctx, st, 62, H - 62, 1, -1, s); paisleyCorner(ctx, st, W - 62, H - 62, -1, -1, s);
      toran(ctx, st, W, 50, 9);
      ctx.globalAlpha = 0.25; mandala(ctx, st, W / 2, H - 60, 120); ctx.globalAlpha = 1;
    },
    rajasthani(ctx, st, W, H) {
      band(ctx, 0, 46, W, ["#5E0A2D"], (x, y, h, i) => { ctx.fillStyle = i % 2 ? "#F2BE4C" : "#2E8B7A"; ctx.beginPath(); ctx.moveTo(x - h / 2, y + h / 2); ctx.lineTo(x, y - h / 2); ctx.lineTo(x + h / 2, y + h / 2); ctx.fill(); });
      band(ctx, H - 46, 46, W, ["#5E0A2D"], (x, y, h, i) => { ctx.fillStyle = i % 2 ? "#F2BE4C" : "#2E8B7A"; ctx.beginPath(); ctx.moveTo(x - h / 2, y - h / 2); ctx.lineTo(x, y + h / 2); ctx.lineTo(x + h / 2, y - h / 2); ctx.fill(); });
      const w = W - 150;
      arch(ctx, st.accent, W / 2, 110, w, H - 100, 4); arch(ctx, st.soft, W / 2, 132, w - 40, H - 100, 2);
      ctx.fillStyle = st.accent;
      for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(W / 2 - 160 + i * 40, 94, 5, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 0.18; mandala(ctx, st, 75, H / 2, 70); mandala(ctx, st, W - 75, H / 2, 70); ctx.globalAlpha = 1;
    },
    minimal(ctx, st, W, H) {
      frame(ctx, st.accent, 64, W, H, 1.5);
      ctx.save(); ctx.strokeStyle = st.accent; ctx.lineWidth = 2;
      const y = 120; ctx.beginPath(); ctx.moveTo(W / 2, y - 26); ctx.lineTo(W / 2, y + 26); ctx.stroke();
      leaf(ctx, W / 2, y, 34, -Math.PI / 4, st.accent); leaf(ctx, W / 2, y + 12, 34, -Math.PI * 3 / 4, st.accent);
      ctx.restore();
    },
    floral(ctx, st, W, H) {
      const sc = Math.min(W, H) / 1080;
      bouquet(ctx, 70, 70, sc * 1.25, 7); bouquet(ctx, W - 70, H - 70, sc * 1.25, 11);
      bouquet(ctx, W - 40, 40, sc * 0.6, 3); bouquet(ctx, 40, H - 40, sc * 0.6, 5);
      frame(ctx, st.soft, 44, W, H, 2, 24);
    },
    gold(ctx, st, W, H) {
      frame(ctx, st.accent, 40, W, H, 2); frame(ctx, st.accent, 54, W, H, 1);
      ctx.save(); ctx.strokeStyle = st.accent; ctx.lineWidth = 2;
      [[54, 54, 1, 1], [W - 54, 54, -1, 1], [54, H - 54, 1, -1], [W - 54, H - 54, -1, -1]].forEach(([x, y, sx, sy]) => {
        ctx.beginPath(); ctx.moveTo(x, y + sy * 70); ctx.lineTo(x + sx * 24, y + sy * 70); ctx.lineTo(x + sx * 24, y + sy * 24); ctx.lineTo(x + sx * 70, y + sy * 24); ctx.lineTo(x + sx * 70, y); ctx.stroke();
      });
      ctx.globalAlpha = 0.35;
      for (let i = 0; i < 25; i++) { const a = Math.PI + (i / 24) * Math.PI; ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(a) * 40, 150 + Math.sin(a) * 40); ctx.lineTo(W / 2 + Math.cos(a) * 110, 150 + Math.sin(a) * 110); ctx.stroke(); }
      ctx.restore();
    },
    south(ctx, st, W, H) {
      const temple = (x, y, h, i, up) => { ctx.fillStyle = i % 2 ? "#E5B94E" : "#8E1B2C"; ctx.beginPath(); const d = up ? -1 : 1; ctx.moveTo(x - h / 2, y - d * h / 2); ctx.lineTo(x - h / 4, y + d * h * 0.1); ctx.lineTo(x, y + d * h / 2); ctx.lineTo(x + h / 4, y + d * h * 0.1); ctx.lineTo(x + h / 2, y - d * h / 2); ctx.fill(); };
      band(ctx, 0, 70, W, ["#8E1B2C"], (x, y, h, i) => temple(x, y, h * 0.8, i, false));
      band(ctx, H - 70, 70, W, ["#8E1B2C"], (x, y, h, i) => temple(x, y, h * 0.8, i, true));
      ctx.fillStyle = st.accent; ctx.fillRect(0, 70, W, 6); ctx.fillRect(0, H - 76, W, 6);
      ctx.save(); ctx.fillStyle = st.accent; ctx.globalAlpha = 0.7;
      for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) if (Math.abs(r) + Math.abs(c) <= 2) { ctx.beginPath(); ctx.arc(W / 2 + c * 18, 130 + r * 18, 4, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
      frame(ctx, st.soft, 96, W, H, 1.5);
    },
    punjabi(ctx, st, W, H) {
      const phulkari = (x, y, h, i) => { const c = ["#E4572E", "#F7B32B", "#D7263D", "#F25F9C"][i % 4]; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, y - h * 0.42); ctx.lineTo(x + h * 0.42, y); ctx.lineTo(x, y + h * 0.42); ctx.lineTo(x - h * 0.42, y); ctx.fill(); ctx.fillStyle = "#FFF3DE"; ctx.fillRect(x - 4, y - 4, 8, 8); };
      band(ctx, 0, 64, W, ["#8E1B2C"], phulkari); band(ctx, H - 64, 64, W, ["#8E1B2C"], phulkari);
      frame(ctx, st.accent, 84, W, H, 2);
      ctx.save(); ctx.fillStyle = st.accent;
      for (let i = 0; i < 4; i++) { const x = [100, W - 100][i % 2], y = [100, H - 100][i >> 1]; ctx.beginPath(); ctx.moveTo(x, y - 14); ctx.lineTo(x + 14, y); ctx.lineTo(x, y + 14); ctx.lineTo(x - 14, y); ctx.fill(); }
      ctx.restore();
    },
    muslim(ctx, st, W, H) {
      ctx.save(); ctx.globalAlpha = 0.13;
      for (let y = 40; y < H; y += 90) for (let x = 40; x < W; x += 90) starPattern(ctx, st.accent, x, y, 42);
      ctx.restore();
      ctx.save(); ctx.fillStyle = st.bg[1]; ctx.globalAlpha = 0.85; ctx.beginPath();
      const w = W - 170, top = 120; ctx.moveTo(W / 2 - w / 2, H - 90); ctx.lineTo(W / 2 - w / 2, top + w * 0.45);
      ctx.quadraticCurveTo(W / 2 - w / 2, top + w * 0.1, W / 2, top - 10); ctx.quadraticCurveTo(W / 2 + w / 2, top + w * 0.1, W / 2 + w / 2, top + w * 0.45); ctx.lineTo(W / 2 + w / 2, H - 90); ctx.closePath(); ctx.fill(); ctx.restore();
      arch(ctx, st.accent, W / 2, 110, W - 170, H - 90, 3); arch(ctx, st.soft, W / 2, 134, W - 210, H - 90, 1.5);
      frame(ctx, st.accent, 36, W, H, 2);
    },
    pastel(ctx, st, W, H) {
      const blob = (x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.82, 0.4, 0, Math.PI * 2); ctx.fill(); };
      blob(W * 0.08, H * 0.1, W * 0.32, "rgba(252,212,196,.75)"); blob(W * 0.95, H * 0.2, W * 0.24, "rgba(204,236,224,.8)");
      blob(W * 0.9, H * 0.94, W * 0.34, "rgba(222,206,244,.8)"); blob(W * 0.05, H * 0.86, W * 0.2, "rgba(252,232,176,.7)");
      ctx.save(); ctx.fillStyle = st.accent; const r = rng(4);
      for (let i = 0; i < 10; i++) { const x = 80 + r() * (W - 160), y = 60 + r() * (H - 120); if (Math.abs(x - W / 2) < W * 0.3 && y > H * 0.2 && y < H * 0.8) continue; ctx.save(); ctx.translate(x, y); ctx.beginPath(); for (let k = 0; k < 4; k++) { ctx.rotate(Math.PI / 2); ctx.quadraticCurveTo(0, 0, 0, -14); ctx.quadraticCurveTo(0, 0, 3, 0); } ctx.fill(); ctx.restore(); }
      ctx.restore();
    },
  };

  // ---------- fonts ----------
  const loaded = new Set();
  async function ensureFonts(style, texts) {
    if (!document.fonts) return;
    const want = new Set();
    for (const t of texts) {
      if (!t) continue;
      ["display", "script", "body"].forEach((role) => want.add(`${fontFor(style, role, t)}|${t.slice(0, 12)}`));
    }
    await Promise.all([...want].map(async (k) => {
      if (loaded.has(k)) return;
      const [fam, sample] = k.split("|");
      try { await Promise.all([document.fonts.load(`400 40px "${fam}"`, sample), document.fonts.load(`700 40px "${fam}"`, sample), document.fonts.load(`italic 400 40px "${fam}"`, sample)]); } catch {}
      loaded.add(k);
    }));
  }

  // ---------- build the text blocks for a card ----------
  function blocksFor(s, st, W, H) {
    const type = TYPES.find((t) => t.id === s.type) || TYPES[0];
    const lang = LANGS.includes(s.lang) ? s.lang : "en";
    const b = [];
    const disp = (text, size, extra = {}) => ({ text, family: fontFor(st, "display", text), weight: 700, size, ...extra });
    const body = (text, size, extra = {}) => ({ text, family: fontFor(st, "body", text), weight: 400, size, ...extra });
    const script = (text, size, extra = {}) => {
      const fam = fontFor(st, "script", text);
      return { text, family: fam, weight: fam === "Great Vibes" ? 400 : 600, italic: st.scriptItalic && fam === st.script, size: fam === "Great Vibes" ? size * 1.12 : size * 0.86, leading: 1.08, ...extra };
    };
    const blessing = BLESSINGS[s.blessing || "none"]?.text;
    if (blessing) b.push(body(blessing, 34, { color: "accent", after: 22, weight: 600 }));

    const names = [s.bride, s.groom].map((n) => (n || "").trim()).filter(Boolean);
    const photo = s.photoImg ? { kind: "photo", image: s.photoImg, size: Math.min(W, H) * (H > W * 1.5 ? 0.36 : 0.27), shape: s.photoShape || "circle", after: 36 } : null;

    if (type.layout === "countdown") {
      const d = Math.max(0, s.days ?? daysUntil(s.date) ?? 0);
      if (s.title) b.push(body(s.title, 40, { upper: !INDIC.test(s.title), tracking: 0.12, color: "accent", weight: 600, after: 30 }));
      if (photo) b.push(photo);
      if (d === 0) b.push(disp(COUNT_UNIT[lang](0), 120, { after: 30 }));
      else {
        b.push(disp(String(d), 330, { leading: 1, after: 0, color: "ink" }));
        b.push(body(COUNT_UNIT[lang](d), 64, { weight: 600, upper: lang === "en", tracking: 0.06, after: 40, color: "accent" }));
      }
      if (s.message) b.push(body(s.message, 44, { after: 34, maxLines: 3 }));
      if (names.length) b.push(script(names.join(` ${CONNECTOR[lang]} `), 110, { after: 26 }));
      const dl = dateLine({ ...s, time: "" });
      if (dl) b.push(body(dl, 38, { color: "accent", after: 0 }));
      return b;
    }

    if (type.layout === "greeting") {
      if (photo) b.push(photo);
      if (s.title) b.push(disp(s.title, 116, { leading: 1.1, after: 26, color: "ink" }));
      b.push({ kind: "rule", size: 24, after: 26 });
      if (names.length) b.push(script(names.join(` ${CONNECTOR[lang]} `), 104, { after: 30 }));
      if (s.message) b.push(body(s.message, 46, { after: 30, leading: 1.35, maxLines: 5 }));
      if (s.from) b.push(body(fromLine(lang, "greeting", s.from), 38, { color: "accent", weight: 600, after: 0 }));
      return b;
    }

    // couple layout
    if (s.title) b.push(body(s.title, 44, { upper: !INDIC.test(s.title), tracking: 0.14, color: "accent", weight: 600, after: 26 }));
    if (s.kicker) b.push(body(s.kicker, 38, { after: 30, maxLines: 3 }));
    if (photo) b.push(photo);
    if (names[0]) b.push(script(names[0], 150, { after: 4 }));
    if (names[1]) {
      b.push(body(CONNECTOR[lang], 50, { color: "accent", after: 4, weight: 600 }));
      b.push(script(names[1], 150, { after: 26 }));
    }
    if (s.message) b.push(body(s.message, 40, { after: 30, leading: 1.35, maxLines: 4 }));
    b.push({ kind: "rule", size: 24, after: 28 });
    const dl = dateLine(s);
    if (dl) b.push(body(dl, 46, { weight: 600, after: 14 }));
    if (s.venue) b.push(body(s.venue, 38, { color: "accent", after: 14, maxLines: 2 }));
    if (s.from) b.push(body(fromLine(lang, "invite", s.from), 34, { after: 0, maxLines: 2 }));
    return b;
  }

  function watermark(ctx, W, H, dark) {
    const text = window.Wedding?.SM ? "shaadimovie.com" : "Made free on inkstreak.app/create";
    ctx.save();
    ctx.font = `600 30px "Mukta", sans-serif`;
    try { ctx.letterSpacing = "0px"; } catch {}
    const w = ctx.measureText(text).width + 56, h = 56;
    const x = (W - w) / 2, y = H - h - 26;
    ctx.fillStyle = dark ? "rgba(255,255,255,.82)" : "rgba(30,15,10,.62)";
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, 28) : ctx.rect(x, y, w, h); ctx.fill();
    ctx.fillStyle = dark ? "#2A1A16" : "#FFF";
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(text, W / 2, y + h / 2 + 1);
    ctx.restore();
  }

  /// Draws a card. state: {type, style, lang, format, bride, groom, date, time, venue, from, title, kicker,
  /// message, blessing, photoImg, photoShape, watermark}
  async function render(canvas, s) {
    const f = FORMATS[s.format] || FORMATS.card;
    const st = STYLES[s.style] || STYLES.traditional;
    canvas.width = f.w; canvas.height = f.h;
    const ctx = canvas.getContext("2d");
    const grow = s.format === "story" ? 1.28 : 1;
    const blocks = blocksFor(s, st, f.w, f.h).map((b) => (b.size && b.kind !== "photo" ? { ...b, size: b.size * grow, after: (b.after || 0) * grow } : b));
    await ensureFonts(st, blocks.filter((b) => b.text).map((b) => b.text).concat(["Aa", "अ"]));
    background(ctx, st, f.w, f.h);
    (ORNAMENT[s.style] || ORNAMENT.traditional)(ctx, st, f.w, f.h);
    // Safe area: WhatsApp status draws its own bars over the top and bottom of 9:16 images.
    const padX = s.style === "rajasthani" || s.style === "muslim" ? 150 : 130;
    const arched = s.style === "rajasthani" || s.style === "muslim";
    const top = s.format === "story" ? (arched ? 300 : 230) : arched ? 215 : s.style === "traditional" ? 190 : s.style === "south" ? 170 : 150;
    const bottom = s.format === "story" ? 260 : s.watermark ? 140 : 130;
    const maxW = f.w - padX * 2, maxH = f.h - top - bottom;
    const { laid, total } = layout(ctx, blocks, maxW, maxH);
    drawBlocks(ctx, st, laid, f.w / 2, top + Math.max(0, (maxH - total) / 2), maxW);
    if (s.watermark) watermark(ctx, f.w, f.h, ["traditional", "rajasthani", "gold", "south", "muslim"].includes(s.style));
    return canvas;
  }

  function toBlob(canvas, type = "image/png", quality = 0.95) {
    return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
  }

  window.Cards = { FORMATS, TYPES, STYLES, BLESSINGS, COPY, CONNECTOR, LANGS, options, render, toBlob, daysUntil, fontFor };
})();
