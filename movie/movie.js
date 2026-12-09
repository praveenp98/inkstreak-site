/* Our Shaadi Movie: landing page, onboarding questions, free poster, order and payment. */
(function () {
  const W = window.Wedding;
  const { el, tr, toast } = W;
  const DRAFT = "ink-movie-draft";
  const MINE = "ink-movie-mine";
  let cfg;

  const state = Object.assign({ answers: {}, photos: {}, minutes: 2, format: "vertical", lang: W.uiLang() === "hi" ? "hi" : "en", contact: {}, consent: false, poster: null },
    JSON.parse(localStorage.getItem(DRAFT) || "{}"));
  const save = () => { try { localStorage.setItem(DRAFT, JSON.stringify(state)); } catch { const { photos, ...rest } = state; localStorage.setItem(DRAFT, JSON.stringify(rest)); } };
  const A = state.answers;

  const TIERS = [
    { m: 1, sku: "movie_1", en: "1 minute", hi: "1 मिनट", list: [["9 film scenes", "9 फ़िल्मी सीन"], ["2 chapters of your story", "कहानी के 2 अध्याय"], ["Perfect for WhatsApp Status", "WhatsApp स्टेटस के लिए बढ़िया"]] },
    { m: 2, sku: "movie_2", en: "2 minutes", hi: "2 मिनट", best: true, list: [["20 film scenes", "20 फ़िल्मी सीन"], ["4 chapters, from first hello to the wedding", "4 अध्याय, पहली मुलाक़ात से शादी तक"], ["Made for the sangeet screen", "संगीत की स्क्रीन के लिए"]] },
    { m: 3, sku: "movie_3", en: "3 minutes", hi: "3 मिनट", list: [["31 film scenes", "31 फ़िल्मी सीन"], ["5 chapters, the full story", "5 अध्याय, पूरी कहानी"], ["Your complete love story", "आपकी पूरी प्रेम कहानी"]] },
  ];
  const price = (sku) => cfg?.prices?.[sku]?.rupees;
  const rupees = (n) => (n ? `₹${Number(n).toLocaleString("en-IN")}` : "");

  // ---------- reusable inputs ----------
  function field(label, key, opts = {}) {
    const input = el(opts.area ? "textarea" : "input", {
      type: opts.type || "text", placeholder: opts.ph || "", maxlength: opts.max || (opts.area ? 900 : 120), value: A[key] || "",
      oninput: (e) => { A[key] = e.target.value; save(); },
    });
    if (opts.area) input.value = A[key] || "";
    return el("label", { class: "field" }, el("span", {}, label), input, opts.small ? el("small", {}, opts.small) : null);
  }
  function chips(key, list, onPick) {
    const box = el("div", { class: "chips", role: "group", style: "margin-bottom:16px" });
    const draw = () => box.replaceChildren(...list.map(([v, en, hi]) => el("button", {
      type: "button", class: "chip", "aria-pressed": String(A[key] === v),
      onclick: () => { A[key] = v; save(); draw(); onPick && onPick(v); },
    }, tr(en, hi))));
    draw();
    return box;
  }
  function options(get, set, list) {
    const box = el("div", { class: "opt-grid", style: "margin-bottom:16px" });
    const draw = () => box.replaceChildren(...list.map(([v, en, hi, den, dhi]) => el("button", {
      type: "button", class: "opt", "aria-pressed": String(get() === v), onclick: () => { set(v); save(); draw(); },
    }, el("b", {}, tr(en, hi)), den ? el("span", {}, tr(den, dhi)) : null)));
    draw();
    return box;
  }
  const H = (en, hi, hintEn, hintHi) => [el("h2", {}, tr(en, hi)), hintEn ? el("p", { class: "hint" }, tr(hintEn, hintHi)) : null];

  function photoBox(role, en, hi) {
    const input = el("input", { type: "file", accept: "image/*", hidden: true });
    const box = el("label", { class: "ph" }, input);
    const draw = () => {
      box.replaceChildren(input);
      if (state.photos[role]) box.append(el("img", { src: state.photos[role], alt: "" }), el("span", { class: "lbl" }, tr(en, hi)));
      else box.append(el("div", {}, el("b", {}, "📷"), tr(en, hi), el("br"), el("small", {}, tr("Tap to add", "जोड़ने के लिए छुएँ"))));
    };
    input.addEventListener("change", async () => {
      const f = input.files[0]; if (!f) return;
      try { state.photos[role] = await W.shrinkImage(f, 1280, 0.88); state.poster = null; save(); draw(); }
      catch (e) { toast(e.message); }
    });
    draw();
    return box;
  }

  // ---------- the questions ----------
  const VIBES = [
    ["bollywood", "Bollywood romance", "बॉलीवुड रोमांस", "Golden light, big emotions", "सुनहरी रोशनी, बड़े जज़्बात"],
    ["royal", "Royal epic", "शाही", "Palaces, gold and grandeur", "महल, सोना और शान"],
    ["fairytale", "Fairytale", "परीकथा", "Soft, dreamy and floral", "नरम, सपनों जैसी"],
    ["comedy", "Rom-com", "रोम-कॉम", "Playful and fun", "मज़ेदार और हल्की-फुल्की"],
    ["travel", "Travel diary", "सफ़रनामा", "Places you've been together", "साथ घूमी जगहें"],
  ];
  const STEPS = [
    {
      id: "photos",
      render: () => [
        ...H("Two photos, one of each of you", "दो फ़ोटो, आप दोनों की एक-एक", "Front-facing, good light, face clearly visible. One person per photo.", "सामने से, अच्छी रोशनी में, चेहरा साफ़। एक फ़ोटो में एक ही व्यक्ति।"),
        el("div", { class: "photos" }, photoBox("bride", "Bride", "दुल्हन"), photoBox("groom", "Groom", "दूल्हा")),
        el("label", { class: "check" }, el("input", { type: "checkbox", checked: state.consent, onchange: (e) => { state.consent = e.target.checked; save(); } }),
          el("span", {}, tr("Both of us agree to these photos being used to make our film.", "हम दोनों इन फ़ोटो से अपनी फ़िल्म बनाने के लिए सहमत हैं।"))),
        el("p", { class: "hint small", style: "margin-top:12px" }, tr("Photos are deleted automatically after 30 days.", "फ़ोटो 30 दिन बाद अपने आप मिट जाती हैं।")),
      ],
      valid: () => (!state.photos.bride || !state.photos.groom ? tr("Add both photos.", "दोनों फ़ोटो जोड़ें।") : !state.consent ? tr("Please tick the agreement box.", "कृपया सहमति वाला बॉक्स चुनें।") : ""),
    },
    {
      id: "names",
      render: () => [...H("Who are the stars?", "फ़िल्म के हीरो-हीरोइन?"),
        field(tr("Bride's name", "दुल्हन का नाम"), "bride", { ph: "Ananya", max: 60 }),
        field(tr("Groom's name", "दूल्हे का नाम"), "groom", { ph: "Arjun", max: 60 }),
        field(tr("What do you call each other? (optional)", "एक-दूसरे को क्या बुलाते हैं? (वैकल्पिक)"), "nicknames", { ph: tr("Annu and Juju", "अन्नू और जुजु") })],
      valid: () => (!A.bride?.trim() || !A.groom?.trim() ? tr("Add both names.", "दोनों नाम लिखें।") : ""),
    },
    {
      id: "met",
      render: () => [...H("How did you two meet?", "आप दोनों कैसे मिले?"),
        chips("met", [["arranged", "Families arranged it", "परिवार ने मिलवाया"], ["college", "College", "कॉलेज"], ["work", "Work", "ऑफ़िस"], ["friends", "Through friends", "दोस्तों के ज़रिए"], ["app", "Dating app", "डेटिंग ऐप"], ["childhood", "Childhood", "बचपन से"], ["neighbours", "Neighbours", "पड़ोसी"], ["other", "Something else", "कुछ और"]]),
        field(tr("Tell us the story", "कहानी बताइए"), "metStory", { area: true, ph: tr("We met at a friend's wedding in Jaipur. He spilled chai on my dupatta…", "जयपुर में एक दोस्त की शादी में मिले। उसने मेरे दुपट्टे पर चाय गिरा दी…"), small: tr("Hindi, English or Hinglish, as you like.", "हिंदी, English या Hinglish, जैसे चाहें।") })],
      valid: () => (!A.met && !A.metStory?.trim() ? tr("Pick one or write a line.", "एक चुनें या एक लाइन लिखें।") : ""),
    },
    {
      id: "first",
      render: () => [...H("The first date, and the moment you knew", "पहली मुलाक़ात, और वो पल जब पता चला"),
        field(tr("First date or first real conversation", "पहली डेट या पहली असली बात"), "firstDate", { area: true, ph: tr("Coffee at Marine Drive that turned into a 4-hour walk", "मरीन ड्राइव पर कॉफ़ी, जो 4 घंटे की सैर बन गई") }),
        field(tr("The moment you knew (optional)", "वो पल जब पता चला (वैकल्पिक)"), "moment", { area: true, ph: tr("When he drove 6 hours to bring my mom's medicine", "जब वो मम्मी की दवा लेने 6 घंटे गाड़ी चलाकर आया") })],
      valid: () => "",
    },
    {
      id: "proposal",
      render: () => [...H("The proposal or the rishta", "प्रपोज़ल या रिश्ता"),
        field(tr("How did it happen?", "कैसे हुआ?"), "proposal", { area: true, ph: tr("On a rooftop in Udaipur at sunset, with a ring hidden in a gulab jamun", "उदयपुर की छत पर, सूरज ढलते वक़्त, गुलाब जामुन में छुपी अंगूठी") }),
        field(tr("The families (optional)", "परिवार (वैकल्पिक)"), "families", { area: true, ph: tr("Her dad needed three meetings to say yes", "उसके पापा ने हाँ कहने से पहले तीन मुलाक़ातें कीं") })],
      valid: () => "",
    },
    {
      id: "together",
      render: () => [...H("Your favourite things together", "साथ में आपकी पसंदीदा चीज़ें"),
        field(tr("What do you love doing together?", "साथ में क्या करना पसंद है?"), "together", { area: true, ph: tr("Late-night drives, street momos, Sunday cricket", "रात की ड्राइव, मोमोज़, रविवार का क्रिकेट") }),
        field(tr("Places that matter to you (optional)", "ख़ास जगहें (वैकल्पिक)"), "places", { ph: tr("Goa, Manali, her nani's house in Lucknow", "गोवा, मनाली, लखनऊ में नानी का घर") })],
      valid: () => "",
    },
    {
      id: "vibe",
      render: () => [...H("Pick the feel of your film", "फ़िल्म का अंदाज़ चुनें"), options(() => A.vibe, (v) => { A.vibe = v; state.poster = null; }, VIBES)],
      valid: () => (!A.vibe ? tr("Pick a style.", "एक अंदाज़ चुनें।") : ""),
    },
    {
      id: "wedding",
      render: () => [...H("The wedding", "शादी"),
        chips("tradition", [["Hindu", "Hindu", "हिंदू"], ["Muslim", "Muslim", "मुस्लिम"], ["Sikh", "Sikh", "सिख"], ["Christian", "Christian", "ईसाई"], ["Jain", "Jain", "जैन"], ["Mixed", "Mixed", "मिश्रित"], ["", "Prefer not to say", "नहीं बताना"]]),
        field(tr("Region or community (optional)", "क्षेत्र या समुदाय (वैकल्पिक)"), "region", { ph: tr("Punjabi, Tamil, Marwari, Bengali…", "पंजाबी, तमिल, मारवाड़ी, बंगाली…") }),
        el("div", { class: "grid2" }, field(tr("Wedding date", "शादी की तारीख़"), "weddingDate", { type: "date" }), field(tr("City", "शहर"), "weddingCity", { ph: "Udaipur" })),
        field(tr("Outfits (optional)", "कपड़े (वैकल्पिक)"), "outfits", { ph: tr("Red lehenga, ivory sherwani", "लाल लहंगा, आइवरी शेरवानी") }),
        field(tr("How should the film end? (optional)", "फ़िल्म का अंत कैसा हो? (वैकल्पिक)"), "message", { ph: tr("See you at the wedding!", "शादी में ज़रूर आइए!") })],
      valid: () => "",
    },
    {
      id: "sound",
      render: () => [...H("Music, language and screen", "संगीत, भाषा और स्क्रीन"),
        el("span", { class: "label" }, tr("Music mood", "संगीत का मूड")),
        chips("music", [["romantic", "Romantic", "रोमांटिक"], ["royal", "Royal and grand", "शाही"], ["sufi", "Sufi", "सूफ़ी"], ["classical", "Indian classical", "शास्त्रीय"], ["upbeat", "Upbeat and fun", "मस्ती भरा"]]),
        el("span", { class: "label" }, tr("Words on screen", "स्क्रीन पर शब्द")),
        options(() => state.lang, (v) => { state.lang = v; }, [["en", "English", "English"], ["hi", "हिंदी", "हिंदी"], ["hinglish", "Hinglish", "Hinglish"]]),
        el("span", { class: "label" }, tr("Where will you play it?", "कहाँ चलाएँगे?")),
        options(() => state.format, (v) => { state.format = v; }, [["vertical", "Phone", "फ़ोन", "Vertical, for WhatsApp and Instagram", "खड़ी, WhatsApp-Instagram के लिए"], ["wide", "Big screen", "बड़ी स्क्रीन", "Wide, for the sangeet or TV", "चौड़ी, संगीत या TV के लिए"]])],
      valid: () => (!A.music ? tr("Pick a music mood.", "संगीत का मूड चुनें।") : ""),
    },
    { id: "poster", render: renderPoster, valid: () => "" },
    { id: "order", render: renderOrder, valid: () => "", last: true },
  ];

  // ---------- free poster ----------
  function posterView() {
    if (!state.poster) return null;
    return el("div", { class: "poster" }, el("img", { src: state.poster, alt: tr("Your movie poster", "आपका फ़िल्म पोस्टर") }),
      el("div", { class: "ttl" }, el("span", {}, tr("A love story", "एक प्रेम कहानी")), el("b", {}, `${A.bride || ""} & ${A.groom || ""}`)),
      el("span", { class: "ai" }, tr("AI-generated preview", "AI से बना प्रीव्यू")));
  }
  function renderPoster() {
    const out = el("div");
    const status = el("div");
    const btn = el("button", { class: "btn ghost dark block", type: "button", onclick: makePoster }, "✨ ", tr("Make our free poster", "हमारा मुफ़्त पोस्टर बनाएँ"));
    async function makePoster() {
      if (!cfg.features.movie) { status.replaceChildren(el("div", { class: "notice" }, tr("Posters are being set up. You can still go ahead.", "पोस्टर अभी तैयार हो रहे हैं। आप आगे बढ़ सकते हैं।"))); return; }
      W.busy(btn, true, tr("Making your poster… about 20 seconds", "पोस्टर बन रहा है… लगभग 20 सेकंड"));
      status.replaceChildren();
      try {
        const r = await W.api("movie-poster", { body: { bride: state.photos.bride, groom: state.photos.groom, consent: true, style: A.vibe, format: state.format === "wide" ? "wide" : "tall", bride_name: A.bride, groom_name: A.groom } });
        state.poster = r.image; save();
        W.track("movie_poster");
        draw();
      } catch (e) { status.replaceChildren(el("div", { class: "notice bad" }, e.message)); }
      finally { W.busy(btn, false); }
    }
    function draw() {
      out.replaceChildren(...H("Your free movie poster", "आपका मुफ़्त फ़िल्म पोस्टर", "A taste of how you'll look in your film. Optional, and free.", "फ़िल्म में आप कैसे दिखेंगे, उसकी एक झलक। मर्ज़ी से, मुफ़्त।"),
        posterView() || el("div", { class: "summary" }, tr("We'll put you two into a movie poster in the style you picked.", "आपके चुने अंदाज़ में आप दोनों का फ़िल्म पोस्टर बनाएँगे।")),
        btn, status,
        state.poster ? el("button", { class: "btn ghost dark block", style: "margin-top:10px", type: "button", onclick: async () => {
          try { const blob = await (await fetch(state.poster)).blob(); await W.shareImage(blob, "our-movie-poster.jpg", tr("Our love story is becoming a movie! 🎬", "हमारी प्रेम कहानी फ़िल्म बन रही है! 🎬")); }
          catch { window.open(state.poster, "_blank", "noopener"); }
        } }, tr("Share poster", "पोस्टर भेजें")) : null);
      if (state.poster) btn.lastChild && (btn.childNodes[1].textContent = tr("Make another", "दूसरा बनाएँ"));
    }
    draw();
    return [out];
  }

  // ---------- order ----------
  function renderOrder() {
    const status = el("div");
    const tiers = options(() => state.minutes, (v) => { state.minutes = v; payBtn.textContent = payLabel(); },
      TIERS.map((t) => [t.m, `${tr(t.en, t.hi)} · ${rupees(price(t.sku))}`, `${tr(t.hi, t.hi)} · ${rupees(price(t.sku))}`, tr(t.list[0][0], t.list[0][1]), t.list[0][1]]));
    const phone = el("input", { type: "tel", inputmode: "tel", placeholder: "98765 43210", value: state.contact.phone || "", oninput: (e) => { state.contact.phone = e.target.value; save(); } });
    const email = el("input", { type: "email", placeholder: "you@example.com", value: state.contact.email || "", oninput: (e) => { state.contact.email = e.target.value; save(); } });
    const payLabel = () => `${tr("Pay", "पेमेंट करें")} ${rupees(price(TIERS.find((t) => t.m === state.minutes).sku))} ${tr("and make our movie", "और फ़िल्म बनाएँ")}`;
    const payBtn = el("button", { class: "btn gold block", type: "button", onclick: pay }, payLabel());
    async function pay() {
      status.replaceChildren();
      if ((state.contact.phone || "").replace(/\D/g, "").length < 10) return toast(tr("Add your WhatsApp number.", "अपना WhatsApp नंबर लिखें।"));
      if (!cfg.features.movie || !cfg.features.payments) {
        status.replaceChildren(el("div", { class: "notice" }, tr("Orders open very soon. Your answers are saved on this phone, so you won't need to type them again.", "ऑर्डर बहुत जल्द शुरू होंगे। आपके जवाब इसी फ़ोन पर सेव हैं, दोबारा लिखने की ज़रूरत नहीं।")));
        return;
      }
      W.busy(payBtn, true, tr("Saving your story…", "आपकी कहानी सेव हो रही है…"));
      try {
        let mine = JSON.parse(localStorage.getItem(MINE) || "[]");
        let order = state.orderFor === JSON.stringify([state.minutes]) && state.order ? state.order : null;
        if (!order) {
          order = await W.api("movie", { body: { answers: A, bride: state.photos.bride, groom: state.photos.groom, minutes: state.minutes, format: state.format, lang: state.lang, contact: state.contact, consent: true } });
          state.order = order; state.orderFor = JSON.stringify([state.minutes]); save();
          mine = [{ id: order.id, key: order.key, names: `${A.bride} & ${A.groom}`, at: Date.now() }, ...mine].slice(0, 10);
          localStorage.setItem(MINE, JSON.stringify(mine));
        }
        W.busy(payBtn, false); W.busy(payBtn, true, tr("Opening secure payment…", "सुरक्षित पेमेंट खुल रहा है…"));
        await W.buy(TIERS.find((t) => t.m === state.minutes).sku, { movie: order.id, key: order.key });
        W.track("movie_paid", { minutes: state.minutes });
        const link = `/movie/status/#id=${order.id}&key=${order.key}`;
        delete state.order; delete state.orderFor; save();
        location.href = link;
      } catch (e) {
        if (e.data?.error && /already paid/.test(e.data.error)) { location.href = `/movie/status/#id=${state.order.id}&key=${state.order.key}`; return; }
        status.replaceChildren(el("div", { class: `notice${e.cancelled ? "" : " bad"}` }, e.message));
      } finally { W.busy(payBtn, false); }
    }
    const story = [A.bride && A.groom ? `${A.bride} & ${A.groom}` : "", VIBES.find((v) => v[0] === A.vibe)?.[tr(1, 2)] || "", A.weddingCity, A.weddingDate ? W.formatDate(A.weddingDate, W.uiLang()) : ""].filter(Boolean).join(" · ");
    return [...H("Choose your film", "अपनी फ़िल्म चुनें"),
      el("div", { class: "summary" }, story),
      tiers,
      el("label", { class: "field" }, el("span", {}, tr("WhatsApp number (we send your film here)", "WhatsApp नंबर (फ़िल्म यहीं भेजेंगे)")), phone),
      el("label", { class: "field" }, el("span", {}, tr("Email (optional)", "ईमेल (वैकल्पिक)")), email),
      el("p", { class: "hint small" }, tr("Ready in about 48 hours. A person on our team checks every film before you get it. UPI, cards and net banking.", "लगभग 48 घंटे में तैयार। भेजने से पहले हमारी टीम हर फ़िल्म देखती है। UPI, कार्ड और नेट बैंकिंग।")),
      payBtn, status];
  }

  // ---------- wizard engine ----------
  let at = 0;
  const body = document.getElementById("wz-body");
  const next = document.getElementById("wz-next");
  function show(i) {
    at = Math.max(0, Math.min(STEPS.length - 1, i));
    const s = STEPS[at];
    body.replaceChildren(...s.render().filter(Boolean));
    document.querySelector(".wz-bar i").style.width = `${((at + 1) / STEPS.length) * 100}%`;
    document.querySelector(".wz-count").textContent = `${at + 1}/${STEPS.length}`;
    next.parentElement.parentElement.hidden = Boolean(s.last);
    next.textContent = s.id === "poster" ? (state.poster ? tr("Next", "आगे") : tr("Skip for now", "अभी छोड़ें")) : tr("Next", "आगे");
    history.replaceState(null, "", `#${s.id}`);
    window.scrollTo(0, 0);
    W.track("movie_step", { step: s.id });
  }
  next.addEventListener("click", () => { const err = STEPS[at].valid(); if (err) return toast(err); show(at + 1); });
  document.querySelector(".wz-back").addEventListener("click", () => (at === 0 ? close() : show(at - 1)));
  function open(stepId) {
    document.getElementById("landing").hidden = true;
    document.getElementById("wizard").hidden = false;
    document.querySelector(".wfoot").hidden = true;
    const firstMissing = STEPS.findIndex((s) => s.valid());
    const want = STEPS.findIndex((s) => s.id === stepId);
    show(want >= 0 && (firstMissing < 0 || want <= firstMissing) ? want : Math.max(0, firstMissing));
  }
  function close() {
    document.getElementById("wizard").hidden = true;
    document.getElementById("landing").hidden = false;
    document.querySelector(".wfoot").hidden = false;
    history.replaceState(null, "", location.pathname);
  }

  // ---------- landing ----------
  function drawTiers() {
    document.getElementById("tiers").replaceChildren(...TIERS.map((t) => el("div", { class: `m-tier${t.best ? " best" : ""}` },
      t.best ? el("span", { class: "tag" }, tr("Most loved", "सबसे पसंदीदा")) : null,
      el("h3", {}, tr(t.en, t.hi)), el("div", { class: "price" }, rupees(price(t.sku))),
      el("ul", {}, t.list.map(([en, hi]) => el("li", {}, tr(en, hi)))),
      el("button", { class: `btn ${t.best ? "gold" : "ghost dark"} block`, type: "button", onclick: () => { state.minutes = t.m; save(); open("photos"); } }, tr("Start", "शुरू करें")))));
  }
  document.querySelectorAll("[data-start]").forEach((b) => b.addEventListener("click", () => open(b.dataset.start === "poster" ? "poster" : "photos")));

  W.setupLangToggle(() => { drawTiers(); if (!document.getElementById("wizard").hidden) show(at); });
  W.config().then((c) => {
    cfg = c;
    // Older cached config without movie prices: fall back to the launch prices.
    cfg.prices = Object.assign({ movie_1: { rupees: 3000 }, movie_2: { rupees: 4500 }, movie_3: { rupees: 5000 } }, cfg.prices);
    cfg.features = Object.assign({ movie: false }, cfg.features);
    drawTiers();
    const step = location.hash.slice(1);
    if (step && STEPS.some((s) => s.id === step)) open(step);
  });
})();
