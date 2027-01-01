/* Inkstreak Shaadi: create a wedding website, then manage RSVPs, photos, guests and plan.
   The private edit key lives only in the link's #hash and this browser; it never goes in a URL path. */
(function () {
  const W = window.Wedding, el = W.el;
  const view = document.getElementById("view");
  const DRAFT = "ink-shaadi-draft", MINE = "ink-shaadi-mine";
  const PRESET_EVENTS = [
    { en: "Haldi", hi: "हल्दी" }, { en: "Mehendi", hi: "मेहंदी" }, { en: "Sangeet", hi: "संगीत" },
    { en: "Wedding", hi: "शुभ विवाह" }, { en: "Reception", hi: "रिसेप्शन" }, { en: "Engagement", hi: "सगाई" },
  ];
  const DEFAULT_MSG = {
    en: "With the blessings of our families, we invite you to celebrate our wedding. Your presence will make our day complete.",
    hi: "परिवारों के आशीर्वाद से हम आपको अपने शुभ विवाह में सादर आमंत्रित करते हैं। आपकी उपस्थिति हमारे लिए सबसे बड़ा आशीर्वाद होगी।",
    mr: "दोन्ही कुटुंबांच्या आशीर्वादाने आम्ही आपल्याला आमच्या शुभ विवाहासाठी सादर आमंत्रित करतो. आपली उपस्थिती हाच आमच्यासाठी मोठा आशीर्वाद असेल.",
    bn: "দুই পরিবারের আশীর্বাদে আমাদের শুভ বিবাহে আপনাকে সাদর আমন্ত্রণ জানাই। আপনার উপস্থিতি আমাদের দিনটিকে সম্পূর্ণ করবে।",
    ta: "இரு குடும்பங்களின் ஆசீர்வாதத்துடன், எங்கள் திருமணத்திற்கு உங்களை அன்புடன் அழைக்கிறோம். உங்கள் வருகை எங்கள் நாளை முழுமையாக்கும்.",
  };
  // the page languages: English and Hindi everywhere; Marathi, Bengali and Tamil too on shaadimovie.com
  const PAGE_LANGS = W.SM ? [["en", "English"], ["hi", "हिंदी"], ["mr", "मराठी"], ["bn", "বাংলা"], ["ta", "தமிழ்"]] : [["en", "English"], ["hi", "हिंदी"]];
  const EVENT_REG = { mr: { Haldi: "हळद", Mehendi: "मेंदी", Sangeet: "संगीत", Wedding: "शुभ विवाह", Reception: "स्वागत समारंभ", Engagement: "साखरपुडा" },
    bn: { Haldi: "গায়ে হলুদ", Mehendi: "মেহেন্দি", Sangeet: "সঙ্গীত", Wedding: "শুভ বিবাহ", Reception: "বউভাত", Engagement: "আশীর্বাদ" },
    ta: { Haldi: "மஞ்சள் நீராட்டு", Mehendi: "மெஹந்தி", Sangeet: "சங்கீத்", Wedding: "திருமணம்", Reception: "வரவேற்பு", Engagement: "நிச்சயதார்த்தம்" } };
  const eventName = (p, l) => (EVENT_REG[l] && EVENT_REG[l][p.en]) || (l === "hi" ? p.hi : p.en);
  let cfg = null;

  const mine = () => { try { return JSON.parse(localStorage.getItem(MINE) || "[]"); } catch { return []; } };
  function remember(slug, key, names) {
    const list = mine().filter((m) => m.slug !== slug);
    list.unshift({ slug, key, names, at: Date.now() });
    localStorage.setItem(MINE, JSON.stringify(list.slice(0, 10)));
  }
  function forget(slug) { localStorage.setItem(MINE, JSON.stringify(mine().filter((m) => m.slug !== slug))); }
  const editLink = (slug, key) => `${W.SITE}${W.PATHS.shaadi.replace(/^\/movie/, "")}#edit=${encodeURIComponent(slug)}&key=${encodeURIComponent(key)}`;
  const photoUrl = (id) => `${W.API}/api/wedding/photo?id=${encodeURIComponent(id)}`;

  function drawMine() {
    const list = mine();
    const box = document.getElementById("mine");
    box.replaceChildren(list.length ? el("div", { class: "mine-list" },
      el("p", { class: "muted small", style: "margin:0" }, W.tr("Your wedding pages on this phone:", "इस फ़ोन पर आपके पेज:")),
      list.map((m) => el("a", { href: `#edit=${encodeURIComponent(m.slug)}&key=${encodeURIComponent(m.key)}` }, el("span", {}, m.names || m.slug), el("span", { class: "muted small" }, W.tr("Manage →", "देखें →"))))) : "");
  }

  // ---------- the form (used to create and to edit) ----------
  function form(initial, mode, tier = "free") {
    const d = { bride: "", groom: "", date: "", time: "", venue: "", mapUrl: "", brideFamily: "", groomFamily: "", message: "", lang: PAGE_LANGS.some(([v]) => v === W.uiLang()) ? W.uiLang() : "en", theme: "royal", art: "", story: "", notes: "", events: [], ...initial };
    if (!d.message) d.message = DEFAULT_MSG[d.lang];
    const allowedThemes = () => (tier === "free" ? (cfg?.tiers?.free?.themes || ["royal", "ivory", "marigold"]) : Object.keys(W.THEMES));
    if (!allowedThemes().includes(d.theme) && mode === "create") d.theme = allowedThemes()[0];
    const photos = { couple: null, bride: null, groom: null, gallery: [] }; // data URLs (create mode)

    const input = (key, attrs = {}) => {
      const i = el(attrs.tag || "input", { type: attrs.type || "text", maxlength: attrs.max || 120, ...attrs.extra });
      i.value = d[key] || "";
      i.addEventListener("input", () => { d[key] = i.value; save(); });
      return i;
    };
    const save = () => { if (mode === "create") localStorage.setItem(DRAFT, JSON.stringify(d)); };
    const field = (label, i, hint) => el("label", { class: "field" }, el("span", {}, label), i, hint ? el("small", {}, hint) : null);

    // events
    const evBox = el("div");
    function drawEvents() {
      evBox.replaceChildren(...d.events.map((e, idx) => {
        const row = (k, type, ph) => { const i = el("input", { type, placeholder: ph || "", maxlength: k === "mapUrl" ? 600 : 160 }); i.value = e[k] || ""; i.addEventListener("input", () => { e[k] = i.value; save(); }); return i; };
        return el("div", { class: "ev" },
          el("div", { class: "ev-top" }, row("name", "text", W.tr("Event name", "कार्यक्रम का नाम")), el("button", { type: "button", "aria-label": "Remove", onclick: () => { d.events.splice(idx, 1); drawEvents(); save(); } }, "×")),
          el("div", { class: "grid2" }, row("date", "date"), row("time", "time")),
          el("div", { style: "margin-top:8px" }, row("venue", "text", W.tr("Venue (leave empty if same as wedding)", "जगह (शादी वाली ही हो तो खाली छोड़ें)"))),
          el("div", { style: "margin-top:8px" }, row("mapUrl", "url", W.tr("Google Maps link (optional)", "Google Maps लिंक (वैकल्पिक)"))));
      }));
    }
    drawEvents();
    const addEvent = (name) => { if (d.events.length >= 10) return; d.events.push({ name, date: d.date || "", time: "", venue: "", mapUrl: "" }); drawEvents(); save(); };
    const presetChips = el("div", { class: "chips", style: "margin-bottom:12px" },
      PRESET_EVENTS.map((p) => el("button", { type: "button", class: "chip", onclick: () => addEvent(eventName(p, d.lang)) }, `+ ${eventName(p, W.uiLang())}`)),
      el("button", { type: "button", class: "chip", onclick: () => addEvent("") }, W.tr("+ Other", "+ अन्य")));

    // painted scene set for the guest page
    const artNow = () => d.art || (["emerald", "midnight", "rose"].includes(d.theme) ? "bagh" : "mandir");
    const artBox = el("div", { class: "arts" });
    function drawArt() {
      artBox.replaceChildren(...[["mandir", W.tr("Temple & mandap", "मंदिर और मंडप")], ["bagh", W.tr("Palace garden", "महल का बाग़")]].map(([id, label]) =>
        el("button", { type: "button", class: "art", "aria-pressed": String(artNow() === id), onclick: () => { d.art = id; drawArt(); save(); } },
          el("img", { src: `/w/art/${id}-hero-p.webp`, alt: "", loading: "lazy" }), el("span", {}, label))));
    }
    drawArt();

    // themes
    const themeBox = el("div", { class: "themes" });
    function drawThemes() {
      themeBox.replaceChildren(...Object.entries(W.THEMES).map(([id, th]) => {
        const locked = !allowedThemes().includes(id);
        return el("button", { type: "button", class: "theme", "aria-pressed": String(d.theme === id), onclick: () => {
          if (locked) { W.toast(mode === "create" ? W.tr("Premium theme: create your page first, then upgrade to use it.", "प्रीमियम थीम: पहले पेज बनाइए, फिर अपग्रेड करके चुनिए।") : W.tr("Premium theme. Upgrade below to use it.", "प्रीमियम थीम। नीचे अपग्रेड करें।"), 4200); return; }
          d.theme = id; drawThemes(); save();
        } }, Object.assign(el("i"), { style: `background:linear-gradient(160deg,${th.hero[0]},${th.hero[1]});box-shadow:inset 0 0 0 3px ${th.accent}55` }), locked ? el("span", { class: "lock" }, "🔒") : null, W.tr(th.en, th.hi));
      }));
    }
    drawThemes();

    // photos (create mode only; edit mode has its own photo manager)
    let photoStep = null;
    if (mode === "create") {
      const cap = cfg?.tiers?.free?.photos || 3;
      const slot = (role, label) => {
        const box = el("label", { class: "ph-slot" });
        const draw = () => box.replaceChildren(...[
          el("input", { type: "file", accept: "image/*", hidden: true, onchange: async (e) => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; try { photos[role] = await W.shrinkImage(f, 1400, 0.82); draw(); } catch (err) { W.toast(err.message); } } }),
          photos[role] ? el("img", { src: photos[role], alt: "" }) : null,
          photos[role] ? el("button", { type: "button", class: "x", onclick: (e) => { e.preventDefault(); photos[role] = null; draw(); } }, "×") : el("span", {}, el("b", {}, "+"), label)].filter(Boolean));
        draw(); return box;
      };
      const galRow = el("div", { class: "gal-row" });
      const drawGal = () => galRow.replaceChildren(...photos.gallery.map((src, i) => el("div", { class: "ph-slot" }, el("img", { src, alt: "" }), el("button", { type: "button", class: "x", onclick: () => { photos.gallery.splice(i, 1); drawGal(); } }, "×"))),
        el("label", { class: "ph-slot" }, el("input", { type: "file", accept: "image/*", multiple: true, hidden: true, onchange: async (e) => {
          const picked = [...e.target.files].slice(0, 24); e.target.value = ""; // the same photos can be picked again
          for (const f of picked) { try { photos.gallery.push(await W.shrinkImage(f, 1400, 0.82)); } catch (err) { W.toast(err.message); } }
          drawGal();
        } }), el("span", {}, el("b", {}, "+"), W.tr("Gallery", "गैलरी"))));
      drawGal();
      photoStep = el("div", { class: "step" },
        el("h2", {}, el("span", { class: "n" }, "3"), W.tr("Photos", "फ़ोटो"), el("span", { class: "opt" }, W.tr("optional", "वैकल्पिक"))),
        el("div", { class: "photo-grid" }, slot("couple", W.tr("Couple photo", "जोड़ी की फ़ोटो")), slot("bride", W.tr("Bride", "दुल्हन")), slot("groom", W.tr("Groom", "दूल्हा"))),
        galRow,
        el("p", { class: "muted small", style: "margin:10px 0 0" }, W.tr(`The free page shows ${cap} photos; premium shows more. Photos are shrunk on your phone before upload and appear only on your page.`, `मुफ़्त पेज पर ${cap} फ़ोटो; प्रीमियम में ज़्यादा। फ़ोटो फ़ोन पर ही छोटी होकर अपलोड होती हैं और सिर्फ़ आपके पेज पर दिखती हैं।`)));
    }

    const langSeg = el("div", { class: "seg", role: "group" }, PAGE_LANGS.map(([v, l]) => el("button", { type: "button", "aria-pressed": String(d.lang === v), onclick: (e) => {
      if (msg.value === DEFAULT_MSG[d.lang]) { msg.value = DEFAULT_MSG[v]; d.message = msg.value; }
      d.lang = v; langSeg.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === e.currentTarget))); save();
    } }, l)));
    const msg = input("message", { tag: "textarea", max: 600, extra: { rows: 3 } });

    const node = el("div", {},
      el("div", { class: "step" },
        el("h2", {}, el("span", { class: "n" }, "1"), W.tr("The couple", "दूल्हा-दुल्हन")),
        el("div", { class: "grid2" }, field(W.tr("Bride's name", "दुल्हन का नाम"), input("bride", { max: 60, extra: { required: true, autocomplete: "off" } })), field(W.tr("Groom's name", "दूल्हे का नाम"), input("groom", { max: 60, extra: { required: true, autocomplete: "off" } }))),
        el("div", { class: "grid2" }, field(W.tr("Wedding date", "शादी की तारीख़"), input("date", { type: "date", extra: { required: true } })), field(W.tr("Time", "समय"), input("time", { type: "time" })))),
      el("div", { class: "step" },
        el("h2", {}, el("span", { class: "n" }, "2"), W.tr("Where", "कहाँ")),
        field(W.tr("Venue", "जगह"), input("venue", { max: 200, extra: { placeholder: "Hotel Rajmahal, MI Road, Jaipur" } })),
        field(W.tr("Google Maps link", "Google Maps लिंक"), input("mapUrl", { type: "url", max: 600, extra: { placeholder: "https://maps.app.goo.gl/…", inputmode: "url" } }), W.tr("In Google Maps: find the venue → Share → Copy link, and paste it here. Optional; we'll use the venue name if empty.", "Google Maps में जगह खोजें → Share → Copy link, यहाँ पेस्ट करें। वैकल्पिक।"))),
      photoStep,
      el("div", { class: "step" },
        el("h2", {}, el("span", { class: "n" }, mode === "create" ? "4" : "3"), W.tr("Invitation", "निमंत्रण")),
        el("div", { class: "field" }, el("span", { class: "label" }, W.tr("Page language", "पेज की भाषा")), langSeg, el("small", {}, W.tr("Guests can switch between this language and English on the page.", "मेहमान पेज पर इस भाषा और English के बीच बदल सकते हैं।"))),
        field(W.tr("Short message", "छोटा संदेश"), msg),
        el("details", {}, el("summary", { style: "cursor:pointer;font-weight:600;margin-bottom:10px" }, W.tr("Family names (optional)", "परिवार के नाम (वैकल्पिक)")),
          field(W.tr("Bride's family", "वधू पक्ष"), input("brideFamily", { max: 160, extra: { placeholder: "Mr. & Mrs. Rakesh Sharma" } })),
          field(W.tr("Groom's family", "वर पक्ष"), input("groomFamily", { max: 160, extra: { placeholder: "Mr. & Mrs. Anil Verma" } }))),
        el("details", {}, el("summary", { style: "cursor:pointer;font-weight:600;margin-bottom:10px" }, W.tr("Your story and things to know (optional)", "आपकी कहानी और ज़रूरी बातें (वैकल्पिक)")),
          field(W.tr("How you met", "आप कैसे मिले"), input("story", { tag: "textarea", max: 700, extra: { rows: 3, placeholder: W.tr("We met at a friend's Diwali party…", "हम एक दोस्त की दिवाली पार्टी में मिले…") } })),
          field(W.tr("Things to know (one per line)", "ज़रूरी बातें (हर लाइन में एक)"), input("notes", { tag: "textarea", max: 700, extra: { rows: 3, placeholder: W.tr("Dress code: pastels for mehendi\nParking at the venue", "ड्रेस कोड: मेहंदी में पेस्टल\nपार्किंग वेन्यू पर") } })))),
      el("div", { class: "step" },
        el("h2", {}, el("span", { class: "n" }, mode === "create" ? "5" : "4"), W.tr("Events", "कार्यक्रम"), el("span", { class: "opt" }, W.tr("optional", "वैकल्पिक"))),
        presetChips, evBox),
      el("div", { class: "step" },
        el("h2", {}, el("span", { class: "n" }, mode === "create" ? "6" : "5"), W.tr("Look", "डिज़ाइन")),
        el("p", { class: "muted small", style: "margin:0 0 10px" }, W.tr("Painted scenes for your page", "आपके पेज के लिए पेंटेड दृश्य")), artBox,
        el("p", { class: "muted small", style: "margin:18px 0 10px" }, W.tr("Colours for the invitation card download", "डाउनलोड कार्ड के रंग")), themeBox));

    function validate() {
      if (!d.bride.trim() || !d.groom.trim()) return W.tr("Please add both names.", "कृपया दोनों नाम भरें।");
      if (!d.date) return W.tr("Please add the wedding date.", "कृपया शादी की तारीख़ भरें।");
      return "";
    }
    const data = () => ({ ...d, events: d.events.filter((e) => e.name && e.name.trim()) });
    return { node, data, photos, validate };
  }

  // ---------- create ----------
  function showCreate() {
    document.getElementById("intro").hidden = false;
    drawMine();
    let draft = {};
    try { draft = JSON.parse(localStorage.getItem(DRAFT) || "{}"); } catch {}
    const f = form(draft, "create");
    const status = el("div", { style: "margin-bottom:8px" });
    const btn = el("button", { class: "btn block", type: "button" }, W.tr("Create my wedding page", "मेरी शादी का पेज बनाएँ"));
    btn.addEventListener("click", async () => {
      const err = f.validate();
      if (err) { status.replaceChildren(el("div", { class: "notice bad" }, err)); return; }
      status.replaceChildren();
      W.busy(btn, true, W.tr("Creating your page…", "पेज बन रहा है…"));
      try {
        const r = await W.api("site", { body: { site: f.data() } });
        remember(r.slug, r.key, `${r.site.bride} & ${r.site.groom}`);
        localStorage.removeItem(DRAFT);
        W.ads.event("AddToCart", { content_name: "website", content_ids: ["website"], content_type: "product", currency: "INR" });
        W.track("shaadi_created", { events: f.data().events.length, lang: r.site.lang });
        // upload photos one by one, couple first
        const queue = [["couple", f.photos.couple], ["bride", f.photos.bride], ["groom", f.photos.groom], ...f.photos.gallery.map((g) => ["gallery", g])].filter(([, v]) => v);
        let skipped = 0;
        for (let i = 0; i < queue.length; i++) {
          btn.lastChild.textContent = W.tr(`Uploading photo ${i + 1} of ${queue.length}…`, `फ़ोटो ${i + 1}/${queue.length} अपलोड हो रही है…`);
          try { await W.api("photo", { body: { slug: r.slug, key: r.key, role: queue[i][0], image: queue[i][1] } }); }
          catch (e) { if (e.status === 402) { skipped = queue.length - i; break; } }
        }
        location.hash = `edit=${encodeURIComponent(r.slug)}&key=${encodeURIComponent(r.key)}&new=1${skipped ? `&skipped=${skipped}` : ""}`;
      } catch (e) {
        status.replaceChildren(el("div", { class: "notice bad" }, e.status === 503 ? W.tr("Wedding pages are being switched on. Please try again in a little while.", "शादी के पेज अभी चालू हो रहे हैं। थोड़ी देर में फिर कोशिश करें।") : e.message));
      } finally { W.busy(btn, false); }
    });
    view.replaceChildren(el("div", { class: "sh-form" }, f.node,
      el("p", { class: "muted small center" }, W.tr("By creating a page you agree that its details and photos are shown to anyone with the link. You can edit or delete it any time.", "पेज बनाने पर उसकी जानकारी और फ़ोटो लिंक वाले सभी लोग देख सकेंगे। आप कभी भी बदल या हटा सकते हैं।"), " ", el("a", { href: W.SM ? `${W.PATHS.home}privacy/` : "/wedding/privacy.html" }, W.tr("Privacy", "गोपनीयता")))),
      el("div", { class: "submitbar" }, el("div", { class: "in" }, status, btn)));
    W.track("shaadi_open");
  }

  // ---------- manage ----------
  async function showManage(slug, key, flags) {
    document.getElementById("intro").hidden = true;
    view.replaceChildren(el("div", { class: "wrap narrow", style: "padding:40px 20px" }, el("div", { class: "skeleton", style: "height:160px;border-radius:20px" })));
    let r;
    try { r = await W.api(`site?slug=${encodeURIComponent(slug)}&key=${encodeURIComponent(key)}`); }
    catch (e) {
      if (e.status === 404) forget(slug);
      view.replaceChildren(el("div", { class: "wrap narrow center", style: "padding:50px 20px" }, el("h2", {}, e.status === 404 ? W.tr("This page doesn't exist any more", "यह पेज अब मौजूद नहीं है") : e.status === 403 ? W.tr("This edit link isn't valid", "यह एडिट लिंक सही नहीं है") : W.tr("Couldn't open your page", "आपका पेज नहीं खुला")), el("p", { class: "muted" }, e.message), el("a", { class: "btn", href: W.PATHS.shaadi }, W.tr("Make a new page", "नया पेज बनाएँ"))));
      return;
    }
    remember(slug, key, `${r.site.bride} & ${r.site.groom}`);
    const site = r.site, rsvps = r.rsvps || [];
    const link = W.siteLink(slug);
    const tierName = { free: W.tr("Free", "मुफ़्त"), premium: W.tr("Premium invitation", "प्रीमियम निमंत्रण"), microsite: W.tr("Premium microsite", "प्रीमियम माइक्रोसाइट") }[site.tier || "free"];

    const sec = (title, ...kids) => el("div", { class: "step" }, el("h2", {}, title), ...kids);
    const waInvite = (l, label) => el("button", { class: "btn wa block", type: "button", onclick: () => { W.track("shaadi_invite_share", { lang: l, from: "dashboard" }); W.openWhatsApp(W.inviteText(site, l, link)); } }, label);

    // share
    let qr = null; try { qr = W.qrCanvas(link, 420); qr.style.width = "150px"; qr.style.borderRadius = "10px"; } catch {}
    const shareSec = sec(W.tr("Share your page", "अपना पेज भेजें"),
      el("div", { class: "linkbox" }, el("span", {}, link.replace(/^https?:\/\//, "")), el("button", { class: "btn ghost small", type: "button", onclick: () => W.copy(link) }, W.tr("Copy", "कॉपी"))),
      el("div", { class: "stack" },
        ["mr", "bn", "ta"].includes(site.lang) ? waInvite(site.lang, `${W.tr("Send invite on WhatsApp", "WhatsApp पर भेजें")} (${({ mr: "मराठी", bn: "বাংলা", ta: "தமிழ்" })[site.lang]})`) : null,
        waInvite("hinglish", W.tr("Send invite on WhatsApp (Hinglish)", "WhatsApp पर भेजें (Hinglish)")),
        waInvite("hi", W.tr("Send invite on WhatsApp (हिंदी)", "WhatsApp पर भेजें (हिंदी)")),
        waInvite("en", W.tr("Send invite on WhatsApp (English)", "WhatsApp पर भेजें (English)")),
        el("a", { class: "btn ghost block", href: link, target: "_blank", rel: "noopener" }, W.tr("Open my page", "मेरा पेज खोलें"))),
      qr ? el("div", { style: "display:flex;gap:14px;align-items:center;margin-top:14px" }, qr, el("div", {}, el("p", { class: "small", style: "margin:0 0 8px" }, W.tr("QR code for printed cards and the venue entrance.", "छपे कार्ड और वेन्यू के गेट के लिए QR कोड।")), el("button", { class: "btn ghost small", type: "button", onclick: async () => { W.download(await Cards.toBlob(W.qrCanvas(link, 1024)), `qr-${slug}.png`); } }, W.tr("Download QR", "QR डाउनलोड")))) : null);

    // personal guest links
    const gName = el("input", { type: "text", maxlength: "60", placeholder: W.tr("e.g. Gupta family", "जैसे गुप्ता परिवार") });
    const guestSec = sec(W.tr("Personal invite for a guest", "किसी मेहमान के लिए ख़ास निमंत्रण"),
      el("p", { class: "muted small" }, W.tr("Their name appears at the top of the page: “Dear Gupta family, you're invited”.", "पेज पर सबसे ऊपर उनका नाम दिखेगा: “प्रिय गुप्ता परिवार, आप सादर आमंत्रित हैं”।")),
      el("div", { style: "display:flex;gap:8px" }, gName, el("button", { class: "btn wa", type: "button", onclick: () => {
        const n = gName.value.trim(); if (!n) { gName.focus(); return; }
        W.track("shaadi_guest_invite");
        W.openWhatsApp(W.inviteText(site, site.lang === "en" ? "hinglish" : site.lang, W.siteLink(slug, n), n));
      } }, W.tr("Send", "भेजें"))));

    // RSVP dashboard
    const yes = rsvps.filter((x) => x.attending === "yes"), maybe = rsvps.filter((x) => x.attending === "maybe"), no = rsvps.filter((x) => x.attending === "no");
    const people = yes.reduce((n, x) => n + (x.guests || 1), 0);
    // guests type these: a cell starting with = + - @ would run as a formula in Excel, so it gets an apostrophe
    const cell = (c) => String(c ?? "").replace(/^(?=[=+\-@\t\r])/, "'").replace(/"/g, '""');
    const csv = () => {
      const rows = [["Name", "Attending", "Guests", "Phone", "Events", "Message", "Replied at"], ...rsvps.map((x) => [x.name, x.attending, x.guests, x.phone, (x.events || []).join("; "), x.note, new Date(x.at).toLocaleString("en-IN")])];
      const text = "﻿" + rows.map((r) => r.map((c) => `"${cell(c)}"`).join(",")).join("\n");
      W.download(new Blob([text], { type: "text/csv" }), `rsvp-${slug}.csv`);
    };
    const rsvpSec = sec(W.tr("RSVPs", "जवाब (RSVP)"),
      el("div", { class: "stats" },
        el("div", {}, el("b", {}, String(people)), el("span", {}, W.tr("people coming", "लोग आ रहे"))),
        el("div", {}, el("b", {}, String(yes.length)), el("span", {}, W.tr("yes", "हाँ"))),
        el("div", {}, el("b", {}, String(maybe.length)), el("span", {}, W.tr("maybe", "शायद"))),
        el("div", {}, el("b", {}, String(no.length)), el("span", {}, W.tr("can't come", "नहीं")))),
      rsvps.length ? el("div", { class: "rs-list" }, [...rsvps].reverse().map((x) => el("div", { class: "rs" },
        el("strong", {}, x.name), el("span", { class: `tag ${x.attending}` }, { yes: W.tr("Yes", "हाँ"), no: W.tr("No", "नहीं"), maybe: W.tr("Maybe", "शायद") }[x.attending]),
        x.attending !== "no" ? el("span", { class: "muted small" }, ` · ${x.guests} ${W.tr("people", "लोग")}`) : null,
        x.phone ? el("div", { class: "small" }, el("a", { href: `tel:${x.phone.replace(/\s/g, "")}` }, x.phone)) : null,
        (x.events || []).length ? el("div", { class: "small muted" }, x.events.join(", ")) : null,
        x.note ? el("div", { class: "small" }, `“${x.note}”`) : null)))
        : el("p", { class: "muted" }, W.tr("No replies yet. Share your page on WhatsApp to start getting RSVPs.", "अभी कोई जवाब नहीं। WhatsApp पर पेज भेजिए।")),
      el("div", { style: "margin-top:12px;display:flex;gap:8px;flex-wrap:wrap" },
        el("button", { class: "btn ghost small", type: "button", onclick: () => location.reload() }, W.tr("↻ Refresh", "↻ ताज़ा करें")),
        site.limits?.csv ? el("button", { class: "btn ghost small", type: "button", onclick: csv }, W.tr("Download guest list (Excel/CSV)", "मेहमानों की लिस्ट डाउनलोड")) : el("span", { class: "muted small" }, W.tr("Guest-list download comes with the Premium microsite.", "लिस्ट डाउनलोड प्रीमियम माइक्रोसाइट में।"))));

    // photos
    const photoGrid = el("div", { class: "gal-row" });
    const roleSel = el("select", { style: "max-width:200px" }, [["gallery", W.tr("Gallery", "गैलरी")], ["couple", W.tr("Couple (top of page)", "जोड़ी (सबसे ऊपर)")], ["bride", W.tr("Bride", "दुल्हन")], ["groom", W.tr("Groom", "दूल्हा")]].map(([v, l]) => el("option", { value: v }, l)));
    const photoStatus = el("div");
    let photos = site.photos || [];
    const drawPhotos = () => photoGrid.replaceChildren(...photos.map((p) => el("div", { class: "ph-slot", title: p.role }, el("img", { src: photoUrl(p.id), alt: p.role }),
      el("button", { type: "button", class: "x", "aria-label": "Remove", onclick: async () => {
        try { photos = (await W.api("photo", { method: "DELETE", body: { slug, key, id: p.id } })).photos; drawPhotos(); } catch (e) { W.toast(e.message); }
      } }, "×"))),
      el("label", { class: "ph-slot" }, el("input", { type: "file", accept: "image/*", multiple: true, hidden: true, onchange: async (e) => {
        const files = [...e.target.files]; e.target.value = ""; // the same photos can be picked again
        if (!files.length) return; // picker closed without a photo
        photoStatus.replaceChildren();
        for (let i = 0; i < files.length; i++) {
          photoStatus.replaceChildren(el("p", { class: "muted small" }, W.tr(`Uploading ${i + 1} of ${files.length}…`, `${i + 1}/${files.length} अपलोड…`)));
          try {
            const img = await W.shrinkImage(files[i], 1400, 0.82);
            photos = (await W.api("photo", { body: { slug, key, image: img, role: files.length > 1 ? "gallery" : roleSel.value } })).photos;
            drawPhotos();
          } catch (err) { photoStatus.replaceChildren(el("div", { class: "notice bad" }, err.message)); return; }
        }
        photoStatus.replaceChildren(el("div", { class: "notice ok" }, W.tr("Photos added.", "फ़ोटो जुड़ गईं।")));
      } }), el("span", {}, el("b", {}, "+"), W.tr("Add", "जोड़ें"))));
    drawPhotos();
    const photoSec = sec(W.tr("Photos", "फ़ोटो"),
      el("p", { class: "muted small" }, W.tr(`Your plan shows up to ${site.limits?.photos ?? 3} photos.`, `आपके प्लान में ${site.limits?.photos ?? 3} फ़ोटो तक।`)),
      el("label", { class: "field" }, el("span", {}, W.tr("New photo goes to", "नई फ़ोटो कहाँ लगे")), roleSel), photoGrid, photoStatus);

    // edit details
    const f = form(site, "edit", site.tier || "free");
    const saveBtn = el("button", { class: "btn block", type: "button" }, W.tr("Save changes", "बदलाव सेव करें"));
    const saveStatus = el("div");
    saveBtn.addEventListener("click", async () => {
      const err = f.validate(); if (err) { saveStatus.replaceChildren(el("div", { class: "notice bad" }, err)); return; }
      W.busy(saveBtn, true);
      try { await W.api("site", { method: "PUT", body: { slug, key, site: f.data() } }); saveStatus.replaceChildren(el("div", { class: "notice ok" }, W.tr("Saved. Your page is updated.", "सेव हो गया। पेज अपडेट हो गया।"))); W.track("shaadi_edited"); }
      catch (e) { saveStatus.replaceChildren(el("div", { class: "notice bad" }, e.message)); }
      finally { W.busy(saveBtn, false); }
    });
    const editSec = el("details", { class: "step" }, el("summary", { style: "cursor:pointer" }, el("h2", { style: "display:inline" }, W.tr("Edit details", "जानकारी बदलें"))), el("div", { style: "margin-top:14px" }, f.node, saveStatus, saveBtn));

    // invitation card
    const cardBtn = el("button", { class: "btn ghost block", type: "button" }, W.tr("Make a matching card →", "मिलता-जुलता कार्ड बनाएँ →"));
    cardBtn.addEventListener("click", () => {
      const th = W.THEMES[site.theme] || W.THEMES.ivory;
      localStorage.setItem("ink-create-draft", JSON.stringify({ bride: site.bride, groom: site.groom, date: site.date, time: site.time, venue: site.venue }));
      location.href = `${W.PATHS.create}?type=invitation&style=${th.card}&lang=${site.lang === "hi" ? "hi" : "en"}`;
    });
    const cardSec = sec(W.tr("Invitation card for WhatsApp", "WhatsApp के लिए निमंत्रण कार्ड"),
      el("p", { class: "muted small" }, W.tr("Open your details in Create to make a matching card or status image.", "Create में अपनी जानकारी के साथ कार्ड या स्टेटस बनाइए।")), cardBtn);

    // plan
    const upgrade = (sku, label) => {
      const b = el("button", { class: "btn gold block", type: "button" }, label);
      b.addEventListener("click", async () => {
        W.busy(b, true);
        try { await W.buy(sku, { slug, key }); } // goes to the payment page; this page reloads upgraded when they come back
        catch (e) { W.toast(e.message, 4500); }
        finally { W.busy(b, false); }
      });
      return b;
    };
    const P = cfg.prices;
    const planSec = sec(W.tr("Your plan", "आपका प्लान"),
      el("div", { class: "plan" }, el("strong", {}, tierName), el("span", { class: "muted small" }, W.tr(`${site.limits?.photos ?? 3} photos`, `${site.limits?.photos ?? 3} फ़ोटो`))),
      site.tier === "microsite" ? el("p", { class: "muted small" }, W.tr("You have everything. Thank you!", "आपके पास सब कुछ है। धन्यवाद!")) : el("div", { class: "stack", style: "margin-top:12px" },
        !cfg.features.payments ? el("div", { class: "notice" }, W.tr("Upgrades open very soon. Your free page works fully today.", "अपग्रेड बहुत जल्द। आपका मुफ़्त पेज आज से पूरा चालू है।")) : null,
        site.tier !== "premium" ? upgrade("shaadi_premium", W.tr(`Premium invitation · ₹${P.shaadi_premium.rupees}: all 7 themes, 8 photos, no Inkstreak branding`, `प्रीमियम निमंत्रण · ₹${P.shaadi_premium.rupees}: सभी 7 थीम, 8 फ़ोटो, कोई ब्रांडिंग नहीं`)) : null,
        upgrade("shaadi_site", W.tr(`Premium microsite · ₹${P.shaadi_site.rupees}: everything above + 24-photo gallery + guest-list download`, `प्रीमियम माइक्रोसाइट · ₹${P.shaadi_site.rupees}: ऊपर का सब + 24 फ़ोटो गैलरी + मेहमानों की लिस्ट`))));
    planSec.querySelectorAll("button.gold").forEach((b) => { if (!cfg.features.payments) b.disabled = true; });
    // Shaadi Movie: what they pay for an upgrade counts toward a film (server filmcredit.js); this phone remembers the proof
    if (W.SM) { W.addFcProof({ kind: "site", id: slug, key }); if (site.tier !== "microsite") planSec.append(el("p", { class: "muted small fc-note" }, "🎬 ", W.fcNote())); if (site.tier && site.tier !== "free") planSec.append(W.filmUpsell("website")); }

    // delete
    const delSec = sec(W.tr("Delete", "हटाएँ"),
      el("p", { class: "muted small" }, W.tr("Removes the page, its photos and all RSVPs for good. Pages are also deleted automatically 120 days after the wedding.", "पेज, फ़ोटो और सभी जवाब हमेशा के लिए हट जाएँगे। शादी के 120 दिन बाद पेज अपने आप भी हट जाता है।")),
      el("button", { class: "btn ghost", type: "button", style: "color:var(--bad)", onclick: async (e) => {
        if (!confirm(W.tr("Delete this wedding page, its photos and RSVPs? This can't be undone.", "यह पेज, फ़ोटो और सभी जवाब हटाएँ? यह वापस नहीं होगा।"))) return;
        W.busy(e.currentTarget, true);
        try { await W.api("site", { method: "DELETE", body: { slug, key } }); forget(slug); W.track("shaadi_deleted"); location.hash = ""; W.toast(W.tr("Deleted.", "हटा दिया गया।")); }
        catch (err) { W.toast(err.message); W.busy(e.currentTarget, false); }
      } }, W.tr("Delete my wedding page", "मेरा पेज हटाएँ")));

    const fresh = flags.get("new") === "1";
    const skipped = Number(flags.get("skipped") || 0);
    const keyBox = el("div", { class: "keybox" },
      el("strong", {}, "🔑 ", W.tr("Save your private edit link", "अपना निजी एडिट लिंक सेव करें")),
      el("p", { class: "small", style: "margin:6px 0 8px" }, W.tr("Anyone with this link can see RSVPs and edit the page, so keep it to yourself. It's saved on this phone too.", "इस लिंक से कोई भी जवाब देख और पेज बदल सकता है, इसलिए इसे सिर्फ़ अपने पास रखें। यह इस फ़ोन पर भी सेव है।")),
      el("div", { style: "display:flex;gap:8px;flex-wrap:wrap" },
        el("button", { class: "btn ghost small", type: "button", onclick: () => W.copy(editLink(slug, key)) }, W.tr("Copy edit link", "एडिट लिंक कॉपी करें")),
        el("button", { class: "btn wa small", type: "button", onclick: () => W.openWhatsApp(`${W.tr("My private Inkstreak Shaadi edit link (don't share):", "मेरा निजी Inkstreak Shaadi एडिट लिंक (किसी को न भेजें):")}\n${editLink(slug, key)}`) }, W.tr("Send to myself on WhatsApp", "ख़ुद को WhatsApp पर भेजें"))));

    view.replaceChildren(el("div", { class: "sh-form", style: "padding-bottom:60px" },
      el("div", { class: "done-hero" },
        el("span", { class: "eyebrow" }, fresh ? W.tr("Your page is ready 🎉", "आपका पेज तैयार है 🎉") : W.tr("Your wedding page", "आपकी शादी का पेज")),
        el("h1", {}, `${site.bride} & ${site.groom}`),
        el("p", { class: "muted" }, W.formatDate(site.date, W.uiLang() === "hi" ? "hi" : "en"))),
      skipped ? el("div", { class: "notice", style: "margin-bottom:14px" }, W.tr(`${skipped} photo(s) weren't added because the free page holds ${site.limits?.photos ?? 3}. Upgrade below to add more.`, `${skipped} फ़ोटो नहीं जुड़ीं क्योंकि मुफ़्त पेज में ${site.limits?.photos ?? 3} फ़ोटो तक हैं। ज़्यादा के लिए अपग्रेड करें।`)) : null,
      fresh ? el("div", { style: "margin-bottom:14px" }, keyBox) : null,
      shareSec, W.shareCard({ kind: "site", id: slug, key }), rsvpSec, guestSec, cardSec, photoSec, editSec, planSec, fresh ? null : el("div", { class: "step" }, keyBox), delSec));
    window.scrollTo(0, 0);
  }

  function route() {
    const h = new URLSearchParams(location.hash.slice(1));
    if (h.get("edit") && h.get("key")) showManage(h.get("edit"), h.get("key"), h);
    else showCreate();
  }

  (async function init() {
    cfg = await W.config();
    W.setupLangToggle(route);
    window.addEventListener("hashchange", route);
    route();
  })();
})();
