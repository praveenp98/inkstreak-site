/* Inkstreak Create: pick a card, fill names, preview, download or send on WhatsApp. */
(function () {
  const W = window.Wedding, Cards = window.Cards, $ = (id) => document.getElementById(id);
  const SAVE = "ink-create-draft";
  const saved = (() => { try { return JSON.parse(localStorage.getItem(SAVE) || "{}"); } catch { return {}; } })();

  const state = {
    type: null, style: "traditional", lang: "en", format: "card",
    bride: saved.bride || "", groom: saved.groom || "", date: saved.date || "", time: saved.time || "",
    venue: saved.venue || "", from: saved.from || "", years: "",
    title: "", kicker: "", message: "", blessing: "none",
    photoImg: null, photoShape: "circle", watermark: true,
  };
  const lineIndex = { title: 0, kicker: 0, message: 0 };
  let cfg = null;

  // ---------- step 1: types ----------
  function drawTypes() {
    const box = $("types");
    box.replaceChildren(...Cards.TYPES.map((t) => W.el("button", { class: "type", type: "button", onclick: () => openEditor(t.id) },
      W.el("span", { class: "ic", "aria-hidden": "true" }, t.icon),
      W.el("b", {}, W.tr(t.en, t.hi)),
      W.el("span", {}, W.uiLang() === "en" ? t.hi : t.en))));
  }

  // ---------- step 2: editor ----------
  function openEditor(typeId, fromUrl = false) {
    const t = Cards.TYPES.find((x) => x.id === typeId);
    if (!t) return;
    state.type = t.id;
    if (!fromUrl || !new URLSearchParams(location.search).get("format")) state.format = t.format;
    Object.keys(lineIndex).forEach((k) => (lineIndex[k] = 0));
    refreshLines();
    $("picker").hidden = true; $("editor").hidden = false; $("foot").hidden = true;
    $("type-title").textContent = W.tr(t.en, t.hi);
    const u = new URL(location.href); u.searchParams.set("type", t.id); history.replaceState(null, "", u);
    syncFields(); drawFormats(); drawStyles(); render(); window.scrollTo(0, 0);
    W.track("create_type", { type: t.id });
  }

  function closeEditor() {
    $("picker").hidden = false; $("editor").hidden = true; $("foot").hidden = false;
    const u = new URL(location.href); u.searchParams.delete("type"); history.replaceState(null, "", u);
  }

  function layoutOf() { return (Cards.TYPES.find((t) => t.id === state.type) || {}).layout; }

  function refreshLines() {
    for (const slot of ["title", "kicker", "message"]) {
      const opts = Cards.options(state.type, slot, state.lang, state);
      state[slot] = opts.length ? opts[lineIndex[slot] % opts.length] : "";
    }
    ["title", "kicker", "message"].forEach((k) => ($(k).value = state[k]));
  }

  function syncFields() {
    const layout = layoutOf();
    $("f-kicker").hidden = layout !== "couple";
    $("f-time").hidden = layout !== "couple";
    $("f-venue").hidden = layout !== "couple";
    $("f-years").hidden = state.type !== "anniversary";
    $("row-date").hidden = ["mubarak", "congrats", "anniversary", "thankyou"].includes(state.type);
    const greeting = layout === "greeting";
    $("l-bride").textContent = greeting ? W.tr("First name", "पहला नाम") : W.tr("Bride's name", "दुल्हन का नाम");
    $("l-groom").textContent = greeting ? W.tr("Second name", "दूसरा नाम") : W.tr("Groom's name", "दूल्हे का नाम");
    $("l-from").textContent = state.type === "family" ? W.tr("Family name (e.g. Sharma)", "परिवार का नाम (जैसे शर्मा)") : W.tr("From (optional)", "किसकी ओर से (वैकल्पिक)");
    for (const k of ["bride", "groom", "date", "time", "venue", "from", "years"]) $(k).value = state[k] || "";
    $("lang").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === state.lang)));
  }

  function drawStyles() {
    $("styles").replaceChildren(...Object.entries(Cards.STYLES).map(([id, st]) => W.el("button", {
      class: "sw", type: "button", "aria-pressed": String(state.style === id),
      onclick: () => { state.style = id; drawStyles(); render(); W.track("create_style", { style: id }); },
    }, Object.assign(W.el("i"), { style: `background:linear-gradient(160deg,${st.bg[0]},${st.bg[1]});--a:${st.accent}` }), W.tr(st.en, st.hi))));
  }

  function drawFormats() {
    $("format").replaceChildren(...Object.entries(Cards.FORMATS).map(([id, f]) => W.el("button", {
      type: "button", "aria-pressed": String(state.format === id),
      onclick: () => { state.format = id; drawFormats(); render(); },
    }, W.tr(f.en, f.hi))));
  }

  function drawBlessings() {
    $("blessing").replaceChildren(...Object.entries(Cards.BLESSINGS).map(([id, b]) => W.el("option", { value: id, selected: state.blessing === id }, (W.tr(b.en, b.hi)) + (b.text && b.text !== b.en ? `  ·  ${b.text}` : ""))));
  }

  // ---------- rendering ----------
  let renderTimer, renderSeq = 0;
  function render() {
    clearTimeout(renderTimer);
    renderTimer = setTimeout(async () => {
      const seq = ++renderSeq;
      $("pv-loading").hidden = false;
      const off = document.createElement("canvas");
      await Cards.render(off, { ...state, watermark: true });
      if (seq !== renderSeq) return;
      const c = $("card"); c.width = off.width; c.height = off.height;
      c.getContext("2d").drawImage(off, 0, 0);
      $("pv-loading").hidden = true;
      localStorage.setItem(SAVE, JSON.stringify({ bride: state.bride, groom: state.groom, date: state.date, time: state.time, venue: state.venue, from: state.from }));
    }, 120);
  }

  async function finalCanvas(watermark) {
    const c = document.createElement("canvas");
    await Cards.render(c, { ...state, watermark });
    return c;
  }

  function fileName(ext) {
    const names = [state.bride, state.groom].filter(Boolean).join("-").replace(/[^\p{L}\p{N}-]+/gu, "").slice(0, 40);
    return `inkstreak-${state.type}${names ? "-" + names : ""}.${ext}`;
  }

  // ---------- free downloads per day (on this phone) ----------
  function freeUsed() {
    try { const d = JSON.parse(localStorage.getItem("ink-create-free") || "{}"); return d.day === new Date().toDateString() ? d.n : 0; } catch { return 0; }
  }
  function countFree() { localStorage.setItem("ink-create-free", JSON.stringify({ day: new Date().toDateString(), n: freeUsed() + 1 })); }

  function shareText() {
    const names = [state.bride, state.groom].filter(Boolean).join(" & ");
    const lead = names ? `${names} 💐` : "";
    const tail = W.shareMessage("create", state.lang, `${W.SITE}${W.PATHS.create.replace(/^\/movie/, "")}?type=${state.type}`);
    return [lead, tail].filter(Boolean).join("\n\n");
  }

  async function doFree(action, btn) {
    if (freeUsed() >= (cfg?.freeCreatesPerDay || 10)) {
      W.sheet(W.tr("You've made a lot of cards today!", "आज आपने बहुत कार्ड बना लिए!"),
        W.el("p", {}, W.tr(`Free cards are limited to ${cfg?.freeCreatesPerDay || 10} a day on each phone. Premium downloads have no watermark and no daily limit.`, `हर फ़ोन पर रोज़ ${cfg?.freeCreatesPerDay || 10} मुफ़्त कार्ड। प्रीमियम डाउनलोड में कोई निशान और कोई सीमा नहीं।`)),
        W.el("button", { class: "btn gold block", onclick: (e) => { e.target.closest(".sheet-bg").remove(); premium(); } }, W.tr("See premium packs", "प्रीमियम पैक देखें")));
      return;
    }
    W.busy(btn, true);
    try {
      const canvas = await finalCanvas(true);
      const blob = await Cards.toBlob(canvas, "image/jpeg", 0.92);
      countFree();
      if (action === "share") { const r = await W.shareImage(blob, fileName("jpg"), shareText()); W.track("create_share", { type: state.type, style: state.style, lang: state.lang, result: r }); }
      else { W.download(blob, fileName("jpg")); W.toast(W.tr("Saved to your downloads", "डाउनलोड हो गया")); W.track("create_download", { type: state.type, style: state.style, lang: state.lang, format: state.format, premium: false }); }
    } catch (e) { W.toast(e.message || W.tr("Couldn't make the picture. Try again.", "फ़ोटो नहीं बनी। फिर कोशिश करें।")); }
    finally { W.busy(btn, false); }
  }

  async function updateCreditLine() {
    if (!W.getPass()) return;
    const c = await W.credits();
    $("credit-line").replaceChildren(c.create > 0 ? W.el("div", { class: "notice ok" }, W.tr(`★ You have ${c.create} premium downloads left.`, `★ आपके पास ${c.create} प्रीमियम डाउनलोड बाकी हैं।`)) : "");
    // share and earn: once they've bought on this phone (the server checks), their own code shows here
    if (!document.getElementById("create-share")) { const b = W.shareCard({ kind: "pass", id: W.getPass() }); b.id = "create-share"; $("credit-line").after(b); }
    return c;
  }

  /// Premium = high-quality PNG with no watermark. A credit is used on our server before the
  /// clean image is made, and only after a verified payment added credits.
  async function premium() {
    const btn = $("premium");
    W.busy(btn, true);
    try {
      let c = W.getPass() ? await W.credits() : { create: 0 };
      if (!c.create) {
        W.busy(btn, false);
        const r = await W.buySheet("create", W.tr("Premium downloads", "प्रीमियम डाउनलोड"), W.tr("High-quality PNG, no Inkstreak watermark, no daily limit. Works for every card type.", "हाई-क्वालिटी PNG, कोई निशान नहीं, कोई रोज़ की सीमा नहीं। हर कार्ड पर।"));
        if (!r) return;
        W.toast(W.tr("Payment confirmed. Premium downloads added!", "पेमेंट हो गया। प्रीमियम डाउनलोड जुड़ गए!"));
        W.busy(btn, true);
      }
      await W.api("pass", { body: { pass: W.getPass(), kind: "create" } });
      const canvas = await finalCanvas(false);
      const blob = await Cards.toBlob(canvas, "image/png");
      W.download(blob, fileName("png"));
      W.track("create_download", { type: state.type, style: state.style, lang: state.lang, format: state.format, premium: true });
      W.sheet(W.tr("Downloaded without watermark", "बिना निशान के डाउनलोड हो गया"),
        W.el("p", {}, W.tr("It's in your downloads. Send it now:", "डाउनलोड में है। अभी भेजिए:")),
        W.el("button", { class: "btn wa block", onclick: () => W.shareImage(blob, fileName("png"), shareText()) }, W.tr("Send on WhatsApp", "WhatsApp पर भेजें")),
        W.filmUpsell?.("cards"));
      updateCreditLine();
    } catch (e) {
      if (e.status === 402) W.toast(W.tr("No premium downloads left.", "प्रीमियम डाउनलोड ख़त्म हो गए।"));
      else if (e && !e.cancelled) W.toast(e.message);
    } finally { W.busy(btn, false); }
  }

  // ---------- AI writing ----------
  async function aiWrite() {
    if (!cfg?.features?.aiText) {
      W.toast(W.tr("AI writing opens soon. Tap ‘Another line’ for ready-made lines.", "AI लेखन जल्द आएगा। ‘दूसरी लाइन’ दबाकर तैयार लाइनें देखें।"), 4200);
      return;
    }
    const tone = W.el("select", { id: "ai-tone" }, ["warm", "traditional", "royal", "modern", "fun", "formal"].map((t) => W.el("option", { value: t }, t[0].toUpperCase() + t.slice(1))));
    const trad = W.el("select", { id: "ai-trad" }, [["", W.tr("No preference", "कोई नहीं")], ["Hindu", "Hindu"], ["Muslim (Nikah)", "Muslim / Nikah"], ["Sikh (Anand Karaj)", "Sikh / Anand Karaj"], ["Christian", "Christian"], ["Jain", "Jain"], ["South Indian", "South Indian"], ["Punjabi", "Punjabi"], ["Bengali", "Bengali"], ["Marathi", "Marathi"]].map(([v, l]) => W.el("option", { value: v }, l)));
    const extra = W.el("input", { type: "text", maxlength: "200", placeholder: W.tr("Anything to include? (optional)", "कुछ ख़ास जोड़ना है? (वैकल्पिक)") });
    const out = W.el("div", { style: "margin-top:12px" });
    const go = W.el("button", { class: "btn block", type: "button" }, W.tr("Write 3 options", "3 विकल्प लिखें"));
    const s = W.sheet(W.tr("Write with AI", "AI से लिखवाएँ"),
      W.el("p", { class: "muted small" }, W.tr("Uses the names and details you typed. You can edit the words after.", "आपके भरे नाम और जानकारी से लिखेगा। बाद में बदल सकते हैं।")),
      W.el("div", { class: "grid2" }, W.el("label", { class: "field" }, W.el("span", {}, W.tr("Tone", "अंदाज़")), tone), W.el("label", { class: "field" }, W.el("span", {}, W.tr("Tradition", "परंपरा")), trad)),
      W.el("label", { class: "field" }, extra), go, out);
    go.addEventListener("click", async () => {
      W.busy(go, true, W.tr("Writing…", "लिख रहे हैं…"));
      out.replaceChildren();
      try {
        const t = Cards.TYPES.find((x) => x.id === state.type);
        const r = await W.api("text", { body: { kind: t.en, lang: state.lang, tone: tone.value, tradition: trad.value, bride: state.bride, groom: state.groom, date: W.formatDate(state.date, "en"), venue: state.venue, from: state.from, extra: extra.value } });
        W.track("create_ai_text", { type: state.type, lang: state.lang });
        out.replaceChildren(...r.options.map((o) => W.el("button", { class: "ai-opt", type: "button", onclick: () => {
          state.title = o.headline || state.title; state.message = o.message || state.message;
          $("title").value = state.title; $("message").value = state.message;
          s.close(); render();
        } }, W.el("b", {}, o.headline), W.el("span", {}, o.message))),
        W.el("p", { class: "muted small" }, W.tr("Written by AI. Please check names and dates before sending.", "AI ने लिखा है। भेजने से पहले नाम और तारीख़ जाँच लें।")));
      } catch (e) { out.replaceChildren(W.el("div", { class: "notice bad" }, e.message)); }
      finally { W.busy(go, false); }
    });
  }

  // ---------- photo ----------
  async function setPhoto(src) {
    try {
      state.photoImg = await W.loadImage(src);
      $("shape").hidden = false; $("photo-remove").hidden = false;
      render();
    } catch { W.toast(W.tr("That photo couldn't be opened.", "यह फ़ोटो नहीं खुली।")); }
  }

  // ---------- wiring ----------
  function bind() {
    for (const k of ["bride", "groom", "date", "time", "venue", "from", "years"]) {
      $(k).addEventListener("input", () => {
        state[k] = $(k).value;
        // lines that use names/years/family fill in again unless the person edited them
        if (["bride", "groom", "years", "from"].includes(k)) {
          for (const slot of ["title", "kicker", "message"]) {
            const opts = Cards.options(state.type, slot, state.lang, state);
            if (opts.length && $(slot).dataset.edited !== "1") { state[slot] = opts[lineIndex[slot] % opts.length]; $(slot).value = state[slot]; }
          }
        }
        render();
      });
    }
    for (const k of ["title", "kicker", "message"]) $(k).addEventListener("input", () => { state[k] = $(k).value; $(k).dataset.edited = "1"; render(); });
    $("blessing").addEventListener("change", () => { state.blessing = $("blessing").value; render(); });
    $("lang").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      state.lang = b.dataset.v;
      ["title", "kicker", "message"].forEach((k) => delete $(k).dataset.edited);
      syncFields(); refreshLines(); render();
      W.track("create_lang", { lang: state.lang });
    });
    $("shape").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      state.photoShape = b.dataset.v;
      $("shape").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      render();
    });
    $("next-line").addEventListener("click", () => {
      for (const k of Object.keys(lineIndex)) { lineIndex[k]++; delete $(k).dataset.edited; }
      refreshLines(); render();
    });
    $("ai-write").addEventListener("click", aiWrite);
    $("photo").addEventListener("change", async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try { await setPhoto(await W.shrinkImage(f, 1200)); W.track("create_photo"); } catch (err) { W.toast(err.message); }
      e.target.value = "";
    });
    $("photo-remove").addEventListener("click", () => { state.photoImg = null; $("shape").hidden = true; $("photo-remove").hidden = true; render(); });
    $("change-type").addEventListener("click", closeEditor);
    $("download").addEventListener("click", (e) => doFree("download", e.currentTarget));
    $("share").addEventListener("click", (e) => doFree("share", e.currentTarget));
    $("premium").addEventListener("click", premium);
  }

  async function init() {
    W.setupLangToggle(() => { drawTypes(); drawStyles(); drawFormats(); drawBlessings(); if (state.type) { syncFields(); $("type-title").textContent = W.tr(Cards.TYPES.find((t) => t.id === state.type).en, Cards.TYPES.find((t) => t.id === state.type).hi); } });
    if (Cards.LANGS.includes(W.uiLang())) state.lang = W.uiLang(); // the card starts in the language the page is in
    drawTypes(); drawBlessings(); bind();
    const q = new URLSearchParams(location.search);
    if (Cards.STYLES[q.get("style")]) state.style = q.get("style");
    if (Cards.LANGS.includes(q.get("lang")) || q.get("lang") === "hinglish") state.lang = q.get("lang");
    if (Cards.FORMATS[q.get("format")]) state.format = q.get("format");
    if (q.get("photo") === "studio") { const p = sessionStorage.getItem("ink-studio-photo"); if (p) setPhoto(p); }
    if (q.get("type")) openEditor(q.get("type"), true);
    W.track("create_open", { type: q.get("type") || "" });
    cfg = await W.config();
    const c = await updateCreditLine();
    const p = cfg?.prices?.create_10?.rupees;
    if (p) $("premium").title = W.tr(`From ₹${p} for 10`, `₹${p} में 10`);
    if (c && c.create > 0) $("premium").querySelector("span").textContent = W.tr(`No mark (${c.create})`, `बिना निशान (${c.create})`);
  }
  init();
})();
