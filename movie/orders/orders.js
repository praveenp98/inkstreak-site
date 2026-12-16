/* Shaadi Movie: My orders (shaadimovie.com/orders/).
   The link in every photo-pack receipt is /orders/#pass=...: the pass is the private key to their photos left, what
   they bought and every photo they made (kept on our server for a year). Opened without a link, it uses the pass
   saved on this phone. Also lists the films and video apps this phone remembers, each with its own page. */
(() => {
  const W = window.Wedding, { el, tr } = W;
  const root = document.getElementById("ord");
  const h = new URLSearchParams(location.hash.slice(1));
  const linkPass = h.get("pass") || "";
  const okLink = /^[A-Za-z0-9_-]{8,80}$/.test(linkPass) ? linkPass : "";
  const pass = okLink || W.getPass();
  // On a new phone the link brings their photos with it. A phone with its own pack keeps it, unless that pack is
  // empty (say they paid inside Instagram, then opened the receipt in Chrome): then the receipt's photos move in.
  if (okLink && !W.getPass()) W.setPass(okLink);
  let here = okLink && W.getPass() === okLink;

  const MAKES = [["tape", "/tape/", ["90s Shaadi Tape", "90s शादी टेप"]], ["clip", "/moving-photo/", ["Moving photo", "चलती फ़ोटो"]], ["reel", "/outfit-reel/", ["Outfit-change reel", "आउटफ़िट बदलती रील"]]];
  const day = (t) => new Date(t).toLocaleDateString(W.uiLang() === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "short", year: "numeric" });

  function others() {
    const rows = [];
    try { for (const f of JSON.parse(localStorage.getItem("ink-movie-paid") || "[]")) rows.push([`🎬 ${f.names || tr("Your film", "आपकी फ़िल्म")}`, `${W.MOVIE_BASE}/status/#id=${encodeURIComponent(f.id)}&key=${encodeURIComponent(f.key)}`, tr("Film: status and download", "फ़िल्म: स्थिति और डाउनलोड")]); } catch {}
    for (const [k, path, name] of MAKES) { try { const id = localStorage.getItem(`sm-make-${k}`); if (id) rows.push([`📼 ${tr(...name)}`, `${path}?id=${encodeURIComponent(id)}`, tr("Opens on its page", "उसके पेज पर खुलता है")]); } catch {} }
    return rows;
  }

  function render(data) {
    const pics = data?.pics || [], buys = data?.buys || [], other = others();
    const left = Number(data?.studio || 0), cards = Number(data?.create || 0);
    const kids = [el("h1", {}, tr("My orders", "मेरे ऑर्डर"))];
    if (!pass && !other.length) {
      kids.push(el("p", {}, tr("No orders on this phone yet. If you bought something on another phone, open the link in your receipt email.", "इस फ़ोन पर अभी कोई ऑर्डर नहीं। किसी दूसरे फ़ोन पर ख़रीदा था तो अपने रसीद वाले ईमेल का लिंक खोलें।")),
        el("a", { class: "btn primary", href: "/" }, tr("See everything we make", "हमारी सारी चीज़ें देखें")));
      return root.replaceChildren(...kids);
    }
    if (pass && (buys.length || left)) {
      kids.push(el("div", { class: "or-left" },
        el("b", {}, String(left)),
        el("span", {}, left === 1 ? tr("photo left to make", "फ़ोटो बनाना बाक़ी") : tr("photos left to make", "फ़ोटो बनाना बाक़ी"), cards ? el("small", { style: "display:block" }, tr(`+ ${cards} card downloads`, `+ ${cards} कार्ड डाउनलोड`)) : null),
        left ? el("a", { class: "btn primary", href: "/portraits/" }, tr("Make photos", "फ़ोटो बनाइए")) : el("a", { class: "btn", href: "/portraits/" }, tr("Get more", "और लीजिए"))));
      if (okLink && !here) kids.push(el("div", { class: "notice" },
        el("p", { style: "margin:0 0 8px" }, tr("These are the photos from your receipt link. This phone also has its own photo pack.", "ये आपके रसीद लिंक वाली फ़ोटो हैं। इस फ़ोन का भी अपना फ़ोटो पैक है।")),
        el("button", { type: "button", class: "btn block", onclick: () => { W.setPass(okLink); here = true; W.track?.("orders_use_link"); W.toast(tr("Done: these photos are now on this phone.", "हो गया: ये फ़ोटो अब इस फ़ोन पर हैं।")); render(data); } },
          tr("Use these photos on this phone", "ये फ़ोटो इस फ़ोन पर इस्तेमाल करें")),
        el("p", { class: "muted small", style: "margin:8px 0 0" }, tr("The other pack isn't lost: its own receipt link still opens it.", "दूसरा पैक खोया नहीं है: उसकी अपनी रसीद का लिंक उसे खोलता है।"))));
    }
    if (pics.length) {
      kids.push(el("h2", {}, tr(`Photos you made (${pics.length})`, `आपकी बनाई फ़ोटो (${pics.length})`)),
        el("p", { class: "muted small" }, tr("Tap a photo to open it full size, then save or share it.", "फ़ोटो पर टैप करके पूरे साइज़ में खोलें, फिर सेव या शेयर करें।")),
        el("div", { class: "or-pics" }, pics.map((p) => el("a", { href: p.url, target: "_blank", rel: "noopener" }, el("img", { src: p.url, alt: "", loading: "lazy" })))));
    } else if (pass && buys.length) {
      kids.push(el("p", { class: "muted" }, tr("Photos you make show up here as soon as they're made.", "आप जो फ़ोटो बनाएँगे, वे बनते ही यहाँ दिखेंगी।")));
    }
    if (buys.length) {
      kids.push(el("h2", {}, tr("What you bought", "आपकी ख़रीदारी")),
        el("ul", { class: "or-list" }, buys.map((b) => el("li", {}, el("span", {}, b.product === "studio" ? tr(`${b.credits} photos`, `${b.credits} फ़ोटो`) : b.label, el("small", {}, day(b.at))), el("b", {}, `₹${b.rupees}`)))));
    }
    if (other.length) {
      kids.push(el("h2", {}, tr("Your films and videos", "आपकी फ़िल्में और वीडियो")),
        el("ul", { class: "or-list" }, other.map(([name, href, sub]) => el("li", {}, el("span", {}, name, el("small", {}, sub)), el("a", { href }, tr("Open", "खोलें") + " →")))));
    }
    kids.push(el("p", { class: "muted small", style: "margin-top:26px" }, tr("Something missing or wrong? Email shaadimovieai@gmail.com and we'll sort it out.", "कुछ छूटा या ग़लत लगा? shaadimovieai@gmail.com पर लिखें, हम ठीक कर देंगे।")));
    root.replaceChildren(...kids);
  }

  let data = null;
  (async () => {
    W.setupLangToggle(() => render(data));
    if (okLink && W.getPass() && W.getPass() !== okLink) {
      try { const own = await W.api(`pass?pass=${encodeURIComponent(W.getPass())}&order=1`); if (!Number(own?.studio || 0) && !Number(own?.create || 0)) { W.setPass(okLink); here = true; } } catch {}
    }
    if (pass) { try { data = await W.api(`pass?pass=${encodeURIComponent(pass)}&order=1`); } catch { data = null; } }
    render(data);
    W.track?.("orders_open", { from_link: Boolean(linkPass), pics: data?.pics?.length || 0 });
  })();
})();
