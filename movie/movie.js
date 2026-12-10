/* Our Shaadi Movie: landing page, onboarding questions, free poster, order and payment.
   The questions are built for phones and for Hindi, Hinglish and English speakers:
   one question per screen, answered by tapping (typing is always optional), follow-up questions that depend
   on the answer, and the harder asks (names, photos, payment) at the end, after the story.
   Every line comes in three versions: English, simple spoken Hindi, and Hinglish in English letters. */
(function () {
  const W = window.Wedding;
  const { el, toast } = W;
  const DRAFT = "ink-movie-draft";
  const MINE = "ink-movie-mine";
  const LK = "ink-movie-ui";
  let cfg;

  // ---------- language: "en" | "hi" ----------
  // Lines also carry a Hinglish version (third argument of T) in case it's switched back on; it isn't offered now.
  // People can still type their answers in Hinglish.
  const lang = () => { const l = localStorage.getItem(LK) || W.uiLang(); return l === "hi" ? "hi" : "en"; };
  const T = (en, hi, hg) => { const l = lang(); return l === "hi" ? hi || en : l === "hg" ? hg || en : en; };
  const L = (a) => (Array.isArray(a) ? T(...a) : a);

  // ---------- saved draft ----------
  const state = Object.assign({ answers: {}, picks: {}, notes: {}, photos: {}, minutes: 2, format: "vertical", lang: lang(), contact: {}, consent: false, poster: null },
    JSON.parse(localStorage.getItem(DRAFT) || "{}"));
  if (state.lang === "hinglish" && !state.langPicked) state.lang = lang();
  state.picks = state.picks || {}; state.notes = state.notes || {}; state.answers = state.answers || {};
  const save = () => { try { localStorage.setItem(DRAFT, JSON.stringify(state)); } catch { const { photos, ...rest } = state; localStorage.setItem(DRAFT, JSON.stringify(rest)); } };
  const A = state.answers;

  function setLang(l) {
    localStorage.setItem(LK, l);
    localStorage.setItem("ink-wedding-ui", l === "hi" ? "hi" : "en"); // shared helpers (buttons, payment sheet) follow along
    if (!state.langPicked) state.lang = l; // the film's on-screen words default to the same language
    save();
    applyLang();
    W.track("movie_ui_lang", { lang: l });
  }
  function applyLang() {
    W.applyLang();
    const l = lang();
    document.documentElement.lang = l === "hi" ? "hi" : "en";
    document.querySelectorAll(".m-lang button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.l === l)));
    drawTiers();
    if (!document.getElementById("wizard").hidden) show(at);
  }
  const LANGS = [["en", "English"], ["hi", "हिंदी"]];
  const langPills = () => el("div", { class: "m-lang", role: "group", "aria-label": "Language / भाषा" },
    ...LANGS.map(([l, name]) => el("button", { type: "button", "data-l": l, "aria-pressed": String(lang() === l), onclick: () => setLang(l) }, name)));

  const gift = () => Boolean(state.picks.who) && state.picks.who !== "us";
  // "you two" for the couple, "the couple" when someone is gifting the film.
  const C = () => (gift() ? T("the couple", "दूल्हा-दुल्हन", "dulha-dulhan") : T("you two", "आप दोनों", "aap dono"));
  const Cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  const TIERS = [
    { m: 0.5, sku: "movie_30s", name: ["30 seconds", "30 सेकंड", "30 second"], list: [["4 film scenes", "4 फ़िल्मी सीन", "4 filmi scenes"], ["A short teaser of your story", "आपकी कहानी का छोटा टीज़र", "Aapki kahani ka chhota teaser"], ["Perfect for WhatsApp Status and Reels", "WhatsApp स्टेटस और Reels के लिए बढ़िया", "WhatsApp status aur Reels ke liye perfect"]] },
    { m: 1, sku: "movie_1", name: ["1 minute", "1 मिनट", "1 minute"], list: [["9 film scenes", "9 फ़िल्मी सीन", "9 filmi scenes"], ["2 chapters of the story", "कहानी के 2 हिस्से", "Kahani ke 2 chapters"], ["Perfect for WhatsApp Status", "WhatsApp स्टेटस के लिए बढ़िया", "WhatsApp status ke liye perfect"]] },
    { m: 2, sku: "movie_2", name: ["2 minutes", "2 मिनट", "2 minute"], best: true, list: [["20 film scenes", "20 फ़िल्मी सीन", "20 filmi scenes"], ["4 chapters, from first hello to the wedding", "4 हिस्से, पहली मुलाक़ात से शादी तक", "4 chapters, pehli mulaqat se shaadi tak"], ["Made for the sangeet screen", "संगीत की स्क्रीन के लिए", "Sangeet ki screen ke liye"]] },
    { m: 3, sku: "movie_3", name: ["3 minutes", "3 मिनट", "3 minute"], list: [["31 film scenes", "31 फ़िल्मी सीन", "31 filmi scenes"], ["5 chapters, the full story", "5 हिस्से, पूरी कहानी", "5 chapters, poori kahani"], ["The complete love story", "पूरी प्रेम कहानी", "Poori love story"]] },
  ];
  const price = (sku) => cfg?.prices?.[sku]?.rupees;
  const rupees = (n) => (n ? `₹${Number(n).toLocaleString("en-IN")}` : "");

  // ---------- the questions ----------
  // Options are [value, icon, en, hi, hinglish, (description en, hi, hinglish)].
  // The value (or the step's `answer` map) is plain English: it is what the scriptwriter reads.
  const OTHER = "other";
  const MET_MORE = {
    arranged: { title: () => [`Where did ${C()} first meet?`, `${Cap(C())} पहली बार कहाँ मिले?`, `${Cap(C())} pehli baar kahan mile?`], opts: [
      ["First met over chai at home", "☕", "Over chai at home", "घर पर चाय पर", "Ghar pe chai pe"],
      ["First met at a temple or gurudwara", "🛕", "At a temple or gurudwara", "मंदिर या गुरुद्वारे में", "Mandir ya gurudwara mein"],
      ["First talked on a video call", "📹", "On a video call first", "पहले वीडियो कॉल पर", "Pehle video call pe"],
      ["First met at a cafe or restaurant", "🍽️", "At a cafe or restaurant", "किसी कैफ़े या रेस्टोरेंट में", "Cafe ya restaurant mein"],
      ["First met at a family function", "🎊", "At a family function", "किसी फ़ैमिली फ़ंक्शन में", "Family function mein"]] },
    college: { title: ["How did it start?", "शुरुआत कैसे हुई?", "Shuruaat kaise hui?"], opts: [
      ["Same class", "📚", "Same class", "एक ही क्लास", "Same class"],
      ["Chats in the canteen", "🍵", "Canteen chats", "कैंटीन की बातें", "Canteen ki baatein"],
      ["Met at the college fest", "🎤", "At the college fest", "कॉलेज फ़ेस्ट में", "College fest mein"],
      ["Met in the library", "📖", "In the library", "लाइब्रेरी में", "Library mein"],
      ["Common friends in the hostel", "🏫", "Common hostel friends", "हॉस्टल के कॉमन दोस्त", "Hostel ke common friends"]] },
    work: { title: ["How did it start at work?", "ऑफ़िस में शुरुआत कैसे हुई?", "Office mein shuruaat kaise hui?"], opts: [
      ["Same team at work", "👥", "Same team", "एक ही टीम", "Same team"],
      ["Met on the very first day at work", "🌟", "On the very first day", "पहले ही दिन", "Pehle hi din"],
      ["Met at an office party", "🎉", "At an office party", "ऑफ़िस पार्टी में", "Office party mein"],
      ["Different teams, kept meeting in the lift", "🛗", "Different teams, same lift", "अलग टीम, एक ही लिफ़्ट", "Alag team, same lift"],
      ["Shared the same office cab", "🚕", "Same office cab", "एक ही ऑफ़िस कैब", "Same office cab"]] },
    wedding: { title: ["Whose wedding was it?", "किसकी शादी थी?", "Kiski shaadi thi?"], opts: [
      ["Met at a cousin's wedding", "👰", "A cousin's wedding", "कज़िन की शादी", "Cousin ki shaadi"],
      ["Met at a friend's wedding", "🥂", "A friend's wedding", "दोस्त की शादी", "Dost ki shaadi"],
      ["Danced together at the sangeet", "💃", "Danced at the sangeet", "संगीत में साथ नाचे", "Sangeet mein saath naache"],
      ["Met in the baraat", "🐎", "In the baraat", "बारात में", "Baraat mein"]] },
    friends: { title: ["How did the friends play cupid?", "दोस्तों ने कैसे मिलवाया?", "Dosto ne kaise milwaya?"], opts: [
      ["Met on a group trip", "🏔️", "A group trip", "ग्रुप ट्रिप पर", "Group trip pe"],
      ["Met at a birthday party", "🎂", "A birthday party", "बर्थडे पार्टी में", "Birthday party mein"],
      ["Friends set them up", "🤝", "Friends played matchmaker", "दोस्तों ने सेटिंग करवाई", "Dosto ne setting karwayi"],
      ["Same friend circle for years", "👫", "Same friend circle for years", "सालों से एक ही ग्रुप", "Saalon se same group"]] },
    online: { title: ["Where online?", "ऑनलाइन कहाँ?", "Online kahan?"], opts: [
      ["Started with Instagram DMs", "📸", "Instagram DMs", "Instagram पर मैसेज", "Instagram DMs"],
      ["Matrimony website", "💍", "Matrimony site", "मैट्रिमोनी साइट", "Matrimony site"],
      ["Dating app", "📱", "Dating app", "डेटिंग ऐप", "Dating app"],
      ["Met playing an online game", "🎮", "An online game", "ऑनलाइन गेम", "Online game"]] },
    childhood: { title: ["Since when?", "कब से?", "Kab se?"], opts: [
      ["Same school", "🎒", "Same school", "एक ही स्कूल", "Same school"],
      ["Same building or lane", "🏘️", "Same building or gali", "एक ही बिल्डिंग या गली", "Same building ya gali"],
      ["Their families have been friends for years", "👨‍👩‍👧", "Families are old friends", "घरवाले पुराने दोस्त हैं", "Gharwale purane dost hain"]] },
  };

  const STEPS = [
    { id: "who", type: "pick", field: "forWhom", top: true,
      title: () => T("Who is this film for?", "ये फ़िल्म किसके लिए है?", "Ye film kiske liye hai?"),
      opts: [
        ["us", "💑", "Our own wedding", "हमारी अपनी शादी", "Hamari apni shaadi"],
        ["child", "👪", "A gift for my son or daughter", "बेटे या बेटी के लिए तोहफ़ा", "Bete ya beti ke liye gift"],
        ["sibling", "🎁", "A gift for my brother or sister", "भाई या बहन के लिए तोहफ़ा", "Bhai ya behen ke liye gift"],
        ["friend", "🤗", "A gift for a friend", "दोस्त के लिए तोहफ़ा", "Dost ke liye gift"]],
      answer: { us: "The couple themselves", child: "A parent of the bride or groom, as a gift", sibling: "A brother or sister of the bride or groom, as a gift", friend: "A friend of the couple, as a gift" } },
    { id: "met", type: "pick", write: true,
      title: () => T(`How did ${C()} meet?`, `${Cap(C())} कैसे मिले?`, `${Cap(C())} kaise mile?`),
      opts: [
        ["arranged", "🏠", "Families arranged it", "घरवालों ने मिलवाया", "Gharwalon ne milwaya"],
        ["college", "🎓", "College or school", "कॉलेज या स्कूल", "College ya school"],
        ["work", "💼", "At work", "ऑफ़िस में", "Office mein"],
        ["wedding", "💃", "At someone's wedding", "किसी की शादी में", "Kisi ki shaadi mein"],
        ["friends", "👫", "Through friends", "दोस्तों के ज़रिए", "Dosto ke through"],
        ["online", "📱", "Online: Instagram, app or matrimony site", "ऑनलाइन: Instagram, ऐप या मैट्रिमोनी", "Online: Instagram, app ya matrimony"],
        ["childhood", "🏘️", "Childhood or neighbours", "बचपन से या पड़ोसी", "Bachpan se ya padosi"],
        [OTHER, "✍️", "Something else", "कुछ और", "Kuch aur"]],
      answer: { arranged: "The families arranged it", college: "College or school", work: "At work", wedding: "At someone's wedding", friends: "Through friends", online: "Online", childhood: "Childhood friends or neighbours" } },
    { id: "metMore", type: "pick", write: true, when: () => Boolean(MET_MORE[state.picks.met]),
      title: () => { const t = MET_MORE[state.picks.met].title; return L(typeof t === "function" ? t() : t); }, opts: () => MET_MORE[state.picks.met].opts },
    { id: "spark", type: "pick", field: "spark", write: true,
      title: () => T(`How did it start between ${C()}?`, `${Cap(C())} के बीच शुरुआत कैसे हुई?`, `${Cap(C())} ke beech shuruaat kaise hui?`),
      opts: [
        ["Love at first sight", "😍", "Love at first sight", "पहली नज़र का प्यार", "Pehli nazar ka pyaar"],
        ["Friends first, then love", "🤝", "Friends first, then love", "पहले दोस्ती, फिर प्यार", "Pehle dosti, phir pyaar"],
        ["The rishta came first, then love", "💍", "Rishta first, then love", "पहले रिश्ता, फिर प्यार", "Pehle rishta, phir pyaar"],
        ["Slowly, over long phone calls", "📞", "Slowly, over long phone calls", "धीरे-धीरे, लंबी फ़ोन कॉल्स पर", "Dheere dheere, lambi phone calls pe"],
        ["It took a while: they didn't get along at first", "😤", "Took a while (didn't get along at first!)", "वक़्त लगा (पहले बनती नहीं थी!)", "Time laga (pehle banti nahi thi!)"]] },
    { id: "laugh", type: "multi", field: "laugh", write: true,
      title: () => T(`What do ${C()} still laugh about?`, `किस बात पर ${C()} आज भी हँसते हैं?`, `${Cap(C())} aaj bhi kis baat pe hanste hain?`),
      hint: ["Pick any. These become the fun scenes.", "जितने चाहें चुनें। इन्हीं से मज़ेदार सीन बनेंगे।", "Jitne chahein chunein. Inhi se mazedaar scenes banenge."],
      opts: [
        ["One of them was super nervous at the first meeting", "😅", "Someone was super nervous at the first meeting", "पहली मुलाक़ात में कोई बहुत घबराया था", "Pehli mulaqat mein koi bahut nervous tha"],
        ["Something went wrong on the first date", "🙈", "Something went wrong on the first date", "पहली डेट पर कुछ गड़बड़ हो गई", "Pehli date pe kuch gadbad ho gayi"],
        ["Their parents almost caught the late-night calls", "📵", "Mummy-Papa almost caught the late-night calls", "मम्मी-पापा ने रात की कॉल्स लगभग पकड़ लीं", "Mummy-papa ne late-night calls pakad hi li thi"],
        ["Hours-long phone calls", "⏰", "Hours-long calls", "घंटों लंबी कॉल्स", "Ghanton lambi calls"],
        ["A big misunderstanding", "🤦", "A big misunderstanding", "एक बड़ी गलतफ़हमी", "Ek badi galatfehmi"],
        ["Someone's lovable habit", "🥰", "Someone's lovable habit", "किसी की प्यारी सी आदत", "Kisi ki pyaari si aadat"]] },
    { id: "proposal", type: "pick", field: "proposal", write: true,
      title: () => T("How did it become official?", "बात पक्की कैसे हुई?", "Baat pakki kaise hui?"),
      ph: ["The ring was hidden in a gulab jamun…", "अंगूठी गुलाब जामुन में छुपी थी…", "Ring gulab jamun mein chhupi thi…"],
      opts: [
        ["The groom proposed", "💍", "He proposed", "लड़के ने प्रपोज़ किया", "Ladke ne propose kiya"],
        ["The bride proposed", "💐", "She proposed", "लड़की ने प्रपोज़ किया", "Ladki ne propose kiya"],
        ["The families fixed the rishta", "🤝", "The families fixed the rishta", "घरवालों ने रिश्ता पक्का किया", "Gharwalon ne rishta pakka kiya"],
        ["At the roka or sagai", "🪔", "Roka or sagai", "रोका या सगाई", "Roka ya sagai"],
        ["They told their families together", "🏡", "They told their families together", "दोनों ने साथ में घर पर बताया", "Dono ne saath mein ghar pe bataya"]] },
    { id: "families", type: "multi", field: "families", write: true,
      title: () => T("And the families?", "और घरवाले?", "Aur gharwale?"),
      opts: [
        ["Happy from day one", "😊", "Happy from day one", "पहले दिन से खुश", "Pehle din se khush"],
        ["Took some convincing", "🙏", "Took some convincing", "मनाने में वक़्त लगा", "Manane mein time laga"],
        ["Mummy was the biggest fan", "👩", "Mummy was the biggest fan", "मम्मी सबसे बड़ी फ़ैन थीं", "Mummy sabse badi fan thi"],
        ["Papa needed a few meetings to say yes", "👨", "Papa needed a few meetings", "पापा ने कुछ मुलाक़ातें लीं", "Papa ne kuch mulaqatein li"],
        ["The siblings were secret helpers", "🤫", "Siblings were the secret helpers", "भाई-बहन ने चुपके से मदद की", "Bhai-behen ne chupke se help ki"]] },
    { id: "together", type: "multi", field: "together", write: true,
      title: () => T(`What do ${C()} love doing together?`, `${Cap(C())} को साथ में क्या पसंद है?`, `${Cap(C())} ko saath mein kya pasand hai?`),
      hint: ["Pick any.", "जितने चाहें चुनें।", "Jitne chahein chunein."],
      ph: ["Goa trips, her nani's house in Lucknow…", "गोवा की ट्रिप, लखनऊ में नानी का घर…", "Goa trips, Lucknow mein nani ka ghar…"],
      opts: [
        ["Long drives", "🚗", "Long drives", "लंबी ड्राइव", "Long drives"],
        ["Street food", "🍜", "Street food", "स्ट्रीट फ़ूड", "Street food"],
        ["Travelling", "✈️", "Travel", "घूमना", "Ghoomna"],
        ["Bollywood movies and songs", "🎬", "Bollywood movies and songs", "बॉलीवुड फ़िल्में और गाने", "Bollywood movies aur gaane"],
        ["Cooking", "🍳", "Cooking", "खाना बनाना", "Khana banana"],
        ["Cricket", "🏏", "Cricket", "क्रिकेट", "Cricket"],
        ["Temple visits", "🛕", "Temple visits", "मंदिर जाना", "Mandir jaana"],
        ["Dancing", "💃", "Dancing", "डांस", "Dance"],
        ["Their pet", "🐶", "Pets", "पालतू जानवर", "Pets"]] },
    { id: "look", type: "pick", field: "look", resetsPoster: true,
      title: () => T("How should your film look?", "आपकी फ़िल्म कैसी दिखे?", "Aapki film kaisi dikhe?"),
      opts: [
        ["realistic", "🎬", "Realistic", "असली जैसी", "Asli jaisi", "Like a real film shoot", "जैसे असली शूटिंग हुई हो", "Jaise asli shooting hui ho"],
        ["animated", "🧸", "3D animated", "3D एनिमेशन", "3D animation", "Like a family animated movie", "एनिमेटेड फ़िल्म जैसी", "Animated movie jaisi"],
        ["watercolour", "🎨", "Watercolour", "वॉटरकलर", "Watercolour", "A hand-painted storybook", "हाथ से रंगी कहानी की किताब", "Haath se rangi kahani ki kitaab"],
        ["miniature", "🖼", "Miniature painting", "मिनिएचर पेंटिंग", "Miniature painting", "Like a royal Indian painting", "शाही भारतीय चित्रकला जैसी", "Shahi Indian painting jaisi"]] },
    { id: "vibe", type: "pick", field: "vibe", resetsPoster: true,
      title: () => T("Pick the feel of the film", "फ़िल्म का अंदाज़ चुनें", "Film ka andaaz chunein"),
      opts: [
        ["bollywood", "🌅", "Bollywood romance", "बॉलीवुड रोमांस", "Bollywood romance", "Golden light, big emotions", "सुनहरी रोशनी, बड़े जज़्बात", "Sunehri roshni, bade jazbaat"],
        ["royal", "👑", "Royal", "शाही", "Shahi", "Palaces, gold and grandeur", "महल, सोना और शान", "Mahal, sona aur shaan"],
        ["fairytale", "🌸", "Fairytale", "परीकथा", "Pariyon ki kahani", "Soft, dreamy and floral", "नरम और सपनों जैसी", "Soft aur sapnon jaisi"],
        ["comedy", "😂", "Rom-com", "रोम-कॉम", "Rom-com", "Fun and light", "मज़ेदार, हल्की-फुल्की", "Mazedaar, halki-phulki"],
        ["travel", "🗺️", "Travel diary", "सफ़रनामा", "Safarnama", "Places travelled together", "साथ घूमी जगहें", "Saath ghoomi jagah"]] },
    { id: "wedding", render: renderWedding, valid: () => "" },
    { id: "sound", render: renderSound, valid: () => (!A.music ? T("Pick a music mood.", "संगीत का मूड चुनें।", "Music ka mood chunein.") : "") },
    { id: "names", render: renderNames, valid: () => (!A.bride?.trim() || !A.groom?.trim() ? T("Add both names.", "दोनों नाम लिखें।", "Dono naam likhein.") : "") },
    { id: "photos", render: renderPhotos,
      valid: () => (!state.photos.bride || !state.photos.groom ? T("Add both photos.", "दोनों फ़ोटो जोड़ें।", "Dono photo add karein.")
        : !state.consent ? T("Please tick the agreement box.", "कृपया सहमति वाला बॉक्स चुनें।", "Please agreement wala box tick karein.") : "") },
    { id: "contact", render: renderContact, leave: saveLead,
      valid: () => ((state.contact.phone || "").replace(/\D/g, "").length < 10 ? T("Add your 10-digit WhatsApp number.", "अपना 10 अंकों का WhatsApp नंबर लिखें।", "Apna 10 digit WhatsApp number likhein.")
        : state.contact.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(state.contact.email) ? T("That email doesn't look right.", "ईमेल सही नहीं लग रहा।", "Email sahi nahi lag raha.") : "") },
    { id: "poster", render: renderPoster, valid: () => "" },
    { id: "order", render: renderOrder, valid: () => "", last: true },
  ];
  const byId = (id) => STEPS.find((s) => s.id === id);
  STEPS.forEach((s) => {
    if (s.type === "pick") s.valid = () => {
      const p = state.picks[s.id];
      return (p && p !== OTHER) || (state.notes[s.id] || "").trim() ? "" : T("Tap one to continue.", "आगे बढ़ने के लिए एक चुनें।", "Aage badhne ke liye ek chunein.");
    };
    if (s.type === "multi") s.valid = () => "";
  });
  const optsOf = (s) => (typeof s.opts === "function" ? s.opts() : s.opts);
  const note = (id) => (state.notes[id] || "").trim();

  // Turns taps and typed notes into the plain answers the scriptwriter reads.
  function compile(s) {
    if (s.id === "met" || s.id === "metMore") {
      const m = state.picks.met;
      A.met = m && m !== OTHER ? byId("met").answer[m] : note("met") ? "Something else" : "";
      A.metStory = [note("met"), MET_MORE[m] ? state.picks.metMore || "" : "", MET_MORE[m] ? note("metMore") : ""].filter(Boolean).join(". ");
      if (!A.met) delete A.met;
      if (!A.metStory) delete A.metStory;
      return;
    }
    if (!s.field) return;
    const words = [].concat(state.picks[s.id] || []).filter((v) => v !== OTHER).map((v) => (s.answer && s.answer[v]) || v);
    const value = [...words, note(s.id)].filter(Boolean).join(". ");
    if (value) A[s.field] = value; else delete A[s.field];
  }

  // ---------- reusable pieces ----------
  const H = (title, hint) => [el("h2", {}, title), hint ? el("p", { class: "hint" }, L(hint)) : null];
  function field(label, key, opts = {}) {
    const input = el(opts.area ? "textarea" : "input", {
      type: opts.type || "text", placeholder: opts.ph ? L(opts.ph) : "", maxlength: opts.max || (opts.area ? 600 : 120), value: A[key] || "",
      oninput: (e) => { A[key] = e.target.value; save(); },
    });
    if (opts.area) input.value = A[key] || "";
    return el("label", { class: "field" }, el("span", {}, L(label)), input, opts.small ? el("small", {}, L(opts.small)) : null);
  }
  const MIC = ["🎤 Tip: tap the mic on your keyboard and just speak.", "🎤 कीबोर्ड का माइक दबाकर बोल भी सकते हैं।", "🎤 Keyboard ka mic dabakar bol bhi sakte hain."];
  function writeBox(s, open) {
    const box = el("div", { class: "write" });
    const draw = (isOpen) => {
      if (!isOpen) {
        box.replaceChildren(el("button", { type: "button", class: "write-open", onclick: () => { draw(true); box.querySelector("textarea").focus(); } },
          T("✍️ Write in your own words (optional)", "✍️ अपने शब्दों में लिखें (वैकल्पिक)", "✍️ Apne shabdon mein likhein (optional)")));
        return;
      }
      const ta = el("textarea", { maxlength: 600, placeholder: s.ph ? L(s.ph) : T("Hindi, English or Hinglish, anything is fine", "हिंदी, English या Hinglish, कुछ भी चलेगा", "Hindi, English ya Hinglish, kuch bhi chalega"),
        oninput: (e) => { state.notes[s.id] = e.target.value; compile(s); save(); syncNext(); } });
      ta.value = state.notes[s.id] || "";
      box.replaceChildren(el("label", { class: "field" }, el("span", {}, T("In your own words", "अपने शब्दों में", "Apne shabdon mein")), ta, el("small", {}, L(MIC))));
    };
    draw(open || Boolean(note(s.id)));
    return box;
  }
  /// 3D picture for an answer (Fluent Emoji, MIT licence, served from /movie/emoji/). Falls back to the plain emoji.
  function pic(icon) {
    const code = [...icon].map((c) => c.codePointAt(0).toString(16)).join("-");
    const img = el("img", { src: `/movie/emoji/${code}.webp`, alt: "", loading: "lazy", decoding: "async", width: "44", height: "44" });
    img.onerror = () => img.replaceWith(icon);
    return img;
  }
  function renderPick(s) {
    const multi = s.type === "multi";
    const list = el("div", { class: "picks", role: "group" });
    let write;
    const isOn = (v) => (multi ? (state.picks[s.id] || []).includes(v) : state.picks[s.id] === v);
    const draw = () => list.replaceChildren(...optsOf(s).map(([v, icon, en, hi, hg, den, dhi, dhg]) => el("button", {
      type: "button", class: `pick${multi ? " multi" : ""}`, "aria-pressed": String(isOn(v)),
      onclick: () => {
        if (multi) {
          const cur = new Set(state.picks[s.id] || []);
          if (cur.has(v)) cur.delete(v); else cur.add(v);
          state.picks[s.id] = [...cur];
        } else state.picks[s.id] = v;
        if (s.id === "met") { delete state.picks.metMore; delete state.notes.metMore; }
        if (s.resetsPoster) state.poster = null;
        compile(s);
        save(); draw(); syncNext();
        if (multi) return;
        if (v === OTHER) { const nw = writeBox(s, true); write.replaceWith(nw); write = nw; nw.querySelector("textarea")?.focus(); return; }
        const here = at;
        setTimeout(() => { if (at === here) go(1); }, 260); // tapping an answer moves on, like turning a page
      },
    }, el("span", { class: "ic", "aria-hidden": "true" }, pic(icon)),
      el("span", { class: "tx" }, el("b", {}, T(en, hi, hg)), den ? el("small", {}, T(den, dhi, dhg)) : null),
      multi ? el("span", { class: "tick", "aria-hidden": "true" }, isOn(v) ? "✓" : "") : null)));
    draw();
    const out = [];
    if (s.top) {
      out.push(langPills(), el("span", { class: "eyebrow kicker" }, T("Your love story, as a movie", "आपकी प्रेम कहानी, एक फ़िल्म", "Aapki love story, ek film")), el("div", { class: "badges" },
        el("span", {}, T("About 5 minutes", "लगभग 5 मिनट", "Bas 5 minute")),
        el("span", {}, T("Free poster", "मुफ़्त पोस्टर", "Free poster")),
        el("span", {}, T("Pay only at the end", "पेमेंट सबसे आख़िर में", "Payment sabse last mein"))));
    }
    out.push(...H(s.title(), s.hint), list);
    if (s.top) out.push(el("button", { type: "button", class: "linkish", onclick: () => close() }, T("Prices and how it works", "कीमत और कैसे बनती है", "Price aur kaise banti hai")));
    if (s.write) out.push(write = writeBox(s, state.picks[s.id] === OTHER));
    return out;
  }

  function photoBox(role, label) {
    const input = el("input", { type: "file", accept: "image/*", hidden: true });
    const box = el("label", { class: "ph" }, input);
    const draw = () => {
      box.replaceChildren(input);
      if (state.photos[role]) box.append(el("img", { src: state.photos[role], alt: "" }), el("span", { class: "lbl" }, L(label)));
      else box.append(el("div", {}, el("b", {}, "📷"), L(label), el("br"), el("small", {}, T("Tap to add", "जोड़ने के लिए छुएँ", "Add karne ke liye tap karein"))));
    };
    input.addEventListener("change", async () => {
      const f = input.files[0]; if (!f) return;
      try { state.photos[role] = await W.shrinkImage(f, 1280, 0.88); state.poster = null; posterErr = ""; save(); draw(); }
      catch (e) { toast(e.message); }
    });
    draw();
    return box;
  }
  function chips(key, list, onPick) {
    const box = el("div", { class: "chips", role: "group", style: "margin-bottom:16px" });
    const draw = () => box.replaceChildren(...list.map(([v, en, hi, hg]) => el("button", {
      type: "button", class: "chip", "aria-pressed": String(A[key] === v),
      onclick: () => { A[key] = v; save(); draw(); onPick && onPick(v); },
    }, T(en, hi, hg))));
    draw();
    return box;
  }
  function options(get, set, list) {
    const box = el("div", { class: "opt-grid", style: "margin-bottom:16px" });
    const draw = () => box.replaceChildren(...list.map(([v, name, desc]) => el("button", {
      type: "button", class: "opt", "aria-pressed": String(get() === v), onclick: () => { set(v); save(); draw(); },
    }, el("b", {}, L(name)), desc ? el("span", {}, L(desc)) : null)));
    draw();
    return box;
  }

  // ---------- the form-like screens ----------
  function renderWedding() {
    const more = el("details", { class: "more" }, el("summary", {}, T("Add more details (optional)", "और जानकारी जोड़ें (वैकल्पिक)", "Aur details add karein (optional)")),
      field(["Region or community", "क्षेत्र या समुदाय", "Region ya community"], "region", { ph: ["Punjabi, Tamil, Marwari, Bengali…", "पंजाबी, तमिल, मारवाड़ी, बंगाली…", "Punjabi, Tamil, Marwari, Bengali…"] }),
      field(["Outfits", "कपड़े", "Outfits"], "outfits", { ph: ["Red lehenga, ivory sherwani", "लाल लहंगा, आइवरी शेरवानी", "Laal lehenga, ivory sherwani"] }),
      field(["How should the film end?", "फ़िल्म का अंत कैसा हो?", "Film ka end kaisa ho?"], "message", { ph: ["See you at the wedding!", "शादी में ज़रूर आइए!", "Shaadi mein zaroor aaiye!"] }));
    if (A.region || A.outfits || A.message) more.open = true;
    return [...H(T("The wedding", "शादी", "Shaadi"), ["All optional. It helps us get the rituals and clothes right.", "सब वैकल्पिक है। इससे रस्में और कपड़े सही बनते हैं।", "Sab optional hai. Isse rasmein aur kapde sahi bante hain."]),
      el("span", { class: "label" }, T("Tradition", "परंपरा", "Parampara")),
      chips("tradition", [["Hindu", "Hindu", "हिंदू", "Hindu"], ["Muslim", "Muslim", "मुस्लिम", "Muslim"], ["Sikh", "Sikh", "सिख", "Sikh"], ["Christian", "Christian", "ईसाई", "Christian"], ["Jain", "Jain", "जैन", "Jain"], ["Mixed", "Mixed", "मिली-जुली", "Mixed"], ["", "Prefer not to say", "नहीं बताना", "Nahi batana"]]),
      el("div", { class: "grid2" }, field(["Wedding date", "शादी की तारीख़", "Shaadi ki date"], "weddingDate", { type: "date" }), field(["City", "शहर", "Shehar"], "weddingCity", { ph: ["Udaipur", "उदयपुर", "Udaipur"] })),
      more];
  }
  function renderSound() {
    return [...H(T("Music, words and screen", "संगीत, शब्द और स्क्रीन", "Music, shabd aur screen")),
      el("span", { class: "label" }, T("Music mood", "संगीत का मूड", "Music ka mood")),
      chips("music", [["romantic", "Romantic", "रोमांटिक", "Romantic"], ["royal", "Royal and grand", "शाही", "Shahi"], ["sufi", "Sufi", "सूफ़ी", "Sufi"], ["classical", "Indian classical", "शास्त्रीय", "Classical"], ["upbeat", "Fun and upbeat", "मस्ती भरा", "Masti bhara"]]),
      el("span", { class: "label" }, T("Words on screen", "स्क्रीन पर शब्द", "Screen pe shabd")),
      options(() => state.lang, (v) => { state.lang = v; state.langPicked = true; }, [["en", "English", ["Simple English", "आसान English", "Simple English"]], ["hi", "हिंदी", ["In Devanagari", "देवनागरी में", "Devanagari mein"]]]),
      el("span", { class: "label" }, T("Where will it play?", "कहाँ चलाएँगे?", "Kahan chalayenge?")),
      options(() => state.format, (v) => { state.format = v; state.poster = null; }, [["vertical", ["📱 Phone", "📱 फ़ोन", "📱 Phone"], ["For WhatsApp and Instagram", "WhatsApp-Instagram के लिए", "WhatsApp aur Instagram ke liye"]], ["wide", ["📺 Big screen", "📺 बड़ी स्क्रीन", "📺 Badi screen"], ["For the sangeet or TV", "संगीत या TV के लिए", "Sangeet ya TV ke liye"]]])];
  }
  function renderNames() {
    return [...H(T("Who are the stars?", "फ़िल्म के हीरो-हीरोइन कौन?", "Film ke hero-heroine kaun?"), ["Names go on the title cards.", "नाम टाइटल में दिखेंगे।", "Naam title cards pe dikhenge."]),
      field(["Bride's name", "दुल्हन का नाम", "Dulhan ka naam"], "bride", { ph: ["Ananya", "अनन्या", "Ananya"], max: 60 }),
      field(["Groom's name", "दूल्हे का नाम", "Dulhe ka naam"], "groom", { ph: ["Arjun", "अर्जुन", "Arjun"], max: 60 }),
      field(gift() ? ["What do they call each other? (optional)", "एक-दूसरे को क्या बुलाते हैं? (वैकल्पिक)", "Ek doosre ko kya bulate hain? (optional)"] : ["What do you call each other? (optional)", "एक-दूसरे को क्या बुलाते हैं? (वैकल्पिक)", "Ek doosre ko kya bulate ho? (optional)"], "nicknames", { ph: ["Annu and Juju", "अन्नू और जुजु", "Annu aur Juju"] })];
  }
  function renderPhotos() {
    const agree = gift()
      ? T("I have the couple's permission to use these photos for their film.", "इन फ़ोटो से फ़िल्म बनाने के लिए दूल्हा-दुल्हन की अनुमति है।", "In photos se film banane ke liye dulha-dulhan ki permission hai.")
      : T("Both of us agree to these photos being used to make our film.", "हम दोनों इन फ़ोटो से अपनी फ़िल्म बनाने के लिए सहमत हैं।", "Hum dono in photos se apni film banane ke liye agree karte hain.");
    return [...H(T("One photo of each", "दोनों की एक-एक फ़ोटो", "Dono ki ek-ek photo"),
      ["Facing the camera, good light, face clearly visible, one person per photo. No sunglasses or filters.", "सामने से, अच्छी रोशनी में, चेहरा साफ़। एक फ़ोटो में एक ही व्यक्ति। काला चश्मा या फ़िल्टर नहीं।", "Saamne se, achhi roshni mein, chehra saaf. Ek photo mein ek hi insaan. Kaala chashma ya filter nahi."]),
      el("div", { class: "photos" }, photoBox("bride", ["Bride", "दुल्हन", "Dulhan"]), photoBox("groom", ["Groom", "दूल्हा", "Dulha"])),
      el("label", { class: "check" }, el("input", { type: "checkbox", checked: state.consent, onchange: (e) => { state.consent = e.target.checked; save(); } }), el("span", {}, agree)),
      el("p", { class: "hint small", style: "margin-top:12px" }, T("🔒 Used only for this film. Deleted automatically after 30 days.", "🔒 सिर्फ़ इसी फ़िल्म के लिए। 30 दिन बाद अपने आप मिट जाती हैं।", "🔒 Sirf isi film ke liye. 30 din baad apne aap delete ho jaati hain."))];
  }

  // ---------- where to send the poster (a lead the team can follow up by hand) ----------
  function renderContact() {
    const phone = el("input", { type: "tel", inputmode: "tel", autocomplete: "tel", placeholder: "98765 43210", value: state.contact.phone || "", oninput: (e) => { state.contact.phone = e.target.value; save(); } });
    const email = el("input", { type: "email", autocomplete: "email", placeholder: "you@example.com", value: state.contact.email || "", oninput: (e) => { state.contact.email = e.target.value; save(); } });
    if (state.remindAsked !== 2) { state.remind = false; state.remindAsked = 2; } // nobody is signed up for emails unless they tick the box
    return [...H(gift() ? T("Where should we send the poster?", "पोस्टर कहाँ भेजें?", "Poster kahan bhejein?") : T("Your poster is almost ready. Where should we send it?", "आपका पोस्टर लगभग तैयार है। कहाँ भेजें?", "Aapka poster lagbhag ready hai. Kahan bhejein?"),
      ["If you order, your film link comes to this number too.", "ऑर्डर करने पर फ़िल्म का लिंक भी इसी नंबर पर आएगा।", "Order karne pe film ka link bhi isi number pe aayega."]),
      el("label", { class: "field" }, el("span", {}, T("WhatsApp number", "WhatsApp नंबर", "WhatsApp number")), phone),
      el("label", { class: "field" }, el("span", {}, T("Email (optional)", "ईमेल (वैकल्पिक)", "Email (optional)")), email),
      el("label", { class: "check" }, el("input", { type: "checkbox", checked: state.remind, onchange: (e) => { state.remind = e.target.checked; save(); } }),
        el("span", {}, T("Email me about my film: tips, prices and reminders (up to 6 emails over 2 weeks, stops when you order, unsubscribe anytime). We may also send up to 2 WhatsApp reminders.", "मुझे मेरी फ़िल्म के बारे में ईमेल भेजें: टिप्स, कीमतें और रिमाइंडर (2 हफ़्ते में ज़्यादा से ज़्यादा 6 ईमेल, ऑर्डर करते ही बंद, कभी भी बंद कर सकते हैं)। ज़्यादा से ज़्यादा 2 WhatsApp रिमाइंडर भी आ सकते हैं।", "Mujhe meri film ke baare mein email bhejein: tips, prices aur reminders (2 hafte mein zyada se zyada 6 email, order karte hi band, kabhi bhi band kar sakte hain). Zyada se zyada 2 WhatsApp reminder bhi aa sakte hain."))),
      el("p", { class: "hint small", style: "margin-top:12px" }, T("🔒 No spam, never shared. Used only for your poster and film.", "🔒 कोई स्पैम नहीं, किसी को नहीं दिया जाता। सिर्फ़ आपके पोस्टर और फ़िल्म के लिए।", "🔒 Koi spam nahi, kisi ko share nahi. Sirf aapke poster aur film ke liye."))];
  }
  /// Saves the number before the poster. Never blocks the flow: if it can't be saved, they carry on.
  async function saveLead() {
    const key = JSON.stringify([state.contact.phone, state.contact.email, state.remind]);
    if (state.leadFor === key && state.lead) return;
    try {
      const r = await W.api("movie-lead", { body: { device: W.device(), phone: state.contact.phone, email: state.contact.email || "", remind: Boolean(state.remind), names: `${A.bride || ""} & ${A.groom || ""}`, lang: lang(), gift: gift(), ref: state.ref || "", ads: W.ads.payload() } });
      if (r.id) { state.lead = r.id; state.leadFor = key; save(); W.ads.event("Lead", { content_name: "Shaadi Movie poster" }, r.id); W.track("movie_lead", { lang: lang(), gift: gift() }); }
    } catch {}
  }

  // ---------- free poster: the reveal before paying ----------
  let posterBusy = false;
  let posterErr = "";
  let posterLimited = false;
  function posterView() {
    if (!state.poster) return null;
    return el("div", { class: "poster" }, el("img", { src: state.poster, alt: T("Your movie poster", "आपका फ़िल्म पोस्टर", "Aapka movie poster") }),
      el("div", { class: "ttl" }, el("span", {}, T("A love story", "एक प्रेम कहानी", "Ek prem kahani")), el("b", {}, `${A.bride || ""} & ${A.groom || ""}`)),
      el("span", { class: "ai" }, T("AI-made preview", "AI से बना प्रीव्यू", "AI se bana preview")));
  }
  async function makePoster() {
    if (posterBusy) return;
    if (!cfg?.features?.movie) { posterErr = T("Free posters open very soon. You can still continue.", "मुफ़्त पोस्टर बहुत जल्द शुरू होंगे। आप आगे बढ़ सकते हैं।", "Free posters bahut jald shuru honge. Aap aage badh sakte hain."); redrawPoster(); return; }
    posterBusy = true; posterErr = ""; posterStart = Date.now(); redrawPoster();
    try {
      const r = await W.api("movie-poster", { body: { device: W.device(), bride: state.photos.bride, groom: state.photos.groom, consent: true, style: A.vibe, look: A.look, format: state.format === "wide" ? "wide" : "tall", bride_name: A.bride, groom_name: A.groom } });
      state.poster = r.image; save();
      W.track("movie_poster", { lang: lang() });
    } catch (e) {
      // The free-poster limits are the common case; say them in the couple's language.
      posterErr = e.status === 429 ? T("Free posters are used up for today. You can still order your film, or come back tomorrow.", "आज के मुफ़्त पोस्टर ख़त्म हो गए। आप फ़िल्म ऑर्डर कर सकते हैं, या कल फिर आइए।", "Aaj ke free posters khatam ho gaye. Aap film order kar sakte hain, ya kal phir aaiye.") : e.message;
      posterLimited = e.status === 429;
    }
    finally { posterBusy = false; redrawPoster(); }
  }
  // Three bars that fill while the poster is made (the real work is one AI call of about 20-30 seconds;
  // the bars follow the clock and finish when the poster arrives).
  let posterStart = 0;
  let barTimer = 0;
  const BARS = [
    [() => T("Reading your story", "आपकी कहानी पढ़ रहे हैं", "Aapki kahani padh rahe hain"), 3500],
    [() => T(`Placing ${A.bride || "the bride"} and ${A.groom || "the groom"} in the scene`, `${A.bride || "दुल्हन"} और ${A.groom || "दूल्हे"} को सीन में ला रहे हैं`, `${A.bride || "Dulhan"} aur ${A.groom || "Dulhe"} ko scene mein la rahe hain`), 14000],
    [() => T("Painting the poster", "पोस्टर पेंट कर रहे हैं", "Poster paint kar rahe hain"), 26000],
  ];
  function progressView() {
    const rows = BARS.map(([label]) => {
      const i = el("i"); const pct = el("b", {}, "0%");
      return [el("div", { class: "pbar" }, el("div", { class: "pbar-top" }, el("span", {}, label()), pct), el("div", { class: "pbar-track" }, i)), i, pct];
    });
    const tick = () => {
      if (!document.body.contains(rows[0][0])) return clearInterval(barTimer);
      const t = Date.now() - (posterStart || Date.now());
      let from = 0;
      BARS.forEach(([, until], k) => {
        const span = until - from;
        // eases towards 97% so a slow poster never looks finished before it is
        const v = t <= from ? 0 : Math.min(97, Math.round(100 * (1 - Math.exp(-3 * (t - from) / span))));
        rows[k][1].style.width = `${v}%`; rows[k][2].textContent = `${v}%`;
        from = until * 0.55;
      });
    };
    clearInterval(barTimer); barTimer = setInterval(tick, 250); setTimeout(tick, 0);
    return el("div", { class: "progress" }, el("div", { class: "painting small" }, el("div", { class: "spin" })), ...rows.map((r) => r[0]),
      el("button", { type: "button", class: "linkish", onclick: () => go(1) }, T("Continue without waiting", "इंतज़ार किए बिना आगे बढ़ें", "Bina wait kiye aage badhein")));
  }
  const redrawPoster = () => { if (STEPS[at].id === "poster" && !document.getElementById("wizard").hidden) show(at); };
  function renderPoster() {
    const share = state.poster ? el("button", { class: "btn wa block", type: "button", onclick: async () => {
      try { const blob = await (await fetch(state.poster)).blob(); await W.shareImage(blob, "our-movie-poster.jpg", T("Our love story is becoming a movie! 🎬", "हमारी प्रेम कहानी फ़िल्म बन रही है! 🎬", "Hamari love story film ban rahi hai! 🎬")); }
      catch { window.open(state.poster, "_blank", "noopener"); }
    } }, T("Share on WhatsApp", "WhatsApp पर भेजें", "WhatsApp pe bhejein")) : null;
    if (!state.poster && !posterBusy && !posterErr && cfg?.features?.movie) setTimeout(makePoster, 200); // the reveal starts by itself
    return [
      ...H(state.poster ? T("Your poster is ready! 🎬", "आपका पोस्टर तैयार है! 🎬", "Aapka poster ready hai! 🎬") : T("Your free movie poster", "आपका मुफ़्त फ़िल्म पोस्टर", "Aapka free movie poster"),
        state.poster ? ["Send it to the family. This is the look of your film.", "घरवालों को भेजिए। फ़िल्म ऐसी ही दिखेगी।", "Family ko bhejiye. Film aisi hi dikhegi."] : null),
      posterBusy || (!state.poster && !posterErr && cfg?.features?.movie)
        ? progressView()
        : posterView() || el("div", { class: "summary" }, T("We put the two of them into a movie poster in the style you picked. Free.", "आपके चुने अंदाज़ में दोनों का फ़िल्म पोस्टर। मुफ़्त।", "Aapke chune andaaz mein dono ka movie poster. Free.")),
      share,
      posterErr ? el("div", { class: "notice" }, posterErr) : null,
      !posterBusy && !posterLimited && (state.poster || posterErr) && cfg?.features?.movie ? el("button", { class: "btn ghost dark block", style: "margin-top:10px", type: "button", onclick: () => { state.poster = null; makePoster(); } },
        state.poster ? T("Make another", "दूसरा बनाएँ", "Doosra banayein") : T("Try again", "फिर से कोशिश करें", "Phir se try karein")) : null];
  }

  // ---------- order ----------
  function renderOrder() {
    const status = el("div");
    const tiers = options(() => state.minutes, (v) => { state.minutes = v; payBtn.textContent = payLabel(); },
      TIERS.map((t) => [t.m, t.name.map((n) => `${n} · ${rupees(price(t.sku))}`), t.list[1]]));
    tiers.classList.add("one-col");
    const phone = el("input", { type: "tel", inputmode: "tel", placeholder: "98765 43210", value: state.contact.phone || "", oninput: (e) => { state.contact.phone = e.target.value; save(); } });
    const email = el("input", { type: "email", placeholder: "you@example.com", value: state.contact.email || "", oninput: (e) => { state.contact.email = e.target.value; save(); } });
    const payLabel = () => { const p = rupees(price(TIERS.find((t) => t.m === state.minutes).sku)); return T(`Pay ${p} and make the film`, `${p} देकर फ़िल्म बनवाएँ`, `${p} pay karke film banwayein`); };
    const payBtn = el("button", { class: "btn gold block", type: "button", onclick: pay }, payLabel());
    async function pay() {
      status.replaceChildren();
      STEPS.forEach(compile);
      const bad = STEPS.find((s) => (!s.when || s.when()) && s.valid());
      if (bad) { toast(bad.valid()); return show(STEPS.indexOf(bad)); }
      if ((state.contact.phone || "").replace(/\D/g, "").length < 10) return toast(T("Add your WhatsApp number.", "अपना WhatsApp नंबर लिखें।", "Apna WhatsApp number likhein."));
      if (!cfg.features.movie || !cfg.features.payments) {
        status.replaceChildren(el("div", { class: "notice" }, T("Orders open very soon. Your answers are saved on this phone, so you won't need to fill them again.", "ऑर्डर बहुत जल्द शुरू होंगे। आपके जवाब इसी फ़ोन पर सेव हैं, दोबारा भरने की ज़रूरत नहीं।", "Orders bahut jald shuru honge. Aapke jawab isi phone pe save hain, dobara bharne ki zaroorat nahi.")));
        return;
      }
      W.busy(payBtn, true, T("Saving your story…", "आपकी कहानी सेव हो रही है…", "Aapki kahani save ho rahi hai…"));
      try {
        let mine = JSON.parse(localStorage.getItem(MINE) || "[]");
        let order = state.orderFor === JSON.stringify([state.minutes]) && state.order ? state.order : null;
        if (!order) {
          order = await W.api("movie", { body: { device: W.device(), answers: A, bride: state.photos.bride, groom: state.photos.groom, minutes: state.minutes, format: state.format, lang: state.lang, contact: state.contact, consent: true, adsOk: Boolean(state.adsOk), gift: gift(), lead: state.lead || "", ref: state.ref || "" } });
          state.order = order; state.orderFor = JSON.stringify([state.minutes]); save();
          mine = [{ id: order.id, key: order.key, names: `${A.bride} & ${A.groom}`, at: Date.now() }, ...mine].slice(0, 10);
          localStorage.setItem(MINE, JSON.stringify(mine));
        } else {
          await W.api("movie", { body: { action: "ads", id: order.id, key: order.key, ok: Boolean(state.adsOk), gift: gift() } }).catch(() => {});
        }
        W.busy(payBtn, false); W.busy(payBtn, true, T("Opening secure payment…", "सुरक्षित पेमेंट खुल रहा है…", "Secure payment khul raha hai…"));
        W.track("movie_checkout", { minutes: state.minutes, lang: lang(), gift: gift() });
        // After paying, the buyer lands on their film's private status page, which confirms the payment.
        await W.buy(TIERS.find((t) => t.m === state.minutes).sku, { movie: order.id, key: order.key, back: `${W.MOVIE_BASE}/status/#id=${order.id}&key=${order.key}` });
      } catch (e) {
        if (e.data?.error && /already paid/.test(e.data.error)) { location.href = `${W.MOVIE_BASE}/status/#id=${state.order.id}&key=${state.order.key}`; return; }
        status.replaceChildren(el("div", { class: `notice${e.cancelled ? "" : " bad"}` }, e.message));
      } finally { W.busy(payBtn, false); }
    }
    const vibe = byId("vibe").opts.find((o) => o[0] === A.vibe);
    const story = [A.bride && A.groom ? `${A.bride} & ${A.groom}` : "", vibe ? T(vibe[2], vibe[3], vibe[4]) : "", A.weddingCity, A.weddingDate ? W.formatDate(A.weddingDate, lang() === "hi" ? "hi" : "en") : ""].filter(Boolean).join(" · ");
    return [...H(T("Choose your film", "अपनी फ़िल्म चुनें", "Apni film chunein")),
      story ? el("div", { class: "summary" }, story) : null,
      tiers,
      el("label", { class: "field" }, el("span", {}, T("Your WhatsApp number (we send the film link here)", "आपका WhatsApp नंबर (फ़िल्म का लिंक यहीं आएगा)", "Aapka WhatsApp number (film ka link yahin aayega)")), phone),
      el("label", { class: "field" }, el("span", {}, T("Email (optional)", "ईमेल (वैकल्पिक)", "Email (optional)")), email),
      el("p", { class: "hint small" }, T("Ready in about 48 hours. A person on our team checks every film before you get it.", "लगभग 48 घंटे में तैयार। भेजने से पहले हमारी टीम हर फ़िल्म देखती है।", "Lagbhag 48 ghante mein ready. Bhejne se pehle hamari team har film dekhti hai."), cfg?.paymentProvider ? ` ${W.payNote(cfg)}` : ""),
      el("label", { class: "check" }, el("input", { type: "checkbox", checked: Boolean(state.adsOk), onchange: (e) => { state.adsOk = e.target.checked; save(); } }),
        el("span", {}, gift()
          ? T("Optional: the couple is happy for Shaadi Movie to share the finished film, or parts of it, in our ads and social media posts. You can change this later on the film's page.", "वैकल्पिक: दूल्हा-दुल्हन सहमत हैं कि Shaadi Movie तैयार फ़िल्म या उसके हिस्से अपने विज्ञापनों और सोशल मीडिया पोस्ट में दिखा सकता है। बाद में फ़िल्म के पेज पर बदल सकते हैं।", "Optional: dulha-dulhan agree karte hain ki Shaadi Movie poori film ya uske hisse apne ads aur social media posts mein dikha sakta hai. Baad mein film ke page pe badal sakte hain.")
          : T("Optional: you can share our finished film, or parts of it, in Shaadi Movie ads and social media posts. You can change this later on the film's page.", "वैकल्पिक: Shaadi Movie हमारी तैयार फ़िल्म या उसके हिस्से अपने विज्ञापनों और सोशल मीडिया पोस्ट में दिखा सकता है। बाद में फ़िल्म के पेज पर बदल सकते हैं।", "Optional: Shaadi Movie hamari poori film ya uske hisse apne ads aur social media posts mein dikha sakta hai. Baad mein film ke page pe badal sakte hain."))),
      payBtn, status];
  }

  // ---------- wizard engine ----------
  let at = 0;
  const body = document.getElementById("wz-body");
  const next = document.getElementById("wz-next");
  const visible = () => STEPS.filter((s) => (s.id === "metMore" ? state.picks.met !== OTHER : !s.when || s.when()));
  function syncNext() {
    const s = STEPS[at];
    const foot = next.parentElement.parentElement;
    let label = T("Next", "आगे", "Aage");
    foot.hidden = Boolean(s.last);
    if (s.type === "pick") foot.hidden = Boolean(s.valid()); // until something is picked, tapping an answer is the way on
    if (s.type === "multi") label = (state.picks[s.id] || []).length || note(s.id) ? T("Continue", "आगे", "Aage") : T("Skip", "छोड़ें", "Skip karein");
    if (s.id === "photos") label = T("Show my poster", "मेरा पोस्टर दिखाएँ", "Mera poster dikhao");
    if (s.id === "poster") label = state.poster ? T("Continue to my film", "फ़िल्म की ओर आगे", "Film ki taraf aage") : T("Skip the poster", "पोस्टर छोड़ें", "Poster skip karein");
    next.textContent = label;
  }
  function show(i) {
    at = Math.max(0, Math.min(STEPS.length - 1, i));
    if (STEPS[at].when && !STEPS[at].when()) return show(at + 1);
    const s = STEPS[at];
    body.replaceChildren(...(s.render ? s.render() : renderPick(s)).filter(Boolean));
    const vis = visible(); const n = vis.indexOf(s) + 1;
    document.querySelector(".wz-back").style.visibility = n === 1 ? "hidden" : "visible";
    document.querySelector(".wz-bar i").style.width = `${(n / vis.length) * 100}%`;
    document.querySelector(".wz-count").textContent = T(`Step ${n} of ${vis.length}`, `चरण ${n} / ${vis.length}`, `Step ${n}/${vis.length}`);
    document.querySelector(".wz-pct").textContent = T(`${Math.round((n / vis.length) * 100)}% done`, `${Math.round((n / vis.length) * 100)}% पूरा`, `${Math.round((n / vis.length) * 100)}% done`);
    syncNext();
    if (location.hash !== `#${s.id}`) { history.replaceState(null, "", `#${s.id}`); window.scrollTo(0, 0); W.track("movie_step", { step: s.id, lang: lang() }); }
  }
  async function go(dir) {
    if (dir > 0) { const err = STEPS[at].valid(); if (err) return toast(err); }
    if (dir > 0 && STEPS[at].leave) { W.busy(next, true); try { await STEPS[at].leave(); } finally { W.busy(next, false); } }
    let i = at + dir;
    while (i >= 0 && i < STEPS.length && STEPS[i].when && !STEPS[i].when()) i += dir;
    if (i < 0) return close();
    show(i);
  }
  next.addEventListener("click", () => go(1));
  document.querySelector(".wz-back").addEventListener("click", () => go(-1));
  let opened = false;
  function open(stepId) {
    document.getElementById("landing").hidden = true;
    document.getElementById("wizard").hidden = false;
    if (!opened) { opened = true; W.ads.event("ViewContent", { content_name: "Shaadi Movie quiz" }); W.track("movie_quiz_open", { lang: lang() }); }
    const firstMissing = STEPS.findIndex((s) => (!s.when || s.when()) && s.valid());
    const want = STEPS.findIndex((s) => s.id === stepId);
    show(want >= 0 && (firstMissing < 0 || want <= firstMissing) ? want : Math.max(0, firstMissing));
  }
  function close() {
    document.getElementById("wizard").hidden = true;
    document.getElementById("landing").hidden = false;
    window.scrollTo(0, 0);
    history.replaceState(null, "", location.pathname);
  }

  // ---------- landing ----------
  function drawTiers() {
    const box = document.getElementById("tiers");
    if (!box) return;
    box.replaceChildren(...TIERS.map((t) => el("div", { class: `m-tier${t.best ? " best" : ""}` },
      t.best ? el("span", { class: "tag" }, T("Most loved", "सबसे पसंदीदा", "Sabse pasandida")) : null,
      el("h3", {}, L(t.name)), el("div", { class: "price" }, rupees(price(t.sku))),
      el("ul", {}, t.list.map((x) => el("li", {}, L(x)))),
      el("button", { class: `btn ${t.best ? "gold" : "ghost dark"} block`, type: "button", onclick: () => { state.minutes = t.m; save(); open("who"); } }, T("Start", "शुरू करें", "Shuru karein")))));
  }
  document.querySelectorAll("[data-start]").forEach((b) => b.addEventListener("click", () => open("who")));
  document.querySelectorAll("[data-goto]").forEach((b) => b.addEventListener("click", () => document.getElementById(b.dataset.goto)?.scrollIntoView({ behavior: "smooth" })));
  // The header gets the same three-way language switch as the first question.
  document.querySelectorAll(".lang-toggle").forEach((b) => b.replaceWith(langPills()));

  // Partner links: shaadimovie.com/?ref=partnername. Kept with the draft and recorded on the order.
  const ref = (new URLSearchParams(location.search).get("ref") || "").toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 40);
  if (ref) { state.ref = ref; save(); }
  document.querySelectorAll("[data-about]").forEach((b) => b.addEventListener("click", (e) => { e.preventDefault(); close(); }));

  applyLang();
  // Like the best quiz funnels, the page opens on the first question; prices and details sit behind a link.
  { const step = location.hash.slice(1); open(step && STEPS.some((s) => s.id === step) ? step : "who"); }
  W.config().then((c) => {
    cfg = c;
    // Older cached config without movie prices: fall back to the launch prices.
    cfg.prices = Object.assign({ movie_30s: { rupees: 1499 }, movie_1: { rupees: 3000 }, movie_2: { rupees: 4500 }, movie_3: { rupees: 5000 } }, cfg.prices);
    cfg.features = Object.assign({ movie: false }, cfg.features);
    applyLang();
  });
})();
