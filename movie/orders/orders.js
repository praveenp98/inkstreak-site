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
  // ?view (the admin page's "open their order page"): the owner looking at a buyer's order. Nothing is saved on
  // this phone, and this phone's own films aren't listed (they'd be the owner's, not the buyer's).
  const view = okLink && h.get("view") === "1";
  // An earlier visit, before view links existed, may have saved the buyer's pack on the owner's phone: take it off.
  if (view && W.getPass() === okLink) { try { localStorage.removeItem("ink-wedding-pass"); } catch {} }
  const pass = okLink || W.getPass();
  // On a new phone the link brings their photos with it. A phone with its own pack keeps it, unless that pack is
  // empty (say they paid inside Instagram, then opened the receipt in Chrome): then the receipt's photos move in.
  if (okLink && !view && !W.getPass()) W.setPass(okLink);
  let here = okLink && W.getPass() === okLink;

  const MAKES = [["tape", "/tape/", ["90s Shaadi Tape", "90s शादी टेप"]], ["clip", "/moving-photo/", ["Moving photo", "चलती फ़ोटो"]], ["reel", "/outfit-reel/", ["Outfit-change reel", "आउटफ़िट बदलती रील"]]];
  const PAGE = { portrait: "/portraits/", prewedding: "/prewedding/", background: "/background/", invite: "/invite-photo/", enhance: "/photo-fix/", photofix: "/photo-fix/", outfits: "/outfits/", styles: "/styles/", angles: "/angles/", stickers: "/stickers/", comic: "/comic/" };
  const day = (t) => new Date(t).toLocaleDateString(W.uiLang() === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "short", year: "numeric" });

  function others() {
    const rows = [];
    if (view) return rows;
    try { for (const f of JSON.parse(localStorage.getItem("ink-movie-paid") || "[]")) rows.push([`🎬 ${f.names || tr("Your film", "आपकी फ़िल्म")}`, `${W.MOVIE_BASE}/status/#id=${encodeURIComponent(f.id)}&key=${encodeURIComponent(f.key)}`, tr("Film: status and download", "फ़िल्म: स्थिति और डाउनलोड")]); } catch {}
    for (const [k, path, name] of MAKES) { try { const id = localStorage.getItem(`sm-make-${k}`); if (id) rows.push([`📼 ${tr(...name)}`, `${path}?id=${encodeURIComponent(id)}`, tr("Opens on its page", "उसके पेज पर खुलता है")]); } catch {} }
    return rows;
  }

  // Save every photo at once: to the phone's gallery where the phone allows it (share sheet, "Save images"),
  // otherwise as one ZIP. If the photos can't be fetched, they can still be opened one by one above.
  const fileName = (i) => `shaadimovie-photo-${String(i + 1).padStart(2, "0")}.jpg`;
  async function files(urls) {
    return Promise.all(urls.map(async (u, i) => { const r = await fetch(u); if (!r.ok) throw new Error(String(r.status)); const b = await r.blob(); return new File([b], fileName(i), { type: b.type || "image/jpeg" }); }));
  }
  function zipOf(list) { // the smallest ZIP that works: files stored as they are (JPEGs are already compressed)
    const T = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
    const crc = (b) => { let c = ~0; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
    const parts = [], dir = []; let off = 0;
    const u16 = (v) => [v & 255, (v >>> 8) & 255], u32 = (v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
    for (const [nm, data] of list) {
      const n = new TextEncoder().encode(nm), c = crc(data);
      const common = [...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(data.length), ...u32(data.length), ...u16(n.length), ...u16(0)];
      const head = new Uint8Array([...u32(0x04034b50), ...common, ...n]);
      parts.push(head, data);
      dir.push(new Uint8Array([...u32(0x02014b50), ...u16(20), ...common, ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off), ...n]));
      off += head.length + data.length;
    }
    const size = dir.reduce((a, d) => a + d.length, 0);
    return new Blob([...parts, ...dir, new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(list.length), ...u16(list.length), ...u32(size), ...u32(off), ...u16(0)])], { type: "application/zip" });
  }
  const failed = () => W.toast(tr("Couldn't get the photos right now. Tap each photo to open and save it.", "अभी फ़ोटो नहीं मिल पाईं। हर फ़ोटो पर टैप करके खोलें और सेव करें।"), 6000);
  const shareText = () => tr("Made with Shaadi Movie: shaadimovie.com", "Shaadi Movie से बनाई: shaadimovie.com");
  function photoCard(url, i) {
    const get = async () => (await files([url]))[0];
    const save = el("button", { type: "button", class: "or-act", onclick: async () => {
      W.busy(save, true, "…");
      try {
        const f = await get();
        // iPhone and Android: the share sheet has "Save Image" / Gallery, which puts it in their photos.
        if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] }).catch(() => {});
        else W.download(f, f.name);
        W.track?.("orders_save_one");
      } catch { failed(); } finally { W.busy(save, false); } } }, "⬇ ", tr("Save", "सेव"));
    const share = el("button", { type: "button", class: "or-act", onclick: async () => {
      W.busy(share, true, "…");
      try { const f = await get(); await W.shareImage(f, f.name, shareText()); W.track?.("orders_share_one"); }
      catch { failed(); } finally { W.busy(share, false); } } }, "↗ ", tr("Share", "शेयर"));
    return el("div", { class: "or-pic" },
      el("a", { href: url, target: "_blank", rel: "noopener" }, el("img", { src: url, alt: tr(`Photo ${i + 1}`, `फ़ोटो ${i + 1}`), loading: "lazy" })),
      el("div", { class: "or-acts" }, save, share));
  }
  function saveAll(urls) {
    const zipBtn = el("button", { type: "button", class: "btn ghost block", onclick: async () => {
      W.busy(zipBtn, true, tr("Saving…", "सेव हो रहा है…"));
      try { const f = await files(urls); W.download(zipOf(await Promise.all(f.map(async (x) => [x.name, new Uint8Array(await x.arrayBuffer())]))), "shaadimovie-photos.zip"); W.track?.("orders_download_all", { n: f.length }); }
      catch { failed(); } finally { W.busy(zipBtn, false); } } }, tr(`Download all ${urls.length} (ZIP)`, `सभी ${urls.length} डाउनलोड (ZIP)`));
    const box = el("div", { class: "or-save" }, zipBtn);
    if (navigator.canShare && navigator.share) {
      const shareBtn = el("button", { type: "button", class: "btn primary block", onclick: async () => {
        W.busy(shareBtn, true, tr("Getting them ready…", "तैयार कर रहे हैं…"));
        try {
          const f = await files(urls);
          if (navigator.canShare({ files: f })) { await navigator.share({ files: f }).catch(() => {}); W.track?.("orders_save_all", { n: f.length }); }
          else zipBtn.click();
        } catch { failed(); } finally { W.busy(shareBtn, false); } } }, tr(`Save all ${urls.length} to my phone`, `सभी ${urls.length} फ़ोन में सेव करें`));
      box.prepend(shareBtn, el("p", { class: "muted small", style: "margin:6px 0 10px;text-align:center" }, tr("On iPhone, choose \"Save images\". On Android, choose Photos or Gallery.", "iPhone पर \"Save images\" चुनें। Android पर Photos या Gallery चुनें।")));
    }
    return box;
  }

  function render(data) {
    const pics = data?.pics || [], buys = data?.buys || [], other = others();
    const left = Number(data?.studio || 0), cards = Number(data?.create || 0);
    // back to the page they made their latest photo on (newest first); the pack choice opens there when they run out
    const more = PAGE[pics[0]?.app] || "/prewedding/";
    const kids = [el("h1", {}, tr("My orders", "मेरे ऑर्डर"))];
    if (view) kids.push(el("div", { class: "notice" }, "Owner view: this is the buyer's order page, as they see it. Nothing is saved on this phone."));
    if (!pass && !other.length) {
      kids.push(el("p", {}, tr("No orders on this phone yet. If you bought something on another phone, open the link in your receipt email.", "इस फ़ोन पर अभी कोई ऑर्डर नहीं। किसी दूसरे फ़ोन पर ख़रीदा था तो अपने रसीद वाले ईमेल का लिंक खोलें।")),
        el("a", { class: "btn primary", href: "/" }, tr("See everything we make", "हमारी सारी चीज़ें देखें")));
      return root.replaceChildren(...kids);
    }
    if (pass && (buys.length || left)) {
      kids.push(el("div", { class: "or-left" },
        el("b", {}, String(left)),
        el("span", {}, left === 1 ? tr("photo left to make", "फ़ोटो बनाना बाक़ी") : tr("photos left to make", "फ़ोटो बनाना बाक़ी"), cards ? el("small", { style: "display:block" }, tr(`+ ${cards} card downloads`, `+ ${cards} कार्ड डाउनलोड`)) : null),
        left ? el("a", { class: "btn primary", href: more }, tr("Make photos", "फ़ोटो बनाइए")) : el("a", { class: "btn primary", href: more, onclick: () => W.track?.("orders_get_more", { to: more }) }, tr("Make more", "और बनाइए"))));
      if (okLink && !here && !view) kids.push(el("div", { class: "notice" },
        el("p", { style: "margin:0 0 8px" }, tr("These are the photos from your receipt link. This phone also has its own photo pack.", "ये आपके रसीद लिंक वाली फ़ोटो हैं। इस फ़ोन का भी अपना फ़ोटो पैक है।")),
        el("button", { type: "button", class: "btn block", onclick: () => { W.setPass(okLink); here = true; W.track?.("orders_use_link"); W.toast(tr("Done: these photos are now on this phone.", "हो गया: ये फ़ोटो अब इस फ़ोन पर हैं।")); render(data); } },
          tr("Use these photos on this phone", "ये फ़ोटो इस फ़ोन पर इस्तेमाल करें")),
        el("p", { class: "muted small", style: "margin:8px 0 0" }, tr("The other pack isn't lost: its own receipt link still opens it.", "दूसरा पैक खोया नहीं है: उसकी अपनी रसीद का लिंक उसे खोलता है।"))));
    }
    if (pics.length) {
      kids.push(el("h2", {}, tr(`Photos you made (${pics.length})`, `आपकी बनाई फ़ोटो (${pics.length})`)),
        el("p", { class: "muted small" }, tr("On iPhone, tap Save, then \"Save Image\". On Android, choose Photos or Gallery.", "iPhone पर Save दबाएँ, फिर \"Save Image\"। Android पर Photos या Gallery चुनें।")),
        el("div", { class: "or-pics" }, pics.map((p, i) => photoCard(p.url, i))));
      if (pics.length >= 2) kids.push(saveAll(pics.map((p) => p.url)));
    } else if (pass && buys.length) {
      kids.push(el("p", { class: "muted" }, tr("Photos you make show up here as soon as they're made.", "आप जो फ़ोटो बनाएँगे, वे बनते ही यहाँ दिखेंगी।")));
    }
    // shown in the owner view too (it's the buyer's page as they see it), but not counted as a view of the offer
    if (pics.length || buys.length) {
      const u = W.filmUpsell("orders", { quiet: view, title: tr("Your real story, as a film", "आपकी असली कहानी, एक फ़िल्म में"), text: tr("Your story, our creation: you two in a 3D animated film, from 2 photos. See yourselves in it free before you pay.", "कहानी आपकी, रचना हमारी: आप दोनों 3D एनिमेटेड फ़िल्म में, 2 फ़ोटो से। पैसे देने से पहले मुफ़्त में देखिए।") });
      if (u) kids.push(u);
    }
    if (buys.length) {
      kids.push(el("h2", {}, tr("What you bought", "आपकी ख़रीदारी")),
        el("ul", { class: "or-list" }, buys.map((b) => el("li", {}, el("span", {}, b.product === "studio" ? (Number(b.credits) === 1 ? tr("1 photo", "1 फ़ोटो") : tr(`${b.credits} photos`, `${b.credits} फ़ोटो`)) : b.label, el("small", {}, day(b.at))), el("b", {}, `₹${b.rupees}`)))));
    }
    if (other.length) {
      kids.push(el("h2", {}, tr("Your films and videos", "आपकी फ़िल्में और वीडियो")),
        el("ul", { class: "or-list" }, other.map(([name, href, sub]) => el("li", {}, el("span", {}, name, el("small", {}, sub)), el("a", { href }, tr("Open", "खोलें") + " →")))));
    }
    kids.push(el("p", { class: "muted small", style: "margin-top:26px" }, tr("Something missing or wrong? Email shaadimovieai@gmail.com and we'll sort it out.", "कुछ छूटा या ग़लत लगा? shaadimovieai@gmail.com पर लिखें, हम ठीक कर देंगे।")));
    root.replaceChildren(...kids.filter(Boolean)); // a null child would show as the word "null"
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
