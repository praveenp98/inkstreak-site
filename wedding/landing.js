/* Landing page: live sample cards, prices from the server, WhatsApp share. */
(function () {
  const W = window.Wedding, Cards = window.Cards;
  const SAMPLES = [
    { type: "invitation", style: "traditional", lang: "hi", bride: "अनन्या", groom: "अर्जुन", date: "2026-12-12", time: "19:00", venue: "उदयपुर" },
    { type: "haldi", style: "floral", lang: "en", bride: "Ananya", groom: "Arjun", date: "2026-12-11", time: "10:00", venue: "Lake Palace, Udaipur" },
    { type: "mubarak", style: "muslim", lang: "hinglish", bride: "Ayesha", groom: "Imran", blessing: "bismillah" },
    { type: "sangeet", style: "pastel", lang: "hinglish", bride: "Simran", groom: "Kabir", date: "2026-12-10", time: "20:00", venue: "The Grand, Delhi" },
    { type: "invitation", style: "south", lang: "en", bride: "Meenakshi", groom: "Karthik", date: "2026-12-12", time: "06:30", venue: "Kapaleeshwarar Kalyana Mandapam, Chennai" },
    { type: "countdown", style: "gold", lang: "en", bride: "Ira", groom: "Vihaan", date: "2026-12-16", format: "card" },
    { type: "mehendi", style: "punjabi", lang: "hinglish", bride: "Harleen", groom: "Jasraj", date: "2026-12-10", time: "16:00", venue: "Amritsar" },
    { type: "reception", style: "rajasthani", lang: "en", bride: "Diya", groom: "Rohan", date: "2026-12-13", time: "20:00", venue: "Rambagh Palace, Jaipur" },
    { type: "thankyou", style: "minimal", lang: "en", bride: "Neha", groom: "Aditya", from: "Neha & Aditya" },
  ];

  function stateFor(s) {
    const t = Cards.TYPES.find((x) => x.id === s.type);
    const pick = (slot) => Cards.options(s.type, slot, s.lang, s)[0] || "";
    return { format: s.format || "card", blessing: "none", ...s, title: pick("title"), kicker: pick("kicker"), message: pick("message"), watermark: false, layout: t.layout };
  }

  async function renderInto(canvas, s) {
    const off = document.createElement("canvas");
    await Cards.render(off, stateFor(s));
    // Keep the on-page copy small so phones stay fast.
    const scale = 480 / off.width;
    canvas.width = 480; canvas.height = Math.round(off.height * scale);
    canvas.getContext("2d").drawImage(off, 0, 0, canvas.width, canvas.height);
  }

  function lazy(canvas, s) {
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { io.disconnect(); renderInto(canvas, s); }
    }, { rootMargin: "200px" });
    io.observe(canvas);
  }

  function samples() {
    const box = document.getElementById("samples");
    box.replaceChildren(...SAMPLES.map((s) => {
      const t = Cards.TYPES.find((x) => x.id === s.type), st = Cards.STYLES[s.style];
      const c = W.el("canvas", { "aria-hidden": "true" });
      lazy(c, s);
      return W.el("a", { href: `/create/?type=${s.type}&style=${s.style}&lang=${s.lang}`, onclick: () => W.track("wedding_sample", { type: s.type, style: s.style }) },
        c, W.el("span", {}, `${W.uiLang() === "hi" ? t.hi : t.en} · ${W.uiLang() === "hi" ? st.hi : st.en}`));
    }));
    document.querySelectorAll("[data-sample]").forEach((c) => {
      const [type, style, lang, format] = c.dataset.sample.split(":");
      lazy(c, { type, style, lang, format, bride: "Priya", groom: "Rahul", from: "Sharma parivaar" });
    });
    const fans = document.querySelectorAll(".fan");
    [SAMPLES[1], SAMPLES[0], SAMPLES[7]].forEach((s, i) => fans[i] && renderInto(fans[i], s));
  }

  async function prices() {
    const cfg = await W.config();
    const p = cfg.prices;
    const row = (label, price) => W.el("div", { class: "row" }, W.el("span", {}, label), W.el("b", {}, price));
    const card = (title, tag, rows, href, cta) => W.el("div", { class: "price" }, W.el("h3", {}, title), W.el("p", { class: "tag" }, tag), ...rows, W.el("a", { class: "btn block ghost", href }, cta));
    const r = (id) => `₹${p[id].rupees}`;
    document.getElementById("price-grid").replaceChildren(
      card("Create", W.tr("Wedding cards & wishes", "शादी के कार्ड और शुभकामनाएँ"), [
        row(W.tr("Cards with a small Inkstreak mark", "छोटे Inkstreak निशान वाले कार्ड"), W.tr("Free", "मुफ़्त")),
        row(W.tr("10 downloads, no mark", "10 डाउनलोड, बिना निशान"), r("create_10")),
        row(W.tr("30 downloads, no mark", "30 डाउनलोड, बिना निशान"), r("create_30")),
      ], "/create/", W.tr("Make a card", "कार्ड बनाएँ")),
      card("Studio", W.tr("AI wedding portraits", "AI शादी पोर्ट्रेट"), [
        row(W.tr("3 transformations", "3 फ़ोटो"), r("studio_3")),
        row(W.tr("10 transformations", "10 फ़ोटो"), r("studio_10")),
        row(W.tr("25 transformations", "25 फ़ोटो"), r("studio_25")),
      ], "/studio/", W.tr("Open Studio", "Studio खोलें")),
      card("Shaadi", W.tr("Your wedding website", "आपकी शादी की वेबसाइट"), [
        row(W.tr("Basic page with RSVP", "RSVP के साथ बेसिक पेज"), W.tr("Free", "मुफ़्त")),
        row(W.tr("Premium invitation: all themes, 8 photos, no branding", "प्रीमियम: सभी थीम, 8 फ़ोटो, कोई ब्रांडिंग नहीं"), r("shaadi_premium")),
        row(W.tr("Premium microsite: 24-photo gallery, guest list download", "प्रीमियम माइक्रोसाइट: 24 फ़ोटो, मेहमानों की लिस्ट"), r("shaadi_site")),
      ], "/shaadi/", W.tr("Make a website", "वेबसाइट बनाएँ")),
    );
    document.getElementById("pay-note").textContent = cfg.features.payments
      ? W.tr("One-time payments through Razorpay (UPI, cards, net banking).", "Razorpay से एक बार का भुगतान (UPI, कार्ड, नेट बैंकिंग)।")
      : W.tr("Paid extras open very soon. Everything free works today.", "पेड सुविधाएँ बहुत जल्द। मुफ़्त सब कुछ आज से चालू।");
  }

  document.querySelectorAll("[data-share]").forEach((b) => b.addEventListener("click", () => {
    W.track("wedding_share", { lang: b.dataset.share, from: "landing" });
    W.openWhatsApp(W.shareMessage("collection", b.dataset.share, `${W.SITE}/wedding/`));
  }));

  W.setupLangToggle(() => { samples(); prices(); });
  samples(); prices();
  W.track("wedding_landing");
})();
