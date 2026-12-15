/* Inkstreak Shaadi: the public wedding page at inkstreak.app/w/<name>. */
(function () {
  const W = window.Wedding, Cards = window.Cards;
  const app = document.getElementById("app");
  const q = new URLSearchParams(location.search);
  const slug = (q.get("n") || (location.pathname.match(/^\/w\/([A-Za-z0-9-]{2,80})\/?$/) || [])[1] || "").toLowerCase();
  const guest = (q.get("to") || "").slice(0, 60).trim();
  const T = {
    en: { getting: "We're getting married", invited: "You're invited", days: "Days", hrs: "Hours", min: "Min", sec: "Sec", today: "Today is the day!", married: "Just married!", invitation: "With joy, we invite you", families: "With the blessings of our families", brideFam: "Bride's family", groomFam: "Groom's family", events: "Celebrations", venue: "Venue", directions: "Directions", calendar: "Add to calendar", gallery: "Moments", rsvp: "Will you join us?", yes: "Yes, coming", no: "Can't come", maybe: "Maybe", name: "Your name", phone: "Phone (optional)", guests: "How many people, including you?", attend: "Which events? (optional)", note: "A message for the couple (optional)", send: "Send my reply", thanks: "Thank you! Your reply has reached the couple.", share: "Share the invitation", wa: "Send invite on WhatsApp", card: "Download invitation card", qr: "Scan to open this invitation", made: "Made with Inkstreak Shaadi", yours: "Make your own wedding page, free", dear: "Dear", scroll: "Scroll", weds: "&", nf: "We couldn't find this wedding page", nfSub: "The link may be wrong, or the couple removed the page.", rsvpBy: "Please reply so the family can plan.", "meet": "Meet the bride & groom", "story": "Our story", "notes": "Things to know", "countdown": "The countdown begins", "see": "We can't wait to celebrate with you", "save": "Save the date", "bride": "Bride", "groom": "Groom", "demoTag": "Sample page · made-up couple (AI)", "makeYours": "Make yours →", "demoSent": "This is a sample page, so nothing was sent. On your own page, replies reach you here." },
    hi: { getting: "शुभ विवाह", invited: "आप सादर आमंत्रित हैं", days: "दिन", hrs: "घंटे", min: "मिनट", sec: "सेकंड", today: "आज शादी है!", married: "शादी हो गई!", invitation: "हर्ष के साथ आपको आमंत्रित करते हैं", families: "परिवारों के आशीर्वाद से", brideFam: "वधू पक्ष", groomFam: "वर पक्ष", events: "कार्यक्रम", venue: "स्थान", directions: "रास्ता देखें", calendar: "कैलेंडर में जोड़ें", gallery: "यादें", rsvp: "क्या आप आएँगे?", yes: "हाँ, आएँगे", no: "नहीं आ पाएँगे", maybe: "शायद", name: "आपका नाम", phone: "फ़ोन (वैकल्पिक)", guests: "आपको मिलाकर कितने लोग?", attend: "किन कार्यक्रमों में? (वैकल्पिक)", note: "दूल्हा-दुल्हन के लिए संदेश (वैकल्पिक)", send: "जवाब भेजें", thanks: "धन्यवाद! आपका जवाब पहुँच गया।", share: "निमंत्रण भेजें", wa: "WhatsApp पर निमंत्रण भेजें", card: "निमंत्रण कार्ड डाउनलोड करें", qr: "इस निमंत्रण को खोलने के लिए स्कैन करें", made: "Inkstreak Shaadi से बनाया गया", yours: "अपनी शादी का पेज मुफ़्त बनाइए", dear: "प्रिय", scroll: "नीचे देखें", weds: "संग", nf: "यह शादी का पेज नहीं मिला", nfSub: "लिंक ग़लत हो सकता है, या पेज हटा दिया गया है।", rsvpBy: "कृपया जवाब दें ताकि परिवार तैयारी कर सके।", "meet": "मिलिए दूल्हा-दुल्हन से", "story": "हमारी कहानी", "notes": "ज़रूरी बातें", "countdown": "उलटी गिनती शुरू", "see": "आपके साथ जश्न मनाने का इंतज़ार है", "save": "तारीख़ याद रखें", "bride": "दुल्हन", "groom": "दूल्हा", "demoTag": "सैंपल पेज · काल्पनिक जोड़ी (AI)", "makeYours": "अपना बनाइए →", "demoSent": "यह सैंपल पेज है, इसलिए कुछ नहीं भेजा गया। आपके अपने पेज पर जवाब आप तक पहुँचते हैं।" },
    mr: {"getting": "आमचं लग्न ठरलं आहे", "invited": "आपण सादर आमंत्रित आहात", "days": "दिवस", "hrs": "तास", "min": "मिनिटे", "sec": "सेकंद", "today": "आज लग्नाचा दिवस!", "married": "लग्न झालं!", "invitation": "आनंदाने आम्ही आपल्याला आमंत्रित करतो", "families": "दोन्ही कुटुंबांच्या आशीर्वादाने", "brideFam": "वधू पक्ष", "groomFam": "वर पक्ष", "events": "कार्यक्रम", "venue": "स्थळ", "directions": "रस्ता पाहा", "calendar": "कॅलेंडरमध्ये जोडा", "gallery": "आठवणी", "rsvp": "आपण याल का?", "yes": "हो, येतोय", "no": "येऊ शकणार नाही", "maybe": "कदाचित", "name": "आपलं नाव", "phone": "फोन (ऐच्छिक)", "guests": "आपल्यासह किती जण?", "attend": "कोणते कार्यक्रम? (ऐच्छिक)", "note": "वधू-वरासाठी संदेश (ऐच्छिक)", "send": "उत्तर पाठवा", "thanks": "धन्यवाद! आपलं उत्तर पोहोचलं.", "share": "निमंत्रण पाठवा", "wa": "WhatsApp वर निमंत्रण पाठवा", "card": "निमंत्रण कार्ड डाउनलोड करा", "qr": "हे निमंत्रण उघडण्यासाठी स्कॅन करा", "made": "Shaadi Movie ने बनवलं", "yours": "आपल्या लग्नाचं पेज मोफत बनवा", "dear": "प्रिय", "scroll": "खाली पाहा", "weds": "आणि", "nf": "हे लग्नाचं पेज सापडलं नाही", "nfSub": "लिंक चुकीची असू शकते, किंवा पेज काढून टाकलं आहे.", "rsvpBy": "कृपया उत्तर द्या, म्हणजे कुटुंबाला तयारी करता येईल.", "meet": "भेटा वधू-वराला", "story": "आमची गोष्ट", "notes": "महत्त्वाच्या गोष्टी", "countdown": "उलटगणती सुरू", "see": "तुमच्यासोबत आनंद साजरा करण्याची वाट पाहतोय", "save": "तारीख लक्षात ठेवा", "bride": "वधू", "groom": "वर", "demoTag": "नमुना पेज · काल्पनिक जोडी (AI)", "makeYours": "तुमचं बनवा →", "demoSent": "हे नमुना पेज आहे, त्यामुळे काहीही पाठवलं नाही. तुमच्या स्वतःच्या पेजवर उत्तरं तुमच्यापर्यंत पोहोचतात." },
    bn: {"getting": "আমাদের বিয়ে", "invited": "আপনাকে সাদর আমন্ত্রণ", "days": "দিন", "hrs": "ঘণ্টা", "min": "মিনিট", "sec": "সেকেন্ড", "today": "আজই বিয়ের দিন!", "married": "বিয়ে হয়ে গেছে!", "invitation": "আনন্দের সঙ্গে আপনাকে আমন্ত্রণ জানাই", "families": "দুই পরিবারের আশীর্বাদে", "brideFam": "কনে পক্ষ", "groomFam": "বর পক্ষ", "events": "অনুষ্ঠান", "venue": "স্থান", "directions": "পথ দেখুন", "calendar": "ক্যালেন্ডারে যোগ করুন", "gallery": "মুহূর্ত", "rsvp": "আপনি আসবেন তো?", "yes": "হ্যাঁ, আসছি", "no": "আসতে পারব না", "maybe": "হয়তো", "name": "আপনার নাম", "phone": "ফোন (ঐচ্ছিক)", "guests": "আপনাকে নিয়ে কতজন?", "attend": "কোন অনুষ্ঠানে? (ঐচ্ছিক)", "note": "বর-কনের জন্য বার্তা (ঐচ্ছিক)", "send": "উত্তর পাঠান", "thanks": "ধন্যবাদ! আপনার উত্তর পৌঁছে গেছে।", "share": "নিমন্ত্রণ পাঠান", "wa": "WhatsApp-এ নিমন্ত্রণ পাঠান", "card": "নিমন্ত্রণ কার্ড ডাউনলোড করুন", "qr": "এই নিমন্ত্রণ খুলতে স্ক্যান করুন", "made": "Shaadi Movie দিয়ে তৈরি", "yours": "নিজের বিয়ের পেজ বানান, বিনামূল্যে", "dear": "প্রিয়", "scroll": "নিচে দেখুন", "weds": "ও", "nf": "এই বিয়ের পেজটি পাওয়া যায়নি", "nfSub": "লিংক ভুল হতে পারে, অথবা পেজটি সরিয়ে দেওয়া হয়েছে।", "rsvpBy": "দয়া করে উত্তর দিন, যাতে পরিবার প্রস্তুতি নিতে পারে।", "meet": "বর-কনের সঙ্গে আলাপ", "story": "আমাদের গল্প", "notes": "জেনে রাখুন", "countdown": "দিন গোনা শুরু", "see": "আপনার সঙ্গে আনন্দ ভাগ করে নেওয়ার অপেক্ষায়", "save": "তারিখটা মনে রাখুন", "bride": "কনে", "groom": "বর", "demoTag": "নমুনা পেজ · কাল্পনিক জুটি (AI)", "makeYours": "নিজেরটা বানান →", "demoSent": "এটা নমুনা পেজ, তাই কিছু পাঠানো হয়নি। আপনার নিজের পেজে উত্তর আপনার কাছে পৌঁছবে।" },
    ta: {"getting": "எங்கள் திருமணம்", "invited": "உங்களை அன்புடன் அழைக்கிறோம்", "days": "நாட்கள்", "hrs": "மணி", "min": "நிமி", "sec": "விநாடி", "today": "இன்று திருமண நாள்!", "married": "திருமணம் நடந்தது!", "invitation": "மகிழ்ச்சியுடன் உங்களை அழைக்கிறோம்", "families": "இரு குடும்பங்களின் ஆசீர்வாதத்துடன்", "brideFam": "மணமகள் வீட்டார்", "groomFam": "மணமகன் வீட்டார்", "events": "நிகழ்ச்சிகள்", "venue": "இடம்", "directions": "வழி பார்க்க", "calendar": "காலெண்டரில் சேர்", "gallery": "நினைவுகள்", "rsvp": "நீங்கள் வருவீர்களா?", "yes": "ஆம், வருகிறேன்", "no": "வர முடியாது", "maybe": "ஒருவேளை", "name": "உங்கள் பெயர்", "phone": "போன் (விருப்பம்)", "guests": "உங்களையும் சேர்த்து எத்தனை பேர்?", "attend": "எந்த நிகழ்ச்சிகள்? (விருப்பம்)", "note": "மணமக்களுக்கு ஒரு வாழ்த்து (விருப்பம்)", "send": "பதில் அனுப்பு", "thanks": "நன்றி! உங்கள் பதில் சேர்ந்துவிட்டது.", "share": "அழைப்பை அனுப்பு", "wa": "WhatsApp-ல் அழைப்பை அனுப்பு", "card": "அழைப்பிதழ் கார்டை டவுன்லோட் செய்", "qr": "இந்த அழைப்பைத் திறக்க ஸ்கேன் செய்யுங்கள்", "made": "Shaadi Movie-ல் உருவாக்கப்பட்டது", "yours": "உங்கள் திருமணப் பக்கத்தை இலவசமாக உருவாக்குங்கள்", "dear": "அன்புள்ள", "scroll": "கீழே பாருங்கள்", "weds": "&", "nf": "இந்த திருமணப் பக்கம் கிடைக்கவில்லை", "nfSub": "லிங்க் தவறாக இருக்கலாம், அல்லது பக்கம் நீக்கப்பட்டிருக்கலாம்.", "rsvpBy": "குடும்பம் ஏற்பாடு செய்ய தயவுசெய்து பதில் சொல்லுங்கள்.", "meet": "மணமக்களைச் சந்தியுங்கள்", "story": "எங்கள் கதை", "notes": "தெரிந்துகொள்ள வேண்டியவை", "countdown": "கவுண்ட்டவுன் தொடங்கியது", "see": "உங்களுடன் கொண்டாடக் காத்திருக்கிறோம்", "save": "தேதியைக் குறித்துக்கொள்ளுங்கள்", "bride": "மணமகள்", "groom": "மணமகன்", "demoTag": "மாதிரிப் பக்கம் · கற்பனை ஜோடி (AI)", "makeYours": "உங்களுடையதை உருவாக்குங்கள் →", "demoSent": "இது மாதிரிப் பக்கம், அதனால் எதுவும் அனுப்பப்படவில்லை. உங்கள் சொந்தப் பக்கத்தில் பதில்கள் உங்களை வந்தடையும்." },
  };
  let site = null, lang = "en", timer = null;
  const t = (k) => T[lang][k] || T.en[k];
  const el = W.el;
  const photoUrl = (id) => id.startsWith("/") ? id : `${W.API}/api/wedding/photo?id=${encodeURIComponent(id)}`;
  // /w/demo: a sample page for a made-up couple (AI-generated people from our sample film), built in, no server needed
  // the sample couple's words in each language (made-up couple; names and places are examples)
  const DEMO_TXT = {
    en: { b: "Kavya", g: "Nikhil", venue: "Lakeview Gardens, Udaipur", bf: "Mr. & Mrs. Rakesh Rao", gf: "Mr. & Mrs. Sunil Mehta", ev: ["Mehendi", "Haldi & Sangeet", "Wedding", "Reception"],
      msg: "With the blessings of our families, we invite you to celebrate our wedding. Your presence will make our day complete.",
      story: "We met at a friend's Diwali party, argued about the best chaat in town, and have been eating together ever since.",
      notes: "Dress code: pastels for the mehendi, festive Indian for the wedding\nFree parking at the venue\nFebruary evenings are cool, bring a shawl" },
    hi: { b: "काव्या", g: "निखिल", venue: "लेकव्यू गार्डन्स, उदयपुर", bf: "श्री एवं श्रीमती राकेश राव", gf: "श्री एवं श्रीमती सुनील मेहता", ev: ["मेहंदी", "हल्दी और संगीत", "शुभ विवाह", "रिसेप्शन"],
      msg: "परिवारों के आशीर्वाद से, हम आपको अपनी शादी में सादर आमंत्रित करते हैं। आपकी उपस्थिति से हमारा दिन पूरा होगा।",
      story: "हम एक दोस्त की दिवाली पार्टी में मिले, शहर की सबसे अच्छी चाट पर बहस हुई, और तब से साथ खा रहे हैं।",
      notes: "ड्रेस कोड: मेहंदी में पेस्टल, शादी में पारंपरिक\nवेन्यू पर मुफ़्त पार्किंग\nफ़रवरी की शामें ठंडी होती हैं, शॉल ले आइए" },
    mr: { b: "काव्या", g: "निखिल", venue: "लेकव्ह्यू गार्डन्स, उदयपूर", bf: "श्री. व सौ. राकेश राव", gf: "श्री. व सौ. सुनील मेहता", ev: ["मेहंदी", "हळद आणि संगीत", "शुभ विवाह", "स्वागत समारंभ"],
      msg: "दोन्ही कुटुंबांच्या आशीर्वादाने आम्ही आपल्याला आमच्या लग्नासाठी सादर आमंत्रित करतो. आपल्या उपस्थितीने आमचा दिवस पूर्ण होईल.",
      story: "एका मित्राच्या दिवाळी पार्टीत आमची भेट झाली, गावातल्या सगळ्यात चांगल्या चाटवरून वाद झाला, आणि तेव्हापासून आम्ही एकत्र खातोय.",
      notes: "ड्रेस कोड: मेहंदीला पेस्टल, लग्नाला पारंपरिक\nस्थळी मोफत पार्किंग\nफेब्रुवारीच्या संध्याकाळी थंडी असते, शाल आणा" },
    bn: { b: "কাব্য", g: "নিখিল", venue: "লেকভিউ গার্ডেনস, উদয়পুর", bf: "শ্রী ও শ্রীমতী রাকেশ রাও", gf: "শ্রী ও শ্রীমতী সুনীল মেহতা", ev: ["মেহেন্দি", "গায়ে হলুদ ও সঙ্গীত", "শুভ বিবাহ", "বউভাত"],
      msg: "দুই পরিবারের আশীর্বাদে আমাদের বিয়েতে আপনাকে সাদর আমন্ত্রণ জানাই। আপনার উপস্থিতিতে আমাদের দিনটা পূর্ণ হবে।",
      story: "এক বন্ধুর দিওয়ালি পার্টিতে আমাদের দেখা, শহরের সেরা চাট নিয়ে তর্ক হল, আর তখন থেকে একসঙ্গে খাচ্ছি।",
      notes: "ড্রেস কোড: মেহেন্দিতে প্যাস্টেল, বিয়েতে ঐতিহ্যবাহী\nঅনুষ্ঠানস্থলে বিনামূল্যে পার্কিং\nফেব্রুয়ারির সন্ধ্যায় ঠান্ডা, একটা শাল আনবেন" },
    ta: { b: "காவ்யா", g: "நிகில்", venue: "லேக்வியூ கார்டன்ஸ், உதய்பூர்", bf: "திரு. & திருமதி. ராகேஷ் ராவ்", gf: "திரு. & திருமதி. சுனில் மேத்தா", ev: ["மெஹந்தி", "நலங்கு & சங்கீத்", "திருமணம்", "வரவேற்பு"],
      msg: "இரு குடும்பங்களின் ஆசீர்வாதத்துடன், எங்கள் திருமணத்திற்கு உங்களை அன்புடன் அழைக்கிறோம். உங்கள் வருகை எங்கள் நாளை நிறைவாக்கும்.",
      story: "ஒரு நண்பரின் தீபாவளி பார்ட்டியில் சந்தித்தோம், ஊரின் சிறந்த சாட் பற்றி வாதம் செய்தோம், அன்றிலிருந்து சேர்ந்தே சாப்பிடுகிறோம்.",
      notes: "உடை: மெஹந்திக்கு பேஸ்டல், திருமணத்திற்கு பாரம்பரிய உடை\nஇடத்தில் இலவச பார்க்கிங்\nபிப்ரவரி மாலைகள் குளிராக இருக்கும், சால்வை கொண்டு வாருங்கள்" },
  };
  const DEMO = (l) => { const x = DEMO_TXT[l] || DEMO_TXT.en; return { bride: x.b, groom: x.g, date: `${new Date().getFullYear() + 1}-02-14`, time: "19:00", venue: x.venue, mapUrl: "",
    brideFamily: x.bf, groomFamily: x.gf, lang: l === "en" ? "hi" : l, theme: "royal", art: q.get("art") === "bagh" ? "bagh" : "mandir", tier: "premium", demo: true,
    message: x.msg, story: x.story, notes: x.notes,
    events: x.ev.map((name, i) => ({ name, date: "", time: ["16:00", "11:00", "19:00", "20:00"][i], venue: "" })),
    photos: [{ id: "/movie/samples/kavya.webp", role: "couple" }, { id: "/movie/samples/kavya.webp", role: "gallery" }], limits: { branding: false } }; };
  const DEV = /[ऀ-ॿ]/;

  function notFound(msg) {
    // no page to take the language from: use the link's ?lang= or the visitor's own language
    if (!site) { const ui = W.uiLang(); lang = T[q.get("lang")] ? q.get("lang") : T[ui] ? ui : "en"; document.documentElement.lang = lang; }
    document.title = W.brand("Inkstreak Shaadi");
    app.replaceChildren(el("div", { class: "w-empty" }, el("div", {},
      el("h1", { style: "font-size:2.2rem" }, msg || t("nf")), el("p", { class: "muted" }, t("nfSub")),
      el("a", { class: "btn", href: W.PATHS.shaadi }, t("yours")))));
  }

  function applyTheme() {
    const th = W.THEMES[site.theme] || W.THEMES.ivory;
    const s = document.body.style;
    s.setProperty("--bg", th.bg); s.setProperty("--bg2", th.bg2); s.setProperty("--tink", th.ink); s.setProperty("--acc", th.accent);
    s.setProperty("--h1", th.hero[0]); s.setProperty("--h2", th.hero[1]); s.setProperty("--hink", th.heroInk);
    document.querySelector('meta[name="theme-color"]').content = th.hero[1];
  }

  function eventStart(date, time) {
    if (!date) return null;
    return new Date(`${date}T${/^\d{2}:\d{2}$/.test(time || "") ? time : "00:00"}:00+05:30`);
  }

  function countdown(box) {
    clearInterval(timer);
    const target = eventStart(site.date, site.time);
    const tick = () => {
      const ms = target - Date.now();
      if (ms <= 0) {
        clearInterval(timer);
        const past = Date.now() - target > 86400000;
        box.replaceChildren(el("div", { style: "min-width:auto;padding:10px 18px" }, el("b", { style: "font-size:1.5rem" }, past ? t("married") : t("today"))));
        return;
      }
      const d = Math.floor(ms / 86400000), h = Math.floor(ms / 3600000) % 24, m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60;
      box.replaceChildren(...[[d, "days"], [h, "hrs"], [m, "min"], [s, "sec"]].map(([n, k]) => el("div", {}, el("b", {}, String(n)), el("span", {}, t(k)))));
    };
    tick(); timer = setInterval(tick, 1000);
  }

  // ---------- the painted, cinematic page ----------
  // Two sets of our own painted scenes (AI illustrations made for Shaadi Movie): "mandir" (temple, mandap, lotus pond)
  // and "bagh" (palace garden, rose walk, moonlit lake) for any wedding. Each scene has a phone (tall) and a wide version.
  const ART = {
    mandir: { hero: "mandir-hero", path: "mandir-path", garden: "mandir-garden", venue: "mandir-mandap", end: "mandir-pond", endDark: false, blessing: "॥ श्री गणेशाय नमः ॥" },
    bagh: { hero: "bagh-hero", path: "bagh-path", garden: "mandir-garden", venue: "bagh-stage", end: "bagh-night", endDark: true, blessing: "" },
  };
  const artSet = () => ART[site.art] || ART[["emerald", "midnight", "rose"].includes(site.theme) ? "bagh" : "mandir"];
  function scene(name, { eager = false, cls = "" } = {}) {
    return el("picture", { class: `sc-img ${cls}` },
      el("source", { media: "(min-aspect-ratio: 1/1)", srcset: `/w/art/${name}-l.webp` }),
      el("img", { src: `/w/art/${name}-p.webp`, alt: "", decoding: "async", loading: eager ? "eager" : "lazy", fetchpriority: eager ? "high" : null }));
  }
  const reveal = (n, d = 0) => { n.classList.add("rise"); if (d) n.style.setProperty("--d", `${d}ms`); return n; };
  const lotus = () => el("span", { class: "lotus", "aria-hidden": "true" }, "❀");

  function hero() {
    const a = artSet();
    const dev = DEV.test(site.bride + site.groom);
    const petals = el("div", { class: "petals", "aria-hidden": "true" }, [...Array(10)].map((_, i) => el("i", { style: `--x:${(i * 37) % 100}%;--t:${7 + (i % 4) * 1.7}s;--dl:${-(i * 1.3)}s;--s:${0.6 + (i % 3) * 0.25}` })));
    return el("section", { class: "sc sc-hero" }, scene(a.hero, { eager: true, cls: "kb" }), petals,
      el("div", { class: "hero-txt" },
        guest ? el("div", { class: "w-guest" }, `${t("dear")} ${guest}, ${t("invited").toLowerCase()} 💌`) : null,
        el("div", { class: `w-kicker${lang !== "en" ? " dev" : ""}` }, t("getting")),
        el("h1", { class: `w-names${dev ? " dev" : ""}` },
          el("span", { class: "nm n1" }, site.bride), el("span", { class: "w-amp" }, t("weds")), el("span", { class: "nm n2" }, site.groom)),
        el("div", { class: "w-date" }, [W.formatDate(site.date, lang), W.formatTime(site.time, lang)].filter(Boolean).join(" · "))),
      el("div", { class: "w-scroll", "aria-hidden": "true" }, t("scroll"), el("span", {}, "⌄")));
  }

  function blessings() {
    const a = artSet();
    if (!site.message) return el("section", { class: "sc sc-tall" }, scene(a.path, { cls: "px" }));
    return el("section", { class: "sc sc-tall" }, scene(a.path, { cls: "px" }),
      el("div", { class: "glass bottom" }, reveal(el("span", { class: "eyebrow" }, t("families"))), reveal(el("p", { class: "w-msg" }, site.message), 150)));
  }

  function invitation() {
    const a = artSet();
    const fam = [[site.brideFamily, t("brideFam")], [site.groomFamily, t("groomFam")]].filter(([v]) => v);
    return el("section", { class: "inv-wrap" }, el("div", { class: "inv reveal-card" },
      el("img", { class: "inv-bg", src: "/w/art/invite-frame-p.webp", alt: "", loading: "lazy" }),
      el("div", { class: "inv-in" },
        a.blessing ? el("div", { class: "inv-bless" }, a.blessing) : lotus(),
        el("p", { class: "inv-lead" }, t("invitation")),
        el("div", { class: `inv-names${DEV.test(site.bride + site.groom) ? " dev" : ""}` }, site.bride, el("small", {}, t("weds")), site.groom),
        el("p", { class: "inv-when" }, [W.formatDate(site.date, lang), W.formatTime(site.time, lang)].filter(Boolean).join(" · ")),
        site.venue ? el("p", { class: "inv-where" }, site.venue) : null,
        fam.length ? el("div", { class: "inv-fam" }, fam.map(([v, k]) => el("div", {}, el("small", {}, k), v))) : null)));
  }

  function meet() {
    const bride = (site.photos || []).find((p) => p.role === "bride"), groom = (site.photos || []).find((p) => p.role === "groom");
    const couple = (site.photos || []).find((p) => p.role === "couple");
    if (!bride && !groom && !couple && !site.story) return null;
    const arch = (ph, name, role, i) => reveal(el("figure", { class: "arch" }, el("div", { class: "arch-in" }, el("img", { src: photoUrl(ph.id), alt: name, loading: "lazy" })), el("figcaption", {}, role ? el("small", {}, t(role)) : null, name)), i * 160);
    return el("section", { class: "sec-paper meet" }, el("div", { class: "wrap" },
      reveal(el("h2", { class: "sec-h" }, t("meet"))), lotus(),
      (bride || groom) ? el("div", { class: "arches" }, bride ? arch(bride, site.bride, "bride", 0) : null, groom ? arch(groom, site.groom, "groom", 1) : null)
        : couple ? el("div", { class: "arches" }, arch(couple, `${site.bride} & ${site.groom}`, null, 0)) : null,
      site.story ? el("div", { class: "story" }, reveal(el("span", { class: "eyebrow" }, t("story"))), reveal(el("p", {}, site.story), 120)) : null));
  }

  function events() {
    const a = artSet();
    const list = (site.events || []).length ? site.events : [{ name: ({ hi: "शुभ विवाह", mr: "शुभ विवाह", bn: "শুভ বিবাহ", ta: "திருமணம்" })[lang] || "Wedding", date: site.date, time: site.time, venue: site.venue, mapUrl: site.mapUrl }];
    return el("section", { class: "sc sc-flow" }, scene(a.garden, { cls: "px dim" }),
      el("div", { class: "wrap flow-in" },
        reveal(el("h2", { class: "sec-h" }, t("events"))), lotus(),
        el("div", { class: "tl" }, list.map((e, i) => {
          const venue = e.venue || site.venue;
          const dir = W.directionsUrl(e.mapUrl || (!e.venue ? site.mapUrl : ""), venue);
          const cal = W.calendarUrl(`${e.name}: ${site.bride} & ${site.groom}`, e.date || site.date, e.time, venue, location.href);
          return reveal(el("article", { class: "tl-card" },
            el("div", { class: "tl-n" }, String(i + 1).padStart(2, "0")),
            el("h3", {}, e.name),
            el("p", { class: "tl-when" }, [W.formatDate(e.date || site.date, lang), W.formatTime(e.time, lang)].filter(Boolean).join(" · ")),
            venue ? el("p", { class: "tl-where" }, venue) : null,
            el("div", { class: "acts" },
              dir ? el("a", { class: "pill", href: dir, target: "_blank", rel: "noopener", onclick: () => W.track("shaadi_directions") }, "📍 ", t("directions")) : null,
              cal ? el("a", { class: "pill ghost", href: cal, target: "_blank", rel: "noopener" }, "📅 ", t("calendar")) : null)), i * 120);
        }))));
  }

  function venue() {
    if (!site.venue) return null;
    const a = artSet();
    const dir = W.directionsUrl(site.mapUrl, site.venue);
    return el("section", { class: "sc sc-tall" }, scene(a.venue, { cls: "px" }),
      el("div", { class: "glass bottom" },
        reveal(el("span", { class: "eyebrow" }, t("venue"))),
        reveal(el("p", { class: "w-msg" }, site.venue), 100),
        el("iframe", { class: "w-map", title: "Map", loading: "lazy", src: W.mapEmbedUrl(site.venue), referrerpolicy: "no-referrer-when-downgrade" }),
        el("a", { class: "btn block", href: dir, target: "_blank", rel: "noopener", onclick: () => W.track("shaadi_directions") }, "🧭 ", t("directions"))));
  }

  function gallery() {
    const pics = (site.photos || []).filter((p) => p.role === "gallery");
    if (!pics.length) return null;
    const open = (p) => { const box = el("div", { class: "w-light", onclick: () => box.remove() }, el("img", { src: photoUrl(p.id), alt: "" })); document.body.append(box); };
    return el("section", { class: "sec-paper" }, el("div", { class: "wrap" },
      reveal(el("h2", { class: "sec-h" }, t("gallery"))), lotus(),
      el("div", { class: "polas" }, pics.map((p, i) => reveal(el("button", { type: "button", class: "pola", style: `--r:${[-5, 4, -2, 6, -4, 3][i % 6]}deg`, onclick: () => open(p) },
        el("img", { src: photoUrl(p.id), alt: "", loading: "lazy" })), (i % 3) * 110)))));
  }

  function notes() {
    const lines = String(site.notes || "").split(/\n+/).map((x) => x.trim()).filter(Boolean);
    if (!lines.length) return null;
    return el("section", { class: "sec-paper alt" }, el("div", { class: "wrap narrow" },
      reveal(el("h2", { class: "sec-h" }, t("notes"))), lotus(),
      el("ul", { class: "notes" }, lines.map((x, i) => reveal(el("li", {}, x), i * 90)))));
  }

  function finale() {
    const a = artSet();
    const count = el("div", { class: "w-count", role: "timer" });
    countdown(count);
    const link = W.siteLink(slug);
    const waBtn = (l, label) => el("button", { class: "btn wa block", type: "button", onclick: () => { W.track("shaadi_invite_share", { lang: l, from: "page" }); W.openWhatsApp(W.inviteText(site, l, link)); } }, label);
    const cardBtn = el("button", { class: "btn ghost block", type: "button", onclick: async () => {
      W.busy(cardBtn, true);
      try { const blob = await invitationCard(); W.download(blob, `invitation-${slug}.jpg`); W.track("shaadi_card_download", { from: "page" }); }
      catch { W.toast("Couldn't make the card. Try again."); }
      finally { W.busy(cardBtn, false); }
    } }, "⬇ ", t("card"));
    return el("section", { class: `sc sc-end${a.endDark ? " dark" : ""}` }, scene(a.end, { cls: "px" }),
      el("div", { class: "end-in" },
        reveal(el("h2", { class: "sec-h" }, t("countdown"))),
        reveal(el("p", { class: "end-sub" }, t("see")), 120),
        reveal(count, 240),
        el("div", { class: "w-share" }, waBtn(lang === "en" ? "en" : lang, t("wa")), lang === "hi" ? waBtn("hinglish", "WhatsApp (Hinglish)") : lang === "en" ? waBtn("hi", "WhatsApp (हिंदी)") : waBtn("en", "WhatsApp (English)"), cardBtn)));
  }

  function rsvp() {
    let attending = "yes";
    const status = el("div", { "aria-live": "polite" });
    const att = el("div", { class: "att", role: "group" }, ["yes", "maybe", "no"].map((v) => el("button", { type: "button", "aria-pressed": String(v === "yes"), onclick: (e) => {
      attending = v; att.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === e.currentTarget)));
      guestsField.hidden = v === "no";
    } }, t(v))));
    const name = el("input", { type: "text", maxlength: "80", required: true, autocomplete: "name", value: guest });
    const phone = el("input", { type: "tel", maxlength: "20", autocomplete: "tel", inputmode: "tel" });
    const guests = el("input", { type: "number", min: "1", max: "20", value: "2", inputmode: "numeric" });
    const guestsField = el("label", { class: "field" }, el("span", {}, t("guests")), guests);
    const evNames = (site.events || []).map((e) => e.name);
    const picked = new Set();
    const evChips = evNames.length > 1 ? el("div", { class: "field" }, el("span", { class: "label" }, t("attend")), el("div", { class: "chips" }, evNames.map((n) => el("button", { type: "button", class: "chip", "aria-pressed": "false", onclick: (e) => {
      picked.has(n) ? picked.delete(n) : picked.add(n); e.currentTarget.setAttribute("aria-pressed", String(picked.has(n)));
    } }, n)))) : null;
    const note = el("textarea", { maxlength: "300", rows: "2" });
    const send = el("button", { class: "btn block", type: "submit" }, t("send"));
    const form = el("form", { class: "w-rsvp panel", onsubmit: async (e) => {
      e.preventDefault();
      if (!name.value.trim()) { name.focus(); return; }
      if (site.demo) { form.replaceChildren(el("div", { class: "notice ok" }, t("demoSent"))); return; }
      W.busy(send, true);
      status.replaceChildren();
      try {
        await W.api("rsvp", { body: { slug, name: name.value, phone: phone.value, attending, guests: guests.value, events: [...picked], note: note.value } });
        W.track("shaadi_rsvp", { attending });
        localStorage.setItem(`ink-rsvp-${slug}`, "1");
        form.replaceChildren(el("div", { class: "notice ok", style: "font-size:1.05rem" }, "🎉 ", t("thanks")));
      } catch (err) { status.replaceChildren(el("div", { class: "notice bad" }, err.message)); }
      finally { W.busy(send, false); }
    } }, att, el("label", { class: "field" }, el("span", {}, t("name")), name), guestsField, el("label", { class: "field" }, el("span", {}, t("phone")), phone), evChips, el("label", { class: "field" }, el("span", {}, t("note")), note), status, send);
    return el("section", { class: "sec-paper rsvp-sec", id: "rsvp" }, el("div", { class: "wrap" },
      reveal(el("h2", { class: "sec-h" }, t("rsvp"))), lotus(), el("p", { class: "muted" }, t("rsvpBy")),
      localStorage.getItem(`ink-rsvp-${slug}`) ? el("div", { class: "notice ok", style: "max-width:520px;margin:0 auto 14px" }, t("thanks")) : null,
      form));
  }

  async function invitationCard() {
    const th = W.THEMES[site.theme] || W.THEMES.ivory;
    const l = lang === "hi" ? "hi" : "en";
    const couple = (site.photos || []).find((p) => p.role === "couple");
    let photoImg = null;
    if (couple) { try { photoImg = await W.loadImage(photoUrl(couple.id)); } catch {} }
    const s = { type: "invitation", style: th.card, lang: l, format: "card", bride: site.bride, groom: site.groom, date: site.date, time: site.time, venue: site.venue, photoImg, photoShape: "arch", blessing: "none" };
    s.title = Cards.options("invitation", "title", l, s)[0];
    s.kicker = Cards.options("invitation", "kicker", l, s)[0];
    s.message = Cards.options("invitation", "message", l, s)[0];
    s.watermark = !!(site.limits && site.limits.branding);
    const c = document.createElement("canvas");
    await Cards.render(c, s);
    return Cards.toBlob(c, "image/jpeg", 0.92);
  }

  function footer() {
    const branding = site.limits ? site.limits.branding : true;
    let qr = null;
    try { qr = W.qrCanvas(W.siteLink(slug), 360); qr.className = "w-qr"; } catch {}
    return el("footer", { class: "w-foot" },
      qr, qr ? el("p", { class: "muted small", style: "margin:0 0 18px" }, t("qr")) : null,
      branding ? el("p", { style: "margin:0 0 6px" }, `💍 ${t("made")}`) : null,
      el("a", { href: W.PATHS.shaadi, onclick: () => W.track("shaadi_viral_click") }, t("yours"), " →"));
  }

  function draw() {
    document.documentElement.lang = lang;
    document.title = `${site.bride} & ${site.groom}: ${lang === "en" ? "Wedding invitation" : t("invited")} 💌`;
    const bar = el("div", { class: "w-bar" },
      el("button", { type: "button", onclick: () => { const home = site.lang && site.lang !== "en" ? site.lang : "hi"; lang = lang === "en" ? home : "en";
        if (site.demo) { const u = new URL(location.href); u.searchParams.set("lang", lang); location.replace(u); return; }
        draw(); W.track("shaadi_page_lang", { lang }); } }, lang !== "en" ? "English" : ({ hi: "हिंदी", mr: "मराठी", bn: "বাংলা", ta: "தமிழ்" })[site.lang && site.lang !== "en" ? site.lang : "hi"]),
      el("button", { type: "button", onclick: () => document.getElementById("rsvp").scrollIntoView({ behavior: "smooth" }) }, "RSVP"));
    app.replaceChildren(bar, hero(), blessings(), invitation(), meet(), events(), venue(), gallery(), rsvp(), notes(), finale(), footer());
    motion();
  }

  // Scroll motion: text and cards rise in as they come into view; painted scenes drift slower than the page
  // (transform only, one rAF per frame, nothing for people who ask for less motion).
  let io = null, pxOn = false;
  function motion() {
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    document.body.classList.toggle("still", !!still);
    io?.disconnect();
    if (still || !("IntersectionObserver" in window)) { document.querySelectorAll(".rise,.reveal-card").forEach((n) => n.classList.add("in")); return; }
    io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    document.querySelectorAll(".rise,.reveal-card").forEach((n) => io.observe(n));
    if (pxOn) return; pxOn = true;
    let ticking = false;
    const frame = () => {
      ticking = false;
      const vh = innerHeight;
      document.querySelectorAll(".sc-img.px").forEach((p) => {
        const r = p.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        const k = (r.top + r.height / 2 - vh / 2) / (vh + r.height); // -0.5 .. 0.5 while on screen
        p.style.transform = `translate3d(0,${(k * 14).toFixed(2)}%,0) scale(1.16)`;
      });
    };
    addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
    addEventListener("resize", frame); frame();
  }

  async function init() {
    if (slug === "demo") {
      const ui = W.uiLang();
      lang = T[q.get("lang")] ? q.get("lang") : T[ui] ? ui : "en";
      site = DEMO(lang);
      const d0 = new Date(`${site.date}T00:00:00`); site.events.forEach((e, i) => { const d = new Date(d0.getTime() + (i - 2) * 86400000); e.date = d.toISOString().slice(0, 10); });
      applyTheme(); draw();
      app.prepend(el("div", { class: "demo-tag" }, `${t("demoTag")} · `, el("a", { href: "/website/" }, t("makeYours"))));
      W.track("shaadi_demo_view", { art: site.art });
      return;
    }
    if (!slug) return notFound();
    // keep the pretty link in the address bar
    if (q.get("n")) history.replaceState(null, "", `/w/${slug}${guest ? `?to=${encodeURIComponent(guest)}` : ""}`);
    try {
      const r = await W.api(`site?slug=${encodeURIComponent(slug)}`);
      site = r.site;
      lang = T[q.get("lang")] ? q.get("lang") : T[site.lang] ? site.lang : "en";
      applyTheme(); draw();
      W.track("shaadi_page_view", { guest: !!guest, tier: site.tier });
    } catch (e) {
      if (e.status === 404) notFound();
      else app.replaceChildren(el("div", { class: "w-empty" }, el("div", {}, el("h1", { style: "font-size:2rem" }, "Couldn't open the invitation"), el("p", { class: "muted" }, e.message), el("button", { class: "btn", onclick: () => location.reload() }, "Try again"))));
    }
  }
  init();
})();
