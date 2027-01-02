/* The couple's private movie page: progress while it's made, then the film to watch, download and share. */
(function () {
  const W = window.Wedding;
  const { el } = W;
  // A video invite's page (m.invite) uses the same screens, with "invite" where they say "film".
  let inviteMode = false;
  const tr = (en, hi) => {
    const s = W.tr(en, hi);
    if (!inviteMode) return s;
    return s.replace(/Shaadi Movie/g, "\u0001").replace(/Shaadi film|\bfilm\b|\bmovie\b/g, "invite").replace(/\bFilm\b|\bMovie\b/g, "Invite").replace(/शादी फ़िल्म|फ़िल्म/g, "वीडियो").replace(/\u0001/g, "Shaadi Movie");
  };
  const root = document.getElementById("st");
  const h = new URLSearchParams(location.hash.slice(1));
  const id = h.get("id"), key = h.get("key"), payKey = h.get("pay"), linkCode = (h.get("code") || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 24);
  let timer, hintTimer, lateSeen = false, drawn = "", draftChecks = 0;
  const SHOW_REFUND_FORM = false;
  // What each step really does, shown one line at a time under the step that's running (no made-up progress).
  const HINTS = {
    paid: [["Starting your film", "आपकी फ़िल्म शुरू हो रही है"]],
    writing: [["Reading your story", "आपकी कहानी पढ़ी जा रही है"], ["Planning the scenes", "सीन तय किए जा रहे हैं"], ["Writing the dialogues", "डायलॉग लिखे जा रहे हैं"]],
    filming: [["Bringing your photos to life", "आपकी फ़ोटो में जान डाली जा रही है"], ["Filming one scene at a time", "एक-एक सीन बन रहा है"]],
    review: [["Putting the scenes together", "सीन जोड़े जा रहे हैं"], ["Adding the music", "संगीत जोड़ा जा रहा है"], ["Checking every scene", "हर सीन जाँचा जा रहा है"]],
  };
  const payCard = (ok) => el("div", { class: `pay-card${ok ? "" : " wait"}`, role: "status" }, el("span", { class: "ic", "aria-hidden": "true" }, ok ? "✓" : "…"),
    el("div", {}, el("b", {}, ok ? tr("Payment confirmed", "पेमेंट पक्का हो गया") : tr("We haven't received your payment yet", "आपका पेमेंट अभी नहीं मिला")),
      el("span", {}, ok ? tr("Thank you! Your film is being made. We'll email you the moment it's ready.", "धन्यवाद! आपकी फ़िल्म बन रही है। तैयार होते ही ईमेल करेंगे।")
        : tr("If money was taken, it will show up here within a few minutes. Nothing more is charged.", "अगर पैसा कटा है तो कुछ मिनट में यहाँ दिखेगा। दोबारा कुछ नहीं कटेगा।"))));

  const STAGES = [
    ["paid", "Payment confirmed", "पेमेंट पक्का"],
    ["writing", "Writing your story", "आपकी कहानी लिखी जा रही है"],
    ["filming", "Filming the scenes", "सीन बन रहे हैं"],
    ["review", "Final check", "आख़िरी जाँच"],
    ["delivered", "Your film is ready", "आपकी फ़िल्म तैयार है"],
  ];
  const ORDER = { draft: -1, paid: 0, writing: 1, filming: 2, review: 3, assembling: 3, ready: 3, delivered: 4, changes: 4, failed: 1 };
  // Characters first: after payment we make the two of them and two sample scenes; they approve before the video is made.
  const GATE_STAGES = [STAGES[0], STAGES[1], ["approval", "Approve the two of you", "आप दोनों को मंज़ूर करें"], STAGES[2], STAGES[3], STAGES[4]];
  const gateOrder = (m) => ({ draft: -1, paid: 0, writing: 1, approval: 2, filming: m.characters?.approved ? 3 : 2, review: 4, assembling: 4, ready: 4, delivered: 5, changes: 5, failed: 1 })[m.status];
  const GATE_HINTS = [["Making the two of you as you'll look in your film", "आप दोनों को वैसा बनाया जा रहा है जैसे आप फ़िल्म में दिखेंगे"], ["Making two sample scenes", "दो नमूना सीन बन रहे हैं"]];

  // ---------- family payment link (#id=...&pay=...): pay for the couple's film; nothing else of theirs is shown ----------
  // A studio's film for its client (server creators.js): the page speaks to the studio, and nothing on it advertises us.
  let client = false, fileName = "our-shaadi-movie.mp4";
  const me = (en, hi, sEn, sHi) => (client ? tr(sEn, sHi) : tr(en, hi));
  const signedStudio = () => { try { const x = JSON.parse(localStorage.getItem("sm-studio") || "null"); return x?.code && x?.key ? x : null; } catch { return null; } };
  const allFilms = () => (client && signedStudio() ? el("a", { class: "linkbtn studio-back", href: "/my-studio/" }, tr("← All my films", "← मेरी सारी फ़िल्में")) : null);
  const PRICE = { 0.25: ["movie_invite", "20-second", "20 सेकंड की"], 0.5: ["movie_30s", "30-second", "30 सेकंड की"], 0.75: ["movie_45s", "45-second", "45 सेकंड की"], 1: ["movie_1", "1-minute", "1 मिनट की"], 2: ["movie_2", "2-minute", "2 मिनट की"], 3: ["movie_3", "3-minute", "3 मिनट की"] };
  async function loadPay() {
    let p;
    try { p = (await W.api(`movie?id=${encodeURIComponent(id)}&pay=${encodeURIComponent(payKey)}`)).pay; }
    catch (e) { return root.replaceChildren(el("h2", {}, tr("This link doesn't work", "यह लिंक काम नहीं कर रहा")), el("p", { class: "hint" }, tr("Ask the couple to send the payment link again.", "जोड़े से पेमेंट लिंक फिर से भेजने को कहें।"))); }
    if (!p) return root.replaceChildren(el("h2", {}, tr("This link doesn't work", "यह लिंक काम नहीं कर रहा")));
    const names = p.kind === "anniversary" && !(p.names.bride || p.names.groom) ? p.names.nicknames : [p.names.bride, p.names.groom].filter(Boolean).join(" & ");
    const [sku, len, hi] = PRICE[p.minutes] || PRICE[2], en = tr(len, hi);
    const parts = [el("span", { class: "eyebrow" }, tr("Our Shaadi Movie", "हमारी शादी की फ़िल्म")), el("h1", {}, names || tr("A Shaadi film", "एक शादी फ़िल्म"))];
    if (p.paid) {
      parts.push(el("div", { class: "notice" }, tr("This film is paid for. Thank you! The couple gets the film by email as soon as it's ready.", "इस फ़िल्म का पेमेंट हो चुका है। धन्यवाद! फ़िल्म तैयार होते ही जोड़े को ईमेल पर मिल जाएगी।")));
      return root.replaceChildren(...parts.filter(Boolean));
    }
    const cfg = await W.config().catch(() => ({}));
    let rupees = cfg?.prices?.[sku]?.rupees, was = 0, code = "";
    // The couple's discount code rides along in the link; the server prices it again when the order is made.
    if (linkCode) try { const r = await W.api(`code?code=${encodeURIComponent(linkCode)}`); if (r.ok && r.prices[sku]) { rupees = r.prices[sku].rupees; was = r.prices[sku].was; code = r.code; } } catch {}
    const status = el("div");
    const btn = el("button", { class: "btn block", type: "button", onclick: async () => {
      status.replaceChildren(); W.busy(btn, true, tr("Opening secure payment…", "सुरक्षित पेमेंट खुल रहा है…"));
      try { await W.buy(sku, { movie: id, pay: payKey, ...(code ? { code } : {}), back: `${W.MOVIE_BASE}/status/#id=${encodeURIComponent(id)}&pay=${encodeURIComponent(payKey)}${code ? `&code=${code}` : ""}` }); }
      catch (e) { if (/already paid/.test(e.data?.error || "")) return loadPay(); status.replaceChildren(el("div", { class: `notice${e.cancelled ? "" : " bad"}` }, e.message)); }
      finally { W.busy(btn, false); }
    } }, rupees ? tr(`Pay ₹${Number(rupees).toLocaleString("en-IN")} for their film`, `उनकी फ़िल्म के लिए ₹${Number(rupees).toLocaleString("en-IN")} दें`) : tr("Pay for their film", "उनकी फ़िल्म के लिए पेमेंट करें"));
    parts.push(el("p", { class: "hint" }, tr(`${names || "The couple"} sent you this link to pay for their ${en} Shaadi film, made with AI from their photos and story. They get the film by email; this page only takes the payment.`,
      `${names || "जोड़े"} ने यह लिंक अपनी ${hi} शादी फ़िल्म के पेमेंट के लिए भेजा है, जो उनकी फ़ोटो और कहानी से AI द्वारा बनेगी। फ़िल्म उन्हें ईमेल पर मिलेगी; यह पेज सिर्फ़ पेमेंट के लिए है।`)),
      was ? el("p", { class: "hint" }, tr(`Price with code ${code}: `, `कोड ${code} के साथ कीमत: `), el("s", {}, `₹${Number(was).toLocaleString("en-IN")}`), ` ₹${Number(rupees).toLocaleString("en-IN")}`) : null,
      btn, status, el("p", { class: "hint small", style: "margin-top:12px" }, tr("One payment by UPI or card. Full refund if the film can't be made.", "UPI या कार्ड से एक बार पेमेंट। फ़िल्म न बन पाए तो पूरा पैसा वापस।"), cfg?.paymentProvider ? ` ${W.payNote(cfg)}` : ""));
    root.replaceChildren(...parts.filter(Boolean));
  }


  // ---------- not paid yet: everything they'd get, and every way to pay (no money-back line here, by design) ----------
  const READY_HOURS = { 0.25: 2, 0.5: 3, 0.75: 3, 1: 4, 2: 5, 3: 6 };
  const rs = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
  const testGroup = () => { try { const t = JSON.parse(localStorage.getItem("sm-test") || "null"); return t?.group || ""; } catch { return ""; } };
  function liveLine() {
    const box = el("p", { class: "live-line" });
    W.api("config?live=1").then((c) => {
      const bits = [];
      if (c?.looks?.n) bits.push(tr(`${c.looks.n.toLocaleString("en-IN")} First Looks made in the last ${c.looks.hours} hours`, `पिछले ${c.looks.hours} घंटों में ${c.looks.n.toLocaleString("en-IN")} पहली झलक बनीं`));
      if (c?.films?.n) bits.push(tr(`${c.films.n.toLocaleString("en-IN")} films ordered in the last ${c.films.hours} hours`, `पिछले ${c.films.hours} घंटों में ${c.films.n.toLocaleString("en-IN")} फ़िल्में ऑर्डर हुईं`));
      if (bits.length) box.replaceChildren(el("span", { class: "live-dot", "aria-hidden": "true" }), bits.join(" · "));
    }).catch(() => {});
    return box;
  }
  // The 24-hour HD poster bonus (the server keeps the clock, from when their First Look was ready): pay the film in
  // time and the HD poster pack comes free. Counts down to the server's time; when it ends, the line goes away.
  let bonusSeen = false;
  function bonusLine(m, anniv, cfg) {
    if (!(m.bonusUntil > Date.now()) || m.invite) return null;
    const box = el("div", { class: "notice bonus-line", role: "note" });
    const p = rs(cfg?.prices?.movie_look_hd?.rupees || 249);
    const hi = W.uiLang?.() === "hi";
    const draw = () => {
      if (!box.isConnected && box.dataset.on) return clearInterval(t);
      box.dataset.on = "1";
      const ms = m.bonusUntil - Date.now();
      if (ms <= 0) { clearInterval(t); return box.remove(); }
      const left = hi ? `${Math.floor(ms / 3600000)} घंटे ${Math.floor((ms % 3600000) / 60000)} मिनट` : `${Math.floor(ms / 3600000)}h ${Math.floor((ms % 3600000) / 60000)}m`;
      box.replaceChildren(el("b", {}, anniv ? tr(`🎁 Order the film in the next ${left} → HD poster pack free (${p})`, `🎁 अगले ${left} में फ़िल्म ऑर्डर करें → HD पोस्टर पैक मुफ़्त (${p})`)
        : tr(`🎁 Order your film in the next ${left} → HD poster pack free (${p})`, `🎁 अगले ${left} में अपनी फ़िल्म ऑर्डर करें → HD पोस्टर पैक मुफ़्त (${p})`)),
        el("span", { class: "small" }, " ", tr("No watermark, plus 2 more poster styles, made with your film. Counted from when your First Look was ready.", "बिना वॉटरमार्क, और 2 और पोस्टर स्टाइल, फ़िल्म के साथ। समय आपकी पहली झलक तैयार होने से गिना जाता है।")));
    };
    const t = setInterval(draw, 30000);
    draw();
    if (!bonusSeen) { bonusSeen = true; W.track("firstlook_bonus_shown", { from: "draft", hoursLeft: Math.floor((m.bonusUntil - Date.now()) / 3600000) }); W.tally?.("bonus_shown"); }
    return box;
  }
  async function draftView(m, parts) {
    const anniv = m.kind === "anniversary";
    let draft = {};
    try { draft = JSON.parse(localStorage.getItem(anniv ? "ink-anniv-draft" : "ink-movie-draft") || "{}") || {}; } catch {}
    const fl = draft.jhalak?.image && ["ok", "limit"].includes(draft.jhalak.status) ? draft.jhalak.image : "";
    const gift = m.client || (Boolean(draft.picks?.who) && draft.picks.who !== "us");
    const cfg = await W.config().catch(() => ({}));
    const [sku, len, hi] = PRICE[m.minutes] || PRICE[1], en = tr(len, hi);
    const invite = Boolean(m.invite);
    // The code this film was saved with (the studio's own, from the server; else the one typed on this phone): the
    // price here must be the price they saw on the order screen. The server prices it again.
    let code = "", creator = false, was = 0, full = cfg?.prices?.[sku]?.rupees || 0;
    let kept = ""; try { kept = JSON.parse(localStorage.getItem("sm-partner") || "{}")?.code || ""; } catch {}
    const maybe = m.code || (draft.order?.id === id ? draft.code : "") || kept;
    let gone = "";
    for (let i = 0; maybe && !invite && i < 3; i++) try {
      const r = await W.api(`code?code=${encodeURIComponent(maybe)}`, { quiet: true }), p = r.ok && r.prices[sku];
      if (p) { code = r.code; creator = Boolean(r.creator); was = p.was; full = p.rupees; } else if (m.code) gone = m.code;
      break;
    } catch { if (i < 2) await new Promise((ok) => setTimeout(ok, 1500)); else { code = maybe; creator = Boolean(m.code); } } // can't check it now: it still goes with the payment, and the server prices it
    const status = el("div");
    const pay = async (btn, half) => {
      status.replaceChildren(); W.busy(btn, true, tr("Opening secure payment…", "सुरक्षित पेमेंट खुल रहा है…"));
      W.track("movie_draft_pay", { half: Boolean(half) });
      try { await W.buy(sku, { movie: id, key, ...(half ? { half: true } : {}), ...(code ? { code } : {}), back: `${W.MOVIE_BASE}/status/#id=${encodeURIComponent(id)}&key=${encodeURIComponent(key)}` }); }
      catch (e) { if (/already paid/.test(e.data?.error || "")) return load(); if (e.data?.error && /credit|code/.test(e.data.code || "")) location.href = `${W.MOVIE_BASE}/#order`; status.replaceChildren(el("div", { class: `notice${e.cancelled ? "" : " bad"}` }, e.message)); }
      finally { W.busy(btn, false); }
    };
    const fullBtn = el("button", { class: "btn block", type: "button" }, full ? (invite ? tr(`Pay ${rs(full)} and start my invite`, `${rs(full)} देकर मेरा निमंत्रण शुरू करें`) : me(`Pay ${rs(full)} and start my film`, `${rs(full)} देकर मेरी फ़िल्म शुरू करें`, `Pay ${rs(full)} and start the film`, `${rs(full)} देकर फ़िल्म शुरू करें`)) : tr("Pay and start", "पेमेंट करके शुरू करें"));
    fullBtn.onclick = () => pay(fullBtn, false);
    const canHalf = !invite && full && (testGroup() === "a" || creator) && cfg?.paymentProvider === "razorpay";
    const half = Math.ceil(full / 2);
    const halfBtn = canHalf ? el("button", { class: "btn ghost block", type: "button" }, tr(`Pay half now (${rs(half)}), the rest after you watch`, `अभी आधा (${rs(half)}), बाकी देखने के बाद`)) : null;
    if (halfBtn) halfBtn.onclick = () => pay(halfBtn, true);
    const famBtn = el("button", { class: "btn wa ghost block", type: "button" }, tr("Ask family to pay (WhatsApp)", "घरवालों से पेमेंट करवाएँ (WhatsApp)"));
    famBtn.onclick = async () => {
      W.busy(famBtn, true);
      try {
        const r = await W.api("movie", { body: { action: "paylink", id, key } });
        const link = `${location.origin}${W.MOVIE_BASE}/status/#id=${r.id}&pay=${r.pay}${code ? `&code=${code}` : ""}`;
        W.track("movie_pay_link_share", { from: "draft" });
        location.href = W.waLink(tr(`Our love story is becoming a film 🎬 You can pay for it here: ${link}`, `हमारी प्रेम कहानी फ़िल्म बन रही है 🎬 यहाँ पेमेंट कर सकते हैं: ${link}`));
      } catch (e) { status.replaceChildren(el("div", { class: "notice bad" }, e.message)); }
      finally { W.busy(famBtn, false); }
    };
    // Film credit (server filmcredit.js): what they paid before for anything else comes off the film, never below ₹999.
    const fcBox = el("div");
    if (!invite && full && !code) W.filmCredit({ film: { id, key } }).then((r) => {
      const off = Math.max(0, Math.min(r?.rupees || 0, full - Math.min(full, r?.floor || 999)));
      if (!off) return;
      const now = full - off;
      fcBox.replaceChildren(el("div", { class: "notice fc-line", role: "note" }, el("b", {}, tr(`🎟️ ${rs(off)} you paid before comes off this film`, `🎟️ पहले दिए ${rs(off)} इस फ़िल्म में से कम होंगे`)),
        el("span", {}, tr(`You pay ${rs(now)} instead of ${rs(full)}.`, `आप ${rs(full)} की जगह ${rs(now)} देंगे।`))));
      fullBtn.textContent = tr(`Pay ${rs(now)} and start my film`, `${rs(now)} देकर मेरी फ़िल्म शुरू करें`);
      if (halfBtn) halfBtn.textContent = tr(`Pay half now (${rs(Math.ceil(now / 2))}), the rest after you watch`, `अभी आधा (${rs(Math.ceil(now / 2))}), बाकी देखने के बाद`);
      W.track("movie_fc_shown", { from: "draft", rupees: off }); W.tally?.("fc_shown");
    });
    const hrs = READY_HOURS[m.minutes] || 4;
    const sample = el("video", { muted: true, playsinline: true, loop: true, autoplay: true, preload: "metadata", poster: "/movie/samples/tclip-royal.webp", src: "/movie/samples/tclip-royal.mp4", class: "draft-sample" });
    sample.muted = true;
    parts.push(
      el("div", { class: "draft-hero" }, fl ? el("img", { src: fl, alt: tr("Your First Look", "आपकी पहली झलक"), class: "draft-fl" }) : null,
        el("div", {}, el("b", {}, invite ? tr("Your invite is saved. One step left.", "आपका निमंत्रण सेव है। बस एक कदम बाकी।") : me("Your film is saved. One step left.", "आपकी फ़िल्म सेव है। बस एक कदम बाकी।", "This film is saved. One step left.", "यह फ़िल्म सेव है। बस एक कदम बाकी।")),
          el("p", { class: "hint" }, m.client ? tr("Everything you told us about your couple is kept. Pay, and we start making it right away.", "आपने अपने कपल के बारे में जो बताया सब सेव है। पेमेंट कीजिए, हम तुरंत बनाना शुरू करेंगे।") : gift ? tr("Your gift is ready to be made, from their photos and story.", "आपका तोहफ़ा उनकी फ़ोटो और कहानी से बनने के लिए तैयार है।")
            : tr("Everything you told us is kept. Pay, and we start making it right away.", "आपने जो बताया सब सेव है। पेमेंट कीजिए, हम तुरंत बनाना शुरू करेंगे।")))),
      el("ul", { class: "trust draft-list" },
        el("li", {}, invite ? tr("Your video invite, made from your photos", "आपकी फ़ोटो से बना वीडियो निमंत्रण") : me(`A ${en} film, made from your photos and story`, `आपकी फ़ोटो और कहानी से बनी ${hi} फ़िल्म`, `A ${en} film, made from their photos and story`, `उनकी फ़ोटो और कहानी से बनी ${hi} फ़िल्म`)),
        invite ? null : el("li", {}, tr("You see and approve how the two of them look before the film is made", "फ़िल्म बनने से पहले आप देखकर मंज़ूर करते हैं कि दोनों कैसे दिखेंगे")),
        el("li", {}, tr(`In your email about ${hrs} hours after you pay`, `पेमेंट के लगभग ${hrs} घंटे बाद आपके ईमेल पर`)),
        invite ? null : el("li", {}, tr("One round of changes free after you watch it", "देखने के बाद एक राउंड बदलाव मुफ़्त"))),
      liveLine(), fcBox, bonusLine(m, anniv, cfg),
      gone ? el("p", { class: "hint" }, tr(`Code ${gone} isn't working any more, so this is the normal price. Write to shaadimovieai@gmail.com.`, `कोड ${gone} अब काम नहीं कर रहा, इसलिए यह सामान्य कीमत है। shaadimovieai@gmail.com पर लिखें।`)) : null,
      code && was ? el("p", { class: "hint" }, creator ? tr(`Studio price with ${code}: `, `${code} के साथ स्टूडियो कीमत: `) : tr(`Price with code ${code}: `, `कोड ${code} के साथ कीमत: `), el("s", {}, rs(was)), ` ${rs(full)}`) : null,
      fullBtn, halfBtn, creator ? null : famBtn, status, // the family link would show a couple their studio's code and price
      el("a", { class: "linkbtn", href: `${W.MOVIE_BASE}${anniv ? "/anniversary" : ""}/#order` }, tr("Change the length or details", "लंबाई या जानकारी बदलें")),
      el("h3", { class: "draft-h" }, tr("What a film looks like", "फ़िल्म कैसी दिखती है")), sample,
      el("p", { class: "hint small" }, tr("A sample film.", "एक नमूना फ़िल्म।")),
      payCard(false));
    W.track("movie_draft_view", { gift, group: testGroup() });
    root.replaceChildren(...parts.filter(Boolean));
  }

  // ---------- paid half: the preview is here; pay the rest for the clean film ----------
  function dueBox(m) {
    const status = el("div");
    const btn = el("button", { class: "btn block", type: "button" }, tr(`Pay the rest (${rs(m.due.rupees)}) and download it clean`, `बाकी ${rs(m.due.rupees)} देकर साफ़ फ़िल्म डाउनलोड करें`));
    btn.onclick = async () => {
      status.replaceChildren(); W.busy(btn, true, tr("Opening secure payment…", "सुरक्षित पेमेंट खुल रहा है…"));
      W.track("movie_balance_pay", { rupees: m.due.rupees });
      try { await W.buy("movie_balance", { movie: id, key, back: `${W.MOVIE_BASE}/status/#id=${encodeURIComponent(id)}&key=${encodeURIComponent(key)}` }); }
      catch (e) { if (/already fully paid/.test(e.data?.error || "")) return load(); status.replaceChildren(el("div", { class: `notice${e.cancelled ? "" : " bad"}` }, e.message)); }
      finally { W.busy(btn, false); }
    };
    return el("div", { class: "notice due-box" },
      el("b", {}, tr("This is your film's preview, with a watermark.", "यह आपकी फ़िल्म का प्रीव्यू है, वॉटरमार्क के साथ।")),
      el("p", {}, tr(`Love it? Pay the other half (${rs(m.due.rupees)}) and the clean HD film, without the watermark, is yours to download and share. Want something changed first? Ask below; it's free once.`,
        `पसंद आई? बाकी आधा (${rs(m.due.rupees)}) दीजिए, और बिना वॉटरमार्क वाली HD फ़िल्म डाउनलोड और शेयर कीजिए। पहले कुछ बदलवाना है? नीचे बताइए, एक बार मुफ़्त।`)),
      btn, status);
  }

  // Films paid for on this phone: shaadimovie.com shows a "Your film" link back to them (only after payment).
  function rememberPaid(m) {
    try {
      const list = JSON.parse(localStorage.getItem("ink-movie-paid") || "[]").filter((x) => x.id !== id);
      localStorage.setItem("ink-movie-paid", JSON.stringify([{ id, key, names: `${m.names.bride} & ${m.names.groom}`, at: Date.now() }, ...list].slice(0, 5)));
    } catch {}
  }

  // What is on the screen: the film, the language, and whether that language's words have arrived yet.
  const seen = (m) => `${W.uiLang()}${window.SM_I18N?.[W.uiLang()] ? 1 : 0}${JSON.stringify(m)}`;
  async function load() {
    clearTimeout(timer);
    if (id && payKey && !key) return loadPay();
    if (!id || !key) return root.replaceChildren(el("h2", {}, tr("This link is incomplete", "यह लिंक अधूरा है")), el("p", { class: "hint" }, tr("Open the private link from your order or WhatsApp.", "ऑर्डर या WhatsApp वाला प्राइवेट लिंक खोलें।")));
    let m, same = false;
    try { const r = await W.api(`movie?id=${encodeURIComponent(id)}&key=${encodeURIComponent(key)}`, drawn ? { quiet: true } : {}); m = r.movie; const now = seen(m); same = now === drawn; drawn = now;
      if (r.bonus) m.bonusUntil = Date.now() + (r.bonus.until - r.bonus.now); if (r.bonusLead) m.bonusLead = r.bonusLead; }
    catch (e) { // the internet dropped for a moment: what's on the screen stays, and it tries again
      if (!drawn) root.replaceChildren(el("div", { class: "notice bad" }, e.message));
      timer = setTimeout(load, drawn ? 10000 : 30000); return;
    }
    if (m.paid) rememberPaid(m);
    // Nothing new: leave the page alone, so a note being typed or a film being watched isn't interrupted.
    if (!same) draw(m);
    // Not paid yet: a UPI payment can arrive a little after they come back, so look for it for ten minutes.
    if (m.status === "draft" && draftChecks++ < 40) timer = setTimeout(load, 15000);
    if (m.status !== "delivered" && m.status !== "draft") timer = setTimeout(load, ["review", "changes", "approval"].includes(m.status) || m.final ? 60000 : 15000);
  }

  // Their free HD poster pack (ordered within 24 hours of the First Look): made from the First Look, shown here.
  let hdBox = null, hdTimer = 0;
  function hdPosters(m) {
    if (!m.bonusLead) return null;
    if (hdBox) return hdBox;
    hdBox = el("div", { class: "card xmade" });
    const get = async () => {
      clearTimeout(hdTimer);
      let r; try { r = await W.api("movie-extra", { body: { lead: m.bonusLead } }); } catch { hdTimer = setTimeout(get, 15000); return; }
      const hd = r?.hd;
      if (!hd) return hdBox.replaceChildren();
      const head = el("h3", {}, tr("🎁 Your free HD posters", "🎁 आपके मुफ़्त HD पोस्टर"));
      if (hd.status === "done") hdBox.replaceChildren(head, el("p", { class: "hint small" }, tr("No watermark. They came free because you ordered within 24 hours of your First Look.", "बिना वॉटरमार्क। पहली झलक के 24 घंटे में ऑर्डर करने पर मुफ़्त।")),
        el("div", { class: "xgrid" }, ...hd.images.map((u, i) => el("figure", {}, el("img", { src: u, alt: "" }), el("a", { class: "btn ghost block", href: u, download: `shaadi-poster-${i + 1}.jpg`, target: "_blank", rel: "noopener" }, tr("Save", "सेव करें"))))));
      else if (hd.status === "failed") hdBox.replaceChildren(head, el("div", { class: "notice bad" }, tr("Sorry, your posters couldn't be made. We've been told and will send them by email.", "माफ़ कीजिए, पोस्टर नहीं बन पाए। हमें पता चल गया है, हम ईमेल पर भेजेंगे।")));
      else { hdBox.replaceChildren(head, el("div", { class: "notice" }, el("span", { class: "spin" }), " ", tr("Making your HD posters… about a minute.", "आपके HD पोस्टर बन रहे हैं… लगभग एक मिनट।"))); hdTimer = setTimeout(get, 8000); }
    };
    get();
    return hdBox;
  }
  // Share and earn: their own code (made once, kept on the page as it redraws).
  let shareBox = null;
  const shareMine = () => (client ? null : shareBox ||= W.shareCard({ kind: "film", id, key }));

  function draw(m) {
    inviteMode = Boolean(m.invite);
    const n = ORDER[m.status];
    const names = `${m.names.bride} & ${m.names.groom}`;
    const link = location.href;
    client = Boolean(m.client);
    if (client) fileName = `${names.normalize("NFC").replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "couple"}-film.mp4`;
    const parts = m.invite ? [el("span", { class: "eyebrow" }, W.tr("Our video invite", "हमारा वीडियो निमंत्रण")), el("h1", {}, names)] : [
      allFilms(),
      el("span", { class: "eyebrow" }, client ? tr("Your couple's film", "आपके कपल की फ़िल्म") : tr("Our Shaadi Movie", "हमारी शादी की फ़िल्म")),
      el("h1", {}, m.title || names),
      m.tagline ? el("p", { class: "hint" }, m.tagline) : null,
    ];
    clearInterval(hintTimer);
    if (m.refunded) {
      parts.push(el("div", { class: "notice" }, tr("This film was refunded, so its link has been switched off. Questions? Write to shaadimovieai@gmail.com.", "इस फ़िल्म का पैसा लौटा दिया गया है, इसलिए इसका लिंक बंद कर दिया गया है। कोई सवाल? shaadimovieai@gmail.com पर लिखें।")));
      return root.replaceChildren(...parts.filter(Boolean));
    }
    if (m.status === "draft") { draftView(m, parts); return; }
    if (m.gone) { // 30 days after delivery the files are deleted: no dead player, and nothing left to pay for
      parts.push(el("div", { class: "notice" }, tr("This film was deleted 30 days after we delivered it, as promised. Please don't pay anything more for it. Questions? Write to shaadimovieai@gmail.com.", "वादे के मुताबिक, डिलीवरी के 30 दिन बाद यह फ़िल्म हटा दी गई है। कृपया इसके लिए और पैसे न दें। कोई सवाल? shaadimovieai@gmail.com पर लिखें।")));
      return root.replaceChildren(...parts.filter(Boolean));
    }
    if (m.final && m.status !== "delivered") {
      // changes are being made: they keep watching the film they already have
      parts.push(el("div", { class: "notice" }, tr("We're making the changes you asked for. A person on our team checks them, and we'll email you when the new version is here. Your current film is below.", "आपके बताए बदलाव किए जा रहे हैं। हमारी टीम उन्हें जाँचेगी, और नया वर्ज़न तैयार होते ही ईमेल करेंगे। आपकी अभी की फ़िल्म नीचे है।")),
        el("video", { src: m.final, controls: true, playsinline: true, preload: "metadata" }),
        el("a", { class: "btn block", href: m.final, download: fileName, target: "_blank", rel: "noopener" }, tr("Download this version", "यह वर्ज़न डाउनलोड करें")),
        adsBox());
      return root.replaceChildren(...parts.filter(Boolean));
    }
    if (m.status === "delivered" && m.final && m.due) {
      parts.push(el("video", { src: m.final, controls: true, playsinline: true, preload: "metadata" }), dueBox(m), changesBox(m), adsBox(), refundBox(m));
      W.track("movie_watch_preview");
      return root.replaceChildren(...parts.filter(Boolean));
    }
    if (m.status === "delivered" && m.final) {
      parts.push(el("video", { src: m.final, controls: true, playsinline: true, preload: "metadata" }),
        shareRow(m, names), hdPosters(m), shareMine(), m.silent && !m.invite ? songBox(m) : null, client ? null : filmOffer(m),
        el("p", { class: "hint small", style: "margin-top:14px" }, tr("Made with AI from your photos and story, and checked before it was sent. Please download it: your film and photos are deleted after 30 days.", "आपकी फ़ोटो और कहानी से AI द्वारा बनी, भेजने से पहले जाँची गई। कृपया डाउनलोड कर लें: 30 दिन बाद फ़िल्म और फ़ोटो मिट जाएँगी।")));
      parts.push(changesBox(m), adsBox(), refundBox(m));
      W.track("movie_watch");
      return root.replaceChildren(...parts.filter(Boolean));
    }
    const gate = Boolean(m.characters), making = gate && !m.characters.approved;
    if (m.status === "approval" && gate) { parts.push(charactersBox(m), refundBox(m)); return root.replaceChildren(...parts.filter(Boolean)); }
    if (m.photoAsk && m.status === "filming") { parts.push(photoBox(m)); return root.replaceChildren(...parts.filter(Boolean)); }
    if (m.paid && m.status !== "failed") parts.push(payCard(true));
    // The running step shimmers; under it, one line at a time of what it's doing (filming shows the real count).
    const key = ["assembling", "ready", "review"].includes(m.status) ? "review" : m.status;
    let hints = (making && ["paid", "writing", "filming"].includes(m.status) && key === "filming" ? GATE_HINTS : HINTS[key] || []).map(([en, hi]) => tr(en, hi));
    if (key === "filming" && !making && m.progress.shots) hints = [tr(`${m.progress.clips} of ${m.progress.shots} scenes filmed`, `${m.progress.shots} में से ${m.progress.clips} सीन बन गए`), ...hints];
    const sub = hints.length ? el("span", { class: "sub" }, hints[0]) : null;
    const n2 = gate ? gateOrder(m) : n;
    parts.push(el("ol", { class: "stages" }, (gate ? GATE_STAGES : STAGES).map(([s, en, hi], i) => {
      const n = n2;
      const now = i === n && s !== "delivered" && m.status !== "failed";
      return el("li", { class: i < n || (i === n && s === "delivered") ? "done" : i === n ? "now" : "" },
        el("i", {}, i < n ? "✓" : String(i + 1)),
        el("span", {}, el("span", { class: now ? "shimmer" : "" }, tr(en, hi)), now ? sub : null));
    })));
    if (sub && hints.length > 1 && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      let k = 0;
      hintTimer = setInterval(() => {
        if (!sub.isConnected) return clearInterval(hintTimer);
        sub.classList.add("out");
        setTimeout(() => { k = (k + 1) % hints.length; sub.textContent = hints[k]; sub.classList.remove("out"); }, 250);
      }, 3500);
    }
    if (m.late) parts.push(lateBox(m));
    if (m.status === "failed") parts.push(el("div", { class: "notice bad" }, tr("Something went wrong while writing your film. Our team has been alerted and will fix it, or refund you in full.", "फ़िल्म बनाते समय दिक्कत आई। हमारी टीम इसे ठीक करेगी, या पूरा पैसा लौटाएगी।")));
    if (m.peek.length && !making) parts.push(el("p", { class: "label" }, tr("A sneak peek", "एक झलक")), el("div", { class: `peek${m.format === "wide" ? " wide" : ""}` }, m.peek.map((u) => el("img", { src: u, alt: "", loading: "lazy" }))));
    parts.push(making ? el("p", { class: "hint small" }, making && client ? tr("In about an hour you'll see the couple here (we'll email you too). Approve them, or ask for a change, free; we make the film only once you're happy.", "लगभग एक घंटे में कपल यहाँ दिखेंगे (हम ईमेल भी करेंगे)। मंज़ूर करें या मुफ़्त बदलाव माँगें; फ़िल्म तभी बनती है जब आप ख़ुश हों।") : tr("Keep this page's link: it's private to you. In about an hour you'll see the two of you here (we'll email you too). Approve them, or ask for a change, free; we make the video only once you're happy.", "इस पेज का लिंक संभाल कर रखें, यह सिर्फ़ आपका है। लगभग एक घंटे में आप दोनों यहाँ दिखेंगे (ईमेल भी करेंगे)। मंज़ूर करें या मुफ़्त बदलाव माँगें; वीडियो तभी बनता है जब आप ख़ुश हों।")) : el("p", { class: "hint small" }, m.late ? tr("Keep this page's link: it's private to you. We'll also email you the link when the film is ready.", "इस पेज का लिंक संभाल कर रखें, यह सिर्फ़ आपका है। फ़िल्म तैयार होने पर लिंक ईमेल भी करेंगे।") : tr("Keep this page's link: it's private to you. We'll also email you the link when the film is ready. Most films are ready within a few hours; late-night orders by the next morning.", "इस पेज का लिंक संभाल कर रखें, यह सिर्फ़ आपका है। फ़िल्म तैयार होने पर लिंक ईमेल भी करेंगे। ज़्यादातर फ़िल्में कुछ ही घंटों में तैयार, रात के ऑर्डर अगली सुबह तक।")),
      el("button", { class: "btn ghost block", type: "button", onclick: () => W.copy(link).then(() => W.toast(tr("Link copied", "लिंक कॉपी हुआ"))) }, tr("Copy my private link", "मेरा प्राइवेट लिंक कॉपी करें")));
    if (m.paid && m.status !== "failed") parts.push(m.invite ? filmOffer(m) : extrasBox(m), hdPosters(m), shareMine(), adsBox());
    if (m.paid) parts.push(refundBox(m));
    root.replaceChildren(...parts.filter(Boolean));

  }



  // ---------- the AI couldn't use one of their photos: another one, right here ----------
  function photoBox(m) {
    const who = m.photoAsk[0], anniv = m.kind === "anniversary", name = m.names[who] || (who === "bride" ? (anniv ? tr("the wife", "पत्नी") : tr("the bride", "दुल्हन")) : anniv ? tr("the husband", "पति") : tr("the groom", "दूल्हा"));
    const status = el("div", { role: "status" }), input = el("input", { type: "file", accept: "image/*", style: "position:absolute;opacity:0;width:1px;height:1px" });
    const pick = el("label", { class: "btn block" }, tr(`Add a photo of ${name}`, `${name} की फ़ोटो जोड़ें`), input);
    W.photoInput(input, async (image) => {
      status.replaceChildren(el("p", { class: "hint" }, tr("Sending the photo…", "फ़ोटो भेजी जा रही है…")));
      try { const r = await W.api("movie", { body: { action: "newphoto", id, key, who, image } }); W.track("movie_photo_replaced", {}); W.toast(tr("Thank you! We've carried on with your film.", "धन्यवाद! हम आपकी फ़िल्म पर आगे बढ़ गए हैं।"), 4000); drawn = seen(r.movie); draw(r.movie); clearTimeout(timer); timer = setTimeout(load, 15000); }
      catch (e) { status.replaceChildren(el("div", { class: "notice bad" }, e.message)); }
    }, { maxSide: 1280, quality: 0.86 });
    return el("div", { class: "chars" }, el("h2", {}, tr("We need one more photo", "हमें एक और फ़ोटो चाहिए")),
      el("p", { class: "hint" }, tr(`The AI couldn't use the photo of ${name}. Please add another one: the face clear and close, looking at the camera, nobody else in it, no sunglasses. We carry on by ourselves right after.`, `AI ${name} की फ़ोटो इस्तेमाल नहीं कर पाया। कृपया दूसरी फ़ोटो जोड़ें: चेहरा साफ़ और पास से, कैमरे की तरफ़, कोई और न हो, धूप का चश्मा न हो। उसके बाद हम अपने आप आगे बढ़ जाएँगे।`)),
      pick, status, el("p", { class: "hint small" }, tr("Your payment is safe and nothing more is charged.", "आपका पेमेंट सुरक्षित है और दोबारा कुछ नहीं कटेगा।")));
  }

  // ---------- past the time we gave them: say so plainly, why (in general terms), and by when ----------
  // The server decides it's late (m.late) and the day it now promises, the same day as the "extra care" email.
  function lateBox(m) {
    const L = m.late, day = L.by ? new Date(L.by).toLocaleDateString(tr("en-IN", "hi-IN"), { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long" }) : "";
    const why = L.fixing
      ? tr("Our final check found a scene where one of you didn't look quite right, so we're remaking it instead of sending it to you like that.", "हमारी आख़िरी जाँच में एक सीन में आप में से कोई ठीक वैसा नहीं दिखा, इसलिए आपको ऐसे भेजने के बजाय हम उसे फिर से बना रहे हैं।")
      : tr("It's still being made and nothing is lost: some films simply take longer.", "फ़िल्म अभी बन रही है और कुछ भी खोया नहीं है: कुछ फ़िल्मों में बस ज़्यादा समय लगता है।");
    const when = day
      ? tr(`It will be with you by ${day}, and we'll email you the moment it's ready.`, `यह ${day} तक आपके पास होगी, और तैयार होते ही हम ईमेल करेंगे।`)
      : tr("We're on it and will email you the moment it's ready.", "हम इस पर काम कर रहे हैं और तैयार होते ही ईमेल करेंगे।");
    if (!lateSeen) { lateSeen = true; W.track("movie_late_seen", { fixing: L.fixing ? 1 : 0 }); } // once, though the page redraws as it polls
    return el("div", { class: "notice late", role: "status" },
      el("b", {}, tr("Sorry, your film is taking longer than we said.", "माफ़ कीजिए, आपकी फ़िल्म में बताए समय से ज़्यादा लग रहा है।")),
      el("p", {}, why, " ", when),
      el("p", { class: "small" }, tr("Need it sooner for a function? Write to ", "किसी फ़ंक्शन के लिए जल्दी चाहिए? लिखिए "), el("a", { href: "mailto:shaadimovieai@gmail.com" }, "shaadimovieai@gmail.com"),
        tr(" and we'll help.", " और हम मदद करेंगे।")));
  }

  // ---------- an extra they can add before the film is made: an original song sung about them ----------
  // ---------- a video invite's page: the full film, with what they paid for the invite taken off ----------
  // A paid video invite's page: the full film, offered. Half of what they paid for the invite comes off it if they order
  // within 60 days (server filmcredit.js); this phone remembers the invite's key as the proof.
  function filmOffer(m) {
    if (!m.invite || !m.paid) return null;
    const box = el("div", { class: "extra film-offer" });
    if (key) W.addFcProof({ kind: "film", id, key });
    W.filmCredit({}).then((r) => {
      const c = (r?.items || []).find((x) => x.sku === "movie_invite");
      if (!c) return;
      const until = new Date(c.until).toLocaleDateString(W.uiLang?.() === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "short" });
      box.querySelector(".fo-fc")?.replaceChildren("🎟️ ", W.tr(`${rs(c.rupees)} from your invite comes off your film if you order by ${until}.`, `${until} तक ऑर्डर करें तो आपके निमंत्रण के ${rs(c.rupees)} फ़िल्म में से कम होंगे।`));
    });
    const go = () => { W.track("movie_invite_upsell", {}); location.href = `${W.MOVIE_BASE}/#order`; };
    W.config().then((cfg) => {
      const p = cfg.prices?.movie_30s?.rupees;
      if (p) box.querySelector(".fo-eg").textContent = W.tr(`From ₹${p.toLocaleString("en-IN")} for 30 seconds.`, `30 सेकंड ₹${p.toLocaleString("en-IN")} से।`);
    }).catch(() => {});
    box.append(el("h3", {}, W.tr("Now make your full love-story film 🎬", "अब अपनी पूरी प्रेम कहानी की फ़िल्म बनवाइए 🎬")),
      el("p", { class: "hint small" }, W.tr("Same photos, your story, for the sangeet screen or the family group.", "वही फ़ोटो, आपकी कहानी, संगीत की स्क्रीन या फ़ैमिली ग्रुप के लिए।"), " ", el("span", { class: "fo-eg" })),
      el("p", { class: "fo-fc fc-note" }),
      el("button", { class: "btn block", type: "button", onclick: go }, W.tr("Make our film", "हमारी फ़िल्म बनवाइए")));
    return box;
  }

  function extrasBox(m) {
    const x = m.extras || {};
    if (x.song) return el("div", { class: "notice" }, tr("🎵 Your film will have its own song, sung from lyrics written about you two.", "🎵 आपकी फ़िल्म में आपका अपना गाना होगा, आप दोनों के बारे में लिखे बोलों पर।"));
    if (!x.open) return null;
    const box = el("div", { class: "extra", hidden: true });
    const buy = el("button", { class: "btn ghost block", type: "button", onclick: async () => {
      W.busy(buy, true, tr("Opening secure payment…", "सुरक्षित पेमेंट खुल रहा है…"));
      try { W.track("movie_song_click"); await W.buy("movie_song", { movie: id, key, back: location.pathname + location.hash }); }
      catch (e) { W.toast(e.message); } finally { W.busy(buy, false); }
    } });
    W.config().then((cfg) => {
      const r = cfg.prices?.movie_song?.rupees;
      if (!r || (cfg.sellable && !cfg.sellable.includes("movie_song"))) return;
      buy.textContent = tr(`Add our song · ₹${r.toLocaleString("en-IN")}`, `हमारा गाना जोड़ें · ₹${r.toLocaleString("en-IN")}`);
      box.hidden = false;
    }).catch(() => {});
    box.append(el("h3", {}, me("Add a song about the two of you", "आप दोनों के बारे में एक गाना जोड़ें", "Add a song about your couple", "आपके कपल के बारे में एक गाना जोड़ें")),
      el("p", { class: "hint small" }, tr("Instead of background music, your film gets an original song with singing. We write the lyrics from your story, and the song is made with AI to build with your film and peak at the end. It isn't a famous song or a real singer, and it's made only for you.",
        "बैकग्राउंड म्यूज़िक की जगह, आपकी फ़िल्म में गायन वाला एक नया गाना होगा। बोल हम आपकी कहानी से लिखते हैं, और गाना AI से बनता है, फ़िल्म के साथ बढ़ता हुआ और अंत में सबसे ऊँचा। यह कोई मशहूर गाना या असली गायक नहीं है, और सिर्फ़ आपके लिए बनता है।")),
      buy);
    return box;
  }

  // ---------- 7-day money-back guarantee: asking only records it; a person makes the refund by hand ----------
  const REASONS = [["faces", "The faces don't look like us", "चेहरे हम जैसे नहीं लगते"], ["story", "The story isn't right", "कहानी ठीक नहीं है"], ["quality", "Picture or sound quality", "तस्वीर या आवाज़ की क्वालिटी"], ["late", "It's taking too long", "बहुत समय लग रहा है"], ["changed_mind", "I changed my mind", "मेरा मन बदल गया"], ["other", "Something else", "कुछ और"]];
  function refundBox(m) {
    const r = m.refund || {};
    if (r.done) return null;
    if (r.asked) return el("div", { class: "notice" }, tr("We've got your request. We'll email you within 2 working days, first to see if we can fix it. If we refund you, the money goes back the way you paid (banks take 5–7 days).", "आपकी रिक्वेस्ट मिल गई। हम 2 कामकाजी दिनों में ईमेल करेंगे, पहले यह देखने के लिए कि क्या हम ठीक कर सकते हैं। रिफ़ंड होने पर पैसा उसी तरीक़े से वापस जाएगा जिससे आपने दिया (बैंक 5–7 दिन लेते हैं)।"));
    // No money-back offer on this page (the guarantee is told before they buy; asking is by email, as the refund
    // policy says). Only a request already made shows, so they know we have it.
    if (!r.open || !SHOW_REFUND_FORM) return null;
    const wrap = el("div", { class: "refund" });
    const opener = el("button", { class: "linkish", type: "button", onclick: () => wrap.replaceChildren(...form()) }, tr("Not happy? Ask for a refund", "ख़ुश नहीं हैं? रिफ़ंड माँगें"));
    wrap.append(el("p", { class: "hint small" }, tr("Every film has a 7-day money-back guarantee.", "हर फ़िल्म पर 7 दिन की पैसे-वापसी गारंटी है।"), " ", opener));
    return wrap;
    function form() {
      const sel = el("select", {}, el("option", { value: "" }, tr("Choose a reason", "कारण चुनें")), ...REASONS.map(([v, en, hi]) => el("option", { value: v }, tr(en, hi))));
      const note = el("textarea", { rows: 3, maxlength: 800, placeholder: tr("Tell us more (optional). If it's something we can fix, we'll offer that first, but it's your choice.", "और बताइए (वैकल्पिक)। अगर हम ठीक कर सकें तो पहले वो पूछेंगे, पर फ़ैसला आपका है।") });
      const status = el("div");
      const send = el("button", { class: "btn block", type: "button", onclick: async () => {
        if (!sel.value) return W.toast(tr("Choose a reason first.", "पहले कारण चुनें।"));
        status.replaceChildren(); W.busy(send, true, tr("Sending…", "भेजा जा रहा है…"));
        try { const res = await W.api("movie", { body: { action: "refund", id, key, reason: sel.value, note: note.value.trim() } }); W.track("movie_refund_ask", { reason: sel.value }); draw(res.movie); }
        catch (e) { status.replaceChildren(el("div", { class: "notice bad" }, e.message)); }
        finally { W.busy(send, false); }
      } }, tr("Send my refund request", "रिफ़ंड रिक्वेस्ट भेजें"));
      return [el("h3", {}, tr("Ask for a refund", "रिफ़ंड माँगें")),
        el("p", { class: "hint small" }, tr("Within 7 days of delivery. Tell us what's wrong: if we can fix it, we fix it free first (within 2 working days). If you're still not happy, you get a full refund. Once refunded, your film's link is switched off and you agree to delete your copies and not post or share it. Once per couple.", "डिलीवरी के 7 दिन के अंदर। बताइए क्या ग़लत है: अगर हम ठीक कर सकें तो पहले मुफ़्त में ठीक करेंगे (2 कामकाजी दिनों में)। फिर भी पसंद न आए तो पूरा पैसा वापस। रिफ़ंड के बाद फ़िल्म का लिंक बंद हो जाता है, और आप अपनी कॉपी मिटाने और फ़िल्म पोस्ट या शेयर न करने के लिए सहमत होते हैं। हर जोड़े के लिए एक बार।")),
        el("p", { class: "hint small" }, el("a", { href: "/refunds/", target: "_blank", rel: "noopener" }, tr("Full refund policy", "पूरी रिफ़ंड पॉलिसी"))),
        el("label", { class: "field" }, el("span", {}, tr("Why?", "क्यों?")), sel),
        el("label", { class: "field" }, el("span", {}, tr("Anything else? (optional)", "और कुछ? (वैकल्पिक)")), note),
        send, el("button", { class: "btn ghost block", type: "button", onclick: () => wrap.replaceChildren(el("p", { class: "hint small" }, tr("Every film has a 7-day money-back guarantee.", "हर फ़िल्म पर 7 दिन की पैसे-वापसी गारंटी है।"), " ", el("button", { class: "linkish", type: "button", onclick: () => wrap.replaceChildren(...form()) }, tr("Not happy? Ask for a refund", "ख़ुश नहीं हैं? रिफ़ंड माँगें")))) }, tr("Back", "वापस")), status];
    }
  }

  // ---------- characters first: "is this the two of you?" ----------
  const TAGS = [["skin", "Skin colour", "त्वचा का रंग"], ["face", "Face", "चेहरा"], ["hair_face", "Glasses / beard", "चश्मा / दाढ़ी"], ["hair", "Hair", "बाल"], ["age", "Age", "उम्र"], ["body", "Body", "शरीर"]];
  function charactersBox(m) {
    const c = m.characters, anniv = /anniversary/.test(location.pathname) || m.kind === "anniversary";
    const who = { bride: anniv ? tr("Wife", "पत्नी") : tr("Bride", "दुल्हन"), groom: anniv ? tr("Husband", "पति") : tr("Groom", "दूल्हा"), both: tr("Both", "दोनों") };
    const wrap = el("div", { class: "chars" });
    const pics = el("div", { class: "chars-two" }, ...["bride", "groom"].map((w) => el("figure", {}, c[w] ? el("img", { src: c[w], alt: who[w] }) : el("span", { class: "arch-ph", "aria-hidden": "true" }), el("figcaption", {}, who[w]))));
    const scenes = c.scenes.length ? [el("p", { class: "label" }, tr("Two sample scenes", "दो नमूना सीन")), el("div", { class: `peek${m.format === "wide" ? " wide" : ""}` }, c.scenes.map((u) => el("img", { src: u, alt: "", loading: "lazy" })))] : [];
    const status = el("div");
    const post = async (body, btn) => {
      status.replaceChildren(); W.busy(btn, true, tr("Sending…", "भेजा जा रहा है…"));
      try { const r = await W.api("movie", { body: { id, key, ...body } }); drawn = seen(r.movie); draw(r.movie); window.scrollTo({ top: 0, behavior: "smooth" }); clearTimeout(timer); timer = setTimeout(load, 15000); }
      catch (e) { status.replaceChildren(el("div", { class: "notice bad" }, e.message)); }
      finally { W.busy(btn, false); }
    };
    const yes = el("button", { class: "btn block", type: "button", onclick: () => { W.track("movie_characters_ok", { changes: c.changes }); post({ action: "approve" }, yes); } },
      me("Yes, that's us: make my film", "हाँ, ये हम हैं: मेरी फ़िल्म बनाइए", "Yes, that's them: make the film", "हाँ, ये वही हैं: फ़िल्म बनाइए"));
    const ask = el("button", { class: "btn ghost block", type: "button", onclick: () => wrap.replaceChildren(...form()) }, tr("Request a change", "बदलाव माँगें"));
    wrap.append(el("h2", {}, me("Is this the two of you?", "क्या ये आप दोनों हैं?", "Does this look like your couple?", "क्या ये आपके कपल जैसे दिख रहे हैं?")),
      el("p", { class: "hint" }, client ? tr("This is how they'll look in the film. If it's right, approve and we make the film: it's ready a few hours later. You can show your couple first. If something's off, ask for a change, free.", "वे फ़िल्म में ऐसे दिखेंगे। सही लगे तो मंज़ूर करें, फिर हम फ़िल्म बनाते हैं: कुछ घंटों में तैयार। चाहें तो पहले अपने कपल को दिखा लें। कुछ अलग लगे तो बदलाव माँगें, मुफ़्त।") : tr("This is how you'll look in your film. If they look like you, approve them and we make your film: it's ready a few hours later. If something's off, ask for a change, free. We make the video only once you're happy.",
        "आप फ़िल्म में ऐसे दिखेंगे। अगर ये आप जैसे दिखें तो मंज़ूर करें, फिर हम आपकी फ़िल्म बनाते हैं: कुछ घंटों में तैयार। कुछ अलग लगे तो मुफ़्त बदलाव माँगें। वीडियो तभी बनता है जब आप ख़ुश हों।")),
      pics, ...scenes, yes, c.changesLeft > 0 ? ask : el("p", { class: "hint small" }, tr("You've used the free changes. Still not right? Write to shaadimovieai@gmail.com and we'll help.", "मुफ़्त बदलाव इस्तेमाल हो चुके। फिर भी ठीक नहीं? shaadimovieai@gmail.com पर लिखिए, हम मदद करेंगे।")), status,
      el("p", { class: "hint small" }, me("Made with AI from your photos: like a film version of you, not a photograph.", "आपकी फ़ोटो से AI द्वारा बने: आपका फ़िल्मी रूप, फ़ोटो नहीं।", "Made with AI from their photos: like a film version of them, not a photograph.", "उनकी फ़ोटो से AI द्वारा बने: उनका फ़िल्मी रूप, फ़ोटो नहीं।")), extrasBox(m) || "");
    return wrap;

    function form() {
      const fb = { whose: "both", tags: [] };
      const chips = (items, on, pick) => { const row = el("div", { class: "chips" }); const draw2 = () => row.replaceChildren(...items.map(([v, label]) => el("button", { type: "button", class: "chip", "aria-pressed": String(on(v)), onclick: () => { pick(v); draw2(); } }, label))); draw2(); return row; };
      const note = el("textarea", { rows: 3, maxlength: 200, placeholder: tr("For example: he has a fuller beard; her skin is a little darker", "जैसे: उनकी दाढ़ी घनी है; उनका रंग थोड़ा गहरा है") });
      const send = el("button", { class: "btn block", type: "button", onclick: () => {
        if (!fb.tags.length && !note.value.trim()) return W.toast(tr("Tap what looks off, or write a line.", "क्या अलग लग रहा है, चुनें या लिखें।"));
        W.track("movie_characters_change", { whose: fb.whose, tags: fb.tags.join(",") });
        post({ action: "characters", whose: fb.whose, tags: fb.tags, note: note.value.trim() }, send);
      } }, tr("Send my change (free)", "मेरा बदलाव भेजें (मुफ़्त)"));
      return [el("h2", {}, tr("What looks off?", "क्या अलग लग रहा है?")),
        el("p", { class: "label" }, tr("Whose", "किसका")), chips([["bride", who.bride], ["groom", who.groom], ["both", who.both]], (v) => fb.whose === v, (v) => { fb.whose = v; }),
        el("p", { class: "label" }, tr("What", "क्या")), chips(TAGS.map(([v, en, hi]) => [v, tr(en, hi)]), (v) => fb.tags.includes(v), (v) => { fb.tags = fb.tags.includes(v) ? fb.tags.filter((x) => x !== v) : [...fb.tags, v]; }),
        el("label", { class: "field" }, el("span", {}, tr("Anything else? (optional)", "और कुछ? (वैकल्पिक)")), note),
        el("p", { class: "hint small" }, tr(`We'll make them again with your change, usually within an hour. ${c.changesLeft} free change${c.changesLeft > 1 ? "s" : ""} left. A better photo helps most: email it to shaadimovieai@gmail.com.`, `हम आपके बदलाव के साथ इन्हें फिर बनाएँगे, आमतौर पर एक घंटे में। ${c.changesLeft} मुफ़्त बदलाव बाक़ी। बेहतर फ़ोटो सबसे ज़्यादा मदद करती है: shaadimovieai@gmail.com पर भेजें।`)),
        send, el("button", { class: "btn ghost block", type: "button", onclick: () => draw(m) }, tr("Back", "वापस")), status];
    }
  }

  // ---------- share, like a video app: WhatsApp, Instagram, more, save ----------
  // A web page can't post into Instagram or WhatsApp by itself: on a phone each button opens the phone's share sheet with
  // the video attached (the person picks the app there). Phones allow that only right after a tap, so the film is
  // fetched in the background first and a tap shares it at once.
  // Fetches a film once per address (a changed film has a new one) and remembers it. A dropped connection carries on from
  // where it stopped. `on` hears how much has arrived, 0 to 100, when the size is known.
  const files = new Map();
  function getFile(url, name, on) {
    const f = files.get(url) || { on: new Set() }; files.set(url, f);
    if (on) f.on.add(on);
    return (f.going ||= pull(url, (n) => f.on.forEach((x) => x(n))).then((b) => (f.file = new File([b], name, { type: "video/mp4" }))).catch((e) => { f.going = null; throw e; }).finally(() => f.on.clear()));
  }
  async function pull(url, on) {
    let parts = [], got = 0, total = 0;
    for (let miss = 0; ;) {
      const from = got;
      try {
        const stop = new AbortController(); let quiet = setTimeout(() => stop.abort(), 30000); // nothing for 30 seconds: start the connection again
        try {
          const r = await fetch(url, { signal: stop.signal, ...(got ? { headers: { range: `bytes=${got}-` } } : {}) });
          if (!r.ok) throw Object.assign(new Error("fetch"), { gone: r.status >= 400 && r.status < 500 });
          if (r.status !== 206) { parts = []; got = 0; total = Number(r.headers.get("content-length")) || 0; }
          for (const read = r.body.getReader(); ;) {
            const { done, value } = await read.read(); clearTimeout(quiet);
            if (done) break;
            quiet = setTimeout(() => stop.abort(), 30000);
            parts.push(value); got += value.length; if (total) on(Math.min(99, Math.floor((got / total) * 100)));
          }
        } finally { clearTimeout(quiet); }
        if (total && got < total) throw new Error("cut short");
        return new Blob(parts, { type: "video/mp4" });
      } catch (e) {
        miss = got > from ? 0 : miss + 1; // it is moving, just slowly: keep going
        if (e.gone || miss > 3) throw e;
        if (miss > 1) { parts = []; got = 0; } // carrying on doesn't work here: from the start
        await new Promise((ok) => setTimeout(ok, 1000 * (miss + 1)));
      }
    }
  }
  // Saves a film and says how far it is. If it can't be fetched here, a plain link they tap themselves (a window opened by us would be blocked).
  async function saveFilm(url, name, btn, line) {
    if (btn.disabled) return false;
    btn.disabled = true; btn.setAttribute("aria-busy", "true");
    const say = (n) => { line.textContent = n ? tr(`Getting your film: ${n}%. Keep this page open.`, `फ़िल्म आ रही है: ${n}%। यह पेज खुला रखें।`) : tr("Getting your film. Keep this page open.", "फ़िल्म आ रही है। यह पेज खुला रखें।"); };
    try {
      if (!files.get(url)?.file) say(0);
      W.download(await getFile(url, name, say), name); line.textContent = "";
      return true;
    } catch {
      line.replaceChildren(tr("It didn't come through. Check your internet and tap Save again, or", "फ़िल्म नहीं आ पाई। इंटरनेट देखकर फिर से सेव दबाएँ, या"), " ", el("a", { href: url, target: "_blank", rel: "noopener" }, tr("open the film and save it from there", "फ़िल्म खोलकर वहाँ से सेव करें")), ".");
      return false;
    } finally { btn.disabled = false; btn.removeAttribute("aria-busy"); }
  }
  const canShareFiles = () => { try { return Boolean(navigator.canShare && navigator.canShare({ files: [new File([""], "x.mp4", { type: "video/mp4" })] })); } catch { return false; } };
  const ICONS = {
    whatsapp: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.5-.3z"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.3" cy="6.7" r="1.3" fill="currentColor"/></svg>',
    more: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>',
    save: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>',
  };
  function shareRow(m, names) {
    const text = m.invite ? W.tr(`You're invited to our wedding 💌 ${names}`, `आप हमारी शादी में सादर आमंत्रित हैं 💌 ${names}`)
      : client ? tr(`Your film is ready 🎬 ${names}`, `आपकी फ़िल्म तैयार है 🎬 ${names}`) : tr(`Our love story, as a movie 🎬 ${names}\nMake yours: https://shaadimovie.com/`, `हमारी प्रेम कहानी, एक फ़िल्म 🎬 ${names}\nअपनी बनाइए: https://shaadimovie.com/`);
    const canShare = canShareFiles(), name = m.invite ? "our-wedding-invite.mp4" : fileName, url = m.final;
    const line = el("p", { class: "hint small", role: "status" });
    if (canShare) getFile(url, name).catch(() => {});
    const go = async (to, btn) => {
      W.track("movie_share", { to });
      if (to === "save") { if (await saveFilm(url, name, btn, line)) W.toast(tr("Film saved to your downloads.", "फ़िल्म डाउनलोड में सेव हो गई।"), 3500); return; }
      if (canShare) {
        const file = files.get(url)?.file;
        if (!file) { // still downloading: wait, then ask for one more tap (phones need a fresh tap to share)
          const wait = (on) => { btn.disabled = on; btn.setAttribute("aria-busy", String(on)); };
          const say = (n) => { line.textContent = tr(`Getting your film: ${n}%. Keep this page open.`, `फ़िल्म आ रही है: ${n}%। यह पेज खुला रखें।`); };
          wait(true); try { await getFile(url, name, say); } catch { wait(false); return fallback(to, btn); } wait(false); line.textContent = "";
          return W.toast(tr("Your film is ready to share. Tap again.", "फ़िल्म शेयर के लिए तैयार है। फिर से टैप करें।"), 3500);
        }
        try { await navigator.share({ files: [file], text: to === "instagram" ? undefined : text }); return; }
        catch (e) { if (e?.name === "AbortError") return; if (e?.name === "NotAllowedError") return W.toast(tr("Tap again to share.", "शेयर करने के लिए फिर से टैप करें।")); }
      }
      return fallback(to, btn);
    };
    const fallback = async (to, btn) => { // a computer, or a phone browser that can't share videos: save it, then say how
      if (!(await saveFilm(url, name, btn, line))) return;
      if (to === "whatsapp") { W.toast(tr("Film saved. Attach it in WhatsApp from your files or gallery.", "फ़िल्म सेव हो गई। WhatsApp में गैलरी या फ़ाइल से लगाइए।"), 5000); setTimeout(() => W.openWhatsApp(text), 800); }
      else if (to === "instagram") W.toast(tr("Film saved. In Instagram, tap + and pick it from your gallery as a Reel or Story.", "फ़िल्म सेव हो गई। Instagram में + दबाइए और गैलरी से Reel या Story चुनिए।"), 6000);
      else W.toast(tr("Film saved to your downloads.", "फ़िल्म डाउनलोड में सेव हो गई।"), 3500);
    };
    const tile = (to, label) => {
      const b = el("button", { type: "button", class: `share-tile t-${to}`, onclick: () => go(to, b) }, el("span", { class: "ic" }), el("small", {}, label));
      b.querySelector(".ic").innerHTML = ICONS[to];
      return b;
    };
    return el("div", { class: "share-box" },
      el("p", { class: "label" }, me("Share your film", "अपनी फ़िल्म शेयर करें", "Send the film to your couple", "फ़िल्म अपने कपल को भेजें")),
      el("div", { class: "share-row" }, tile("whatsapp", "WhatsApp"), tile("instagram", "Instagram"), tile("more", tr("More", "और")), tile("save", tr("Save", "सेव करें"))), line);
  }

  // ---------- the film without music, for adding a Bollywood song inside Instagram ----------
  // We can't put film songs in the film ourselves (they need a licence from the music label). Instagram has those
  // licences for Reels, so the couple adds the song there, from Instagram's own music library.
  function songBox(m) {
    const canShare = canShareFiles(), name = "our-shaadi-movie-no-music.mp4", url = m.silent, line = el("p", { class: "hint small", role: "status" });
    const save = async () => { if (await saveFilm(url, name, btn, line)) W.toast(tr("Saved. Now open Instagram and follow the steps above.", "सेव हो गया। अब Instagram खोलकर ऊपर के स्टेप करें।"), 4500); };
    const btn = el("button", { type: "button", class: "btn ghost block", onclick: async () => {
      W.track("movie_share", { to: "no_music" });
      if (canShare) {
        const file = files.get(url)?.file;
        if (!file) {
          W.busy(btn, true, tr("Getting it ready…", "तैयार हो रही है…"));
          try { await getFile(url, name); } catch { W.busy(btn, false); return save(); }
          W.busy(btn, false);
          return W.toast(tr("Ready. Tap again to share it to Instagram.", "तैयार है। Instagram पर शेयर करने के लिए फिर टैप करें।"), 3500);
        }
        try { await navigator.share({ files: [file] }); return; }
        catch (e) { if (e?.name === "AbortError") return; }
      }
      return save();
    } }, tr("Get the version without music", "बिना म्यूज़िक वाला वर्ज़न लें"));
    return el("details", { class: "song-box" },
      el("summary", {}, tr("Want your favourite Bollywood song on it?", "अपना पसंदीदा बॉलीवुड गाना लगाना है?")),
      el("p", { class: "hint small" }, tr("Instagram lets you add almost any film song to a Reel, legally. Use the version without music:", "Instagram पर Reel में लगभग कोई भी फ़िल्मी गाना जोड़ सकते हैं, पूरी तरह क़ानूनी। बिना म्यूज़िक वाला वर्ज़न लीजिए:")),
      el("ol", { class: "steps small" },
        el("li", {}, tr("Tap the button below and save or share it to Instagram.", "नीचे का बटन दबाकर इसे सेव करें या Instagram पर शेयर करें।")),
        el("li", {}, tr("In Instagram, make it a Reel (tap + then Reel, and pick the video).", "Instagram में इसे Reel बनाइए (+ दबाकर Reel, फिर वीडियो चुनिए)।")),
        el("li", {}, tr("Tap the music button, search your song and pick the part you love.", "म्यूज़िक बटन दबाइए, गाना खोजिए और पसंदीदा हिस्सा चुनिए।"))),
      btn, line,
      el("p", { class: "hint small" }, tr("For WhatsApp and family, keep using the version above: it has its own music.", "WhatsApp और परिवार के लिए ऊपर वाला वर्ज़न ही भेजिए: उसमें अपना म्यूज़िक है।")));
  }

  /// Instead of asking to use their film in our ads: invite them to post it on Instagram as a collab with us,
  /// so it shows on their profile and ours. Nothing is posted for them; they choose, and can remove us any time.
  const IG = "shaadimovie";
  function adsBox() {
    if (client) return null; // their client's film isn't ours to post
    return el("div", { class: "ads-ask" },
      el("b", {}, tr(`Post it on Instagram with us 💛`, `Instagram पर हमारे साथ पोस्ट करें 💛`)),
      el("p", { class: "small" }, tr(`Share your film as a Reel and invite @${IG} as a collaborator. It shows on your profile and ours, so more people get to see your story.`,
        `अपनी फ़िल्म Reel में डालिए और @${IG} को collaborator बनाइए। ये आपकी और हमारी, दोनों प्रोफ़ाइल पर दिखेगी।`)),
      el("ol", { class: "steps small" },
        el("li", {}, tr("Save your film, then post it on Instagram as a Reel.", "फ़िल्म सेव करें, फिर Instagram पर Reel पोस्ट करें।")),
        el("li", {}, tr(`Before you share, tap "Tag people", then "Invite collaborator", and pick @${IG}.`, `शेयर करने से पहले "Tag people" दबाइए, फिर "Invite collaborator", और @${IG} चुनिए।`)),
        el("li", {}, tr("We accept, and it goes live on both profiles. You can remove us any time.", "हम स्वीकार करेंगे और ये दोनों प्रोफ़ाइल पर दिखेगी। आप कभी भी हमें हटा सकते हैं।"))),
      el("button", { type: "button", class: "btn ghost block", onclick: () => { W.copy(`@${IG}`); W.track("movie_ig_collab_copy", {}); } }, tr(`Copy @${IG}`, `@${IG} कॉपी करें`)),
      el("p", { class: "hint small" }, tr("If it's a gift, let the couple post it from their account.", "अगर ये तोहफ़ा है, तो दूल्हा-दुल्हन इसे अपने अकाउंट से पोस्ट करें।")));
  }

  /// Asking for a round of changes after delivery: pick scenes, music or titles, and say what to change.
  function changesBox(m) {
    const wrap = el("div", { class: "changes" });
    const open = () => wrap.replaceChildren(...form());
    const priceLine = async (btn) => {
      const cfg = await W.config();
      const r = cfg.prices?.movie_edit?.rupees;
      if (r && (!cfg.sellable || cfg.sellable.includes("movie_edit"))) { btn.textContent = tr(`Buy another round of changes · ₹${r.toLocaleString("en-IN")}`, `बदलाव का एक और राउंड ख़रीदें · ₹${r.toLocaleString("en-IN")}`); btn.hidden = false; }
    };
    if (m.editsLeft > 0) {
      wrap.append(el("h3", {}, tr("Want something changed?", "कुछ बदलवाना है?")),
        el("p", { class: "hint small" }, m.edits.length ? tr(`You have ${m.editsLeft} more round${m.editsLeft > 1 ? "s" : ""} of changes.`, `आपके पास बदलाव के ${m.editsLeft} और राउंड हैं।`)
          : tr(`One round of changes is included: up to ${m.editScenes} scenes, the music, or the names and titles.`, `बदलाव का एक राउंड शामिल है: ज़्यादा से ज़्यादा ${m.editScenes} सीन, संगीत, या नाम और टाइटल।`)),
        el("button", { class: "btn ghost block", type: "button", onclick: open }, tr("Ask for changes", "बदलाव बताएँ")));
    } else {
      const buyBtn = el("button", { class: "btn ghost block", type: "button", hidden: true, onclick: async () => {
        W.busy(buyBtn, true, tr("Opening secure payment…", "सुरक्षित पेमेंट खुल रहा है…"));
        try { await W.buy("movie_edit", { movie: id, key, back: location.pathname + location.hash }); }
        catch (e) { W.toast(e.message); } finally { W.busy(buyBtn, false); }
      } });
      priceLine(buyBtn);
      wrap.append(el("h3", {}, tr("Want more changes?", "और बदलाव चाहिए?")),
        el("p", { class: "hint small" }, tr(`You've used your included changes. Another round covers up to ${m.editScenes} scenes, the music, or the names and titles.`, `आपके शामिल बदलाव इस्तेमाल हो चुके। एक और राउंड में ${m.editScenes} सीन तक, संगीत, या नाम और टाइटल बदल सकते हैं।`)),
        buyBtn,
        el("p", { class: "hint small" }, tr("If something is wrong in the film (a face, a glitch, a name), that's our mistake and we fix it free: just message us on WhatsApp or email shaadimovieai@gmail.com.", "अगर फ़िल्म में कोई ग़लती है (चेहरा, गड़बड़ी, नाम), तो वो हमारी ग़लती है और हम मुफ़्त ठीक करेंगे: बस WhatsApp या shaadimovieai@gmail.com पर बताइए।")));
    }
    return wrap;

    function form() {
      const picked = new Set();
      let music = false, titles = false;
      const note = el("textarea", { rows: 4, maxlength: 800, placeholder: tr("For example: in scene 3 the bride's lehenga should be red, and please make the music happier.", "जैसे: सीन 3 में दुल्हन का लहंगा लाल हो, और संगीत थोड़ा ख़ुशनुमा हो।") });
      const count = el("p", { class: "hint small" });
      const sync = () => { count.textContent = tr(`${picked.size} of ${m.editScenes} scenes picked`, `${m.editScenes} में से ${picked.size} सीन चुने`); };
      const grid = el("div", { class: `peek pick${m.format === "wide" ? " wide" : ""}` }, m.scenes.map((sc, n) => {
        const b = el("button", { type: "button", class: "scene", "aria-pressed": "false", onclick: () => {
          if (picked.has(sc.i)) picked.delete(sc.i);
          else if (picked.size >= m.editScenes) return W.toast(tr(`Up to ${m.editScenes} scenes in one round.`, `एक राउंड में ${m.editScenes} सीन तक।`));
          else picked.add(sc.i);
          b.setAttribute("aria-pressed", String(picked.has(sc.i))); sync();
        } }, sc.url ? el("img", { src: sc.url, alt: "", loading: "lazy" }) : el("span", { class: "arch-ph mini", "aria-hidden": "true" }), el("b", {}, String(n + 1)));
        return b;
      }));
      sync();
      const status = el("div");
      const send = el("button", { class: "btn block", type: "button", onclick: async () => {
        status.replaceChildren();
        W.busy(send, true, tr("Sending…", "भेजा जा रहा है…"));
        try {
          const r = await W.api("movie", { body: { action: "edit", id, key, scenes: [...picked], music, titles, note: note.value } });
          W.track("movie_changes", { scenes: picked.size, music, titles });
          draw(r.movie);
          window.scrollTo({ top: 0, behavior: "smooth" });
        } catch (e) { status.replaceChildren(el("div", { class: "notice bad" }, e.message)); }
        finally { W.busy(send, false); }
      } }, tr("Send my changes", "मेरे बदलाव भेजें"));
      const tick = (label, on) => el("label", { class: "check" }, el("input", { type: "checkbox", onchange: (e) => on(e.target.checked) }), el("span", {}, label));
      return [el("h3", {}, tr("What should we change?", "क्या बदलें?")),
        el("p", { class: "label" }, tr("Tap the scenes to redo", "जिन सीन को दोबारा बनाना है, उन पर टैप करें")), grid, count,
        tick(tr("New music", "नया संगीत"), (v) => { music = v; }),
        tick(tr("Names or title text", "नाम या टाइटल का लिखा"), (v) => { titles = v; }),
        el("label", { class: "field" }, el("span", {}, tr("Tell us what to change", "बताइए क्या बदलना है")), note),
        el("p", { class: "hint small" }, tr("A person on our team makes your changes and checks them. Usually within a few hours.", "हमारी टीम का एक व्यक्ति बदलाव करके जाँचता है। आमतौर पर कुछ ही घंटों में।")),
        send, status];
    }
  }

  W.setupLangToggle(load);
  window.addEventListener("hashchange", () => location.reload());
  W.finishPurchase(); // back from paying for more changes: confirm it, then the page reloads
  load();
})();
