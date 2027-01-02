/* Shaadi Movie: photos-first onboarding, the free Pehli Jhalak (First Look), the story, and the order.
   Order of screens: who → photos → tradition → styles → names → email → Pehli Jhalak → story → extras → film.
   Rules this page keeps:
   - Photos stay on this phone (in the draft) until the visitor asks for the free First Look or orders.
   - Exactly one AI picture before payment, the Pehli Jhalak, made only after the email is saved AND a
     look is picked AND the visitor taps the button. The server enforces the same (movie-poster route).
   - The teaser card is drawn on this phone (canvas), costs nothing, and is the only free picture for anyone who
     skips the email or has used their First Look.
   - Style and tier samples are premade files listed in /movie/samples/manifest.json. Until a file is listed,
     its card says a sample is coming; nothing is invented.
   Every line comes in English, Hinglish (Hindi in Roman letters) and Hindi. */
(function () {
  const W = window.Wedding;
  const { el, toast } = W;
  // ---------- test switch ----------
  // Each visitor is put in one group of the running test, once, and stays in it on this phone. The group goes with
  // every First Look and order (source tag "v"), so the admin "Where from" page shows each group's results.
  // Running test "half1": group a is offered "pay half now, the rest after you watch"; group b sees one payment only.
  const TEST = "half1";
  const testGroup = (() => {
    try {
      const t = JSON.parse(localStorage.getItem("sm-test") || "null");
      if (t?.name === TEST && /^[ab]$/.test(t.group)) return t.group;
      const forced = new URLSearchParams(location.search).get("tg"); // ?tg=a or ?tg=b, for checking each group
      const group = /^[ab]$/.test(forced || "") ? forced : Math.random() < 0.5 ? "a" : "b";
      localStorage.setItem("sm-test", JSON.stringify({ name: TEST, group, at: Date.now() }));
      return group;
    } catch { return "a"; }
  })();
  const baseSource = W.source;
  W.source = () => { let who = ""; try { who = state.picks.who || ""; } catch {} return { ...baseSource(), v: `${TEST}-${testGroup}`, ...(who ? { who } : {}) }; };
  // The same page makes two films: wedding films (shaadimovie.com/) and anniversary films (/anniversary/, whose
  // page sets <html data-kind="anniversary">): a married couple's years together, usually a gift from their children.
  const ANNIV = document.documentElement.dataset.kind === "anniversary";
  const K = (wedding, anniv) => (ANNIV ? anniv : wedding);
  const DRAFT = K("ink-movie-draft", "ink-anniv-draft");
  const MINE = "ink-movie-mine";
  // A photographer or planner whose private link (from their approval email) was opened on this phone: my-studio/.
  const signedStudio = () => { try { const s = JSON.parse(localStorage.getItem("sm-studio") || "null"); return s?.code && s?.key ? s : null; } catch { return null; } };
  // A film paid for on this phone (the status page records it once payment is confirmed): a bar under the
  // header leads back to its private page. Never shown before a payment.
  (() => {
    let paid = [];
    try { paid = JSON.parse(localStorage.getItem("ink-movie-paid") || "[]").filter((x) => x && x.id && x.key); } catch {}
    const top = document.querySelector("header.wtop");
    if (!paid.length || !top || signedStudio()) return; // a studio's bar leads to all its films (studioBar)
    const f = paid[0];
    top.append(el("a", { class: "mine-bar", href: `${W.MOVIE_BASE}/status/#id=${encodeURIComponent(f.id)}&key=${encodeURIComponent(f.key)}` },
      el("span", { "aria-hidden": "true" }, "🎬"),
      el("span", { class: "mine-t" }, el("span", { "data-hi": "आपकी फ़िल्म", "data-hg": "Aapki film" }, "Your film"), f.names ? `: ${f.names}` : ""),
      el("span", { class: "mine-go", "aria-hidden": "true" }, "→")));
  })();
  const LK = "ink-movie-ui";
  // The free AI picture's name, in one place so it can be renamed everywhere.
  const JHALAK_NAME = { en: "First Look", hg: "Pehli Jhalak", hi: "पहली झलक", mr: "पहिली झलक", bn: "প্রথম ঝলক", ta: "முதல் பார்வை" };
  const SITE_LINK = "shaadimovie.com";
  // The film looks. Only those in LOOK_KEYS are offered; realistic is hidden until its likeness is good enough
  // (add "realistic" back to LOOK_KEYS to offer it again). With one look, the step only picks the film's feel.
  const ALL_LOOKS = [
    ["realistic", "🎬", "Realistic", "असली जैसी", "Asli jaisi", "Like a big wedding music video", "शादी के बड़े म्यूज़िक वीडियो जैसी", "Shaadi ke bade music video jaisi"],
    ["animated", "🧸", "3D animated", "3D एनिमेशन", "3D animation", "Like a family animated movie", "एनिमेटेड फ़िल्म जैसी", "Animated movie jaisi"],
  ];
  const LOOK_KEYS = ["animated"];
  const LOOKS = ALL_LOOKS.filter((l) => LOOK_KEYS.includes(l[0]));
  const ONE_LOOK = LOOKS.length === 1;
  let cfg = { prices: {}, features: {} };
  let samples = { hero: false, styles: [], tiers: [], inputs: [] };

  // ---------- language: "en" | "hg" (Hinglish) | "hi" ----------
  // Wedding films also come in Marathi, Bengali and Tamil (site, film words and voices); the anniversary film stays in three.
  const REG = [["mr", "मराठी"], ["bn", "বাংলা"], ["ta", "தமிழ்"]];
  const LANGS = [["en", "English"], ["hg", "Hinglish"], ["hi", "हिंदी"], ...REG];
  const isReg = (l) => REG.some(([k]) => k === l);
  // State pages for ads: shaadimovie.com/movie/?s=wb opens in that state's language with its wedding tradition picked.
  const STATES = { pb: ["hg", "Punjabi"], dl: ["hg", ""], up: ["hi", "Bihari/UP"], mh: ["mr", "Marathi"], wb: ["bn", "Bengali"], tn: ["ta", "Tamil"] };
  const STATE = ANNIV ? null : STATES[(new URLSearchParams(location.search).get("s") || "").toLowerCase()] || null;
  function firstLang() {
    const ok = (l) => ["en", "hg", "hi"].includes(l) || isReg(l);
    const q = new URLSearchParams(location.search).get("l") || (STATE && STATE[0]);
    if (ok(q)) { localStorage.setItem(LK, q); return q; }
    const saved = localStorage.getItem(LK);
    if (ok(saved)) return saved;
    const langs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""];
    return langs.some((l) => /^(hi|mr)\b/i.test(l)) ? "hg" : "en";
  }
  let cur = firstLang();
  try { localStorage.setItem("ink-wedding-ui", cur === "hi" || isReg(cur) ? cur : "en"); if (isReg(cur)) localStorage.setItem("ink-ui-native", cur); } catch {}
  const lang = () => cur;
  const T = (en, hi, hg) => (cur === "hi" ? hi || en : cur === "hg" ? hg || en : isReg(cur) ? W.lx(en, cur) || en : en);
  const L = (a) => (Array.isArray(a) ? T(...a) : a);
  const J = () => JHALAK_NAME[cur];
  const filmLang = (l) => (l === "hg" ? "hinglish" : l); // what the scriptwriter calls it

  // ---------- saved draft ----------
  // ?new=1 starts a fresh film (a creator making one for their next couple): only the email and number are kept.
  if (new URLSearchParams(location.search).get("new") === "1") {
    try { const old = JSON.parse(localStorage.getItem(DRAFT) || "{}"); const s = old.picks?.who === "client" ? { picks: { who: "client" }, answers: { forWhom: old.answers?.forWhom, ...(old.answers?.giftFrom ? { giftFrom: old.answers.giftFrom } : {}) }, half: Boolean(old.half) } : {}; // a studio's next couple: still a client's film, still from their studio
      localStorage.setItem(DRAFT, JSON.stringify({ contact: old.contact || { cc: "+91" }, ...s })); localStorage.removeItem(K("ink-movie-extra", "ink-anniv-extra")); } catch {}
    try { const u = new URL(location.href); u.searchParams.delete("new"); history.replaceState(null, "", u); } catch {}
  }
  const state = Object.assign({ answers: {}, picks: {}, notes: {}, photos: {}, crop: {}, minutes: 0.75, format: "vertical", lang: "", contact: { cc: "+91" }, consent: false, jhalak: null },
    JSON.parse(localStorage.getItem(DRAFT) || "{}"));
  state.picks = state.picks || {}; state.notes = state.notes || {}; state.answers = state.answers || {}; state.crop = state.crop || {};
  state.contact = Object.assign({ cc: "+91" }, state.contact);
  delete state.poster; // older drafts
  const A = state.answers;
  if (A.look && !LOOK_KEYS.includes(A.look)) delete A.look; // saved from when other looks were offered
  if (!A.music) A.music = "romantic";
  if (STATE && STATE[1] && !A.region) A.region = STATE[1]; // a state page picks its wedding tradition (they can change it)
  if (!state.lang || !state.langPicked) state.lang = filmLang(cur);
  // Optional extra photos (up to 8 more), kept apart from the draft so a full phone storage never loses the main two.
  const EXTRA = K("ink-movie-extra", "ink-anniv-extra"), MAX_EXTRA = 8;
  // Each is { src, who }: who is "bride" or "groom" when it came from the guided photos, else "".
  let extra = (() => { try { return JSON.parse(localStorage.getItem(EXTRA) || "[]").slice(0, MAX_EXTRA).map((x) => (typeof x === "string" ? { src: x, who: "" } : x)); } catch { return []; } })();
  const saveExtra = () => { try { localStorage.setItem(EXTRA, JSON.stringify(extra)); } catch { try { localStorage.removeItem(EXTRA); } catch {} } };
  /// A short fingerprint of something long (photos, a whole story), to see whether it changed.
  const stamp = (x) => { const s = JSON.stringify(x); let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = (a * 33) ^ c; b = (b * 31) ^ c; } return `${s.length}.${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}`; };
  const save = () => { try { localStorage.setItem(DRAFT, JSON.stringify(state)); } catch { const { photos, ...rest } = state; try { localStorage.setItem(DRAFT, JSON.stringify(rest)); } catch {} } };

  async function setLang(l) {
    if (isReg(l)) await W.loadLang(l); // its words load on first use
    cur = l;
    localStorage.setItem(LK, l);
    localStorage.setItem("ink-wedding-ui", l === "hi" || isReg(l) ? l : "en"); // shared helpers (payment sheet, toasts, film page) follow along
    if (isReg(l)) localStorage.setItem("ink-ui-native", l);
    if (!state.langPicked) state.lang = filmLang(l); // the film's words default to the same language
    save();
    applyLang();
    track("movie_ui_lang", { lang: l });
  }
  function applyLang() {
    W.applyLang();
    document.documentElement.lang = cur === "hi" || isReg(cur) ? cur : "en";
    if (cur === "hg") document.querySelectorAll("[data-hg]").forEach((n) => { n.textContent = n.dataset.hg; });
    // Three buttons fit the header: English, Hinglish, हिंदी (or English, हिंदी and the regional language in use);
    // the 🌐 opens the phone's own list with every language. On a phone only the 🌐 shows, with the language in use,
    // so the logo keeps its room.
    const shown = isReg(cur) ? ["en", "hi", cur] : ["en", "hg", "hi"];
    document.querySelectorAll("[data-lang-switch]").forEach((box) => box.replaceChildren(...LANGS.filter(([l]) => shown.includes(l)).map(([l, name]) =>
      el("button", { type: "button", "data-l": l, lang: l === "hi" || isReg(l) ? l : "en", "aria-pressed": String(cur === l), onclick: () => setLang(l) }, name)),
      ...([el("label", { class: "lang-more", title: "More languages" }, el("span", { "aria-hidden": "true" }, "🌐"),
        el("span", { class: "lang-cur", "aria-hidden": "true" }, (LANGS.find(([l]) => l === cur) || [, "English"])[1], " ▾"),
        el("select", { "aria-label": "Language / भाषा", onchange: (e) => setLang(e.target.value) }, ...LANGS.map(([l, name]) => el("option", { value: l, selected: cur === l }, name))))])));
    helpLinks();
    if (typeof HOME !== "undefined" && HOME && !HOME.hidden) headline();
    drawTiers();
    if (!document.getElementById("wizard").hidden) show(at);
  }
  // Support is by email only: "Email us" in the header and footer.
  function helpLinks() {
    document.querySelectorAll("[data-mail-help]").forEach((a) => {
      a.setAttribute("aria-label", T("Email us", "ईमेल करें", "Email karein"));
    });
  }

  // The couple's own film: "us" (wedding coming up) or "usdone" (already married). Anything else is a gift.
  // Every event carries who the film is for (couple, sibling, parents…) and which page, so drop-offs can be split by audience.
  function track(event, data) { W.track(event, { ...(data || {}), who: state.picks?.who || "", kind: ANNIV ? "anniversary" : "wedding" }); }
  const OWN = ["us", "usdone"];
  const CLIENT = () => state.picks.who === "client"; // a studio's film for its client
  const gift = () => Boolean(state.picks.who) && !OWN.includes(state.picks.who);
  const todayIST = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  // Has the wedding already happened? Then nothing may speak of "the day" as still to come (and no invite or guest
  // website is offered). Anniversary films: always.
  const married = () => ANNIV || state.picks.who === "usdone" || (/^\d{4}-\d{2}-\d{2}$/.test(A.weddingDate || "") && A.weddingDate < todayIST());
  const first = (s) => String(s || "").trim().split(/\s+/)[0] || "";
  const namesSaid = () => (first(A.bride) && first(A.groom) ? `${first(A.bride)} ${T("and", "और", "aur")} ${first(A.groom)}` : "");
  // Who the questions are about, the way a person would say it: "you two" to the couple; for a gift, their names
  // ("Ananya and Arjun"), or what the family calls them ("Mummy-Papa").
  const C = () => {
    if (!gift()) return T("you two", "आप दोनों", "aap dono");
    if (ANNIV) {
      const nick = (A.nicknames || "").trim();
      if (nick && nick.length <= 30) return nick;
      if (state.picks.who === "parents") return T("Mummy-Papa", "मम्मी-पापा", "Mummy-Papa");
      return namesSaid() || T("the two of them", "वे दोनों", "woh dono");
    }
    return namesSaid() || T("the couple", "दूल्हा-दुल्हन", "dulha-dulhan");
  };
  const Cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  // "For the sangeet screen" runs through this wedding season's last sangeet (12 Dec); after that the line
  // speaks to any function, so it switches by itself.
  const SANGEET_OVER = Date.now() >= Date.parse("2026-12-13T00:00:00+05:30");
  const TIERS = [
    { m: 0.5, sku: "movie_30s", name: ["30 seconds", "30 सेकंड", "30 second"], line: ["For WhatsApp status", "WhatsApp स्टेटस के लिए", "WhatsApp status ke liye"], icon: "📱",
      list: [["4 film scenes", "4 फ़िल्मी सीन", "4 filmi scenes"], ["A short teaser of your story", "आपकी कहानी का छोटा टीज़र", "Aapki kahani ka chhota teaser"]] },
    { m: 0.75, sku: "movie_45s", name: ["45 seconds", "45 सेकंड", "45 second"], line: ["For WhatsApp, Instagram and the family group", "WhatsApp, Instagram और फ़ैमिली ग्रुप के लिए", "WhatsApp, Instagram aur family group ke liye"], icon: "💛", pick: true,
      list: [["6 film scenes", "6 फ़िल्मी सीन", "6 filmi scenes"], ["Your story in 2 chapters", "आपकी कहानी 2 हिस्सों में", "Aapki kahani 2 chapters mein"]] },
    { m: 1, sku: "movie_1", name: ["1 minute", "1 मिनट", "1 minute"], line: ["More of your story, more dialogue", "आपकी कहानी ज़्यादा, डायलॉग ज़्यादा", "Aapki kahani zyada, dialogues zyada"], icon: "👨‍👩‍👧",
      list: [["9 film scenes", "9 फ़िल्मी सीन", "9 filmi scenes"], ["2 chapters of the story", "कहानी के 2 हिस्से", "Kahani ke 2 chapters"]] },
    { m: 2, sku: "movie_2", name: ["2 minutes", "2 मिनट", "2 minute"], line: SANGEET_OVER ? ["For the big screen at any function", "किसी भी फ़ंक्शन की बड़ी स्क्रीन के लिए", "Kisi bhi function ki badi screen ke liye"] : ["For the sangeet screen", "संगीत की स्क्रीन के लिए", "Sangeet ki screen ke liye"], icon: "📺",
      list: [["20 film scenes", "20 फ़िल्मी सीन", "20 filmi scenes"], ["4 chapters, from first hello to the wedding", "4 हिस्से, पहली मुलाक़ात से शादी तक", "4 chapters, pehli mulaqat se shaadi tak"]] },
    { m: 3, sku: "movie_3", name: ["3 minutes", "3 मिनट", "3 minute"], line: ["The full story", "पूरी कहानी", "Poori kahani"], icon: "🎬",
      list: [["31 film scenes", "31 फ़िल्मी सीन", "31 filmi scenes"], ["5 chapters, the complete love story", "5 हिस्से, पूरी प्रेम कहानी", "5 chapters, poori love story"]] },
  ];
  if (ANNIV) [ // same films and prices, told for an anniversary
    [["For WhatsApp status", "WhatsApp स्टेटस के लिए", "WhatsApp status ke liye"], ["From their wedding to today, in short", "शादी से आज तक, छोटे में", "Shaadi se aaj tak, chhote mein"]],
    [["For WhatsApp, Instagram and the family group", "WhatsApp, Instagram और फ़ैमिली ग्रुप के लिए", "WhatsApp, Instagram aur family group ke liye"], ["Then and now, in 2 chapters", "तब और अब, 2 हिस्सों में", "Tab aur ab, 2 chapters mein"]],
    [["More of their story, more dialogue", "उनकी कहानी ज़्यादा, डायलॉग ज़्यादा", "Unki kahani zyada, dialogues zyada"], ["Then and now, in 2 longer chapters", "तब और अब, 2 लंबे हिस्सों में", "Tab aur ab, 2 lambe chapters mein"]],
    [["For the party screen", "पार्टी की स्क्रीन के लिए", "Party ki screen ke liye"], ["4 chapters, from the wedding day to today", "4 हिस्से, शादी के दिन से आज तक", "4 chapters, shaadi ke din se aaj tak"]],
    [["The full story", "पूरी कहानी", "Poori kahani"], ["5 chapters of their life together", "उनके साथ के 5 हिस्से", "Unke saath ke 5 chapters"]],
  ].forEach(([line, story], k) => { TIERS[k].line = line; TIERS[k].list = [TIERS[k].list[0], story]; });
  // The video invite (wedding page only): 20 seconds for WhatsApp, made from the same photos. It doesn't count
  // toward a film ordered later. Offered below the films on the order screen and on the First Look.
  const INVITE = ANNIV ? null : { m: 0.25, sku: "movie_invite", invite: true, icon: "💌",
    name: ["Video invite", "वीडियो निमंत्रण", "Video invite"],
    line: ["20 seconds, to send your guests on WhatsApp", "20 सेकंड, मेहमानों को WhatsApp पर भेजने के लिए", "20 second, mehmaanon ko WhatsApp pe bhejne ke liye"],
    list: [["3 scenes of you two, then your names, date and city", "आप दोनों के 3 सीन, फिर आपके नाम, तारीख़ और शहर", "Aap dono ke 3 scenes, phir aapke naam, date aur shehar"],
      ["Ready in a few hours, one round of changes free", "कुछ ही घंटों में तैयार, एक राउंड बदलाव मुफ़्त", "Kuch hi ghanton mein ready, ek round changes free"]] };
  const OFFERS = INVITE ? [...TIERS, INVITE] : TIERS;
  // Ads for the invite land on shaadimovie.com/?p=invite: the invite is picked for them.
  if (INVITE && new URLSearchParams(location.search).get("p") === "invite" && !state.order) { state.minutes = INVITE.m; save(); W.view("invite"); }
  // A length not offered in a saved draft: start them on our pick instead.
  if (!OFFERS.some((t) => t.m === state.minutes)) state.minutes = TIERS.find((t) => t.pick).m;
  /// The pick's honest comparison with the shortest film: how much more film, for how much more money.
  const pickNote = (t) => {
    if (!t.pick) return null;
    const d = (price(t.sku) || 0) - (price(TIERS[0].sku) || 0);
    return d > 0 ? T(`+2 scenes and a second chapter, for ${rupees(d)} more than 30 seconds`, `30 सेकंड से ${rupees(d)} ज़्यादा में 2 और सीन और एक और हिस्सा`, `30 second se ${rupees(d)} zyada mein 2 aur scenes aur ek aur chapter`) : null;
  };
  const pickTag = () => el("span", { class: "tier-tag" }, T("⭐ Our pick", "⭐ हमारी सलाह", "⭐ Hamari salah"));
  // Discount code (typed on the order screen or from a ?code= link). The server prices it; we only show it.
  let codePrices = null; // { sku: { rupees, was } } while a code is applied
  let creatorOn = false; // the code on this phone is a creator's: they order for their clients, at their own price
  let stickyPay = null; // the order screen's Pay button (and its one line), kept in the fixed bar at the bottom
  const price = (sku) => codePrices?.[sku]?.rupees || cfg?.prices?.[sku]?.rupees;
  const wasPrice = (sku) => (codePrices?.[sku] ? codePrices[sku].was : 0);
  /// The price as shown: the normal price struck through next to the code price, only while a code is on.
  const priceTag = (sku) => (wasPrice(sku) ? [el("s", { class: "was" }, rupees(wasPrice(sku))), " ", rupees(price(sku))] : [rupees(price(sku))]);
  // Exit offer: the discount in config.exitCode, offered once per phone when someone is about to leave the
  // order screen (closes the payment pop-up, taps Back, or on a computer moves to close the tab). No timer, no fake deadline.
  const EXIT_KEY = "sm-exit-offer";
  async function exitOffer(after, declined) { // declined: only for "No thanks", told how big the offer was
    const code = cfg.exitCode;
    if (!code || state.code || STEPS[at]?.id !== "order" || document.querySelector(".exit-sheet")) return false;
    try { if (localStorage.getItem(EXIT_KEY)) return false; } catch { return false; }
    let r;
    try { r = await W.api(`code?code=${encodeURIComponent(code)}`); } catch { return false; }
    const sku = tierOf(state.minutes).sku, p = r.ok && r.prices[sku];
    if (!p) return false;
    localStorage.setItem(EXIT_KEY, String(Date.now()));
    track("movie_exit_offer", { code, minutes: state.minutes });
    const done = (go) => { box.remove(); document.removeEventListener("keydown", esc); if (go) after?.(); };
    const esc = (e) => { if (e.key === "Escape") done(true); };
    const off = Math.round((1 - p.rupees / p.was) * 100);
    const use = el("button", { type: "button", class: "btn block", onclick: () => {
      codePrices = r.prices; state.code = r.code; save(); track("movie_exit_offer_used", { code, minutes: state.minutes });
      done(false); show(at);
    } }, T(`Use ${off}% off · pay ${rupees(p.rupees)}`, `${off}% छूट लें · ${rupees(p.rupees)} दें`, `${off}% off lein · ${rupees(p.rupees)} pay karein`));
    const box = el("div", { class: "exit-sheet", role: "dialog", "aria-modal": "true", "aria-labelledby": "exit-h", onclick: (e) => { if (e.target === box) done(true); } },
      el("div", { class: "es-inner" },
        el("h2", { id: "exit-h" }, T(`${off}% off your film`, `आपकी फ़िल्म पर ${off}% छूट`, `Aapki film pe ${off}% off`)),
        el("p", {}, T(`Your film (${L(tierOf(state.minutes).name)}): `, `आपकी फ़िल्म (${L(tierOf(state.minutes).name)}): `, `Aapki film (${L(tierOf(state.minutes).name)}): `),
          el("s", {}, rupees(p.was)), " ", el("b", {}, rupees(p.rupees)), T(` with code ${r.code}.`, `, कोड ${r.code} के साथ।`, `, code ${r.code} ke saath.`)),
        use,
        el("button", { type: "button", class: "linkbtn", onclick: () => { done(true); declined?.(off); } }, T("No thanks", "नहीं, धन्यवाद", "Nahi, thanks"))));
    document.body.append(box);
    document.addEventListener("keydown", esc);
    use.focus();
    return true;
  }
  // A studio sees on every step that its price is on, with a way back to all its films.
  function studioBar() {
    const top = document.querySelector("header.wtop"), on = creatorOn && state.code;
    document.querySelector(".studio-bar")?.remove();
    if (!on || !top) return;
    const mine = signedStudio()?.code === state.code, off = Math.round((1 - codePrices.movie_1.rupees / codePrices.movie_1.was) * 100);
    top.querySelector(".mine-bar")?.remove();
    top.append(el(mine ? "a" : "div", { class: "mine-bar studio-bar", ...(mine ? { href: "/my-studio/" } : {}) },
      el("span", { "aria-hidden": "true" }, "📸"), el("span", { class: "mine-t", "data-hi": `स्टूडियो कीमत चालू: ${off}% छूट`, "data-hg": `Studio price on: ${off}% off` }, `Studio price on: ${off}% off`),
      mine ? el("span", { class: "mine-go" }, el("span", { "data-hi": "मेरी फ़िल्में", "data-hg": "Meri films" }, "My films"), " →") : null));
    W.applyLang();
  }
  // The code to send with a First Look: a creator gets one First Look per couple (the server checks the code).
  const lookCode = () => { if (state.code) return state.code; try { return JSON.parse(localStorage.getItem("sm-partner") || "{}").code || ""; } catch { return ""; } };
  let codeLater = false, codeGone = ""; // couldn't be checked just now (bad internet), or stopped working since last time
  async function applyCode(code, quiet) {
    codeLater = false;
    code = String(code || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 24);
    if (!code) return T("Type a code first.", "पहले कोड लिखें।", "Pehle code likhein.");
    try {
      const r = await W.api(`code?code=${encodeURIComponent(code)}`);
      if (!r.ok) throw new Error(r.error);
      codePrices = r.prices; state.code = r.code; creatorOn = Boolean(r.creator); save();
      // A creator's code (shaadimovie.com/creators/) stays on this phone for every film they make.
      if (r.creator) try { localStorage.setItem("sm-partner", JSON.stringify({ ...JSON.parse(localStorage.getItem("sm-partner") || "{}"), code: r.code, at: Date.now() })); } catch {}
      studioBar();
      track("movie_code_applied", { code: r.code });
      return "";
    } catch (e) {
      // No internet or a busy server says nothing about the code: it's kept, tried again, and sent with the payment.
      if (e.status !== undefined) { codeLater = true; if (quiet) state.code = code; return e.message; }
      codePrices = null; creatorOn = false; studioBar(); if (!quiet || state.code === code) { state.code = ""; save(); }
      return e.message || T("That code doesn't work.", "यह कोड काम नहीं कर रहा।", "Yeh code kaam nahi kar raha.");
    }
  }
  // When the film lands in their email if they pay now: a few hours by length (how long making one takes),
  // and orders that would finish late at night arrive by 10 am (India time), as the order page has always said.
  const READY_HOURS = { 0.25: 2, 0.5: 3, 0.75: 3, 1: 4, 2: 5, 3: 6 }; // includes about an hour to make their characters, if they approve them right away (the invite has no such step)
  function etaText() {
    const hrs = READY_HOURS[state.minutes] || 4;
    const istHour = (d) => Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "numeric", hourCycle: "h23" }).format(d));
    const now = new Date(), ready = new Date(Math.ceil((now.getTime() + hrs * 3600e3) / 900e3) * 900e3); // next quarter hour
    const h = istHour(ready);
    if (h >= 23 || h < 8) {
      const today = istHour(now) < 8;
      return T(`in your email by 10 am ${today ? T("today", "आज", "aaj") : T("tomorrow", "कल", "kal")}`, `${today ? "आज" : "कल"} सुबह 10 बजे तक आपके ईमेल पर`, `${today ? "aaj" : "kal"} subah 10 baje tak aapke email pe`);
    }
    const at = ready.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" }).replace(/\s?([ap])m/i, (_, x) => ` ${x.toLowerCase()}m`);
    return T(`in your email within ${hrs} hours (by ${at})`, `${hrs} घंटे में आपके ईमेल पर (${at} तक)`, `${hrs} ghante mein aapke email pe (${at} tak)`);
  }
  /// "Your wedding is on Sat, 13 Dec. Order now and it's in your email by 8:45 pm." Only when they gave a date
  /// in the next 30 days (India time); otherwise nothing, and the summary's delivery time is enough.
  function dateLine() {
    if (inviteOn()) return "";
    const raw = ANNIV ? A.anniversaryDate : A.weddingDate;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw || "")) return "";
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date()); // YYYY-MM-DD
    const days = Math.round((Date.parse(raw) - Date.parse(today)) / 864e5);
    if (days < 0 || days > 30) return "";
    const d = new Date(`${raw}T12:00:00+05:30`).toLocaleDateString(cur === "hi" || isReg(cur) ? `${cur}-IN` : "en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short" });
    const eta = etaText();
    // The day (India time) the film lands: today, or tomorrow when it lands late at night (by 10 am, as etaText says).
    const hrs = READY_HOURS[state.minutes] || 4, istDay = (t) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(t));
    const at = Math.ceil((Date.now() + hrs * 3600e3) / 900e3) * 900e3; // same rounding as etaText
    const istHour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "numeric", hourCycle: "h23" }).format(new Date(at)));
    const ready = istHour >= 23 ? istDay(at + 12 * 3600e3) : istDay(at); // late at night: lands the next morning
    const spare = Math.round((Date.parse(raw) - Date.parse(ready)) / 864e5);
    if (spare < 0) return "";
    if (spare >= 1) return ANNIV
      ? T(`The anniversary is on ${d}. Order now and you'll have the film ${spare === 1 ? T("a day", "एक दिन", "ek din") : T(`${spare} days`, `${spare} दिन`, `${spare} din`)} before it.`, `सालगिरह ${d} को है। अभी ऑर्डर करें, फ़िल्म ${spare} दिन पहले मिल जाएगी।`, `Saalgirah ${d} ko hai. Abhi order karein, film ${spare} din pehle mil jayegi.`)
      : T(`Your wedding is on ${d}. Order now and you'll have your film ${spare === 1 ? T("a day", "एक दिन", "ek din") : T(`${spare} days`, `${spare} दिन`, `${spare} din`)} before it.`, `आपकी शादी ${d} को है। अभी ऑर्डर करें, फ़िल्म ${spare} दिन पहले मिल जाएगी।`, `Aapki shaadi ${d} ko hai. Abhi order karein, film ${spare} din pehle mil jayegi.`);
    if (days === 0) return ANNIV ? T(`The anniversary is today. Order now and it's ${eta}.`, `सालगिरह आज है। अभी ऑर्डर करें, फ़िल्म ${eta}।`, `Saalgirah aaj hai. Abhi order karein, film ${eta}.`)
      : T(`Your wedding is today. Order now and it's ${eta}.`, `आपकी शादी आज है। अभी ऑर्डर करें, फ़िल्म ${eta}।`, `Aapki shaadi aaj hai. Abhi order karein, film ${eta}.`);
    return ANNIV ? T(`The anniversary is on ${d}. Order now and it's ${eta}.`, `सालगिरह ${d} को है। अभी ऑर्डर करें, फ़िल्म ${eta}।`, `Saalgirah ${d} ko hai. Abhi order karein, film ${eta}.`)
      : T(`Your wedding is on ${d}. Order now and it's ${eta}.`, `आपकी शादी ${d} को है। अभी ऑर्डर करें, फ़िल्म ${eta}।`, `Aapki shaadi ${d} ko hai. Abhi order karein, film ${eta}.`);
  }
  const carted = new Set(); // film lengths already reported to Meta as AddToCart this visit
  const rupees = (n) => (n ? `₹${Number(n).toLocaleString("en-IN")}` : "");
  const tierOf = (m) => OFFERS.find((t) => t.m === m) || TIERS.find((t) => t.pick);
  const inviteOn = () => Boolean(INVITE) && state.minutes === INVITE.m;
  // Pay half now (test group a, and every creator, because /creators/ promises it to them): films only, Razorpay only (the server charges half of the price it works out itself).
  const halfAllowed = () => (testGroup === "a" || creatorOn) && !inviteOn() && cfg?.paymentProvider === "razorpay";
  const halfOn = () => halfAllowed() && Boolean(state.half);
  const halfOf = (r) => Math.ceil((Number(r) || 0) / 2);
  // Film credit (server filmcredit.js): what they paid before for anything else (posters, portraits, cards, a website
  // upgrade, half a video invite) comes off a film, never below ₹999. The server works it out again when they pay.
  let fcInfo = null;
  const fcOff = (sku) => {
    const p = Number(price(sku)) || 0;
    if (!fcInfo?.rupees || !p || cfg?.prices?.[sku]?.invite || sku === INVITE?.sku || (state.code && codePrices?.[sku])) return 0;
    return Math.max(0, Math.min(fcInfo.rupees, p - Math.min(p, fcInfo.floor || 999)));
  };
  const payPrice = (sku) => (Number(price(sku)) || 0) - fcOff(sku);
  // A gift: who it's for, in a line on the order screen
  function giftLine() {
    const w = state.picks.who;
    const L2 = {
      child: T("A gift for your son or daughter's wedding 🎁", "बेटे या बेटी की शादी का तोहफ़ा 🎁", "Bete ya beti ki shaadi ka tohfa 🎁"),
      sibling: T("A gift for your brother or sister's wedding 🎁", "भाई या बहन की शादी का तोहफ़ा 🎁", "Bhai ya behen ki shaadi ka tohfa 🎁"),
      friend: T("A gift for your friend's wedding 🎁", "दोस्त की शादी का तोहफ़ा 🎁", "Dost ki shaadi ka tohfa 🎁"),
      client: ANNIV ? T("For your client's anniversary 📸", "आपके क्लाइंट की सालगिरह के लिए 📸", "Aapke client ki saalgirah ke liye 📸") : T("For your client's wedding 📸", "आपके क्लाइंट की शादी के लिए 📸", "Aapke client ki shaadi ke liye 📸"),
      parents: T("A gift for Mummy-Papa's anniversary 🎁", "मम्मी-पापा की सालगिरह का तोहफ़ा 🎁", "Mummy-Papa ki saalgirah ka tohfa 🎁"),
      grandparents: T("A gift for your grandparents' anniversary 🎁", "दादी-दादा या नानी-नाना की सालगिरह का तोहफ़ा 🎁", "Dadi-Dada ya Nani-Nana ki saalgirah ka tohfa 🎁"),
    };
    return L2[w] || T("A gift they'll keep forever 🎁", "एक तोहफ़ा जो हमेशा साथ रहेगा 🎁", "Ek tohfa jo hamesha saath rahega 🎁");
  }

  // ---------- pictures (one icon style: the 3D webp set in /movie/emoji, MIT licence) ----------
  const code = (icon) => [...icon].map((c) => c.codePointAt(0).toString(16)).join("-");
  function pic(icon, size = 44) {
    const img = el("img", { src: `/movie/emoji/${code(icon)}.webp`, alt: "", loading: "lazy", decoding: "async", width: String(size), height: String(size) });
    img.onerror = () => { img.style.visibility = "hidden"; };
    return img;
  }
  const ico = (icon) => { const i = pic(icon, 20); i.className = "ico"; return i; };
  // One line-icon set (stroke 1.75, currentColor). The design rules: no emoji as icons.
  const SVGS = {
    lock: '<path d="M7 11V8a5 5 0 0 1 10 0v3"/><rect x="5" y="11" width="14" height="10" rx="2"/>',
    wa: '<path d="M4 20l1.3-4A8 8 0 1 1 8 18.7L4 20z"/><path d="M9.5 9.5c.3 1.8 2.2 3.8 4 4.3l1-1 1.8.9c-.3 1-1 1.6-2 1.6-3 0-6-3-6-6 0-1 .6-1.7 1.6-2l.9 1.8-1 1z" stroke-width="1.2"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    person: '<circle cx="12" cy="9" r="3.6"/><path d="M5 20c.8-3.8 3.6-6 7-6s6.2 2.2 7 6"/>',
    play: '<path d="M8 5.5v13l11-6.5z"/>',
  };
  const svg = (name, size = 20) => { const d = document.createElement("span"); d.className = "lic"; d.setAttribute("aria-hidden", "true"); d.innerHTML = `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${SVGS[name]}</svg>`; return d; };

  // ---------- the questions ----------
  // Options are [value, icon, en, hi, hinglish, (description en, hi, hinglish)].
  // The value (or the step's `answer` map) is plain English: it is what the scriptwriter reads.
  const OTHER = "other";
  // A faith-specific option, shown only for these traditions ("" = they skipped the tradition question).
  const forTrad = (keys, opt) => Object.assign(opt, { trads: keys });
  const ANY_TEMPLE = ["hindu", "sikh", "jain", "mixed", ""];
  const MET_MORE = {
    arranged: { title: () => [`Where did ${C()} first meet?`, `${Cap(C())} पहली बार कहाँ मिले?`, `${Cap(C())} pehli baar kahan mile?`], opts: [
      ["First met over chai at home", "☕", "Over chai at home", "घर पर चाय पर", "Ghar pe chai pe"],
      forTrad(ANY_TEMPLE, ["First met at a temple or gurudwara", "🛕", "At a temple or gurudwara", "मंदिर या गुरुद्वारे में", "Mandir ya gurudwara mein"]),
      forTrad(["muslim"], ["First met at the masjid or a dawat", "🕌", "At the masjid or a dawat", "मस्जिद या दावत में", "Masjid ya dawat mein"]),
      forTrad(["christian"], ["First met at church", "⛪", "At church", "चर्च में", "Church mein"]),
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

  const DEFAULT_VIBE = K("bollywood", "nostalgic");
  const VIBES = ANNIV ? [
    ["nostalgic", "Old memories", "पुरानी यादें", "Purani yaadein"],
    ["celebration", "Celebration", "जश्न", "Jashn"],
    ["classic", "Old Hindi film", "पुरानी हिंदी फ़िल्म जैसी", "Purani Hindi film jaisi"],
  ] : [
    ["bollywood", "Bollywood romance", "बॉलीवुड रोमांस", "Bollywood romance"],
    ["royal", "Royal", "शाही", "Shahi"],
    ["fairytale", "Fairytale", "परीकथा", "Pariyon ki kahani"],
    ["comedy", "Rom-com", "रोम-कॉम", "Rom-com"],
    ["travel", "Travel diary", "सफ़रनामा", "Safarnama"],
  ];
  const TRADITIONS = [["Hindu", "Hindu", "हिंदू", "Hindu"], ["Muslim (Nikah)", "Muslim (Nikah)", "मुस्लिम (निकाह)", "Muslim (Nikah)"], ["Sikh (Anand Karaj)", "Sikh (Anand Karaj)", "सिख (आनंद कारज)", "Sikh (Anand Karaj)"],
    ["Christian", "Christian", "ईसाई", "Christian"], ["Jain", "Jain", "जैन", "Jain"], ["Mixed", "Mixed", "मिली-जुली", "Mixed"]];
  const REGIONS = [["Punjabi", "Punjabi", "पंजाबी", "Punjabi"], ["Marwari/Rajasthani", "Marwari/Rajasthani", "मारवाड़ी/राजस्थानी", "Marwari/Rajasthani"], ["Gujarati", "Gujarati", "गुजराती", "Gujarati"],
    ["Marathi", "Marathi", "मराठी", "Marathi"], ["Bengali", "Bengali", "बंगाली", "Bengali"], ["Bihari/UP", "Bihari/UP", "बिहारी/यूपी", "Bihari/UP"], ["Tamil", "Tamil", "तमिल", "Tamil"],
    ["Telugu", "Telugu", "तेलुगु", "Telugu"], ["Malayali", "Malayali", "मलयाली", "Malayali"], ["Kannada", "Kannada", "कन्नड़", "Kannada"], ["Odia", "Odia", "ओड़िया", "Odia"],
    ["Assamese", "Assamese", "असमिया", "Assamese"], ["Kashmiri", "Kashmiri", "कश्मीरी", "Kashmiri"], ["Other", "Other", "अन्य", "Other"]];
  const tradKey = () => ({ "Hindu": "hindu", "Muslim (Nikah)": "muslim", "Sikh (Anand Karaj)": "sikh", "Christian": "christian", "Jain": "jain", "Mixed": "mixed" })[A.tradition] || "";

  const story = (s) => Object.assign(s, { story: true });
  const STEPS = [
    { id: "who", type: "pick", field: "forWhom", top: true, group: 0,
      title: () => T("Who is this film for?", "ये फ़िल्म किसके लिए है?", "Ye film kiske liye hai?"),
      // Is the wedding still ahead, or already done? Everything after speaks in the right tense ("will look" / "looked").
      // A creator (photographer, planner) is also offered "My client's wedding".
      opts: () => [
        ...(creatorOn || state.picks.who === "client" ? [["client", "📸", "My client's wedding", "मेरे क्लाइंट की शादी के लिए", "Mere client ki shaadi ke liye"]] : []),
        ["us", "💑", "Our wedding is coming up", "हमारी शादी होने वाली है", "Hamari shaadi hone wali hai"],
        ["usdone", "💍", "We're already married", "हमारी शादी हो चुकी है", "Hamari shaadi ho chuki hai"],
        ["child", "👪", "Son or daughter", "बेटे या बेटी के लिए", "Bete ya beti ke liye", "A gift", "तोहफ़ा", "Gift"],
        ["sibling", "🎁", "Brother or sister", "भाई या बहन के लिए", "Bhai ya behen ke liye", "A gift", "तोहफ़ा", "Gift"],
        ["friend", "🤗", "A friend", "दोस्त के लिए", "Dost ke liye", "A gift", "तोहफ़ा", "Gift"]],
      answer: { us: "The couple themselves, before their wedding", usdone: "The couple themselves, already married", child: "A parent of the bride or groom, as a gift", sibling: "A brother or sister of the bride or groom, as a gift", friend: "A friend of the couple, as a gift", client: "Their wedding photographer or planner, for the couple" } },
    // The conversation: who it's for → their names (and tradition) → a photo of each (and how they looked/will look)
    // → the film's feel → where to send it → their story → the free First Look → the film.
    { id: "names", render: renderNames, group: 0,
      valid: () => (!A.bride?.trim() || !A.groom?.trim() ? T("Add both names.", "दोनों नाम लिखें।", "Dono naam likhein.")
        : ANNIV && A.weddingYear && !/^(19[3-9]\d|20[0-2]\d)$/.test(A.weddingYear.trim()) ? T("Write the year like 1986.", "साल ऐसे लिखें: 1986", "Saal aise likhein: 1986") : ""),
      leave: () => { if (A.tradition || A.region) track("movie_tradition", { tradition: A.tradition || "", region: A.region || "" }); } },
    { id: "photos", render: renderPhotos, group: 1,
      leave: () => { if (hasPhotos()) track("movie_photos_done", { lang: cur }); if (A.brideLooks || A.groomLooks) track("movie_looks", { bride: Boolean(A.brideLooks), groom: Boolean(A.groomLooks) }); },
      valid: () => (state.photosLater ? "" : !hasPhotos() ? T("Add both photos.", "दोनों फ़ोटो जोड़ें।", "Dono photo add karein.")
        : !state.consent ? T("Please tick the agreement box.", "कृपया सहमति वाला बॉक्स चुनें।", "Please agreement wala box tick karein.") : "") },
    { id: "styles", render: renderStyles, group: 2,
      valid: () => (!A.look ? T("Tap a look to continue.", "आगे बढ़ने के लिए एक लुक चुनें।", "Aage badhne ke liye ek look chunein.") : ""),
      leave: () => track("movie_style_pick", { look: A.look, vibe: A.vibe || DEFAULT_VIBE }) },
    { id: "contact", render: renderContact, group: 3, leave: saveLead, valid: () => contactError() },
    { id: "jhalak", render: renderJhalak, group: 4, valid: () => "", when: () => Boolean(A.look && state.lead) },
    story({ id: "met", type: "pick", write: true, group: 5,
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
      answer: { arranged: "The families arranged it", college: "College or school", work: "At work", wedding: "At someone's wedding", friends: "Through friends", online: "Online", childhood: "Childhood friends or neighbours" } }),
    story({ id: "metMore", type: "pick", write: true, group: 5, when: () => Boolean(MET_MORE[state.picks.met]),
      title: () => { const t = MET_MORE[state.picks.met].title; return L(typeof t === "function" ? t() : t); }, opts: () => MET_MORE[state.picks.met].opts }),
    story({ id: "spark", type: "pick", field: "spark", write: true, group: 5,
      title: () => T(`How did it start between ${C()}?`, `${Cap(C())} के बीच शुरुआत कैसे हुई?`, `${Cap(C())} ke beech shuruaat kaise hui?`),
      opts: [
        ["Love at first sight", "😍", "Love at first sight", "पहली नज़र का प्यार", "Pehli nazar ka pyaar"],
        ["Friends first, then love", "🤝", "Friends first, then love", "पहले दोस्ती, फिर प्यार", "Pehle dosti, phir pyaar"],
        ["The rishta came first, then love", "💍", "Rishta first, then love", "पहले रिश्ता, फिर प्यार", "Pehle rishta, phir pyaar"],
        ["Slowly, over long phone calls", "📞", "Slowly, over long phone calls", "धीरे-धीरे, लंबी फ़ोन कॉल्स पर", "Dheere dheere, lambi phone calls pe"],
        ["It took a while: they didn't get along at first", "😤", "Took a while (didn't get along at first!)", "वक़्त लगा (पहले बनती नहीं थी!)", "Time laga (pehle banti nahi thi!)"]] }),
    story({ id: "proposal", type: "pick", field: "proposal", write: true, group: 5,
      title: () => T("How did it become official?", "बात पक्की कैसे हुई?", "Baat pakki kaise hui?"),
      ph: ["The ring was hidden in a gulab jamun…", "अंगूठी गुलाब जामुन में छुपी थी…", "Ring gulab jamun mein chhupi thi…"],
      opts: () => [
        ["The groom proposed", "💍", "He proposed", "लड़के ने प्रपोज़ किया", "Ladke ne propose kiya"],
        ["The bride proposed", "💐", "She proposed", "लड़की ने प्रपोज़ किया", "Ladki ne propose kiya"],
        ["The families fixed the rishta", "🤝", "The families fixed the rishta", "घरवालों ने रिश्ता पक्का किया", "Gharwalon ne rishta pakka kiya"],
        forTrad(ANY_TEMPLE, ["At the roka or sagai", "🪔", "Roka or sagai", "रोका या सगाई", "Roka ya sagai"]),
        forTrad(["muslim"], ["At the nikah talks or mangni", "📜", "At the nikah talks / mangni", "निकाह की बात / मंगनी", "Nikah ki baat / mangni"]),
        forTrad(["christian"], ["Engagement in church", "⛪", "Engagement in church", "चर्च में सगाई", "Church mein engagement"]),
        gift() ? ["They told their families together", "🏡", "They told their families together", "दोनों ने साथ में घर पर बताया", "Dono ne saath mein ghar pe bataya"]
          : ["They told their families together", "🏡", "Told our families together", "हमने साथ में घरवालों को बताया", "Humne saath mein gharwalon ko bataya"]] }),
    story({ id: "families", type: "multi", field: "families", write: true, group: 5,
      title: () => T("And how did the families take it?", "और घरवालों ने कैसे लिया?", "Aur gharwalon ka kya reaction tha?"),
      opts: [
        ["Happy from day one", "😊", "Happy from day one", "पहले दिन से खुश", "Pehle din se khush"],
        ["Took some convincing", "🙏", "Took some convincing", "मनाने में वक़्त लगा", "Manane mein time laga"],
        ["Mummy was the biggest fan", "👩", "Mummy was the biggest fan", "मम्मी सबसे बड़ी फ़ैन थीं", "Mummy sabse badi fan thi"],
        ["Papa needed a few meetings to say yes", "👨", "Papa needed a few meetings", "पापा ने कुछ मुलाक़ातें लीं", "Papa ne kuch mulaqatein li"],
        ["The siblings were secret helpers", "🤫", "Siblings were the secret helpers", "भाई-बहन ने चुपके से मदद की", "Bhai-behen ne chupke se help ki"]] }),
    { id: "extras", render: renderExtras, group: 6, valid: () => "" },
    { id: "order", render: renderOrder, group: 6, valid: () => "", last: true },
  ];
  // Kept off-screen as their own steps: they live inside "Add fun details" on the extras screen.
  const FUN = [
    { id: "together", type: "multi", field: "together",
      title: () => T(`What do ${C()} love doing together?`, `${Cap(C())} को साथ में क्या पसंद है?`, `${Cap(C())} ko saath mein kya pasand hai?`),
      opts: [
        ["Long drives", "🚗", "Long drives", "लंबी ड्राइव", "Long drives"],
        ["Street food", "🍜", "Street food", "स्ट्रीट फ़ूड", "Street food"],
        ["Travelling", "✈️", "Travel", "घूमना", "Ghoomna"],
        ["Bollywood movies and songs", "🎬", "Bollywood movies and songs", "बॉलीवुड फ़िल्में और गाने", "Bollywood movies aur gaane"],
        ["Cooking", "🍳", "Cooking", "खाना बनाना", "Khana banana"],
        ["Cricket", "🏏", "Cricket", "क्रिकेट", "Cricket"],
        forTrad(ANY_TEMPLE, ["Temple visits", "🛕", "Temple visits", "मंदिर जाना", "Mandir jaana"]),
        ["Dancing", "💃", "Dancing", "डांस", "Dance"],
        ["Their pet", "🐶", "Pets", "पालतू जानवर", "Pets"]] },
    { id: "laugh", type: "multi", field: "laugh",
      title: () => T(`What do ${C()} still laugh about?`, `किस बात पर ${C()} आज भी हँसते हैं?`, `${Cap(C())} aaj bhi kis baat pe hanste hain?`),
      opts: [
        ["One of them was super nervous at the first meeting", "😅", "Someone was super nervous at the first meeting", "पहली मुलाक़ात में कोई बहुत घबराया था", "Pehli mulaqat mein koi bahut nervous tha"],
        ["Something went wrong on the first date", "🙈", "Something went wrong on the first date", "पहली डेट पर कुछ गड़बड़ हो गई", "Pehli date pe kuch gadbad ho gayi"],
        ["Their parents almost caught the late-night calls", "📵", "Mummy-Papa almost caught the late-night calls", "मम्मी-पापा ने रात की कॉल्स लगभग पकड़ लीं", "Mummy-papa ne late-night calls pakad hi li thi"],
        ["Hours-long phone calls", "⏰", "Hours-long calls", "घंटों लंबी कॉल्स", "Ghanton lambi calls"],
        ["A big misunderstanding", "🤦", "A big misunderstanding", "एक बड़ी गलतफ़हमी", "Ek badi galatfehmi"],
        ["Someone's lovable habit", "🥰", "Someone's lovable habit", "किसी की प्यारी सी आदत", "Kisi ki pyaari si aadat"]] },
  ];
  // Anniversary films: who it's for, and their life together instead of how a couple met.
  if (ANNIV) {
    Object.assign(STEPS[0], {
      title: () => T("Whose anniversary film is this?", "किसकी सालगिरह की फ़िल्म है?", "Kiski saalgirah ki film hai?"),
      opts: () => [
        ...(creatorOn || state.picks.who === "client" ? [["client", "📸", "My client's anniversary", "मेरे क्लाइंट की सालगिरह के लिए", "Mere client ki saalgirah ke liye"]] : []),
        ["parents", "👪", "Mummy-Papa", "मम्मी-पापा", "Mummy-Papa", "A gift", "तोहफ़ा", "Gift"],
        ["grandparents", "👵", "Dadi-Dada or Nani-Nana", "दादी-दादा या नानी-नाना", "Dadi-Dada ya Nani-Nana", "A gift", "तोहफ़ा", "Gift"],
        ["us", "💑", "Our own anniversary", "हमारी अपनी सालगिरह", "Hamari apni saalgirah"],
        ["someone", "🎁", "Someone else", "किसी और के लिए", "Kisi aur ke liye", "A gift", "तोहफ़ा", "Gift"]],
      answer: { client: "A photographer or planner, for the couple", parents: "Their son or daughter, as a gift", grandparents: "A grandchild, as a gift", us: "The couple themselves", someone: "A relative or friend, as a gift" },
    });
    const their = () => (gift() ? T("their", "उनके", "unke") : T("your", "आपके", "aapke"));
    const ANNIV_STORY = [
      story({ id: "married", type: "pick", field: "married", write: true, group: 5,
        title: () => T(`How did ${C()} get married?`, `${Cap(C())} की शादी कैसे हुई?`, `${Cap(C())} ki shaadi kaise hui?`),
        ph: ["Papa came on his scooter to see Mummy…", "पापा स्कूटर पर मम्मी को देखने आए थे…", "Papa scooter pe Mummy ko dekhne aaye the…"],
        opts: [
          ["The families arranged it", "🏠", "Families arranged it", "घरवालों ने तय की", "Gharwalon ne tay ki"],
          ["A love marriage", "💕", "Love marriage", "लव मैरिज", "Love marriage"],
          ["They fell in love first, then the families agreed", "🤝", "Love first, then the families agreed", "पहले प्यार, फिर घरवाले माने", "Pehle pyaar, phir gharwale maane"],
          ["They met only once or twice before the wedding", "🙈", "Met only once or twice before the wedding", "शादी से पहले बस एक-दो बार मिले", "Shaadi se pehle bas ek-do baar mile"],
          [OTHER, "✍️", "Something else", "कुछ और", "Kuch aur"]] }),
      story({ id: "early", type: "multi", field: "early", write: true, group: 5,
        title: () => T(`${Cap(their())} early years together?`, `${their()} शुरुआती साल कैसे थे?`, `${Cap(their())} shuruaati saal kaise the?`),
        opts: [
          ["Started out in a small rented home", "🏠", "A small rented home", "छोटा सा किराए का घर", "Chhota sa kiraye ka ghar"],
          ["Lived in a big joint family", "👨‍👩‍👧", "A big joint family", "बड़ा संयुक्त परिवार", "Bada joint family"],
          ["Moved to a new city for work", "🚆", "Moved to a new city for work", "काम के लिए नए शहर गए", "Kaam ke liye naye shehar gaye"],
          ["Scooter rides together", "🛵", "Scooter rides together", "साथ में स्कूटर की सवारी", "Saath mein scooter ki sawaari"],
          ["Letters and phone calls when apart", "✉️", "Letters and calls when apart", "दूर रहते तो चिट्ठियाँ और फ़ोन", "Door rehte to chitthiyan aur phone"],
          ["Built a business or career together", "💼", "Built a business or career together", "साथ मिलकर काम या कारोबार बनाया", "Saath milkar kaam ya karobar banaya"],
          ["Their first child arrived", "🍼", "Their first child arrived", "पहले बच्चे का आना", "Pehle bachche ka aana"]] }),
      story({ id: "family", type: "multi", field: "family", write: true, group: 5,
        title: () => T(`${Cap(their())} family today?`, `आज ${their()} परिवार में कौन-कौन?`, `Aaj ${gift() ? "unki" : "aapki"} family mein kaun kaun hai?`),
        ph: ["Two children, three grandchildren…", "दो बच्चे, तीन पोते-पोतियाँ…", "Do bachche, teen pote-potiyan…"],
        opts: [
          ["Their children", "👫", "Children", "बच्चे", "Bachche"],
          ["Grandchildren too", "👶", "Grandchildren too", "पोते-पोतियाँ, नाती-नातिन भी", "Pote-potiyan, naati-naatin bhi"],
          ["A big joint family under one roof", "🏡", "A big joint family", "बड़ा संयुक्त परिवार", "Bada joint family"],
          ["The children live far away, everyone comes home for festivals", "✈️", "Children far away, all home for festivals", "बच्चे दूर, त्योहार पर सब घर", "Bachche door, tyohaar pe sab ghar"],
          ["Their pet", "🐶", "A pet", "पालतू जानवर", "Pet"]] }),
      story({ id: "known", type: "multi", field: "known", write: true, group: 5,
        title: () => T(`What does everyone love about ${C()}?`, `${Cap(C())} की कौन सी बातें सबको पसंद हैं?`, `${Cap(C())} ki kaunsi baatein sabko pasand hain?`),
        opts: [
          ["Her cooking", "🍲", "Her cooking", "उनके हाथ का खाना", "Unke haath ka khana"],
          ["His jokes", "😄", "His jokes", "उनके चुटकुले", "Unke jokes"],
          ["Their sweet little fights", "😤", "Their sweet little fights", "उनकी प्यारी नोक-झोंक", "Unki pyaari nok-jhok"],
          ["Morning chai together, every day", "☕", "Morning chai together", "रोज़ सुबह साथ में चाय", "Roz subah saath mein chai"],
          ["Old Hindi songs", "📻", "Old Hindi songs", "पुराने हिंदी गाने", "Purane Hindi gaane"],
          ["Evening walks together", "🚶", "Evening walks", "शाम की सैर", "Shaam ki sair"],
          forTrad(ANY_TEMPLE, ["Temple visits together", "🛕", "Temple visits", "साथ में मंदिर जाना", "Saath mein mandir jaana"]),
          ["Watching cricket together", "🏏", "Cricket together", "साथ में क्रिकेट", "Saath mein cricket"],
          ["Gardening", "🌱", "Gardening", "बाग़बानी", "Gardening"]] }),
      story({ id: "familyMsg", type: "pick", field: "familyMsg", write: true, group: 5,
        title: () => (gift() ? T("What should the film end with?", "फ़िल्म किस बात पर ख़त्म हो?", "Film kis baat pe khatam ho?") : T("What should your film end with?", "आपकी फ़िल्म किस बात पर ख़त्म हो?", "Aapki film kis baat pe khatam ho?")),
        ph: ["Thank you for every sacrifice…", "हर त्याग के लिए शुक्रिया…", "Har tyaag ke liye shukriya…"],
        opts: () => gift() ? [
          ["Thank you for everything you gave us", "🙏", "Thank you for everything", "हर चीज़ के लिए शुक्रिया", "Har cheez ke liye shukriya"],
          ["You are our strength and our pride", "💪", "You are our strength", "आप हमारी ताक़त हैं", "Aap hamari taakat hain"],
          ["Happy anniversary! Here's to many more years together", "🎉", "Many more years together", "ऐसे ही साथ रहें, बरसों बरस", "Aise hi saath rahein, barson baras"],
          [OTHER, "✍️", "In our own words", "अपने शब्दों में", "Apne shabdon mein"]] : [
          ["Still choosing each other, every day", "💞", "Still choosing each other", "आज भी एक-दूसरे को चुनते हैं", "Aaj bhi ek doosre ko chunte hain"],
          ["Thank you for walking with me all these years", "🙏", "Thank you for these years", "इन सालों के लिए शुक्रिया", "In saalon ke liye shukriya"],
          ["Here's to many more years together", "🎉", "Many more years together", "ऐसे ही साथ रहें, बरसों बरस", "Aise hi saath rahein, barson baras"],
          [OTHER, "✍️", "In our own words", "अपने शब्दों में", "Apne shabdon mein"]] }),
    ];
    const a = STEPS.findIndex((x) => x.id === "met"), b = STEPS.findIndex((x) => x.id === "families");
    STEPS.splice(a, b - a + 1, ...ANNIV_STORY);
    FUN.length = 0; // their fun details are already in the story questions
  }
  // The free First Look comes after their story, as the reward for telling it (and just before the order).
  {
    const [fl] = STEPS.splice(STEPS.findIndex((x) => x.id === "jhalak"), 1);
    STEPS.splice(STEPS.findIndex((x) => x.id === "extras"), 0, fl);
    STEPS.forEach((x) => { if (x.story) x.group = 4; if (x.id === "jhalak") x.group = 5; });
  }
  const byId = (id) => STEPS.find((s) => s.id === id) || FUN.find((s) => s.id === id);
  STEPS.forEach((s) => {
    if (s.type === "pick") s.valid = s.story ? () => "" : () => {
      const p = state.picks[s.id];
      return (p && p !== OTHER) || (state.notes[s.id] || "").trim() ? "" : T("Tap one to continue.", "आगे बढ़ने के लिए एक चुनें।", "Aage badhne ke liye ek chunein.");
    };
    if (s.type === "multi") s.valid = () => "";
  });
  const optsOf = (s) => (typeof s.opts === "function" ? s.opts() : s.opts).filter((o) => !o.trads || o.trads.includes(tradKey()));
  const note = (id) => (state.notes[id] || "").trim();
  const hasPhotos = () => Boolean(state.photos.bride && state.photos.groom);
  const picked = (s) => { const p = state.picks[s.id]; return (Array.isArray(p) ? p.length : p && p !== OTHER) || note(s.id); };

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
      autocomplete: opts.auto || "off",
      oninput: (e) => { A[key] = e.target.value; save(); opts.onInput && opts.onInput(); },
    });
    if (opts.area) input.value = A[key] || "";
    return el("label", { class: "field" }, el("span", {}, L(label)), input, opts.small ? el("small", {}, L(opts.small)) : null);
  }
  const TYPE_HINT = ["Typing in Hinglish is fine. Tip: tap the mic on your keyboard and just speak.", "हिंग्लिश में लिखें, चलेगा। कीबोर्ड का माइक दबाकर बोल भी सकते हैं।", "Hinglish mein likho, chalega. Keyboard ka mic dabakar bol bhi sakte ho."];
  function writeBox(s, open) {
    const box = el("div", { class: "write" });
    const draw = (isOpen) => {
      if (!isOpen) {
        box.replaceChildren(el("button", { type: "button", class: "write-open", onclick: () => { draw(true); box.querySelector("textarea").focus(); } },
          T("Write in your own words (optional)", "अपने शब्दों में लिखें (वैकल्पिक)", "Apne shabdon mein likhein (optional)")));
        return;
      }
      const ta = el("textarea", { maxlength: 600, placeholder: s.ph ? L(s.ph) : T("Hindi, English or Hinglish, anything is fine", "हिंदी, English या Hinglish, कुछ भी चलेगा", "Hindi, English ya Hinglish, kuch bhi chalega"),
        oninput: (e) => { state.notes[s.id] = e.target.value; compile(s); save(); syncFoot(); } });
      ta.value = state.notes[s.id] || "";
      box.replaceChildren(el("label", { class: "field" }, el("span", {}, T("In your own words", "अपने शब्दों में", "Apne shabdon mein")), ta, el("small", {}, ico("🎤"), L(TYPE_HINT))));
    };
    draw(open || Boolean(note(s.id)));
    return box;
  }
  function pickList(s, { autoNext = true } = {}) {
    const multi = s.type === "multi";
    const list = el("div", { class: `picks${s.top ? " who-list" : ""}`, role: "group", "aria-label": s.title() });
    const isOn = (v) => (multi ? (state.picks[s.id] || []).includes(v) : state.picks[s.id] === v);
    const draw = () => list.replaceChildren(...optsOf(s).map(([v, icon, en, hi, hg, den, dhi, dhg]) => el("button", {
      type: "button", class: `pick${multi ? " multi" : ""}`, "aria-pressed": String(isOn(v)),
      onclick: () => {
        if (multi) {
          const c = new Set(state.picks[s.id] || []);
          if (c.has(v)) c.delete(v); else c.add(v);
          state.picks[s.id] = [...c];
        } else state.picks[s.id] = v;
        if (s.id === "met") { delete state.picks.metMore; delete state.notes.metMore; }
        compile(s);
        save(); draw(); syncFoot();
        if (multi || !autoNext) return;
        if (v === OTHER) { const nw = writeBox(s, true); list._write.replaceWith(nw); list._write = nw; nw.querySelector("textarea")?.focus(); return; }
        const here = at;
        setTimeout(() => { if (at === here) go(1); }, 260); // tapping an answer moves on, like turning a page
      },
    },
      el("span", { class: "tx" }, el("b", {}, T(en, hi, hg)), den ? el("small", {}, T(den, dhi, dhg)) : null),
      multi ? el("span", { class: "tick", "aria-hidden": "true" }, isOn(v) ? svg("check", 16) : "") : null)));
    draw();
    return list;
  }
  function renderPick(s) {
    const list = pickList(s);
    const out = [];
    if (s.top) out.push(introBlock()); // the first screen: one line on what this is, then the question. Nothing else.
    out.push(...H(s.title(), s.hint), list);
    if (s.write) out.push(list._write = writeBox(s, state.picks[s.id] === OTHER));
    if (s.top) out.push(el("p", { class: "top-links" },
      HERO.on() && HERO.full() ? el("button", { type: "button", class: "linkish", onclick: () => { track("movie_sample_play", { from: "first" }); playSample(HERO.fullFile, HERO.loop, HERO.cap()); } }, T("▶ Watch a sample film", "▶ सैंपल फ़िल्म देखें", "▶ Sample film dekhein")) : null,
      el("button", { type: "button", class: "linkish", onclick: () => close() }, HOME ? T("← See everything we make", "← हमारी सारी चीज़ें देखें", "← Hamari saari cheezein dekhein") : T("Prices and how it works", "कीमत और कैसे बनती है", "Price aur kaise banti hai"))));
    return out;
  }
  function chips(key, list, onPick, label) {
    const box = el("div", { class: "chips", role: "group", "aria-label": label || key, style: "margin-bottom:var(--sp-4)" });
    const draw = () => box.replaceChildren(...list.map(([v, en, hi, hg]) => el("button", {
      type: "button", class: "chip", "aria-pressed": String(A[key] === v),
      onclick: () => { A[key] = A[key] === v && onPick?.toggle !== false ? "" : v; if (!A[key]) delete A[key]; save(); draw(); onPick && onPick(v); },
    }, T(en, hi, hg))));
    draw();
    return box;
  }
  function options(get, set, list) {
    const box = el("div", { class: "opt-grid" });
    const draw = () => box.replaceChildren(...list.map(([v, icon, name, desc]) => el("button", {
      type: "button", class: "opt", "aria-pressed": String(get() === v), onclick: () => { set(v); save(); draw(); },
    }, el("b", {}, L(name)), desc ? el("span", {}, L(desc)) : null)));
    draw();
    return box;
  }
  // off until they tick it, kept with their draft; nothing depends on it (wedding/common.js)
  const keepLine = () => W.keepBox({ text: T(...W.keepWords), checked: Number(state.keep) || 0, onchange: (on) => { state.keep = on; save(); } });
  const privacyLine = (text) => el("p", { class: "privacy" }, svg("lock", 20), L(text));

  // ---------- first screen: the sample film ----------
  // The promise in one picture: two photos turn into a film. Full width, the headline under it (never beside it).
  // With no sample yet, the two photo cards are plain illustrations and the film frame says a sample is coming.
  // Anniversary films have their own sample (anniv-hero / anniv-full, listed as "anniv" in the manifest): a made-up couple
  // made with AI.
  const HERO = ANNIV
    ? { on: () => samples.anniv, loop: "anniv-hero", full: () => samples.annivFull, fullFile: "anniv-full",
      cap: () => T("Sample film", "सैंपल फ़िल्म", "Sample film") }
    : { on: () => samples.hero, loop: "hero", full: () => samples.full, fullFile: "full",
      cap: () => T("Sample film. Photos of Swee and Veen.", "सैंपल फ़िल्म। Swee और Veen की फ़ोटो।", "Sample film. Swee aur Veen ki photos.") };
  /// A whole sample film with its music, in a full-screen player. Nothing is downloaded until this opens.
  function playSample(file, poster, cap) {
    const fv = el("video", { src: `/movie/samples/${file}.mp4`, poster: `/movie/samples/${poster}.webp`, controls: true, autoplay: true, playsinline: true, "aria-label": T("Sample film", "सैंपल फ़िल्म", "Sample film") });
    const close = () => { fv.pause(); fv.removeAttribute("src"); fv.load(); box.remove(); document.removeEventListener("keydown", esc); };
    const esc = (e) => { if (e.key === "Escape") close(); };
    const box = el("div", { class: "sample-modal", role: "dialog", "aria-modal": "true", "aria-label": T("Sample film", "सैंपल फ़िल्म", "Sample film"), onclick: (e) => { if (e.target === box) close(); } },
      el("div", { class: "sm-inner" },
        el("button", { type: "button", class: "sm-x", "aria-label": T("Close", "बंद करें", "Band karein"), onclick: close }, "✕"), fv,
        el("p", {}, cap),
        el("button", { type: "button", class: "btn block", onclick: close }, T("Close", "बंद करें", "Band karein"))));
    document.addEventListener("keydown", esc);
    document.body.append(box); fv.play?.().catch(() => {});
  }
  function introBlock() {
    return el("div", { class: "intro" },
      ANNIV ? el("h1", {}, T("Their years together, as a film.", "उनकी शादी के साल, एक फ़िल्म में।", "Unki shaadi ke saal, ek film mein."))
        : el("h1", {}, T("Your love story, as a film.", "आपकी लव स्टोरी, एक फ़िल्म।", "Aapki love story, ek film.")),
      el("p", { class: "intro-sub" }, ANNIV ? T(`A 3D animated film from a few photos. ${JHALAK_NAME.en} free. Pay after you see it.`, `कुछ फ़ोटो से 3D एनिमेटेड फ़िल्म। ${JHALAK_NAME.hi} मुफ़्त, पेमेंट उसके बाद।`, `Kuch photos se 3D animated film. ${JHALAK_NAME.hg} free, payment uske baad.`)
        : T(`A 3D animated film from just 2 photos. ${JHALAK_NAME.en} free. Pay after you see it.`, `बस 2 फ़ोटो से 3D एनिमेटेड फ़िल्म। ${JHALAK_NAME.hi} मुफ़्त, पेमेंट उसके बाद।`, `Bas 2 photos se 3D animated film. ${JHALAK_NAME.hg} free, payment uske baad.`)));
  }
  // ---------- 2. photos ----------
  function photoBox(role, label, icon) {
    const input = el("input", { type: "file", accept: "image/*", class: "sr", style: "position:absolute;opacity:0;width:1px;height:1px", "aria-label": L(label) });
    const box = el("label", { class: "ph" }, input);
    const draw = () => {
      box.replaceChildren(input);
      if (state.photos[role]) box.append(el("img", { class: "photo", src: state.photos[role], alt: "" }), el("span", { class: "lbl" }, L(label)));
      else box.append(el("div", { class: "add" }, el("span", { class: "arch-ph", "aria-hidden": "true" }, svg("person", 34)), el("b", {}, L(label)), el("br"), el("small", {}, T("Tap to add", "जोड़ने के लिए छुएँ", "Add karne ke liye tap karein"))));
    };
    W.photoInput(input, (data) => {
      state.photos[role] = data; delete state.crop[role]; state.photosLater = false; save(); draw(); syncFoot();
      if (hasPhotos() && STEPS[at]?.id === "photos") show(at); // both in: the photo tips make way
    }, { maxSide: 1280, quality: 0.88 });
    draw();
    return box;
  }
  // How they look on the day, when their photos differ (glasses, beard): optional. Saved as brideLooks / groomLooks,
  // sent with the First Look and the order, and followed by every picture and both AI checks.
  const LOOK_CHIPS = {
    bride: [["glasses", "No glasses", "चश्मा नहीं", "Chashma nahi"], ["glasses", "Wears glasses", "चश्मा पहनती हैं", "Chashma pehenti hain"],
      ["hair", "Hair open", "खुले बाल", "Khule baal"], ["hair", "Hair in a bun (juda)", "जूड़ा", "Juda"], ["hair", "Braid (choti)", "चोटी", "Choti"]],
    groom: [["glasses", "No glasses", "चश्मा नहीं", "Chashma nahi"], ["glasses", "Wears glasses", "चश्मा पहनते हैं", "Chashma pehente hain"],
      ["beard", "Clean-shaven", "दाढ़ी नहीं", "Clean shave"], ["beard", "Full beard", "पूरी दाढ़ी", "Poori daadhi"],
      ["beard", "Beard only on chin + moustache", "सिर्फ़ ठुड्डी पर दाढ़ी + मूँछ", "Sirf chin pe daadhi + moonchh"], ["beard", "Moustache only", "सिर्फ़ मूँछ", "Sirf moonchh"]],
  };
  function looksPeople() {
    const parts = (v) => String(v || "").split(",").map((x) => x.trim()).filter(Boolean);
    const person = (role, label) => {
      const key = `${role}Looks`;
      // The chips are saved in English (that's what the picture model reads); the box shows only their own words.
      const chipEn = LOOK_CHIPS[role].map((c) => c[1]);
      const chipsIn = () => parts(A[key]).filter((x) => chipEn.includes(x));
      const freeIn = () => parts(A[key]).filter((x) => !chipEn.includes(x)).join(", ");
      const input = el("input", { type: "text", maxlength: 100, value: freeIn(), autocomplete: "off", "aria-label": `${L(label)}: ${T("anything else", "कुछ और", "kuch aur")}`,
        placeholder: role === "groom" ? T("Anything else? e.g. short hair", "कुछ और? जैसे: छोटे बाल", "Kuch aur? Jaise: chhote baal") : T("Anything else? e.g. nose ring, short hair", "कुछ और? जैसे: नथ, छोटे बाल", "Kuch aur? Jaise: nath, chhote baal") });
      const set = (chips, free) => { const t = [...chips, String(free || "").trim()].filter(Boolean).join(", ").slice(0, 120); if (t) A[key] = t; else delete A[key]; save(); };
      const chipRow = el("div", { class: "chips looks-chips", role: "group", "aria-label": L(label) });
      const draw = () => chipRow.replaceChildren(...LOOK_CHIPS[role].map(([group, en, hi, hg]) => el("button", {
        type: "button", class: "chip", "aria-pressed": String(parts(A[key]).includes(en)),
        onclick: () => {
          const have = chipsIn();
          const same = LOOK_CHIPS[role].filter((c) => c[0] === group).map((c) => c[1]); // one choice per group (glasses, beard, hair)
          const next = have.includes(en) ? have.filter((x) => x !== en) : [...have.filter((x) => !same.includes(x)), en];
          set(next, input.value); draw();
        } }, T(en, hi, hg))));
      input.addEventListener("input", () => set(chipsIn(), input.value));
      draw();
      // Their own words are rarely needed: a small link opens the box (open already when they wrote something).
      const more = el("button", { type: "button", class: "linkbtn inline small", onclick: () => { more.hidden = true; input.hidden = false; input.focus(); } }, T("+ Anything else?", "+ कुछ और?", "+ Kuch aur?"));
      if (freeIn()) more.hidden = true; else input.hidden = true;
      return el("div", { class: "looks-who" }, el("span", { class: "label" }, L(label)), chipRow, more, input);
    };
    return [person("bride", first(A.bride) || (ANNIV ? ["Wife", "पत्नी", "Patni"] : ["Bride", "दुल्हन", "Dulhan"])),
      person("groom", first(A.groom) || (ANNIV ? ["Husband", "पति", "Pati"] : ["Groom", "दूल्हा", "Dulha"]))];
  }
  // How they look in the film when it differs from the photos (glasses, hair, beard): a fold on the photos screen,
  // asked in the right tense. Saved as brideLooks / groomLooks.
  function looksFold() {
    const q = ANNIV ? T("Look different from these photos now? Glasses, hair, beard", "अब इन फ़ोटो से कुछ अलग दिखते हैं? चश्मा, बाल, दाढ़ी", "Ab in photos se kuch alag dikhte hain? Chashma, baal, daadhi")
      : married() ? T("Looked different on the wedding day? Glasses, hair, beard", "शादी के दिन फ़ोटो से कुछ अलग थे? चश्मा, बाल, दाढ़ी", "Shaadi ke din photo se kuch alag the? Chashma, baal, daadhi")
        : T("Will anything be different on the wedding day? Glasses, hair, beard", "शादी के दिन फ़ोटो से कुछ अलग होगा? चश्मा, बाल, दाढ़ी", "Shaadi ke din photo se kuch alag hoga? Chashma, baal, daadhi");
    return el("details", { class: "more looks-more", ...(A.brideLooks || A.groomLooks ? { open: true } : {}) },
      el("summary", {}, q),
      el("div", { class: "looks" }, ...looksPeople()),
      ANNIV ? null : el("p", { class: "hint small" }, T("Wedding clothes and jewellery come with the film.", "शादी के कपड़े और गहने फ़िल्म में अपने आप आते हैं।", "Shaadi ke kapde aur gehne film mein apne aap aate hain.")));
  }
  function extraBox() {
    const box = el("div", { class: "extra" });
    const fold = el("details", { class: "more extra-more", ...(extra.length ? { open: true } : {}) },
      el("summary", {}, T(`More photos (optional, up to ${MAX_EXTRA})`, `और फ़ोटो (वैकल्पिक, ${MAX_EXTRA} तक)`, `Aur photos (optional, ${MAX_EXTRA} tak)`)), box);
    const draw = () => {
      const input = el("input", { type: "file", accept: "image/*", multiple: true, style: "position:absolute;opacity:0;width:1px;height:1px", "aria-label": T("Add more photos", "और फ़ोटो जोड़ें", "Aur photo add karein") });
      W.photoInput(input, (data) => {
        if (extra.length >= MAX_EXTRA) return;
        extra.push({ src: data, who: "" }); saveExtra(); track("movie_extra_photos", { n: extra.length }); draw();
      }, { maxSide: 1024, quality: 0.82, max: MAX_EXTRA });
      box.replaceChildren(
        ANNIV ? el("small", {}, T(`Up to ${MAX_EXTRA} more recent photos of them: close-ups, together, at home. More photos help the AI get them right.`,
          `उनकी ${MAX_EXTRA} तक और हाल की फ़ोटो: क़रीब से, साथ में, घर पर। ज़्यादा फ़ोटो से AI उन्हें बेहतर बनाता है।`,
          `Unki ${MAX_EXTRA} tak aur haal ki photo: close-up, saath mein, ghar pe. Zyada photo se AI unhe behtar banata hai.`)) :
        el("small", {}, T(`Up to ${MAX_EXTRA} more of you two: close-ups, together, places you love. More photos help the AI get you right.`,
          `आप दोनों की ${MAX_EXTRA} तक और फ़ोटो: क़रीब से, साथ में, पसंदीदा जगहों पर। ज़्यादा फ़ोटो से AI आपको बेहतर बनाता है।`,
          `Aap dono ki ${MAX_EXTRA} tak aur photo: close-up, saath mein, pasandeeda jagah pe. Zyada photo se AI aapko behtar banata hai.`)),
        el("div", { class: "x-grid" },
          ...extra.map(({ src }, i) => el("span", { class: "x-thumb" }, el("img", { src, alt: "" }),
            el("button", { type: "button", class: "x-del", "aria-label": T("Remove photo", "फ़ोटो हटाएँ", "Photo hatayein"), onclick: () => { extra.splice(i, 1); saveExtra(); draw(); } }, "×"))),
          extra.length < MAX_EXTRA ? el("label", { class: "x-add" }, input, el("span", { "aria-hidden": "true" }, "+"), el("small", {}, `${extra.length}/${MAX_EXTRA}`)) : null));
    };
    draw();
    return fold;
  }
  // ---------- guided photos: the partner takes 4 photos of each of them, shot by shot ----------
  // Front, a little to one side, the other side and a real laugh. More angles in good light = a film that looks like them.
  // Everything stays on this phone until they order, like the other photos. If the camera can't open in the page
  // (no permission, old browser), each shot opens the phone's own camera instead.
  const SHOTS = [
    ["front", "😊", ["Look straight at the camera", "सीधे कैमरे की तरफ़ देखिए", "Seedha camera ki taraf dekhiye"], ["Soft smile, chin level, face in the oval", "हल्की मुस्कान, ठुड्डी सीधी, चेहरा घेरे में", "Halki muskaan, chin seedhi, chehra oval mein"]],
    ["side1", "📷", ["Turn your face a little to one side", "चेहरा थोड़ा एक तरफ़ घुमाइए", "Chehra thoda ek taraf ghumaiye"], ["Halfway, both eyes still visible", "आधा, दोनों आँखें दिखती रहें", "Aadha, dono aankhein dikhti rahein"]],
    ["side2", "📸", ["Now a little to the other side", "अब थोड़ा दूसरी तरफ़", "Ab thoda doosri taraf"], ["Halfway, both eyes still visible", "आधा, दोनों आँखें दिखती रहें", "Aadha, dono aankhein dikhti rahein"]],
    ["laugh", "😂", ["Now laugh, a real one!", "अब खुलकर हँसिए!", "Ab khulkar hansiye!"], ["Say something funny to them", "उन्हें कुछ मज़ेदार कहिए", "Unhe kuch mazedaar kahiye"]],
  ];
  const PEOPLE = [["bride", ["Bride", "दुल्हन", "Dulhan"], "👰"], ["groom", ["Groom", "दूल्हा", "Dulha"], "🤵"]];
  const guidedCount = () => (state.guided ? PEOPLE.length + extra.filter((x) => x.who).length : 0);
  function guidedFlow(onDone) {
    const shots = { bride: {}, groom: {} };
    let stream = null, facing = "environment", p = 0, k = 0, fromSummary = false; // fromSummary: a retake goes back to the summary
    const root = el("div", { class: "gp", role: "dialog", "aria-modal": "true", "aria-label": T("Guided photos", "गाइडेड फ़ोटो", "Guided photos") });
    const stop = () => { stream?.getTracks().forEach((t) => t.stop()); stream = null; };
    const close = () => { stop(); root.remove(); document.body.classList.remove("gp-open"); };
    const person = () => PEOPLE[p];
    const top = (title) => el("div", { class: "gp-top" }, el("b", {}, title),
      el("button", { type: "button", class: "gp-x", "aria-label": T("Close", "बंद करें", "Band karein"), onclick: () => { track("movie_guided_close", { p, k }); close(); } }, "✕"));
    const paint = (...kids) => { root.replaceChildren(...kids.filter(Boolean)); };

    // how bright a photo is (0-255), to catch dark ones before the AI sees them
    const brightness = (canvas) => {
      const s = document.createElement("canvas"); s.width = 32; s.height = 40;
      const g = s.getContext("2d"); g.drawImage(canvas, 0, 0, 32, 40);
      const d = g.getImageData(0, 0, 32, 40).data; let t = 0;
      for (let i = 0; i < d.length; i += 4) t += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      return t / (d.length / 4);
    };
    // a portrait (4:5) crop from the middle, at most `max` px tall, as a JPEG
    const toPhoto = (src, w, h, max) => {
      const ratio = 4 / 5; let cw = w, ch = h;
      if (w / h > ratio) cw = Math.round(h * ratio); else ch = Math.round(w / ratio);
      const scale = Math.min(1, max / ch);
      const c = document.createElement("canvas"); c.width = Math.round(cw * scale); c.height = Math.round(ch * scale);
      c.getContext("2d").drawImage(src, (w - cw) / 2, (h - ch) / 2, cw, ch, 0, 0, c.width, c.height);
      return c;
    };

    function intro() {
      stop();
      paint(top(T("Guided photos", "गाइडेड फ़ोटो", "Guided photos")),
        el("div", { class: "gp-body" },
          el("h2", {}, T("2 minutes for a film that looks like you", "2 मिनट, ताकि फ़िल्म में आप जैसे ही दिखें", "2 minute, taaki film mein aap jaise hi dikho")),
          el("ol", { class: "gp-tips" },
            el("li", {}, T("Your partner holds the phone and takes 4 photos of you, then you take 4 of them.", "आपके साथी फ़ोन पकड़कर आपकी 4 फ़ोटो लें, फिर आप उनकी 4।", "Aapka partner phone pakad kar aapki 4 photo le, phir aap unki 4.")),
            el("li", {}, T("Face a window or stand in shade. No harsh sun, no flash.", "खिड़की की तरफ़ मुँह करें या छाँव में खड़े हों। तेज़ धूप या फ़्लैश नहीं।", "Khidki ki taraf munh karein ya chhaon mein khade hon. Tez dhoop ya flash nahi.")),
            el("li", {}, T("No filters, sunglasses or beauty mode. Hair off the face.", "फ़िल्टर, काला चश्मा या ब्यूटी मोड नहीं। बाल चेहरे से हटाकर।", "Filter, kaala chashma ya beauty mode nahi. Baal chehre se hata kar.")),
            el("li", {}, T("Stand about one arm's length away, face inside the oval.", "लगभग एक हाथ की दूरी पर, चेहरा घेरे के अंदर।", "Lagbhag ek haath ki doori par, chehra oval ke andar."))),
          el("p", { class: "gp-note" }, T("Photos stay on this phone until you order.", "ऑर्डर करने तक फ़ोटो इसी फ़ोन में रहती हैं।", "Order karne tak photo isi phone mein rehti hai."))),
        el("div", { class: "gp-foot" }, el("button", { type: "button", class: "btn block", onclick: () => { track("movie_guided_start", {}); camera(); } },
          T(`Start: ${person()[1][0].toLowerCase()}'s photos`, `शुरू करें: ${person()[1][1]} की फ़ोटो`, `Shuru: ${person()[1][2]} ki photo`))));
    }

    async function openCamera() {
      stop();
      if (!navigator.mediaDevices?.getUserMedia) return false;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1920 } } });
        return true;
      } catch { stream = null; return false; }
    }

    async function camera() {
      const [role, label] = person();
      const [, icon, say, small] = SHOTS[k];
      const title = T(`${label[0]}: photo ${k + 1} of ${SHOTS.length}`, `${label[1]}: फ़ोटो ${k + 1}/${SHOTS.length}`, `${label[2]}: photo ${k + 1}/${SHOTS.length}`);
      const ok = stream || (await openCamera());
      const say1 = el("div", { class: "gp-say" }, el("b", {}, L(say)), el("small", {}, L(small)));
      const skip = k > 0 ? el("button", { type: "button", class: "linkish gp-skip", onclick: () => (fromSummary ? summary() : next()) }, T("Skip this one", "इसे छोड़ें", "Isse skip karein")) : null;
      if (!ok) { // the phone's own camera, one shot at a time
        const input = el("input", { type: "file", accept: "image/*", capture: facing === "user" ? "user" : "environment", style: "position:absolute;opacity:0;width:1px;height:1px" });
        input.addEventListener("change", async () => {
          const f = input.files[0]; if (!f) return;
          input.value = ""; // the same shot can be taken again
          try {
            const img = await W.loadImage(URL.createObjectURL(f));
            review(toPhoto(img, img.naturalWidth, img.naturalHeight, k === 0 ? 1280 : 1024));
          } catch { toast(T("That photo couldn't be opened. Try again.", "फ़ोटो नहीं खुली। फिर कोशिश करें।", "Photo nahi khuli. Phir try karein.")); }
        });
        paint(top(title), el("div", { class: "gp-body" }, say1,
          el("p", { class: "gp-note" }, T("Your phone's camera will open for each photo.", "हर फ़ोटो के लिए फ़ोन का कैमरा खुलेगा।", "Har photo ke liye phone ka camera khulega."))),
          el("div", { class: "gp-foot" }, el("label", { class: "btn block" }, input, T("Open camera", "कैमरा खोलें", "Camera kholein")), skip));
        return;
      }
      const video = el("video", { autoplay: true, playsinline: true, muted: true, class: facing === "user" ? "mirror" : "" });
      video.muted = true; video.srcObject = stream; video.play?.().catch(() => {});
      const shutter = el("button", { type: "button", class: "gp-shutter", "aria-label": T("Take photo", "फ़ोटो लें", "Photo lein"), onclick: () => {
        if (!video.videoWidth) return toast(T("The camera is starting, try again in a second.", "कैमरा शुरू हो रहा है, एक सेकंड में फिर दबाएँ।", "Camera shuru ho raha hai, ek second mein phir dabayein."));
        review(toPhoto(video, video.videoWidth, video.videoHeight, k === 0 ? 1280 : 1024));
      } });
      const flip = el("button", { type: "button", class: "gp-flip", onclick: async () => { facing = facing === "user" ? "environment" : "user"; stop(); camera(); } },
        facing === "user" ? T("Back camera", "पीछे का कैमरा", "Peeche ka camera") : T("Selfie camera", "सेल्फ़ी कैमरा", "Selfie camera"));
      paint(top(title),
        el("div", { class: "gp-cam" }, video, el("div", { class: "gp-oval", "aria-hidden": "true" }), say1),
        el("div", { class: "gp-foot row" }, flip, shutter, skip || el("span", { class: "gp-spacer" })));
    }

    function review(canvas) {
      const [role, label] = person();
      const lum = brightness(canvas);
      const src = canvas.toDataURL("image/jpeg", k === 0 ? 0.88 : 0.82);
      const warn = lum < 70 ? T("A bit dark. Move nearer a window or light and retake for a better film.", "थोड़ी अँधेरी है। खिड़की या रोशनी के पास जाकर दोबारा लें।", "Thodi andheri hai. Khidki ya roshni ke paas jaakar dobara lein.")
        : lum > 225 ? T("Too bright. Step out of direct sun and retake.", "बहुत ज़्यादा रोशनी। सीधी धूप से हटकर दोबारा लें।", "Bahut zyada roshni. Seedhi dhoop se hatkar dobara lein.") : "";
      if (warn) track("movie_guided_warn", { lum: Math.round(lum) });
      paint(top(T(`${label[0]}: photo ${k + 1} of ${SHOTS.length}`, `${label[1]}: फ़ोटो ${k + 1}/${SHOTS.length}`, `${label[2]}: photo ${k + 1}/${SHOTS.length}`)),
        el("div", { class: "gp-cam" }, el("img", { src, alt: "" })),
        warn ? el("p", { class: "gp-warn" }, warn) : null,
        el("div", { class: "gp-foot two" },
          el("button", { type: "button", class: "btn ghost", onclick: () => camera() }, T("Retake", "दोबारा लें", "Dobara lein")),
          el("button", { type: "button", class: "btn", onclick: () => { shots[role][SHOTS[k][0]] = src; if (fromSummary) summary(); else next(); } }, T("Use this", "यही ठीक है", "Yahi theek hai"))));
    }

    function next() {
      if (k < SHOTS.length - 1) { k++; return camera(); }
      stop();
      if (p < PEOPLE.length - 1) {
        p++; k = 0;
        const [, label, icon] = person();
        return paint(top(T("Guided photos", "गाइडेड फ़ोटो", "Guided photos")),
          el("div", { class: "gp-body center" }, el("h2", {}, T("Great! Now switch", "बढ़िया! अब बदलिए", "Badhiya! Ab badliye")),
            el("p", {}, T(`Hand the phone over. Now the ${label[0].toLowerCase()}'s 4 photos.`, `फ़ोन दूसरे को दीजिए। अब ${label[1]} की 4 फ़ोटो।`, `Phone doosre ko dijiye. Ab ${label[2]} ki 4 photo.`))),
          el("div", { class: "gp-foot" }, el("button", { type: "button", class: "btn block", onclick: () => camera() }, T(`Start: ${label[0].toLowerCase()}'s photos`, `शुरू करें: ${label[1]} की फ़ोटो`, `Shuru: ${label[2]} ki photo`))));
      }
      summary();
    }

    function summary() {
      stop(); fromSummary = true;
      const grid = el("div", { class: "gp-grid" }, ...PEOPLE.flatMap(([role, label]) => [
        el("b", { class: "gp-who" }, L(label)),
        ...SHOTS.map(([key], i) => el("button", { type: "button", class: "gp-thumb", "aria-label": T("Retake", "दोबारा लें", "Dobara lein"),
          onclick: () => { p = PEOPLE.findIndex((x) => x[0] === role); k = i; camera(); } },
          shots[role][key] ? el("img", { src: shots[role][key], alt: "" }) : el("span", { class: "gp-num" }, String(i + 1))))]));
      const ready = PEOPLE.every(([role]) => shots[role].front);
      paint(top(T("Your photos", "आपकी फ़ोटो", "Aapki photos")),
        el("div", { class: "gp-body" }, el("p", { class: "gp-note" }, T("Tap any photo to retake it.", "दोबारा लेने के लिए किसी भी फ़ोटो पर टैप करें।", "Dobara lene ke liye kisi bhi photo par tap karein.")), grid,
          ready ? null : el("p", { class: "gp-warn" }, T("We need at least the front photo of each of you.", "दोनों की सामने वाली फ़ोटो ज़रूरी है।", "Dono ki saamne wali photo zaroori hai."))),
        el("div", { class: "gp-foot" }, el("button", { type: "button", class: "btn block", disabled: !ready, onclick: () => {
          for (const [role] of PEOPLE) { state.photos[role] = shots[role].front; delete state.crop[role]; }
          const angles = PEOPLE.flatMap(([role]) => SHOTS.slice(1).map(([key]) => shots[role][key] && { src: shots[role][key], who: role }).filter(Boolean));
          extra = [...angles, ...extra.filter((x) => !x.who)].slice(0, MAX_EXTRA);
          state.guided = true; state.photosLater = false; save(); saveExtra();
          track("movie_guided_done", { n: PEOPLE.length + angles.length });
          close(); onDone();
        } }, T("Use these photos", "यही फ़ोटो लगाएँ", "Yahi photo lagayein"))));
    }

    document.body.append(root); document.body.classList.add("gp-open");
    intro();
  }
  function guidedCard(redraw) {
    const n = guidedCount();
    return el("div", { class: `gcard${n ? " done" : ""}` },
      el("div", { class: "gc-head" }, el("div", {},
        el("b", {}, n ? T(`Guided photos added (${n})`, `गाइडेड फ़ोटो जुड़ गईं (${n})`, `Guided photos add ho gayi (${n})`) : T("Best results: guided photos", "सबसे अच्छा नतीजा: गाइडेड फ़ोटो", "Best result: guided photos")),
        el("small", {}, n ? T("Front, sides and a laugh of each of you. Your film will look more like you.", "आप दोनों की सामने से, दोनों तरफ़ से और हँसते हुए फ़ोटो। फ़िल्म में आप ज़्यादा अपने जैसे दिखेंगे।", "Aap dono ki saamne se, dono taraf se aur hanste hue photo. Film mein aap zyada apne jaise dikhoge.")
          : T("2 minutes. We guide your partner shot by shot: front, both sides and a laugh. Your film looks much more like you.", "2 मिनट। हम आपके साथी को हर फ़ोटो के लिए बताते हैं: सामने, दोनों तरफ़ और हँसी। फ़िल्म में आप कहीं ज़्यादा अपने जैसे दिखते हैं।", "2 minute. Hum aapke partner ko har photo ke liye batate hain: saamne, dono taraf aur hansi. Film mein aap kahin zyada apne jaise dikhte ho.")))),
      el("button", { type: "button", class: n ? "btn ghost block" : "btn block", onclick: () => guidedFlow(redraw) },
        n ? T("Take them again", "फिर से लें", "Phir se lein") : T("Start guided photos", "गाइडेड फ़ोटो शुरू करें", "Guided photos shuru karein")));
  }
  function renderPhotos() {
    if (ANNIV) return renderPhotosAnniv();
    const agree = gift()
      ? T("I have the couple's permission to use these photos for their film.", "इन फ़ोटो से फ़िल्म बनाने के लिए दूल्हा-दुल्हन की अनुमति है।", "In photos se film banane ke liye dulha-dulhan ki permission hai.")
      : T("Both of us agree to these photos being used to make our film.", "हम दोनों इन फ़ोटो से अपनी फ़िल्म बनाने के लिए सहमत हैं।", "Hum dono in photos se apni film banane ke liye agree karte hain.");
    const names = namesSaid();
    return [...H(gift() ? (names ? T(`Now a photo of ${names}`, `अब ${names} की एक-एक फ़ोटो`, `Ab ${names} ki ek-ek photo`) : T("Now a photo of each of them", "अब दोनों की एक-एक फ़ोटो", "Ab dono ki ek-ek photo"))
      : T("Now a photo of each of you", "अब आप दोनों की एक-एक फ़ोटो", "Ab aap dono ki ek-ek photo"),
      ["Face clearly visible, in good light.", "चेहरा साफ़ दिखे, अच्छी रोशनी में।", "Chehra saaf dikhe, achhi roshni mein."]),
      // Guided photos (front, both sides, a laugh) matter for the realistic look; while the animated look is the
      // only one offered, two good photos are enough, so the step stays simple.
      ONE_LOOK ? null : guidedCard(() => { show(at); }),
      ONE_LOOK ? null : el("p", { class: "or-line" }, el("span", {}, T("or upload photos you have", "या अपनी मौजूदा फ़ोटो चुनें", "ya apni maujooda photo chunein"))),
      el("div", { class: "photos" }, photoBox("bride", first(A.bride) || ["Bride", "दुल्हन", "Dulhan"], "👰"), photoBox("groom", first(A.groom) || ["Groom", "दूल्हा", "Dulha"], "🤵")),
      // Which photos work, until both are in. Example photos are AI-made people.
      hasPhotos() ? null : el("div", { class: "tips" },
        el("figure", { class: "good" }, el("div", { class: "tip-ims" }, el("img", { src: "/movie/samples/tip-good.webp", alt: "", width: 72, height: 90, loading: "lazy" }), el("img", { src: "/movie/samples/tip-good2.webp", alt: "", width: 72, height: 90, loading: "lazy" })),
          el("figcaption", {}, el("b", {}, svg("check", 14), T("Good", "अच्छी", "Achhi")), T("Face close up, looking at the camera, daylight", "चेहरा पास से, कैमरे की ओर, दिन की रोशनी में", "Chehra paas se, camera ki taraf, din ki roshni mein"))),
        el("figure", { class: "bad" }, el("div", { class: "tip-ims" }, el("img", { src: "/movie/samples/tip-far.webp", alt: "", width: 72, height: 90, loading: "lazy" }), el("img", { src: "/movie/samples/tip-far2.webp", alt: "", width: 72, height: 90, loading: "lazy" })),
          el("figcaption", {}, el("b", {}, svg("x", 14), T("Avoid", "न भेजें", "Mat bhejo")), T("Far away, dark, sunglasses, groups", "बहुत दूर, अँधेरी, काला चश्मा, ग्रुप", "Bahut door, andheri, kaala chashma, group")))),
      looksFold(),
      extraBox(),
      el("label", { class: "check" }, el("input", { type: "checkbox", checked: state.consent, onchange: (e) => { state.consent = e.target.checked; save(); syncFoot(); } }), el("span", {}, agree)),
      privacyLine(["Your photos stay on this phone until you ask for your free First Look or order. After that they're used only for your film and deleted in 30 days.",
        "जब तक आप मुफ़्त पहली झलक नहीं माँगते या ऑर्डर नहीं करते, फ़ोटो सिर्फ़ आपके फ़ोन में रहती हैं। उसके बाद सिर्फ़ आपकी फ़िल्म के लिए, 30 दिन में डिलीट।",
        "Jab tak aap free Pehli Jhalak nahi maangte ya order nahi karte, photo sirf aapke phone mein rehti hai. Uske baad sirf aapki film ke liye, 30 din mein delete."]),
      keepLine()];
  }

  // Anniversary films: a recent photo of each of them, and their own wedding photo if they have one (old,
  // black-and-white or a photo of a print is fine): it shows the AI how they looked back then.
  function renderPhotosAnniv() {
    const agree = gift()
      ? T("I have their permission to use these photos for their film.", "इन फ़ोटो से फ़िल्म बनाने के लिए उनकी अनुमति है।", "In photos se film banane ke liye unki permission hai.")
      : T("Both of us agree to these photos being used to make our film.", "हम दोनों इन फ़ोटो से अपनी फ़िल्म बनाने के लिए सहमत हैं।", "Hum dono in photos se apni film banane ke liye agree karte hain.");
    const today = (n, fb) => (n ? T(`${n}, today`, `${n}, आज की`, `${n}, aaj ki`) : fb);
    return [...H(gift() ? T(`Now a recent photo of ${C()}`, `अब ${C()} की एक-एक हाल की फ़ोटो`, `Ab ${C()} ki ek-ek haal ki photo`) : T("Now a recent photo of each of you", "अब आप दोनों की एक-एक हाल की फ़ोटो", "Ab aap dono ki ek-ek haal ki photo"),
      ["Face clearly visible. The wedding photo too, if you have one.", "चेहरा साफ़ दिखे। शादी की फ़ोटो भी हो तो और अच्छा।", "Chehra saaf dikhe. Shaadi ki photo bhi ho to aur achha."]),
      el("div", { class: "photos" }, photoBox("bride", today(first(A.bride), ["Wife, today", "पत्नी, आज की", "Patni, aaj ki"]), "👵"), photoBox("groom", today(first(A.groom), ["Husband, today", "पति, आज की", "Pati, aaj ki"]), "👴")),
      el("div", { class: "photos then" }, photoBox("then", ["Their wedding photo (optional)", "शादी की फ़ोटो (वैकल्पिक)", "Shaadi ki photo (optional)"], "💍"),
        el("p", { class: "small muted" }, T("Old, black-and-white or a phone photo of the print is perfect. It shows us how they looked back then.", "पुरानी, ब्लैक-एंड-व्हाइट या एल्बम की फ़ोटो का फ़ोटो, सब चलेगा। इससे पता चलता है कि तब वो कैसे दिखते थे।", "Purani, black-and-white ya album ki photo ka photo, sab chalega. Isse pata chalta hai ki tab woh kaise dikhte the."))),
      looksFold(),
      extraBox(),
      el("label", { class: "check" }, el("input", { type: "checkbox", checked: state.consent, onchange: (e) => { state.consent = e.target.checked; save(); syncFoot(); } }), el("span", {}, agree)),
      privacyLine(["The photos stay on this phone until you ask for the free First Look or order. After that they're used only for this film and deleted in 30 days.",
        "जब तक आप मुफ़्त पहली झलक नहीं माँगते या ऑर्डर नहीं करते, फ़ोटो सिर्फ़ इसी फ़ोन में रहती हैं। उसके बाद सिर्फ़ इस फ़िल्म के लिए, 30 दिन में डिलीट।",
        "Jab tak aap free Pehli Jhalak nahi maangte ya order nahi karte, photo sirf isi phone mein rehti hai. Uske baad sirf is film ke liye, 30 din mein delete."]),
      keepLine()];
  }

  // ---------- 4. styles: premade sample clips, the visitor's own photos beside each ----------
  // A 15 s sample per feel (style-{vibe}.mp4, listed in manifest "vibes"): plays muted, tap for sound.
  const vibeBox = el("div", { class: "vibe-sample" });
  function drawVibe() {
    const v = A.vibe, row = VIBES.find((x) => x[0] === v);
    if (!v || !row || !(samples.vibes || []).includes(v)) return vibeBox.replaceChildren();
    const vid = el("video", { src: `/movie/samples/style-${v}.mp4`, poster: `/movie/samples/style-${v}.webp`, muted: true, autoplay: true, loop: true, playsinline: true, preload: "metadata", "aria-label": T("Sample film", "सैंपल फ़िल्म", "Sample film") });
    vid.muted = true; vid.play?.().catch(() => {});
    const snd = el("button", { type: "button", class: "vs-sound", onclick: () => { vid.muted = !vid.muted; if (!vid.muted) { vid.currentTime = 0; vid.play?.().catch(() => {}); track("movie_vibe_sound", { vibe: v }); } snd.replaceChildren(svg("play", 14), vid.muted ? T("Tap for sound", "आवाज़ के लिए छुएँ", "Awaaz ke liye tap karein") : T("Sound on", "आवाज़ चालू", "Awaaz on")); } },
      svg("play", 14), T("Tap for sound", "आवाज़ के लिए छुएँ", "Awaaz ke liye tap karein"));
    vibeBox.replaceChildren(el("div", { class: "vs-film" }, vid, snd), el("p", { class: "vs-cap" }, T(`Sample film: ${row[1]}`, `सैंपल फ़िल्म: ${row[2]}`, `Sample film: ${row[3]}`)));
    track("movie_vibe_sample", { vibe: v });
  }
  const clipName = (look) => { const t = tradKey(); return t && samples.styles.includes(`${look}-${t}`) ? `${look}-${t}` : samples.styles.includes(`${look}-general`) ? `${look}-general` : ""; };
  let styleObserver;
  function yourThumbs() {
    if (hasPhotos()) return [el("img", { src: state.photos.bride, alt: "" }), el("img", { src: state.photos.groom, alt: "" })];
    return [el("span", { class: "arch-ph mini" }), el("span", { class: "arch-ph mini" })];
  }
  // "3D animated, starring Ananya and Arjun from these photos."
  const starring = () => (gift() ? T(`3D animated, starring ${C()} from their photos.`, `3D एनिमेटेड, उनकी फ़ोटो से ${C()} के साथ।`, `3D animated, unki photos se ${C()} ke saath.`)
    : T("3D animated, starring you two from your photos.", "3D एनिमेटेड, आपकी फ़ोटो से आप दोनों के साथ।", "3D animated, aapki photos se aap dono ke saath."));
  function renderStyles() {
    styleObserver?.disconnect();
    if (ANNIV) {
      if (A.look !== LOOKS[0][0]) A.look = LOOKS[0][0];
      if (!VIBES.some(([v]) => v === A.vibe)) A.vibe = DEFAULT_VIBE;
      save();
      return [...H(T("How should the film feel?", "फ़िल्म का अंदाज़ कैसा हो?", "Film ka andaaz kaisa ho?"), starring()),
        chips("vibe", VIBES, Object.assign(() => save(), { toggle: false }), T("Feel", "अंदाज़", "Andaaz"))];
    }
    const viewed = new Set();
    styleObserver = "IntersectionObserver" in window ? new IntersectionObserver((list) => list.forEach((e) => {
      const v = e.target;
      if (e.intersectionRatio >= 0.6) { if (v.preload === "none") v.preload = "auto"; v.play?.().catch(() => {}); }
      else v.pause?.();
    }), { threshold: [0, 0.6] }) : null;
    if (ONE_LOOK && A.look !== LOOKS[0][0]) { A.look = LOOKS[0][0]; if (!A.vibe) A.vibe = DEFAULT_VIBE; save(); } // the only look: start chosen
    // looks with a sample for their tradition first
    const looks = [...LOOKS].sort((a, b) => Number(Boolean(clipName(b[0]).endsWith(tradKey()) && tradKey())) - Number(Boolean(clipName(a[0]).endsWith(tradKey()) && tradKey())));
    const box = el("div", { class: "styles" });
    let first = true;
    const draw = () => {
      box.replaceChildren(...looks.map(([v, icon, en, hi, hg, den, dhi, dhg]) => {
        const name = clipName(v);
        const clip = el("div", { class: `clip${name ? "" : " none"}` });
        if (name) {
          const vid = el("video", { muted: true, playsinline: true, loop: true, preload: first ? "metadata" : "none", poster: `/movie/samples/${name}.webp`, src: `/movie/samples/${name}.mp4`, "aria-label": T("Sample film", "सैंपल फ़िल्म", "Sample film") });
          vid.muted = true;
          vid.addEventListener("timeupdate", () => { if (vid.currentTime >= 2 && !viewed.has(v)) { viewed.add(v); track("movie_style_view", { look: v }); } });
          clip.append(vid, el("span", { class: "tag" }, T("Sample film", "सैंपल फ़िल्म", "Sample film")));
          styleObserver?.observe(vid);
        } else if (hasPhotos()) clip.append(el("img", { class: "own", src: state.photos.bride, alt: "" }));
        first = false;
        const ins = samples.inputs.includes(v)
          ? [el("img", { src: `/movie/samples/${v}-in-1.webp`, alt: "", loading: "lazy" }), el("img", { src: `/movie/samples/${v}-in-2.webp`, alt: "", loading: "lazy" })]
          : [el("span"), el("span")];
        const on = A.look === v;
        return el("div", {},
          el("button", { type: "button", class: "style-card", "aria-pressed": String(on), onclick: () => { A.look = v; if (!A.vibe) A.vibe = DEFAULT_VIBE; state.jhalak = state.jhalak?.status === "ok" || state.jhalak?.status === "limit" ? state.jhalak : null; save(); draw(); syncFoot(); } },
            el("span", { class: "head" }, el("b", {}, T(en, hi, hg), el("br"), el("small", {}, T(den, dhi, dhg))), el("span", { class: "tick", "aria-hidden": "true" }, on ? svg("check", 16) : "")),
            el("span", { class: `sample${name ? "" : " none"}` }, el("span", { class: "ins", "aria-hidden": "true" }, ...ins), el("span", { class: "arrow", "aria-hidden": "true" }, "→"), clip),
            el("span", { class: "yours" }, ...yourThumbs(), el("span", {}, T("Your film: you two in this look", "आपकी फ़िल्म: आप दोनों इसी लुक में", "Aapki film: aap dono isi look mein")))),
          on ? el("div", { class: "vibes" }, el("span", { class: "label" }, ONE_LOOK ? T("Pick one", "एक चुनिए", "Ek chuniye") : T("And the feel?", "और अंदाज़?", "Aur andaaz?")),
            chips("vibe", VIBES, Object.assign(() => { save(); drawVibe(); vibeBox.scrollIntoView?.({ block: "nearest", behavior: "smooth" }); }, { toggle: false }), T("Feel", "अंदाज़", "Andaaz")), vibeBox) : null);
      }));
    };
    draw(); drawVibe();
    if (ONE_LOOK) return [...H(gift() ? T("How should the film feel?", "फ़िल्म का अंदाज़ कैसा हो?", "Film ka andaaz kaisa ho?") : T("How should your film feel?", "आपकी फ़िल्म का अंदाज़ कैसा हो?", "Aapki film ka andaaz kaisa ho?"), starring()), box];
    return [...H(T("Pick your film's look", "अपनी फ़िल्म का लुक चुनिए", "Apni film ka look chuniye"),
      ["These are sample films. Your film uses your photos.", "ये सैंपल फ़िल्में हैं। आपकी फ़िल्म आपकी फ़ोटो से बनेगी।", "Ye sample filmein hain. Aapki film aapki photo se banegi."]), box];
  }

  // ---------- 5. the teaser card: drawn on this phone, no AI, free ----------
  const CARD_W = 1080, CARD_H = 1350;
  const imgCache = new Map();
  function loadImg(src) {
    if (!src) return null;
    if (imgCache.has(src)) return imgCache.get(src);
    const i = new Image(); i.src = src; imgCache.set(src, i); return i;
  }
  const SLOTS = [{ role: "bride", x: 110, y: 250, w: 410, h: 600 }, { role: "groom", x: 560, y: 250, w: 410, h: 600 }];
  function archPath(g, { x, y, w, h }) {
    const r = w / 2;
    g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + r); g.arc(x + r, y + r, r, Math.PI, 0); g.lineTo(x + w, y + h); g.closePath();
  }
  // One look for every film style: the brand's title card (maroon ground, gold zari hairlines, the two of them in
  // jharokha arches, names in Rozha One). Drawn here on the phone; no AI.
  const BRAND = { bg: ["#7A1F2B", "#3E0E16"], ink: "#FBF6EC", gold: "#D7B263", soft: "rgba(215,178,99,.55)" };
  function drawCard(canvas) {
    const g = canvas.getContext("2d");
    const t = BRAND;
    const grd = g.createRadialGradient(CARD_W / 2, CARD_H * 0.38, 80, CARD_W / 2, CARD_H * 0.45, CARD_H * 0.8);
    grd.addColorStop(0, t.bg[0]); grd.addColorStop(1, t.bg[1]);
    g.fillStyle = grd; g.fillRect(0, 0, CARD_W, CARD_H);
    // a thin gold frame, like zari edging
    g.strokeStyle = t.soft; g.lineWidth = 2; g.strokeRect(44, 44, CARD_W - 88, CARD_H - 88);
    // The animated look: their First Look picture in one wide arch once it exists, else two empty arches.
    // Their real photos never go on an animated film's card (the film won't look like that).
    const real = A.look === "realistic";
    const jImg = !real && state.jhalak?.image ? loadImg(state.jhalak.image) : null;
    if (jImg && jImg.complete && jImg.naturalWidth) {
      const s = { x: SLOTS[0].x, y: SLOTS[0].y, w: SLOTS[1].x + SLOTS[1].w - SLOTS[0].x, h: SLOTS[0].h };
      g.save(); archPath(g, { ...s, w: s.w }); g.clip();
      const sc = Math.max(s.w / jImg.naturalWidth, s.h / jImg.naturalHeight);
      const dw = jImg.naturalWidth * sc, dh = jImg.naturalHeight * sc;
      g.drawImage(jImg, s.x - (dw - s.w) / 2, s.y - (dh - s.h) * 0.25, dw, dh); g.restore();
      g.save(); archPath(g, s); g.strokeStyle = t.gold; g.lineWidth = 3; g.stroke(); g.restore();
    } else SLOTS.forEach((s) => {
      g.save(); archPath(g, s); g.fillStyle = "rgba(251,246,236,.08)"; g.fill(); g.clip();
      const img = real ? loadImg(state.photos[s.role]) : null;
      if (img && img.complete && img.naturalWidth) {
        const sc = Math.max(s.w / img.naturalWidth, s.h / img.naturalHeight);
        const dw = img.naturalWidth * sc, dh = img.naturalHeight * sc;
        const c = state.crop[s.role] || { x: 0.5, y: 0.15 };
        g.drawImage(img, s.x - (dw - s.w) * c.x, s.y - (dh - s.h) * c.y, dw, dh);
      } else {
        g.fillStyle = t.ink; g.globalAlpha = 0.6; g.font = `40px "Rozha One", Georgia, serif`; g.textAlign = "center";
        g.fillText(s.role === "bride" ? T("Bride", "दुल्हन", "Dulhan") : T("Groom", "दूल्हा", "Dulha"), s.x + s.w / 2, s.y + s.h / 2);
      }
      g.restore();
      g.save(); archPath(g, s); g.strokeStyle = t.gold; g.lineWidth = 3; g.stroke();
      archPath(g, { x: s.x - 14, y: s.y - 14, w: s.w + 28, h: s.h + 14 }); g.strokeStyle = t.soft; g.lineWidth = 1.5; g.stroke(); g.restore();
    });
    // names and the line
    g.fillStyle = t.ink; g.textAlign = "center"; g.textBaseline = "alphabetic";
    const names = `${(A.bride || "").trim() || T("Dulhan", "दुल्हन", "Dulhan")} & ${(A.groom || "").trim() || T("Dulha", "दूल्हा", "Dulha")}`;
    let size = 96;
    const face = (n) => `${n}px "Rozha One", "Tiro Devanagari Hindi", Georgia, serif`;
    g.font = face(size);
    while (g.measureText(names).width > 920 && size > 40) { size -= 4; g.font = face(size); }
    g.fillText(names, CARD_W / 2, 1015);
    g.strokeStyle = t.gold; g.lineWidth = 2; g.beginPath(); g.moveTo(CARD_W / 2 - 90, 1052); g.lineTo(CARD_W / 2 + 90, 1052); g.stroke();
    g.font = "600 44px Mukta, sans-serif"; g.fillStyle = t.gold;
    g.fillText(T("Our film is coming", "हमारी फ़िल्म आ रही है", "Hamari film aa rahi hai"), CARD_W / 2, 1112);
    g.font = "400 30px Mukta, sans-serif"; g.fillStyle = t.ink; g.globalAlpha = 0.8;
    g.fillText(SITE_LINK, CARD_W / 2, 1200);
    // corner label: honest about what this is
    const label = T("Sample frame: the film is made after you order", "सैंपल फ़्रेम: फ़िल्म ऑर्डर के बाद बनेगी", "Sample frame: film order ke baad banegi");
    g.globalAlpha = 1; g.font = "600 26px Mukta, sans-serif";
    const lw = g.measureText(label).width + 36;
    g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.roundRect ? g.roundRect(CARD_W - lw - 70, 90, lw, 48, 14) : g.rect(CARD_W - lw - 70, 90, lw, 48); g.fill();
    g.fillStyle = t.ink; g.textAlign = "left"; g.fillText(label, CARD_W - lw - 52, 123);
  }
  function teaser({ mini = false, drag = false } = {}) {
    const canvas = el("canvas", { width: String(CARD_W), height: String(CARD_H), role: "img", "aria-label": T("Your teaser card", "आपका टीज़र कार्ड", "Aapka teaser card") });
    const wrap = el("div", { class: `teaser${mini ? " mini" : ""}` }, canvas);
    const paint = () => drawCard(canvas);
    paint();
    // redraw once photos decode and fonts arrive
    [...SLOTS.map((s) => state.photos[s.role]), state.jhalak?.image].forEach((src) => { const i = loadImg(src); if (i && !i.complete) i.addEventListener("load", paint, { once: true }); });
    if (document.fonts?.load) Promise.all([document.fonts.load('96px "Rozha One"'), document.fonts.load('96px "Rozha One"', "दुल्हन"), document.fonts.load("600 44px Mukta")]).then(paint).catch(() => {});
    canvas._paint = paint;
    if (drag) {
      let d = null;
      const pt = (e) => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * (CARD_W / r.width), y: (e.clientY - r.top) * (CARD_H / r.height) }; };
      canvas.addEventListener("pointerdown", (e) => {
        const p = pt(e); const s = SLOTS.find((s) => p.x >= s.x && p.x <= s.x + s.w && p.y >= s.y && p.y <= s.y + s.h);
        if (!s || !state.photos[s.role] || A.look !== "realistic") return;
        d = { s, p, c: { ...(state.crop[s.role] || { x: 0.5, y: 0.15 }) } }; canvas.setPointerCapture(e.pointerId);
      });
      canvas.addEventListener("pointermove", (e) => {
        if (!d) return; const p = pt(e);
        const nx = Math.min(1, Math.max(0, d.c.x - (p.x - d.p.x) / d.s.w));
        const ny = Math.min(1, Math.max(0, d.c.y - (p.y - d.p.y) / d.s.h));
        state.crop[d.s.role] = { x: nx, y: ny }; requestAnimationFrame(paint);
      });
      const end = () => { if (d) { d = null; save(); } };
      canvas.addEventListener("pointerup", end); canvas.addEventListener("pointercancel", end);
    }
    return wrap;
  }
  /// The card as a JPEG of at most 300 KB.
  const waBtn = (label, onclick, ghost) => el("button", { type: "button", class: `btn wa block${ghost ? " ghost" : ""}`, onclick }, svg("wa", 22), label);

  // ---------- 6. names ----------
  function renderNames() {
    // A small link for the optional pet names, so the screen asks for just the two names (open if already given).
    const nickField = (label, ph) => {
      const f = field(label, "nicknames", { ph });
      if ((A.nicknames || "").trim()) return f;
      f.hidden = true;
      const more = el("button", { type: "button", class: "linkbtn inline small", onclick: () => { more.remove(); f.hidden = false; f.querySelector("input").focus(); } },
        ANNIV ? T("+ What the family calls them", "+ घर में उन्हें क्या बुलाते हैं", "+ Ghar mein unhe kya bulate hain") : gift() ? T("+ What they call each other", "+ एक-दूसरे को क्या बुलाते हैं", "+ Ek doosre ko kya bulate hain") : T("+ What you call each other", "+ एक-दूसरे को क्या बुलाते हैं", "+ Ek doosre ko kya bulate ho"));
      return el("div", {}, more, f);
    };
    // Their tradition, on the same screen: optional chips, the 16 regions folded away.
    const tradition = el("div", { class: "trad" },
      el("span", { class: "label" }, ANNIV ? T("Their wedding tradition (optional)", "उनकी शादी की रीति (वैकल्पिक)", "Unki shaadi ki reeti (optional)") : T("Wedding tradition (optional)", "शादी की रीति (वैकल्पिक)", "Shaadi ki reeti (optional)")),
      chips("tradition", TRADITIONS, () => {}, T("Tradition", "रीति", "Reeti")),
      el("details", { class: "region-more", ...(A.region ? { open: true } : {}) },
        el("summary", {}, T("Region (optional)", "क्षेत्र (वैकल्पिक)", "Region (optional)")),
        chips("region", REGIONS, () => {}, T("Region", "क्षेत्र", "Region"))));
    const title = gift() ? K(T("What are the bride and groom's names?", "दुल्हन और दूल्हे का नाम?", "Dulhan aur dulhe ka naam?"), T("What are their names?", "उनके नाम क्या हैं?", "Unke naam kya hain?"))
      : T("What are your names?", "आप दोनों के नाम?", "Aap dono ke naam?");
    const hint = ["They go on the film's title cards.", "नाम फ़िल्म के टाइटल में आएँगे।", "Naam film ke title mein aayenge."];
    if (ANNIV) return [...H(title, hint),
      field(({ parents: ["Mummy's name", "मम्मी का नाम", "Mummy ka naam"], grandparents: ["Dadi's or Nani's name", "दादी या नानी का नाम", "Dadi ya Nani ka naam"] })[state.picks.who] || ["Wife's name", "पत्नी का नाम", "Patni ka naam"], "bride", { ph: ["Sunita", "सुनीता", "Sunita"], max: 60 }),
      field(({ parents: ["Papa's name", "पापा का नाम", "Papa ka naam"], grandparents: ["Dada's or Nana's name", "दादा या नाना का नाम", "Dada ya Nana ka naam"] })[state.picks.who] || ["Husband's name", "पति का नाम", "Pati ka naam"], "groom", { ph: ["Ramesh", "रमेश", "Ramesh"], max: 60 }),
      field(["Year they married (optional)", "शादी का साल (वैकल्पिक)", "Shaadi ka saal (optional)"], "weddingYear", { ph: ["1986", "1986", "1986"], max: 4, type: "text", small: ["The film opens in the look of that year.", "फ़िल्म उसी ज़माने के अंदाज़ में शुरू होती है।", "Film usi zamaane ke andaaz mein shuru hoti hai."], onInput: () => syncFoot() }),
      nickField(["What does the family call them?", "घर में उन्हें क्या बुलाते हैं?", "Ghar mein unhe kya bulate hain?"], ["Mummy-Papa", "मम्मी-पापा", "Mummy-Papa"]),
      tradition];
    return [...H(title, hint),
      field(["Bride's name", "दुल्हन का नाम", "Dulhan ka naam"], "bride", { ph: ["Ananya", "अनन्या", "Ananya"], max: 60 }),
      field(["Groom's name", "दूल्हे का नाम", "Dulhe ka naam"], "groom", { ph: ["Arjun", "अर्जुन", "Arjun"], max: 60 }),
      nickField(gift() ? ["What do they call each other?", "एक-दूसरे को क्या बुलाते हैं?", "Ek doosre ko kya bulate hain?"] : ["What do you call each other?", "एक-दूसरे को क्या बुलाते हैं?", "Ek doosre ko kya bulate ho?"], ["Annu and Juju", "अन्नू और जुजु", "Annu aur Juju"]),
      tradition];
  }

  // ---------- 7. email (required: the film link is sent there) and an optional WhatsApp number ----------
  const digits = () => (state.contact.phone || "").replace(/\D/g, "");
  function fullPhone() {
    let d = digits();
    const cc = (state.contact.cc || "+91").replace(/[^\d+]/g, "") || "+91";
    if (cc === "+91") { if (d.length === 11 && d.startsWith("0")) d = d.slice(1); if (d.length === 12 && d.startsWith("91")) d = d.slice(2); }
    return { cc, d, full: `${cc}${d}` };
  }
  const emailOf = () => (state.contact.email || "").trim();
  const phoneGiven = () => fullPhone().d.length > 0;
  const phoneOut = () => (phoneGiven() ? fullPhone().full : ""); // the number to send, or "" when they left it empty
  function contactError() {
    if (!emailOf()) return T("Add your email. Your film link is sent there.", "अपना ईमेल लिखें। फ़िल्म का लिंक वहीं आएगा।", "Apna email likhein. Film ka link wahin aayega.");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(emailOf())) return T("That email doesn't look right.", "ईमेल सही नहीं लग रहा।", "Email sahi nahi lag raha.");
    if (phoneGiven()) {
      const { cc, d } = fullPhone();
      if (!(cc === "+91" ? /^[6-9]\d{9}$/.test(d) : d.length >= 6 && d.length <= 14)) return T("That WhatsApp number doesn't look right. You can also leave it empty.", "WhatsApp नंबर सही नहीं लग रहा। चाहें तो खाली छोड़ दें।", "WhatsApp number sahi nahi lag raha. Chahein to khaali chhod dein.");
    }
    return "";
  }
  function phoneRow() {
    const input = el("input", { type: "tel", inputmode: "numeric", autocomplete: "tel-national", placeholder: "98765 43210", value: state.contact.phone || "", "aria-label": T("WhatsApp number", "WhatsApp नंबर", "WhatsApp number"),
      oninput: (e) => { state.contact.phone = e.target.value; save(); syncFoot(); } });
    const row = el("div", { class: "phone-row" });
    const drawCc = (editing) => {
      const cc = editing
        ? el("input", { type: "tel", class: "cc-in", inputmode: "tel", value: state.contact.cc || "+", "aria-label": T("Country code", "देश का कोड", "Country code"),
          oninput: (e) => { state.contact.cc = `+${e.target.value.replace(/\D/g, "").slice(0, 4)}`; save(); } })
        : el("button", { type: "button", class: "cc", "aria-label": T("Country code, tap to change", "देश का कोड, बदलने के लिए छुएँ", "Country code, badalne ke liye tap karein"), onclick: () => { drawCc(true); row.querySelector(".cc-in").focus(); } }, state.contact.cc || "+91");
      row.replaceChildren(cc, input);
    };
    drawCc(false);
    return row;
  }
  function renderContact() {
    const email = el("input", { type: "email", autocomplete: "email", inputmode: "email", autocapitalize: "none", autocorrect: "off", spellcheck: "false", placeholder: "you@gmail.com", value: state.contact.email || "", oninput: (e) => { state.contact.email = e.target.value; save(); syncFoot(); } });
    // Ticked for them by default (they can untick it; every email has a one-click unsubscribe). In Europe and the UK,
    // where a pre-ticked box doesn't count as consent, it starts unticked. Set once; their own tap is kept after that.
    if (state.remindAsked !== 3) { state.remind = !W.ads.asks(); state.remindAsked = 3; }
    return [...H(T("Where should we send the film?", "फ़िल्म कहाँ भेजें?", "Film kahan bhejein?"),
      ["Your free First Look and the film link come here. Your answers are saved to it too, so you can finish later.", "आपकी मुफ़्त पहली झलक और फ़िल्म का लिंक यहीं आएगा। आपके जवाब भी इसी पर सेव रहेंगे, बाद में पूरा कर सकते हैं।", "Aapki free Pehli Jhalak aur film ka link yahin aayega. Aapke jawab bhi isi pe save rahenge, baad mein poora kar sakte hain."]),
      el("label", { class: "field" }, el("span", {}, T("Email", "ईमेल", "Email")), email),
      el("div", { class: "field" }, el("span", {}, T("WhatsApp number (optional)", "WhatsApp नंबर (वैकल्पिक)", "WhatsApp number (optional)")), phoneRow()),
      el("label", { class: "check" }, el("input", { type: "checkbox", checked: state.remind, onchange: (e) => { state.remind = e.target.checked; save(); } }),
        el("span", {}, T("Remind me about my film: up to 6 emails in 2 weeks, and 2 WhatsApps if I add my number. Stops when I order.", "मेरी फ़िल्म की याद दिलाएँ: 2 हफ़्ते में ज़्यादा से ज़्यादा 6 ईमेल, और नंबर दिया तो 2 WhatsApp। ऑर्डर करते ही बंद।", "Meri film ki yaad dilana: 2 hafte mein max 6 email, aur number diya to 2 WhatsApp. Order karte hi band."))),
      privacyLine(["No spam, never shared. Unsubscribe anytime.", "कोई स्पैम नहीं, किसी को नहीं दिया जाता। कभी भी बंद करें।", "Koi spam nahi, kisi ko share nahi. Kabhi bhi band karein."])];
  }
  /// Saves the email (and number, if given) before the First Look. Never blocks the flow: if it can't be saved,
  /// they carry on (and the First Look screen is skipped, because the server needs the saved lead).
  async function saveLead() {
    const phone = phoneOut();
    const key = JSON.stringify([phone, emailOf(), state.remind, `${A.bride || ""}&${A.groom || ""}`]); // new names, new lead: a creator's next couple gets their own First Look
    if (state.leadFor === key && state.lead) return;
    try {
      const r = await W.api("movie-lead", { body: { src: W.source(), device: W.device(), phone, email: emailOf(), remind: Boolean(state.remind), names: `${A.bride || ""} & ${A.groom || ""}`, lang: cur, gift: gift(), ref: state.ref || "", ads: W.ads.payload(), ...(CLIENT() ? { client: true, code: lookCode() } : {}), ...(ANNIV ? { kind: "anniversary" } : {}) } });
      if (r.id) { state.lead = r.id; state.leadFor = key; save(); W.ads.event("Lead", { content_name: "Shaadi Movie First Look" }, r.id); track("movie_lead", { lang: cur, gift: gift() }); }
    } catch {}
  }

  // ---------- 7b. the free Pehli Jhalak (one AI still per email, only on tapping the button) ----------
  let jBusy = false;
  let jStart = 0;
  let barTimer = 0;
  const jMsg = { failed: () => T("That didn't come out right, sorry. Try once more, it's free.", "ठीक से नहीं बना, माफ़ी। एक बार और, मुफ़्त है।", "Theek se nahi bana, sorry. Ek baar aur, free hai."),
    failedFinal: () => T("That didn't come out right, sorry. You can still order your film: it's made after you order.", "ठीक से नहीं बना, माफ़ी। आप फिर भी फ़िल्म ऑर्डर कर सकते हैं: वह ऑर्डर के बाद बनती है।", "Theek se nahi bana, sorry. Aap phir bhi film order kar sakte hain: woh order ke baad banti hai."),
    // This email already used its free tries earlier (both didn't come out right): say so, not "it failed just now".
    usedUp: () => T("Your free First Look was already tried on this email, so we can't make another. You can still order: you approve how the two of you look before the film is made, and there's a 7-day money-back guarantee.",
      "इस ईमेल पर मुफ़्त पहली झलक पहले ही आज़माई जा चुकी है, इसलिए दोबारा नहीं बन सकती। आप फिर भी ऑर्डर कर सकते हैं: फ़िल्म बनने से पहले आप ख़ुद मंज़ूर करते हैं कि आप कैसे दिखेंगे, और 7 दिन की पैसे-वापसी गारंटी है।",
      "Is email pe free Pehli Jhalak pehle hi try ho chuki hai, isliye dobara nahi ban sakti. Aap phir bhi order kar sakte hain: film banne se pehle aap khud approve karte hain ki aap kaise dikhenge, aur 7 din ki paisa-wapsi guarantee hai."),
    limitShown: () => T("Here's the First Look we made for you. The full film is waiting.", "यह रही आपके लिए बनी पहली झलक। पूरी फ़िल्म आपका इंतज़ार कर रही है।", "Yeh rahi aapke liye bani Pehli Jhalak. Poori film aapka intezaar kar rahi hai."),
    limitGone: () => T("You've already had your free First Look on this email. The full film is waiting.", "इस ईमेल पर आपकी मुफ़्त पहली झलक बन चुकी है। पूरी फ़िल्म आपका इंतज़ार कर रही है।", "Is email pe aapki free Pehli Jhalak ban chuki hai. Poori film aapka intezaar kar rahi hai."),
    limit: () => T("Here's the First Look you made earlier (one free per email). Changed something since, like glasses? Tap \"Not quite\" below for one free fix with your new choices.", "यह रही आपकी पहले बनी पहली झलक (हर ईमेल पर एक मुफ़्त)। तब से कुछ बदला, जैसे चश्मा? नीचे \"पूरी तरह नहीं\" दबाएँ, आपकी नई पसंद के साथ एक बार मुफ़्त ठीक करेंगे।", "Yeh rahi aapki pehle bani Pehli Jhalak (har email pe ek free). Tab se kuch badla, jaise chashma? Neeche \"Poori tarah nahi\" dabao, nayi choices ke saath ek baar free theek karenge."),
    daily: () => T("Today's free First Looks are done. You can still order your film: it's made after you order.", "आज की मुफ़्त पहली झलकें ख़त्म हो गईं। आप फिर भी फ़िल्म ऑर्डर कर सकते हैं।", "Aaj ki free Pehli Jhalak khatam ho gayi. Aap phir bhi film order kar sakte hain."),
    soon: () => T("First Looks open very soon", "पहली झलक बहुत जल्द शुरू होगी", "Pehli Jhalak bahut jald shuru hogi") };
  async function makeJhalak(opts = {}) {
    if (opts instanceof Event) opts = {};
    if (jBusy || !A.look || !state.lead) return;
    if (!hasPhotos()) { toast(T("Add both photos first.", "पहले दोनों फ़ोटो जोड़ें।", "Pehle dono photo add karein.")); return show(STEPS.findIndex((s) => s.id === "photos")); }
    if (!cfg?.features?.movie) { state.jhalak = { status: "soon" }; return redrawJhalak(); }
    jBusy = true; jStart = Date.now(); redrawJhalak();
    track("movie_jhalak_request", { look: A.look });
    try {
      const r = await W.api("movie-poster", { quiet: true, body: { kind: "jhalak", device: W.device(), lead: state.lead, code: lookCode(), bride: state.photos.bride, groom: state.photos.groom, consent: true, style: A.vibe || DEFAULT_VIBE, look: A.look, format: state.format === "wide" ? "wide" : "tall", bride_name: A.bride, groom_name: A.groom, bride_looks: A.brideLooks || "", groom_looks: A.groomLooks || "", ...(ANNIV ? { occasion: "anniversary" } : {}), ...(opts.skip_check ? { skip_check: true } : {}), ...(opts.redo ? { redo: true } : {}) } });
      state.jhalak = { status: "ok", image: r.image, ...(opts.redo ? { redone: true, firstImage: state.jhalak?.image || "" } : {}) };
      if (r.bonus) setBonus(r.bonus);
      track("movie_jhalak_ready", { seconds: Math.round((Date.now() - jStart) / 1000), ...(opts.redo ? { redo: true } : {}) });
    } catch (e) {
      const c = e.data?.code;
      if (c === "photo_check") { state.jhalak = { status: "check", bride: e.data.bride || "ok", groom: e.data.groom || "ok" }; track("movie_photo_check", { why_b: e.data.bride || "ok", why_g: e.data.groom || "ok" }); }
      else if (c === "redo_failed" || (opts.redo && state.jhalak?.image)) { state.jhalak = { ...state.jhalak, status: "ok", redone: true, fb: "sent" }; toast(T("We couldn't fix it this time, sorry. Your film will follow your notes.", "इस बार ठीक नहीं हो पाया, माफ़ी। आपकी फ़िल्म आपकी बातों के हिसाब से बनेगी।", "Is baar theek nahi ho paya, sorry. Aapki film aapki baaton ke hisaab se banegi.")); }
      else if (c === "limit") { state.jhalak = { status: "limit", image: e.data.image || state.jhalak?.image || "", ...(typeof e.data.redo === "boolean" ? { redone: !e.data.redo } : {}) }; track("movie_jhalak_limited", {}); }
      else if (c === "tries") { state.jhalak = { status: "failed", retry: false, used: true }; track("movie_jhalak_failed", { final: true }); }
      else if (c === "daily") { state.jhalak = { status: "daily" }; track("movie_jhalak_limited", { daily: true }); }
      else if (c === "closed") state.jhalak = { status: "soon" };
      else if (c === "missing_prereqs") { state.lead = ""; state.leadFor = ""; await saveLead(); state.jhalak = { status: "failed", retry: Boolean(state.lead) }; }
      else { state.jhalak = { status: "failed", retry: e.data?.retry !== false && (state.jhalak?.status !== "failed") }; track("movie_jhalak_failed", {}); }
    } finally { jBusy = false; save(); redrawJhalak(); }
  }
  const STAGES = [
    [() => T("Matching your faces", "आपके चेहरे मिला रहे हैं", "Aapke chehre mila rahe hain"), 0],
    [() => T("Setting the light", "रोशनी सजा रहे हैं", "Roshni saja rahe hain"), 9000],
    [() => T("Adding the film grain", "फ़िल्म का रंग चढ़ा रहे हैं", "Film ka rang chadha rahe hain"), 20000],
  ];
  function progressView() {
    const rows = STAGES.map(([label]) => el("li", {}, el("span", { class: "st-dot" }), el("span", {}, label())));
    const list = el("ol", { class: "jstages" }, ...rows);
    const slowP = el("p", { class: "wait-slow", hidden: true }, T("This is taking longer than usual. It's still working: please keep this page open.", "सामान्य से ज़्यादा समय लग रहा है। काम चल रहा है: कृपया यह पेज खुला रखें।", "Normal se zyada time lag raha hai. Kaam chal raha hai: please yeh page khula rakhein."));
    const helpP = W.helpLine("First Look"); helpP.hidden = true;
    const tick = () => {
      if (!document.body.contains(list)) return clearInterval(barTimer);
      const t = Date.now() - (jStart || Date.now());
      slowP.hidden = t < 60000; helpP.hidden = t < 120000;
      let cur = 0; STAGES.forEach(([, from], k) => { if (t >= from) cur = k; });
      rows.forEach((r, k) => { r.className = k < cur ? "done" : k === cur ? "now" : ""; const d = r.firstChild; d.replaceChildren(k < cur ? svg("check", 14) : ""); });
    };
    clearInterval(barTimer); barTimer = setInterval(tick, 500); setTimeout(tick, 0);
    return el("div", { class: "progress", role: "status" }, el("p", {}, T("Making your First Look. It takes about 30 seconds.", "आपकी पहली झलक बन रही है। लगभग 30 सेकंड लगेंगे।", "Aapki Pehli Jhalak ban rahi hai. Lagbhag 30 second lagenge.")), list, slowP, helpP);
  }
  const redrawJhalak = () => { if (STEPS[at]?.id === "jhalak" && !document.getElementById("wizard").hidden) show(at); };
  const toStory = () => go(1);
  // On the First Look screen: pick the length right there and go straight to paying ("Order my film – ₹X").
  // "Continue to my film" stays below it, for those who want the music, words and screen first.
  const SHORT = { 0.25: ["💌 Invite", "💌 निमंत्रण", "💌 Invite"], 0.5: ["30 sec", "30 सेकंड", "30 sec"], 0.75: ["45 sec", "45 सेकंड", "45 sec"], 1: ["1 min", "1 मिनट", "1 min"], 2: ["2 min", "2 मिनट", "2 min"], 3: ["3 min", "3 मिनट", "3 min"] };
  function orderNow() {
    const box = el("div", { class: "jorder" });
    const draw = () => {
      const t = tierOf(state.minutes);
      box.replaceChildren(
        el("p", { class: "jorder-q" }, T("Love it? Get the full film", "पसंद आई? पूरी फ़िल्म बनवाइए", "Pasand aayi? Poori film banwaiye")),
        el("div", { class: "jorder-lens", role: "group", "aria-label": T("Film length", "फ़िल्म की लंबाई", "Film ki length") },
          ...(married() ? TIERS : OFFERS).map((x) => el("button", { type: "button", class: x.pick ? "jlen pick-len" : x.invite ? "jlen inv-len" : "jlen", "aria-pressed": String(x.m === state.minutes),
            onclick: () => { state.minutes = x.m; save(); track("movie_jhalak_length", { minutes: x.m }); draw(); } },
            x.pick ? el("span", { class: "jlen-tag" }, T("⭐ Our pick", "⭐ हमारी सलाह", "⭐ Hamari salah")) : null,
            el("b", {}, L(SHORT[x.m] || x.name)), el("span", { class: "jlen-price" }, ...priceTag(x.sku))))),
        el("button", { type: "button", class: "btn block jorder-go", onclick: () => {
          track("movie_jhalak_order", { minutes: state.minutes, sku: t.sku });
          show(STEPS.findIndex((x) => x.id === "order"));
        } }, (t.invite ? T(`Order my video invite – ${rupees(price(t.sku))}`, `मेरा वीडियो निमंत्रण ऑर्डर करें – ${rupees(price(t.sku))}`, `Mera video invite order karein – ${rupees(price(t.sku))}`)
          : ANNIV ? T(`Order the film – ${rupees(price(t.sku))}`, `फ़िल्म ऑर्डर करें – ${rupees(price(t.sku))}`, `Film order karein – ${rupees(price(t.sku))}`)
          : T(`Order my film – ${rupees(price(t.sku))}`, `मेरी फ़िल्म ऑर्डर करें – ${rupees(price(t.sku))}`, `Meri film order karein – ${rupees(price(t.sku))}`))));
    };
    draw();
    return box;
  }
  // The First Look as a poster they want to send: their picture, then a maroon title band with their names and
  // "Our Shaadi film · Coming soon". Made on this phone; what they see is exactly what they send.
  const posters = new Map(), posterReady = new Map();
  const coupleNames = () => (ANNIV && !(A.bride || "").trim() && !(A.groom || "").trim() ? (A.nicknames || "").trim() || T("Happy anniversary", "सालगिरह मुबारक", "Saalgirah mubarak")
    : `${(A.bride || "").trim() || K(T("Dulhan", "दुल्हन", "Dulhan"), "")} & ${(A.groom || "").trim() || K(T("Dulha", "दूल्हा", "Dulha"), "")}`.replace(/^ & | & $/g, ""));
  // The poster's title line: "OUR SHAADI FILM", or for an anniversary "38 YEARS TOGETHER" (from the year they married).
  const yearsTogether = () => { const y = Number((A.weddingYear || "").trim()); return y >= 1930 && y <= new Date().getFullYear() ? new Date().getFullYear() - y : 0; };
  const posterTitle = () => (!ANNIV ? T("OUR SHAADI FILM", "हमारी शादी फ़िल्म", "HAMARI SHAADI FILM")
    : yearsTogether() >= 1 ? T(`${yearsTogether()} YEARS TOGETHER`, `${yearsTogether()} साल साथ`, `${yearsTogether()} SAAL SAATH`) : T("AN ANNIVERSARY FILM", "सालगिरह की फ़िल्म", "SAALGIRAH KI FILM"));
  const shareText = () => (CLIENT() && ANNIV ? T(`A first look at your anniversary film 🎬 ${coupleNames()}`, `आपकी सालगिरह की फ़िल्म की पहली झलक 🎬 ${coupleNames()}`, `Aapki saalgirah ki film ki pehli jhalak 🎬 ${coupleNames()}`) : CLIENT() ? T(`A first look at your wedding film 🎬 ${coupleNames()}`, `आपकी शादी की फ़िल्म की पहली झलक 🎬 ${coupleNames()}`, `Aapki shaadi ki film ki pehli jhalak 🎬 ${coupleNames()}`) : ANNIV ? T("An anniversary film is coming soon 🎬 shaadimovie.com/anniversary", "सालगिरह की फ़िल्म जल्द आ रही है 🎬 shaadimovie.com/anniversary", "Saalgirah ki film jald aa rahi hai 🎬 shaadimovie.com/anniversary")
    : T("Our Shaadi film is coming soon 🎬 shaadimovie.com", "हमारी शादी फ़िल्म जल्द आ रही है 🎬 shaadimovie.com", "Hamari Shaadi film jald aa rahi hai 🎬 shaadimovie.com"));
  function jhalakPoster(src) {
    const key = `${src}|${coupleNames()}|${state.lang}|${posterTitle()}`;
    if (!posters.has(key)) posters.set(key, (async () => {
      const pic = await createImageBitmap(await (await fetch(src)).blob());
      if (document.fonts?.load) await Promise.all([document.fonts.load('92px "Rozha One"'), document.fonts.load('92px "Rozha One"', "दुल्हन"), document.fonts.load("600 40px Mukta")]).catch(() => {});
      const W0 = 1080, ih = Math.round(pic.height * W0 / pic.width), band = 380, H0 = ih + band;
      const c = document.createElement("canvas"); c.width = W0; c.height = H0;
      const g = c.getContext("2d"), t = BRAND;
      const grd = g.createRadialGradient(W0 / 2, ih + band * 0.4, 40, W0 / 2, ih + band / 2, W0 * 0.8);
      grd.addColorStop(0, t.bg[0]); grd.addColorStop(1, t.bg[1]);
      g.fillStyle = grd; g.fillRect(0, 0, W0, H0);
      g.drawImage(pic, 0, 0, W0, ih);
      const fade = g.createLinearGradient(0, ih - 160, 0, ih); fade.addColorStop(0, "rgba(62,14,22,0)"); fade.addColorStop(1, t.bg[0]);
      g.fillStyle = fade; g.fillRect(0, ih - 160, W0, 160);
      g.strokeStyle = t.soft; g.lineWidth = 2; g.strokeRect(28, 28, W0 - 56, H0 - 56);
      g.textAlign = "center"; g.fillStyle = t.ink;
      const names = coupleNames(), face = (n) => `${n}px "Rozha One", "Tiro Devanagari Hindi", Georgia, serif`;
      let size = 92; g.font = face(size);
      while (g.measureText(names).width > 940 && size > 40) { size -= 4; g.font = face(size); }
      g.fillText(names, W0 / 2, ih + 120);
      g.strokeStyle = t.gold; g.lineWidth = 2; g.beginPath(); g.moveTo(W0 / 2 - 90, ih + 158); g.lineTo(W0 / 2 + 90, ih + 158); g.stroke();
      g.fillStyle = t.gold; g.font = "600 46px Mukta, sans-serif";
      const hi = /^(hi|mr|bn|ta)$/.test(state.lang); // Indian scripts: no letter spacing
      if ("letterSpacing" in g && !hi) g.letterSpacing = "6px";
      g.fillText(posterTitle(), W0 / 2, ih + 228);
      if ("letterSpacing" in g) g.letterSpacing = "0px";
      g.fillStyle = t.ink; g.font = "600 38px Mukta, sans-serif";
      g.fillText(T("Coming soon", "जल्द आ रही है", "Jald aa rahi hai"), W0 / 2, ih + 282);
      g.globalAlpha = 0.7; g.font = "400 26px Mukta, sans-serif";
      g.fillText(`${SITE_LINK} · ${T("Made with AI", "AI से बनी", "AI se bani")}`, W0 / 2, ih + 336);
      for (const q of [0.88, 0.8, 0.7]) { const b = await new Promise((res) => c.toBlob(res, "image/jpeg", q)); if (b && b.size <= 600 * 1024) return b; }
      return new Promise((res) => c.toBlob(res, "image/jpeg", 0.6));
    })().then((b) => { posterReady.set(key, b); return b; }, (e) => { posters.delete(key); throw e; }));
    return posters.get(key);
  }
  function jhalakShot(src) {
    const img = el("img", { alt: T("Your First Look", "आपकी पहली झलक", "Aapki Pehli Jhalak") });
    // Reserve the poster's size before it is drawn (picture + 380px title band at 1080 wide), so the buttons
    // under it don't jump down when it appears.
    const box = el("div", { class: "shot", style: `--shot-ar:1080/${state.format === "wide" ? 608 + 380 : 1440 + 380}` }, img);
    jhalakPoster(src).then((b) => { img.src = URL.createObjectURL(b); })
      .catch(() => { img.src = src; box.style.setProperty("--shot-ar", state.format === "wide" ? "16/9" : "3/4"); box.append(el("span", { class: "ai" }, T("Made with AI", "AI से बनी", "AI se bani")), el("div", { class: "cap" }, el("b", {}, coupleNames()), el("span", {}, `${posterTitle()} · ${T("Coming soon", "जल्द आ रही है", "Jald aa rahi hai")}`))); });
    return box;
  }
  // ---------- after the First Look: the clean HD posters (₹249) and the living poster (₹349) ----------
  // The free First Look carries a big shaadimovie.com watermark. "Send it on WhatsApp" first offers the clean copy; the
  // watermarked one can still be shared (a small link). What they pay counts toward their film (server: order.js).
  const extraPrice = (sku, d) => cfg?.prices?.[sku]?.rupees || d;
  let extras = null, extrasTimer = 0;
  // The 24-hour HD poster bonus: a film ordered within 24 hours of their own First Look comes with the HD poster pack
  // free. The server keeps the clock (it starts once, when the First Look was ready) and sends {until, now}; this phone
  // only counts down to it, corrected for its own clock. When it ends, the line simply goes away.
  const setBonus = (b) => { state.bonusUntil = b?.until && b?.now ? Date.now() + (b.until - b.now) : 0; save(); };
  let bonusSeen = false;
  function bonusLine() {
    if (!(state.bonusUntil > Date.now()) || !cfg?.sellable?.includes?.("movie_look_hd")) return null;
    const box = el("div", { class: "notice bonus-line", role: "note" });
    const left = () => {
      const ms = state.bonusUntil - Date.now(), h = Math.floor(ms / 3600000), m = Math.max(0, Math.floor((ms % 3600000) / 60000));
      return cur === "hi" ? `${h} घंटे ${m} मिनट` : `${h}h ${m}m`;
    };
    const p = rupees(extraPrice("movie_look_hd", 249));
    const draw = () => {
      if (!box.isConnected && box.dataset.on) return clearInterval(timer); // left the screen
      box.dataset.on = "1";
      if (!(state.bonusUntil > Date.now())) { clearInterval(timer); return box.remove(); }
      box.replaceChildren(el("b", {}, ANNIV ? T(`🎁 Order the film in the next ${left()} → HD poster pack free (${p})`, `🎁 अगले ${left()} में फ़िल्म ऑर्डर करें → HD पोस्टर पैक मुफ़्त (${p})`, `🎁 Agle ${left()} mein film order karein → HD poster pack free (${p})`)
          : T(`🎁 Order your film in the next ${left()} → HD poster pack free (${p})`, `🎁 अगले ${left()} में अपनी फ़िल्म ऑर्डर करें → HD पोस्टर पैक मुफ़्त (${p})`, `🎁 Agle ${left()} mein apni film order karein → HD poster pack free (${p})`)),
        el("span", { class: "small" }, " ", T("No watermark, plus 2 more poster styles, made with your film. Counted from when your First Look was ready.", "बिना वॉटरमार्क, और 2 और पोस्टर स्टाइल, फ़िल्म के साथ। समय आपकी पहली झलक तैयार होने से गिना जाता है।", "Bina watermark, aur 2 aur poster styles, film ke saath. Time aapki Pehli Jhalak ready hone se gina jaata hai.")));
    };
    const timer = setInterval(draw, 30000);
    draw();
    if (!bonusSeen) { bonusSeen = true; track("firstlook_bonus_shown", { hoursLeft: Math.floor((state.bonusUntil - Date.now()) / 3600000) }); W.tally("bonus_shown"); }
    return box;
  }
  async function loadExtras(redraw) {
    if (!state.lead) return;
    try { extras = await W.api("movie-extra", { body: { lead: state.lead } }); } catch { return; }
    setBonus(extras?.bonus);
    if (redraw) redraw();
    clearTimeout(extrasTimer);
    if (["making"].includes(extras?.hd?.status) || ["making"].includes(extras?.live?.status)) extrasTimer = setTimeout(() => loadExtras(redraw), 6000);
  }
  async function buyExtra(sku, btn) {
    track("movie_extra_buy", { sku, gift: gift() });
    W.busy(btn, true, T("Opening secure payment…", "सुरक्षित पेमेंट खुल रहा है…", "Secure payment khul raha hai…"));
    try { await W.buy(sku, { lead: state.lead, back: `${location.pathname}${location.search}#jhalak` }); }
    catch (e) { if (!e.cancelled) toast(e.message); }
    finally { W.busy(btn, false); }
  }
  function extraCard(sku, title, line, media, d, more) {
    const btn = el("button", { type: "button", class: "btn block" }, T(`Get it for ₹${extraPrice(sku, d)}`, `₹${extraPrice(sku, d)} में लें`, `₹${extraPrice(sku, d)} mein lo`));
    btn.onclick = () => buyExtra(sku, btn);
    return el("div", { class: "xcard" }, media, el("div", { class: "xcard-body" }, el("b", {}, title), el("p", {}, line), more || null, btn));
  }
  function extrasSheet(src, shareMarked) {
    track("movie_extra_sheet", { gift: gift() }); W.tally("sheet");
    const vid = el("video", { muted: true, playsinline: true, loop: true, autoplay: true, preload: "metadata", src: "/movie/samples/living-royal.mp4", poster: "/movie/samples/living-royal.webp" });
    vid.muted = true;
    const { close } = W.sheet(T("Share it without the watermark", "बिना वॉटरमार्क के भेजें", "Bina watermark ke bhejo"),
      el("p", { class: "hint" }, T("Your free First Look is a preview. Share the clean one, in HD. Whatever you pay here comes off your film's price later.",
        "आपकी मुफ़्त पहली झलक एक प्रीव्यू है। साफ़, HD वाली भेजिए। यहाँ जो भी देंगे, वह बाद में आपकी फ़िल्म के दाम में से कम हो जाएगा।",
        "Aapki free Pehli Jhalak ek preview hai. Saaf, HD wali bhejo. Yahan jo bhi doge, woh baad mein aapki film ke daam mein se kam ho jayega.")),
      bonusLine(), // ordering the film in time brings the HD pack free: said here too, so nobody pays for it without knowing
      extraCard("movie_look_hd", T("HD poster pack", "HD पोस्टर पैक", "HD poster pack"),
        T("This First Look in HD with no watermark, plus 2 more posters of the two of them in other styles. Ready in about a minute.", "यही पहली झलक HD में बिना वॉटरमार्क, साथ में दो और स्टाइल के 2 पोस्टर। लगभग एक मिनट में तैयार।", "Yahi Pehli Jhalak HD mein bina watermark, saath mein 2 aur styles ke 2 posters. Lagbhag ek minute mein ready."),
        el("img", { src, alt: "", class: "xthumb" }), 249, el("div", { class: "xstyles" },
          el("img", { src: "/movie/samples/hdpack-bollywood.webp", alt: "", loading: "lazy", width: 48, height: 64 }),
          el("img", { src: "/movie/samples/hdpack-fairytale.webp", alt: "", loading: "lazy", width: 48, height: 64 }),
          el("span", {}, T("More styles, like these samples", "और स्टाइल, इन नमूनों जैसे", "Aur styles, in samples jaise")))),
      extraCard("movie_look_live", T("Living poster", "चलता-फिरता पोस्टर", "Living poster"),
        T("This First Look comes alive: a 5-second moving poster for WhatsApp status and Instagram. Ready in a few minutes. (The clip shown is a sample.)", "यही पहली झलक जीवंत: WhatsApp स्टेटस और Instagram के लिए 5 सेकंड का चलता पोस्टर। कुछ मिनट में तैयार। (दिखाई गई क्लिप एक नमूना है।)", "Yahi Pehli Jhalak zinda ho uthegi: WhatsApp status aur Instagram ke liye 5 second ka moving poster. Kuch minute mein ready. (Dikhayi gayi clip ek sample hai.)"),
        vid, 349),
      // next step up: their own wedding website (free to start; premium ₹499), opened in the same language
      married() ? null : el("a", { class: "xnext", href: `${W.PATHS.shaadi}?l=${cur === "hg" ? "en" : cur}`, onclick: () => track("movie_extra_website", {}) },
        el("b", {}, T("Wedding website for your guests", "मेहमानों के लिए शादी की वेबसाइट", "Guests ke liye shaadi ki website")),
        el("span", {}, T(`Events, map, photos and RSVP on your own link. Free to start; premium ₹${extraPrice("shaadi_premium", 499)}.`, `कार्यक्रम, नक्शा, फ़ोटो और RSVP आपके अपने लिंक पर। शुरू करना मुफ़्त; प्रीमियम ₹${extraPrice("shaadi_premium", 499)}।`, `Events, map, photos aur RSVP aapke apne link par. Shuru karna free; premium ₹${extraPrice("shaadi_premium", 499)}.`)), " →"),
      el("button", { type: "button", class: "linkbtn", onclick: () => { close(); track("movie_extra_skip", {}); W.tally("skip"); shareMarked(); } },
        T("Share the preview with the watermark", "वॉटरमार्क वाला प्रीव्यू भेजें", "Watermark wala preview bhejo")));
  }
  // What they bought, with save and share buttons (asks the server again while it's being made)
  let leadShare = null;
  function extrasView(redraw) {
    if (!extras || (!extras.hd && !extras.live)) return null;
    const box = el("div", { class: "xmade" });
    const saveShare = (url, name) => el("button", { type: "button", class: "btn wa block" }, svg("wa", 22), T("Share on WhatsApp", "WhatsApp पर भेजें", "WhatsApp pe bhejo"));
    const wire = (b, url, name) => { b.onclick = async () => { track("movie_extra_share", { name }); try { const blob = await (await fetch(url)).blob(); const r = await W.shareImage(blob, name, shareText()); if (r === "shared" || r === "downloaded") W.tally(r === "shared" ? "hd_shared" : "hd_saved"); } catch { window.open(url, "_blank"); } }; return b; };
    const making = (what) => el("div", { class: "notice" }, el("span", { class: "spin" }), " ", what);
    if (extras.hd) box.append(el("h3", {}, T("Your HD posters", "आपके HD पोस्टर", "Aapke HD posters")),
      extras.hd.status === "done" ? el("div", { class: "xgrid" }, ...extras.hd.images.map((u, i) => el("figure", {}, el("img", { src: u, alt: "" }), wire(saveShare(), u, `shaadi-poster-${i + 1}.jpg`))))
        : extras.hd.status === "failed" ? el("div", { class: "notice bad" }, T("Sorry, your posters couldn't be made. We've been told and will refund you or send them by email.", "माफ़ कीजिए, आपके पोस्टर नहीं बन पाए। हमें पता चल गया है, हम पैसे लौटाएँगे या ईमेल पर भेजेंगे।", "Maaf kijiye, aapke posters nahi ban paye. Humein pata chal gaya hai, hum paise lautayenge ya email pe bhejenge."))
        : making(T("Making your HD posters… about a minute.", "आपके HD पोस्टर बन रहे हैं… लगभग एक मिनट।", "Aapke HD posters ban rahe hain… lagbhag ek minute.")));
    if (extras.live) box.append(el("h3", {}, T("Your living poster", "आपका चलता-फिरता पोस्टर", "Aapka living poster")),
      extras.live.status === "done" ? el("figure", {}, el("video", { src: extras.live.video, controls: true, playsinline: true, loop: true, autoplay: true, muted: true }), wire(saveShare(), extras.live.video, "living-poster.mp4"))
        : extras.live.status === "failed" ? el("div", { class: "notice bad" }, T("Sorry, your living poster couldn't be made. We've been told and will refund you.", "माफ़ कीजिए, आपका पोस्टर नहीं बन पाया। हमें पता चल गया है, हम पैसे लौटाएँगे।", "Maaf kijiye, aapka poster nahi ban paya. Humein pata chal gaya hai, hum paise lautayenge."))
        : making(T("Bringing your poster to life… a few minutes. You can carry on; it'll be here when you come back.", "आपका पोस्टर जीवंत हो रहा है… कुछ मिनट। आप आगे बढ़ सकते हैं, लौटने पर यहीं मिलेगा।", "Aapka poster zinda ho raha hai… kuch minute. Aap aage badh sakte hain, lautne pe yahin milega.")));
    if (extras.hd?.status === "failed" || extras.live?.status === "failed") box.append(W.helpLine("Poster didn't make", state.lead || ""));
    box.append(el("p", { class: "hint small" }, T("What you paid comes off your film's price when you order it.", "जो आपने दिया, वह फ़िल्म ऑर्डर करते समय उसके दाम में से कम हो जाएगा।", "Jo aapne diya, woh film order karte waqt uske daam mein se kam ho jayega.")));
    if (state.lead) box.append(leadShare ||= W.shareCard({ kind: "lead", id: state.lead })); // share and earn (made once, kept as this redraws)
    return box;
  }

  const seenLooks = new Set(); // First Looks already counted as seen on this page load
  function renderJhalak() {
    const j = state.jhalak || {};
    const out = [...H(CLIENT() ? T("The free First Look", "मुफ़्त पहली झलक", "Free Pehli Jhalak") : T("Your free First Look", "आपकी मुफ़्त पहली झलक", "Aapki free Pehli Jhalak"),
      CLIENT() ? ["One still of your couple, in the style you picked. Free, one for each couple, so you can show them before you pay.", "आपके कपल की एक झलक, आपके चुने लुक में। मुफ़्त, हर कपल के लिए एक, ताकि पेमेंट से पहले उन्हें दिखा सकें।", "Aapke couple ki ek jhalak, aapke chune look mein. Free, har couple ke liye ek, taaki payment se pehle unhe dikha sako."] : ANNIV ? ["One still of the two of them, in the feel you picked. Free, once per email.", "उन दोनों की एक झलक, आपके चुने अंदाज़ में। मुफ़्त, हर ईमेल पर एक बार।", "Un dono ki ek jhalak, aapke chune andaaz mein. Free, har email pe ek baar."] :
      ["One still of the two of you, in the style you picked. Free, once per email.", "आप दोनों की एक झलक, आपके चुने लुक में। मुफ़्त, हर ईमेल पर एक बार।", "Aap dono ki ek jhalak, aapke chune look mein. Free, har email pe ek baar."])];
    const slot = el("div", { class: "jhalak" });
    const cont = el("button", { type: "button", class: "btn ghost block", onclick: toStory }, T("Continue to my film", "मेरी फ़िल्म की ओर", "Meri film ki taraf"));
    // Phones only open the share sheet right after a tap, so the picture is made before the tap (jhalakShot starts it).
    // Phones only open the share sheet right after a tap, so the picture is made before the tap (jhalakShot starts it).
    const shareMarked = async (src, btn) => {
      track("movie_jhalak_share", {}); W.tally("tap");
      const text = shareText();
      let blob = posterReady.get(`${src}|${coupleNames()}|${state.lang}|${posterTitle()}`);
      if (!blob) {
        if (btn) btn.disabled = true; toast(T("Getting your picture ready…", "आपकी फ़ोटो तैयार हो रही है…", "Aapki photo ready ho rahi hai…"));
        try { blob = await jhalakPoster(src).catch(async () => (await fetch(src)).blob()); } catch { blob = null; } finally { if (btn) btn.disabled = false; }
      }
      if (!blob) return toast(T("Couldn't get the picture. Please try again.", "फ़ोटो नहीं मिली। फिर से कोशिश करें।", "Photo nahi mili. Phir se try karein."));
      // what really happened: the share sheet finished, was closed, or (no share sheet) the picture was saved
      const result = await W.shareImage(blob, K("our-shaadi-film.jpg", "anniversary-film.jpg"), text).catch(() => "failed");
      const ev = result === "downloaded" ? "saved" : result;
      track("movie_jhalak_share_done", { result: ev }); W.tally(ev);
    };
    // Already bought the HD posters: share those. Otherwise the clean copy is offered first (extrasSheet).
    const share = (src) => waBtn(T("Send it on WhatsApp", "WhatsApp पर भेजें", "WhatsApp pe bhejo"), (ev) => {
      const btn = ev.currentTarget;
      if (btn.disabled) return;
      if (extras?.hd?.status === "done") return document.querySelector("#wz-body .xmade")?.scrollIntoView({ behavior: "smooth", block: "start" });
      if (!state.lead || !cfg?.sellable?.includes?.("movie_look_hd")) return shareMarked(src, btn);
      extrasSheet(src, () => shareMarked(src, btn));
    });
    const redraw = () => { const live = document.querySelector("#wz-body .jhalak"); if (!live || STEPS[at]?.id !== "jhalak") return; const old = live.querySelector(".xmade"), v = extrasView(redraw); if (old) old.replaceWith(...(v ? [v] : [])); else if (v) live.prepend(v); };
    if (!extras && state.lead) loadExtras(redraw);
    if (!jBusy && j.image && (j.status === "ok" || j.status === "limit") && !seenLooks.has(j.image)) { seenLooks.add(j.image); W.tally("shown"); }
    if (jBusy) slot.append(progressView());
    else if (j.status === "check") slot.append(...photoCheckView(j, cont));
    else if (j.status === "ok" && j.image) slot.append(...[jhalakShot(j.image), likeAsk(j), share(j.image), bonusLine(), orderNow(), cont].filter(Boolean));
    // Already had one on this email or phone: show it, and the one free fix-up if it's still unused (it follows their new choices)
    else if (j.status === "limit") slot.append(...[el("div", { class: "notice" }, j.image ? (j.redone === false ? jMsg.limit() : jMsg.limitShown()) : jMsg.limitGone()), j.image ? jhalakShot(j.image) : null,
      j.image && j.redone === false ? likeAsk(j) : null, j.image ? share(j.image) : null, j.image ? bonusLine() : null, orderNow(), cont].filter(Boolean));
    else if (j.status === "daily" || j.status === "soon") slot.append(el("div", { class: "notice" }, j.status === "daily" ? jMsg.daily() : jMsg.soon()), orderNow(), cont);
    else if (j.status === "failed") slot.append(...[el("div", { class: "notice bad" }, j.used ? jMsg.usedUp() : j.retry ? jMsg.failed() : jMsg.failedFinal()),
      j.retry ? el("button", { type: "button", class: "btn block", onclick: makeJhalak }, T("Try once more", "एक बार और", "Ek baar aur")) : null, j.retry ? null : orderNow(), cont].filter(Boolean));
    else slot.append(el("button", { type: "button", class: "btn block", onclick: makeJhalak }, T("Make my free First Look", "मेरी पहली झलक बनाइए", "Meri Pehli Jhalak banao")));
    const made = extrasView(redraw);
    if (made) slot.prepend(made);
    out.push(slot, promiseBox(true));
    return out;
  }

  // ---------- before and after the First Look: "is this photo good enough?" and "do they look like you?" ----------
  // Before: the server has a quick look at the two photos; a face too small, hidden or blurry gives a poor likeness,
  // so they can pick a closer photo or carry on. After: "Do they look like you two?" A "Not quite" says what's off,
  // goes into their film's notes (every scene), and the First Look is made once more with the fix, free.
  const whoName = (w) => (w === "bride" ? K(T("Bride", "दुल्हन", "Dulhan"), T("Wife", "पत्नी", "Patni")) : w === "groom" ? K(T("Groom", "दूल्हा", "Dulha"), T("Husband", "पति", "Pati")) : T("Both", "दोनों", "Dono"));
  const CHECK_WHY = {
    small: () => T("the face is small in the picture", "चेहरा फ़ोटो में छोटा है", "chehra photo mein chhota hai"),
    hidden: () => T("the face is partly hidden or turned away", "चेहरा थोड़ा छिपा या मुड़ा हुआ है", "chehra thoda chhupa ya muda hua hai"),
    blurry: () => T("the photo is blurry or dark", "फ़ोटो धुंधली या अंधेरी है", "photo dhundhli ya andheri hai"),
    many: () => T("there are a few people in it, so we may pick the wrong one", "इसमें कई लोग हैं, हम ग़लत व्यक्ति चुन सकते हैं", "isme kai log hain, hum galat insaan chun sakte hain"),
    none: () => T("we couldn't find a face in it", "इसमें चेहरा नहीं मिला", "isme chehra nahi mila"),
  };
  function photoCheckView(j, cont) {
    const bad = ["bride", "groom"].filter((w) => CHECK_WHY[j[w]]);
    const lines = bad.map((w) => el("li", {}, el("b", {}, `${whoName(w)}: `), CHECK_WHY[j[w]]()));
    const swap = el("button", { type: "button", class: "btn block", onclick: () => { track("movie_photo_check_swap", {}); state.jhalak = null; save(); show(STEPS.findIndex((s) => s.id === "photos")); } },
      T("Use a closer photo", "पास की फ़ोटो लगाएँ", "Paas ki photo lagao"));
    const anyway = el("button", { type: "button", class: "btn ghost block", onclick: () => { track("movie_photo_check_anyway", {}); state.jhalak = null; makeJhalak({ skip_check: true }); } },
      T("Make it anyway", "फिर भी बनाइए", "Phir bhi banao"));
    return [el("div", { class: "notice" },
      el("p", {}, T("Before we make it: a clear, close photo of each face makes the First Look and your film look like you.", "बनाने से पहले: हर चेहरे की साफ़, पास की फ़ोटो से पहली झलक और फ़िल्म आप जैसी दिखती है।", "Banane se pehle: har chehre ki saaf, paas ki photo se Pehli Jhalak aur film aap jaisi dikhti hai.")),
      el("ul", { class: "check-why" }, ...lines)), swap, anyway, cont];
  }
  const FIX_TAGS = [["skin", "Skin colour", "त्वचा का रंग", "Skin ka rang"], ["face", "Face", "चेहरा", "Chehra"], ["hair_face", "Glasses / beard", "चश्मा / दाढ़ी", "Chashma / daadhi"],
    ["hair", "Hair", "बाल", "Baal"], ["age", "Age", "उम्र", "Umar"], ["body", "Body", "शरीर", "Shareer"]];
  async function sendLikeness(fb) {
    return W.api("movie-poster", { quiet: true, body: { kind: "jhalak", device: W.device(), lead: state.lead, code: lookCode(), look: A.look, feedback: fb } });
  }
  // A "Not quite" also goes into the film: the same notes field as the photos step (max 120 letters each).
  function noteForFilm(fb) {
    // "Glasses / beard" means "follow what we picked" when they already said (e.g. "No glasses"), not "same as the photo"
    const picked = /glasses|beard|shav|moustache/i.test(`${A.brideLooks || ""} ${A.groomLooks || ""}`);
    const pickedHair = /hair open|juda|choti/i.test(`${A.brideLooks || ""} ${A.groomLooks || ""}`);
    const what = fb.tags.filter((t) => !(t === "hair_face" && picked) && !(t === "hair" && pickedHair)).map((t) => FIX_TAGS.find((x) => x[0] === t)?.[1].toLowerCase()).filter(Boolean).join(", ");
    const add = [what ? `same ${what} as photo` : "", fb.note].filter(Boolean).join("; ");
    if (!add) return;
    for (const w of fb.whose === "both" ? ["bride", "groom"] : [fb.whose]) {
      const key = `${w}Looks`, have = (A[key] || "").trim();
      if (have.includes(add)) continue;
      A[key] = (have ? `${have}; ${add}` : add).slice(0, 120);
    }
    save();
  }
  function likeAsk(j) {
    const box = el("div", { class: "likeask" });
    const draw = () => {
      if (j.fb === "liked") return box.replaceChildren(el("p", { class: "likeask-done" }, T("Lovely! Your film is made the same way 💛", "बढ़िया! आपकी फ़िल्म भी ऐसे ही बनेगी 💛", "Badhiya! Aapki film bhi aise hi banegi 💛")));
      if (j.fb === "sent") return box.replaceChildren(el("p", { class: "likeask-done" }, T("Thanks, noted for your film.", "धन्यवाद, आपकी फ़िल्म के लिए नोट कर लिया।", "Thanks, aapki film ke liye note kar liya.")));
      if (j.fb !== "fixing") {
        return box.replaceChildren(el("p", { class: "likeask-q" }, ANNIV || CLIENT() ? T("Do they look like the two of them?", "क्या वे दोनों उनके जैसे दिख रहे हैं?", "Kya woh dono unke jaise dikh rahe hain?") : T("Do they look like you two?", "क्या ये आप दोनों जैसे दिख रहे हैं?", "Kya yeh aap dono jaise dikh rahe hain?")),
          el("div", { class: "likeask-row" },
            el("button", { type: "button", class: "btn", onclick: async () => {
              j.fb = "liked"; save(); draw(); track("movie_jhalak_like", { redone: Boolean(j.redone) });
              sendLikeness({ like: true }).catch(() => {});
            } }, T("Yes, love it ❤️", "हाँ, बहुत पसंद ❤️", "Haan, bahut pasand ❤️")),
            el("button", { type: "button", class: "btn ghost", onclick: () => { j.fb = "fixing"; save(); draw(); track("movie_jhalak_notquite", { redone: Boolean(j.redone) }); } },
              T("Not quite", "पूरी तरह नहीं", "Poori tarah nahi"))));
      }
      // "Not quite": whose, what (chips), and their own words
      const fb = j.draft || (j.draft = { whose: "both", tags: [], note: "" });
      const chipRow = (items, on, pick, label) => el("div", { class: "chips", role: "group", "aria-label": label },
        ...items.map(([v, ...names]) => el("button", { type: "button", class: "chip", "aria-pressed": String(on(v)), onclick: () => { pick(v); draw(); } }, T(...names))));
      const note = el("input", { type: "text", maxlength: 200, value: fb.note, autocomplete: "off", "aria-label": T("Anything else?", "और कुछ?", "Aur kuch?"),
        placeholder: T("e.g. she is fairer, he has a rounder face", "जैसे: उनका रंग थोड़ा साफ़ है, उनका चेहरा गोल है", "Jaise: unka rang thoda saaf hai, unka chehra gol hai") });
      note.addEventListener("input", () => { fb.note = note.value; });
      const freeFix = !j.redone;
      const send = el("button", { type: "button", class: "btn block", onclick: async () => {
        fb.note = note.value.trim();
        if (!fb.tags.length && !fb.note) return toast(T("Tap what looks off, or write a line.", "क्या अलग लग रहा है, चुनें या लिखें।", "Kya alag lag raha hai, chuno ya likho."));
        send.disabled = true;
        const body = { like: false, whose: fb.whose, tags: fb.tags, note: fb.note };
        noteForFilm(body);
        track("movie_jhalak_fix", { whose: fb.whose, tags: fb.tags.join(","), redone: Boolean(j.redone) });
        let r = null;
        try { r = await sendLikeness(body); } catch { r = null; }
        j.fb = "sent"; delete j.draft; save();
        if (r?.redo && freeFix) return makeJhalak({ redo: true });
        draw();
      } }, freeFix ? T("Fix my First Look (free)", "मेरी पहली झलक ठीक करें (मुफ़्त)", "Meri Pehli Jhalak theek karo (free)") : T("Save for my film", "फ़िल्म के लिए सेव करें", "Film ke liye save karo"));
      box.replaceChildren(
        el("p", { class: "likeask-q" }, T("What looks off?", "क्या अलग लग रहा है?", "Kya alag lag raha hai?")),
        el("span", { class: "label" }, T("Whose", "किसका", "Kiska")),
        chipRow([["bride", whoName("bride")], ["groom", whoName("groom")], ["both", whoName("both")]].map(([v, n]) => [v, n, n, n]), (v) => fb.whose === v, (v) => { fb.whose = v; }, T("Whose", "किसका", "Kiska")),
        el("span", { class: "label" }, T("What", "क्या", "Kya")),
        chipRow(FIX_TAGS, (v) => fb.tags.includes(v), (v) => { fb.tags = fb.tags.includes(v) ? fb.tags.filter((x) => x !== v) : [...fb.tags, v]; }, T("What", "क्या", "Kya")),
        note,
        el("p", { class: "hint" }, freeFix ? T("We'll make it once more with your fix, and your film will follow it too.", "हम आपके बदलाव के साथ इसे एक बार फिर बनाएँगे, और आपकी फ़िल्म भी उसी हिसाब से बनेगी।", "Hum aapke badlav ke saath ise ek baar phir banayenge, aur aapki film bhi usi hisaab se banegi.")
          : T("Your film will follow this.", "आपकी फ़िल्म इसी हिसाब से बनेगी।", "Aapki film isi hisaab se banegi.")),
        send,
        el("button", { type: "button", class: "btn ghost block", onclick: () => { j.fb = ""; save(); draw(); } }, T("Back", "वापस", "Wapas")));
    };
    draw();
    return box;
  }

  // One free round of changes after they watch the film (server: MOVIE_FREE_EDITS = 1, up to 3 scenes, music or names).
  // Said plainly on the First Look and order screens: the film is made with them, not just for them.
  function promiseBox(fromFirstLook) {
    if (!fromFirstLook && inviteOn()) return el("div", { class: "promise" }, // the invite has no characters step
      el("b", {}, T("Not right? We fix it 💛", "कुछ ठीक नहीं? हम ठीक करेंगे 💛", "Kuch theek nahi? Hum theek karenge 💛")),
      el("p", {}, T("After you watch your invite, one round of changes is free (a scene, the music or the words). Still not happy? Full refund within 7 days (conditions apply).",
        "निमंत्रण देखने के बाद एक राउंड बदलाव मुफ़्त (कोई सीन, संगीत या शब्द)। फिर भी पसंद नहीं? 7 दिन में पूरा पैसा वापस (शर्तें लागू)।",
        "Invite dekhne ke baad ek round changes free (koi scene, music ya shabd). Phir bhi pasand nahi? 7 din mein poora paisa wapas (shartein laagu).")));
    return el("div", { class: "promise" },
      el("b", {}, T("You approve the two of you first 💛", "पहले आप दोनों को आप मंज़ूर करते हैं 💛", "Pehle aap dono ko aap approve karte hain 💛")),
      el("p", {}, fromFirstLook
        ? T("This is a quick first look. After you order, we make the two of you as you'll look in your film, and you approve them, with free changes until it's you. Only then do we make the film. After you watch it, one more round of changes is free, and there's a 7-day money-back guarantee.",
          "यह बस एक झलक है। ऑर्डर के बाद हम आप दोनों को वैसा बनाते हैं जैसे आप फ़िल्म में दिखेंगे, और आप उन्हें मंज़ूर करते हैं, जब तक आप जैसे न लगें बदलाव मुफ़्त। उसके बाद ही फ़िल्म बनती है। देखने के बाद एक और राउंड बदलाव मुफ़्त, और 7 दिन की पैसे-वापसी गारंटी।",
          "Yeh bas ek jhalak hai. Order ke baad hum aap dono ko waisa banate hain jaise aap film mein dikhenge, aur aap unhe approve karte hain, jab tak aap jaise na lagein changes free. Uske baad hi film banti hai. Dekhne ke baad ek aur round changes free, aur 7 din ki paisa-wapsi guarantee.")
        : T("Before we make the film, you approve how the two of you look, with free changes until it's you. After you watch it, one more round of changes is free (up to 3 scenes, the music or the names). Still not happy? Full refund within 7 days (conditions apply).",
          "फ़िल्म बनने से पहले आप मंज़ूर करते हैं कि आप दोनों कैसे दिखेंगे, जब तक आप जैसे न लगें बदलाव मुफ़्त। फ़िल्म देखने के बाद एक और राउंड बदलाव मुफ़्त (3 सीन तक, संगीत या नाम)। फिर भी पसंद नहीं? 7 दिन में पूरा पैसा वापस (शर्तें लागू)।",
          "Film banne se pehle aap approve karte hain ki aap dono kaise dikhenge, jab tak aap jaise na lagein changes free. Film dekhne ke baad ek aur round changes free (3 scenes tak, music ya naam). Phir bhi pasand nahi? 7 din mein poora paisa wapas (shartein laagu).")));
  }

  // ---------- 9. extras: one screen, everything has a default ----------
  const FILM_LANGS = [["en", "English"], ["hinglish", "Hinglish"], ["hi", "हिंदी"], ["mr", "मराठी (Marathi)"], ["ta", "தமிழ் (Tamil)"], ["te", "తెలుగు (Telugu)"], ["bn", "বাংলা (Bengali)"], ["pa", "ਪੰਜਾਬੀ (Punjabi)"], ["gu", "ગુજરાતી (Gujarati)"], ["ml", "മലയാളം (Malayalam)"], ["kn", "ಕನ್ನಡ (Kannada)"]];
  function renderExtras() {
    const sel = el("select", { "aria-label": T("Words on screen", "स्क्रीन पर शब्द", "Screen pe shabd"), onchange: (e) => { state.lang = e.target.value; state.langPicked = true; save(); } },
      ...FILM_LANGS.map(([v, n]) => el("option", { value: v, selected: state.lang === v ? "" : null }, n)));
    sel.value = state.lang;
    const fun = el("details", { class: "more" }, el("summary", {}, T("Add fun details (optional)", "मज़ेदार बातें जोड़ें (वैकल्पिक)", "Mazedaar baatein add karein (optional)")),
      ...FUN.flatMap((s) => [el("span", { class: "label" }, s.title()), pickList(s, { autoNext: false })]));
    if (FUN.some((s) => picked(s))) fun.open = true;
    return [...H(T("Any last touches?", "कुछ और बदलना है?", "Kuch aur badalna hai?"), ["Music, words and screen are already set. Change anything, or carry on.", "संगीत, शब्द और स्क्रीन पहले से तय हैं। जो चाहें बदलें, या आगे बढ़ें।", "Music, shabd aur screen pehle se set hain. Jo chahein badlein, ya aage badhein."]),
      el("span", { class: "label" }, T("Music mood", "संगीत का मूड", "Music ka mood")),
      chips("music", ANNIV
        ? [["romantic", "Romantic", "रोमांटिक", "Romantic"], ["old Hindi film songs feel", "Old Hindi film feel", "पुराने फ़िल्मी गानों जैसा", "Purane filmi gaano jaisa"], ["sufi", "Sufi", "सूफ़ी", "Sufi"], ["classical", "Indian classical", "शास्त्रीय", "Classical"], ["joyful celebration", "Joyful", "खुशनुमा", "Khushnuma"]]
        : [["romantic", "Romantic", "रोमांटिक", "Romantic"], ["royal", "Royal and grand", "शाही", "Shahi"], ["sufi", "Sufi", "सूफ़ी", "Sufi"], ["classical", "Indian classical", "शास्त्रीय", "Classical"], ["upbeat", "Fun and upbeat", "मस्ती भरा", "Masti bhara"]], Object.assign(() => {}, { toggle: false }), T("Music mood", "संगीत का मूड", "Music ka mood")),
      el("label", { class: "field" }, el("span", {}, T("Words on screen", "स्क्रीन पर शब्द", "Screen pe shabd")), sel),
      el("span", { class: "label" }, T("Where will it play?", "कहाँ चलाएँगे?", "Kahan chalayenge?")),
      options(() => state.format, (v) => { state.format = v; }, [["vertical", "📱", ["Phone", "फ़ोन", "Phone"], ["For WhatsApp and Instagram", "WhatsApp-Instagram के लिए", "WhatsApp aur Instagram ke liye"]], ["wide", "📺", ["Big screen", "बड़ी स्क्रीन", "Badi screen"], ANNIV ? ["For the party or TV", "पार्टी या TV के लिए", "Party ya TV ke liye"] : SANGEET_OVER ? ["For a function or TV", "फ़ंक्शन या TV के लिए", "Function ya TV ke liye"] : ["For the sangeet or TV", "संगीत या TV के लिए", "Sangeet ya TV ke liye"]]]),
      ANNIV ? el("div", { class: "grid2" }, field(["Anniversary date", "सालगिरह की तारीख़", "Saalgirah ki date"], "anniversaryDate", { type: "date" }), field(["Their city", "उनका शहर", "Unka shehar"], "weddingCity", { ph: ["Jaipur", "जयपुर", "Jaipur"] }))
        : el("div", { class: "grid2" }, field(["Wedding date", "शादी की तारीख़", "Shaadi ki date"], "weddingDate", { type: "date" }), field(["City", "शहर", "Shehar"], "weddingCity", { ph: ["Udaipur", "उदयपुर", "Udaipur"] })),
      FUN.length ? fun : null];
  }

  // ---------- 10. order ----------
  // A short silent sample clip on each length (tclip-*.mp4: 5 s cut from the sample films). All made with AI.
  const TIER_POSTER = ANNIV ? { movie_45s: "anniv", movie_1: "kavya", movie_2: "royal" } : { movie_45s: "kavya", movie_1: "royal", movie_2: "anniv" };
  function tierThumb(t) {
    const box = el("span", { class: "thumb", "aria-hidden": "true" });
    if (samples.tiers.includes(t.sku)) {
      const v = el("video", { muted: true, playsinline: true, loop: true, autoplay: true, preload: "none", poster: `/movie/samples/tier-${t.sku}.webp`, src: `/movie/samples/tier-${t.sku}.mp4` });
      v.muted = true; box.append(v);
    } else if (TIER_POSTER[t.sku]) {
      const v = el("video", { muted: true, playsinline: true, loop: true, autoplay: true, preload: "none", poster: `/movie/samples/tclip-${TIER_POSTER[t.sku]}.webp`, src: `/movie/samples/tclip-${TIER_POSTER[t.sku]}.mp4` });
      v.muted = true; box.append(v);
    }
    else box.classList.add("none");
    return box;
  }
  /// Enough of their story to write lines from: how they met, plus how it started or how it became official.
  const storyEnough = () => Boolean(A.met || A.metStory) && Boolean(A.spark || A.proposal);
  function renderOrder() {
    const status = el("div");
    const list = el("div", { class: "tiers", role: "group", "aria-label": T("Film length", "फ़िल्म की लंबाई", "Film ki length") });
    if ((gift() || married()) && inviteOn()) { state.minutes = TIERS.find((t) => t.pick).m; save(); } // gifts and married couples get films, not the invite
    const payLabel = () => {
      if (halfOn()) { const h = rupees(halfOf(payPrice(tierOf(state.minutes).sku))); return T(`Pay half now: ${h}`, `अभी आधा दें: ${h}`, `Abhi aadha do: ${h}`); }
      const p = rupees(payPrice(tierOf(state.minutes).sku)); return T(`Pay ${p} with UPI or card`, `${p} UPI या कार्ड से दें`, `${p} UPI ya card se pay karein`);
    };
    // "Have a code?": a small link that opens a box. While a code is on, it says so and can be removed.
    const codeBox = el("div", { class: "codebox" });
    const drawCode = (open, msg, typed = "") => {
      const fits = codePrices && codePrices[tierOf(state.minutes).sku];
      const which = codePrices ? TIERS.filter((t) => codePrices[t.sku]).map((t) => L(t.name)).join(", ") : "";
      if (state.code && codePrices) return codeBox.replaceChildren(el("p", { class: "hint small code-on" },
        fits ? T(`Code ${state.code} applied.`, `कोड ${state.code} लग गया।`, `Code ${state.code} lag gaya.`)
          : T(`Code ${state.code} works on: ${which}.`, `कोड ${state.code} इन पर चलता है: ${which}।`, `Code ${state.code} in par chalta hai: ${which}.`), " ",
        el("button", { type: "button", class: "linkbtn inline", onclick: () => { codePrices = null; creatorOn = false; state.code = ""; studioBar(); save(); drawTiersHere(); payBtn.textContent = payLabel(); drawCode(); } }, T("Remove", "हटाएँ", "Hatayein"))));
      if (!open) return codeBox.replaceChildren(codeGone ? el("p", { class: "hint small" }, T(`Code ${codeGone} isn't working any more, so these are the normal prices.`, `कोड ${codeGone} अब काम नहीं कर रहा, इसलिए ये सामान्य कीमतें हैं।`, `Code ${codeGone} ab kaam nahi kar raha, isliye yeh normal prices hain.`), " ", el("a", { href: "mailto:shaadimovieai@gmail.com" }, "shaadimovieai@gmail.com")) : "", el("button", { type: "button", class: "linkbtn inline", onclick: () => drawCode(true) }, T("Have a discount code?", "डिस्काउंट कोड है?", "Discount code hai?")));
      const input = el("input", { type: "text", inputmode: "text", autocapitalize: "characters", autocomplete: "off", autocorrect: "off", spellcheck: "false", enterkeyhint: "done", maxlength: "24", value: typed, "aria-label": T("Discount code", "डिस्काउंट कोड", "Discount code"), placeholder: T("Code", "कोड", "Code") });
      const go = el("button", { type: "button", class: "btn ghost small" }, T("Apply", "लगाएँ", "Lagayein"));
      const apply = async () => {
        W.busy(go, true, T("Checking…", "जाँच रहे हैं…", "Check kar rahe hain…"));
        const err = await applyCode(input.value);
        W.busy(go, false);
        if (err) return drawCode(true, err, input.value);
        drawTiersHere(); payBtn.textContent = payLabel(); drawCode();
      };
      go.onclick = apply;
      input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); apply(); } });
      codeBox.replaceChildren(...[el("div", { class: "code-row" }, input, go), msg ? el("p", { class: "hint small bad-text", role: "alert" }, msg) : null].filter(Boolean));
      if (!msg) input.focus();
    };
    drawCode();
    const payBtn = el("button", { class: "btn block", type: "button", onclick: pay }, payLabel());
    // Meta "AddToCart": the buyer has a film length in hand on the order screen. Once per length per visit.
    const addToCart = () => {
      const sku = tierOf(state.minutes).sku;
      if (carted.has(sku)) return;
      carted.add(sku);
      W.ads.event("AddToCart", { content_name: sku, content_ids: [sku], content_type: "product", num_items: 1, currency: "INR", value: Number(price(sku)) || undefined });
    };
    addToCart();
    const tierBtn = (t) => el("button", { type: "button", class: t.invite ? "tier invite" : "tier", "aria-pressed": String(state.minutes === t.m), onclick: () => { state.minutes = t.m; save(); drawTiersHere(); payBtn.textContent = payLabel(); addToCart(); drawCode(); } },
      t.pick ? pickTag() : null,
      el("span", { class: "tick", "aria-hidden": "true" }, "✓"),
      t.invite ? el("span", { class: "thumb thumb-icon", "aria-hidden": "true" }, pic(t.icon, 40)) : tierThumb(t),
      el("span", {}, el("b", {}, L(t.name)), el("span", {}, L(t.line)), el("span", { class: "tier-scenes" }, L(t.list[0])), t.invite ? el("span", { class: "tier-note" }, L(t.list[1])) : pickNote(t) ? el("span", { class: "tier-note" }, pickNote(t)) : null), el("span", { class: "price" }, ...priceTag(t.sku)));
    let drawTiersHere = () => list.replaceChildren(...TIERS.map(tierBtn),
      ...(INVITE && !gift() && !married() ? [el("p", { class: "tiers-or" }, T("Not ready for the film yet? Start with an invite", "अभी फ़िल्म नहीं? निमंत्रण से शुरू करें", "Abhi film nahi? Invite se shuru karein")), tierBtn(INVITE)] : []));
    // Films of 1 minute and longer are full of dialogue, written from the couple's story: ask for it if they skipped it.
    const storyHint = el("div");
    const drawStoryHint = () => storyHint.replaceChildren(...(!ANNIV && state.minutes >= 1 && !storyEnough() ? [el("div", { class: "notice story-need" },
      el("p", {}, T("Your film's dialogues are written from your story. Tell us how you met and how it started (about a minute).",
        "आपकी फ़िल्म के डायलॉग आपकी कहानी से लिखे जाते हैं। बताइए आप कैसे मिले और बात कैसे शुरू हुई (लगभग एक मिनट)।",
        "Aapki film ke dialogues aapki kahani se likhe jaate hain. Bataiye aap kaise mile aur baat kaise shuru hui (lagbhag ek minute).")),
      el("button", { type: "button", class: "btn ghost small", onclick: () => { track("movie_story_needed", { minutes: state.minutes, from: "hint" }); show(STEPS.findIndex((x) => x.id === "met")); } },
        T("Add our story", "हमारी कहानी जोड़ें", "Hamari kahani add karein")))] : []));
    // The invite needs the wedding date (and shows the city and venue): asked right here when it's picked.
    const inviteBox = el("div");
    const drawInvite = () => inviteBox.replaceChildren(...(inviteOn() ? [el("div", { class: "notice invite-need" },
      el("p", {}, T("Your invite shows your names, the wedding date and the place. Check them:", "आपके निमंत्रण पर आपके नाम, शादी की तारीख़ और जगह होगी। देख लीजिए:", "Aapke invite pe aapke naam, shaadi ki date aur jagah hogi. Dekh lijiye:")),
      el("div", { class: "grid2" }, field(["Wedding date", "शादी की तारीख़", "Shaadi ki date"], "weddingDate", { type: "date" }), field(["City", "शहर", "Shehar"], "weddingCity", { ph: ["Udaipur", "उदयपुर", "Udaipur"] })),
      field(["Venue (optional)", "जगह (वैकल्पिक)", "Venue (optional)"], "venue", { ph: ["Hotel Rajmahal", "होटल राजमहल", "Hotel Rajmahal"], max: 80 }),
      el("p", { class: "hint small fc-note" }, "🎬 ", T("Half of what you pay for the invite counts toward your film if you order it within 60 days.", "निमंत्रण के लिए दिए पैसों का आधा, 60 दिन में फ़िल्म ऑर्डर करने पर उसमें गिना जाएगा।", "Invite ke liye diye paison ka aadha, 60 din mein film order karne pe usmein gina jayega.")))] : []));
    const drawTiersAll = drawTiersHere;
    drawTiersHere = () => { drawTiersAll(); drawStoryHint(); drawInvite(); };
    drawTiersHere();
    let resent = false;
    async function pay(forFamily) {
      forFamily = forFamily === true;
      let redo = false;
      status.replaceChildren();
      STEPS.forEach(compile); FUN.forEach(compile);
      const bad = STEPS.find((s) => (!s.when || s.when()) && s.valid());
      if (bad) { toast(bad.valid()); return show(STEPS.indexOf(bad)); }
      if (inviteOn() && !/^\d{4}-\d{2}-\d{2}$/.test(A.weddingDate || "")) {
        toast(T("Add your wedding date: it goes on the invite.", "शादी की तारीख़ जोड़ें: यह निमंत्रण पर जाती है।", "Shaadi ki date add karein: yeh invite pe jaati hai."));
        return inviteBox.querySelector("input[type=date]")?.focus();
      }
      if (!ANNIV && state.minutes >= 1 && !storyEnough()) {
        track("movie_story_needed", { minutes: state.minutes, from: "pay" });
        toast(T("Tell us a little of your story first: your film's dialogues are written from it.", "पहले अपनी कहानी थोड़ी बताइए: आपकी फ़िल्म के डायलॉग उसी से लिखे जाते हैं।", "Pehle apni kahani thodi bataiye: aapki film ke dialogues usi se likhe jaate hain."));
        return show(STEPS.findIndex((x) => x.id === "met"));
      }
      if (!hasPhotos() || !state.consent) { toast(T("Add both photos.", "दोनों फ़ोटो जोड़ें।", "Dono photo add karein.")); state.photosLater = false; return show(STEPS.findIndex((s) => s.id === "photos")); }
      if (!cfg.features.movie || !cfg.features.payments) {
        status.replaceChildren(el("div", { class: "notice" }, T("Orders open very soon. Your answers are saved on this phone, so you won't need to fill them again.", "ऑर्डर बहुत जल्द शुरू होंगे। आपके जवाब इसी फ़ोन पर सेव हैं, दोबारा भरने की ज़रूरत नहीं।", "Orders bahut jald shuru honge. Aapke jawab isi phone pe save hain, dobara bharne ki zaroorat nahi.")));
        return;
      }
      W.busy(payBtn, true, T("Saving your story…", "आपकी कहानी सेव हो रही है…", "Aapki kahani save ho rahi hai…"));
      try {
        // Everything the film is made from, except its length and the invite's date and place (those have their own small
        // call). If any of it changed since the order was saved, the order gets the new details before they pay.
        const answers = { ...A, vibe: A.vibe || DEFAULT_VIBE }, { weddingDate: d1, weddingCity: d2, venue: d3, ...told } = answers;
        const contact = { phone: phoneOut(), email: emailOf() }, lenKey = JSON.stringify([state.minutes, d1 || "", d2 || "", d3 || ""]);
        const more = [...(ANNIV && state.photos.then ? [{ src: state.photos.then, who: "then" }] : []), ...extra];
        const print = stamp([told, state.photos.bride, state.photos.groom, more, state.format, state.lang, contact, gift()]);
        let order = state.orderFor === lenKey && state.orderPrint === print && state.order ? state.order : null;
        const edited = Boolean(state.order && state.orderPrint !== print);
        if (order && inviteOn()) { // the date and place may have been typed on this screen after the order was saved
          try { await W.api("movie", { body: { action: "length", id: order.id, key: order.key, minutes: state.minutes, answers: { weddingDate: A.weddingDate || "", weddingCity: A.weddingCity || "", venue: A.venue || "" } } }); }
          catch (e) { if (/already paid/.test(e.data?.error || "")) throw e; }
        }
        if (!order && state.order && !edited) { // another length picked after the order was saved: change it, don't upload everything again
          try { await W.api("movie", { body: { action: "length", id: state.order.id, key: state.order.key, minutes: state.minutes, answers: { weddingDate: A.weddingDate || "", weddingCity: A.weddingCity || "", venue: A.venue || "" } } }); order = state.order; state.orderFor = lenKey; save(); }
          catch (e) {
            // Their video invite is paid: the film is a new order.
            if (/already paid/.test(e.data?.error || "") && state.inviteOrder?.id === state.order.id) { state.order = null; state.orderFor = ""; save(); }
            else if (/already paid/.test(e.data?.error || "")) throw e;
          }
        }
        if (!order) {
          const send = (was) => W.api("movie", { body: { ...(was ? { id: was.id, key: was.key } : {}), src: W.source(), device: W.device(), answers, bride: state.photos.bride, groom: state.photos.groom, minutes: state.minutes, format: state.format, lang: state.lang, contact, consent: true, gift: gift(), lead: state.lead || "", ref: state.ref || "", ...(signedStudio() && state.picks.who === "client" ? { studio: signedStudio() } : {}), ...(ANNIV ? { kind: "anniversary" } : {}) } });
          try { order = await send(state.order); }
          catch (e) {
            // The saved one is already paid for. Other names, or the invite: this is a new film. Otherwise they're shown theirs.
            if (!/already paid/.test(e.data?.error || "") || ((state.orderNames || `${A.bride}&${A.groom}`) === `${A.bride}&${A.groom}` && state.inviteOrder?.id !== state.order?.id)) throw e;
            order = await send(null);
          }
          state.order = { ...order, sent: 0 }; state.orderFor = lenKey; state.orderPrint = print; state.orderNames = `${A.bride}&${A.groom}`; save();
          try {
            const mine = JSON.parse(localStorage.getItem(MINE) || "[]").filter((x) => x.id !== order.id);
            localStorage.setItem(MINE, JSON.stringify([{ id: order.id, key: order.key, names: `${A.bride} & ${A.groom}`, at: Date.now() }, ...mine].slice(0, 10)));
          } catch { /* phone full: the order itself is saved */ }
        }
        {
          // optional extra photos go one at a time (each request stays small); a failed one is simply skipped.
          // An anniversary film's wedding photo goes first, tagged "then".
          // If the page closes half way, the next tap on Pay carries on from the photo it had reached.
          for (let i = state.order.sent ?? more.length; i < more.length; i++) {
            W.busy(payBtn, false); W.busy(payBtn, true, T(`Adding the photos ${i + 1}/${more.length}…`, `फ़ोटो जुड़ रही हैं ${i + 1}/${more.length}…`, `Photo add ho rahi hai ${i + 1}/${more.length}…`));
            const add = () => W.api("movie", { body: { action: "photo", id: order.id, key: order.key, image: more[i].src, who: more[i].who || "" } });
            try { await add(); } catch (e) { if (!e.status) { await new Promise((ok) => setTimeout(ok, 1500)); await add().catch(() => {}); } }
            state.order.sent = i + 1; save();
          }
        }
        if (forFamily) return await sendFamilyLink(order);
        W.busy(payBtn, false); W.busy(payBtn, true, T("Opening secure payment…", "सुरक्षित पेमेंट खुल रहा है…", "Secure payment khul raha hai…"));
        track("movie_checkout", { minutes: state.minutes, lang: cur, gift: gift(), ...(inviteOn() ? { invite: true } : {}),  });
        if (inviteOn()) { state.inviteOrder = { id: order.id, key: order.key }; save(); } // a film ordered after it is a new order
        // After paying, the buyer lands on their film's private status page, which confirms the payment.
        const sku = tierOf(state.minutes).sku;
        track("movie_pay_split", { half: halfOn(), group: testGroup });
        await W.buy(sku, { movie: order.id, key: order.key, ...(halfOn() ? { half: true } : {}), ...(state.code && (codePrices ? codePrices[sku] : codeLater) ? { code: state.code } : {}), back: `${W.MOVIE_BASE}/status/#id=${order.id}&key=${order.key}` });
      } catch (e) {
        if (e.cancelled && !forFamily) { // what stopped them: after the offer's "No thanks", or now if there is no offer
          const sku = tierOf(state.minutes).sku;
          if (!(await exitOffer(null, (off) => setTimeout(() => W.askWhy(sku, { offered: off }), 400)))) W.askWhy(sku);
        }
        // Saved over four weeks ago: the photos on our side are gone, the ones on this phone aren't. Send them again, once.
        if (e.data?.code === "photos" && !resent) { state.orderPrint = ""; save(); resent = true; redo = true; }
        if (e.data?.code === "bad_code") { codePrices = null; state.code = ""; save(); drawTiersHere(); payBtn.textContent = payLabel(); drawCode(); }
        if (e.data?.error && /already paid/.test(e.data.error)) { location.href = `${W.MOVIE_BASE}/status/#id=${state.order.id}&key=${state.order.key}`; return; }
        if (!redo) status.replaceChildren(el("div", { class: `notice${e.cancelled ? "" : " bad"}` }, e.message));
      } finally { W.busy(payBtn, false); }
      if (redo) return pay(forFamily);
    }
    // Family pays: the film's order is saved first (same as paying), then a payment-only link goes on WhatsApp.
    // That link opens a page with the names, length and a pay button: never the photos, story or film.
    async function sendFamilyLink(order) {
      const t = tierOf(state.minutes);
      const r = await W.api("movie", { body: { action: "paylink", id: order.id, key: order.key } });
      const link = `https://${SITE_LINK}/status/#id=${r.id}&pay=${r.pay}${state.code && codePrices?.[t.sku] ? `&code=${state.code}` : ""}`;
      track("movie_pay_link_share", { minutes: state.minutes });
      const text = ANNIV ? T(`We're making an anniversary film 🎬 The ${L(t.name)} film is ${rupees(price(t.sku))}. You can pay for it here: ${link}`,
        `हम सालगिरह की फ़िल्म बनवा रहे हैं 🎬 ${L(t.name)} की फ़िल्म ${rupees(price(t.sku))} की है। यहाँ पेमेंट कर सकते हैं: ${link}`,
        `Hum saalgirah ki film banwa rahe hain 🎬 ${L(t.name)} ki film ${rupees(price(t.sku))} ki hai. Yahan payment kar sakte hain: ${link}`)
        : T(`Our love story is becoming a film 🎬 The ${L(t.name)} film is ${rupees(price(t.sku))}. You can pay for it here: ${link}`,
        `हमारी प्रेम कहानी फ़िल्म बन रही है 🎬 ${L(t.name)} की फ़िल्म ${rupees(price(t.sku))} की है। यहाँ पेमेंट कर सकते हैं: ${link}`,
        `Hamari love story film ban rahi hai 🎬 ${L(t.name)} ki film ${rupees(price(t.sku))} ki hai. Yahan payment kar sakte hain: ${link}`);
      location.href = W.waLink(text); // a new tab would be blocked here: this runs after the order is saved, not right on the tap
    }
    const shareLink = () => pay(true);
    // Family pays (films only) and what happens after paying: they follow the pick (film or invite).
    const mailBox = el("div");
    const drawMail = () => { const inv = inviteOn(); mailBox.replaceChildren(...[
      emailOf() ? el("p", { class: "hint small" }, inv
        ? T(`The invite link is emailed to ${emailOf()}.`, `निमंत्रण का लिंक ${emailOf()} पर ईमेल होगा।`, `Invite ka link ${emailOf()} pe email hoga.`)
        : T(`The film link is emailed to ${emailOf()}.`, `फ़िल्म का लिंक ${emailOf()} पर ईमेल होगा।`, `Film ka link ${emailOf()} pe email hoga.`), " ",
        el("button", { type: "button", class: "linkbtn", style: "display:inline;min-height:0;margin:0;padding:0", onclick: () => show(STEPS.findIndex((s) => s.id === "contact")) }, T("Change", "बदलें", "Badlein"))) : null,
      el("ul", { class: "trust" },
        el("li", {}, inv
          ? T("Your invite comes as a link by email: download the MP4 and send it on WhatsApp.", "निमंत्रण ईमेल पर लिंक से आता है: MP4 डाउनलोड करें और WhatsApp पर भेजें।", "Invite email pe link se aata hai: MP4 download karein aur WhatsApp pe bhejein.")
          : T("Your film comes as a link by email: download the MP4 and share it anywhere.", "फ़िल्म ईमेल पर लिंक से आती है: MP4 डाउनलोड करें और कहीं भी शेयर करें।", "Film email pe link se aati hai: MP4 download karein aur kahin bhi share karein.")))].filter(Boolean)); };
    const howBox = el("div"), promiseWrap = el("div");
    const drawHow = () => { drawMail(); promiseWrap.replaceChildren(promiseBox()); howBox.replaceChildren(...[
      // Not for a creator: the link shows their code and their own price to the couple they're charging.
      inviteOn() || creatorOn ? null : waBtn(T("Send payment link to family", "पेमेंट लिंक घरवालों को भेजें", "Payment link gharwalon ko bhejo"), shareLink, true),
      el("p", { class: "hint small", style: "margin-top:var(--sp-3)" }, inviteOn()
        ? T("Your invite is made from your photos and arrives by email in about 2 hours: download it and send it on WhatsApp. Want the full film later? What you paid for the invite comes off its price.", "आपका निमंत्रण आपकी फ़ोटो से बनता है और लगभग 2 घंटे में ईमेल पर आता है: डाउनलोड करके WhatsApp पर भेजिए। बाद में पूरी फ़िल्म चाहिए? निमंत्रण के पैसे उसके दाम से कम हो जाएँगे।", "Aapka invite aapki photos se banta hai aur lagbhag 2 ghante mein email pe aata hai: download karke WhatsApp pe bhejiye. Baad mein poori film chahiye? Invite ke paise uske daam se kam ho jayenge.")
        : T("About an hour after you pay, you see the two of you as you'll look in the film. Approve them, or ask for changes, free, until it's you; then we make your film, ready a few hours later.", "पेमेंट के लगभग एक घंटे बाद आप देखेंगे कि आप दोनों फ़िल्म में कैसे दिखेंगे। मंज़ूर करें, या जब तक आप जैसे न लगें मुफ़्त बदलाव माँगें; फिर हम फ़िल्म बनाते हैं, कुछ घंटों में तैयार।", "Payment ke lagbhag ek ghante baad aap dekhenge ki aap dono film mein kaise dikhenge. Approve karein, ya jab tak aap jaise na lagein free changes maangein; phir hum film banate hain, kuch ghanton mein ready."), cfg?.paymentProvider ? ` ${W.payNote(cfg)}` : "")].filter(Boolean)); };
    const drawTiersHow = drawTiersHere;
    drawTiersHere = () => { drawTiersHow(); drawHow(); };
    drawHow();
    // Names · look · when the film arrives if they pay now (ticks every minute, follows the length they pick).
    const look = LOOKS.find((o) => o[0] === A.look);
    const sumBox = el("div", { class: "summary" });
    const dateBox = el("div");
    const drawSum = () => {
      if (sumBox.dataset.drawn && !sumBox.isConnected) return clearInterval(sumTimer); // left the order screen
      sumBox.dataset.drawn = "1";
      const who = A.bride && A.groom ? `${A.bride} & ${A.groom}` : ANNIV ? coupleNames() : "";
      const fl = state.jhalak?.image && ["ok", "limit"].includes(state.jhalak.status) ? el("img", { class: "sum-fl", src: state.jhalak.image, alt: T("Your First Look", "आपकी पहली झलक", "Aapki Pehli Jhalak") }) : null;
      const line = el("span", {}, ...[who, look ? T(look[2], look[3], look[4]) : ""].filter(Boolean).flatMap((x) => [x, " · "]), el("b", {}, etaText()));
      sumBox.classList.toggle("has-fl", Boolean(fl));
      sumBox.replaceChildren(...[fl, line].filter(Boolean));
      dateBox.replaceChildren(...(dateLine() ? [el("p", { class: "date-line" }, dateLine())] : []));
    };
    const sumTimer = setInterval(drawSum, 30000);
    drawSum();
    const drawTiersSum = drawTiersHere;
    drawTiersHere = () => { drawTiersSum(); drawSum(); };
    // Pay stays in view at the bottom of the screen however far they scroll (the lengths, code and promise sit above).
    const payline = el("p", { class: "payline" });
    const drawPayline = () => { payline.textContent = halfOn()
      ? T("Half now, half after you watch · UPI or card · 7-day money-back guarantee", "आधा अभी, आधा देखने के बाद · UPI या कार्ड · 7 दिन की पैसे-वापसी गारंटी", "Aadha abhi, aadha dekhne ke baad · UPI ya card · 7 din ki paisa-wapsi guarantee")
      : T("One payment · UPI or card · 7-day money-back guarantee", "एक बार पेमेंट · UPI या कार्ड · 7 दिन की पैसे-वापसी गारंटी", "Ek baar payment · UPI ya card · 7 din ki paisa-wapsi guarantee"); };
    // Pay in full, or half now and the rest after watching a watermarked preview (test group a and creators, films only, Razorpay only)
    const splitBox = el("div");
    const drawSplit = () => {
      drawPayline(); payBtn.textContent = payLabel();
      if (!halfAllowed()) return splitBox.replaceChildren();
      const full = payPrice(tierOf(state.minutes).sku), half = halfOf(full);
      const opt = (on, title, line) => el("button", { type: "button", class: "split-opt", "aria-pressed": String(Boolean(state.half) === on), onclick: () => { state.half = on; save(); track("movie_split_pick", { half: on }); drawSplit(); } },
        el("span", { class: "tick", "aria-hidden": "true" }, "✓"), el("span", {}, el("b", {}, title), el("span", {}, line)));
      splitBox.replaceChildren(el("div", { class: "split", role: "group", "aria-label": T("How to pay", "कैसे पेमेंट करें", "Kaise payment karein") },
        opt(false, T(`Pay ${rupees(full)} now`, `अभी ${rupees(full)} दें`, `Abhi ${rupees(full)} do`), T("Download your film the moment it's ready.", "तैयार होते ही फ़िल्म डाउनलोड करें।", "Ready hote hi film download karo.")),
        opt(true, T(`Pay half now: ${rupees(half)}`, `अभी आधा: ${rupees(half)}`, `Abhi aadha: ${rupees(half)}`),
          T(`Watch your film first (with a watermark). Love it? Pay the other ${rupees(full - half)} to download it clean.`, `पहले अपनी फ़िल्म देखें (वॉटरमार्क के साथ)। पसंद आए? बाकी ${rupees(full - half)} देकर साफ़ फ़िल्म डाउनलोड करें।`, `Pehle apni film dekho (watermark ke saath). Pasand aaye? Baaki ${rupees(full - half)} dekar saaf film download karo.`))));
    };
    // A gift: for whom, and who it's from (written on the film's last scene, server cards.js)
    const giftBox = gift() ? el("div", { class: "notice gift-box" },
      el("b", {}, giftLine()),
      el("p", {}, state.picks.who === "client" ? T("We send the film to you, and you give it to your couple. Add your studio's name below if you like.", "फ़िल्म हम आपको भेजते हैं, और आप अपने कपल को देते हैं। चाहें तो नीचे अपने स्टूडियो का नाम लिखें।", "Film hum aapko bhejte hain, aur aap apne couple ko dete hain. Chahein toh neeche apne studio ka naam likhein.")
        : T("We send the film to you, so you can surprise them with it.", "फ़िल्म हम आपको भेजते हैं, ताकि आप उन्हें सरप्राइज़ दे सकें।", "Film hum aapko bhejte hain, taaki aap unhe surprise de sakein.")),
      field(["From (written on the last scene, optional)", "किसकी ओर से (आख़िरी सीन पर लिखा होगा, वैकल्पिक)", "Kiski taraf se (aakhri scene pe likha hoga, optional)"], "giftFrom",
        { ph: CLIENT() ? ["Your studio's name", "आपके स्टूडियो का नाम", "Aapke studio ka naam"] : ANNIV ? ["Rahul, Priya and family", "राहुल, प्रिया और परिवार", "Rahul, Priya aur parivaar"] : ["Mummy-Papa", "मम्मी-पापा", "Mummy-Papa"], max: 40 })) : null;
    // Real counts from our server (First Looks made, films ordered): shown only when the numbers are big enough.
    const liveBox = el("div", { class: "live-line" });
    W.api("config?live=1").then((c) => {
      const bits = [];
      if (c?.looks?.n) bits.push(T(`${c.looks.n.toLocaleString("en-IN")} First Looks made in the last ${c.looks.hours} hours`, `पिछले ${c.looks.hours} घंटों में ${c.looks.n.toLocaleString("en-IN")} पहली झलक बनीं`, `Pichhle ${c.looks.hours} ghante mein ${c.looks.n.toLocaleString("en-IN")} Pehli Jhalak bani`));
      if (c?.films?.n) bits.push(T(`${c.films.n.toLocaleString("en-IN")} films ordered in the last ${c.films.hours} hours`, `पिछले ${c.films.hours} घंटों में ${c.films.n.toLocaleString("en-IN")} फ़िल्में ऑर्डर हुईं`, `Pichhle ${c.films.hours} ghante mein ${c.films.n.toLocaleString("en-IN")} films order hui`));
      if (bits.length) { liveBox.replaceChildren(el("span", { class: "live-dot", "aria-hidden": "true" }), bits.join(" · ")); track("movie_live_counts", { looks: c?.looks?.n || 0, films: c?.films?.n || 0 }); }
    }).catch(() => {});
    const drawTiersSplit = drawTiersHere;
    drawTiersHere = () => { drawTiersSplit(); drawSplit(); };
    drawSplit();
    // the 24-hour HD poster bonus, while it lasts (films only, not the video invite)
    const bonusBox = el("div");
    let fcSeen = false;
    const fcLine = () => {
      const sku = tierOf(state.minutes).sku, off = fcOff(sku);
      if (!off || inviteOn()) return null;
      if (!fcSeen) { fcSeen = true; track("movie_fc_shown", { rupees: off }); W.tally("fc_shown"); }
      return el("div", { class: "notice fc-line", role: "note" }, el("b", {}, T(`🎟️ ${rupees(off)} you paid before comes off your film`, `🎟️ पहले दिए ${rupees(off)} आपकी फ़िल्म में से कम होंगे`, `🎟️ Pehle diye ${rupees(off)} aapki film mein se kam honge`)),
        el("span", {}, T(`You pay ${rupees(payPrice(sku))} instead of ${rupees(price(sku))}.`, `आप ${rupees(price(sku))} की जगह ${rupees(payPrice(sku))} देंगे।`, `Aap ${rupees(price(sku))} ki jagah ${rupees(payPrice(sku))} denge.`)));
    };
    const drawBonus = () => { bonusBox.replaceChildren(...(inviteOn() ? [] : [fcLine(), bonusLine()].filter(Boolean))); drawSplit(); };
    W.filmCredit({ lead: state.lead || undefined, ...(state.order?.id && state.order?.key ? { film: { id: state.order.id, key: state.order.key } } : {}) })
      .then((r) => { fcInfo = r?.rupees ? r : null; drawBonus(); });
    if (!extras && state.lead) loadExtras(drawBonus);
    const drawTiersBonus = drawTiersHere;
    drawTiersHere = () => { drawTiersBonus(); drawBonus(); };
    drawBonus();
    stickyPay = [payBtn, payline];
    return [...H(T("Choose your film", "अपनी फ़िल्म चुनें", "Apni film chunein")),
      sumBox, dateBox, liveBox, giftBox,
      list, bonusBox, splitBox, inviteBox, codeBox, storyHint,
      mailBox,
      promiseWrap,

      howBox,
      status];
  }

  // ---------- wizard engine ----------
  let at = 0;
  const body = document.getElementById("wz-body");
  const next = document.getElementById("wz-next");
  const footExtra = document.getElementById("wz-foot-extra");
  const GROUPS = [["Names", "नाम", "Naam"], ["Photos", "फ़ोटो", "Photos"], ONE_LOOK ? ["Feel", "अंदाज़", "Andaaz"] : ["Look", "लुक", "Look"], ["Email", "ईमेल", "Email"], ["Story", "कहानी", "Kahani"], ["First Look", "झलक", "Jhalak"], ["Film", "फ़िल्म", "Film"]];
  function syncFoot() {
    const s = STEPS[at];
    const foot = next.parentElement.parentElement;
    let label = T("Next", "आगे", "Aage");
    let hidden = Boolean(s.last) || s.id === "jhalak";
    let extra = null;
    if (s.type === "pick" && !s.story) hidden = Boolean(s.valid()); // until something is picked, tapping an answer is the way on
    if (s.story) {
      hidden = !picked(s);
      if (s.type === "multi" && picked(s)) label = T("Continue", "आगे", "Aage");
      extra = el("button", { type: "button", class: "linkish", onclick: () => { track("movie_skip_story", { step: s.id }); go(1, true); } }, T("Skip, let us write it", "छोड़ें, हम लिख देंगे", "Skip, hum likh denge"));
    }
    if (s.id === "photos") {
      label = ONE_LOOK ? T("Next: pick the feel", "आगे: अंदाज़ चुनिए", "Aage: andaaz chuniye") : T("See the film looks", "फ़िल्म के लुक देखें", "Film ke look dekho");
      if (!hasPhotos()) extra = el("button", { type: "button", class: "linkish", onclick: () => { state.photosLater = true; save(); go(1); } }, T("See samples first, add photos later", "पहले सैंपल देखें, फ़ोटो बाद में", "Pehle sample dekho, photo baad mein"));
    }
    if (s.id === "tradition" && !A.tradition && !A.region) label = T("Skip", "छोड़ें", "Skip karein");
    if (s.id === "order" && stickyPay) { foot.hidden = false; next.hidden = true; foot.classList.add("pay"); footExtra.replaceChildren(...stickyPay); return; }
    foot.classList.remove("pay");
    if (s.id === "styles") { hidden = !A.look; label = ONE_LOOK ? T("Continue", "आगे बढ़ें", "Aage badhein") : T("Choose this look", "यही लुक चाहिए", "Yahi look chahiye"); }
    foot.hidden = hidden && !extra;
    next.hidden = hidden;
    next.textContent = label;
    footExtra.replaceChildren(...(extra ? [extra] : []));
  }
  function drawDots(s) {
    // A thin bar of 7 parts and one line saying where they are ("Andaaz · 2 of 7"), not 7 tiny labels.
    const box = document.querySelector(".dots");
    box.replaceChildren(...GROUPS.map((g, i) => el("li", { class: i < s.group ? "done" : i === s.group ? "now" : "", "aria-current": i === s.group ? "step" : null }, el("span", { class: "sr" }, L(g)))));
    let cap = document.querySelector(".dots-cap");
    if (!cap) { cap = el("span", { class: "dots-cap", "aria-hidden": "true" }); box.after(cap); }
    // In the story the line counts its questions ("Kahani 2/4"); elsewhere the part of the whole ("Photos 2/7").
    const qs = s.story ? STEPS.filter(counted) : [];
    const k = qs.indexOf(FOLLOW_UP[s.id] ? STEPS.find((x) => x.id === FOLLOW_UP[s.id]) : s);
    cap.textContent = k >= 0 && qs.length > 1 ? `${L(GROUPS[s.group])} ${k + 1}/${qs.length}` : `${L(GROUPS[s.group] || GROUPS[0])} ${s.group + 1}/${GROUPS.length}`;
    // the story's part of the bar fills question by question
    const now = box.querySelector("li.now");
    if (now) now.style.setProperty("--p", k >= 0 && qs.length ? `${Math.round(((k + 1) / qs.length) * 100)}%` : "50%");
  }
  // One short line above each question that answers what they just told us, so the screens read like one
  // conversation instead of separate forms.
  function leadIn(s) {
    const who = state.picks.who, names = namesSaid();
    if (s.id === "names") return ANNIV ? ({
      parents: T("What a gift for Mummy-Papa. 🎁", "मम्मी-पापा के लिए कितना प्यारा तोहफ़ा। 🎁", "Mummy-Papa ke liye kitna pyaara tohfa. 🎁"),
      grandparents: T("What a gift for your grandparents. 🎁", "दादी-दादा या नानी-नाना के लिए कितना प्यारा तोहफ़ा। 🎁", "Dadi-Dada ya Nani-Nana ke liye kitna pyaara tohfa. 🎁"),
      us: T("Happy anniversary! 🎉 Let's make your film.", "सालगिरह मुबारक! 🎉 चलिए आपकी फ़िल्म बनाते हैं।", "Saalgirah mubarak! 🎉 Chaliye aapki film banate hain."),
      someone: T("What a lovely gift. 🎁", "कितना प्यारा तोहफ़ा। 🎁", "Kitna pyaara tohfa. 🎁"),
    })[who] || "" : ({
      us: T("Congratulations! 🎉 Let's make your film.", "बहुत बहुत बधाई! 🎉 चलिए आपकी फ़िल्म बनाते हैं।", "Bahut bahut badhai! 🎉 Chaliye aapki film banate hain."),
      usdone: T("Lovely! 💍 Let's turn your wedding into a film.", "वाह! 💍 चलिए आपकी शादी को फ़िल्म बनाते हैं।", "Waah! 💍 Chaliye aapki shaadi ko film banate hain."),
      child: T("What a gift for your child's wedding. 🎁", "बच्चों की शादी का कितना प्यारा तोहफ़ा। 🎁", "Bachchon ki shaadi ka kitna pyaara tohfa. 🎁"),
      sibling: T("The best gift for a brother or sister's wedding. 🎁", "भाई या बहन की शादी का सबसे प्यारा तोहफ़ा। 🎁", "Bhai ya behen ki shaadi ka sabse pyaara tohfa. 🎁"),
      client: T("Great, a film for your couple. 📸", "बढ़िया, आपके कपल के लिए एक फ़िल्म। 📸", "Badhiya, aapke couple ke liye ek film. 📸"),
      friend: T("A gift your friend will never forget. 🎁", "ऐसा तोहफ़ा जो दोस्त कभी नहीं भूलेगा। 🎁", "Aisa tohfa jo dost kabhi nahi bhoolega. 🎁"),
    })[who] || "";
    if (s.id === "photos" && names && !gift()) return T(`Hi ${names}! 👋`, `नमस्ते ${names}! 👋`, `Hi ${names}! 👋`);
    if (s.id === "styles" && hasPhotos()) return T("Lovely photos! 📸", "बहुत प्यारी फ़ोटो! 📸", "Bahut pyaari photos! 📸");
    if (s.id === "contact" && gift()) return T("Nearly there. Then their story, and the free First Look.", "बस एक चीज़, फिर उनकी कहानी और मुफ़्त पहली झलक।", "Bas ek cheez, phir unki kahani aur free Pehli Jhalak.");
    if (s.id === "contact") return T("Nearly there. Then your story, and your free First Look.", "बस एक चीज़, फिर आपकी कहानी और मुफ़्त पहली झलक।", "Bas ek cheez, phir aapki kahani aur free Pehli Jhalak.");
    if (s.story && STEPS.find((x) => x.story && (!x.when || x.when())) === s) return gift()
      ? T("Now their story 💛 Tap an answer or write your own: real details become the film's scenes.", "अब उनकी कहानी 💛 जवाब चुनें या अपने शब्दों में लिखें: असली बातें ही फ़िल्म के सीन बनती हैं।", "Ab unki kahani 💛 Jawab chunein ya apne shabdon mein likhein: asli baatein hi film ke scenes banti hain.")
      : T("Now your story 💛 Tap an answer or write your own: real details become the film's scenes.", "अब आपकी कहानी 💛 जवाब चुनें या अपने शब्दों में लिखें: असली बातें ही फ़िल्म के सीन बनती हैं।", "Ab aapki kahani 💛 Jawab chunein ya apne shabdon mein likhein: asli baatein hi film ke scenes banti hain.");
    return "";
  }
  // A follow-up ("where exactly?") belongs to the question before it: it isn't counted as one more question.
  const FOLLOW_UP = { metMore: "met" };
  const counted = (x) => x.story && !FOLLOW_UP[x.id] && (!x.when || x.when());
  // What this answer turns into in the film (only what the script really does with it).
  function storyWhy(s) {
    const them = gift();
    return ({
      met: T("🎬 Your answer becomes the film's first scene.", "🎬 आपका जवाब फ़िल्म का पहला सीन बनेगा।", "🎬 Aapka jawab film ka pehla scene banega."),
      married: T("🎬 Your answer becomes the film's first scene.", "🎬 आपका जवाब फ़िल्म का पहला सीन बनेगा।", "🎬 Aapka jawab film ka pehla scene banega."),
      metMore: T("🎬 Small details like this make the scene feel real.", "🎬 ऐसी छोटी बातें ही सीन को असली बनाती हैं।", "🎬 Aisi chhoti baatein hi scene ko asli banati hain."),
      spark: T("🎬 This becomes a scene of its own.", "🎬 यह फ़िल्म में अपना एक सीन बनेगा।", "🎬 Yeh film mein apna ek scene banega."),
      proposal: T("🎬 This becomes one of the film's big moments.", "🎬 यह फ़िल्म का एक बड़ा पल बनेगा।", "🎬 Yeh film ka ek bada pal banega."),
      families: T("🎬 This becomes the family scene.", "🎬 इससे फ़िल्म का फ़ैमिली सीन बनेगा।", "🎬 Isse film ka family scene banega."),
      early: T("🎬 These years become the heart of the film.", "🎬 ये साल फ़िल्म का दिल बनेंगे।", "🎬 Yeh saal film ka dil banenge."),
      family: T("🎬 The film's family scene is built from this.", "🎬 फ़िल्म का फ़ैमिली सीन इसी से बनेगा।", "🎬 Film ka family scene isi se banega."),
      known: them ? T("🎬 Little habits like these make the film feel like them.", "🎬 ऐसी छोटी आदतें ही फ़िल्म को उनका बनाती हैं।", "🎬 Aisi chhoti aadatein hi film ko unka banati hain.")
        : T("🎬 Little habits like these make the film feel like you.", "🎬 ऐसी छोटी आदतें ही फ़िल्म को आपका बनाती हैं।", "🎬 Aisi chhoti aadatein hi film ko aapka banati hain."),
      familyMsg: T("🎬 These become the film's closing words.", "🎬 यही फ़िल्म के आख़िरी शब्द बनेंगे।", "🎬 Yahi film ke aakhri shabd banenge."),
    })[s.id] || "";
  }
  // How near the free First Look is, said a little differently as it gets closer.
  function storyLeft(left) {
    if (left === 1) return T("🎁 Last question! Then your free First Look.", "🎁 आख़िरी सवाल! फिर आपकी मुफ़्त पहली झलक।", "🎁 Aakhri sawaal! Phir aapki free Pehli Jhalak.");
    if (left === 2) return T("🎁 Just 2 more, then your free First Look.", "🎁 बस 2 और, फिर आपकी मुफ़्त पहली झलक।", "🎁 Bas 2 aur, phir aapki free Pehli Jhalak.");
    return T(`🎁 ${left} questions to your free First Look.`, `🎁 आपकी मुफ़्त पहली झलक तक ${left} सवाल।`, `🎁 Aapki free Pehli Jhalak tak ${left} sawaal.`);
  }
  // "Kya roka?": someone who lingers on the photos, First Look or price screen without moving on (or leaves the tab
  // and comes back) is asked once, in one tap, what's holding them back. The answers fit that screen (no "too
  // expensive" before they've seen a price). Counted on our server for the admin page, and in analytics with who it's for.
  const STUCK = {
    photos: { wait: 30000, ask: () => !hasPhotos(), opts: () => [
      ["nophoto", gift() ? T("I don't have a good photo of them right now", "अभी उनकी अच्छी फ़ोटो नहीं है", "Abhi unki achhi photo nahi hai") : T("No good photo of my partner right now", "अभी पार्टनर की अच्छी फ़ोटो नहीं है", "Abhi partner ki achhi photo nahi hai")],
      ["privacy", T("Not sure about sharing photos", "फ़ोटो देने में झिझक है", "Photo dene mein jhijhak hai")],
      ["upload", T("The photo won't upload", "फ़ोटो अपलोड नहीं हो रही", "Photo upload nahi ho rahi")],
      ["looking", T("Just looking for now", "अभी बस देख रहे हैं", "Abhi bas dekh rahe hain")],
      ["later", T("I'll do it later", "बाद में करेंगे", "Baad mein karenge")]] },
    jhalak: { wait: 25000, ask: () => Boolean(state.jhalak?.image), opts: () => [
      ["notlike", gift() ? T("It doesn't look like them", "उनके जैसी नहीं लगी", "Unke jaisi nahi lagi") : T("It doesn't look like us", "हमारे जैसी नहीं लगी", "Humare jaisi nahi lagi")],
      ["freeonly", T("I only wanted the free picture", "बस मुफ़्त झलक देखनी थी", "Bas free jhalak dekhni thi")],
      ["price", T("The film feels expensive", "फ़िल्म महंगी लगी", "Film mehngi lagi")],
      ["later", T("I'll decide later", "बाद में सोचेंगे", "Baad mein sochenge")]] },
    order: { wait: 45000, ask: () => true, opts: () => [
      ["price", T("It feels expensive", "महंगा लग रहा है", "Mehenga lag raha hai")],
      ["family", T("I need to ask the family", "घर पर पूछना है", "Ghar pe poochhna hai")],
      ["unsure", T("Not sure how the film will turn out", "पक्का नहीं कि फ़िल्म कैसी बनेगी", "Pakka nahi ki film kaisi banegi")],
      ["payment", T("Trouble with payment", "पेमेंट में दिक्कत", "Payment mein dikkat")],
      ["later", married() || ANNIV ? T("I'll do it later", "बाद में करेंगे", "Baad mein karenge") : T("The wedding is still far off", "शादी अभी दूर है", "Shaadi abhi door hai")]] },
  };
  // a true line to say back, where there is one
  const stuckReply = (step, why) => ({
    "photos:privacy": T("Your photos are used only for your film and deleted in 30 days.", "आपकी फ़ोटो सिर्फ़ आपकी फ़िल्म के लिए हैं, 30 दिन में डिलीट।", "Aapki photos sirf aapki film ke liye hain, 30 din mein delete."),
    "photos:nophoto": T("Any clear face photo works, even a selfie from WhatsApp.", "चेहरा साफ़ दिखे, ऐसी कोई भी फ़ोटो चलेगी, WhatsApp वाली सेल्फ़ी भी।", "Chehra saaf dikhe, aisi koi bhi photo chalegi, WhatsApp wali selfie bhi."),
    "order:unsure": T("Every film has a 7-day money-back guarantee.", "हर फ़िल्म पर 7 दिन की मनी-बैक गारंटी है।", "Har film pe 7 din ki money-back guarantee hai."),
    "order:price": T("The shortest film, 30 seconds, is the lowest price.", "सबसे छोटी फ़िल्म, 30 सेकंड, सबसे कम दाम की है।", "Sabse chhoti film, 30 second, sabse kam daam ki hai."),
    "jhalak:notlike": T("Tap \"Not quite\" above for one free fix.", "एक मुफ़्त सुधार के लिए ऊपर \"पूरी तरह नहीं\" दबाइए।", "Ek free fix ke liye upar \"Not quite\" dabaiye."),
  })[`${step}:${why}`] || "";
  let stuckTimer = 0, stuckAt = "";
  const stuckDone = (id) => { try { return localStorage.getItem(`sm-stuck-${id}`) === "1"; } catch { return true; } };
  function stuckArm(s) {
    clearTimeout(stuckTimer); stuckAt = "";
    const c = STUCK[s.id];
    if (!c || stuckDone(s.id)) return;
    stuckAt = s.id;
    const fire = () => { if (STEPS[at]?.id !== s.id || document.querySelector("#wz-body .stuck")) return; if (!c.ask()) { stuckTimer = setTimeout(fire, 15000); return; } stuckAsk(s.id); };
    stuckTimer = setTimeout(fire, c.wait);
  }
  // left the tab and came back while on one of these screens: ask now
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible" || !stuckAt || STEPS[at]?.id !== stuckAt || stuckDone(stuckAt) || !STUCK[stuckAt].ask()) return;
    clearTimeout(stuckTimer); stuckAsk(stuckAt);
  });
  function stuckAsk(id) {
    if (document.querySelector("#wz-body .stuck")) return;
    try { localStorage.setItem(`sm-stuck-${id}`, "1"); } catch {}
    track("movie_stuck_shown", { step: id }); W.tally(`stuck_${id}_shown`);
    const card = el("div", { class: "stuck rv", role: "group" });
    const foot = document.querySelector(".wz-foot");
    card.style.setProperty("--stuck-b", `${(foot?.getBoundingClientRect().height || 0) + 10}px`);
    const close = el("button", { type: "button", class: "stuck-x", "aria-label": T("Close", "बंद करें", "Band karein"), onclick: () => { track("movie_stuck_close", { step: id }); card.remove(); } }, "×");
    card.append(close, el("p", { class: "stuck-q" }, T("Is something holding you back? One tap helps us fix it.", "कुछ अटक रहा है? एक टैप में बताइए, हम ठीक करेंगे।", "Kuch atak raha hai? Ek tap mein bataiye, hum theek karenge.")),
      el("div", { class: "chips" }, ...STUCK[id].opts().map(([why, label]) => el("button", { type: "button", class: "chip", onclick: () => {
        track("movie_stuck", { step: id, reason: why }); W.tally(`stuck_${id}_${why}`);
        const reply = stuckReply(id, why);
        card.replaceChildren(el("p", { class: "stuck-q" }, T("Thank you! 🙏", "शुक्रिया! 🙏", "Shukriya! 🙏"), reply ? el("span", { class: "stuck-a" }, " ", reply) : null));
        setTimeout(() => card.remove(), reply ? 9000 : 3500);
      } }, label))));
    body.append(card);
  }
  // The first time a screen opens it unfolds like someone talking: the lead-in is "typed" (three dots), then the
  // question, then the answers one by one, with gaps that shrink so it reads as one wave, all in within ~3s.
  // Seen screens (going back, a redraw) appear at once. Everything is tappable as soon as it shows.
  const revealed = new Set();
  let revealTimer = 0;
  function reveal(s) {
    clearTimeout(revealTimer);
    body.querySelectorAll(".rv").forEach((n) => n.classList.remove("rv"));
    if (revealed.has(s.id)) return;
    revealed.add(s.id);
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    // the lines in reading order; a list of answers counts each answer as its own line
    const parts = [];
    for (const n of body.children) {
      if (n.matches(".fl-near")) parts.push(...n.children);
      else if (n.matches(".picks, .chips") && n.children.length) parts.push(...n.children);
      else parts.push(n);
    }
    const say = parts[0]?.matches?.(".say") ? parts.shift() : null;
    let t = 0;
    if (say) {
      const words = [...say.childNodes];
      say.replaceChildren(el("span", { class: "typing", "aria-label": "…" }, el("i"), el("i"), el("i")));
      t = 900; // the dots "type" for a moment, like a reply coming in
      revealTimer = setTimeout(() => { say.replaceChildren(...words); say.classList.add("rv"); say.style.setProperty("--d", "0ms"); }, t);
      t += 450;
    }
    // each line gets time to be read before the next: the question waits longest, answers follow a bit quicker
    let gap = 380;
    parts.forEach((n) => {
      if (!(n instanceof HTMLElement)) return;
      n.style.setProperty("--d", `${Math.min(t, 3400)}ms`);
      n.classList.add("rv");
      t += gap; gap = Math.max(150, Math.round(gap * 0.8));
    });
  }
  function show(i) {
    at = Math.max(0, Math.min(STEPS.length - 1, i));
    if (STEPS[at].when && !STEPS[at].when()) return show(at + 1);
    const s = STEPS[at];
    body.replaceChildren(...(s.render ? s.render() : renderPick(s)).filter(Boolean));
    if (s.story) { // each question says what the answer becomes, and how near the free First Look is
      const fl = STEPS.findIndex((x) => x.id === "jhalak");
      // counted the same way as the "Story 2/4" line above: a follow-up ("where exactly?") is still its question
      const qs = STEPS.slice(0, fl).filter(counted), cur = FOLLOW_UP[s.id] ? STEPS.find((x) => x.id === FOLLOW_UP[s.id]) : s;
      const k = qs.indexOf(cur), left = k >= 0 ? qs.length - k : 0;
      const near = fl > at && left > 0 && !state.jhalak?.image;
      const why = storyWhy(s);
      if (why || near) body.prepend(el("div", { class: "fl-near" }, why ? el("span", { class: "fl-why" }, why) : null, near ? el("span", { class: "fl-left" }, storyLeft(left)) : null));
    }
    const said = leadIn(s);
    if (said) body.prepend(el("p", { class: "say" }, said));
    reveal(s);
    stuckArm(s);
    document.querySelector(".wz-back").style.visibility = at === 0 ? "hidden" : "visible";
    document.querySelector(".wz-top").hidden = Boolean(s.top); // no progress bar before anything is asked
    drawDots(s);
    syncFoot();
    if (location.hash !== `#${s.id}`) { history.replaceState(null, "", `${location.search}#${s.id}`); window.scrollTo(0, 0); track("movie_step", { step: s.id, lang: cur }); }
  }
  async function go(dir, skip) {
    if (dir > 0 && !skip) { const err = STEPS[at].valid(); if (err) return toast(err); }
    if (dir > 0 && STEPS[at].leave) { W.busy(next, true); try { await STEPS[at].leave(); } finally { W.busy(next, false); syncFoot(); } }
    let i = at + dir;
    while (i >= 0 && i < STEPS.length && STEPS[i].when && !STEPS[i].when()) i += dir;
    if (i < 0) return close();
    show(i);
  }
  next.addEventListener("click", () => go(1));
  document.querySelector(".wz-back").addEventListener("click", async () => {
    if (STEPS[at]?.id === "order" && (await exitOffer(() => go(-1)))) return; // offered once; "No thanks" goes back
    go(-1);
  });
  // On a computer: the pointer leaving through the top of the window, toward the tab's close button.
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) document.addEventListener("mouseout", (e) => {
    if (!e.relatedTarget && e.clientY <= 0 && !document.getElementById("wizard").hidden) exitOffer();
  });
  let opened = false;
  const begun = () => Boolean(state.picks.who || A.bride?.trim() || A.groom?.trim() || Object.keys(state.photos || {}).length || state.order);
  // The home page ("/" with no ad or deep link) is a collection of every product; the anniversary page has none.
  const HOME = document.getElementById("home");
  let giftShown = false;

  // ---------- home: a headline that names what they can make, and a short welcome ----------
  // "Make your … wedding film / pre-wedding shoot / WhatsApp stickers…", one every couple of seconds; it starts on
  // the product their ad was about. Tapping the words opens that product. Regional languages keep the plain question.
  const ROT = [
    ["film", "wedding film", "शादी की फ़िल्म", "shaadi ki film", /film|movie|shaadi/],
    ["prewedding", "pre-wedding shoot", "प्री-वेडिंग शूट", "pre-wedding shoot", /pre.?wed/],
    ["stickers", "WhatsApp stickers", "WhatsApp स्टिकर", "WhatsApp stickers", /sticker/],
    ["portraits", "bridal portraits", "दुल्हन के पोर्ट्रेट", "dulhan ke portrait", /portrait|photo|studio/],
    ["comic", "love-story comic", "लव-स्टोरी कॉमिक", "love-story comic", /comic/],
    ["tape", "90s shaadi tape", "90s शादी टेप", "90s shaadi tape", /tape|90s/],
    ["anniversary", "anniversary film", "सालगिरह की फ़िल्म", "saalgirah ki film", /anniv/],
  ];
  let rotI = 0, rotT = 0;
  function headline() {
    const r = HOME.querySelector(".hm-h1-r"), q = HOME.querySelector(".hm-h1-q");
    if (!r) return;
    const on = !isReg(cur);
    r.hidden = !on; q.hidden = on;
    HOME.querySelector(".hm-h1").setAttribute("aria-label", on ? T("Make your wedding film, photos and more", "शादी की फ़िल्म, फ़ोटो और भी बहुत कुछ बनाइए", "Shaadi ki film, photos aur bhi bahut kuch banaiye") : q.textContent);
    clearInterval(rotT);
    if (!on) return;
    r.querySelector(".hm-pre").textContent = T("Make your", "आज बनाइए", "Aaj banaiye");
    const word = r.querySelector(".hm-rot span"), put = () => { const x = ROT[rotI]; word.textContent = T(x[1], x[2], x[3]); };
    if (!headline.started) {
      headline.started = true;
      const tags = Object.values(adTags()).join(" ").toLowerCase();
      const hit = tags && ROT.findIndex((x) => x[4].test(tags));
      if (hit > 0) rotI = hit;
      r.querySelector(".hm-rot").addEventListener("click", (e) => {
        e.preventDefault();
        const k = ROT[rotI][0];
        track("home_rot_tap", { pick: k, lang: cur });
        if (k === "film") return HOME.querySelector("[data-home-film]")?.click();
        const a = HOME.querySelector(`a[data-home-pick][href^="/${k}/"]`);
        if (a) a.click(); else location.href = `/${k}/`;
      });
    }
    put();
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    rotT = setInterval(() => {
      if (document.hidden || HOME.hidden) return;
      const a = r.querySelector(".hm-rot");
      if (calm) { rotI = (rotI + 1) % ROT.length; put(); return; }
      a.classList.add("out");
      setTimeout(() => { rotI = (rotI + 1) % ROT.length; put(); a.classList.remove("out"); a.classList.add("in"); requestAnimationFrame(() => requestAnimationFrame(() => a.classList.remove("in"))); }, 260);
    }, calm ? 4000 : 2400);
  }
  // First home view of a visit: the logo for well under a second (tap skips it), then the page comes up in a
  // quick cascade and each product row rises in as it scrolls into view. Never on a reduced-motion phone, and the
  // content is already there underneath, so a slow connection doesn't wait on it.
  function welcome() {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!calm && "IntersectionObserver" in window && !HOME.dataset.rv) {
      HOME.dataset.rv = "1";
      document.documentElement.classList.add("hm-rv");
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
      HOME.querySelectorAll(".hx-sec").forEach((x) => io.observe(x));
    }
    HOME.querySelectorAll(".hx-tools .hx-tool").forEach((t, i) => t.style.setProperty("--n", Math.min(i, 10)));
    let seen = false; try { seen = sessionStorage.getItem("sm-hi") === "1"; sessionStorage.setItem("sm-hi", "1"); } catch {}
    if (calm || seen) { HOME.classList.add("hm-go"); return; }
    const logo = document.querySelector(".wbrand svg")?.cloneNode(true);
    const box = el("div", { class: "hm-intro", "aria-hidden": "true" }, el("div", { class: "hm-intro-in" }, logo, el("b", {}, "Shaadi Movie"), el("i")));
    const end = () => { if (!box.isConnected) return; box.classList.add("bye"); HOME.classList.add("hm-go"); setTimeout(() => box.remove(), 380); };
    box.addEventListener("pointerdown", end);
    document.body.append(box);
    setTimeout(end, 750);
  }

  function showHome() {
    HOME.hidden = false;
    headline(); welcome();
    document.getElementById("landing").hidden = true;
    document.getElementById("wizard").hidden = true;
    document.querySelector(".wfoot").hidden = false;
    window.scrollTo(0, 0);
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
    const cont = HOME.querySelector("[data-home-continue]");
    if (cont) cont.hidden = !begun() || Boolean(document.querySelector(".mine-bar")); // a paid film has its own bar
    track("home_view", { lang: cur, ...adTags(), begun: begun() });
    // came from a friend's share link: say so once (a toast, so nothing on the page moves)
    const gift = W.rememberedCode();
    if (gift && !giftShown) W.api(`code?code=${encodeURIComponent(gift)}`).then((r) => {
      if (!r.shared || giftShown || HOME.hidden) return;
      giftShown = true;
      W.toast(T(`🎁 Your friend's code ${r.code}: ${r.offPct}% off anything here. It's added by itself when you pay.`, `🎁 आपके दोस्त का कोड ${r.code}: यहाँ हर चीज़ पर ${r.offPct}% की छूट। पेमेंट पर अपने-आप लग जाएगा।`, `🎁 Aapke dost ka code ${r.code}: yahan har cheez pe ${r.offPct}% off. Payment pe apne aap lag jayega.`), 7000);
      track("home_friend_code", { code: r.code });
    }).catch(() => {});
  }
  // The ad behind this visit (utm_* on the address, else the one saved on this phone), so home_view and home_pick
  // can be split by campaign and language.
  function adTags() {
    const q = new URLSearchParams(location.search), out = {};
    let saved = {}; try { saved = JSON.parse(localStorage.getItem("ink-src") || "null") || {}; } catch {}
    for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "s"]) { const v = q.get(k) || saved[k]; if (v) out[k] = String(v).slice(0, 120); }
    return out;
  }
  function open(stepId) {
    if (HOME) HOME.hidden = true;
    document.getElementById("landing").hidden = true;
    document.getElementById("wizard").hidden = false;
    document.querySelector(".wfoot").hidden = true;
    if (!opened) { opened = true; W.ads.event("ViewContent", { content_name: "Shaadi Movie quiz" }); track("movie_quiz_open", { lang: cur }); }
    const firstMissing = STEPS.findIndex((s) => (!s.when || s.when()) && s.valid());
    const want = STEPS.findIndex((s) => s.id === stepId);
    show(want >= 0 && (firstMissing < 0 || want <= firstMissing) ? want : Math.max(0, firstMissing));
  }
  // Back from the first question: home when there is one; "about" links always open the details page.
  function close(about) {
    if (HOME && !about) return showHome();
    if (HOME) HOME.hidden = true;
    document.getElementById("wizard").hidden = true;
    document.getElementById("landing").hidden = false;
    document.querySelector(".wfoot").hidden = false;
    window.scrollTo(0, 0);
    history.replaceState(null, "", location.pathname + location.search);
  }

  // ---------- landing ----------
  // What the server says goes into a film right now (config.movieFilm), so the price list only promises what is on.
  function filmExtras(sku) {
    const f = cfg.movieFilm || {}, n = ANNIV ? 0 : Number(f.lines?.[sku]) || 0, out = []; // anniversary films have no dialogue
    if (n) out.push(f.lipsync
      ? [`${n} dialogues from your story, lip-synced (English, Hindi or Hinglish)`, `आपकी कहानी से ${n} डायलॉग, होंठ हिलते हुए (हिंदी, अंग्रेज़ी या हिंग्लिश)`, `Aapki kahani se ${n} dialogues, lip-sync ke saath (Hindi, English ya Hinglish)`]
      : [`${n} dialogues from your story (English, Hindi or Hinglish)`, `आपकी कहानी से ${n} डायलॉग (हिंदी, अंग्रेज़ी या हिंग्लिश)`, `Aapki kahani se ${n} dialogues (Hindi, English ya Hinglish)`]);
    if (f.score) out.push(["Music that changes with every scene", "हर सीन के साथ बदलता संगीत", "Har scene ke saath badalta music"]);
    return out;
  }
  function drawTiers() {
    const box = document.getElementById("tiers");
    if (!box) return;
    box.replaceChildren(...TIERS.map((t) => el("div", { class: t.pick ? "m-tier best" : "m-tier" },
      t.pick ? pickTag() : null, el("h3", {}, L(t.name)), el("div", { class: "price" }, ...priceTag(t.sku)), pickNote(t) ? el("p", { class: "tier-note" }, pickNote(t)) : null,
      el("ul", {}, [t.line, ...t.list, ...filmExtras(t.sku)].map((x) => el("li", {}, L(x)))),
      el("button", { class: t.pick ? "btn block" : "btn ghost block", type: "button", onclick: () => { state.minutes = t.m; save(); open("who"); } }, T("Start", "शुरू करें", "Shuru karein")))));
  }
  document.querySelectorAll("[data-start]").forEach((b) => b.addEventListener("click", () => open("who")));
  document.querySelectorAll("[data-about]").forEach((b) => b.addEventListener("click", (e) => { e.preventDefault(); close(true); }));
  document.querySelectorAll("[data-home]").forEach((b) => b.addEventListener("click", (e) => { e.preventDefault(); HOME ? showHome() : close(true); }));
  // Product links carry the ad tags, language and state on (not ?home), so each product page keeps them.
  document.querySelectorAll("[data-home-pick]").forEach((a) => {
    const q = new URLSearchParams(location.search), u = new URL(a.getAttribute("href"), location.origin);
    for (const [k, v] of q) if (/^utm_/.test(k) || ["fbclid", "gclid", "s", "ref", "code"].includes(k)) u.searchParams.set(k, v);
    a.href = u.pathname + u.search;
    a.addEventListener("click", () => { u.searchParams.set("l", cur); a.href = u.pathname + u.search; track("home_pick", { pick: a.dataset.homePick, lang: cur, ...adTags() }); });
  });
  document.querySelectorAll("[data-home-continue]").forEach((b) => b.addEventListener("click", () => {
    track("home_pick", { pick: "continue", lang: cur, ...adTags() });
    history.pushState(null, "", `${location.search}#who`);
    open("order"); // open() stops at the first step still unanswered
  }));
  document.querySelectorAll("[data-home-film]").forEach((b) => b.addEventListener("click", () => {
    const k = b.dataset.homeFilm || "film";
    W.view(k);
    track("home_pick", { pick: k, lang: cur, ...adTags() });
    history.pushState(null, "", `${location.search}#who`); // the phone's back button returns to the collection
    open("who");
  }));
  // Real view counts under each product card, from our own server (one per visitor per product per day).
  // Shown only from 25 views up, so a new product never shows a tiny number; nothing is made up.
  if (HOME) fetch(`${W.API}/api/wedding/config?views=1`).then((r) => r.json()).then((o) => {
    HOME.querySelectorAll("[data-views]").forEach((n) => {
      const v = Number(o[n.dataset.views]) || 0;
      if (v < 25) return;
      const s = v >= 1000 ? `${(v / 1000).toFixed(v >= 10000 ? 0 : 1).replace(/\.0$/, "")}k` : String(v);
      // a plain outline eye, like the view counts on Instagram or YouTube (static markup, no data in it)
      n.innerHTML = '<svg class="hx-eye" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
      n.append(` ${s} ${T("views", "बार देखा गया", "views")}`); n.hidden = false;
    });
  }).catch(() => {});
  // How each product arrives, next to its price (true for each: photos are made on screen in about a minute and
  // emailed via the order page; the video apps take minutes and are emailed when ready; see receipts.js).
  if (HOME) {
    const I = (en, hi, hg) => [`⚡ Instant Download | ${en}`, `⚡ तुरंत डाउनलोड | ${hi}`, `⚡ Instant Download | ${hg}`];
    const frame = I("Photo Frame Ready", "फ़्रेम करने लायक़", "Frame karne laayak");
    const minutes = ["⏱ Ready in minutes · email when done", "⏱ कुछ मिनट में · बनते ही ईमेल", "⏱ Kuch minute mein · bante hi email"];
    const DL = {
      prewedding: frame, portraits: frame, styles: frame, background: frame,
      stickers: I("WhatsApp Sticker Ready", "WhatsApp स्टिकर तैयार", "WhatsApp sticker ready"),
      comic: I("Share & Print Ready", "शेयर और प्रिंट के लिए तैयार", "Share aur print ke liye ready"),
      outfits: I("See It Before You Buy", "ख़रीदने से पहले देखें", "Khareedne se pehle dekhein"),
      angles: I("Album Ready", "एल्बम के लिए तैयार", "Album ke liye ready"),
      invitephoto: I("Invite Ready", "निमंत्रण के लिए तैयार", "Invite ke liye ready"),
      photofix: I("Status & Print Ready", "स्टेटस और प्रिंट के लिए तैयार", "Status aur print ke liye ready"),
      cards: ["⚡ Instant Download", "⚡ तुरंत डाउनलोड", "⚡ Instant Download"], reel: minutes, clip: minutes, tape: minutes,
    };
    HOME.querySelectorAll(".hx-meta [data-views]").forEach((n) => {
      const d = DL[n.dataset.views];
      if (d) n.parentElement.after(el("small", { class: "hx-dl", "data-hi": d[1], "data-hg": d[2] }, T(d[0], d[1], d[2])));
    });
  }
  // The collection's pictures move: sample films play while on screen, photos cross-fade, the website scrolls.
  // Videos load only when their card comes into view; nothing moves for reduced motion or data saver.
  if (HOME) (() => {
    const fades = [...HOME.querySelectorAll("[data-fade]")], vids = [...HOME.querySelectorAll("video[data-src]")];
    fades.forEach((f) => f.querySelector(".hm-sl")?.classList.add("on"));
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.connection?.saveData || !("IntersectionObserver" in window)) return;
    HOME.classList.add("moving");
    const seen = new Set();
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      const n = e.target;
      if (e.isIntersecting) seen.add(n); else seen.delete(n);
      if (n.tagName !== "VIDEO") return;
      if (e.isIntersecting) { if (!n.getAttribute("src")) n.src = n.dataset.src; n.play().catch(() => {}); } else n.pause();
    }), { threshold: 0.25 });
    [...vids, ...fades].forEach((n) => io.observe(n));
    setInterval(() => {
      if (HOME.hidden || document.hidden) return;
      fades.forEach((f) => {
        if (!seen.has(f)) return;
        const s = [...f.querySelectorAll(".hm-sl")], k = s.findIndex((x) => x.classList.contains("on"));
        s[k]?.classList.remove("on"); s[(k + 1) % s.length].classList.add("on");
      });
    }, 2800);
  })();
  // Back from the wizard to the collection (the wizard keeps its step in the address with replaceState).
  if (HOME) window.addEventListener("popstate", () => { if (!location.hash && HOME.hidden) showHome(); });

  // Partner links: shaadimovie.com/?ref=partnername&code=SHAADI10. Kept with the draft and recorded on the order.
  // Also kept on the phone under one key for both the wedding and the anniversary page ("sm-partner"), so a couple
  // who comes back later, or switches to the other page, still has the partner's ref and code.
  const PARTNER = "sm-partner";
  let partner = {};
  try { partner = JSON.parse(localStorage.getItem(PARTNER) || "{}") || {}; } catch {}
  const urlQ = new URLSearchParams(location.search);
  const ref = (urlQ.get("ref") || "").toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 40);
  // Discount links: shaadimovie.com/?code=SHAADI10. Checked with the server; a code that doesn't work is dropped quietly.
  const linkCode = (urlQ.get("code") || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 24);
  if (ref || linkCode) { partner = { ref: ref || partner.ref || "", code: linkCode || (ref ? "" : partner.code || ""), at: Date.now() }; try { localStorage.setItem(PARTNER, JSON.stringify(partner)); } catch {} }
  if (ref) { state.ref = ref; save(); } else if (!state.ref && partner.ref) { state.ref = partner.ref; save(); }
  const startCode = linkCode || (urlQ.get("for") === "client" && signedStudio()?.code) || state.code || partner.code || "";
  const tryCode = (n) => applyCode(startCode, true).then((err) => {
    if (codeLater) { if (n < 4) setTimeout(() => { if (!codePrices && state.code === startCode.toUpperCase()) tryCode(n + 1); }, 3000 * n); return; }
    if (err) codeGone = startCode;
    if (err && startCode === partner.code) { partner.code = ""; try { localStorage.setItem(PARTNER, JSON.stringify(partner)); } catch {} }
    if ((STEPS[at]?.id === "order" || (creatorOn && STEPS[at]?.id === "who")) && !document.getElementById("wizard").hidden) show(at); drawTiers();
  });
  if (startCode) tryCode(1);

  cfg.prices = { movie_30s: { rupees: 1599 }, movie_45s: { rupees: 2000 }, movie_1: { rupees: 2999 }, movie_2: { rupees: 4500 }, movie_3: { rupees: 5999 }, movie_invite: { rupees: 999 } };
  // The page opens on the first question (or where the visitor left off); prices and details sit behind a link.
  const startStep = location.hash.slice(1);
  document.getElementById("wizard").hidden = true;
  applyLang();
  // Audience links for ads: ?for=sibling (wedding: us, usdone, child, sibling, friend; anniversary: parents,
  // grandparents, us, other) answers "who is this for?" already, so the page starts at their names. A draft that
  // already has names keeps its own answer.
  // ("someone" was called "other" before, which clashed with "write your own"; old links and drafts still work)
  if (ANNIV && state.picks.who === OTHER) { state.picks.who = "someone"; save(); }
  if (urlQ.get("for") === "client" && signedStudio()) creatorOn = true; // "My client's wedding" is a choice before the code is checked again
  const forWho = ((w) => (ANNIV && w === "other" ? "someone" : w))((urlQ.get("for") || "").toLowerCase());
  const whoStep = STEPS.find((x) => x.id === "who");
  let forStart = "";
  if (whoStep && optsOf(whoStep).some((o) => o[0] === forWho) && !A.bride?.trim()) {
    state.picks.who = forWho; compile(whoStep); save(); forStart = "names";
    track("movie_for", { who: forWho });
  }
  // Ads and deep links (utm_*, fbclid, ?for=, ?p=, ?s=, ?l=, ?ref=, ?code=, a #step) go straight to the film's first
  // question, as do visitors who already started a film here. Everyone else lands on the collection.
  const deepLink = [...urlQ.keys()].some((k) => /^utm_/.test(k) || ["fbclid", "gclid", "for", "p", "s", "l", "ref", "code"].includes(k));
  // ?home=1 always opens the collection (ads that land on every product, e.g. /?home=1&l=mr&utm_...). Visitors who
  // already started a film also land there, with a "continue" card on top.
  if (HOME && urlQ.get("home") === "1") showHome();
  else if (HOME && !startStep && !deepLink && !forStart) showHome();
  else open(startStep && STEPS.some((s) => s.id === startStep) ? startStep : forStart || "who");
  fetch("/movie/samples/manifest.json").then((r) => (r.ok ? r.json() : {})).then((m) => {
    samples = Object.assign(samples, m || {});
    if (["who", "styles", "order"].includes(STEPS[at]?.id) && !document.getElementById("wizard").hidden) show(at);
  }).catch(() => {});
  W.config().then((c) => {
    cfg = c;
    // Older cached config without movie prices: fall back to the launch prices.
    cfg.prices = Object.assign({ movie_30s: { rupees: 1599 }, movie_45s: { rupees: 2000 }, movie_1: { rupees: 2999 }, movie_2: { rupees: 4500 }, movie_3: { rupees: 5999 }, movie_invite: { rupees: 999 } }, cfg.prices);
    cfg.features = Object.assign({ movie: false }, cfg.features);
    applyLang();
  });
})();
