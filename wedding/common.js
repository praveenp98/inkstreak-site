/* Inkstreak Wedding: shared browser helpers (config, analytics, sharing, payments, language). */
(function () {
  // A browser that blocks storage (some private modes and in-app browsers) gets a stand-in that lasts while the page is
  // open, so nothing here stops working because of it.
  for (const name of ["localStorage", "sessionStorage"]) {
    try { if (window[name]) continue; } catch { /* blocked */ }
    const kept = new Map(); window.__storageGone = true;
    try { Object.defineProperty(window, name, { configurable: true, value: { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => void kept.set(k, String(v)), removeItem: (k) => void kept.delete(k), clear: () => kept.clear(), key: (i) => [...kept.keys()][i] ?? null, get length() { return kept.size; } } }); } catch { /* leave it */ }
  }
  /// Remember something that's nice to have: a full phone never stops what they're doing (paying, above all).
  const put = (store, k, v) => { try { store.setItem(k, v); } catch { /* full */ } };
  const host = location.hostname;
  const API = (host === "localhost" || host === "127.0.0.1") ? "http://localhost:8081" : "https://print.inkstreak.app";
  // Shaadi Movie brand: on shaadimovie.com (and on the copies of the pages made for it, <html data-brand="sm">)
  // the wedding website, cards and portraits are Shaadi Movie products, at /website/, /cards/ and /portraits/.
  const SM = /(^|\.)shaadimovie\.com$/.test(host) || document.documentElement.dataset.brand === "sm";
  const SM_BASE = location.pathname.startsWith("/movie/") ? "/movie" : "";
  const SITE = (host === "localhost" || host === "127.0.0.1") ? location.origin : SM ? "https://shaadimovie.com" : "https://inkstreak.app";
  const PATHS = SM ? { shaadi: `${SM_BASE}/website/`, create: `${SM_BASE}/cards/`, studio: `${SM_BASE}/portraits/`, home: `${SM_BASE}/` }
    : { shaadi: "/shaadi/", create: "/create/", studio: "/studio/", home: "/wedding/" };
  const BRAND_SWAP = [[/Inkstreak Shaadi/g, "Shaadi Movie Website"], [/Inkstreak Create/g, "Shaadi Movie Cards"], [/Inkstreak Studio/g, "Shaadi Movie Portraits"],
    [/Inkstreak Wedding/g, "Shaadi Movie"], [/inkstreak\.app\/create/g, "shaadimovie.com"], [/inkstreak\.app/g, "shaadimovie.com"], [/inkstreak-/g, "shaadimovie-"], [/Inkstreak/g, "Shaadi Movie"],
    [/इंकस्ट्रीक/g, "शादी मूवी"]];
  /// Text in the right brand: unchanged on inkstreak.app, Shaadi Movie names on shaadimovie.com.
  const brand = (t) => (SM && typeof t === "string" ? BRAND_SWAP.reduce((a, [re, to]) => a.replace(re, to), t) : t);
  // A random id kept on this phone. Free limits (posters, drafts) count per phone, because on Indian mobile
  // networks thousands of people can share one internet address. Not personal data; never sent to anyone else.
  function device() {
    try {
      let d = localStorage.getItem("ink-device");
      if (!/^[A-Za-z0-9_-]{16,40}$/.test(d || "")) { d = Array.from(crypto.getRandomValues(new Uint8Array(20)), (b) => "abcdefghijklmnopqrstuvwxyz0123456789-_ABCDEFGHIJKLMNOPQRSTUVWXYZ"[b % 64]).join(""); localStorage.setItem("ink-device", d); }
      return d;
    } catch { return ""; }
  }
  // Where the movie pages sit on this domain: "" on shaadimovie.com, "/movie" on inkstreak.app and locally.
  const MOVIE_BASE = location.pathname.startsWith("/movie") ? "/movie" : "";
  const MOVIE_SITE = (host === "localhost" || host === "127.0.0.1") ? location.origin : "https://shaadimovie.com";

  // Shown until /api/wedding/config answers (or if it can't be reached). Real prices live on the server.
  const DEFAULT_CONFIG = {
    prices: {
      create_10: { product: "create", credits: 10, rupees: 49, label: "10 premium downloads" },
      create_30: { product: "create", credits: 30, rupees: 99, label: "30 premium downloads" },
      studio_1: { product: "studio", credits: 1, rupees: 70, label: "1 photo (trial)", smOnly: true },
      studio_3: { product: "studio", credits: 3, rupees: 149, label: "3 photos" },
      studio_6: { product: "studio", credits: 6, rupees: 199, label: "6 photos (pre-wedding pack)" },
      studio_10: { product: "studio", credits: 10, rupees: 299, label: "10 photos" },
      studio_25: { product: "studio", credits: 25, rupees: 699, label: "25 photos" },
      shaadi_premium: { product: "shaadi", tier: "premium", rupees: 499, label: "Premium wedding invitation" },
      shaadi_site: { product: "shaadi", tier: "microsite", rupees: 799, label: "Premium wedding microsite" },
    },
    features: { storage: false, payments: false, aiText: false, studio: null },
    freeCreatesPerDay: 10,
    offline: true,
  };

  let configPromise;
  function config() {
    configPromise = configPromise || fetch(`${API}/api/wedding/config`).then((r) => r.json()).catch(() => DEFAULT_CONFIG);
    return configPromise;
  }

  // ---------- "you can keep my photos": off unless they tick it, and nothing depends on it ----------
  // The browser makes a random code the first time someone ticks it, and sends it with the photos. That code is how they
  // can take it back later (the button on /privacy/), so it never leaves this browser any other way. Server: kept.js.
  // Changing these words? Change WORDING there, the privacy page and movie/i18n too.
  const keepWords = ["Optional: keep these photos instead of deleting them, to help make Shaadi Movie better. Everyone in them is an adult and agrees. Only our team sees them, and you can change your mind any time.",
    "वैकल्पिक: इन फ़ोटो को हटाने के बजाय रख सकते हैं, ताकि Shaadi Movie और बेहतर बने। इनमें सभी बालिग हैं और सहमत हैं। इन्हें सिर्फ़ हमारी टीम देखती है, और आप कभी भी मना कर सकते हैं।",
    "Optional: in photos ko delete karne ke bajay rakh sakte hain, taaki Shaadi Movie aur behtar bane. Inme sab adult hain aur agree karte hain. Inhe sirf hamari team dekhti hai, aur aap kabhi bhi mana kar sakte hain."];
  const KEEP = "sm-keep", KEEP_SENT = "sm-keep-sent", KEEP_PATHS = ["movie", "movie-poster", "make", "studio"];
  let keepOn = 0; // when they ticked it; 0: not ticked
  // Taking it back counts everywhere in this browser: other open tabs and a film they come back to later.
  const KEEP_OFF = "sm-keep-off", keepOff = () => { try { return Number(localStorage.getItem(KEEP_OFF)) || 0; } catch { return 0; } };
  const keepUntick = () => { keepOn = 0; try { localStorage.setItem(KEEP_OFF, String(Date.now())); } catch {} };
  const keepCode = (make) => {
    if (window.__storageGone) return ""; // the stand-in forgets when the page closes, and with it the only way to take photos back
    try {
      let t = localStorage.getItem(KEEP) || "";
      if (!t && make) { t = [...crypto.getRandomValues(new Uint8Array(20))].map((b) => b.toString(16).padStart(2, "0")).join(""); localStorage.setItem(KEEP, t); if (localStorage.getItem(KEEP) !== t) t = ""; }
      return t;
    } catch { return ""; } // no storage: they couldn't take it back from here, so nothing is kept
  };
  const withKeep = (path, body) => {
    if (!(keepOn > keepOff()) || !KEEP_PATHS.includes(path) || !(body.consent === true || body.action === "photo")) return body;
    const t = keepCode(true); if (!t) return body;
    try { localStorage.setItem(KEEP_SENT, "1"); } catch {}
    return { ...body, improve: t };
  };
  /// Deletes what we kept from this browser. Returns how many sets; throws when it didn't work.
  async function keepStop() {
    keepUntick();
    const t = keepCode(false); if (!t) return 0;
    const r = await api("keep", { body: { token: t, action: "stop" } });
    try { localStorage.removeItem(KEEP_SENT); } catch {}
    return r.removed || 0;
  }
  /// The box itself. Hidden until the server says it can keep photos. onchange gets when they ticked it, or 0; give that back as `checked` to show it again.
  function keepBox({ text, checked = 0, onchange } = {}) {
    const words = el("span", text ? {} : { "data-hi": keepWords[1] }, text || tr(keepWords[0], keepWords[1])); if (!text) words.dataset.en = keepWords[0];
    const box = el("input", { type: "checkbox", id: "keep-photos", checked: Number(checked) > keepOff(), onchange: async () => {
      if (box.checked) keepOn = Date.now(); else keepUntick();
      onchange?.(keepOn);
      if (keepOn) return;
      let sent = false; try { sent = localStorage.getItem(KEEP_SENT) === "1"; } catch {}
      if (sent) try { if (await keepStop()) toast(tr("Done. The photos you let us keep are deleted.", "हो गया। जो फ़ोटो आपने रखने दी थीं, वे हटा दी गई हैं।")); } catch (e) { toast(e.message, 6000); }
    } });
    const label = el("label", { class: "check keep-check", hidden: true }, box, words);
    addEventListener("storage", (e) => { if (e.key === KEEP_OFF && box.checked && e.newValue) { box.checked = false; keepOn = 0; if (box.isConnected) onchange?.(0); } }); // taken back in another tab
    keepOn = 0;
    config().then((c) => { if (c.keepPhotos === true && box.isConnected !== false) { label.hidden = false; keepOn = box.checked ? keepOn || Number(checked) || Date.now() : 0; } });
    return label;
  }

  // The server answers in English; on a page in another language its line is looked up (movie/i18n/server.js). Code that
  // decides on the answer reads e.data.error, which stays English.
  async function said(en) {
    const i = ["hi", "mr", "bn", "ta"].indexOf(uiLang());
    if (!en || i < 0) return en;
    if (!window.SM_SAID) await new Promise((ok) => { const t = document.createElement("script"); t.src = "/movie/i18n/server.js"; t.onload = t.onerror = ok; setTimeout(ok, 4000); document.head.append(t); });
    const all = window.SM_SAID || {};
    if (Object.prototype.hasOwnProperty.call(all, en)) return all[en][i];
    const num = /\d+/.exec(en), k = num && en.replace(num[0], "{0}");
    return k && Object.prototype.hasOwnProperty.call(all, k) ? all[k][i].replace("{0}", num[0]) : en;
  }

  async function api(path, opts = {}) {
    const init = { method: opts.method || (opts.body ? "POST" : "GET"), headers: {} };
    if (opts.body) { init.headers["content-type"] = "application/json"; init.body = JSON.stringify(withKeep(path, opts.body)); }
    let res;
    // a request that hangs gets a calm word (callers with their own waiting card pass quiet)
    const slow = opts.quiet ? 0 : setTimeout(() => toast(tr("Still working: this is taking a little longer than usual…", "काम चल रहा है: थोड़ा ज़्यादा समय लग रहा है…"), 6000), 12000);
    try { res = await fetch(`${API}/api/wedding/${path}`, init); }
    catch { throw Object.assign(new Error(tr("No internet connection. Check your network and try again.", "इंटरनेट नहीं मिल रहा। नेटवर्क देखकर फिर कोशिश करें।")), { status: 0 }); }
    finally { clearTimeout(slow); }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error((await said(data.error)) || tr("Something went wrong. Try again.", "कुछ गड़बड़ हुई। फिर कोशिश करें।")), { status: res.status, data });
    return data;
  }

  // ---------- the owner's own devices: never counted ----------
  // Visiting any page with ?notrack=1 (or opening the admin page) marks this phone or computer as the owner's:
  // from then on nothing here is counted: no analytics, no Meta pixel, no server copy of ads events.
  // ?notrack=0 undoes it. Umami reads its own "umami.disabled" key, so that is set too.
  const NOTRACK = "ink-no-track";
  try {
    const q = new URLSearchParams(location.search).get("notrack");
    if (q === "1" || /^\/(movie\/)?admin(\/|$)/.test(location.pathname)) { localStorage.setItem(NOTRACK, "1"); localStorage.setItem("umami.disabled", "1"); }
    else if (q === "0") { localStorage.removeItem(NOTRACK); localStorage.removeItem("umami.disabled"); }
  } catch {}
  const noTrack = () => { try { return localStorage.getItem(NOTRACK) === "1"; } catch { return false; } };

  // ---------- private links stay private ----------
  // Some addresses are keys: #id=..&key=.. opens a film, #pass=.. a photo order, ?id=mk_.. a video, #edit=..&key=.. a
  // wedding page. Whoever has the address has the thing, so no analytics or ads service may ever see one. Every
  // address that leaves for them goes through cleanUrl first: only the ad and language tags listed here are kept.
  const OPEN_TAGS = /^(utm_[a-z]+|fbclid|gclid|s|l|p|tg|ref|code|home|template|task|format|occasion)$/;
  function cleanUrl(u) {
    try {
      const bare = !/^[a-z][a-z0-9+.-]*:/i.test(u), x = new URL(u, location.origin);
      for (const k of [...x.searchParams.keys()]) if (!OPEN_TAGS.test(k)) x.searchParams.delete(k);
      if (!/^#[a-z0-9_-]{1,24}$/i.test(x.hash)) x.hash = ""; // a step name like #story stays
      return bare ? x.pathname + x.search + x.hash : x.href;
    } catch { return ""; }
  }
  const privateUrl = () => cleanUrl(location.href) !== new URL(location.href).href && /[?&#](id|key|pass|pay|edit|lead|ink_order)=/.test(location.search + location.hash);
  /// Every address inside an event, however deep, cleaned.
  function cleanEvent(x, depth = 0) {
    if (typeof x === "string") return /^https?:\/\//i.test(x) ? cleanUrl(x) : /[?&#](id|key|pass|pay|edit|lead|ink_order)=/.test(x) ? cleanUrl(x) : x;
    if (!x || typeof x !== "object" || depth > 5 || x instanceof Date) return x;
    for (const k of Object.keys(x)) x[k] = cleanEvent(x[k], depth + 1);
    return x;
  }
  window.inkCleanBeat = (type, payload) => cleanEvent(payload); // Umami calls this before it sends (data-before-send)

  // ---------- analytics (Umami, cookieless; never sends names or photos) ----------
  // Each event also goes to PostHog on the Shaadi Movie pages (see "product analytics" below). Only the
  // small labels callers already pass (step names, film length, language), never names, phones, emails,
  // photos or story text.
  // Where this visitor came from, for the team's own reports (saved with a First Look or order): ad tags,
  // the state page (?s=), whether it was a Facebook/Instagram click, the first page and the site that linked here.
  // A new ad click replaces it; otherwise the first visit is kept. Stays on this phone only.
  const SRC = "ink-src";
  (function noteSource() {
    try {
      const q = new URLSearchParams(location.search), tags = {};
      for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "s"]) { const v = q.get(k); if (v) tags[k] = v.slice(0, 120); }
      if (q.get("fbclid")) tags.fbclid = true;
      const old = JSON.parse(localStorage.getItem(SRC) || "null");
      if (old && !Object.keys(tags).length) return;
      let ref = ""; try { const r = new URL(document.referrer); if (r.host !== location.host) ref = r.origin + r.pathname; } catch {}
      localStorage.setItem(SRC, JSON.stringify({ ...tags, landing: cleanUrl(location.pathname + location.search).slice(0, 120), referrer: ref.slice(0, 120), at: Date.now() }));
    } catch {}
  })();
  const source = () => { try { return JSON.parse(localStorage.getItem(SRC) || "null") || {}; } catch { return {}; } };

  function track(event, data) {
    if (noTrack()) return;
    try { window.umami && window.umami.track(event, data); } catch {}
    phCapture(event, data);
  }
  /// One count on our own server (no cookies, nothing about the person), so the admin page shows real numbers even
  /// when analytics scripts are blocked. Plain text, so the browser sends it without an extra check request.
  function tally(ev) {
    if (noTrack()) return;
    try { fetch(`${API}/api/wedding/movie-look`, { method: "POST", headers: { "content-type": "text/plain" }, body: JSON.stringify({ ev }), keepalive: true }).catch(() => {}); } catch {}
  }

  // ---------- ads measurement (Meta pixel) ----------
  // Like Shopify's default: visitors in Europe and the UK (where the law asks for consent first) see the cookie
  // banner and nothing loads until they tap Accept. Everyone else (India and most countries) is measured by
  // default, with a switch on the privacy page to turn it off. A "no" is always respected, everywhere.
  // Where someone is: their phone's time zone (no extra request, nothing stored).
  // The pixel id comes from the server config (META_PIXEL_ID); with no id nothing here runs.
  // Guest pages (/w/) never load it: guests aren't customers and didn't come from an ad.
  const AKEY = "ink-ads-consent";
  const adsChoice = () => { try { return localStorage.getItem(AKEY) || ""; } catch { return ""; } };
  const askFirst = () => {
    let tz = "";
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch {}
    return !tz || /^Europe\//.test(tz) || /^Atlantic\/(Reykjavik|Canary|Madeira|Azores|Faroe)$/.test(tz) || /^Arctic\//.test(tz);
  };
  /// Whether ads measurement is on for this visitor: their own choice, or the default for where they are.
  const adsOn = () => { if (noTrack()) return false; const c = adsChoice(); return c === "yes" || (c === "" && !askFirst()); };
  let pixelOn = false;
  const pendingAds = []; // held until the visitor accepts and the pixel loads; dropped if they say no
  function loadPixel(id) {
    if (pixelOn || !id || privateUrl()) return; // Meta reads the page address by itself: never on a private link (the server still reports the sale)
    pixelOn = true;
    /* Meta's standard loader: queues calls until fbevents.js arrives. */
    const f = window;
    if (!f.fbq) {
      const n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n;
      n.push = n; n.loaded = true; n.version = "2.0"; n.queue = [];
      const t = document.createElement("script"); t.async = true; t.src = "https://connect.facebook.net/en_US/fbevents.js";
      document.head.append(t);
    }
    f.fbq.disablePushState = true; // no page views by itself when the address changes
    f.fbq("set", "autoConfig", false, id); // and no reading of buttons or forms
    f.fbq("init", id);
    f.fbq("track", "PageView");
    for (const a of pendingAds.splice(0)) f.fbq("track", ...a); // events from before the pixel was ready
  }
  function cookie(name) { return (document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`)) || [])[1] || ""; }
  const ads = {
    /// Sends a standard event (ViewContent, Lead, InitiateCheckout, Purchase). eventId lets Meta match the server's copy.
    event(name, params = {}, eventId) {
      // PostHog gets the same funnel under the same names (ViewContent, Lead, AddToCart, InitiateCheckout,
      // Purchase), with only the film length, price and currency: never names, emails or phones.
      phCapture(name, { ...params, ...(eventId ? { event_id: eventId } : {}) });
      const args = [name, params, eventId ? { eventID: eventId } : undefined];
      if (privateUrl()) return;
      if (!pixelOn || !window.fbq) { if (adsChoice() !== "no" && pendingAds.length < 20) pendingAds.push(args); return; }
      try { window.fbq("track", ...args); } catch {}
    },
    /// What the server may use for its own copy of the events; nothing when measurement is off for this visitor.
    payload() {
      if (!adsOn()) return undefined;
      let fbc = cookie("_fbc");
      const click = new URLSearchParams(location.search).get("fbclid");
      if (!fbc && click) fbc = `fb.1.${Date.now()}.${click}`;
      // The ad's own tags go with the page address, so the admin page's "From ad" column can name the ad.
      const page = new URL(location.origin + location.pathname), src = source();
      for (const k of ["utm_campaign", "utm_content", "utm_source"]) if (src[k]) page.searchParams.set(k, String(src[k]).slice(0, 60));
      return { consent: true, fbp: cookie("_fbp"), fbc, url: page.href };
    },
    /// The privacy page's switch. Where the banner is shown it asks again; elsewhere it turns measurement off or back on.
    reset() {
      try { if (askFirst()) localStorage.removeItem(AKEY); else if (adsOn()) localStorage.setItem(AKEY, "no"); else localStorage.removeItem(AKEY); } catch {}
      location.reload();
    },
    on: () => adsOn(),
    asks: () => askFirst(),
  };
  async function setupAds() {
    if (location.pathname.startsWith("/w/")) return;
    // The pixel belongs to Shaadi Movie: it never loads on the other Inkstreak products.
    if (!/(^|\.)shaadimovie\.com$|^localhost$/.test(location.hostname) && !location.pathname.startsWith("/movie")) return;
    const cfg = await config();
    const id = cfg.metaPixelId;
    if (!id) return;
    const choice = adsChoice();
    if (choice === "no" || noTrack()) return;
    if (adsOn()) return loadPixel(id);
    const decide = (yes) => {
      try { localStorage.setItem(AKEY, yes ? "yes" : "no"); } catch {}
      bar.remove();
      if (yes) { loadPixel(id); setupPosthog(); } else { pendingAds.length = 0; pendingPh.length = 0; }
    };
    const bar = el("div", { class: "cookie-bar", role: "dialog", "aria-label": tr("Cookies", "कुकीज़"), style: "position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:150;background:#fff;color:#222;border:1px solid #eadada;border-radius:16px;box-shadow:0 12px 40px rgba(0,0,0,.18);padding:14px 16px;max-width:560px;margin:0 auto;font-size:.92rem;line-height:1.45" },
      el("div", {}, tr("With your OK, we measure which ads bring people here (Meta's pixel) and which steps people finish (PostHog). Nothing changes in how the site works if you say no.", "आपकी अनुमति से हम Meta पिक्सेल से देखते हैं कि कौन-सा विज्ञापन लोगों को यहाँ लाया, और PostHog से कि लोग कौन-से कदम पूरे करते हैं। मना करने पर भी साइट वैसे ही चलेगी।"), " ",
        el("a", { href: "/wedding/privacy.html#ads" }, tr("Details", "जानकारी"))),
      el("div", { style: "display:flex;gap:8px;margin-top:10px" },
        el("button", { type: "button", class: "btn small", style: "flex:1", onclick: () => decide(true) }, tr("Accept", "ठीक है")),
        el("button", { type: "button", class: "btn small ghost", style: "flex:1", onclick: () => decide(false) }, tr("No thanks", "नहीं, धन्यवाद"))));
    document.body.append(bar);
  }

  // ---------- product analytics (PostHog), Shaadi Movie pages only ----------
  // Shows where couples drop off in the movie questions. Same rules as the pixel: never on guest pages (/w/)
  // or the other Inkstreak products, only where ads measurement is on for this visitor (Europe/UK: only after
  // "Accept"; a "no" anywhere is respected), and never on the owner's own phone (localStorage "ink-no-track" = "1",
  // or ?notrack=1 in the link). The project key comes from the server config (POSTHOG_KEY / POSTHOG_HOST);
  // with no key nothing here runs. No session recording (it would capture couples' typed stories), no
  // automatic click capture, profiles only for identified people (we never identify anyone).
  // noTrack() is defined with the owner's switch near the top of this file.
  const moviePage = () => !location.pathname.startsWith("/w/") &&
    (/(^|\.)shaadimovie\.com$|^localhost$|^127\.0\.0\.1$/.test(location.hostname) || location.pathname.startsWith("/movie"));
  let phOn = false;
  const pendingPh = []; // events from before PostHog loads; dropped if it never does
  function phCapture(event, data) {
    if (phOn) { try { window.posthog.capture(event, data || {}); } catch {} return; }
    if (pendingPh.length < 30 && moviePage() && !noTrack() && adsChoice() !== "no") pendingPh.push([event, data]);
  }
  async function setupPosthog() {
    if (phOn) return;
    if (noTrack()) { try { window.posthog && window.posthog.opt_out_capturing && window.posthog.opt_out_capturing(); } catch {} pendingPh.length = 0; return; }
    if (!moviePage() || !adsOn()) return;
    const cfg = await config();
    const key = cfg.posthogKey;
    if (!key || !/^phc_[A-Za-z0-9]{10,80}$/.test(key)) { pendingPh.length = 0; return; }
    const host = /^https:\/\/[a-z0-9.-]+$/.test(cfg.posthogHost || "") ? cfg.posthogHost : "https://us.i.posthog.com";
    if (phOn || noTrack()) return;
    phOn = true;
    /* PostHog's standard loader: a stub that queues calls until array.js arrives. */
    const ph = window.posthog = window.posthog || [];
    if (!ph.__SV) {
      ph._i = [];
      ph.init = function (k, c, n) {
        const t = n !== undefined ? ph[n] = [] : ph;
        const stub = (o, m) => { o[m] = function () { o.push([m].concat(Array.prototype.slice.call(arguments, 0))); }; };
        ["capture", "register", "register_once", "unregister", "opt_out_capturing", "opt_in_capturing", "has_opted_out_capturing", "reset", "set_config"].forEach((m) => stub(t, m));
        ph._i.push([k, c, n]);
      };
      ph.__SV = 1;
      const s = document.createElement("script"); s.async = true; s.crossOrigin = "anonymous";
      s.src = host.replace(".i.posthog.com", "-assets.i.posthog.com") + "/static/array.js";
      document.head.append(s);
    }
    ph.init(key, {
      api_host: host,
      person_profiles: "identified_only",
      before_send: (e) => cleanEvent(e), // no private link ever leaves (see cleanUrl)
      autocapture: false,              // only our named events, never clicks or typed text
      capture_pageview: true,
      capture_pageleave: true,
      disable_session_recording: true, // keep OFF: it would record couples' typed love stories
      session_recording: { maskAllInputs: true, maskTextSelector: "*" }, // if ever turned on, hide everything typed or shown
      disable_surveys: true,
      mask_all_text: true,
      mask_all_element_attributes: true,
    });
    for (const [e, d] of pendingPh.splice(0)) { try { ph.capture(e, d || {}); } catch {} }
  }

  // ---------- language ----------
  // "en", "hi", or a regional language (Shaadi Movie: "mr" Marathi, "bn" Bengali, "ta" Tamil). Regional words come from
  // /movie/i18n/<lang>.js, a dictionary keyed by the English text (with {0}, {1} where a value goes in); anything it
  // lacks stays in English.
  const LKEY = "ink-wedding-ui", NATIVE = "ink-ui-native";
  // Regional links: ?l=mr|bn|ta|hi|en, or a state page ?s=mh|wb|tn|up|pb|dl (same codes as the film's ads), open in that language.
  const STATE_LANG = { mh: "mr", wb: "bn", tn: "ta", up: "hi", pb: "en", dl: "en" };
  try {
    const q = new URLSearchParams(location.search);
    const want = (q.get("l") || STATE_LANG[(q.get("s") || "").toLowerCase()] || "").toLowerCase();
    const ok = { en: 1, hi: 1, mr: 1, bn: 1, ta: 1 }[want === "hg" ? "en" : want] ? (want === "hg" ? "en" : want) : "";
    if (ok) { localStorage.setItem(LKEY, ok); if (ok !== "en") localStorage.setItem(NATIVE, ok); }
  } catch {}
  const REGIONAL = { mr: "मराठी", bn: "বাংলা", ta: "தமிழ்" };
  const I18N = (window.SM_I18N = window.SM_I18N || {});
  function uiLang() { return localStorage.getItem(LKEY) || ((navigator.language || "").startsWith("hi") ? "hi" : "en"); }
  const norm = (x) => String(x).replace(/\s+/g, " ").trim();
  const patterns = {};
  function lx(en, lang = uiLang()) {
    const d = I18N[lang];
    if (!d || en == null) return null;
    const k = norm(en);
    if (Object.prototype.hasOwnProperty.call(d, k)) return d[k];
    if (!patterns[lang]) patterns[lang] = Object.keys(d).filter((x) => /\{\d\}/.test(x)).map((x) => {
      const order = [];
      const re = new RegExp("^" + x.split(/(\{\d\})/).map((p) => { const m = /^\{(\d)\}$/.exec(p); if (m) { order.push(Number(m[1])); return "([\\s\\S]*?)"; } return p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("") + "$");
      return { re, order, to: d[x] };
    });
    for (const p of patterns[lang]) {
      const m = p.re.exec(k);
      if (!m) continue;
      const val = {}; p.order.forEach((n, i) => { val[n] = m[i + 1]; });
      return p.to.replace(/\{(\d)\}/g, (_, n) => (val[n] !== undefined ? val[n] : ""));
    }
    return null;
  }
  function loadLang(lang) {
    if (!REGIONAL[lang] || I18N[lang]) return Promise.resolve();
    return new Promise((ok) => { const t = document.createElement("script"); t.src = `/movie/i18n/${lang}.js`; t.onload = ok; t.onerror = ok; document.head.append(t); });
  }
  function tr(en, hi) {
    const l = uiLang();
    if (REGIONAL[l]) return lx(en, l) || en;
    return l === "hi" && hi ? hi : en;
  }
  function applyLang(root = document) {
    const l = uiLang(), hi = l === "hi", reg = Boolean(REGIONAL[l]);
    document.documentElement.lang = reg || hi ? l : "en";
    root.querySelectorAll("[data-hi]").forEach((el) => {
      if (el.dataset.en === undefined) el.dataset.en = el.textContent;
      el.textContent = reg ? lx(el.dataset.en, l) || el.dataset.en : hi ? el.dataset.hi : el.dataset.en;
    });
    root.querySelectorAll("[data-hi-ph]").forEach((el) => {
      if (el.dataset.enPh === undefined) el.dataset.enPh = el.placeholder;
      el.placeholder = reg ? lx(el.dataset.enPh, l) || el.dataset.enPh : hi ? el.dataset.hiPh : el.dataset.enPh;
    });
    const native = localStorage.getItem(NATIVE);
    document.querySelectorAll(".lang-toggle").forEach((b) => { b.textContent = l !== "en" ? "English" : REGIONAL[native] || "हिंदी"; });
  }
  function setupLangToggle(onChange) {
    // the full picker (English, हिंदी, मराठी, বাংলা, தமிழ்), where the page has one
    document.querySelectorAll("select.lang-pick").forEach((sel) => {
      sel.value = uiLang() === "hg" ? "en" : uiLang();
      sel.addEventListener("change", async () => {
        const next = sel.value;
        if (next !== "en") localStorage.setItem(NATIVE, next);
        await loadLang(next);
        localStorage.setItem(LKEY, next);
        applyLang();
        track("wedding_ui_lang", { lang: next });
        onChange && onChange(next);
      });
    });
    // opened in a regional language whose words aren't loaded yet: load them, then draw the page again
    if (REGIONAL[uiLang()] && !I18N[uiLang()]) loadLang(uiLang()).then(() => { applyLang(); onChange && onChange(uiLang()); });
    document.querySelectorAll(".lang-toggle").forEach((b) => b.addEventListener("click", async () => {
      const l = uiLang(), native = localStorage.getItem(NATIVE);
      const next = l !== "en" ? "en" : REGIONAL[native] ? native : "hi";
      if (l !== "en") localStorage.setItem(NATIVE, l);
      await loadLang(next);
      localStorage.setItem(LKEY, next);
      applyLang();
      track("wedding_ui_lang", { lang: uiLang() });
      onChange && onChange(uiLang());
    }));
    applyLang();
  }

  // ---------- little UI pieces ----------
  function el(tag, attrs = {}, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? "" : v);
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) n.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    return n;
  }

  let toastTimer;
  function toast(msg, ms = 3200) {
    document.querySelectorAll(".toast").forEach((t) => t.remove());
    const t = el("div", { class: "toast", role: "status" }, msg);
    document.body.append(t);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.remove(), ms);
  }

  function sheet(title, ...content) {
    const close = () => { bg.remove(); document.removeEventListener("keydown", esc); };
    const esc = (e) => e.key === "Escape" && close();
    const box = el("div", { class: "sheet", role: "dialog", "aria-modal": "true", "aria-label": title },
      el("div", { class: "sheet-hd" }, el("h3", {}, title), el("button", { class: "close", type: "button", "aria-label": "Close", onclick: close }, "×")), ...content);
    const bg = el("div", { class: "sheet-bg", onclick: (e) => e.target === bg && close() }, box);
    document.body.append(bg);
    document.addEventListener("keydown", esc);
    return { close, box };
  }

  function busy(btn, on, label) {
    if (on) { btn.dataset.label = btn.innerHTML; btn.disabled = true; btn.innerHTML = ""; btn.append(el("span", { class: "spin" }), label || tr("Please wait…", "रुकिए…")); }
    else { btn.disabled = false; if (btn.dataset.label) btn.innerHTML = btn.dataset.label; }
  }

  // ---------- sharing ----------
  const SHARE = {
    create: {
      en: "Create beautiful wedding invitations and share them with everyone. Try Inkstreak: {link}",
      hi: "शादी के सुंदर कार्ड और शुभकामनाएँ मिनटों में बनाइए और सबको भेजिए। Inkstreak आज़माइए: {link}",
      hinglish: "Shaadi ke sundar cards aur wishes minutes mein banao aur sabko bhejo! Try Inkstreak: {link}",
    },
    shaadi: {
      en: "Make your own wedding invitation website in just 2 minutes. Try Inkstreak Shaadi: {link}",
      hi: "सिर्फ़ 2 मिनट में अपनी शादी की इनविटेशन वेबसाइट बनाइए! Inkstreak Shaadi आज़माइए: {link}",
      hinglish: "Apni wedding invitation website sirf 2 minute mein banao! Try Inkstreak Shaadi: {link}",
    },
    studio: {
      en: "Turn your wedding photos into beautiful portraits. Try Inkstreak Studio: {link}",
      hi: "अपनी शादी की फ़ोटो को सुंदर पोर्ट्रेट में बदलिए। Inkstreak Studio आज़माइए: {link}",
      hinglish: "Apni shaadi ki photos ko royal portraits mein badlo! Try Inkstreak Studio: {link}",
    },
    collection: {
      en: "Wedding cards, wedding websites and photo portraits, all in one place. Made for Indian weddings: {link}",
      hi: "शादी के कार्ड, शादी की वेबसाइट और फ़ोटो पोर्ट्रेट, सब एक जगह। भारतीय शादियों के लिए: {link}",
      hinglish: "Wedding cards, wedding website aur photo portraits, sab ek jagah! Indian shaadiyon ke liye: {link}",
    },
  };
  function shareMessage(kind, lang, link) {
    const set = SHARE[kind] || SHARE.collection;
    return brand((set[lang] || (REGIONAL[lang] && lx(set.en, lang)) || set.en).replace("{link}", link));
  }
  function waLink(text) { return `https://wa.me/?text=${encodeURIComponent(text)}`; }
  function openWhatsApp(text) { window.open(waLink(brand(text)), "_blank", "noopener"); }

  /// Shares an image to WhatsApp (or any app) where the phone allows it; otherwise downloads it
  /// and opens WhatsApp with the text, so the person can attach the saved picture.
  async function shareImage(blob, filename, text) {
    filename = brand(filename); text = brand(text);
    const file = new File([blob], filename, { type: blob.type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], text }); return "shared"; }
      catch (e) { if (e && e.name === "AbortError") return "cancelled"; }
    }
    download(blob, filename);
    toast(tr("Picture saved. Attach it in WhatsApp from your gallery.", "फ़ोटो सेव हो गई। WhatsApp में गैलरी से लगाइए।"), 4500);
    setTimeout(() => openWhatsApp(text), 600);
    return "downloaded";
  }

  function download(blob, filename) {
    filename = brand(filename);
    const url = URL.createObjectURL(blob);
    const a = el("a", { href: url, download: filename });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast(tr("Copied", "कॉपी हो गया")); }
    catch { prompt(tr("Copy this:", "इसे कॉपी करें:"), text); }
  }

  // ---------- images ----------
  /// Shrinks a photo in the browser (also removes location data, since it's redrawn).
  /// Makes a phone photo small enough to send (and strips GPS data on the way). Works for photos with no file type
  /// (Google Photos, cloud drives often send none) and very large ones (createImageBitmap decodes them smaller,
  /// which low-memory phones need). HEIC photos only open where the browser can read them (iPhones convert them).
  async function shrinkImage(file, maxSide = 1400, quality = 0.85) {
    const bad = () => new Error(/heic|heif/i.test(file?.type || file?.name || "")
      ? tr("This phone can't open HEIC photos here. Pick a JPG, or take a screenshot of the photo and pick that.", "यह फ़ोन यहाँ HEIC फ़ोटो नहीं खोल पाता। JPG चुनें, या फ़ोटो का स्क्रीनशॉट लेकर वह चुनें।")
      : tr("That photo couldn't be opened. Try another.", "यह फ़ोटो नहीं खुली। दूसरी आज़माइए।"));
    if (!file || (file.type && !/^image\//.test(file.type))) throw new Error(tr("Please choose a photo.", "कृपया फ़ोटो चुनें।"));
    let src = null, w = 0, h = 0, url = "";
    try {
      if (window.createImageBitmap) { src = await createImageBitmap(file); w = src.width; h = src.height; }
    } catch { src = null; }
    if (!src) {
      url = URL.createObjectURL(file);
      src = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(bad()); i.src = url; });
      w = src.naturalWidth; h = src.naturalHeight;
    }
    try {
      if (!w || !h) throw bad();
      const s = Math.min(1, maxSide / Math.max(w, h));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
      c.getContext("2d").drawImage(src, 0, 0, c.width, c.height);
      const out = c.toDataURL("image/jpeg", quality);
      if (!/^data:image\/jpeg/.test(out)) throw bad();
      return out;
    } finally { if (url) URL.revokeObjectURL(url); if (src?.close) src.close(); }
  }

  /// One way to take photos from a file input, for every product: shows it's reading (so nobody taps twice), ignores a
  /// cancelled picker, keeps only the latest pick if two overlap, and clears the input afterwards so the same photo
  /// can be picked again. onPhoto(dataUrl, file) gets each photo (several when the input allows it).
  function photoInput(input, onPhoto, { maxSide = 1280, quality = 0.86, max = 24 } = {}) {
    let turn = 0;
    input.addEventListener("change", async () => {
      const files = [...(input.files || [])].slice(0, input.multiple ? max : 1);
      if (!files.length) return; // the picker was closed without a photo: keep what was there
      const mine = ++turn, box = input.closest("label") || input.parentElement;
      box?.classList.add("ph-busy"); box?.setAttribute("aria-busy", "true");
      try {
        for (const f of files) {
          let data;
          try { data = await shrinkImage(f, maxSide, quality); } catch (e) { toast(e.message, 5000); continue; }
          if (mine !== turn) return; // a newer pick replaced this one
          await onPhoto(data, f);
        }
      } finally {
        if (mine === turn) { box?.classList.remove("ph-busy"); box?.removeAttribute("aria-busy"); }
        input.value = ""; // the same photo can be picked again
      }
    });
    return input;
  }

  /// Photos picked on a page survive the page being reloaded (Android often unloads the page while the gallery is
  /// open). Kept for this tab only, never sent anywhere.
  const keepPics = {
    get(key) { try { return JSON.parse(sessionStorage.getItem(`sm-pics:${key}`) || "null"); } catch { return null; } },
    set(key, v) { try { if (v == null) sessionStorage.removeItem(`sm-pics:${key}`); else sessionStorage.setItem(`sm-pics:${key}`, JSON.stringify(v)); } catch { /* full: the photos just aren't kept */ } },
  };
  function loadImage(src) {
    return new Promise((resolve, reject) => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => resolve(i); i.onerror = reject; i.src = src; });
  }

  // ---------- dates ----------
  function formatDate(iso, lang = "en", opts = {}) {
    if (!iso) return "";
    const d = new Date(`${iso}T12:00:00`);
    if (isNaN(d)) return "";
    const locale = ({ hi: "hi-IN", mr: "mr-IN", bn: "bn-IN", ta: "ta-IN" })[lang] || "en-IN";
    return d.toLocaleDateString(locale, { weekday: opts.weekday === false ? undefined : "long", day: "numeric", month: "long", year: "numeric" });
  }
  function formatTime(t, lang = "en") {
    if (!/^\d{2}:\d{2}$/.test(t || "")) return "";
    const [h, m] = t.split(":").map(Number);
    const d = new Date(2000, 0, 1, h, m);
    return d.toLocaleTimeString(({ hi: "hi-IN", mr: "mr-IN", bn: "bn-IN", ta: "ta-IN" })[lang] || "en-IN", { hour: "numeric", minute: "2-digit" });
  }

  // ---------- credits & payments (Razorpay pop-up; Dodo Payments or Creem hosted checkout as fallback) ----------
  const PKEY = "ink-wedding-pass";
  const getPass = () => localStorage.getItem(PKEY) || "";
  const setPass = (p) => p && put(localStorage, PKEY, p);

  async function credits() {
    const pass = getPass();
    if (!pass) return { create: 0, studio: 0 };
    try { return await api(`pass?pass=${encodeURIComponent(pass)}`); } catch { return { create: 0, studio: 0, error: true }; }
  }

  /// The line shown under pay buttons. Razorpay and Dodo offer UPI in India; Creem is cards only.
  function payNote(cfg) {
    if (cfg.paymentProvider === "razorpay") return tr("Secure payment by UPI, card, netbanking or wallet, through Razorpay.", "Razorpay से UPI, कार्ड, नेटबैंकिंग या वॉलेट द्वारा सुरक्षित पेमेंट।");
    return cfg.paymentProvider === "dodo"
      ? tr("Secure payment by UPI or card. You'll come straight back here after paying.", "UPI या कार्ड से सुरक्षित पेमेंट। पेमेंट के बाद आप सीधे यहीं लौट आएँगे।")
      : tr("Secure card payment. You'll come straight back here after paying.", "कार्ड से सुरक्षित पेमेंट। पेमेंट के बाद आप सीधे यहीं लौट आएँगे।");
  }

  /// Sends the buyer to the payment page. They come back to this page with ?ink_order=...,
  /// and finishPurchase() below asks our server to confirm the payment with the provider.
  async function buy(sku, extra = {}) {
    const cfg = await config();
    if (!cfg.features.payments) throw new Error(tr("Payments open very soon. Nothing has been charged.", "पेमेंट बहुत जल्द शुरू होगा। कोई पैसा नहीं कटा।"));
    if (cfg.sellable && !cfg.sellable.includes(sku)) throw new Error(tr("This pack isn't on sale yet. Nothing has been charged.", "यह पैक अभी उपलब्ध नहीं है। कोई पैसा नहीं कटा।"));
    track("wedding_checkout_start", { sku });
    const q = new URLSearchParams(location.search);
    q.delete("ink_order"); q.delete("ink_cancel");
    const back = extra.back || location.pathname + (q.toString() ? `?${q}` : "") + location.hash;
    // Share and earn: a friend's code remembered from a link is tried on every purchase (the server ignores it where
    // it doesn't apply), and the buyer's own credit is used when nothing else lowers the price.
    const mine = myShare(), friend = rememberedCode();
    const share = "code" in extra || extra.credit ? {} : { ...(friend && friend !== mine?.code ? { code: friend, autoCode: true } : {}), ...(mine ? { reward: { code: mine.code, key: mine.key } } : {}) };
    // Film credit (server filmcredit.js): what they bought here counts toward a Shaadi Movie film. The proof is the
    // private thing they already hold (the pass, the website's edit key, the invite's key), remembered on this phone.
    if (extra.slug && extra.key) addFcProof({ kind: "site", id: extra.slug, key: extra.key });
    if (sku === "movie_invite" && extra.movie && extra.key) addFcProof({ kind: "film", id: extra.movie, key: extra.key });
    const order = await api("order", { body: { sku, pass: getPass(), fc: fcProofs(), ...share, ...extra, back, ads: ads.payload() } });
    if (order.filmCredit) toast(tr(`₹${order.filmCredit} you paid before comes off this film.`, `पहले दिए ₹${order.filmCredit} इस फ़िल्म में से कम हो गए।`), 5000);
    if (order.rewardUsed) toast(tr(`₹${order.rewardUsed} of your share credit is used on this.`, `इस पर आपके शेयर क्रेडिट के ₹${order.rewardUsed} लग गए।`), 5000);
    else if (order.shared && order.was > order.amount) toast(tr(`Your friend's code: ₹${order.was - order.amount} off.`, `आपके दोस्त का कोड: ₹${order.was - order.amount} की छूट।`), 5000);
    ads.event("InitiateCheckout", { content_name: sku, content_ids: [sku], content_type: "product", num_items: 1, currency: "INR", value: Number(order.amount || (cfg.prices[sku] || {}).rupees) || undefined }, order.orderId);
    if (order.pass) setPass(order.pass); // saved before paying, so a webhook top-up still lands here
    put(sessionStorage, RKEY, JSON.stringify({ orderId: order.orderId, sku }));
    if (order.razorpay) return payInPage(order, back).catch((e) => {
      if (e.cancelled && !FILM_SKU.test(sku)) setTimeout(() => askWhy(sku), 500); // films ask after their own exit offer (movie.js)
      throw e;
    });
    location.assign(order.checkoutUrl);
    return new Promise(() => {}); // the page is leaving for the payment page
  }

  /// They closed the payment window without paying: one question, one tap, asked once per phone. Only the chosen label
  /// is counted (never words of their own), and closing it or "No thanks" is always fine. Nobody is asked who turned
  /// analytics off, because the answer would go nowhere.
  const FILM_SKU = /^movie_(30s|45s|1|2|3|invite)$/, WHYKEY = "sm-why-asked";
  const WHY = [
    ["price", "It costs too much", "कीमत ज़्यादा है"],
    ["result", "Not sure how it will turn out", "पता नहीं कैसा बनेगा"],
    ["ask_family", "I want to ask my partner or family first", "पहले पार्टनर या परिवार से पूछना है"],
    ["payment", "I couldn't pay the way I wanted", "जैसे पेमेंट करना था, वैसे नहीं हो पाया"],
    ["looking", "Just looking for now", "अभी बस देख रहे हैं"],
  ];
  function askWhy(sku, more = {}) {
    if (!SM || !adsOn() || document.querySelector(".why-list, .exit-sheet, .pay-cover")) return false;
    try { if (localStorage.getItem(WHYKEY)) return false; localStorage.setItem(WHYKEY, String(Date.now())); } catch { return false; }
    const about = { sku, ...more };
    const s = sheet(tr("What stopped you?", "किस वजह से रुके?"),
      el("p", { class: "small" }, tr("One tap helps us make this better. Nothing was charged.", "एक टैप से हमें इसे बेहतर बनाने में मदद मिलती है। कोई पैसा नहीं कटा।")),
      el("div", { class: "why-list" }, WHY.map(([reason, en, hi]) => el("button", { type: "button", class: "btn ghost block", onclick: () => {
        track("not_bought_reason", { reason, ...about });
        s.close(); toast(tr("Thank you, that helps.", "धन्यवाद, इससे मदद मिलेगी।"));
      } }, tr(en, hi)))),
      el("button", { type: "button", class: "linkbtn why-skip", onclick: () => s.close() }, tr("No thanks", "रहने दें")));
    track("not_bought_asked", about);
    return true;
  }

  let rzpScript = null;
  function loadRazorpay() {
    if (window.Razorpay) return Promise.resolve();
    rzpScript ||= new Promise((resolve, reject) => {
      const t = document.createElement("script");
      t.src = "https://checkout.razorpay.com/v1/checkout.js";
      t.async = true;
      t.onload = () => resolve();
      t.onerror = () => { rzpScript = null; t.remove(); reject(new Error(tr("The payment window couldn't load. Check your internet and try again. Nothing was charged.", "पेमेंट विंडो नहीं खुल पाई। इंटरनेट देखकर फिर कोशिश करें। कोई पैसा नहीं कटा।"))); };
      document.head.append(t);
    });
    return rzpScript;
  }

  /// Razorpay opens as a pop-up on this page. After paying, our server checks Razorpay's signature and asks
  /// Razorpay's API before anything unlocks; then the page goes to `back` with ?ink_order=..., and
  /// finishPurchase() shows the result exactly as it does for the hosted checkout.
  async function payInPage(order, back) {
    await loadRazorpay();
    const rz = order.razorpay;
    const target = new URL(back, location.href);
    target.searchParams.set("ink_order", order.orderId);
    return new Promise((resolve, reject) => {
      let failed = "";
      const checkout = new window.Razorpay({
        key: rz.key, // public key id; the secret never reaches the browser
        order_id: rz.order_id,
        amount: rz.amount,
        currency: rz.currency,
        name: rz.name,
        description: rz.description,
        prefill: rz.prefill || {},
        theme: { color: "#86202F" },
        // UPI first (most of our buyers pay by UPI); the other ways stay below it.
        config: { display: { blocks: { upi: { name: tr("Pay by UPI", "UPI से पेमेंट"), instruments: [{ method: "upi" }] } }, sequence: ["block.upi"], preferences: { show_default_blocks: true } } },
        handler: async (r) => {
          const box = payCover(order.orderId, tr("Payment received. Confirming it with Razorpay…", "पेमेंट मिल गया। Razorpay से पक्का कर रहे हैं…"));
          try { sessionStorage.setItem(PAID_SEEN, order.orderId); } catch {}
          try {
            await api("verify", { quiet: true, body: { orderId: order.orderId, razorpay_order_id: r.razorpay_order_id, razorpay_payment_id: r.razorpay_payment_id, razorpay_signature: r.razorpay_signature } });
          } catch (e) {
            if (e.status === 400) { box.remove(); reject(new Error(tr("This payment couldn't be verified, so nothing was unlocked. If money was taken, write to us and we'll sort it out.", "यह पेमेंट पक्का नहीं हो पाया, इसलिए कुछ नहीं खुला। अगर पैसा कटा है तो हमें लिखें, हम ठीक कर देंगे।"))); return; }
            // Anything else (still confirming, network): the next page keeps checking with the server.
          }
          location.assign(target.pathname + target.search + target.hash); // finishPurchase() there shows the result
        },
        modal: {
          ondismiss: async () => {
            // They may have paid in their UPI app before the window closed: ask Razorpay (through our server) first, so
            // nobody who paid is told they didn't, or pays again.
            const r = await Promise.race([api("verify", { quiet: true, body: { orderId: order.orderId } }).catch(() => null), new Promise((ok) => setTimeout(ok, 6000))]);
            if (r?.ok) { put(sessionStorage, PAID_SEEN, order.orderId); return location.assign(target.pathname + target.search + target.hash); }
            if (r?.trying) return reject(new Error(tr("Your payment isn't confirmed yet. If you approved it in your UPI app, don't pay again: wait a minute and refresh this page. If you didn't, you can try again.", "आपका पेमेंट अभी पक्का नहीं हुआ है। अगर आपने UPI ऐप में मंज़ूर कर दिया है तो दोबारा पेमेंट न करें: एक मिनट रुककर यह पेज रिफ़्रेश करें। अगर नहीं किया, तो फिर से कोशिश कर सकते हैं।")));
            reject(Object.assign(new Error(failed || tr("Payment cancelled. Nothing was charged.", "पेमेंट रद्द। कोई पैसा नहीं कटा।")), { cancelled: !failed }));
          },
        },
      });
      // A failed attempt keeps the pop-up open so the buyer can try another way; we show why if they close it.
      checkout.on("payment.failed", (r) => {
        const why = String(r?.error?.description || "").replace(/[.\s]+$/, "");
        failed = tr(`The payment didn't go through${why ? `: ${why}` : ""}. Nothing was charged. Please try again.`, `पेमेंट नहीं हुआ${why ? `: ${why}` : ""}। कोई पैसा नहीं कटा। कृपया फिर से कोशिश करें।`);
        track("wedding_payment_failed", { reason: r?.error?.reason || "" });
      });
      checkout.open();
    });
  }

  // One cover for the whole wait after paying (the pop-up's check, then this page's), so it reads as one step.
  const PAID_SEEN = "ink-paid-seen";
  function payCover(orderId, title) {
    const panel = waitPanel({ title, about: 8, slow: 25, help: 50, what: "Payment", ref: orderId, note: tr("Please keep this page open.", "कृपया यह पेज खुला रखें।") });
    const box = el("div", { class: "pay-cover" }, el("div", { class: "pay-cover-in" }, el("div", { class: "pay-cover-ok", "aria-hidden": "true" }, "🔒"), panel));
    document.body.append(box);
    return box;
  }
  const RKEY = "ink-wedding-checkout";
  const MKEY = "ink-wedding-paid-msg";
  const RMKEY = "ink-wedding-ask-mail";

  /// Paid, but Razorpay gave us no email (it doesn't always ask): an optional box, after paying, so the receipt and
  /// the link to what they bought can still reach them. Skipping it changes nothing: everything stays on this page.
  function askReceiptMail({ id, p }, done) {
    const video = p === "make";
    let saved = ""; try { saved = localStorage.getItem(MAILK) || ""; } catch {}
    const input = el("input", { type: "email", inputmode: "email", autocomplete: "email", autocapitalize: "none", autocorrect: "off", spellcheck: "false", enterkeyhint: "send", placeholder: "you@gmail.com", value: saved, required: true });
    const err = el("p", { class: "small rm-err", role: "alert" });
    const send = el("button", { type: "submit", class: "btn block" }, tr("Send it to me", "मुझे भेज दें"));
    const form = el("form", { class: "rm-form", novalidate: true },
      done ? el("p", { class: "rm-ok" }, "✓ ", done) : "",
      el("p", {}, video
        ? tr("Optional. We'll email your receipt and the link to your video, so you can open it again from any phone.", "चाहें तो। हम आपकी रसीद और आपके वीडियो का लिंक ईमेल कर देंगे, ताकि आप उसे किसी भी फ़ोन से फिर खोल सकें।")
        : tr("Optional. We'll email your receipt and the link to your order page, so you can download your photos again from any phone.", "चाहें तो। हम आपकी रसीद और आपके ऑर्डर पेज का लिंक ईमेल कर देंगे, ताकि आप अपनी फ़ोटो किसी भी फ़ोन से फिर डाउनलोड कर सकें।")),
      el("label", { class: "pay-mail" }, el("span", {}, tr("Your email", "आपका ईमेल")), input), err, send,
      el("button", { type: "button", class: "btn ghost block", onclick: () => { track("receipt_email_skip", { product: p || "" }); s.close(); } }, tr("No thanks", "रहने दें")),
      el("p", { class: "small" }, tr("Only for this order. No marketing emails.", "सिर्फ़ इस ऑर्डर के लिए। कोई प्रचार वाले ईमेल नहीं।")));
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const v = input.value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(v)) { err.textContent = tr("Please check the email address.", "कृपया ईमेल पता जाँच लें।"); input.focus(); return; }
      err.textContent = "";
      busy(send, true, tr("Sending…", "भेज रहे हैं…"));
      try {
        await api("verify", { quiet: true, body: { orderId: id, email: v } });
        try { localStorage.setItem(MAILK, v); } catch {}
        track("receipt_email_saved", { product: p || "" });
        s.close();
        toast(tr("Sent! Check your inbox, and the spam folder if you don't see it.", "भेज दिया! अपना इनबॉक्स देखें, और न दिखे तो स्पैम फ़ोल्डर भी।"), 6000);
      } catch (x) {
        busy(send, false);
        if (x.status === 409) { s.close(); return; } // it already has an address: nothing to do
        err.textContent = x.status === 400 ? tr("Please check the email address.", "कृपया ईमेल पता जाँच लें।") : x.message;
      }
    });
    const s = sheet(tr("Where should we send your receipt?", "आपकी रसीद कहाँ भेजें?"), form);
    s.box.classList.add("rm-sheet");
    track("receipt_email_shown", { product: p || "" });
  }

  /// Runs on every page load. If we just came back from the payment page, confirm the payment
  /// with our server (which asks the provider), then reload so the page shows what was unlocked.
  async function finishPurchase() {
    const msg = sessionStorage.getItem(MKEY);
    let ask = null; try { ask = JSON.parse(sessionStorage.getItem(RMKEY) || "null"); sessionStorage.removeItem(RMKEY); } catch {}
    if (msg) sessionStorage.removeItem(MKEY);
    if (ask?.id) setTimeout(() => askReceiptMail(ask, msg), 300); // the box says "payment confirmed" itself, so no toast over it
    else if (msg) setTimeout(() => toast(msg, 5000), 300);
    const q = new URLSearchParams(location.search);
    const orderId = q.get("ink_order");
    const cancelled = q.has("ink_cancel");
    if (!orderId && !cancelled) return null;
    q.delete("ink_order"); q.delete("ink_cancel");
    history.replaceState(null, "", location.pathname + (q.toString() ? `?${q}` : "") + location.hash);
    if (!orderId) { sessionStorage.removeItem(RKEY); toast(tr("Payment cancelled. Nothing was charged.", "पेमेंट रद्द। कोई पैसा नहीं कटा।"), 4500); return null; }
    let seen = false; try { seen = sessionStorage.getItem(PAID_SEEN) === orderId; sessionStorage.removeItem(PAID_SEEN); } catch {}
    const box = payCover(orderId, seen ? tr("Payment received. Unlocking what you bought…", "पेमेंट मिल गया। आपकी ख़रीद खोल रहे हैं…") : tr("Confirming your payment…", "आपका पेमेंट पक्का किया जा रहा है…"));
    for (let i = 0; i < 25; i++) {
      try {
        const r = await api("verify", { quiet: true, body: { orderId } });
        if (r.ok) {
          sessionStorage.removeItem(RKEY);
          if (r.askEmail) { try { sessionStorage.setItem(RMKEY, JSON.stringify({ id: orderId, p: r.product })); } catch {} }
          track("wedding_purchase", { product: r.product });
          ads.event("Purchase", { value: r.value, currency: r.currency || "INR", content_name: r.sku, content_ids: [r.sku], content_type: "product", num_items: 1 }, orderId);
          put(sessionStorage, MKEY, tr("Payment confirmed. Thank you!", "पेमेंट पक्का हो गया। धन्यवाद!"));
          setTimeout(() => location.reload(), pixelOn || adsOn() ? 1500 : 0); // give the ads event a moment to leave
          return r;
        }
      } catch (e) {
        if (e.status === 402 || e.status === 404) {
          box.remove();
          toast(tr("This payment didn't go through, so nothing was charged or unlocked. Please try again.", "यह पेमेंट नहीं हुआ, इसलिए कुछ नहीं कटा और कुछ नहीं खुला। कृपया फिर से कोशिश करें।"), 7000);
          return null;
        }
      }
      await new Promise((res) => setTimeout(res, i < 5 ? 2000 : 4000));
    }
    box.querySelector(".wait").fail(tr("Your payment is still being confirmed. If money was taken, it unlocks on its own in a few minutes: refresh this page then. Nothing is lost.", "आपका पेमेंट अभी पक्का हो रहा है। अगर पैसा कटा है तो कुछ मिनटों में अपने आप खुल जाएगा: तब यह पेज रिफ़्रेश करें। कुछ भी खोया नहीं है।"));
    box.querySelector(".pay-cover-in").append(el("button", { type: "button", class: "btn ghost block", onclick: () => box.remove() }, tr("Close", "बंद करें")));
    return null;
  }

  // ---------- film credit (api/wedding/credit.js) ----------
  const FC_KEY = "sm-fc";
  function fcList() { try { const l = JSON.parse(localStorage.getItem(FC_KEY) || "[]"); return Array.isArray(l) ? l : []; } catch { return []; } }
  function addFcProof(p) {
    if (!p?.kind || !p.id) return;
    try { localStorage.setItem(FC_KEY, JSON.stringify([p, ...fcList().filter((x) => !(x.kind === p.kind && x.id === p.id))].slice(0, 6))); } catch {}
  }
  function fcProofs() { const pass = getPass(); return [...(pass ? [{ kind: "pass", id: pass }] : []), ...fcList()].slice(0, 8); }
  /// What this phone's earlier purchases take off a film: { rupees, items, days, floor, invitePct }.
  async function filmCredit(extra = {}) {
    try { return await api("credit", { body: { fc: fcProofs(), ...extra } }); } catch { return { rupees: 0, items: [] }; }
  }
  /// The line on product pages (Shaadi Movie only): what they pay counts toward a film.
  function fcNote(half = false) {
    return half
      ? tr("Half of what you pay for the invite counts toward a Shaadi Movie film ordered within 60 days.", "निमंत्रण के लिए दिए पैसों का आधा, 60 दिन में ऑर्डर की गई Shaadi Movie फ़िल्म में गिना जाता है।")
      : tr("What you pay here counts toward a Shaadi Movie film ordered within 60 days.", "यहाँ जो देंगे, वह 60 दिन में ऑर्डर की गई Shaadi Movie फ़िल्म में गिना जाएगा।");
  }

  /// Shaadi Movie only: after someone buys a smaller product (portraits, cards, a website upgrade), offer the film.
  /// Shows what they've already paid that comes off it (server filmcredit.js), never a made-up discount.
  function filmUpsell(where, o = {}) {
    if (!SM) return null;
    const credit = el("p", { class: "small fup-cr" });
    const v = el("video", { loop: true, playsinline: true, preload: "metadata", poster: "/movie/samples/style-royal.webp", src: "/movie/samples/style-royal.mp4", "aria-hidden": "true" });
    v.muted = true; v.autoplay = true; v.play?.().catch(() => {});
    const box = el("div", { class: "fup" }, v,
      el("div", { class: "fup-t" },
        el("b", {}, o.title || tr("Now make your love-story film", "अब अपनी प्रेम कहानी की फ़िल्म बनाइए")),
        el("p", { class: "small" }, o.text || tr("You two as a 3D animated film, from 2 photos. See yourselves in it free before you pay anything.", "आप दोनों, 3D एनिमेटेड फ़िल्म में, 2 फ़ोटो से। पैसे देने से पहले मुफ़्त में देखिए।")),
        credit,
        el("a", { class: "btn block", href: `/?utm_source=sm&utm_medium=upsell&utm_campaign=${encodeURIComponent(where)}`, onclick: () => { track("upsell_film_tap", { where }); tally("fup_tap"); } }, tr("Make our film →", "हमारी फ़िल्म बनाइए →"))));
    if (!o.quiet) { track("upsell_film_shown", { where }); tally("fup_shown"); }
    filmCredit().then((r) => {
      if (!(r.rupees > 0)) { credit.textContent = tr("From ₹1,599. What you paid here comes off it.", "₹1,599 से। यहाँ दिए पैसे उसमें से कम होंगे।"); return; }
      const until = (r.items || []).map((x) => x.until).filter(Boolean).sort((a, b) => a - b)[0];
      const d = until ? new Date(until).toLocaleDateString(uiLang() === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "short" }) : "";
      credit.textContent = d ? tr(`₹${r.rupees} you've paid comes off your film if you order by ${d}.`, `आपके दिए ₹${r.rupees} फ़िल्म में से कम होंगे, अगर ${d} तक ऑर्डर करें।`)
        : tr(`₹${r.rupees} you've paid comes off your film.`, `आपके दिए ₹${r.rupees} फ़िल्म में से कम होंगे।`);
    });
    return box;
  }

  /// Shaadi Movie only: every product page offers the one product that goes with it (shown before buying too).
  /// The page is found from its address; a page can place the box with <div data-xsell></div>, otherwise it goes at
  /// the end of <main>. Prices here are the real ones from the price list.
  const XSELL = {
    film: { img: "/movie/samples/style-royal.webp", vid: "/movie/samples/style-royal.mp4", href: "/",
      t: ["Make your love-story film", "अपनी प्रेम कहानी की फ़िल्म बनाइए"], p: ["From ₹1,599 · see yourselves free first", "₹1,599 से · पहले मुफ़्त में देखिए"] },
    invite: { img: "/movie/samples/tclip-royal.webp", vid: "/movie/samples/tclip-royal.mp4", href: "/?p=invite",
      t: ["Make it a 20-second video invite", "इसे 20 सेकंड का वीडियो न्योता बनाइए"], p: ["You two, animated, for WhatsApp · ₹999", "आप दोनों, एनिमेटेड, WhatsApp के लिए · ₹999"] },
    cards: { img: "/movie/home/card-1.webp", href: "/cards/",
      t: ["Put it on an invitation card", "इसे निमंत्रण कार्ड पर लगाइए"], p: ["Invites, Haldi, Mehendi for WhatsApp · free", "न्योता, हल्दी, मेहंदी, WhatsApp के लिए · मुफ़्त"] },
    prewedding: { img: "/movie/home/pw-hills.webp", href: "/prewedding/",
      t: ["Add a pre-wedding shoot", "प्री-वेडिंग शूट भी बनाइए"], p: ["You two in 6 places, no shoot · ₹199", "आप दोनों 6 जगहों पर, बिना शूट · ₹199"] },
    reel: { img: "/movie/samples/mk-reel.webp", vid: "/movie/samples/mk-reel.mp4", href: "/outfit-reel/",
      t: ["Make an outfit-change reel", "आउटफ़िट बदलने वाली रील बनाइए"], p: ["Haldi to reception on the beat · ₹499", "हल्दी से रिसेप्शन तक, बीट पर · ₹499"] },
    stickers: { img: "/movie/home/ap-stickers.webp", href: "/stickers/",
      t: ["Make WhatsApp stickers of you two", "आप दोनों के WhatsApp स्टिकर बनाइए"], p: ["12 stickers for the wedding group · ₹149", "शादी वाले ग्रुप के लिए 12 स्टिकर · ₹149"] },
    clip: { img: "/movie/samples/mk-clip.webp", vid: "/movie/samples/mk-clip.mp4", href: "/moving-photo/",
      t: ["Make this photo move", "इस फ़ोटो को चलाइए"], p: ["Flower shower, 360° freeze, fireworks · ₹199", "फूलों की बारिश, 360° फ़्रीज़, आतिशबाज़ी · ₹199"] },
    comic: { img: "/movie/home/ap-comic.webp", href: "/comic/",
      t: ["Tell your love story as a comic", "अपनी प्रेम कहानी कॉमिक में"], p: ["Starring you two, in English or Hindi · ₹149", "आप दोनों के साथ, अंग्रेज़ी या हिंदी में · ₹149"] },
    tape: { img: "/movie/samples/mk-tape.webp", vid: "/movie/samples/mk-tape.mp4", href: "/tape/",
      t: ["Make a 90s Shaadi Tape", "90s शादी टेप बनाइए"], p: ["You two on an old camcorder tape · ₹599", "पुराने कैमकॉर्डर टेप पर आप दोनों · ₹599"] },
  };
  const XSELL_FOR = { "/portraits/": "film", "/prewedding/": "invite", "/background/": "cards", "/invite-photo/": "invite", "/cards/": "invite", "/website/": "prewedding",
    "/outfits/": "reel", "/styles/": "stickers", "/angles/": "clip", "/photo-fix/": "clip", "/stickers/": "comic", "/comic/": "film", "/tape/": "film", "/moving-photo/": "tape", "/outfit-reel/": "invite" };
  function crossSell() {
    if (!SM) return;
    const page = location.pathname.replace(/^\/movie/, "").replace(/index\.html$/, "");
    const key = XSELL_FOR[page], x = XSELL[key];
    if (!x || document.querySelector(".xsell")) return;
    const where = page.replace(/\//g, "") || "home";
    const media = x.vid ? el("video", { loop: true, playsinline: true, preload: "none", poster: x.img, "data-src": x.vid, "aria-hidden": "true" }) : el("img", { src: x.img, alt: "", loading: "lazy" });
    const a = el("a", { class: "xsell", href: `${x.href}${x.href.includes("?") ? "&" : "?"}utm_source=sm&utm_medium=xsell&utm_campaign=${where}`,
      onclick: () => { track("xsell_tap", { from: where, to: key }); tally("xs_tap"); } },
      media, el("span", { class: "xsell-t" }, el("small", {}, tr("Goes well with this", "इसके साथ ख़ूब जमता है")), el("b", {}, tr(...x.t)), el("span", {}, tr(...x.p))), el("span", { class: "xsell-go", "aria-hidden": "true" }, "→"));
    const slot = document.querySelector("[data-xsell]");
    if (slot) slot.replaceWith(a); else { a.classList.add("xsell-end"); (document.querySelector("main") || document.body).append(a); }
    if (x.vid && "IntersectionObserver" in window) new IntersectionObserver((es) => es.forEach((e) => {
      const v = e.target; if (e.isIntersecting) { if (!v.getAttribute("src")) v.src = v.dataset.src; v.muted = true; v.play().catch(() => {}); } else v.pause();
    }), { threshold: 0.3 }).observe(media);
    track("xsell_shown", { from: where, to: key }); tally("xs_shown");
  }
  if (SM) { if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", crossSell); else setTimeout(crossSell, 0); }

  /// Bottom sheet with the packs for one product. Resolves with the verify result after a real payment.
  // Shaadi Movie photo packs: pictures fanned out (more photos, more pictures), how many photos, what that is
  // enough for, the price per photo and the real saving against the smallest pack. Cards pop in one by one.
  // One picture per photo in the pack (3, 6, 10), and 12 for the big pack, which can't fit 25.
  const PACK_PICS = ["pt-royal", "pw-hills", "ap-outfit-1", "x-sty-tanjore", "pt-couple", "x-pw-lake", "x-out-lehenga", "x-stk-chibi", "x-pt-festive", "x-comic-story", "x-sty-madhubani", "bg2-palace"].map((f) => `/movie/home/${f}.webp`);
  const PACK_FOR = {
    3: ["3 portraits, or 1 sticker pack", "3 पोर्ट्रेट, या 1 स्टिकर पैक"],
    6: ["A full pre-wedding shoot (6 places)", "पूरा प्री-वेडिंग शूट (6 जगहें)"],
    10: ["A pre-wedding shoot + 4 portraits", "प्री-वेडिंग शूट + 4 पोर्ट्रेट"],
    25: ["Try everything: shoot, stickers, comic, outfits and more", "सब आज़माइए: शूट, स्टिकर, कॉमिक, कपड़े और भी"],
  };
  // fit(credits): what this pack makes for the page they came from ("All 6 scenes + 4 spare"); base: ₹ per photo
  // the "Save %" is measured against (the smallest multi-photo pack, so the ₹70 trial doesn't inflate it).
  function photoPacks(packs, cfg, status, buyIt, s0, o = {}) {
    const list = Object.entries(cfg.prices).filter(([, p]) => p.product === "studio" && (p.credits || 1) > 1 && (SM || !p.smOnly));
    const base = o.base || Math.max(...list.map(([, p]) => p.rupees / p.credits).concat(0)) || packs[0][1].rupees / (packs[0][1].credits || 1);
    return el("div", { class: `ppk-list${o.grid ? " ppk-grid" : ""}${o.big ? " ppk-main" : ""}` }, packs.map(([id, p], i) => {
      const per = p.rupees / (p.credits || 1), save = p.credits > 1 ? Math.round((1 - per / base) * 100) : 0;
      const n = Math.min(PACK_PICS.length, p.credits || 1), w = o.grid ? 64 : 52, step = n > 1 ? Math.min(13, w / (n - 1)) : 0, tilt = n > 1 ? Math.min(8, 44 / (n - 1)) : 0;
      const tag = p.credits === 1 ? tr("Trial", "ट्रायल") : p.credits === 25 ? tr("Best value", "सबसे किफ़ायती") : "";
      const fit = o.fit ? o.fit(p.credits || 1) : PACK_FOR[p.credits] ? tr(...PACK_FOR[p.credits]) : "";
      return el("button", {
        type: "button", class: `ppk${p.credits === 25 ? " best" : ""}${o.big ? " big" : ""}`, style: `--i:${(o.i0 || 0) + i}`,
        disabled: !cfg.features.payments || (cfg.sellable && !cfg.sellable.includes(id)),
        onclick: async (e) => {
          const btn = e.currentTarget, sheetBox = btn.closest(".sheet");
          if (sheetBox?.classList.contains("paying")) return;
          status.replaceChildren();
          btn.classList.add("on", "loading");
          sheetBox?.classList.add("paying");
          btn.append(el("span", { class: "ppk-wait", role: "status" }, el("span", { class: "ppk-dots", "aria-hidden": "true" }, el("i"), el("i"), el("i")), "🔒 ", tr("Opening secure payment", "सुरक्षित पेमेंट खुल रहा है")));
          try { const r = await buyIt(id); s0.done(r); }
          catch (err) { btn.classList.remove("on"); status.replaceChildren(el("div", { class: `notice${err.cancelled ? "" : " bad"}` }, err.message)); }
          finally { btn.classList.remove("loading"); sheetBox?.classList.remove("paying"); btn.querySelector(".ppk-wait")?.remove(); }
        },
      },
      tag ? el("i", { class: "ppk-tag" }, tag) : null,
      el("span", { class: "ppk-fan", "aria-hidden": "true", style: `--step:${step}px;--tilt:${tilt}deg` }, PACK_PICS.slice(0, n).map((src, k) => el("img", { src, alt: "", width: 40, height: 54, decoding: "async", style: `--k:${k - (n - 1) / 2}` }))),
      el("span", { class: "ppk-mid" },
        el("strong", {}, p.credits === 1 ? tr("1 photo", "1 फ़ोटो") : `${p.credits} ${tr("photos", "फ़ोटो")}`),
        fit ? el("span", {}, fit) : null),
      el("span", { class: "ppk-price" },
        el("b", {}, `₹${p.rupees}`),
        el("small", {}, `₹${Math.round(per)}/${tr("photo", "फ़ोटो")}`),
        save > 0 ? el("em", {}, tr(`Save ${save}%`, `${save}% बचत`)) : null));
    }));
  }

  /// How paying works, said before they tap a price: delivery first, then Razorpay. Razorpay opens as a secure
  /// window on this same page (payInPage), so nobody is surprised by it or wonders where to come back to.
  /// "Email for your receipt": remembered on this phone, sent with the order (and pre-filled in Razorpay).
  const MAILK = "sm-email";
  function emailField() {
    let saved = ""; try { saved = localStorage.getItem(MAILK) || ""; } catch {}
    const input = el("input", { type: "email", inputmode: "email", autocomplete: "email", autocapitalize: "none", placeholder: "you@gmail.com", value: saved, class: "pay-mail-in" });
    input.addEventListener("change", () => { try { localStorage.setItem(MAILK, input.value.trim()); } catch {} });
    const box = el("label", { class: "pay-mail" }, el("span", {}, tr("Email for your receipt and photo link", "रसीद और फ़ोटो लिंक के लिए ईमेल")), input);
    box.value = () => { const v = input.value.trim(); if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { try { localStorage.setItem(MAILK, v); } catch {} return { email: v }; } return {}; };
    return box;
  }

  // What each photo page's results are good for, said next to "Instant Download" in the pack sheet.
  const READY = {
    stickers: ["WhatsApp Sticker Ready", "WhatsApp स्टिकर तैयार"], comic: ["Share & Print Ready", "शेयर और प्रिंट के लिए तैयार"],
    outfits: ["See It Before You Buy", "ख़रीदने से पहले देखें"], angles: ["Album Ready", "एल्बम के लिए तैयार"],
    "invite-photo": ["Invite Ready", "निमंत्रण के लिए तैयार"], "photo-fix": ["Status & Print Ready", "स्टेटस और प्रिंट के लिए तैयार"],
  };
  const readyFor = () => READY[(location.pathname.match(/^\/(?:movie\/)?([a-z-]+)/) || [])[1]] || ["Photo Frame Ready", "फ़्रेम करने लायक़"];
  function payHow(delivery) {
    const r = readyFor();
    return el("div", { class: "pay-how" },
      el("p", {}, el("b", {}, "⚡ ", tr(`Instant Download | ${r[0]}`, `तुरंत डाउनलोड | ${r[1]}`)), " ", delivery),
      el("p", {}, el("b", {}, "🔒 ", tr("Pay with Razorpay", "Razorpay से पेमेंट")), " ", tr("Tap a pack and Razorpay's secure window opens right here: UPI, card or netbanking. It asks your email there, for the receipt. Once paid, you're back on this page and your photos start making on their own.", "पैक पर टैप करते ही Razorpay की सुरक्षित विंडो यहीं खुलती है: UPI, कार्ड या नेटबैंकिंग। रसीद के लिए ईमेल वहीं पूछा जाता है। पेमेंट होते ही आप इसी पेज पर लौटेंगे और फ़ोटो अपने आप बनने लगेंगी।")),
      el("p", { class: "small muted" }, tr("Photo packs and other small products don't have the money-back guarantee: it's for films only. If a photo can't be made, you get that photo back.", "फ़ोटो पैक और दूसरे छोटे प्रोडक्ट पर पैसे-वापसी गारंटी नहीं है: वह सिर्फ़ फ़िल्मों पर है। कोई फ़ोटो न बन पाए तो वह फ़ोटो आपको वापस मिल जाती है।")));
  }

  /// o (Shaadi Movie photo packs): need = photos this page still needs, min = the fewest a pack must have here
  /// (a sticker pack takes 3), fit(credits) = what a pack makes here, forLabel = the line above their pack.
  /// Their pack (the smallest that covers what they picked) comes first; the other small packs under it, then
  /// the bundles (10, 25) as boxes. Razorpay asks the email, so the sheet has no form.
  let atcSent = false;
  async function buySheet(product, title, note, o = {}) {
    const cfg = await config();
    const packs = Object.entries(cfg.prices).filter(([, p]) => p.product === product && (SM || !p.smOnly)).sort((a, b) => (a[1].credits || 0) - (b[1].credits || 0));
    const smPacks = product === "studio" && SM;
    if (smPacks) loadRazorpay().catch(() => {}); // fetched while they choose, so a tap opens the payment window sooner
    return new Promise((resolve) => {
      const status = el("div");
      const s0 = { done: (r) => { s.close(); resolve(r); } };
      let body;
      if (smPacks) {
        const usable = packs.filter(([, p]) => (p.credits || 1) >= (o.min || 1));
        const need = Math.max(1, o.need || 1);
        const main = usable.find(([, p]) => p.credits >= need) || usable[usable.length - 1];
        // their pack first, then only bigger ones: someone ready for 6 isn't shown 1 or 3
        const rest = usable.filter(([, p]) => p.credits > main[1].credits), small = rest.filter(([, p]) => p.credits <= 6), bundles = rest.filter(([, p]) => p.credits > 6);
        const pay = (id) => buy(id, savedMail());
        const po = { fit: o.fit };
        if (!atcSent) { atcSent = true; ads.event("AddToCart", { content_name: o.page || "studio", content_ids: [main[0]], content_type: "product", currency: "INR", value: main[1].rupees }); }
        track("pack_sheet", { page: o.page || "", need, main: main[0] });
        body = el("div", {},
          o.forLabel ? el("p", { class: "ppk-h ppk-for" }, o.forLabel) : null,
          photoPacks([main], cfg, status, pay, s0, { ...po, big: true }),
          small.length ? el("p", { class: "ppk-h" }, tr("More photos, less per photo", "ज़्यादा फ़ोटो, कम दाम प्रति फ़ोटो")) : null,
          small.length ? photoPacks(small, cfg, status, pay, s0, { ...po, i0: 1 }) : null,
          bundles.length ? el("p", { class: "ppk-h" }, small.length ? tr("Bundles", "बंडल") : tr("Bundles: more photos, less per photo", "बंडल: ज़्यादा फ़ोटो, कम दाम प्रति फ़ोटो")) : null,
          bundles.length ? photoPacks(bundles, cfg, status, pay, s0, { ...po, grid: true, i0: 1 + small.length }) : null,
          el("ul", { class: "pay-pts" },
            el("li", {}, "⚡ ", tr("Ready in ~1 min", "~1 मिनट में तैयार")),
            el("li", {}, "📥 ", tr("Instant download", "तुरंत डाउनलोड")),
            el("li", {}, "🔒 ", tr("UPI / card", "UPI / कार्ड"))),
          el("details", { class: "pay-more" },
            el("summary", {}, tr("How it works", "कैसे काम करता है")),
            payHow(tr("Each photo appears on screen in about a minute, in high resolution (2K), ready to download. It's also saved on your order page.", "हर फ़ोटो लगभग एक मिनट में स्क्रीन पर आ जाती है, हाई रेज़ोल्यूशन (2K) में, डाउनलोड के लिए तैयार। यह आपके ऑर्डर पेज पर भी सेव रहती है।")),
            el("p", {}, el("b", {}, "➕ ", tr("Extra photos?", "और फ़ोटो?")), " ", tr("Photos you don't use now stay on this phone. Make them later, here or on any other photo product (portraits, stickers, comic…). They never expire.", "जो फ़ोटो अभी नहीं बनाईं, वे इसी फ़ोन पर रहती हैं। बाद में बनाइए, यहीं या किसी और फ़ोटो प्रोडक्ट (पोर्ट्रेट, स्टिकर, कॉमिक…) पर। कभी ख़त्म नहीं होतीं।")),
            note ? el("p", { class: "muted small" }, note) : null,
            el("p", { class: "muted small" }, "🎬 ", fcNote())));
      } else {
        body = el("div", { style: "margin-top:12px" }, packs.map(([id, p], i) => el("button", {
          class: `pack${i === packs.length - 1 ? " best" : ""}`,
          disabled: !cfg.features.payments || (cfg.sellable && !cfg.sellable.includes(id)),
          onclick: async (e) => {
            const btn = e.currentTarget;
            status.replaceChildren();
            busy(btn, true);
            try { const r = await buy(id); s.close(); resolve(r); }
            catch (err) { status.replaceChildren(el("div", { class: `notice${err.cancelled ? "" : " bad"}` }, err.message)); }
            finally { busy(btn, false); }
          },
        }, el("span", {}, el("strong", {}, p.label), el("br"), el("span", { class: "muted small" }, p.credits ? `₹${(p.rupees / p.credits).toFixed(1)} ${tr("each", "प्रति")}` : "")), el("b", {}, `₹${p.rupees}`))));
      }
      const s = sheet(title,
        !smPacks && note ? el("p", { class: "muted small" }, note) : null,
        SM && !smPacks ? el("p", { class: "muted small fc-note" }, "🎬 ", fcNote()) : null,
        !cfg.features.payments ? el("div", { class: "notice" }, tr("Payments open very soon. You can keep using everything free in the meantime.", "पेमेंट बहुत जल्द शुरू होगा। तब तक सब कुछ मुफ़्त इस्तेमाल करें।")) : null,
        body,
        status,
        smPacks ? null : el("p", { class: "muted small", style: "margin-top:10px" }, payNote(cfg), " ", tr("Credits are saved on this phone.", "क्रेडिट इसी फ़ोन पर सेव रहते हैं।")),
      );
    });
  }
  // An email this phone typed before (older pack sheets, film orders): handed to Razorpay so it's filled in there.
  function savedMail() { let v = ""; try { v = localStorage.getItem(MAILK) || ""; } catch {} return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) ? { email: v } : {}; }


  // ---------- wedding sites (Shaadi) ----------
  // Page themes. "card" is the Create design used for the downloadable invitation.
  const THEMES = {
    ivory: { en: "Ivory", hi: "आइवरी", bg: "#FBF6EC", bg2: "#F3E7D2", ink: "#2A1A16", accent: "#B8893A", hero: ["#FBF6EC", "#F0E0C4"], heroInk: "#2A1A16", card: "minimal" },
    marigold: { en: "Marigold", hi: "गेंदा", bg: "#FFF7E8", bg2: "#FDE7BF", ink: "#4A1F10", accent: "#D9731A", hero: ["#F7A531", "#D9661A"], heroInk: "#FFF8EA", card: "punjabi" },
    royal: { en: "Royal maroon", hi: "शाही मैरून", bg: "#FBF4EC", bg2: "#F2E0CF", ink: "#2A1A16", accent: "#B8893A", hero: ["#86202F", "#4A0C16"], heroInk: "#F8E9C6", card: "traditional" },
    rose: { en: "Blush rose", hi: "गुलाबी", bg: "#FFF6F3", bg2: "#F9E1DB", ink: "#4A2228", accent: "#C26A78", hero: ["#F7D8D2", "#EDB9B5"], heroInk: "#4A2228", card: "floral" },
    emerald: { en: "Emerald", hi: "पन्ना", bg: "#F6F8F3", bg2: "#E2ECE3", ink: "#14302A", accent: "#B8913E", hero: ["#145347", "#0A2E27"], heroInk: "#F5E7C6", card: "muslim" },
    temple: { en: "Temple gold", hi: "मंदिर सुनहरा", bg: "#FBF6EA", bg2: "#EFE2C4", ink: "#1E2A1F", accent: "#B8893A", hero: ["#0F4A36", "#083024"], heroInk: "#FBEFD2", card: "south" },
    midnight: { en: "Midnight gold", hi: "रात सुनहरी", bg: "#F7F4EE", bg2: "#E9E2D3", ink: "#1A1714", accent: "#B8913E", hero: ["#1D1E2C", "#0C0D15"], heroInk: "#E9CD82", card: "gold" },
  };

  function inviteText(site, lang, link, guest) {
    const date = formatDate(site.date, lang === "hinglish" ? "en" : lang);
    const venue = site.venue ? `\n📍 ${site.venue}` : "";
    const g = guest ? ({ hi: `प्रिय ${guest},\n`, mr: `प्रिय ${guest},\n`, bn: `প্রিয় ${guest},\n`, ta: `அன்புள்ள ${guest},\n` })[lang] || `Dear ${guest},\n` : "";
    if (lang === "mr") return `${g}💌 ${site.bride} आणि ${site.groom} यांच्या शुभ विवाहासाठी आपण सादर आमंत्रित आहात\n📅 ${date}${venue}\n\nसंपूर्ण माहिती, ठिकाण आणि RSVP:\n${link}`;
    if (lang === "bn") return `${g}💌 ${site.bride} ও ${site.groom}-এর শুভ বিবাহে আপনাকে সাদর আমন্ত্রণ\n📅 ${date}${venue}\n\nবিস্তারিত, ঠিকানা ও RSVP:\n${link}`;
    if (lang === "ta") return `${g}💌 ${site.bride} - ${site.groom} திருமணத்திற்கு உங்களை அன்புடன் அழைக்கிறோம்\n📅 ${date}${venue}\n\nமுழு விவரம், இடம் மற்றும் RSVP:\n${link}`;
    if (lang === "hi") return `${g}💌 ${site.bride} और ${site.groom} के शुभ विवाह में आप सादर आमंत्रित हैं\n📅 ${date}${venue}\n\nपूरी जानकारी, लोकेशन और RSVP:\n${link}`;
    if (lang === "hinglish") return `${g}💌 ${site.bride} aur ${site.groom} ki shaadi mein aap sab aamantrit hain!\n📅 ${date}${venue}\n\nDetails, location aur RSVP:\n${link}`;
    return `${g}💌 You're invited to the wedding of ${site.bride} & ${site.groom}\n📅 ${date}${venue}\n\nDetails, location & RSVP:\n${link}`;
  }

  function siteLink(slug, guest) {
    return `${SITE}/w/${slug}${guest ? `?to=${encodeURIComponent(guest)}` : ""}`;
  }

  /// Draws a QR code for `text` onto a new canvas (uses qrcode.js, MIT).
  function qrCanvas(text, px = 512, dark = "#2A1A16") {
    const qr = window.qrcode(0, "M");
    qr.addData(text); qr.make();
    const n = qr.getModuleCount(), quiet = 4, cell = Math.floor(px / (n + quiet * 2));
    const c = document.createElement("canvas");
    c.width = c.height = cell * (n + quiet * 2);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = dark;
    for (let r = 0; r < n; r++) for (let col = 0; col < n; col++) if (qr.isDark(r, col)) ctx.fillRect((col + quiet) * cell, (r + quiet) * cell, cell, cell);
    return c;
  }

  function directionsUrl(mapUrl, venue) {
    if (mapUrl) return mapUrl;
    return venue ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(venue)}` : "";
  }
  function mapEmbedUrl(venue) {
    return venue ? `https://www.google.com/maps?q=${encodeURIComponent(venue)}&output=embed` : "";
  }
  function calendarUrl(title, date, time, venue, details) {
    if (!date) return "";
    const d = date.replace(/-/g, "");
    let dates;
    if (/^\d{2}:\d{2}$/.test(time || "")) {
      const start = new Date(`${date}T${time}:00+05:30`), end = new Date(start.getTime() + 4 * 3600e3);
      const z = (x) => x.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
      dates = `${z(start)}/${z(end)}`;
    } else {
      const next = new Date(`${date}T12:00:00Z`); next.setUTCDate(next.getUTCDate() + 1);
      dates = `${d}/${next.toISOString().slice(0, 10).replace(/-/g, "")}`;
    }
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${dates}&location=${encodeURIComponent(venue || "")}&details=${encodeURIComponent(details || "")}`;
  }

  // ---------- share and earn (api/wedding/reward.js) ----------
  // A code from any link (?code=...) is remembered on this phone, the same place the film pages keep it.
  const PARTNER_KEY = "sm-partner", SHARE_KEY = "sm-reward";
  try {
    const c = (new URLSearchParams(location.search).get("code") || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 24);
    if (c) { const p = JSON.parse(localStorage.getItem(PARTNER_KEY) || "{}") || {}; localStorage.setItem(PARTNER_KEY, JSON.stringify({ ...p, code: c, at: Date.now() })); }
  } catch {}
  function rememberedCode() { try { return (JSON.parse(localStorage.getItem(PARTNER_KEY) || "{}") || {}).code || ""; } catch { return ""; } }
  function myShare() { try { const r = JSON.parse(localStorage.getItem(SHARE_KEY) || "null"); return r?.code && r?.key ? r : null; } catch { return null; } }
  /// Their own share code, for whatever they have with us: owner = { kind: "film"|"pass"|"site"|"lead", id, key }.
  /// The box stays hidden until the server answers (and stays hidden if they have nothing paid yet).
  function shareCard(owner) {
    const box = el("div", { class: "extra sharecard", hidden: true, style: "text-align:center" });
    api("reward", { body: owner }).then((r) => {
      try { localStorage.setItem(SHARE_KEY, JSON.stringify({ code: r.code, key: r.key })); } catch {}
      const R = r.rules, w = r.wallet;
      const msg = tr(`We made ours on Shaadi Movie. Use my code ${r.code} for ${R.offPct}% off anything there: ${r.link}`, `हमने अपना Shaadi Movie पर बनवाया। मेरा कोड ${r.code} लगाइए, वहाँ हर चीज़ पर ${R.offPct}% की छूट: ${r.link}`);
      const money = w.balance > 0
        ? tr(`You have ₹${w.balance} credit. It's used by itself on your next purchase, on up to half of it.`, `आपके पास ₹${w.balance} का क्रेडिट है। यह अगली ख़रीद पर अपने-आप लगेगा, उसके आधे तक।`)
        : w.pending > 0 ? tr(`₹${w.pending} credit is on its way: it unlocks ${R.waitDays} days after your friend's purchase.`, `₹${w.pending} का क्रेडिट आने वाला है: दोस्त की ख़रीद के ${R.waitDays} दिन बाद खुलेगा।`)
        : tr("No credit yet. Credit can't be exchanged for cash.", "अभी कोई क्रेडिट नहीं। क्रेडिट को नकद में नहीं बदला जा सकता।");
      box.replaceChildren(
        el("h3", {}, tr("Share and earn", "शेयर करें, कमाएँ")),
        el("p", { class: "hint small" }, tr(`Friends get ${R.offPct}% off anything on Shaadi Movie with your code. You get ${R.earnPct}% of what they pay as credit for your next purchase.`, `आपके कोड से दोस्तों को Shaadi Movie पर हर चीज़ पर ${R.offPct}% की छूट। वे जो देंगे, उसका ${R.earnPct}% आपको अगली ख़रीद के लिए क्रेडिट मिलेगा।`)),
        el("p", { style: "font:700 1.5rem/1.2 ui-monospace,monospace;letter-spacing:.08em;margin:8px 0" }, r.code),
        el("a", { class: "btn block", href: `https://wa.me/?text=${encodeURIComponent(msg)}`, target: "_blank", rel: "noopener", onclick: () => track("share_code_whatsapp", { kind: owner.kind }) }, tr("Send on WhatsApp", "WhatsApp पर भेजें")),
        el("button", { class: "btn ghost block", type: "button", onclick: () => copy(r.link).then(() => { toast(tr("Link copied", "लिंक कॉपी हुआ")); track("share_code_copy", { kind: owner.kind }); }) }, tr("Copy my share link", "मेरा शेयर लिंक कॉपी करें")),
        el("p", { class: "hint small" }, money),
        ...(w.friends ? [el("p", { class: "hint small" }, tr(`${w.friends} purchase${w.friends === 1 ? "" : "s"} with your code so far.`, `अब तक आपके कोड से ${w.friends} ख़रीद।`))] : []));
      box.hidden = false;
      track("share_code_seen", { kind: owner.kind });
    }).catch(() => {});
    return box;
  }


  // ---------- page measurement on every Shaadi Movie page ----------
  // The same small set on every page, so funnels compare across products: which page and product this is,
  // how far people scroll, how long they stay while the page is on screen, which home sections they reach,
  // sample videos they start themselves, taps on buttons and contact links, and script errors. Labels only
  // (page keys, button names we wrote, file names of our samples), never typed text, names or photos.
  // Same switches as everything else: nothing on the owner's devices, guest pages (/w/) or the admin page.
  const PAGE_KEYS = { "": "home", anniversary: "anniv", website: "website", cards: "cards", status: "status", creators: "creators", unsubscribe: "unsubscribe", legal: "legal", terms: "legal", refunds: "legal", privacy: "legal", contact: "legal", shipping: "legal", look: "look" };
  const pageKey = () => {
    const b = document.body?.dataset || {};
    if (b.product) return b.product;
    if (b.make) return b.make;
    const seg = location.pathname.replace(/^\/movie(?=\/|$)/, "").split("/").filter(Boolean)[0] || "";
    return PAGE_KEYS[seg.replace(/\.html$/, "")] || seg || "home";
  };
  /// Counts one real view of a product (shown on the home page once it is big enough). Once per page load.
  const viewed = new Set();
  function view(k) {
    if (!k || viewed.has(k) || noTrack() || !moviePage()) return;
    viewed.add(k);
    try { fetch(`${API}/api/wedding/config?view=${encodeURIComponent(k)}`, { method: "POST", keepalive: true }).catch(() => {}); } catch {}
  }
  const PRODUCT_PAGES = new Set(["portraits", "prewedding", "background", "invitephoto", "outfits", "styles", "angles", "photofix", "stickers", "comic", "tape", "clip", "reel", "anniv", "website", "cards"]);
  function measurePage() {
    if (!moviePage() || noTrack() || /^\/(movie\/)?admin/.test(location.pathname)) return;
    const page = pageKey(), t0 = Date.now(), q = new URLSearchParams(location.search);
    const base = { page, lang: uiLang?.() || "", ...(q.get("utm_source") ? { utm_source: q.get("utm_source").slice(0, 40) } : {}), ...(q.get("utm_campaign") ? { utm_campaign: q.get("utm_campaign").slice(0, 60) } : {}), ...(q.get("fbclid") ? { from_ad: true } : {}) };
    try { if (window.posthog && window.posthog.register) window.posthog.register({ page_key: page, site: "shaadimovie" }); } catch {}
    track("page_open", { ...base, referrer: (() => { try { const r = new URL(document.referrer); return r.host === location.host ? "internal" : r.host; } catch { return "direct"; } })(), screen: matchMedia("(pointer:coarse)").matches ? "phone" : "computer" });
    if (PRODUCT_PAGES.has(page)) { view(page); ads.event("ViewContent", { content_name: page, content_ids: [page], content_type: "product", currency: "INR" }); }
    else if (page === "home") ads.event("ViewContent", { content_name: "collection", content_ids: ["collection"], content_type: "product_group", currency: "INR" });
    // scroll depth: 25 / 50 / 75 / 100 % of the page, once each
    let maxDepth = 0;
    const marks = [25, 50, 75, 100], hit = new Set();
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - innerHeight;
      const d = h <= 0 ? 100 : Math.min(100, Math.round((scrollY / h) * 100));
      if (d > maxDepth) maxDepth = d;
      for (const m of marks) if (d >= m && !hit.has(m)) { hit.add(m); track("scroll_depth", { page, depth: m }); }
    };
    addEventListener("scroll", onScroll, { passive: true });
    // time on page while it is on screen: 15 s, 30 s, 1, 2, 5 min
    let shown = 0, since = document.visibilityState === "visible" ? Date.now() : 0;
    const secs = () => Math.round((shown + (since ? Date.now() - since : 0)) / 1000);
    const steps = [15, 30, 60, 120, 300], done = new Set();
    const tick = setInterval(() => {
      const s = secs();
      for (const m of steps) if (s >= m && !done.has(m)) { done.add(m); track("engaged_time", { page, seconds: m }); }
      if (done.size === steps.length) clearInterval(tick);
    }, 5000);
    let left = false;
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
        if (since) { shown += Date.now() - since; since = 0; }
        if (!left) { left = true; track("page_exit", { page, seconds: secs(), depth: maxDepth, loaded_for: Math.round((Date.now() - t0) / 1000) }); }
      } else { since = Date.now(); left = false; }
    });
    // home sections reached (each product's row and card), and swipes through their samples
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((es) => es.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        track("section_view", { page, section: e.target.dataset.sec });
      }), { threshold: 0.5 });
      document.querySelectorAll("[data-sec]").forEach((n) => {
        io.observe(n);
        const row = n.querySelector(".hx-row");
        if (row) row.addEventListener("scroll", () => { if (row.dataset.swiped) return; row.dataset.swiped = "1"; track("samples_swipe", { page, section: n.dataset.sec }); }, { passive: true });
      });
    }
    // sample videos the person starts (not the muted ones that play by themselves)
    const played = new Set();
    document.addEventListener("play", (e) => {
      const v = e.target;
      if (!(v instanceof HTMLVideoElement) || (v.muted && !v.controls)) return;
      const f = (v.currentSrc || v.src || "").split("/").pop().split("?")[0].slice(0, 60);
      if (!f || played.has(f)) return;
      played.add(f); track("video_play", { page, video: f });
    }, true);
    // taps: buttons and links (by our own names: data-track, id or first class), contact links as Meta "Contact"
    document.addEventListener("click", (e) => {
      const a = e.target.closest?.("a,button,[role=button]");
      if (!a) return;
      const href = a.getAttribute("href") || "";
      if (/^(https:\/\/(wa\.me|api\.whatsapp\.com)|whatsapp:|mailto:|tel:)/.test(href)) {
        const via = /whatsapp|wa\.me/.test(href) ? "whatsapp" : href.startsWith("mailto:") ? "email" : "phone";
        track("contact_click", { page, via });
        ads.event("Contact", { content_name: via });
        return;
      }
      if (/^https?:\/\//.test(href) && !href.includes(location.host)) { try { track("outbound_click", { page, host: new URL(href).host }); } catch {} return; }
      const name = (a.dataset.track || a.dataset.homePick || (a.hasAttribute("data-home-film") ? `film:${a.dataset.homeFilm || "film"}` : "") || a.id || (a.className && String(a.className).split(/\s+/)[0]) || a.tagName.toLowerCase()).slice(0, 40);
      track("tap", { page, el: name, ...(href && href.startsWith("/") ? { to: href.split("?")[0].slice(0, 60) } : {}) });
    }, true);
    // script errors, so a broken step shows up in the numbers (at most 5 a page)
    let errs = 0;
    // Only our own scripts count: in-app browsers (Instagram, Facebook) inject their own code into the page
    // and its errors ("Java object is gone", a blank "Script error.") aren't ours and can't be fixed by us.
    const ours = (f) => { try { return new URL(f, location.href).host === location.host; } catch { return false; } };
    addEventListener("error", (e) => {
      if (!e.message || /^Script error\.?$/i.test(e.message) || /Java object is gone/i.test(e.message)) return;
      if (e.filename && !ours(e.filename)) return;
      if (errs++ >= 5) return;
      track("js_error", { page, msg: String(e.message).slice(0, 120), file: String(e.filename || "").split("/").pop().slice(0, 40), line: e.lineno || 0 });
    });
    addEventListener("unhandledrejection", (e) => { if (/Java object is gone/i.test(String(e.reason?.message || e.reason || "")) || errs++ >= 5) return; track("js_error", { page, msg: String(e.reason?.message || e.reason || "").slice(0, 120), kind: "promise" }); });
  }


  // ---------- motion on every Shaadi Movie page ----------
  // Blocks rise in as they come on screen (a short stagger among neighbours), so long product pages feel
  // alive instead of static. Only opacity and transform move (no layout shift), only on our own blocks, and
  // nothing moves for reduced motion or data saver. Content is never hidden without this script running.
  const ALIVE = "main .pp-hero > *, main .step-card, .tiles > .tile, .opts .tile, .pp-links > *, .types > *, .sh-intro .wrap > *, .mine > *, .wrap.st > *, .wpage main section, .cr-grid > *, main.legal > *";
  // "More from Shaadi Movie" links get the product's own picture, so the list reads like an app shelf.
  const LINK_ICON = { "": "film", prewedding: "prewedding", portraits: "portraits", background: "background", "invite-photo": "invitephoto", outfits: "outfits", styles: "styles", angles: "angles", "photo-fix": "photofix", stickers: "stickers", comic: "comic", tape: "tape", "moving-photo": "clip", "outfit-reel": "reel", website: "website", cards: "cards", anniversary: "anniv" };
  function picLinks() {
    document.querySelectorAll(".pp-links a").forEach((a) => {
      if (a.querySelector(".pl-ic")) return;
      let seg = ""; try { const u = new URL(a.getAttribute("href"), location.origin); seg = u.pathname.replace(/^\/movie(?=\/|$)/, "").split("/").filter(Boolean)[0] || (u.searchParams.get("p") === "invite" ? "invite" : ""); } catch { return; }
      const k = seg === "invite" ? "invite" : LINK_ICON[seg];
      if (!k) return;
      a.classList.add("pl");
      // the words move into their own span (with their translations), so a language switch keeps the picture
      const t = el("span", {});
      for (const at of [...a.attributes]) if (/^data-(en|hi|hg|mr|bn|ta)$/.test(at.name)) { t.setAttribute(at.name, at.value); a.removeAttribute(at.name); }
      t.append(...a.childNodes);
      a.append(t);
      a.prepend(el("img", { class: "pl-ic", src: `/movie/home/ic-${k}.webp`, alt: "", width: 44, height: 44, loading: "lazy" }));
    });
  }
  function alive() {
    if (!SM || document.getElementById("home") || matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.connection?.saveData || !("IntersectionObserver" in window)) return;
    const seen = new WeakSet();
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const n = e.target, sib = [...(n.parentElement?.children || [])].filter((x) => x.classList.contains("lv") && !x.classList.contains("lv-in"));
      n.style.setProperty("--lv-d", `${Math.min(5, Math.max(0, sib.indexOf(n))) * 60}ms`);
      n.classList.add("lv-in");
    }), { threshold: 0.08, rootMargin: "0px 0px -4% 0px" });
    const scan = (root) => root.querySelectorAll?.(ALIVE).forEach((n) => {
      if (seen.has(n) || n.closest(".sheet,.rv,#wizard")) return;
      seen.add(n);
      n.classList.add("lv");
      io.observe(n);
    });
    picLinks();
    scan(document);
    // tiles and cards drawn later (option lists, results) join in too
    new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((x) => { if (x.nodeType === 1) { if (x.matches?.(ALIVE)) scan(x.parentElement || document); else scan(x); } }))).observe(document.body, { childList: true, subtree: true });
  }

  // ---------- waiting: every wait says what is happening, how long it usually takes, and what to do if it's slow ----------
  const HELP_MAIL = "shaadimovieai@gmail.com";
  function helpMail(what, ref) {
    const subject = `Help: ${what || "Shaadi Movie"}${ref ? ` (${ref})` : ""}`;
    const body = `What happened:\n\n\n---\nPage: ${location.pathname}\nTime: ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST${ref ? `\nRef: ${ref}` : ""}`;
    return `mailto:${HELP_MAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }
  /// "Stuck or something urgent? Email us. We sort out every problem within 24 hours." (opens their mail app with the page filled in)
  function helpLine(what, ref) {
    return el("p", { class: "wait-help" }, tr("Stuck, or something urgent? ", "अटक गए, या कुछ ज़रूरी है? "),
      el("a", { href: helpMail(what, ref), onclick: () => track("help_email", { what: String(what || "").slice(0, 40) }) }, tr("Email us", "हमें ईमेल करें")),
      tr(". We sort out every problem within 24 hours.", "। हर दिक़्क़त 24 घंटे के अंदर ठीक करते हैं।"));
  }
  const ago = (s) => (s < 60 ? `0:${String(s).padStart(2, "0")}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`);
  const usual = (s) => (s < 90 ? tr(`${s} sec`, `${s} सेकंड`) : tr(`${Math.round(s / 60)} min`, `${Math.round(s / 60)} मिनट`));
  /// A waiting card: title, the steps (each [label, fromSecond]), a bar that follows the usual time (it never claims
  /// to be done on its own: it stops at 92% until the work really ends), the time so far, a calm note when it runs
  /// long (slow, seconds) and the email-us line after that (help, seconds). set({title, frac, step}) moves it on
  /// from real events; fail(msg) shows what went wrong with the email-us line.
  function waitPanel({ title = "", steps = [], about = 0, slow = 0, help = 0, what = "", ref = "", note = "" } = {}) {
    const t0 = Date.now();
    const head = el("b", {}, title), spin = el("span", { class: "spin" });
    const rows = steps.map(([l]) => el("li", {}, el("i", { "aria-hidden": "true" }), el("span", {}, l)));
    const fill = el("i"), meta = el("span", {});
    const slowP = el("p", { class: "wait-slow", hidden: true }, tr("This is taking longer than usual. It's still working: please keep this page open.", "सामान्य से ज़्यादा समय लग रहा है। काम चल रहा है: कृपया यह पेज खुला रखें।"));
    const helpP = helpLine(what || title, ref); helpP.hidden = true;
    const box = el("div", { class: "wait", role: "status", "aria-live": "polite" }, el("div", { class: "wait-h" }, spin, head),
      rows.length ? el("ol", { class: "wait-steps" }, ...rows) : null, el("div", { class: "wait-bar" }, fill),
      el("div", { class: "wait-row" }, meta, note ? el("span", {}, note) : null), slowP, helpP);
    let step = null, minFrac = 0, ended = false;
    const tick = () => {
      if (ended || (!box.isConnected && Date.now() - t0 > 3000)) return clearInterval(timer);
      const s = Math.floor((Date.now() - t0) / 1000);
      let cur = 0; steps.forEach(([, from], k) => { if (s >= from) cur = k; });
      if (step != null) cur = Math.max(cur, step);
      rows.forEach((r, k) => { r.className = k < cur ? "done" : k === cur ? "now" : ""; });
      const est = about ? Math.min(0.92, 1 - Math.exp(-s / (about * 0.6))) : 0;
      fill.style.width = `${Math.round(Math.max(est, minFrac) * 100)}%`;
      meta.textContent = about ? tr(`${ago(s)} · usually ~${usual(about)}`, `${ago(s)} · आमतौर पर ~${usual(about)}`) : ago(s);
      if (slow && s >= slow) slowP.hidden = false;
      if (help && s >= help) helpP.hidden = false;
    };
    const timer = setInterval(tick, 1000); tick();
    box.set = ({ title: t, frac, step: st, about: a } = {}) => { if (t != null) head.textContent = t; if (frac != null) minFrac = Math.min(1, frac); if (st != null) step = st; if (a != null) about = a; tick(); };
    box.done = () => { ended = true; clearInterval(timer); box.remove(); };
    box.fail = (msg) => { ended = true; clearInterval(timer); spin.remove(); box.classList.add("bad"); head.textContent = msg; slowP.hidden = true; helpP.hidden = false; box.querySelector(".wait-bar")?.remove(); box.querySelector(".wait-row")?.remove(); box.querySelector(".wait-steps")?.remove(); };
    return box;
  }

  // Shaadi Movie product pages: the permission checkbox becomes one line under the Make button (tapping Make is
  // the agreement; the server still records consent with every request). Inkstreak's own pages keep the box.
  function consentLine() {
    const box = document.getElementById("consent"), go = document.getElementById("go");
    if (!SM || !box || !go || box.dataset.line) return;
    box.dataset.line = "1"; box.checked = true;
    const label = box.closest("label"); if (label) label.hidden = true;
    const many = /इन फ़ोटो|these photos/i.test(label?.textContent || "");
    const [en, hi] = many ? ["By tapping, you confirm the people in these photos are okay with it.", "आगे बढ़कर आप पुष्टि करते हैं कि इन फ़ोटो के लोग इससे सहमत हैं।"]
      : ["By tapping, you confirm the people in this photo are okay with it.", "आगे बढ़कर आप पुष्टि करते हैं कि इस फ़ोटो के लोग इससे सहमत हैं।"];
    const p = el("p", { class: "consent-line", "data-hi": hi }, tr(en, hi)); p.dataset.en = en;
    go.after(p); p.after(keepBox());
  }

  window.Wedding = { keepBox, keepWords, SM, waitPanel, helpLine, helpMail, PATHS, brand, source, lx, loadLang, REGIONAL, THEMES, inviteText, siteLink, qrCanvas, directionsUrl, mapEmbedUrl, calendarUrl, API, SITE, MOVIE_SITE, MOVIE_BASE, device, config, api, track, tally, uiLang, tr, applyLang, setupLangToggle, el, toast, sheet, busy, SHARE, shareMessage, waLink, openWhatsApp, shareImage, download, copy, shrinkImage, photoInput, keepPics, loadImage, formatDate, formatTime, getPass, setPass, credits, buy, askWhy, buySheet, payNote, payHow, emailField, savedMail, filmCredit, addFcProof, fcNote, filmUpsell, finishPurchase, ads, shareCard, rememberedCode, view, pageKey };

  /// "Delete the photos you kept" on the privacy page.
  function keepButton(b) {
    const say = el("p", { role: "status" }); b.after(say);
    b.addEventListener("click", async () => {
      b.disabled = true;
      try { const n = await keepStop(); say.textContent = n ? tr("Done. The photos you let us keep are deleted.", "हो गया। जो फ़ोटो आपने रखने दी थीं, वे हटा दी गई हैं।") : tr("We're not keeping any photos from this browser. Used another phone or browser? Open this page there, or write to us.", "इस ब्राउज़र से हमने कोई फ़ोटो नहीं रखी है। दूसरा फ़ोन या ब्राउज़र था? यह पेज वहाँ खोलें, या हमें लिखें।"); }
      catch (e) { say.textContent = e.message; }
      b.disabled = false;
    });
  }

  const boot = () => { try { consentLine(); } catch {} document.querySelectorAll("[data-keep-stop]").forEach(keepButton); setupAds().catch(() => {}).finally(finishPurchase); setupPosthog().catch(() => {}); try { measurePage(); } catch {} try { alive(); } catch {} document.querySelectorAll("[data-cookie-settings]").forEach((b) => {
    if (!askFirst()) b.textContent = adsOn() ? tr("Turn off ads measurement", "विज्ञापन मापन बंद करें") : tr("Turn ads measurement back on", "विज्ञापन मापन फिर चालू करें");
    b.addEventListener("click", (e) => { e.preventDefault(); ads.reset(); });
  }); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
  // On shaadimovie.com, any text the pages write later (prices sheets, the guest page, toasts) says Shaadi Movie too.
  if (SM) {
    const fix = (n) => {
      if (n.nodeType === 3) { if (/Inkstreak|इंकस्ट्रीक|inkstreak\.app/.test(n.nodeValue)) n.nodeValue = brand(n.nodeValue); return; }
      if (n.nodeType !== 1) return;
      const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
      for (let t = w.nextNode(); t; t = w.nextNode()) if (/Inkstreak|इंकस्ट्रीक|inkstreak\.app/.test(t.nodeValue)) t.nodeValue = brand(t.nodeValue);
      n.querySelectorAll?.("[href*='inkstreak.app'],[title*='Inkstreak'],[aria-label*='Inkstreak'],[placeholder*='Inkstreak']").forEach((e) => {
        for (const a of ["href", "title", "aria-label", "placeholder"]) if (e.getAttribute(a)) e.setAttribute(a, brand(e.getAttribute(a)));
      });
    };
    const start = () => { fix(document.body); new MutationObserver((ms) => ms.forEach((m) => { m.addedNodes.forEach(fix); if (m.type === "characterData") fix(m.target); })).observe(document.body, { childList: true, subtree: true, characterData: true }); };
    if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
    const t0 = document.title; if (/Inkstreak/.test(t0)) document.title = brand(t0);
  }
})();
