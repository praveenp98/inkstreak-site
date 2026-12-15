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
  };
  const PRODUCT = PRODUCTS[document.body.dataset.product] || null;
  // old home-page links (/portraits/?task=background...) go to the page that sells that
  if (PRODUCT && document.body.dataset.product === "portraits") {
    const t = new URLSearchParams(location.search).get("task"), to = { background: "/background/", invite: "/invite-photo/", prewedding: "/prewedding/" }[t];
    if (to) { location.replace(to + location.search); return; }
  }
  const STY = PRODUCT ? PRODUCT.styles : STYLES;
  const SUBJ = PRODUCT ? SUBJECTS.filter((x) => (PRODUCT.subjects || ["couple"]).includes(x[0])) : SUBJECTS.slice(0, 3);

  const state = { photo: null, subject: PRODUCT && !PRODUCT.subjects ? "couple" : (PRODUCT?.subjects?.[0] || "couple"), task: PRODUCT ? PRODUCT.task : "portrait", style: STY[0][0], result: null,
    picks: new Set(PRODUCT?.multi ? STY.slice(0, 6).map((x) => x[0]) : []) };
  if (document.body.dataset.product === "portraits") state.subject = "bride";
  // Links pick the choices: /portraits/?subject=groom&style=festive
  try {
    const q = new URLSearchParams(location.search), pick = (k, list) => { const v = q.get(k); if (list.some((x) => x[0] === v)) state[k] = v; };
    if (!PRODUCT) pick("task", TASKS);
    pick("subject", SUBJ); pick("style", STY);
  } catch {}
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
        onclick: (e) => { state.subject = id; subj.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", String(c === e.currentTarget))); } }, tr(en, hi))));
    if ($("tasks")) tiles($("tasks"), TASKS, "task", ([, en, hi, den, dhi]) => [el("b", {}, tr(en, hi)), el("span", {}, tr(den, dhi))]);
    const look = ([, en, hi, d, g]) => [el("i", { style: `background:linear-gradient(135deg,${g})` }), el("b", {}, tr(en, hi)), el("span", {}, tr(d))];
    if (PRODUCT?.multi) {
      const box = $("styles");
      box.replaceChildren(...STY.map((item) => el("button", { type: "button", class: "tile", "aria-pressed": String(state.picks.has(item[0])),
        onclick: (e) => { const b = e.currentTarget; state.picks.has(item[0]) ? state.picks.delete(item[0]) : state.picks.add(item[0]); b.setAttribute("aria-pressed", String(state.picks.has(item[0]))); goLabel(); } }, ...look(item))));
    } else tiles($("styles"), STY, "style", look);
    goLabel();
  }
  // the button says how many photos (and credits) this will make
  function goLabel() {
    const n = PRODUCT?.multi ? state.picks.size : 1, lab = $("go-label");
    if (!lab) return;
    lab.textContent = PRODUCT?.multi ? tr(`Make ${n} photos (${n} credits)`, `${n} फ़ोटो बनाएँ (${n} क्रेडिट)`) : tr("Generate with AI", "AI से बनाएँ");
    $("go").disabled = Boolean(PRODUCT?.multi && !n) || (cfg && !cfg.features.studio);
  }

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
    line.replaceChildren(W.SM ? tr(`Photo credits on this phone: ${c.studio || 0}`, `इस फ़ोन पर फ़ोटो क्रेडिट: ${c.studio || 0}`) : tr(`Studio credits on this phone: ${c.studio || 0}`, `इस फ़ोन पर स्टूडियो क्रेडिट: ${c.studio || 0}`), " · ",
      el("a", { href: "#", onclick: (e) => { e.preventDefault(); buy(); } }, tr("Get credits", "क्रेडिट लें")));
    // share and earn: once they've bought credits on this phone (the server checks), their own code shows here
    if (W.getPass() && !document.getElementById("studio-share")) { const b = W.shareCard({ kind: "pass", id: W.getPass() }); b.id = "studio-share"; line.after(b); }
    return c;
  }
  async function buy() {
    const r = W.SM
      ? await W.buySheet("studio", tr("Photo credits", "फ़ोटो क्रेडिट"),
        PRODUCT?.multi ? tr("Each credit makes one photo in one place. 6 credits make a full 6-place shoot. Credits never expire.", "हर क्रेडिट से एक जगह की एक फ़ोटो बनती है। 6 क्रेडिट से पूरा 6 जगहों का शूट। क्रेडिट कभी ख़त्म नहीं होते।")
          : tr("Each credit makes one AI photo. They work for portraits, pre-wedding, new backgrounds and invitation photos, and never expire.", "हर क्रेडिट से एक AI फ़ोटो बनती है। पोर्ट्रेट, प्री-वेडिंग, नया बैकग्राउंड और निमंत्रण फ़ोटो, सब में चलते हैं, कभी ख़त्म नहीं होते।"))
      : await W.buySheet("studio", tr("Studio credits", "स्टूडियो क्रेडिट"),
        tr("Each credit makes one AI portrait. Credits never expire.", "हर क्रेडिट से एक AI पोर्ट्रेट बनता है। क्रेडिट कभी ख़त्म नहीं होते।"));
    if (r) { toast(tr("Payment confirmed. Credits added.", "पेमेंट पक्का हुआ। क्रेडिट जुड़ गए।")); await refreshCredits(); }
    return r;
  }

  async function pick(file) {
    try {
      state.photo = await W.shrinkImage(file, 1280, 0.86);
      $("src-img").src = state.photo; $("src-img").hidden = false; $("drop-hint").hidden = true;
      W.track("studio_photo");
      if ($("touch")) touchInit();
    } catch (e) { toast(e.message); }
  }

  async function generate() {
    const btn = $("go");
    if (!state.photo) { toast(tr("Choose a photo first.", "पहले फ़ोटो चुनें।")); $("s-upload").scrollIntoView({ behavior: "smooth" }); return; }
    if (!$("consent").checked) { toast(tr("Please tick the permission box.", "कृपया अनुमति वाला बॉक्स चुनें।")); return; }
    const list = PRODUCT?.multi ? STY.map((x) => x[0]).filter((id) => state.picks.has(id)) : [state.style];
    if (!list.length) { toast(tr("Pick at least one place.", "कम से कम एक जगह चुनें।")); return; }
    let c = await W.credits();
    if (!((c.studio || 0) >= list.length)) {
      if (c.studio > 0 && PRODUCT?.multi) toast(tr(`You have ${c.studio} credits; this needs ${list.length}.`, `आपके पास ${c.studio} क्रेडिट हैं; इसमें ${list.length} लगेंगे।`), 5000);
      if (!(await buy())) return;
      c = await W.credits();
    }
    const todo = list.slice(0, Math.max(1, c.studio || 0));
    let done = 0;
    for (const style of todo) {
      const label = todo.length > 1 ? tr(`Making photo ${done + 1} of ${todo.length}… up to a minute each`, `फ़ोटो ${done + 1} / ${todo.length} बन रही है… हर एक में एक मिनट तक`) : tr("Creating your photo… up to a minute", "फ़ोटो बन रही है… एक मिनट तक");
      if (btn.disabled && btn.querySelector(".spin")) btn.lastChild.textContent = label; else W.busy(btn, true, label);
      try {
        const r = await W.api("studio", { body: { pass: W.getPass(), image: state.photo, task: state.task, style, subject: state.subject, consent: true } });
        state.result = r.image; done++;
        showResult(r, style);
        W.track("studio_generated", { task: state.task, style, product: document.body.dataset.product || "studio" });
      } catch (e) {
        W.busy(btn, false);
        if (e.data?.needCredits) { await buy(); break; }
        toast(e.message, 6000);
        if (!e.data?.refunded) break;
      }
    }
    W.busy(btn, false); goLabel(); refreshCredits();
  }

  function showResult(r, style) {
    $("after").src = r.image; $("before").src = state.photo;
    const sync = () => { $("ba-before").style.width = $("ba-range").value + "%"; $("before").style.height = $("after").clientHeight + "px"; $("before").style.width = $("after").clientWidth + "px"; };
    $("after").onload = sync; $("ba-range").oninput = sync; window.addEventListener("resize", sync);
    const by = r.provider === "gemini" ? "Google Gemini" : r.provider === "openai" ? "OpenAI" : "an AI image model";
    $("result-label").textContent = tr(`AI-generated with ${by}. Slide to compare with your original.`, `${by} से AI द्वारा बनाया गया। असली फ़ोटो से तुलना के लिए स्लाइड करें।`);
    $("result").hidden = false;
    const gal = $("gallery");
    if (gal) {
      const name = STY.find((x) => x[0] === style);
      const t = el("button", { type: "button", class: "gal-i", "aria-label": name ? tr(name[1], name[2]) : "" }, el("img", { src: r.image, alt: "" }), name ? el("span", {}, tr(name[1], name[2])) : null);
      t.addEventListener("click", () => { state.result = r.image; $("after").src = r.image; gal.querySelectorAll(".gal-i").forEach((x) => x.classList.toggle("on", x === t)); });
      gal.querySelectorAll(".gal-i").forEach((x) => x.classList.remove("on")); t.classList.add("on");
      gal.append(t); gal.hidden = gal.children.length < 2;
    }
    if (W.SM && !$("fup")) { const u = W.filmUpsell(document.body.dataset.product || "portraits"); if (u) { u.id = "fup"; $("result").append(u); } }
    $("result").scrollIntoView({ behavior: "smooth" });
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
    $("file").addEventListener("change", (e) => e.target.files[0] && pick(e.target.files[0]));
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
  drawPickers();
  wire();
  showStatus();
})();
