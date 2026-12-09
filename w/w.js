/* Inkstreak Shaadi: the public wedding page at inkstreak.app/w/<name>. */
(function () {
  const W = window.Wedding, Cards = window.Cards;
  const app = document.getElementById("app");
  const q = new URLSearchParams(location.search);
  const slug = (q.get("n") || (location.pathname.match(/^\/w\/([A-Za-z0-9-]{2,80})\/?$/) || [])[1] || "").toLowerCase();
  const guest = (q.get("to") || "").slice(0, 60).trim();
  const T = {
    en: { getting: "We're getting married", invited: "You're invited", days: "Days", hrs: "Hours", min: "Min", sec: "Sec", today: "Today is the day!", married: "Just married!", invitation: "With joy, we invite you", families: "With the blessings of our families", brideFam: "Bride's family", groomFam: "Groom's family", events: "Celebrations", venue: "Venue", directions: "Directions", calendar: "Add to calendar", gallery: "Moments", rsvp: "Will you join us?", yes: "Yes, coming", no: "Can't come", maybe: "Maybe", name: "Your name", phone: "Phone (optional)", guests: "How many people, including you?", attend: "Which events? (optional)", note: "A message for the couple (optional)", send: "Send my reply", thanks: "Thank you! Your reply has reached the couple.", share: "Share the invitation", wa: "Send invite on WhatsApp", card: "Download invitation card", qr: "Scan to open this invitation", made: "Made with Inkstreak Shaadi", yours: "Make your own wedding page, free", dear: "Dear", scroll: "Scroll", weds: "&", nf: "We couldn't find this wedding page", nfSub: "The link may be wrong, or the couple removed the page.", rsvpBy: "Please reply so the family can plan." },
    hi: { getting: "शुभ विवाह", invited: "आप सादर आमंत्रित हैं", days: "दिन", hrs: "घंटे", min: "मिनट", sec: "सेकंड", today: "आज शादी है!", married: "शादी हो गई!", invitation: "हर्ष के साथ आपको आमंत्रित करते हैं", families: "परिवारों के आशीर्वाद से", brideFam: "वधू पक्ष", groomFam: "वर पक्ष", events: "कार्यक्रम", venue: "स्थान", directions: "रास्ता देखें", calendar: "कैलेंडर में जोड़ें", gallery: "यादें", rsvp: "क्या आप आएँगे?", yes: "हाँ, आएँगे", no: "नहीं आ पाएँगे", maybe: "शायद", name: "आपका नाम", phone: "फ़ोन (वैकल्पिक)", guests: "आपको मिलाकर कितने लोग?", attend: "किन कार्यक्रमों में? (वैकल्पिक)", note: "दूल्हा-दुल्हन के लिए संदेश (वैकल्पिक)", send: "जवाब भेजें", thanks: "धन्यवाद! आपका जवाब पहुँच गया।", share: "निमंत्रण भेजें", wa: "WhatsApp पर निमंत्रण भेजें", card: "निमंत्रण कार्ड डाउनलोड करें", qr: "इस निमंत्रण को खोलने के लिए स्कैन करें", made: "Inkstreak Shaadi से बनाया गया", yours: "अपनी शादी का पेज मुफ़्त बनाइए", dear: "प्रिय", scroll: "नीचे देखें", weds: "संग", nf: "यह शादी का पेज नहीं मिला", nfSub: "लिंक ग़लत हो सकता है, या पेज हटा दिया गया है।", rsvpBy: "कृपया जवाब दें ताकि परिवार तैयारी कर सके।" },
  };
  let site = null, lang = "en", timer = null;
  const t = (k) => T[lang][k] || T.en[k];
  const el = W.el;
  const photoUrl = (id) => `${W.API}/api/wedding/photo?id=${encodeURIComponent(id)}`;
  const DEV = /[ऀ-ॿ]/;

  function notFound(msg) {
    document.title = "Inkstreak Shaadi";
    app.replaceChildren(el("div", { class: "w-empty" }, el("div", {},
      el("h1", { style: "font-size:2.2rem" }, msg || t("nf")), el("p", { class: "muted" }, t("nfSub")),
      el("a", { class: "btn", href: "/shaadi/" }, t("yours")))));
  }

  function applyTheme() {
    const th = W.THEMES[site.theme] || W.THEMES.ivory;
    const s = document.body.style;
    s.setProperty("--bg", th.bg); s.setProperty("--bg2", th.bg2); s.setProperty("--tink", th.ink); s.setProperty("--acc", th.accent);
    s.setProperty("--h1", th.hero[0]); s.setProperty("--h2", th.hero[1]); s.setProperty("--hink", th.heroInk);
    document.querySelector('meta[name="theme-color"]').content = th.hero[1];
  }

  function eventStart(date, time) {
    if (!date) return null;
    return new Date(`${date}T${/^\d{2}:\d{2}$/.test(time || "") ? time : "00:00"}:00+05:30`);
  }

  function countdown(box) {
    clearInterval(timer);
    const target = eventStart(site.date, site.time);
    const tick = () => {
      const ms = target - Date.now();
      if (ms <= 0) {
        clearInterval(timer);
        const past = Date.now() - target > 86400000;
        box.replaceChildren(el("div", { style: "min-width:auto;padding:10px 18px" }, el("b", { style: "font-size:1.5rem" }, past ? t("married") : t("today"))));
        return;
      }
      const d = Math.floor(ms / 86400000), h = Math.floor(ms / 3600000) % 24, m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60;
      box.replaceChildren(...[[d, "days"], [h, "hrs"], [m, "min"], [s, "sec"]].map(([n, k]) => el("div", {}, el("b", {}, String(n)), el("span", {}, t(k)))));
    };
    tick(); timer = setInterval(tick, 1000);
  }

  function hero() {
    const couple = (site.photos || []).find((p) => p.role === "couple");
    const img = couple ? el("img", { class: "w-photo", alt: "", src: photoUrl(couple.id), onload: (e) => e.target.classList.add("on") }) : null;
    const dev = DEV.test(site.bride + site.groom);
    const count = el("div", { class: "w-count", role: "timer" });
    countdown(count);
    return el("section", { class: "w-hero" },
      guest ? el("div", { class: "w-guest" }, `${t("dear")} ${guest}, ${t("invited").toLowerCase()} 💌`) : null,
      el("div", { class: `w-kicker${lang === "hi" ? " dev" : ""}` }, t("getting")),
      img,
      el("h1", { class: `w-names${dev ? " dev" : ""}` }, site.bride, el("span", { class: "w-amp" }, t("weds")), site.groom),
      el("div", { class: "w-date" }, [W.formatDate(site.date, lang), W.formatTime(site.time, lang)].filter(Boolean).join(" · ")),
      site.venue ? el("div", { class: "w-venue-s" }, site.venue) : null,
      count,
      el("div", { class: "w-scroll", "aria-hidden": "true" }, `${t("scroll")} ↓`));
  }

  function invitation() {
    const fam = [site.brideFamily && el("div", {}, el("small", {}, t("brideFam")), site.brideFamily), site.groomFamily && el("div", {}, el("small", {}, t("groomFam")), site.groomFamily)].filter(Boolean);
    const bride = (site.photos || []).find((p) => p.role === "bride"), groom = (site.photos || []).find((p) => p.role === "groom");
    return el("section", { class: "w-sec" }, el("div", { class: "wrap narrow" },
      el("span", { class: "eyebrow" }, t("invitation")),
      site.message ? el("p", { class: "w-msg" }, site.message) : null,
      (bride || groom) ? el("div", { class: "w-people" },
        bride ? el("figure", {}, el("img", { src: photoUrl(bride.id), alt: site.bride, loading: "lazy" }), el("figcaption", {}, site.bride)) : null,
        groom ? el("figure", {}, el("img", { src: photoUrl(groom.id), alt: site.groom, loading: "lazy" }), el("figcaption", {}, site.groom)) : null) : null,
      fam.length ? el("div", {}, el("div", { class: "divider" }), el("p", { class: "muted", style: "margin:0" }, t("families")), el("div", { class: "w-fam" }, fam)) : null));
  }

  function events() {
    const list = (site.events || []).length ? site.events : [{ name: lang === "hi" ? "शुभ विवाह" : "Wedding", date: site.date, time: site.time, venue: site.venue, mapUrl: site.mapUrl }];
    return el("section", { class: "w-sec alt" }, el("div", { class: "wrap" },
      el("h2", {}, t("events")), el("div", { class: "divider" }),
      el("div", { class: "w-events" }, list.map((e) => {
        const venue = e.venue || site.venue;
        const dir = W.directionsUrl(e.mapUrl || (!e.venue ? site.mapUrl : ""), venue);
        const cal = W.calendarUrl(`${e.name}: ${site.bride} & ${site.groom}`, e.date || site.date, e.time, venue, location.href);
        return el("article", { class: "w-ev" },
          el("h3", {}, e.name),
          el("p", {}, "📅 ", [W.formatDate(e.date || site.date, lang), W.formatTime(e.time, lang)].filter(Boolean).join(" · ")),
          venue ? el("p", {}, "📍 ", venue) : null,
          el("div", { class: "acts" },
            dir ? el("a", { class: "btn small", href: dir, target: "_blank", rel: "noopener", onclick: () => W.track("shaadi_directions") }, t("directions")) : null,
            cal ? el("a", { class: "btn ghost small", href: cal, target: "_blank", rel: "noopener" }, t("calendar")) : null));
      }))));
  }

  function venue() {
    if (!site.venue) return null;
    const dir = W.directionsUrl(site.mapUrl, site.venue);
    return el("section", { class: "w-sec" }, el("div", { class: "wrap narrow" },
      el("h2", {}, t("venue")), el("p", { class: "w-msg", style: "font-size:1.25rem" }, site.venue),
      el("iframe", { class: "w-map", title: "Map", loading: "lazy", src: W.mapEmbedUrl(site.venue), referrerpolicy: "no-referrer-when-downgrade" }),
      el("a", { class: "btn", href: dir, target: "_blank", rel: "noopener", onclick: () => W.track("shaadi_directions") }, "🧭 ", t("directions"))));
  }

  function gallery() {
    const pics = (site.photos || []).filter((p) => p.role === "gallery");
    if (!pics.length) return null;
    return el("section", { class: "w-sec alt" }, el("div", { class: "wrap" },
      el("h2", {}, t("gallery")), el("div", { class: "divider" }),
      el("div", { class: "w-gal" }, pics.map((p) => el("img", { src: photoUrl(p.id), alt: "", loading: "lazy", onclick: () => {
        const box = el("div", { class: "w-light", onclick: () => box.remove() }, el("img", { src: photoUrl(p.id), alt: "" }));
        document.body.append(box);
      } })))));
  }

  function rsvp() {
    let attending = "yes";
    const status = el("div", { "aria-live": "polite" });
    const att = el("div", { class: "att", role: "group" }, ["yes", "maybe", "no"].map((v) => el("button", { type: "button", "aria-pressed": String(v === "yes"), onclick: (e) => {
      attending = v; att.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === e.currentTarget)));
      guestsField.hidden = v === "no";
    } }, t(v))));
    const name = el("input", { type: "text", maxlength: "80", required: true, autocomplete: "name", value: guest });
    const phone = el("input", { type: "tel", maxlength: "20", autocomplete: "tel", inputmode: "tel" });
    const guests = el("input", { type: "number", min: "1", max: "20", value: "2", inputmode: "numeric" });
    const guestsField = el("label", { class: "field" }, el("span", {}, t("guests")), guests);
    const evNames = (site.events || []).map((e) => e.name);
    const picked = new Set();
    const evChips = evNames.length > 1 ? el("div", { class: "field" }, el("span", { class: "label" }, t("attend")), el("div", { class: "chips" }, evNames.map((n) => el("button", { type: "button", class: "chip", "aria-pressed": "false", onclick: (e) => {
      picked.has(n) ? picked.delete(n) : picked.add(n); e.currentTarget.setAttribute("aria-pressed", String(picked.has(n)));
    } }, n)))) : null;
    const note = el("textarea", { maxlength: "300", rows: "2" });
    const send = el("button", { class: "btn block", type: "submit" }, t("send"));
    const form = el("form", { class: "w-rsvp panel", onsubmit: async (e) => {
      e.preventDefault();
      if (!name.value.trim()) { name.focus(); return; }
      W.busy(send, true);
      status.replaceChildren();
      try {
        await W.api("rsvp", { body: { slug, name: name.value, phone: phone.value, attending, guests: guests.value, events: [...picked], note: note.value } });
        W.track("shaadi_rsvp", { attending });
        localStorage.setItem(`ink-rsvp-${slug}`, "1");
        form.replaceChildren(el("div", { class: "notice ok", style: "font-size:1.05rem" }, "🎉 ", t("thanks")));
      } catch (err) { status.replaceChildren(el("div", { class: "notice bad" }, err.message)); }
      finally { W.busy(send, false); }
    } }, att, el("label", { class: "field" }, el("span", {}, t("name")), name), guestsField, el("label", { class: "field" }, el("span", {}, t("phone")), phone), evChips, el("label", { class: "field" }, el("span", {}, t("note")), note), status, send);
    return el("section", { class: "w-sec", id: "rsvp" }, el("div", { class: "wrap" },
      el("h2", {}, t("rsvp")), el("p", { class: "muted" }, t("rsvpBy")),
      localStorage.getItem(`ink-rsvp-${slug}`) ? el("div", { class: "notice ok", style: "max-width:520px;margin:0 auto 14px" }, t("thanks")) : null,
      form));
  }

  function share() {
    const link = W.siteLink(slug);
    const waBtn = (l, label) => el("button", { class: "btn wa block", type: "button", onclick: () => { W.track("shaadi_invite_share", { lang: l, from: "page" }); W.openWhatsApp(W.inviteText(site, l, link)); } }, label);
    const cardBtn = el("button", { class: "btn ghost block", type: "button", onclick: async () => {
      W.busy(cardBtn, true);
      try { const blob = await invitationCard(); W.download(blob, `invitation-${slug}.jpg`); W.track("shaadi_card_download", { from: "page" }); }
      catch { W.toast("Couldn't make the card. Try again."); }
      finally { W.busy(cardBtn, false); }
    } }, "⬇ ", t("card"));
    let qr = null;
    try { qr = W.qrCanvas(link, 360); qr.className = "w-qr"; } catch {}
    return el("section", { class: "w-sec alt" }, el("div", { class: "wrap" },
      el("h2", {}, t("share")),
      el("div", { class: "w-share" }, waBtn(lang === "hi" ? "hi" : "en", t("wa")), lang === "hi" ? waBtn("hinglish", "WhatsApp (Hinglish)") : waBtn("hi", "WhatsApp (हिंदी)"), cardBtn),
      qr, qr ? el("p", { class: "muted small" }, t("qr")) : null));
  }

  async function invitationCard() {
    const th = W.THEMES[site.theme] || W.THEMES.ivory;
    const l = lang === "hi" ? "hi" : "en";
    const couple = (site.photos || []).find((p) => p.role === "couple");
    let photoImg = null;
    if (couple) { try { photoImg = await W.loadImage(photoUrl(couple.id)); } catch {} }
    const s = { type: "invitation", style: th.card, lang: l, format: "card", bride: site.bride, groom: site.groom, date: site.date, time: site.time, venue: site.venue, photoImg, photoShape: "arch", blessing: "none" };
    s.title = Cards.options("invitation", "title", l, s)[0];
    s.kicker = Cards.options("invitation", "kicker", l, s)[0];
    s.message = Cards.options("invitation", "message", l, s)[0];
    s.watermark = !!(site.limits && site.limits.branding);
    const c = document.createElement("canvas");
    await Cards.render(c, s);
    return Cards.toBlob(c, "image/jpeg", 0.92);
  }

  function footer() {
    const branding = site.limits ? site.limits.branding : true;
    return el("footer", { class: "w-foot" },
      branding ? el("p", { style: "margin:0 0 6px" }, `💍 ${t("made")}`) : null,
      el("a", { href: "/shaadi/", onclick: () => W.track("shaadi_viral_click") }, t("yours"), " →"));
  }

  function draw() {
    document.documentElement.lang = lang;
    document.title = `${site.bride} & ${site.groom}: ${lang === "hi" ? "शुभ विवाह" : "Wedding invitation"} 💌`;
    const bar = el("div", { class: "w-bar" },
      el("button", { type: "button", onclick: () => { lang = lang === "hi" ? "en" : "hi"; draw(); W.track("shaadi_page_lang", { lang }); } }, lang === "hi" ? "English" : "हिंदी"),
      el("button", { type: "button", onclick: () => document.getElementById("rsvp").scrollIntoView({ behavior: "smooth" }) }, "RSVP"));
    app.replaceChildren(bar, hero(), invitation(), events(), venue(), gallery(), rsvp(), share(), footer());
  }

  async function init() {
    if (!slug) return notFound();
    // keep the pretty link in the address bar
    if (q.get("n")) history.replaceState(null, "", `/w/${slug}${guest ? `?to=${encodeURIComponent(guest)}` : ""}`);
    try {
      const r = await W.api(`site?slug=${encodeURIComponent(slug)}`);
      site = r.site;
      lang = q.get("lang") === "hi" || q.get("lang") === "en" ? q.get("lang") : site.lang || "en";
      applyTheme(); draw();
      W.track("shaadi_page_view", { guest: !!guest, tier: site.tier });
    } catch (e) {
      if (e.status === 404) notFound();
      else app.replaceChildren(el("div", { class: "w-empty" }, el("div", {}, el("h1", { style: "font-size:2rem" }, "Couldn't open the invitation"), el("p", { class: "muted" }, e.message), el("button", { class: "btn", onclick: () => location.reload() }, "Try again"))));
    }
  }
  init();
})();
