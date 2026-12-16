/* Shaadi Movie video apps: 90s Shaadi Tape, Moving photo, Outfit-change reel. One page per app (<body data-make="tape|clip|reel">).
   Flow: pick the options and photo(s) -> the server saves a draft (photos + choices, nothing is made) -> pay -> the server
   makes it only after a verified payment -> this page asks every few seconds until the video is ready.
   The job id is the private link (?id=mk_...), also remembered on this phone. */
(function () {
  const W = window.Wedding;
  const { el, tr, toast } = W;
  const $ = (id) => document.getElementById(id);
  const KIND = document.body.dataset.make;

  // option keys match print api/_wedding/makes.js
  const KINDS = {
    tape: {
      photos: [["You two, or one of you", "आप दोनों, या आप में से एक"], ["Optional: a second photo (the other one of you)", "ज़रूरी नहीं: दूसरी फ़ोटो (आप में से दूसरे की)"]],
      groups: [
        { id: "place", title: ["Where was it filmed?", "कहाँ फ़िल्माया गया?"], def: "courtyard", options: [
          ["courtyard", "Village courtyard, Rajasthan", "गाँव का आँगन, राजस्थान", "Chai on the charpai, sparrows", "#C98A3E,#F2D9A6"],
          ["balcony", "Monsoon balcony, Mumbai", "बारिश की बालकनी, मुंबई", "Rain past the railing", "#2B3A4A,#8FA9BF"],
          ["hills", "Hill tea stall, Nilgiris", "पहाड़ी चाय की टपरी, नीलगिरि", "Mist, pines, warm tea", "#4E7A5A,#BFD8C2"],
          ["backwaters", "Houseboat, Kerala", "हाउसबोट, केरल", "Still water at dawn", "#2E6E5A,#CFE3C8"],
          ["ghat", "River ghat, Varanasi", "घाट, वाराणसी", "Stone steps after sunrise", "#B8763A,#F4D9B0"],
          ["goa", "Village lane, Goa", "गाँव की गली, गोवा", "Yellow houses, bougainvillea", "#E2B93B,#2E7BD6"],
          ["terrace", "Winter rooftop, Kolkata", "सर्दी की छत, कोलकाता", "Kites in a pale sky", "#8C8A7A,#E8E0C8"]] },
        { id: "look", title: ["What are you wearing?", "आपने क्या पहना है?"], def: "everyday", options: [
          ["everyday", "Everyday cotton", "रोज़ के सूती कपड़े", "Kurta, soft saree", "#E8D9C0,#9C7A5A"],
          ["shawl", "Winter shawl", "सर्दी का शॉल", "Sweaters, a woollen shawl", "#7A4A3A,#D9B8A0"],
          ["wedding", "Wedding clothes", "शादी के कपड़े", "As on the day", "#B3202A,#E9B949"],
          ["retro", "Late-90s", "90 के दशक वाले", "Chiffon prints, loose shirt", "#C2577A,#F2D06B"],
          ["linen", "Summer linen", "गर्मियों का लिनन", "White and beige", "#F4F1EA,#CDB58A"],
          ["festive", "Festive", "त्योहार वाले", "Simple jewellery", "#86202F,#F6B23C"]] },
      ],
    },
    clip: {
      photos: [["Your photo", "आपकी फ़ोटो"]],
      groups: [
        { id: "effect", title: ["Pick the moment", "पल चुनें"], def: "petals", options: [
          ["petals", "Flower shower", "फूलों की बारिश", "Rose petals and marigolds", "#C2577A,#F2B66D"],
          ["spin", "360° freeze", "360° फ़्रीज़", "Camera circles you, time stops", "#2B2F44,#C9A24D"],
          ["fireworks", "Fireworks", "आतिशबाज़ी", "Night sky lights up", "#1C2140,#F2C14E"],
          ["sangeet", "Sangeet dance", "संगीत डांस", "Stage lights and confetti", "#D6338C,#F2C230"],
          ["sunset", "Cinematic sunset", "सिनेमैटिक सूर्यास्त", "Warm wind, slow push-in", "#C2412D,#F2B66D"],
          ["rain", "Monsoon umbrella", "बारिश में छाता", "One umbrella, two of you", "#2B3A4A,#8FA9BF"],
          ["clouds", "Float on clouds", "बादलों पर", "A dreamy pink sky", "#E7B7C3,#BFD8F2"],
          ["oldfilm", "1950s film", "1950 की फ़िल्म", "Black and white, flicker", "#111111,#CCCCCC"]] },
      ],
    },
    reel: {
      photos: [["Your photo", "आपकी फ़ोटो"]],
      who: true,
      groups: [
        { id: "looks", title: ["Pick 3 to 5 looks", "3 से 5 लुक चुनें"], multi: [3, 5], def: ["haldi", "mehendi", "sangeet", "wedding_red"], options: [
          ["haldi", "Haldi", "हल्दी", "Yellow, marigolds", "#F2C230,#FFE79A"],
          ["mehendi", "Mehendi", "मेहंदी", "Green and pink, mirror work", "#4E8B3A,#E78FB3"],
          ["sangeet", "Sangeet", "संगीत", "Sequins under fairy lights", "#1C2140,#7E8CE0"],
          ["wedding_red", "Red and gold wedding", "लाल-सुनहरी शादी", "Flower mandap", "#B3202A,#E9B949"],
          ["wedding_south", "South Indian wedding", "दक्षिण भारतीय शादी", "Kanjeevaram or veshti", "#8E1B1B,#D9A426"],
          ["wedding_ivory", "Ivory and gold", "आइवरी और सुनहरा", "Palace courtyard", "#F4EADB,#C9A24D"],
          ["reception", "Reception", "रिसेप्शन", "Glam stage", "#2B2F44,#E3A35B"],
          ["church", "Church wedding", "चर्च की शादी", "White flowers", "#FFFFFF,#BFC3CC"]] },
        { id: "style", title: ["Change effect", "बदलाव का इफ़ेक्ट"], def: "flash", chips: true, options: [
          ["flash", "White flash", "सफ़ेद फ़्लैश"], ["gold", "Gold flash", "सुनहरा फ़्लैश"], ["pink", "Pink flash", "गुलाबी फ़्लैश"], ["soft", "Soft fade", "हल्का फ़ेड"]] },
        { id: "music", title: ["Music", "म्यूज़िक"], def: "dhol", chips: true, options: [
          ["dhol", "Dhol beat", "ढोल बीट"], ["anthem", "Wedding anthem", "शादी का गाना"], ["sufi", "Sufi", "सूफ़ी"], ["south", "Nadaswaram", "नादस्वरम"]] },
      ],
    },
  };
  const K = KINDS[KIND];
  if (!K) return;
  const STORE = `sm-make-${KIND}`;
  const state = { photos: (W.keepPics.get(`make:${KIND}`) || []).slice(0, 3), who: "couple", choices: {}, id: null, polling: false };
  for (const g of K.groups) state.choices[g.id] = g.multi ? new Set(g.def) : g.def;

  // ---------- pickers ----------
  function drawPhotos() {
    const box = $("photos");
    box.replaceChildren(...K.photos.map(([en, hi], i) => {
      const img = el("img", { alt: "", hidden: !state.photos[i] });
      if (state.photos[i]) img.src = state.photos[i];
      const inp = el("input", { type: "file", accept: "image/*", hidden: true });
      W.photoInput(inp, (data) => {
        state.photos[i] = data; img.src = data; img.hidden = false; hint.hidden = true; stickyOn();
        W.keepPics.set(`make:${KIND}`, state.photos); // still here if the phone reloads the page while the gallery is open
        W.track("make_photo", { kind: KIND });
        if (!state.atc) { state.atc = 1; W.ads.event("AddToCart", { content_name: KIND, content_ids: [KIND], content_type: "product", currency: "INR" }); }
      });
      const hint = el("span", { hidden: Boolean(state.photos[i]) }, el("b", {}, "📷"), el("br"), tr(en, hi));
      return el("label", { class: "drop mk-drop" }, inp, img, hint);
    }));
    if (K.who) box.append(el("div", { class: "chips", style: "margin-top:12px" }, el("span", { class: "small muted", style: "align-self:center" }, tr("Who's in it?", "फ़ोटो में कौन?")),
      ...[["couple", "Couple", "जोड़ा"], ["bride", "Bride", "दुल्हन"], ["groom", "Groom", "दूल्हा"]].map(([id, en, hi]) => el("button", { type: "button", class: "chip", "aria-pressed": String(state.who === id),
        onclick: (e) => { state.who = id; e.currentTarget.parentNode.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", String(c === e.currentTarget))); } }, tr(en, hi)))));
  }
  function drawOptions() {
    const box = $("opts");
    box.replaceChildren(...K.groups.map((g) => {
      const head = el("h3", { class: "mk-h" }, tr(...g.title));
      if (g.chips) return el("div", { class: "mk-g" }, head, el("div", { class: "chips" }, ...g.options.map(([v, en, hi]) => el("button", { type: "button", class: "chip", "aria-pressed": String(state.choices[g.id] === v),
        onclick: (e) => { state.choices[g.id] = v; e.currentTarget.parentNode.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", String(c === e.currentTarget))); } }, tr(en, hi)))));
      const tiles = el("div", { class: "tiles styles" }, ...g.options.map(([v, en, hi, d, grad]) => {
        const on = () => (g.multi ? state.choices[g.id].has(v) : state.choices[g.id] === v);
        const b = el("button", { type: "button", class: "tile", "aria-pressed": String(on()), onclick: () => {
          if (g.multi) {
            const s = state.choices[g.id];
            if (s.has(v)) s.delete(v); else if (s.size < g.multi[1]) s.add(v); else { toast(tr(`Up to ${g.multi[1]} looks.`, `ज़्यादा से ज़्यादा ${g.multi[1]} लुक।`)); return; }
          } else state.choices[g.id] = v;
          tiles.querySelectorAll(".tile").forEach((t, i) => t.setAttribute("aria-pressed", String(g.multi ? state.choices[g.id].has(g.options[i][0]) : state.choices[g.id] === g.options[i][0])));
        } }, el("i", { class: "th", style: `background:linear-gradient(135deg,${grad})` }, el("img", { src: `/movie/opt/${KIND}/${{ place: "place_", look: "look_" }[g.id] || ""}${v}.webp`, alt: "", width: 160, height: 160, loading: "lazy", decoding: "async", onerror: (e) => e.currentTarget.remove() })), el("b", {}, tr(en, hi)), el("span", {}, tr(d)));
        return b;
      }));
      return el("div", { class: "mk-g" }, head, tiles);
    }));
  }

  // ---------- pay and make ----------
  async function go() {
    const btn = $("go");
    if (!state.photos[0]) { toast(tr("Choose a photo first.", "पहले फ़ोटो चुनें।")); $("s-photos").scrollIntoView({ behavior: "smooth" }); return; }
    if (!$("consent").checked) { toast(tr("Please tick the permission box.", "कृपया अनुमति वाला बॉक्स चुनें।")); $("consent").closest("label")?.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    const choices = {};
    for (const g of K.groups) choices[g.id] = g.multi ? [...state.choices[g.id]] : state.choices[g.id];
    if (K.who) choices.who = state.who;
    const looks = K.groups.find((g) => g.multi);
    if (looks && state.choices[looks.id].size < looks.multi[0]) { toast(tr(`Pick at least ${looks.multi[0]} looks.`, `कम से कम ${looks.multi[0]} लुक चुनें।`)); return; }
    W.busy(btn, true, tr("Getting it ready…", "तैयार हो रहा है…"));
    try {
      const d = await W.api("make", { body: { action: "start", kind: KIND, choices, photos: state.photos.filter(Boolean), consent: true } });
      remember(d.id);
      W.track("make_start", { kind: KIND });
      const r = await W.buy(d.sku, { make: d.id, ...W.savedMail() });
      if (r) { toast(tr("Payment confirmed. We're making it now.", "पेमेंट पक्का हुआ। अब बन रहा है।"), 5000); show(d.id); }
    } catch (e) { if (!e.cancelled) toast(e.message, 6000); }
    finally { W.busy(btn, false); }
  }
  function remember(id) {
    state.id = id;
    try { localStorage.setItem(STORE, id); } catch {}
    const q = new URLSearchParams(location.search); q.set("id", id);
    history.replaceState(null, "", `${location.pathname}?${q}`);
  }

  // ---------- progress and the finished video ----------
  const STEPS = {
    tape: [tr("Setting the scene", "सीन तैयार हो रहा है"), tr("Filming the tape", "टेप रिकॉर्ड हो रही है"), tr("Adding the camcorder look", "कैमकॉर्डर का लुक जुड़ रहा है")],
    clip: [tr("Making it move", "फ़ोटो में जान डाली जा रही है")],
    reel: [tr("Making your looks", "आपके लुक बन रहे हैं"), tr("Picking the beat", "बीट चुनी जा रही है"), tr("Cutting the reel", "रील कट रही है")],
  };
  async function show(id) {
    const box = $("made");
    box.hidden = false;
    $("s-photos").hidden = true; $("s-opts").hidden = true; $("s-go").hidden = true; stickyOn();
    if (state.polling) return;
    state.polling = true;
    const st = STEPS[KIND] || [tr("Making it", "बन रहा है")];
    const panel = W.waitPanel({ title: tr("Making it now", "अभी बन रहा है"), about: 240, slow: 420, help: 600, what: document.title.split("|")[0].trim(), ref: id,
      steps: st.map((l, k) => [l, Math.round((k * 200) / st.length)]) });
    const still = el("img", { alt: "", class: "mk-still", hidden: true });
    box.replaceChildren(el("h2", {}, tr("Making it now", "अभी बन रहा है")), panel, still,
      el("p", { class: "small muted" }, tr("It takes 2 to 6 minutes. You can leave this page: open the same link later and it'll be here. We also email it to you.", "इसमें 2 से 6 मिनट लगते हैं। आप पेज छोड़ सकते हैं: बाद में यही लिंक खोलिए, यहीं मिलेगा। ईमेल पर भी भेजेंगे।")),
      el("button", { type: "button", class: "btn ghost", onclick: () => W.copy(location.href).then(() => toast(tr("Link copied.", "लिंक कॉपी हुआ।"))) }, tr("Copy my link", "मेरा लिंक कॉपी करें")));
    panel.set({ title: tr("Your video is being made", "आपका वीडियो बन रहा है") });
    for (let miss = 0; ; ) {
      let r;
      try { r = await W.api("make", { body: { id } }); miss = 0; }
      catch (e) {
        if (e.status === 404) { forget(); box.replaceChildren(el("div", { class: "notice bad" }, e.message), W.helpLine("Video app", id)); state.polling = false; return; }
        if (++miss === 3) toast(tr("Can't reach us right now. Still trying: your video keeps being made either way.", "अभी हम तक नहीं पहुँच पा रहे। कोशिश जारी है: आपका वीडियो बनता रहेगा।"), 6000);
        await wait(8000); continue;
      }
      if (r.status === "draft") { state.polling = false; return unpaid(r); }
      if (r.status === "done" && r.video) { panel.done(); return done(r); }
      if (r.status === "failed") { panel.done(); return failed(); }
      if (r.still && still.src !== r.still) { still.src = r.still; still.hidden = false; }
      await wait(6000);
    }
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  function forget() { try { localStorage.removeItem(STORE); } catch {} }
  function unpaid(r) {
    // a draft that was never paid: they can pay for it now, or start again
    const box = $("made");
    box.replaceChildren(el("h2", {}, tr("Not paid yet", "अभी पेमेंट नहीं हुआ")),
      el("p", { class: "small muted" }, tr("Nothing has been made or charged. Pay to start it, or start again with new choices.", "अभी कुछ नहीं बना और कोई पैसा नहीं कटा। शुरू करने के लिए पेमेंट करें, या नए सिरे से चुनें।")),
      el("button", { type: "button", class: "btn block", onclick: async (e) => {
        W.busy(e.currentTarget, true);
        try { const p = await W.buy(r.sku, { make: r.id, ...W.savedMail() }); if (p) show(r.id); } catch (err) { if (!err.cancelled) toast(err.message, 6000); }
        finally { W.busy(e.currentTarget, false); } } }, tr(`Pay ₹${r.price} and make it`, `₹${r.price} देकर बनवाएँ`)),
      el("button", { type: "button", class: "btn ghost block", style: "margin-top:8px", onclick: restart }, tr("Start again", "नए सिरे से")));
  }
  function restart() {
    forget(); history.replaceState(null, "", location.pathname);
    $("made").hidden = true; $("s-photos").hidden = false; $("s-opts").hidden = false; $("s-go").hidden = false;
  }
  function failed() {
    state.polling = false;
    $("made").replaceChildren(el("h2", {}, tr("We hit a problem", "कुछ दिक़्क़त आई")),
      el("p", {}, tr("The AI couldn't finish this one. We've been told and will fix it or refund you in full. You can also write to us.", "AI इसे पूरा नहीं कर पाया। हमें ख़बर मिल गई है, हम इसे ठीक करेंगे या पूरा पैसा लौटाएँगे। आप हमें लिख भी सकते हैं।")),
      el("a", { class: "btn ghost block", href: W.helpMail("Video app didn't finish", state.id || "") }, tr("Email us", "हमें ईमेल करें")),
      el("p", { class: "small muted" }, tr("We sort out every problem within 24 hours.", "हर दिक़्क़त 24 घंटे के अंदर ठीक करते हैं।")));
  }
  function done(r) {
    state.polling = false;
    const file = `shaadimovie-${KIND === "tape" ? "90s-tape" : KIND === "clip" ? "moving-photo" : "outfit-reel"}.mp4`;
    const v = el("video", { src: r.video, controls: true, playsinline: true, loop: true, class: "mk-video" });
    const blob = async () => (await fetch(r.video)).blob();
    $("made").replaceChildren(el("h2", {}, tr("It's ready", "तैयार है")), v,
      el("p", { class: "small muted" }, tr("AI-made video. Saved at this link for 60 days: download it to keep it.", "AI से बना वीडियो। इस लिंक पर 60 दिन तक रहेगा: रखने के लिए डाउनलोड कर लें।")),
      el("div", { class: "grid2" },
        el("button", { type: "button", class: "btn wa", onclick: async () => { try { await W.shareImage(await blob(), file, W.shareMessage("studio", W.uiLang() === "hi" ? "hi" : "en", `${W.SITE}${location.pathname}`)); W.track("make_share", { kind: KIND }); } catch (e) { toast(e.message); } } }, tr("Share", "शेयर करें")),
        el("button", { type: "button", class: "btn ghost", onclick: async () => { try { W.download(await blob(), file); W.track("make_download", { kind: KIND }); } catch { location.href = r.video; } } }, tr("Download", "डाउनलोड"))),
      el("button", { type: "button", class: "btn ghost block", style: "margin-top:8px", onclick: restart }, tr("Make another", "एक और बनाइए")));
    const u = W.filmUpsell(KIND === "tape" ? "tape" : KIND === "clip" ? "moving-photo" : "outfit-reel");
    if (u) $("made").append(u);
  }

  // ---------- how it arrives, under the pay button (Razorpay asks the email for the receipt and the video) ----------
  const howBox = el("p", { class: "muted small center", style: "margin:10px 0 0" });
  const drawHow = () => howBox.replaceChildren(tr("⏱ Ready in minutes. It plays right here, and we email it to the address you give Razorpay.", "⏱ कुछ मिनट में तैयार। यहीं चलेगा, और Razorpay में दिए ईमेल पर भी भेजेंगे।"));
  if ($("go")) { $("go").after(howBox); drawHow(); }

  // ---------- the pay button follows them down the page once a photo is in ----------
  let goSeen = true;
  const sticky = W.SM && $("go") ? el("div", { class: "sticky-go", "aria-hidden": "true" },
    el("button", { type: "button", class: "btn block", tabindex: "-1", onclick: () => { W.track("sticky_go", { product: KIND }); go(); } }, "🎬 ", el("span"))) : null;
  if (sticky) document.body.append(sticky);
  function stickyOn() {
    if (!sticky) return;
    if ($("go-label")) sticky.querySelector("span").textContent = $("go-label").textContent; // gone while the button shows its spinner
    const on = Boolean(state.photos[0]) && !goSeen && !$("s-go").hidden && !$("go").disabled;
    sticky.classList.toggle("on", on); sticky.setAttribute("aria-hidden", String(!on)); sticky.querySelector("button").tabIndex = on ? 0 : -1;
  }
  if (sticky && "IntersectionObserver" in window) new IntersectionObserver((es) => { goSeen = es[0].isIntersecting; stickyOn(); }).observe($("go"));

  // ---------- price line, credits note ----------
  async function showPrice() {
    const cfg = await W.config();
    const p = cfg.prices?.[`make_${KIND}`];
    if (p) $("go-label").textContent = tr(`Make it · ₹${p.rupees}`, `बनवाएँ · ₹${p.rupees}`);
    stickyOn();
    if (!cfg.features.payments) $("status").replaceChildren(el("div", { class: "notice", style: "margin-bottom:14px" }, tr("Payments open very soon. Nothing will be charged.", "पेमेंट बहुत जल्द शुरू होगा। कोई पैसा नहीं कटेगा।")));
  }

  W.setupLangToggle(() => { drawPhotos(); drawOptions(); showPrice(); drawHow(); });
  drawPhotos(); drawOptions(); showPrice();
  $("go").addEventListener("click", go);
  W.finishPurchase();
  let id = null;
  try { id = new URLSearchParams(location.search).get("id") || localStorage.getItem(STORE); } catch {}
  if (id && /^mk_[A-Za-z0-9]{12,24}$/.test(id)) { state.id = id; remember(id); show(id); }
})();
