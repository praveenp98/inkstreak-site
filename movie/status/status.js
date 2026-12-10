/* The couple's private movie page: progress while it's made, then the film to watch, download and share. */
(function () {
  const W = window.Wedding;
  const { el, tr } = W;
  const root = document.getElementById("st");
  const h = new URLSearchParams(location.hash.slice(1));
  const id = h.get("id"), key = h.get("key");
  let timer;

  const STAGES = [
    ["paid", "Payment confirmed", "पेमेंट पक्का"],
    ["writing", "Writing your story", "आपकी कहानी लिखी जा रही है"],
    ["filming", "Filming the scenes", "सीन बन रहे हैं"],
    ["review", "Final check by our team", "हमारी टीम की आख़िरी जाँच"],
    ["delivered", "Your film is ready", "आपकी फ़िल्म तैयार है"],
  ];
  const ORDER = { draft: -1, paid: 0, writing: 1, filming: 2, review: 3, assembling: 3, ready: 3, delivered: 4, failed: 1 };

  async function load() {
    clearTimeout(timer);
    if (!id || !key) return root.replaceChildren(el("h2", {}, tr("This link is incomplete", "यह लिंक अधूरा है")), el("p", { class: "hint" }, tr("Open the private link from your order or WhatsApp.", "ऑर्डर या WhatsApp वाला प्राइवेट लिंक खोलें।")));
    let m;
    try { m = (await W.api(`movie?id=${encodeURIComponent(id)}&key=${encodeURIComponent(key)}`)).movie; }
    catch (e) { root.replaceChildren(el("div", { class: "notice bad" }, e.message)); timer = setTimeout(load, 30000); return; }
    draw(m);
    if (m.status !== "delivered" && m.status !== "draft") timer = setTimeout(load, m.status === "review" ? 60000 : 15000);
  }

  function draw(m) {
    const n = ORDER[m.status];
    const names = `${m.names.bride} & ${m.names.groom}`;
    const link = location.href;
    const parts = [
      el("span", { class: "eyebrow" }, tr("Our Shaadi Movie", "हमारी शादी की फ़िल्म")),
      el("h1", {}, m.title || names),
      m.tagline ? el("p", { class: "hint" }, m.tagline) : null,
    ];
    if (m.status === "draft") {
      parts.push(el("div", { class: "notice" }, tr("We haven't received payment for this film yet. If money was taken, it will show up here within a few minutes.", "इस फ़िल्म का पेमेंट अभी नहीं मिला। पैसा कटा है तो कुछ मिनट में यहाँ दिखेगा।")),
        el("a", { class: "btn gold block", href: `${Wedding.MOVIE_BASE}/#order` }, tr("Go back to payment", "पेमेंट पर वापस जाएँ")));
      return root.replaceChildren(...parts);
    }
    if (m.status === "delivered" && m.final) {
      parts.push(el("video", { src: m.final, controls: true, playsinline: true, preload: "metadata" }),
        el("div", { class: "stack" },
          el("button", { class: "btn wa block", type: "button", onclick: share }, tr("Share on WhatsApp", "WhatsApp पर भेजें")),
          el("a", { class: "btn gold block", href: m.final, download: "our-shaadi-movie.mp4", target: "_blank", rel: "noopener" }, tr("Download the film", "फ़िल्म डाउनलोड करें"))),
        el("p", { class: "hint small", style: "margin-top:14px" }, tr("Made with AI from your photos and story, and checked by our team. Please download it: your film and photos are deleted after 30 days.", "आपकी फ़ोटो और कहानी से AI द्वारा बनी, हमारी टीम द्वारा जाँची गई। कृपया डाउनलोड कर लें: 30 दिन बाद फ़िल्म और फ़ोटो मिट जाएँगी।")));
      W.track("movie_watch");
      return root.replaceChildren(...parts);
    }
    parts.push(el("ol", { class: "stages" }, STAGES.map(([s, en, hi], i) => el("li", { class: i < n || (i === n && s === "delivered") ? "done" : i === n ? "now" : "" },
      el("i", {}, i < n ? "✓" : String(i + 1)),
      el("span", {}, tr(en, hi), s === "filming" && m.progress.shots ? ` · ${m.progress.clips}/${m.progress.shots}` : "")))));
    if (m.status === "failed") parts.push(el("div", { class: "notice bad" }, tr("Something went wrong while writing your film. Our team has been alerted and will fix it, or refund you in full.", "फ़िल्म बनाते समय दिक्कत आई। हमारी टीम इसे ठीक करेगी, या पूरा पैसा लौटाएगी।")));
    if (m.peek.length) parts.push(el("p", { class: "label" }, tr("A sneak peek", "एक झलक")), el("div", { class: `peek${m.format === "wide" ? " wide" : ""}` }, m.peek.map((u) => el("img", { src: u, alt: "", loading: "lazy" }))));
    parts.push(el("p", { class: "hint small" }, tr("Keep this page's link: it's private to you. We'll also send the film to your WhatsApp. Most films are ready within 48 hours.", "इस पेज का लिंक संभाल कर रखें, यह सिर्फ़ आपका है। फ़िल्म आपके WhatsApp पर भी भेजेंगे। ज़्यादातर फ़िल्में 48 घंटे में तैयार।")),
      el("button", { class: "btn ghost dark block", type: "button", onclick: () => W.copy(link).then(() => W.toast(tr("Link copied", "लिंक कॉपी हुआ"))) }, tr("Copy my private link", "मेरा प्राइवेट लिंक कॉपी करें")));
    root.replaceChildren(...parts);

    async function share() {
      const text = tr(`Our love story, as a movie 🎬 ${names}\nMake yours: https://shaadimovie.com/`, `हमारी प्रेम कहानी, एक फ़िल्म 🎬 ${names}\nअपनी बनाइए: https://shaadimovie.com/`);
      try {
        const blob = await (await fetch(m.final)).blob();
        const r = await W.shareImage(new Blob([blob], { type: "video/mp4" }), "our-shaadi-movie.mp4", text);
        if (r !== "shared" && r !== "cancelled") W.openWhatsApp(text);
      } catch { W.openWhatsApp(text); }
    }
  }

  W.setupLangToggle(load);
  window.addEventListener("hashchange", () => location.reload());
  load();
})();
