/* Inkstreak Studio: upload a photo, choose a transformation and a style, generate with a real AI provider.
   The AI call only happens on the server (keys never reach the browser). A free canvas filter is clearly labelled "not AI". */
(function () {
  const W = window.Wedding;
  const { el, tr, toast } = W;
  const $ = (id) => document.getElementById(id);

  const SUBJECTS = [
    ["bride", "Bride", "दुल्हन"], ["groom", "Groom", "दूल्हा"], ["couple", "Couple", "जोड़ा"],
  ];
  const TASKS = [
    ["portrait", "Wedding portrait", "वेडिंग पोर्ट्रेट", "Pro lighting and framing", "प्रोफ़ेशनल रोशनी और फ़्रेमिंग"],
    ["background", "New background", "नया बैकग्राउंड", "Keep you, change the setting", "आप वही, जगह नई"],
    ["enhance", "Enhance", "निखारें", "Better light, colour, clarity", "बेहतर रोशनी, रंग, साफ़ी"],
    ["invite", "Invitation photo", "निमंत्रण फ़ोटो", "Space at the top for text", "ऊपर टेक्स्ट की जगह"],
  ];
  const STYLES = [
    ["royal", "Royal", "शाही", "Palace arches, gold light", "#86202F,#C9A24D"],
    ["bridal", "Traditional bridal", "पारंपरिक दुल्हन", "Red and gold, soft florals", "#B3202A,#E9B949"],
    ["luxury", "Modern luxury", "मॉडर्न लग्ज़री", "Ivory, champagne, clean", "#F4EADB,#CDB58A"],
    ["cinematic", "Cinematic couple", "सिनेमैटिक", "Golden hour, film colour", "#2B2F44,#E3A35B"],
    ["studio", "Studio portrait", "स्टूडियो", "Seamless backdrop, crisp", "#6F6A66,#D9D3CC"],
    ["festive", "Festive", "उत्सव", "Fairy lights and diyas", "#5A1A0F,#F6B23C"],
  ];

  const state = { photo: null, subject: "couple", task: "portrait", style: "royal", result: null };
  // Links from the home page pick the choices: /portraits/?task=background&subject=bride&style=cinematic
  try {
    const q = new URLSearchParams(location.search), pick = (k, list) => { const v = q.get(k); if (list.some((x) => x[0] === v)) state[k] = v; };
    pick("task", TASKS); pick("subject", SUBJECTS); pick("style", STYLES);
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
    subj.replaceChildren(el("span", { class: "small muted", style: "align-self:center" }, tr("Who's in it?", "फ़ोटो में कौन?")),
      ...SUBJECTS.map(([id, en, hi]) => el("button", { type: "button", class: "chip", "aria-pressed": String(state.subject === id),
        onclick: (e) => { state.subject = id; subj.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", String(c === e.currentTarget))); } }, tr(en, hi))));
    tiles($("tasks"), TASKS, "task", ([, en, hi, den, dhi]) => [el("b", {}, tr(en, hi)), el("span", {}, tr(den, dhi))]);
    tiles($("styles"), STYLES, "style", ([, en, hi, d, g]) => [el("i", { style: `background:linear-gradient(135deg,${g})` }), el("b", {}, tr(en, hi)), el("span", {}, tr(d))]);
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
    line.replaceChildren(tr(`Studio credits on this phone: ${c.studio || 0}`, `इस फ़ोन पर स्टूडियो क्रेडिट: ${c.studio || 0}`), " · ",
      el("a", { href: "#", onclick: (e) => { e.preventDefault(); buy(); } }, tr("Get credits", "क्रेडिट लें")));
    // share and earn: once they've bought credits on this phone (the server checks), their own code shows here
    if (W.getPass() && !document.getElementById("studio-share")) { const b = W.shareCard({ kind: "pass", id: W.getPass() }); b.id = "studio-share"; line.after(b); }
    return c;
  }
  async function buy() {
    const r = await W.buySheet("studio", tr("Studio credits", "स्टूडियो क्रेडिट"),
      tr("Each credit makes one AI portrait. Credits never expire.", "हर क्रेडिट से एक AI पोर्ट्रेट बनता है। क्रेडिट कभी ख़त्म नहीं होते।"));
    if (r) { toast(tr("Payment confirmed. Credits added.", "पेमेंट पक्का हुआ। क्रेडिट जुड़ गए।")); await refreshCredits(); }
    return r;
  }

  async function pick(file) {
    try {
      state.photo = await W.shrinkImage(file, 1280, 0.86);
      $("src-img").src = state.photo; $("src-img").hidden = false; $("drop-hint").hidden = true;
      W.track("studio_photo");
      touchInit();
    } catch (e) { toast(e.message); }
  }

  async function generate() {
    const btn = $("go");
    if (!state.photo) { toast(tr("Choose a photo first.", "पहले फ़ोटो चुनें।")); $("s-upload").scrollIntoView({ behavior: "smooth" }); return; }
    if (!$("consent").checked) { toast(tr("Please tick the permission box.", "कृपया अनुमति वाला बॉक्स चुनें।")); return; }
    const c = await W.credits();
    if (!(c.studio > 0)) { if (!(await buy())) return; }
    W.busy(btn, true, tr("Creating your portrait… up to a minute", "पोर्ट्रेट बन रहा है… एक मिनट तक"));
    try {
      const r = await W.api("studio", { body: { pass: W.getPass(), image: state.photo, task: state.task, style: state.style, subject: state.subject, consent: true } });
      state.result = r.image;
      showResult(r);
      W.track("studio_generated", { task: state.task, style: state.style });
    } catch (e) {
      if (e.data?.needCredits) { await buy(); }
      else toast(e.message, 6000);
    } finally { W.busy(btn, false); refreshCredits(); }
  }

  function showResult(r) {
    $("after").src = r.image; $("before").src = state.photo;
    const sync = () => { $("ba-before").style.width = $("ba-range").value + "%"; $("before").style.height = $("after").clientHeight + "px"; $("before").style.width = $("after").clientWidth + "px"; };
    $("after").onload = sync; $("ba-range").oninput = sync; window.addEventListener("resize", sync);
    const by = r.provider === "gemini" ? "Google Gemini" : r.provider === "openai" ? "OpenAI" : "an AI image model";
    $("result-label").textContent = tr(`AI-generated with ${by}. Slide to compare with your original.`, `${by} से AI द्वारा बनाया गया। असली फ़ोटो से तुलना के लिए स्लाइड करें।`);
    $("result").hidden = false;
    $("result").scrollIntoView({ behavior: "smooth" });
  }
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
    $("r-dl").addEventListener("click", async () => { W.download(await dataToBlob(state.result), "inkstreak-studio-portrait.jpg"); W.track("studio_download"); });
    $("r-share").addEventListener("click", async () => { await W.shareImage(await dataToBlob(state.result), "inkstreak-studio-portrait.jpg", msg()); W.track("studio_share"); });
    $("r-card").addEventListener("click", () => toCard(state.result));
    ["t-b", "t-c", "t-s", "t-w", "t-frame"].forEach((id) => $(id).addEventListener("input", drawTouch));
    $("t-dl").addEventListener("click", async () => { W.download(await dataToBlob(touchUrl()), "inkstreak-touchup.jpg"); W.track("studio_touchup_download"); });
    $("t-share").addEventListener("click", async () => { await W.shareImage(await dataToBlob(touchUrl()), "inkstreak-touchup.jpg", msg()); });
    $("t-card").addEventListener("click", () => toCard(touchUrl()));
  }

  W.setupLangToggle(() => { drawPickers(); refreshCredits(); showStatus(); });
  drawPickers();
  wire();
  showStatus();
})();
