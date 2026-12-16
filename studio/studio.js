/* Inkstreak Studio: upload a photo, choose a transformation and a style, generate with a real AI provider.
   The AI call only happens on the server (keys never reach the browser). A free canvas filter is clearly labelled "not AI". */
(function () {
  const W = window.Wedding;
  const { el, tr, toast } = W;
  const $ = (id) => document.getElementById(id);

  const SUBJECTS = [
    ["bride", "Bride", "दुल्हन"], ["groom", "Groom", "दूल्हा"], ["couple", "Couple", "जोड़ा"], ["family", "Family", "परिवार"],
  ];
  const TASKS = [
    ["portrait", "Wedding portrait", "वेडिंग पोर्ट्रेट", "Pro lighting and framing", "प्रोफ़ेशनल रोशनी और फ़्रेमिंग"],
    ["background", "New background", "नया बैकग्राउंड", "Keep you, change the setting", "आप वही, जगह नई"],
    ["enhance", "Enhance", "निखारें", "Better light, colour, clarity", "बेहतर रोशनी, रंग, साफ़ी"],
    ["invite", "Invitation photo", "निमंत्रण फ़ोटो", "Space at the top for text", "ऊपर टेक्स्ट की जगह"],
  ];
  // [id, name, Hindi name, line, gradient]
  const STYLES = [
    ["royal", "Royal", "शाही", "Palace arches, gold light", "#86202F,#C9A24D"],
    ["bridal", "Traditional bridal", "पारंपरिक दुल्हन", "Red and gold, soft florals", "#B3202A,#E9B949"],
    ["luxury", "Modern luxury", "मॉडर्न लग्ज़री", "Ivory, champagne, clean", "#F4EADB,#CDB58A"],
    ["cinematic", "Cinematic couple", "सिनेमैटिक", "Golden hour, film colour", "#2B2F44,#E3A35B"],
    ["studio", "Studio portrait", "स्टूडियो", "Seamless backdrop, crisp", "#6F6A66,#D9D3CC"],
    ["festive", "Festive", "उत्सव", "Fairy lights and diyas", "#5A1A0F,#F6B23C"],
  ];
  // Shaadi Movie sells each of these as its own product, on its own page (<body data-product="...">), showing only
  // the choices that belong to it. Inkstreak's /studio/ (no data-product) keeps the all-in-one tool above.
  const PRODUCTS = {
    portraits: { task: "portrait", subjects: ["bride", "groom", "couple"], file: "wedding-portrait",
      styles: [["royal", "Royal palace", "शाही महल", "Carved arches, gold light", "#86202F,#C9A24D"],
        ["bridal", "Traditional red and gold", "लाल और सुनहरा", "Classic bridal, soft florals", "#B3202A,#E9B949"],
        ["luxury", "Modern ivory", "मॉडर्न आइवरी", "Champagne tones, magazine look", "#F4EADB,#CDB58A"],
        ["cinematic", "Golden hour", "सुनहरी शाम", "Warm sunset, film colour", "#2B2F44,#E3A35B"],
        ["studio", "Studio portrait", "स्टूडियो पोर्ट्रेट", "Plain backdrop, crisp", "#6F6A66,#D9D3CC"],
        ["festive", "Festive lights", "उत्सव की रोशनी", "Fairy lights and diyas", "#5A1A0F,#F6B23C"]] },
    prewedding: { task: "prewedding", subjects: null, multi: true, file: "pre-wedding",
      styles: [["pw_lake", "Lake palace at sunset", "झील किनारे महल, शाम", "Pink sky on still water", "#C9637A,#F2B66D"],
        ["pw_hills", "Misty hills", "धुंध भरे पहाड़", "Tea gardens, cool morning", "#4E7A5A,#BFD8C2"],
        ["pw_beach", "Beach at golden hour", "शाम का समंदर", "Barefoot on wet sand", "#2E6E8E,#F4C27A"],
        ["pw_fort", "Old fort", "पुराना क़िला", "Sandstone arches", "#9C5B2E,#E8C08A"],
        ["pw_rain", "Monsoon rain", "बारिश", "One umbrella, glowing lamps", "#2B3A4A,#8FA9BF"],
        ["pw_city", "City lights at night", "रात की सिटी लाइट्स", "Rooftop, soft bokeh", "#1C2140,#E7A25A"],
        ["pw_fields", "Mustard fields", "सरसों के खेत", "Yellow flowers, blue sky", "#D9B21F,#8EC1E6"],
        ["pw_garden", "Flower garden", "फूलों का बाग़", "Floral arch, soft sun", "#C2577A,#9CCB8A"]] },
    background: { task: "background", subjects: ["bride", "groom", "couple", "family"], file: "new-background",
      styles: [["royal", "Palace", "महल", "Carved arches, gold light", "#86202F,#C9A24D"],
        ["mandap", "Wedding mandap", "शादी का मंडप", "Flowers and warm lamps", "#9E2B25,#F0B44C"],
        ["garden", "Garden", "बाग़", "Lawns and flowering trees", "#3F7A4A,#CFE3A8"],
        ["beach", "Beach", "समंदर किनारा", "Sunset sky, soft sand", "#2E6E8E,#F4C27A"],
        ["festive", "Fairy lights", "फ़ेयरी लाइट्स", "Diyas and marigolds", "#5A1A0F,#F6B23C"],
        ["studio", "Studio backdrop", "स्टूडियो बैकड्रॉप", "Plain, clean, crisp", "#6F6A66,#D9D3CC"]] },
    invitephoto: { task: "invite", subjects: null, file: "invitation-photo", card: true,
      styles: [["royal", "Royal", "शाही", "Palace arches, maroon and gold", "#86202F,#C9A24D"],
        ["floral", "Soft florals", "हल्के फूल", "Pastel roses at the edges", "#E7B7C3,#F7EDE4"],
        ["luxury", "Minimal ivory", "सादा आइवरी", "Clean, elegant, light", "#F4EADB,#CDB58A"],
        ["festive", "Festive", "उत्सव", "Fairy lights and diyas", "#5A1A0F,#F6B23C"]] },
    // ---- the photo apps (server recipes in print api/_wedding/apps.js; each tile id is a key there) ----
    outfits: { app: "outfits", key: "outfit", subjects: ["bride", "groom"], multi: true, picks: 3, credits: 1, compare: true, file: "wedding-outfit",
      bySubject: {
        bride: [["w_red_lehenga", "Red bridal lehenga", "लाल दुल्हन लहंगा", "Gold zari, kundan jewellery", "#B3202A,#E9B949"],
          ["w_pastel_lehenga", "Pastel lehenga", "पेस्टल लहंगा", "Pink with pearl work", "#E7B7C3,#F7EDE4"],
          ["w_kanjeevaram", "Kanjeevaram silk saree", "कांजीवरम साड़ी", "Temple jewellery, jasmine", "#8E1B1B,#D9A426"],
          ["w_kasavu", "Kerala kasavu saree", "केरल कसावु साड़ी", "Off-white with gold border", "#F4EADB,#C9A24D"],
          ["w_bengali", "Bengali Banarasi", "बंगाली बनारसी", "Red saree, sandalwood dots", "#A3161C,#F0C24B"],
          ["w_nauvari", "Maharashtrian nauvari", "महाराष्ट्रीयन नौवारी", "Green silk, nath", "#2F6B3A,#E2B93B"],
          ["w_panetar", "Gujarati panetar", "गुजराती पानेतर", "White and red, gharchola", "#F2E8E0,#B3202A"],
          ["w_gharara", "Gharara", "ग़रारा", "Green with gota work", "#1F5B45,#D9B45A"],
          ["w_gown", "White gown", "सफ़ेद गाउन", "Lace sleeves, long veil", "#FFFFFF,#D8D2C8"],
          ["w_haldi", "Haldi yellow", "हल्दी पीला", "Flower jewellery", "#F2C230,#FFE79A"],
          ["w_mehendi", "Mehendi green", "मेहंदी हरा", "Mirror work", "#4E8B3A,#E78FB3"],
          ["w_sangeet", "Sangeet sparkle", "संगीत चमक", "Sequinned midnight blue", "#1C2140,#7E8CE0"],
          ["own", "Your own outfit photo", "अपने कपड़ों की फ़ोटो", "Add a photo of any outfit", "#6F6A66,#D9D3CC"]],
        groom: [["m_ivory_sherwani", "Ivory sherwani", "आइवरी शेरवानी", "Gold work, safa, pearls", "#F4EADB,#C9A24D"],
          ["m_maroon_sherwani", "Maroon velvet sherwani", "मैरून शेरवानी", "Gold buttons, stole", "#6B1022,#C9A24D"],
          ["m_bandhgala", "Navy bandhgala", "नेवी बंदगला", "Sharp and modern", "#1B2A4A,#8FA9BF"],
          ["m_veshti", "Silk veshti", "सिल्क वेष्टि", "South Indian, angavastram", "#F2E6C8,#C9A24D"],
          ["m_mundu", "Kerala mundu", "केरल मुंडु", "Kasavu border", "#F7F1E3,#D9A426"],
          ["m_dhoti_panjabi", "Bengali dhoti-panjabi", "बंगाली धोती-पंजाबी", "With topor", "#F2E8D5,#B3202A"],
          ["m_pheta", "Pheta and kurta", "फेटा और कुर्ता", "Saffron Maharashtrian pheta", "#E8892B,#F7E0B5"],
          ["m_pagg", "Sherwani and pagg", "शेरवानी और पग", "Light gold, pink pagg", "#E8C58A,#E78FB3"],
          ["m_achkan", "Black achkan", "काला अचकन", "Classic, graceful", "#151515,#8A8A8A"],
          ["m_tux", "Tuxedo", "टक्सीडो", "Black tie", "#0E0E10,#5A5A66"],
          ["m_haldi", "Haldi kurta", "हल्दी कुर्ता", "Yellow and white", "#F2C230,#FFFFFF"],
          ["m_sangeet", "Sangeet jacket", "संगीत जैकेट", "Indo-western blue", "#1C2140,#3B4B8A"],
          ["own", "Your own outfit photo", "अपने कपड़ों की फ़ोटो", "Add a photo of any outfit", "#6F6A66,#D9D3CC"]],
      },
      fields: [{ id: "scene", type: "chips", label: ["Where", "कहाँ"], def: "keep",
        options: [["keep", "Same place", "वही जगह"], ["studio", "Studio", "स्टूडियो"], ["palace", "Palace", "महल"], ["garden", "Garden", "बाग़"]] },
        { id: "image2", type: "photo", when: "own", label: ["Photo of the outfit you want to try", "जो कपड़े पहनकर देखने हैं, उनकी फ़ोटो"] }] },
    styles: { app: "styles", key: "style", subjects: ["couple", "bride", "groom"], multi: true, picks: 3, credits: 1, file: "fun-style",
      styles: [["figurine", "3D figurine", "3D मूर्ति", "Collectible toy on a desk", "#3A3A44,#C9C2B8"],
        ["bricks", "Toy bricks", "टॉय ब्रिक्स", "Building-brick figures", "#D62E2E,#2E6ED6"],
        ["knit", "Knitted dolls", "ऊन की गुड़िया", "Soft crochet wool", "#E7B7C3,#F7EDE4"],
        ["ravivarma", "Ravi Varma painting", "रवि वर्मा पेंटिंग", "Classic Indian oil painting", "#6B2A10,#E3A35B"],
        ["miniature", "Miniature painting", "मिनिएचर पेंटिंग", "Mughal and Rajput style", "#B3202A,#2E6E8E"],
        ["tanjore", "Tanjore painting", "तंजौर पेंटिंग", "Gold leaf, jewel colours", "#8E1B1B,#D9A426"],
        ["madhubani", "Madhubani art", "मधुबनी कला", "Bold folk patterns", "#D9531E,#1F6B4A"],
        ["retro", "1960s studio photo", "1960 का स्टूडियो फ़ोटो", "Hand-tinted black and white", "#6F6A66,#E8D9C0"],
        ["poster", "Retro movie poster", "पुराना फ़िल्म पोस्टर", "Painted, with your names", "#C2412D,#F2B66D"],
        ["magazine", "Magazine cover", "मैगज़ीन कवर", "Glossy, with your names", "#111111,#C9A24D"],
        ["booth_bw", "Photobooth: black and white", "फ़ोटोबूथ: ब्लैक एंड व्हाइट", "4-frame strip", "#111111,#EEEEEE"],
        ["booth_sepia", "Photobooth: vintage", "फ़ोटोबूथ: विंटेज", "Sepia strip", "#6B4A2A,#E8D3B0"],
        ["booth_neon", "Photobooth: neon", "फ़ोटोबूथ: नियॉन", "Pink and blue lights", "#D6338C,#2E7BD6"],
        ["booth_party", "Photobooth: shaadi party", "फ़ोटोबूथ: शादी पार्टी", "Marigolds and props", "#F28C28,#E9B949"]],
      fields: [{ id: "names", type: "text", label: ["Your names (for the poster and the magazine cover)", "आपके नाम (पोस्टर और मैगज़ीन कवर के लिए)"], ph: "Riya & Kabir", max: 40 }] },
    angles: { app: "angles", key: "angle", subjects: ["couple", "bride", "groom"], multi: true, picks: 4, credits: 1, file: "new-angle", all: true,
      styles: [["front_close", "Close-up", "क्लोज़-अप", "Chest up, to camera", "#86202F,#C9A24D"],
        ["three_left", "Three-quarter left", "तीन-चौथाई बायाँ", "Turned a little", "#2B2F44,#E3A35B"],
        ["three_right", "Three-quarter right", "तीन-चौथाई दायाँ", "Turned a little", "#2B2F44,#E3A35B"],
        ["profile_left", "Side profile left", "साइड प्रोफ़ाइल बायाँ", "Clean profile", "#3F7A4A,#CFE3A8"],
        ["profile_right", "Side profile right", "साइड प्रोफ़ाइल दायाँ", "Clean profile", "#3F7A4A,#CFE3A8"],
        ["low", "From below", "नीचे से", "Grand and dramatic", "#5A1A0F,#F6B23C"],
        ["high", "From above", "ऊपर से", "Looking down", "#2E6E8E,#F4C27A"],
        ["wide", "Wide shot", "वाइड शॉट", "The whole place", "#4E7A5A,#BFD8C2"],
        ["behind", "Walking away", "जाते हुए", "Looking back over the shoulder", "#C9637A,#F2B66D"],
        ["over_shoulder", "Over the shoulder", "कंधे के ऊपर से", "Focus on one face", "#6F6A66,#D9D3CC"],
        ["top", "Top-down", "ठीक ऊपर से", "Straight from above", "#1C2140,#E7A25A"],
        ["details", "Hands and rings", "हाथ और अंगूठियाँ", "Mehendi, bangles close-up", "#B3202A,#E9B949"]] },
    photofix: { app: "photofix", key: "fix", subjects: ["couple", "bride", "groom", "family"], multi: true, picks: 1, credits: 1, compare: true, file: "photo-fix",
      styles: [["light_golden", "Golden-hour light", "सुनहरी रोशनी", "Warm side sun", "#E3A35B,#F7D9A0"],
        ["light_window", "Soft window light", "खिड़की की रोशनी", "Gentle and flattering", "#C9D6DF,#F4F1EA"],
        ["light_studio", "Studio light", "स्टूडियो लाइट", "Key, fill and rim light", "#2B2F44,#D9D3CC"],
        ["light_diya", "Diya glow", "दीयों की रोशनी", "Warm festive evening", "#5A1A0F,#F6B23C"],
        ["light_blue", "Blue hour", "ब्लू आवर", "Cool sky, warm lamps", "#1C2140,#E7A25A"],
        ["skin", "Gentle skin retouch", "हल्का स्किन रीटच", "Real texture kept", "#E8C3A8,#F7E6DA"],
        ["sharpen", "Sharpen and restore", "साफ़ और शार्प", "Fix blur and noise", "#4E4E58,#BFC3CC"],
        ["tall", "Make it tall (9:16)", "लंबी बनाएँ (9:16)", "For status and stories", "#86202F,#E9B949"],
        ["square", "Make it square (1:1)", "चौकोर बनाएँ (1:1)", "For Instagram posts", "#3F7A4A,#CFE3A8"],
        ["wide", "Make it wide (16:9)", "चौड़ी बनाएँ (16:9)", "For TV and laptop", "#2E6E8E,#F4C27A"],
        ["look_film", "Film look", "फ़िल्म लुक", "Soft warm tones, grain", "#8C6A4A,#E8D3B0"],
        ["look_bw", "Black and white", "ब्लैक एंड व्हाइट", "Rich and timeless", "#111111,#EEEEEE"],
        ["look_vintage", "Vintage album", "पुराना एल्बम", "Faded cream colours", "#B89A6A,#F2E8D5"],
        ["look_vivid", "Bright and vivid", "चमकीले रंग", "Richer reds and golds", "#C2142D,#F2B020"]] },
    stickers: { app: "stickers", key: "style", subjects: ["couple", "bride", "groom"], credits: 3, file: "stickers", stickers: true,
      styles: [["chibi", "Chibi", "चिबी", "Big head, cute", "#F28CB1,#FCE1EC"], ["kawaii", "Kawaii pastel", "कवाई पेस्टल", "Soft and round", "#BFD8F2,#FCE1EC"],
        ["toon3d", "3D cartoon", "3D कार्टून", "Like an animated film", "#2E7BD6,#F2C230"], ["watercolor", "Watercolour", "वॉटरकलर", "Soft painted", "#9CCB8A,#E7B7C3"],
        ["popart", "Pop art", "पॉप आर्ट", "Bold comic dots", "#D62E2E,#F2C230"], ["pixel", "Pixel art", "पिक्सेल आर्ट", "Retro game", "#3B4B8A,#7ED6A5"],
        ["plush", "Plush toy", "सॉफ़्ट टॉय", "Fuzzy and cuddly", "#C89A7A,#F2E0D0"], ["clay", "Clay", "क्ले", "Handmade claymation", "#D98A5A,#F2C7A0"],
        ["flat", "Flat vector", "फ़्लैट", "Clean shapes", "#1F6B4A,#F28C28"], ["anime", "Anime", "एनीमे", "Expressive eyes", "#6A4AD6,#F28CB1"],
        ["truckart", "Truck art", "ट्रक आर्ट", "Indian truck painting", "#D9531E,#2E6ED6"], ["bollywood", "Retro Bollywood", "रेट्रो बॉलीवुड", "Hand-painted poster", "#C2412D,#F2B66D"]],
      fields: [{ id: "emotions", type: "multi", max: 12, label: ["Pick up to 12 moods (we fill the rest)", "12 तक मूड चुनें (बाक़ी हम चुन लेंगे)"],
        def: ["namaste", "love", "haha", "shy", "thanks", "yay", "dance", "omg", "waiting", "hug", "thumbs", "bye"],
        options: [["namaste", "Namaste", "नमस्ते"], ["love", "Love you", "लव यू"], ["haha", "Haha", "हाहा"], ["shy", "Shy", "शर्मीले"], ["thanks", "Thank you", "थैंक यू"],
          ["yay", "Yay!", "येय!"], ["party", "Party!", "पार्टी!"], ["dance", "Let's dance", "चलो नाचें"], ["bless", "Blessings", "आशीर्वाद"], ["omg", "OMG", "OMG"],
          ["waiting", "Waiting…", "इंतज़ार…"], ["sleepy", "Sleepy", "नींद"], ["angry", "Hmph!", "हुंह!"], ["cry", "Happy tears", "ख़ुशी के आँसू"], ["wink", "Wink", "आँख मारना"],
          ["thumbs", "Done!", "हो गया!"], ["hug", "Hugs", "झप्पी"], ["congrats", "Congrats!", "बधाई!"], ["cool", "Cool", "कूल"], ["think", "Hmm…", "हम्म…"],
          ["facepalm", "Oh no", "अरे नहीं"], ["hi", "Hi!", "हाय!"], ["bye", "Bye!", "बाय!"], ["food", "Yum", "यम"]] },
        { id: "words", type: "toggle", def: true, label: ["Add the words on the stickers (in English)", "स्टिकर पर शब्द भी लिखें (अंग्रेज़ी में)"] }] },
    comic: { app: "comic", key: "style", subjects: null, credits: 3, file: "love-story-comic",
      styles: [["classic", "Classic Indian comic", "क्लासिक इंडियन कॉमिक", "1980s painted comic book", "#C2412D,#F2C230"],
        ["manga", "Manga", "मंगा", "Black and white, speed lines", "#111111,#DDDDDD"], ["popart", "Pop art", "पॉप आर्ट", "Bright, halftone dots", "#D62E2E,#2E6ED6"],
        ["storybook", "Storybook", "स्टोरीबुक", "Soft watercolour", "#9CCB8A,#E7B7C3"], ["toon3d", "3D film", "3D फ़िल्म", "Animated movie stills", "#2E7BD6,#F2C230"],
        ["webtoon", "Webtoon", "वेबटून", "Soft digital colour", "#6A4AD6,#F28CB1"]],
      fields: [{ id: "story", type: "textarea", max: 700, label: ["Your story in a few lines: how you met, the first date, the proposal", "कुछ लाइनों में आपकी कहानी: कैसे मिले, पहली डेट, प्रपोज़ल"],
        ph: "We met at a friend's Diwali party. He spilled chai on my dupatta and spent the night apologising…" },
        { id: "names", type: "text", max: 40, label: ["Your names", "आपके नाम"], ph: "Riya & Kabir" },
        { id: "panels", type: "chips", def: "6", label: ["Panels", "पैनल"], options: [["4", "4", "4"], ["6", "6", "6"], ["8", "8", "8"]] },
        { id: "layout", type: "chips", def: "tall", label: ["Shape", "आकार"], options: [["tall", "Tall, for the phone", "लंबा, फ़ोन के लिए"], ["page", "Comic book page", "कॉमिक बुक पेज"]] },
        { id: "lang", type: "chips", def: "en", label: ["Speech bubbles in", "बातचीत की भाषा"], options: [["en", "English", "अंग्रेज़ी"], ["hi", "Hindi", "हिंदी"]] }] },
  };
  const PRODUCT = PRODUCTS[document.body.dataset.product] || null;
  // old home-page links (/portraits/?task=background...) go to the page that sells that
  if (PRODUCT && document.body.dataset.product === "portraits") {
    const t = new URLSearchParams(location.search).get("task"), to = { background: "/background/", invite: "/invite-photo/", prewedding: "/prewedding/" }[t];
    if (to) { location.replace(to + location.search); return; }
  }
  const SUBJ = PRODUCT ? SUBJECTS.filter((x) => (PRODUCT.subjects || ["couple"]).includes(x[0])) : SUBJECTS.slice(0, 3);
  const APP = PRODUCT?.app ? PRODUCT : null; // one of the photo apps
  const styFor = (subj) => (PRODUCT ? (PRODUCT.bySubject ? PRODUCT.bySubject[subj] : PRODUCT.styles) : STYLES);
  const firstSubject = PRODUCT && !PRODUCT.subjects ? "couple" : (PRODUCT?.subjects?.[0] || "couple");
  let STY = styFor(firstSubject);
  const defPicks = () => new Set(PRODUCT?.multi ? STY.filter((x) => x[0] !== "own").slice(0, PRODUCT.picks || 6).map((x) => x[0]) : []);

  const PICS_KEY = `studio:${location.pathname}`;
  const state = { photo: null, photo2: null, subject: firstSubject, task: PRODUCT ? PRODUCT.task : "portrait", style: STY[0][0], result: null, picks: defPicks(), fields: {} };
  for (const f of APP?.fields || []) state.fields[f.id] = f.type === "multi" ? new Set(f.def || []) : f.def ?? "";
  if (document.body.dataset.product === "portraits") state.subject = "bride";
  // Links pick the choices: /portraits/?subject=groom&style=festive
  try {
    const q = new URLSearchParams(location.search), pick = (k, list) => { const v = q.get(k); if (list.some((x) => x[0] === v)) state[k] = v; };
    if (!PRODUCT) pick("task", TASKS);
    pick("subject", SUBJ);
    if (PRODUCT?.bySubject) { STY = styFor(state.subject); state.style = STY[0][0]; state.picks = defPicks(); }
    pick("style", STY);
    if (PRODUCT?.multi && q.get("style") === state.style) state.picks = new Set([state.style]);
  } catch {}
  const cost = () => (APP?.credits || 1) * (PRODUCT?.multi ? state.picks.size : 1);
  let cfg;

  function tiles(box, list, key, render) {
    box.replaceChildren(...list.map((item) => {
      const b = el("button", { type: "button", class: "tile", "aria-pressed": String(state[key] === item[0]),
        onclick: () => { state[key] = item[0]; box.querySelectorAll(".tile").forEach((t) => t.setAttribute("aria-pressed", String(t === b))); } }, ...render(item));
      return b;
    }));
  }
  function drawPickers() {
    const subj = $("subject");
    if (PRODUCT && !PRODUCT.subjects) { subj.replaceChildren(); subj.hidden = true; } // the photo box already says "you two together"
    else subj.replaceChildren(el("span", { class: "small muted", style: "align-self:center" }, tr("Who's in it?", "फ़ोटो में कौन?")),
      ...SUBJ.map(([id, en, hi]) => el("button", { type: "button", class: "chip", "aria-pressed": String(state.subject === id),
        onclick: (e) => { state.subject = id; subj.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", String(c === e.currentTarget)));
          if (PRODUCT?.bySubject) { STY = styFor(id); state.style = STY[0][0]; state.picks = defPicks(); drawPickers(); } } }, tr(en, hi))));
    if ($("tasks")) tiles($("tasks"), TASKS, "task", ([, en, hi, den, dhi]) => [el("b", {}, tr(en, hi)), el("span", {}, tr(den, dhi))]);
    // Shaadi Movie pages show an example picture of each choice (/movie/opt/<product>/<id>.webp); the gradient stays behind it, and alone if there is none
    const look = ([id, en, hi, d, g]) => [PRODUCT && id !== "own"
      ? el("i", { class: "th", style: `background:linear-gradient(135deg,${g})` }, el("img", { src: `/movie/opt/${document.body.dataset.product}/${id}.webp`, alt: "", width: 160, height: 160, loading: "lazy", decoding: "async", onerror: (e) => e.currentTarget.remove() }))
      : el("i", { style: `background:linear-gradient(135deg,${g})` }), el("b", {}, tr(en, hi)), el("span", {}, tr(d))];
    if (PRODUCT?.multi) {
      const box = $("styles");
      box.replaceChildren(...STY.map((item) => el("button", { type: "button", class: "tile", "aria-pressed": String(state.picks.has(item[0])),
        onclick: (e) => { const b = e.currentTarget; state.picks.has(item[0]) ? state.picks.delete(item[0]) : state.picks.add(item[0]); b.setAttribute("aria-pressed", String(state.picks.has(item[0]))); goLabel(); syncFields(); } }, ...look(item))));
      if (PRODUCT.all) box.append(el("button", { type: "button", class: "btn ghost", style: "grid-column:1/-1", onclick: () => {
        state.picks = state.picks.size === STY.length ? defPicks() : new Set(STY.map((x) => x[0])); drawPickers(); } },
        state.picks.size === STY.length ? tr("Back to 4 angles", "वापस 4 एंगल") : tr(`All ${STY.length} angles`, `सभी ${STY.length} एंगल`)));
    } else {
      tiles($("styles"), STY, "style", look);
      $("styles").onclick = syncFields;
    }
    drawFields();
    goLabel();
  }

  // ---------- the app's extra choices (names, story, moods, the outfit photo...) ----------
  function drawFields() {
    if (!APP?.fields) return;
    let sec = $("s-fields");
    if (!sec) {
      sec = el("section", { class: "step-card", id: "s-fields" });
      $("styles").closest(".step-card").after(sec);
    }
    const chosen = (fid, v) => state.fields[fid] === v;
    sec.replaceChildren(el("h2", {}, el("span", { class: "n" }, "3"), " ", el("span", {}, tr("A few details", "कुछ बातें"))),
      ...APP.fields.map((f) => {
        const lab = el("span", { class: "small", style: "display:block;font-weight:600;margin:0 0 6px" }, tr(...f.label));
        const box = el("div", { class: "field app-f", "data-f": f.id, style: "margin:0 0 14px" }, lab);
        if (f.type === "chips") box.append(el("div", { class: "chips" }, ...f.options.map(([v, en, hi]) => el("button", { type: "button", class: "chip", "aria-pressed": String(chosen(f.id, v)),
          onclick: (e) => { state.fields[f.id] = v; e.currentTarget.parentNode.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", String(c === e.currentTarget))); } }, tr(en, hi)))));
        if (f.type === "multi") {
          const count = el("small", { class: "muted" });
          const set = state.fields[f.id], upd = () => { count.textContent = tr(`${set.size} of ${f.max} picked`, `${f.max} में से ${set.size} चुने`); };
          box.append(el("div", { class: "chips" }, ...f.options.map(([v, en, hi]) => el("button", { type: "button", class: "chip", "aria-pressed": String(set.has(v)),
            onclick: (e) => { if (set.has(v)) set.delete(v); else if (set.size < f.max) set.add(v); else { toast(tr(`Up to ${f.max}.`, `ज़्यादा से ज़्यादा ${f.max}।`)); return; }
              e.currentTarget.setAttribute("aria-pressed", String(set.has(v))); upd(); } }, tr(en, hi)))), count);
          upd();
        }
        if (f.type === "text" || f.type === "textarea") {
          const inp = el(f.type === "text" ? "input" : "textarea", { maxlength: String(f.max), placeholder: f.ph || "", rows: "4", style: "width:100%;font-size:16px" });
          inp.value = state.fields[f.id] || ""; inp.addEventListener("input", () => { state.fields[f.id] = inp.value; });
          box.append(inp);
        }
        if (f.type === "toggle") {
          const cb = el("input", { type: "checkbox" }); cb.checked = state.fields[f.id] !== false;
          cb.addEventListener("change", () => { state.fields[f.id] = cb.checked; });
          box.replaceChildren(el("label", { class: "check" }, cb, " ", el("span", {}, tr(...f.label))));
        }
        if (f.type === "photo") {
          const prev = el("img", { alt: "", style: "max-width:140px;border-radius:10px;display:" + (state.photo2 ? "block" : "none") });
          if (state.photo2) prev.src = state.photo2;
          const inp = el("input", { type: "file", accept: "image/*" });
          W.photoInput(inp, (data) => { state.photo2 = data; prev.src = data; prev.style.display = "block"; W.keepPics.set(PICS_KEY, { photo: state.photo, photo2: state.photo2 }); }, { maxSide: 1024, quality: 0.84 });
          box.append(inp, prev, el("small", { class: "muted", style: "display:block" }, tr("A shop photo or a screenshot of the outfit works.", "दुकान की फ़ोटो या कपड़ों का स्क्रीनशॉट चलेगा।")));
        }
        return box;
      }));
    syncFields();
  }
  // a field with "when" only shows while that tile is picked (the outfit photo for "your own outfit")
  function syncFields() {
    for (const f of APP?.fields || []) if (f.when) {
      const box = document.querySelector(`.app-f[data-f="${f.id}"]`);
      if (box) box.hidden = !(PRODUCT.multi ? state.picks.has(f.when) : state.style === f.when);
    }
  }
  // the button says how many photos (and credits) this will make
  function goLabel() {
    const n = PRODUCT?.multi ? state.picks.size : 1, k = cost(), lab = $("go-label");
    if (!lab) return;
    lab.textContent = APP?.stickers ? tr(`Make 12 stickers (uses ${k} from your pack)`, `12 स्टिकर बनाएँ (पैक की ${k} लगेंगी)`)
      : APP?.app === "comic" ? tr(`Make our comic (uses ${k} from your pack)`, `हमारी कॉमिक बनाएँ (पैक की ${k} लगेंगी)`)
      : PRODUCT?.multi ? (n === 1 ? tr("Make 1 photo", "1 फ़ोटो बनाएँ") : tr(`Make ${n} photos`, `${n} फ़ोटो बनाएँ`)) : W.SM ? tr("Make my photo", "मेरी फ़ोटो बनाएँ") : tr("Generate with AI", "AI से बनाएँ");
    $("go").disabled = Boolean(PRODUCT?.multi && !n) || (cfg && !cfg.features.studio);
    stickyLabel();
  }

  // Shaadi Movie: once a photo is in, the Make button follows them down the page with what they picked and its
  // price ("Make 6 scenes · ₹199"), so nobody scrolls back up to find it. Hidden while the real button is on screen.
  let lastCredits = 0, goSeen = true;
  const sticky = W.SM ? el("div", { class: "sticky-go", "aria-hidden": "true" },
    el("button", { type: "button", class: "btn block", tabindex: "-1", onclick: () => { W.track("sticky_go", { product: document.body.dataset.product || "studio" }); generate(); } }, "✨ ", el("span"))) : null;
  if (sticky) document.body.append(sticky);
  function stickyLabel() {
    if (!sticky) return;
    const each = APP?.credits || 1, items = Math.max(1, PRODUCT?.multi ? state.picks.size : 1), need = items * each;
    const what = $("go-label")?.textContent || "";
    let price = "";
    if (lastCredits < need && cfg?.prices) {
      const want = need - lastCredits;
      const packs = Object.values(cfg.prices).filter((p) => p.product === "studio" && (p.credits || 1) >= each).sort((a, b) => a.credits - b.credits);
      const main = packs.find((p) => p.credits >= want) || packs[packs.length - 1];
      if (main) price = ` · ₹${main.rupees}`;
    }
    sticky.querySelector("span").textContent = what.replace(/ \(uses \d+ from your pack\)| \(पैक की \d+ लगेंगी\)/, "") + price;
    const on = Boolean(state.photo) && !goSeen && !$("go").disabled && !(PRODUCT?.multi && !state.picks.size);
    sticky.classList.toggle("on", on);
    sticky.setAttribute("aria-hidden", String(!on));
    sticky.querySelector("button").tabIndex = on ? 0 : -1;
  }
  if (sticky && "IntersectionObserver" in window) new IntersectionObserver((es) => { goSeen = es[0].isIntersecting; stickyLabel(); }).observe($("go"));

  async function showStatus() {
    cfg = await W.config();
    const box = $("status");
    box.replaceChildren();
    if (!cfg.features.studio) {
      box.append(el("div", { class: "notice", style: "margin-bottom:14px" },
        el("strong", {}, tr("AI Studio is being set up.", "AI स्टूडियो अभी तैयार हो रहा है।")), " ",
        tr("AI generation isn't switched on yet, so nothing will be charged. You can still use the free touch-up below.",
          "AI से फ़ोटो बनाना अभी चालू नहीं है, कोई पैसा नहीं कटेगा। नीचे का मुफ़्त टच-अप इस्तेमाल कर सकते हैं।")));
      $("go").disabled = true;
    }
    refreshCredits();
  }
  async function refreshCredits() {
    const line = $("credit-line");
    if (!cfg?.features.studio) { line.textContent = ""; return; }
    const c = await W.credits();
    lastCredits = c.studio || 0; stickyLabel();
    line.replaceChildren(W.SM ? tr(`Photos left on this phone: ${c.studio || 0}`, `इस फ़ोन पर बची फ़ोटो: ${c.studio || 0}`) : tr(`Studio credits on this phone: ${c.studio || 0}`, `इस फ़ोन पर स्टूडियो क्रेडिट: ${c.studio || 0}`), " · ",
      el("a", { href: "#", onclick: (e) => { e.preventDefault(); buy(); } }, W.SM ? tr("Get more photos", "और फ़ोटो लें") : tr("Get credits", "क्रेडिट लें")));
    // paid in another browser (Instagram's own, say) or phone: the receipt email's link brings the photos here
    $("away-hint")?.remove();
    if (W.SM && !W.getPass() && !(c.studio > 0)) line.after(el("p", { id: "away-hint", class: "small muted", style: "margin:6px 0 0" },
      tr("Already paid, on another phone or inside Instagram? Open the link in your receipt email and your photos come with it.", "दूसरे फ़ोन पर या Instagram के अंदर पेमेंट कर चुके हैं? रसीद वाले ईमेल का लिंक खोलें, आपकी फ़ोटो साथ आ जाएँगी।")));
    // share and earn: once they've bought credits on this phone (the server checks), their own code shows here
    if (W.getPass() && !document.getElementById("studio-share")) { const b = W.shareCard({ kind: "pass", id: W.getPass() }); b.id = "studio-share"; line.after(b); }
    return c;
  }
  // What this page makes, in its own words: "scene" on the pre-wedding shoot, "sticker pack" on stickers.
  const NOUN = APP?.stickers ? ["sticker pack", "sticker packs", "स्टिकर पैक", "स्टिकर पैक"] : APP?.app === "comic" ? ["comic", "comics", "कॉमिक", "कॉमिक"]
    : document.body.dataset.product === "prewedding" ? ["scene", "scenes", "सीन", "सीन"] : APP?.app === "outfits" ? ["outfit", "outfits", "आउटफ़िट", "आउटफ़िट"] : APP?.app === "angles" ? ["angle", "angles", "एंगल", "एंगल"] : APP?.app === "styles" ? ["style", "styles", "स्टाइल", "स्टाइल"] : APP?.app === "photofix" ? ["fix", "fixes", "सुधार", "सुधार"] : ["photo", "photos", "फ़ोटो", "फ़ोटो"];
  const nn = (k) => (k === 1 ? tr(NOUN[0], NOUN[2]) : tr(NOUN[1], NOUN[3]));
  // The pack sheet, set up for what they picked here: their pack first, and on every pack what it makes for them.
  async function sheetFor() {
    const c = await W.credits(), have = c.studio || 0, each = APP?.credits || 1;
    const items = Math.max(1, PRODUCT?.multi ? state.picks.size : 1);
    const one = !PRODUCT?.multi && each === 1; // portraits, background, invite photo: one photo per tap, any look each time
    const fit = (credits) => {
      if (one) return credits === 1 ? tr("Try it once", "एक बार आज़माइए") : tr("Pick a new look for each one", "हर फ़ोटो के लिए नया लुक चुनिए");
      const pool = credits + have, k = Math.min(items, Math.floor(pool / each)), spare = pool - k * each;
      if (k < items) return tr(`Makes ${k} of your ${items} ${nn(items)}`, `आपके ${items} में से ${k} ${nn(items)}`);
      const all = items === 1 ? tr(`Makes your ${nn(1)}`, `आपका ${nn(1)} बनेगा`) : tr(`All ${items} ${nn(items)}`, `सभी ${items} ${nn(items)}`);
      return spare ? `${all} ${tr(`+ ${spare} extra photo${spare === 1 ? "" : "s"} to make later`, `+ ${spare} और फ़ोटो, बाद में बनाइए`)}` : all;
    };
    return { page: document.body.dataset.product || "studio", need: one ? 1 : items * each - have, min: each, fit,
      forLabel: one ? null : items > 1 ? tr(`For your ${items} ${nn(items)}`, `आपके ${items} ${nn(items)} के लिए`) : tr(`For your ${nn(1)}`, `आपके ${nn(1)} के लिए`) };
  }
  async function buy() {
    const r = W.SM
      ? await W.buySheet("studio", tr("Pick your photo pack", "अपना फ़ोटो पैक चुनिए"),
        APP?.credits > 1 ? tr(`This one uses ${APP.credits} photos from your pack. Use the rest on any photo product. They never expire.`, `इसमें आपके पैक की ${APP.credits} फ़ोटो लगती हैं। बाकी किसी भी फ़ोटो प्रोडक्ट में इस्तेमाल करें। कभी ख़त्म नहीं होतीं।`)
          : tr("Each photo is one AI picture of you. Use them on any photo product, any time: they never expire.", "हर फ़ोटो आपकी एक AI तस्वीर है। किसी भी फ़ोटो प्रोडक्ट में, कभी भी इस्तेमाल करें: कभी ख़त्म नहीं होतीं।"), await sheetFor())
      : await W.buySheet("studio", tr("Studio credits", "स्टूडियो क्रेडिट"),
        tr("Each credit makes one AI portrait. Credits never expire.", "हर क्रेडिट से एक AI पोर्ट्रेट बनता है। क्रेडिट कभी ख़त्म नहीं होते।"));
    if (r) { toast(tr("Payment confirmed. Credits added.", "पेमेंट पक्का हुआ। क्रेडिट जुड़ गए।")); await refreshCredits(); }
    return r;
  }

  // data: the photo, already made small (W.photoInput). Kept for this tab, so it's still here if the phone
  // reloads the page while the gallery is open.
  async function pick(data, restored = false) {
    try {
      state.photo = data;
      if (!restored) W.keepPics.set(PICS_KEY, { photo: state.photo, photo2: state.photo2 });
      $("src-img").src = state.photo; $("src-img").hidden = false; $("drop-hint").hidden = true;
      if (restored) { if ($("touch")) touchInit(); return; }
      W.track("studio_photo", { product: document.body.dataset.product || "studio" });
      stickyLabel();
      if ($("touch")) touchInit();
    } catch (e) { toast(e.message); }
  }

  async function generate() {
    const btn = $("go");
    if (!state.photo) { toast(tr("Choose a photo first.", "पहले फ़ोटो चुनें।")); $("s-upload").scrollIntoView({ behavior: "smooth" }); return; }
    if (!$("consent").checked) { toast(tr("Please tick the permission box.", "कृपया अनुमति वाला बॉक्स चुनें।")); $("consent").closest("label")?.scrollIntoView({ behavior: "smooth", block: "center" }); $("consent").closest("label")?.classList.add("nudge"); setTimeout(() => $("consent").closest("label")?.classList.remove("nudge"), 1600); return; }
    const list = PRODUCT?.multi ? STY.map((x) => x[0]).filter((id) => state.picks.has(id)) : [state.style];
    if (!list.length) { toast(APP ? tr("Pick at least one.", "कम से कम एक चुनें।") : tr("Pick at least one place.", "कम से कम एक जगह चुनें।")); return; }
    if (APP) {
      const F = state.fields, nm = String(F.names || "").trim();
      if (list.includes("own") && !state.photo2) { toast(tr("Add the photo of the outfit first.", "पहले कपड़ों की फ़ोटो जोड़ें।")); return; }
      if (APP.app === "styles" && list.some((x) => x === "poster" || x === "magazine") && !nm) { toast(tr("Add your names: they go on the poster and the cover.", "अपने नाम लिखें: वे पोस्टर और कवर पर जाते हैं।")); $("s-fields")?.scrollIntoView({ behavior: "smooth" }); return; }
      if (APP.app === "comic" && String(F.story || "").trim().length < 20) { toast(tr("Write a few lines of your story first.", "पहले अपनी कहानी की कुछ लाइनें लिखें।")); $("s-fields")?.scrollIntoView({ behavior: "smooth" }); return; }
    }
    const each = APP?.credits || 1, need = each * list.length;
    let c = await W.credits();
    if (!((c.studio || 0) >= need)) {
      if (c.studio > 0 && (PRODUCT?.multi || each > 1)) toast(tr(`You have ${c.studio} photos left; this needs ${need}.`, `आपके पास ${c.studio} फ़ोटो बची हैं; इसमें ${need} लगेंगी।`), 5000);
      keepGo();
      const paid = await buy(); // paying reloads the page, and resumeGo() carries on from there
      try { sessionStorage.removeItem(GO_KEY); } catch {}
      if (!paid) return;
      c = await W.credits();
    }
    const todo = list.slice(0, Math.max(1, Math.floor((c.studio || 0) / each)));
    sticky?.classList.remove("on"); goSeen = true; // the real button shows the progress from here
    W.busy(btn, true, tr("Making…", "बन रहा है…"));
    const made = await makeAll(todo, each);
    W.busy(btn, false); goLabel();
    const left = (await refreshCredits())?.studio || 0;
    if (made.needMore) { await buy(); return; }
    afterMake(made, list.length, left, each);
  }

  // Up to 3 at a time (each one is its own request, and the server takes its credit on its own), shown as they land.
  const AT_ONCE = 3, SECS = 45; // a photo usually takes 30 to 60 seconds
  async function makeAll(todo, each) {
    const n = todo.length, out = { done: 0, failed: [], err: null, needMore: false };
    const one = n === 1;
    const about = each > 1 ? 100 : Math.ceil(n / AT_ONCE) * SECS;
    const title = () => (each > 1 ? (APP.stickers ? tr("Drawing your 12 stickers", "आपके 12 स्टिकर बन रहे हैं") : tr("Drawing your comic", "आपकी कॉमिक बन रही है"))
      : one ? tr("Making your photo", "आपकी फ़ोटो बन रही है")
      : out.done ? tr(`Making your ${n} ${nn(n)}: ${out.done} ready`, `आपके ${n} ${nn(n)} बन रहे हैं: ${out.done} तैयार`) : tr(`Making your ${n} ${nn(n)}, ${Math.min(n, AT_ONCE)} at a time`, `आपके ${n} ${nn(n)} बन रहे हैं, एक साथ ${Math.min(n, AT_ONCE)}`));
    const panel = W.waitPanel({ title: title(), about, slow: about + 40, help: about + 100, what: document.title.split("|")[0].trim(),
      steps: one || each > 1 ? [[tr("Sending your photo securely", "आपकी फ़ोटो सुरक्षित भेज रहे हैं"), 0], [tr("The AI is making it", "AI बना रहा है"), 4], [tr("Finishing touches", "आख़िरी निखार"), Math.round(about * 0.7)]] : [],
      note: tr("You can stay on this page; it fills in by itself.", "इसी पेज पर रहें; यह अपने आप भर जाएगा।") });
    const res = $("result");
    res.querySelectorAll(".wait").forEach((x) => x.remove());
    res.hidden = false; res.querySelector("h2")?.after(panel);
    ["ba", "result-label", "gallery", "stickers"].forEach((id) => { if ($(id) && !state.result) $(id).hidden = true; });
    res.querySelector(".stack")?.toggleAttribute("hidden", !state.result);
    $("left-nudge")?.remove(); $("redo-box")?.remove();
    res.scrollIntoView({ behavior: "smooth", block: "start" });
    const queue = [...todo];
    const worker = async () => {
      while (queue.length && !out.needMore) {
        const style = queue.shift();
        try {
          const body = APP ? { pass: W.getPass(), app: APP.app, image: state.photo, consent: true, choices: appChoices(style), ...(style === "own" ? { image2: state.photo2 } : {}) }
            : { pass: W.getPass(), image: state.photo, task: state.task, style, subject: state.subject, consent: true };
          const r = await W.api("studio", { body, quiet: true });
          state.result = r.image; out.done++;
          showResult(r, style);
          panel.set({ title: title(), frac: out.done / n });
          W.track("studio_generated", { task: APP ? APP.app : state.task, style, product: document.body.dataset.product || "studio" });
        } catch (e) {
          if (e.data?.needCredits) { out.needMore = true; queue.unshift(style); break; }
          out.failed.push(style); out.err = e;
          if (e.status === 0) { out.failed.push(...queue.splice(0)); break; } // offline: don't keep trying the rest
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(AT_ONCE, n) }, (_, i) => new Promise((go) => setTimeout(go, i * 350)).then(worker)));
    if (out.done || !out.failed.length) panel.done();
    else panel.fail(out.err?.message || tr("The AI couldn't finish this one. Your credit was returned.", "AI इसे पूरा नहीं कर पाया। आपका क्रेडिट वापस आ गया।"));
    return out;
  }

  // After making: anything that failed can be tried again in one tap, and spare photos get a gentle nudge.
  function afterMake(made, asked, left, each) {
    const res = $("result");
    if (made.failed.length && made.done) {
      const back = made.err?.data?.refunded !== false;
      const box = el("div", { class: "notice redo-box", id: "redo-box" },
        el("p", { style: "margin:0 0 8px" }, made.failed.length === 1 ? tr(`1 of them couldn't be made.${back ? " Its photo credit is back on this phone." : ""}`, `इनमें से 1 नहीं बन पाई।${back ? " उसका क्रेडिट इस फ़ोन पर वापस आ गया।" : ""}`) : tr(`${made.failed.length} of them couldn't be made.${back ? " Their photo credits are back on this phone." : ""}`, `इनमें से ${made.failed.length} नहीं बन पाईं।${back ? " उनके क्रेडिट इस फ़ोन पर वापस आ गए।" : ""}`)),
        el("button", { type: "button", class: "btn ghost block", onclick: () => { box.remove(); if (PRODUCT?.multi) { state.picks = new Set(made.failed); drawPickers(); } generate(); } }, tr(`Try ${made.failed.length === 1 ? "it" : "those"} again`, "फिर से बनाएँ")),
        W.helpLine("Photo didn't make"));
      (res.querySelector(".stack") || res).after(box);
    }
    if (made.done && made.done < asked && left < each) toast(tr(`Made ${made.done} of your ${asked} ${nn(asked)}. Tap "Get more photos" to make the rest.`, `आपके ${asked} में से ${made.done} ${nn(asked)} बन गए। बाकी के लिए "और फ़ोटो लें" दबाएँ।`), 7000);
    if (made.done && left >= each) {
      const target = $("styles")?.closest(".step-card");
      const nudge = el("div", { class: "left-nudge", id: "left-nudge" },
        el("span", {}, tr(`${left} photo${left === 1 ? "" : "s"} left on this phone.`, `इस फ़ोन पर ${left} फ़ोटो बची हैं।`), el("br"), el("small", { class: "muted" }, PRODUCT?.multi ? tr("Already paid for: pick more and make them.", "इनका पैसा दिया जा चुका है: और चुनकर बनाइए।") : tr("Already paid for: try another look.", "इनका पैसा दिया जा चुका है: दूसरा लुक आज़माइए।"))),
        el("button", { type: "button", class: "btn small", onclick: () => { W.track("studio_left_nudge", { left }); target?.scrollIntoView({ behavior: "smooth", block: "start" }); } }, tr("Pick another look", "दूसरा लुक चुनें")));
      galTools();
      (res.querySelector(".stack") || res.querySelector(".gal-tools") || res).after(nudge);
    }
    galTools();
    if (W.SM && made.done && W.getPass() && !$("saved-line")) (res.querySelector(".stack") || res).after(el("p", { id: "saved-line", class: "small muted", style: "margin:10px 0 0" },
      tr("Every photo is also saved on ", "हर फ़ोटो "), el("a", { href: "/orders/" }, tr("My orders", "मेरे ऑर्डर")), tr(" for a year, and the link is in your receipt email.", " पर एक साल तक सेव रहती है, और लिंक आपके रसीद वाले ईमेल में है।")));
  }

  // With 2 or more made: save them all at once, or send them all in one go.
  function galTools() {
    const gal = $("gallery"); if (!gal) return;
    const imgs = [...gal.querySelectorAll(".gal-i img")].map((i) => i.src);
    let bar = $("gal-tools");
    const many = imgs.length >= 2;
    $("r-share").textContent = many ? tr("Send this one on WhatsApp", "यह वाली WhatsApp पर भेजें") : tr("Send on WhatsApp", "WhatsApp पर भेजें");
    $("r-dl").textContent = many ? tr("Download this one", "यह वाली डाउनलोड") : tr("Download", "डाउनलोड");
    if (!many) { bar?.remove(); return; }
    const name = (i) => fileName().replace(/\.jpg$/, `-${String(i + 1).padStart(2, "0")}.jpg`);
    const blobs = () => Promise.all(imgs.map(dataToBlob));
    if (!bar) { bar = el("div", { class: "gal-tools", id: "gal-tools" }); gal.after(bar); }
    bar.replaceChildren(
      el("button", { type: "button", class: "btn wa", onclick: async (e) => {
        const b = e.currentTarget; W.busy(b, true, tr("Getting them ready…", "तैयार कर रहे हैं…"));
        try {
          const files = (await blobs()).map((x, i) => new File([x], name(i), { type: x.type || "image/jpeg" }));
          if (navigator.canShare?.({ files })) { await navigator.share({ files, text: msg() }).catch(() => {}); W.track("studio_share_all", { n: files.length }); }
          else { W.download(new Blob([zip(await Promise.all(files.map(async (f) => [f.name, new Uint8Array(await f.arrayBuffer())])))], { type: "application/zip" }), fileName().replace(/\.jpg$/, ".zip")); toast(tr("This phone can't send several at once, so they're saved as one ZIP.", "यह फ़ोन एक साथ कई नहीं भेज सकता, इसलिए एक ZIP में सेव हुईं।"), 5000); }
        } finally { W.busy(b, false); } } }, tr(`Send all ${imgs.length}`, `सभी ${imgs.length} भेजें`)),
      el("button", { type: "button", class: "btn ghost", onclick: async (e) => {
        const b = e.currentTarget; W.busy(b, true, tr("Saving…", "सेव हो रहा है…"));
        try { const bl = await blobs(); W.download(new Blob([zip(await Promise.all(bl.map(async (x, i) => [name(i), new Uint8Array(await x.arrayBuffer())])))], { type: "application/zip" }), fileName().replace(/\.jpg$/, ".zip")); W.track("studio_download_all", { n: bl.length }); }
        finally { W.busy(b, false); } } }, tr(`Download all ${imgs.length}`, `सभी ${imgs.length} डाउनलोड`)));
  }

  // Their choices, kept for this tab while Razorpay is open: paying reloads the page, and they shouldn't have
  // to pick their scenes again and tap Make a second time.
  const GO_KEY = `studio-go:${location.pathname}`;
  const RETURNING = new URLSearchParams(location.search).has("ink_order"); // the first load after paying is still confirming it
  function keepGo() {
    const fields = Object.fromEntries(Object.entries(state.fields).map(([k, v]) => [k, v instanceof Set ? [...v] : v]));
    try { sessionStorage.setItem(GO_KEY, JSON.stringify({ at: Date.now(), picks: [...state.picks], style: state.style, subject: state.subject, task: state.task, fields })); } catch {}
  }
  function takeGo() {
    if (RETURNING) return null;
    let g = null; try { g = JSON.parse(sessionStorage.getItem(GO_KEY) || "null"); sessionStorage.removeItem(GO_KEY); } catch {}
    if (!g || Date.now() - g.at > 45 * 60 * 1000) return null;
    if (g.subject && SUBJ.some((x) => x[0] === g.subject)) { state.subject = g.subject; if (PRODUCT?.bySubject) STY = styFor(state.subject); }
    if (g.style && STY.some((x) => x[0] === g.style)) state.style = g.style;
    if (Array.isArray(g.picks) && PRODUCT?.multi) { const ok = g.picks.filter((id) => STY.some((x) => x[0] === id)); if (ok.length) state.picks = new Set(ok); }
    for (const f of APP?.fields || []) if (g.fields && f.id in g.fields) state.fields[f.id] = f.type === "multi" ? new Set(g.fields[f.id] || []) : g.fields[f.id];
    return g;
  }
  async function resumeGo() {
    const c = await W.credits();
    if (!state.photo || (c.studio || 0) < (APP?.credits || 1)) return;
    if ($("consent")) $("consent").checked = true; // they ticked it before paying
    toast(tr("Payment done. Making your photos now…", "पेमेंट हो गया। आपकी फ़ोटो अभी बन रही हैं…"), 4000);
    $("go").scrollIntoView({ behavior: "smooth", block: "center" });
    generate();
  }

  function appChoices(style) {
    const ch = { [APP.key]: style, who: state.subject };
    for (const f of APP.fields || []) if (f.type !== "photo") ch[f.id] = f.type === "multi" ? [...state.fields[f.id]] : state.fields[f.id];
    return ch;
  }

  function showResult(r, style) {
    $("after").src = r.image; $("before").src = state.photo;
    const cmp = !APP || APP.compare; // before/after only where the frame stays the same
    $("ba-before").hidden = !cmp; $("ba-range").hidden = !cmp;
    if (r.grid && APP?.stickers) cutStickers(r.image, r.grid).catch(() => toast(tr("Couldn't cut the stickers. Download the sheet instead.", "स्टिकर काट नहीं पाए। पूरी शीट डाउनलोड करें।")));
    const sync = () => { $("ba-before").style.width = $("ba-range").value + "%"; $("before").style.height = $("after").clientHeight + "px"; $("before").style.width = $("after").clientWidth + "px"; };
    $("after").onload = sync; $("ba-range").oninput = sync; window.addEventListener("resize", sync);
    const by = r.provider === "gemini" ? "Google Gemini" : r.provider === "openai" ? "OpenAI" : r.provider === "fal" ? "Google Nano Banana Pro" : "an AI image model";
    $("result-label").textContent = tr(`AI-generated with ${by}. Slide to compare with your original.`, `${by} से AI द्वारा बनाया गया। असली फ़ोटो से तुलना के लिए स्लाइड करें।`);
    $("result").hidden = false;
    ["ba", "result-label"].forEach((id) => { if ($(id) && !(APP?.stickers && r.grid)) $(id).hidden = false; });
    $("result").querySelector(".stack")?.removeAttribute("hidden");
    const gal = $("gallery");
    if (gal) {
      const name = STY.find((x) => x[0] === style);
      const t = el("button", { type: "button", class: "gal-i", "aria-label": name ? tr(name[1], name[2]) : "" }, el("img", { src: r.image, alt: "" }), name ? el("span", {}, tr(name[1], name[2])) : null);
      t.addEventListener("click", () => { state.result = r.image; $("after").src = r.image; gal.querySelectorAll(".gal-i").forEach((x) => x.classList.toggle("on", x === t)); });
      gal.querySelectorAll(".gal-i").forEach((x) => x.classList.remove("on")); t.classList.add("on");
      gal.append(t); gal.hidden = gal.children.length < 2;
      if (gal.children.length >= 2) galTools();
    }
    if (W.SM && !$("fup")) { const u = W.filmUpsell(document.body.dataset.product || "portraits"); if (u) { u.id = "fup"; $("result").append(u); } }
  }

  // ---------- stickers: the AI draws 12 on one green sheet; the phone cuts them out (green made see-through,
  // each one trimmed and centred on a 512 x 512 square, WhatsApp's sticker size) ----------
  async function cutStickers(src, [cols, rows]) {
    const img = await W.loadImage(src);
    const cw = img.width / cols, ch = img.height / rows, out = [];
    const webp = document.createElement("canvas").toDataURL("image/webp").startsWith("data:image/webp");
    for (let rI = 0; rI < rows; rI++) for (let cI = 0; cI < cols; cI++) {
      const c = document.createElement("canvas"), w = Math.round(cw), h = Math.round(ch);
      c.width = w; c.height = h;
      const x = c.getContext("2d", { willReadFrequently: true });
      x.drawImage(img, Math.round(cI * cw), Math.round(rI * ch), w, h, 0, 0, w, h);
      const d = x.getImageData(0, 0, w, h), p = d.data;
      let x0 = w, y0 = h, x1 = -1, y1 = -1;
      for (let i = 0; i < p.length; i += 4) {
        const R = p[i], G = p[i + 1], B = p[i + 2], m = Math.max(R, B);
        const green = G - m; // how much greener than it is red or blue
        if (green > 60) p[i + 3] = 0;
        else if (green > 25) { p[i + 3] = Math.round(255 * (60 - green) / 35); p[i + 1] = m; }
        else if (green > 0) p[i + 1] = m; // take the green tint off the edges
        if (p[i + 3] > 24) { const px = (i / 4) % w, py = (i / 4 / w) | 0; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; }
      }
      if (x1 < 0) continue;
      x.putImageData(d, 0, 0);
      const S = 512, pad = 16, bw = x1 - x0 + 1, bh = y1 - y0 + 1, k = Math.min((S - pad * 2) / bw, (S - pad * 2) / bh);
      const o = document.createElement("canvas"); o.width = S; o.height = S;
      o.getContext("2d").drawImage(c, x0, y0, bw, bh, (S - bw * k) / 2, (S - bh * k) / 2, bw * k, bh * k);
      out.push(await new Promise((res) => o.toBlob(res, webp ? "image/webp" : "image/png", 0.86)));
    }
    showStickers(out, webp ? "webp" : "png");
  }
  function showStickers(blobs, ext) {
    let box = $("stickers");
    if (!box) { box = el("div", { id: "stickers" }); $("result-label").after(box); }
    const urls = blobs.map((b) => URL.createObjectURL(b));
    const name = (i) => `shaadimovie-sticker-${String(i + 1).padStart(2, "0")}.${ext}`;
    box.replaceChildren(
      el("div", { class: "stk-grid" }, ...urls.map((u, i) => el("button", { type: "button", class: "stk", "aria-label": tr(`Sticker ${i + 1}`, `स्टिकर ${i + 1}`),
        onclick: async () => { await W.shareImage(blobs[i], name(i), ""); } }, el("img", { src: u, alt: "" })))),
      el("p", { class: "small muted" }, tr("Tap a sticker to save or send it.", "किसी स्टिकर को सेव करने या भेजने के लिए छुएँ।")),
      el("button", { type: "button", class: "btn block", onclick: async () => {
        W.download(new Blob([zip(await Promise.all(blobs.map(async (b, i) => [name(i), new Uint8Array(await b.arrayBuffer())])))], { type: "application/zip" }), "shaadimovie-stickers.zip");
        W.track("studio_stickers_zip"); } }, tr(`Download all ${blobs.length} (ZIP)`, `सभी ${blobs.length} डाउनलोड करें (ZIP)`)),
      el("details", { class: "small", style: "margin-top:10px" }, el("summary", {}, tr("How to use them on WhatsApp", "WhatsApp पर कैसे लगाएँ")),
        el("ol", { style: "padding-left:1.2em;margin:8px 0 0" },
          el("li", {}, tr("Save the stickers to your phone (tap one, or download all).", "स्टिकर फ़ोन में सेव करें (एक पर छुएँ, या सब डाउनलोड करें)।")),
          el("li", {}, tr("In WhatsApp, open a chat, tap the sticker icon, then tap Create (+) and pick a sticker image. It's added to your stickers.", "WhatsApp में चैट खोलें, स्टिकर वाले आइकन पर छुएँ, फिर Create (+) दबाकर स्टिकर की फ़ोटो चुनें। वह आपके स्टिकर में जुड़ जाएगा।")),
          el("li", {}, tr("To add all of them at once as a pack, use any sticker-maker app from the Play Store or App Store and import the photos.", "सब एक साथ पैक की तरह जोड़ने के लिए Play Store या App Store से कोई भी स्टिकर-मेकर ऐप लें और फ़ोटो जोड़ें।")))));
    box.hidden = false; $("ba").hidden = true;
  }
  // the smallest ZIP that works: files stored as they are (stickers are already compressed)
  function zip(files) {
    const T = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
    const crc = (b) => { let c = ~0; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
    const parts = [], dir = []; let off = 0;
    const u16 = (v) => [v & 255, (v >>> 8) & 255], u32 = (v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
    for (const [nm, data] of files) {
      const n = new TextEncoder().encode(nm), c = crc(data);
      const common = [...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(data.length), ...u32(data.length), ...u16(n.length), ...u16(0)];
      const head = new Uint8Array([...u32(0x04034b50), ...common, ...n]);
      parts.push(head, data);
      dir.push(new Uint8Array([...u32(0x02014b50), ...u16(20), ...common, ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off), ...n]));
      off += head.length + data.length;
    }
    const size = dir.reduce((a, d) => a + d.length, 0);
    return new Blob([...parts, ...dir, new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(size), ...u32(off), ...u16(0)])]);
  }
  const fileName = () => `${W.SM ? "shaadimovie" : "inkstreak"}-${PRODUCT?.file || "studio-portrait"}.jpg`;
  async function dataToBlob(url) { return (await fetch(url)).blob(); }
  function toCard(url) {
    try { sessionStorage.setItem("ink-studio-photo", url); } catch { toast(tr("Photo too large to carry over.", "फ़ोटो बहुत बड़ी है।")); return; }
    location.href = `${W.PATHS.create}?type=announce&photo=studio`;
  }
  const msg = () => W.shareMessage("studio", W.uiLang() === "hi" ? "hi" : "en", `${W.SITE}${W.PATHS.studio.replace(/^\/movie/, "")}`);

  // ---------- free touch-up (canvas filters, not AI) ----------
  let touchImg;
  async function touchInit() {
    touchImg = await W.loadImage(state.photo);
    $("touch-canvas").hidden = false; $("touch-ctl").hidden = false; $("touch-empty").hidden = true;
    drawTouch();
  }
  function drawTouch() {
    if (!touchImg) return;
    const c = $("touch-canvas"), x = c.getContext("2d");
    const frame = $("t-frame").checked, pad = frame ? Math.round(Math.max(touchImg.width, touchImg.height) * 0.035) : 0;
    c.width = touchImg.width + pad * 2; c.height = touchImg.height + pad * 2;
    if (frame) {
      const g = x.createLinearGradient(0, 0, c.width, c.height);
      g.addColorStop(0, "#E9CF8B"); g.addColorStop(0.5, "#B8893A"); g.addColorStop(1, "#F3DFA6");
      x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
    }
    x.filter = `brightness(${$("t-b").value}%) contrast(${$("t-c").value}%) saturate(${$("t-s").value}%) sepia(${$("t-w").value}%)`;
    x.drawImage(touchImg, pad, pad);
    x.filter = "none";
    if (frame) { x.strokeStyle = "rgba(255,248,230,.85)"; x.lineWidth = Math.max(2, pad * 0.12); x.strokeRect(pad * 0.55, pad * 0.55, c.width - pad * 1.1, c.height - pad * 1.1); }
  }
  const touchUrl = () => $("touch-canvas").toDataURL("image/jpeg", 0.9);

  function wire() {
    W.photoInput($("file"), (data) => pick(data));
    $("go").addEventListener("click", generate);
    $("r-dl").addEventListener("click", async () => { W.download(await dataToBlob(state.result), fileName()); W.track("studio_download"); });
    $("r-share").addEventListener("click", async () => { await W.shareImage(await dataToBlob(state.result), fileName(), msg()); W.track("studio_share"); });
    $("r-card").addEventListener("click", () => toCard(state.result));
    if ($("touch")) {
      ["t-b", "t-c", "t-s", "t-w", "t-frame"].forEach((id) => $(id).addEventListener("input", drawTouch));
      $("t-dl").addEventListener("click", async () => { W.download(await dataToBlob(touchUrl()), "inkstreak-touchup.jpg"); W.track("studio_touchup_download"); });
      $("t-share").addEventListener("click", async () => { await W.shareImage(await dataToBlob(touchUrl()), "inkstreak-touchup.jpg", msg()); });
      $("t-card").addEventListener("click", () => toCard(touchUrl()));
    }
  }

  W.setupLangToggle(() => { drawPickers(); refreshCredits(); showStatus(); });
  { const kept = W.keepPics.get(PICS_KEY); if (kept?.photo2) state.photo2 = kept.photo2; }
  const going = takeGo();
  drawPickers();
  wire();
  showStatus();
  { const kept = W.keepPics.get(PICS_KEY); if (kept?.photo) pick(kept.photo, true); } // back after the phone reloaded the page
  if (going) resumeGo();
})();
