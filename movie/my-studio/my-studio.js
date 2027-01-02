/* Shaadi Movie: My studio (shaadimovie.com/my-studio/).
   A photographer's or planner's own page: their code, their couples' films with what each needs next, and their prices.
   Opened with the private link from their approval email (#code=…&key=…). The key is then kept on this phone and taken
   out of the address. The code alone never opens it (server: creators.js). */
(() => {
  const W = window.Wedding, { el, tr } = W;
  const root = document.getElementById("stu"), KEEP = "sm-studio", HOME = W.MOVIE_BASE || "";
  const rs = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };
  const h = new URLSearchParams(location.hash.slice(1));
  let me = h.get("code") && h.get("key") ? { code: h.get("code").toUpperCase(), key: h.get("key") } : read(KEEP);
  if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  let data = null, notice = "";

  const LEN = { 0.25: ["Video invite", "वीडियो निमंत्रण"], 0.5: ["30 seconds", "30 सेकंड"], 0.75: ["45 seconds", "45 सेकंड"], 1: ["1 minute", "1 मिनट"], 2: ["2 minutes", "2 मिनट"], 3: ["3 minutes", "3 मिनट"] };
  const SKUS = [["movie_30s", 0.5], ["movie_45s", 0.75], ["movie_1", 1], ["movie_2", 2], ["movie_3", 3]];
  const day = (ms) => new Date(ms).toLocaleDateString(({ hi: "hi-IN", mr: "mr-IN-u-nu-latn", bn: "bn-IN-u-nu-latn", ta: "ta-IN" })[W.uiLang()] || "en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "long" });
  const filmLink = (f) => `${HOME}/status/#id=${encodeURIComponent(f.id)}&key=${encodeURIComponent(f.key)}`;
  const DAY = 86400000; // files are deleted 30 days after they're made (the privacy page), which can be a little before delivery: we say 28

  /// What a film needs next: [what to say, the button, does it wait for the studio?]
  function next(f) {
    const open = tr("Open this film", "यह फ़िल्म खोलें");
    if (f.status === "refunded") return [tr("Refunded.", "पैसा लौटा दिया गया।"), "", false];
    if (f.status === "draft") return [tr("Saved, not paid yet.", "सेव है, पेमेंट बाकी है।"), tr("Finish and pay", "पूरा करें और पेमेंट करें"), false];
    if (f.status === "photo") return [tr("The AI couldn't use one of the photos. Add another one and we carry on.", "AI एक फ़ोटो इस्तेमाल नहीं कर पाया। दूसरी जोड़ दें, हम आगे बढ़ जाएँगे।"), tr("Add a photo", "फ़ोटो जोड़ें"), true];
    if (f.status === "approval") return [tr("Check how your couple looks. We make the film after your OK.", "देखिए आपके कपल कैसे दिख रहे हैं। आपकी मंज़ूरी के बाद हम फ़िल्म बनाते हैं।"), tr("Check and approve", "जाँचें और मंज़ूर करें"), true];
    if (f.status === "changes") return [tr("We're making the changes you asked for.", "आपके बताए बदलाव किए जा रहे हैं।"), open, false];
    if (f.status === "delivered" && f.due && (f.deliveredAt || Date.now()) + 30 * DAY > Date.now()) return [tr(`Ready to watch. Pay the other ${rs(f.due)} to download it clean.`, `देखने के लिए तैयार। साफ़ फ़िल्म डाउनलोड करने के लिए बाकी ${rs(f.due)} दें।`), tr("Watch and pay the rest", "देखें और बाकी पेमेंट करें"), true];
    if (f.status === "delivered") {
      const at = f.deliveredAt || Date.now(), until = at + 28 * DAY;
      if (at + 30 * DAY < Date.now()) return [tr("Delivered. The film was deleted after 30 days, as promised.", "डिलीवर हो गई। वादे के मुताबिक 30 दिन बाद फ़िल्म हटा दी गई।"), "", false];
      return [tr(`Ready. Download it by ${day(until)}; after that it's deleted.`, `तैयार है। ${day(until)} तक डाउनलोड कर लें, उसके बाद हटा दी जाएगी।`), tr("Watch and download", "देखें और डाउनलोड करें"), false];
    }
    if (f.status === "failed") return [tr("Something went wrong. Our team has been told and will fix it or refund you.", "कुछ गड़बड़ हुई। हमारी टीम को पता है, वे ठीक करेंगे या पैसा लौटाएँगे।"), open, false];
    return [tr("We're making it. We'll email you when it needs you.", "हम इसे बना रहे हैं। आपकी ज़रूरत होगी तो ईमेल करेंगे।"), open, false];
  }

  function filmCard(f) {
    const [say, button, todo] = next(f), len = LEN[f.minutes];
    const bits = [len ? tr(...len) : "", f.kind === "anniversary" ? tr("anniversary", "सालगिरह") : "", f.paidAt ? tr(`${rs(f.rupees)} paid on ${day(f.paidAt)}`, `${rs(f.rupees)} पेमेंट, ${day(f.paidAt)}`) : tr(`started ${day(f.created)}`, `${day(f.created)} को शुरू`), f.noLogo ? tr("no logo", "बिना लोगो") : ""].filter(Boolean);
    return el("article", { class: `su-film${todo ? " todo" : ""}` }, el("h3", {}, f.names || tr("A couple", "एक कपल")), el("p", {}, bits.join(" · ")), el("p", { class: "now" }, say),
      button ? el("a", { class: `btn block${todo || f.status === "draft" ? "" : " ghost"}`, href: filmLink(f) }, button) : null);
  }

  function draw() {
    if (!data) return signIn();
    const s = data.studio, films = [...s.films].sort((a, b) => Number(next(b)[2]) - Number(next(a)[2])); // what waits for them first, newest first
    const waiting = films.filter((f) => next(f)[2]).length;
    const copy = el("button", { class: "btn ghost", type: "button", onclick: () => W.copy(s.code).then(() => W.toast(tr("Code copied", "कोड कॉपी हुआ"))) }, tr("Copy", "कॉपी"));
    const logo = el("button", { class: "btn ghost block", type: "button", onclick: async () => {
      W.busy(logo, true); W.track("studio_nologo_ask", {});
      try { data = await W.api("my-studio", { body: { ...me, action: "nologo" } }); draw(); } catch (e) { W.busy(logo, false); W.toast(e.message); }
    } }, tr("Take Shaadi Movie's logo off my films", "मेरी फ़िल्मों से Shaadi Movie का लोगो हटाएँ"));
    root.replaceChildren(...[
      el("span", { class: "eyebrow" }, tr("My studio", "मेरा स्टूडियो")), el("h1", {}, s.name),
      waiting ? el("p", { class: "hint" }, waiting === 1 ? tr("One film is waiting for you.", "एक फ़िल्म आपका इंतज़ार कर रही है।") : tr(`${waiting} films are waiting for you.`, `${waiting} फ़िल्में आपका इंतज़ार कर रही हैं।`)) : null,
      el("div", { class: "su-code" }, el("div", {}, el("small", {}, tr("Your code", "आपका कोड")), el("b", {}, s.code), el("small", {}, tr(`${s.pct}% off every film. It's already on, on this phone.`, `हर फ़िल्म पर ${s.pct}% छूट। इस फ़ोन पर यह पहले से चालू है।`))), copy),
      el("a", { class: "btn block", href: `${HOME}/?new=1&for=client` }, s.films.length ? tr("Start the next couple's film", "अगले कपल की फ़िल्म शुरू करें") : tr("Start your first couple's film", "पहले कपल की फ़िल्म शुरू करें")),
      el("p", { class: "hint small" }, tr("You need one photo of each of them and a few lines of their story. The First Look is free, so you can show it to them before you pay.", "दोनों की एक-एक फ़ोटो और उनकी कहानी की कुछ बातें चाहिए। पहली झलक मुफ़्त है, तो पेमेंट से पहले उन्हें दिखा सकते हैं।")),
      el("h2", {}, tr("Your couples' films", "आपके कपल्स की फ़िल्में")),
      ...(films.length ? films.map(filmCard) : [el("p", { class: "hint" }, tr("None yet. Every film you start from this phone shows up here, with what it needs next.", "अभी कोई नहीं। इस फ़ोन से शुरू की हर फ़िल्म यहाँ दिखेगी, और उसे आगे क्या चाहिए वह भी।")),
        el("a", { class: "btn ghost block", href: "/movie/samples/kavya-full.mp4" }, tr("Watch a sample film to show couples", "कपल्स को दिखाने के लिए नमूना फ़िल्म देखें"))]),
      s.totals.films ? el("p", { class: "hint small" }, s.totals.films === 1 ? tr(`1 film, ${rs(s.totals.rupees)} paid in the last 90 days.`, `पिछले 90 दिनों में 1 फ़िल्म, ${rs(s.totals.rupees)}।`) : tr(`${s.totals.films} films, ${rs(s.totals.rupees)} paid in the last 90 days.`, `पिछले 90 दिनों में ${s.totals.films} फ़िल्में, ${rs(s.totals.rupees)}।`)) : null,
      s.others ? el("p", { class: "notice" }, tr(`${s.others} more paid with your code from another phone and email. If that wasn't you, write to shaadimovieai@gmail.com and we'll change your code.`, `${s.others} और फ़िल्म आपके कोड से किसी दूसरे फ़ोन और ईमेल से ख़रीदी गई। अगर वह आप नहीं थे, तो shaadimovieai@gmail.com पर लिखें, हम कोड बदल देंगे।`)) : null,
      el("h2", {}, tr("Our logo on your films", "आपकी फ़िल्मों पर हमारा लोगो")),
      s.unbranded ? el("p", { class: "hint" }, tr("Off. Your films end without our logo or website.", "बंद है। आपकी फ़िल्मों के आख़िर में हमारा लोगो या वेबसाइट नहीं आती।"))
        : s.logoAsked ? el("p", { class: "hint" }, tr("You've asked for films without our logo. We'll switch it on by hand; films paid after that end without it.", "आपने बिना लोगो वाली फ़िल्में माँगी हैं। हम इसे ख़ुद चालू करेंगे; उसके बाद पेमेंट की गई फ़िल्मों में लोगो नहीं होगा।"))
        : el("div", {}, el("p", { class: "hint" }, tr("Each film ends with a 2-second card with our logo and website. You can have your films without it, free.", "हर फ़िल्म के आख़िर में 2 सेकंड का कार्ड आता है, हमारे लोगो और वेबसाइट के साथ। आप इसके बिना भी ले सकते हैं, मुफ़्त।")), logo),
      el("h2", {}, tr("What you pay", "आपकी कीमत")),
      el("table", { class: "su-price" }, el("tbody", {}, ...SKUS.filter(([k]) => data.prices[k]).map(([k, m]) => el("tr", {}, el("td", {}, tr(...LEN[m])), el("td", {}, el("s", {}, rs(data.prices[k].was)), rs(data.prices[k].rupees)))))),
      el("p", { class: "hint small" }, tr("What you charge your couple is up to you. You can pay half now and the rest after you watch the film.", "अपने कपल से कितना लेना है, यह आप तय करें। अभी आधा और फ़िल्म देखने के बाद बाकी दे सकते हैं।")),
      el("div", { class: "su-foot" }, el("a", { class: "linkbtn", href: `${HOME}/anniversary/?new=1&for=client` }, tr("Make an anniversary film", "सालगिरह की फ़िल्म बनाएँ")), el("a", { class: "linkbtn", href: "/creators/" }, tr("How it works", "यह कैसे काम करता है")), el("a", { class: "linkbtn", href: `mailto:shaadimovieai@gmail.com?subject=${encodeURIComponent(`Ten or more films, studio code ${s.code}`)}` }, tr("Ask about 10 or more films", "10 या ज़्यादा फ़िल्मों के बारे में पूछें")),
        el("button", { class: "linkbtn", type: "button", onclick: signOut }, tr("Sign out on this phone", "इस फ़ोन से साइन आउट करें"))),
    ].filter(Boolean));
  }

  function signOut() {
    try { localStorage.removeItem(KEEP); const p = read("sm-partner") || {}; delete p.code; localStorage.setItem("sm-partner", JSON.stringify(p));
      for (const k of ["ink-movie-draft", "ink-anniv-draft"]) { const d = read(k); if (d?.code) { delete d.code; localStorage.setItem(k, JSON.stringify(d)); } } } catch {}
    me = null; data = null; notice = tr("Signed out. Your link in the email opens this page again.", "साइन आउट हो गया। ईमेल वाला लिंक यह पेज फिर खोल देगा।"); draw();
  }

  function signIn() {
    const email = el("input", { type: "email", required: true, autocomplete: "email", inputmode: "email", autocapitalize: "none", spellcheck: "false", placeholder: "you@gmail.com" });
    const say = el("div", { role: "status" }), go = el("button", { class: "btn block", type: "submit" }, tr("Email me my link", "मुझे मेरा लिंक ईमेल करें"));
    const form = el("form", { novalidate: true, onsubmit: async (e) => {
      e.preventDefault(); say.replaceChildren(); W.busy(go, true);
      try { await W.api("my-studio", { body: { action: "link", email: email.value } }); say.replaceChildren(el("div", { class: "notice" }, tr("If that email has a studio code, the link is on its way. Look in spam too.", "अगर इस ईमेल पर स्टूडियो कोड है, तो लिंक भेज दिया गया है। स्पैम में भी देखें।"))); }
      catch (x) { say.replaceChildren(el("div", { class: "notice bad" }, x.message)); } finally { W.busy(go, false); }
    } }, el("label", { class: "field" }, el("span", {}, tr("The email you applied with", "जिस ईमेल से आपने अप्लाई किया था")), email), go, say);
    root.replaceChildren(...[el("span", { class: "eyebrow" }, tr("For photographers and planners", "फ़ोटोग्राफ़र और प्लानर के लिए")), el("h1", {}, tr("My studio", "मेरा स्टूडियो")), notice ? el("div", { class: "notice" }, notice) : null,
      el("p", { class: "hint" }, tr("Your code, your couples' films and your prices. Open it with the link in your approval email, or get the link again:", "आपका कोड, आपके कपल्स की फ़िल्में और आपकी कीमतें। मंज़ूरी वाले ईमेल के लिंक से खोलें, या लिंक फिर से मँगाएँ:")), form,
      el("p", { class: "hint", style: "margin-top:24px" }, tr("No code yet? ", "अभी कोड नहीं है? "), el("a", { href: "/creators/#apply" }, tr("Apply for one", "यहाँ अप्लाई करें")))].filter(Boolean));
  }

  async function load() {
    if (!me?.code || !me?.key) return draw();
    try {
      data = await W.api("my-studio", { body: { code: me.code, key: me.key } });
      localStorage.setItem(KEEP, JSON.stringify({ code: me.code, key: me.key }));
      localStorage.setItem("sm-partner", JSON.stringify({ ...(read("sm-partner") || {}), code: me.code, at: Date.now() })); // their price, on every film from this phone
      W.track("studio_page", { films: data.studio.films.length });
      draw();
    } catch (e) {
      if (e.data?.code === "signin") { if (read(KEEP)?.key === me.key) localStorage.removeItem(KEEP); me = null; notice = tr("This link doesn't work any more. Get a new one below.", "यह लिंक अब काम नहीं करता। नीचे से नया मँगाएँ।"); return draw(); }
      root.replaceChildren(el("div", { class: "notice bad" }, e.message), el("button", { class: "btn block", type: "button", onclick: load }, tr("Try again", "फिर कोशिश करें")));
    }
  }
  W.setupLangToggle?.(() => draw());
  load();
  document.addEventListener("visibilitychange", () => { if (!document.hidden && data) load(); }); // back from a film's page: show what changed
})();
