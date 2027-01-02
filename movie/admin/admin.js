/* Shaadi Movie admin: watch production, redo weak scenes, render title cards, assemble, approve and deliver.
   The admin key never lives in the code: you type it once and it stays in this browser only. */
(function () {
  const W = window.Wedding;
  const { el, toast } = W;
  const app = document.getElementById("app");
  const KEY = "ink-movie-admin";
  let timer;

  async function call(path, body) {
    const init = { method: body ? "POST" : "GET", headers: { "x-admin-key": localStorage.getItem(KEY) || "" } };
    if (body) { init.headers["content-type"] = "application/json"; init.body = JSON.stringify(body); }
    const res = await fetch(`${W.API}/api/wedding/${path}`, init);
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) { localStorage.removeItem(KEY); login(data.error); throw new Error(data.error); }
    if (!res.ok) throw Object.assign(new Error(data.error || `Error ${res.status}`), { data });
    return data;
  }
  // a null child would show as the word "null"
  { const root = document.getElementById("app"), put = root.replaceChildren.bind(root); root.replaceChildren = (...kids) => put(...kids.filter((k) => k != null)); }
  const when = (t) => (t ? new Date(t).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "");

  function login(msg) {
    clearTimeout(timer);
    const input = el("input", { type: "password", placeholder: "MOVIE_ADMIN_KEY", style: "width:100%;padding:12px;border:1px solid var(--line);border-radius:10px;font:inherit" });
    app.replaceChildren(el("div", { class: "panel", style: "max-width:420px;margin:40px auto" }, el("h2", {}, "Admin sign in"),
      msg ? el("div", { class: "notice bad" }, msg) : null, input,
      el("button", { class: "btn block", style: "margin-top:12px", type: "button", onclick: () => { localStorage.setItem(KEY, input.value.trim()); list().catch(() => {}); } }, "Sign in")));
  }
  document.getElementById("logout").onclick = () => { localStorage.removeItem(KEY); login(); };

  async function list() {
    clearTimeout(timer);
    if (!localStorage.getItem(KEY)) return login();
    history.replaceState(null, "", location.pathname);
    app.replaceChildren(el("p", {}, "Loading…"));
    const { orders } = await call("movie-admin?list=1");
    // films the automatic check is still handling don't need anyone
    const autoBusy = (o) => ["check", "checking", "assembling"].includes(o.auto);
    // what each paid film needs from you, most urgent first; the same things are emailed, but emails get lost
    const DAY = 864e5, ago = (t) => { const d = Math.floor((Date.now() - t) / DAY); return d < 1 ? "today" : d === 1 ? "yesterday" : `${d} days ago`; };
    const why = (o) => (!o.paidAt || o.refunded ? "" : o.refundReq ? `Asked for a refund ${ago(o.refundReq.at)}`
      : o.status === "failed" ? "The film failed" : o.changes && o.status !== "delivered" ? `Asked for changes ${o.askedAt ? ago(o.askedAt) : ""}`
      : ["review", "ready"].includes(o.status) && !autoBusy(o) ? "Held: look at it, then deliver" : o.photoAsk?.length ? "Waiting for another photo from them"
      : o.status === "approval" && Date.now() - (o.approvalAt || Date.now()) > 2 * DAY ? `Hasn't approved the characters; they were ready ${ago(o.approvalAt)}`
      : o.status === "delivered" && o.due > 0 && Date.now() - (o.deliveredAt || Date.now()) > 3 * DAY && Date.now() - o.deliveredAt < 30 * DAY ? `₹${o.due} still to come; delivered ${ago(o.deliveredAt)}` : "");
    const needs = orders.map((o) => [o, why(o)]).filter(([, w]) => w), waiting = needs.length;
    const paid = orders.filter((o) => o.paidAt);
    const revenue = paid.reduce((sum, o) => sum + (o.amount || 0), 0) / 100;
    const refs = {};
    paid.forEach((o) => { if (o.ref) refs[o.ref] = (refs[o.ref] || 0) + 1; });
    app.replaceChildren(el("h1", { style: "font-size:2rem" }, "Movie orders"),
      el("p", { class: "muted" }, `${orders.length} recent · ${waiting} need you · ${paid.length} paid · ₹${revenue.toLocaleString("en-IN")} taken`,
        " · ", el("a", { href: "#", style: "font-weight:700", onclick: (e) => { e.preventDefault(); sales(); } }, "All sales (photos, videos, films)"),
        " · ", el("a", { href: "#", onclick: (e) => { e.preventDefault(); leads(); } }, "First Look leads"),
        " · ", el("a", { href: "#", onclick: (e) => { e.preventDefault(); learning().catch((x) => alert(x.message)); } }, "Learning"),
        " · ", el("a", { href: "#", onclick: (e) => { e.preventDefault(); partners(); } }, "Partner payouts"),
        " · ", el("a", { href: "#", onclick: (e) => { e.preventDefault(); creators(); } }, "Creators"),
        " · ", el("a", { href: "#", onclick: (e) => { e.preventDefault(); photos(); } }, "Photos"),
        " · ", el("a", { href: "#", onclick: (e) => { e.preventDefault(); where(); } }, "Where from"),
        " · ", el("a", { href: "#", onclick: (e) => { e.preventDefault(); health(); } }, "System check")),
      needs.length ? el("div", { class: "notice bad" }, el("b", {}, "These need you"), ...needs.map(([o, w]) => el("div", { style: "margin-top:6px" }, el("a", { href: "#", style: "font-weight:700", onclick: (e) => { e.preventDefault(); detail(o.id); } }, o.names), ` · ${w}`))) : null,
      Object.keys(refs).length ? el("p", { class: "small muted" }, "Paid orders by partner link: ", Object.entries(refs).map(([r, n]) => `${r} ${n}`).join(" · ")) : null,
      orders.length ? el("table", { class: "a-list" }, el("tr", {}, ...["Couple", "Status", "Length", "AI cost", "Ordered", "Paid", "Email", "WhatsApp", "Partner", "Ads OK"].map((t) => el("th", {}, t))),
        ...orders.map((o) => el("tr", { onclick: () => detail(o.id) },
          el("td", {}, o.names), el("td", {}, el("span", { class: `badge ${o.status}` }, o.status),
            o.auto === "held" ? el("div", { class: "small" }, "⚠ held by the automatic check") : autoBusy(o) && o.status !== "delivered" ? el("div", { class: "small muted" }, "finishing by itself") : o.auto === "delivered" && o.status === "delivered" ? el("div", { class: "small muted" }, "sent automatically") : null,
            o.note ? el("div", { class: "small muted" }, o.note) : null, o.changes ? el("div", { class: "small" }, "⚠ changes asked") : null, o.studio ? el("div", { class: "small muted" }, `📸 studio ${o.studio}`) : null, o.due > 0 ? el("div", { class: "small" }, `half paid, ₹${o.due} to come`) : null, o.refundReq ? el("div", { class: "small over" }, `💸 refund asked: ${o.refundReq.reason}`) : null, o.approval && !o.approval.approvedAt && o.status === "approval" ? el("div", { class: "small muted" }, "waiting for them to approve the characters") : null),
          el("td", {}, (o.minutes === 0.25 ? "💌 invite" : o.minutes === 0.5 ? "30 sec" : o.minutes === 0.75 ? "45 sec" : `${o.minutes} min`)), el("td", { class: o.cost && o.cost.inr > o.cost.budgetInr ? "over" : "" }, o.cost ? `₹${o.cost.inr}` : ""), el("td", {}, when(o.created)), el("td", {}, o.paidAt ? when(o.paidAt) : "unpaid"), el("td", {}, o.email || ""), el("td", {}, o.phone || ""), el("td", {}, o.ref || "", o.creator ? el("div", { class: "small muted" }, `creator ${o.creator}${o.unbranded ? " · no end card" : ""}`) : null), el("td", {}, o.adsOk ? "✓ yes" : "no"))))
        : el("p", {}, "No orders yet."));
    timer = setTimeout(list, 60000);
  }

  // Everything sold, every product, newest first (api sales.js). Films also have the list above, with their controls.
  /// "Please delete my data": shows what would go, asks, then deletes. Can't be undone.
  async function eraseData(kind, id) {
    try {
      const d = await call("movie-admin", { action: "erasecheck", kind, id });
      if (!d.found) return alert("Nothing is left to delete for this one.");
      if (!confirm(`Delete everything about this customer? ${d.records} records, ${d.files} files, ${d.keptPhotos || 0} sets of photos they let us keep, ${d.notes || 0} learning notes and the copies of ${d.aiJobs} AI jobs. Their film, photos and links stop working. The sale (amount and date, no name) stays for your accounts. This can't be undone.`)) return;
      if (prompt("Type DELETE to go ahead.") !== "DELETE") return;
      const r = await call("movie-admin", { action: "erase", kind, id });
      alert(r.erased ? `Deleted.${r.problems?.length ? ` One thing to know: ${r.problems.join("; ")}.` : ""} The photos they uploaded to our AI provider delete themselves within 60 days.` : `Not deleted, try again: ${(r.problems || []).join("; ")}`);
      list();
    } catch (e) { alert(e.message); }
  }
  async function retryMake(id, btn) {
    btn.disabled = true;
    try { const r = await call("movie-admin", { action: "makeretry", id }); btn.replaceWith(el("span", {}, `started again (${r.make.status})`)); }
    catch (e) { alert(e.message); btn.disabled = false; }
  }

  async function sales() {
    clearTimeout(timer);
    app.replaceChildren(el("p", {}, "Loading…"));
    const d = await call("movie-admin?sales=1");
    const rs = (n) => `₹${(n || 0).toLocaleString("en-IN")}`;
    const kind = (r) => r.product === "studio" ? "📷 photos" : r.product === "make" ? "🎞 video app" : String(r.product || "").startsWith("movie") ? "🎬 film" : r.product || "";
    const state = (r) => {
      if (r.product === "studio" || r.product === "create") return el("span", {}, `${r.made} made · ${r.left} left of ${r.credits}`, r.link ? el("div", {}, el("a", { href: `${r.link}&view=1`, target: "_blank", rel: "noopener" }, "open their order page")) : null);
      if (r.film) return el("a", { href: "#", onclick: (e) => { e.preventDefault(); detail(r.film); } }, `${r.status || "film"}${r.names ? ` · ${r.names}` : ""}`);
      if (r.link) return el("span", {}, r.status || "", " ", r.status === "failed" && r.own ? el("button", { class: "btn small", type: "button", onclick: (e) => retryMake(r.own.id, e.currentTarget) }, "Retry") : null, " ", el("a", { href: r.link, target: "_blank", rel: "noopener" }, `open the ${r.what || "video"}`));
      return r.site ? `website ${r.site}` : "";
    };
    app.replaceChildren(
      el("p", {}, el("a", { href: "#", onclick: (e) => { e.preventDefault(); list(); } }, "← Orders")),
      el("h1", { style: "font-size:2rem" }, "All sales"),
      el("p", { class: "muted" }, `Today ${rs(d.today)} · last 7 days ${rs(d.week)} · last 30 days ${rs(d.month)}. Every paid order of every product, newest first. Names and links are kept 30 days; the amount and date stay.`),
      d.rows.length ? el("table", { class: "a-list" }, el("tr", {}, ...["Paid", "What", "₹", "Email", "Delivered", "From ad", "Order id"].map((t) => el("th", {}, t))),
        ...d.rows.map((r) => el("tr", {}, el("td", {}, when(r.at)), el("td", {}, el("div", {}, kind(r)), el("div", { class: "small muted" }, r.label || "")), el("td", {}, r.rupees ? rs(r.rupees) : "", r.refunded ? el("div", { class: "small over" }, `${rs(r.refunded)} refunded`) : null),
          el("td", {}, r.email || el("span", { class: "muted" }, "none given")), el("td", { class: "small" }, state(r)), el("td", { class: "small muted" }, r.ads || ""), el("td", { class: "small muted" }, r.id, r.own ? el("div", {}, el("a", { href: "#", onclick: (e) => { e.preventDefault(); eraseData(r.own.kind, r.own.id); } }, "delete their data")) : null))))
        : el("p", {}, "No sales yet."));
  }

  // What the orders teach us (api learn.js: notes without names) and the photos people let us keep (kept.js).
  async function learning() {
    clearTimeout(timer);
    const app = document.getElementById("app"); app.replaceChildren(el("p", {}, "Loading…"));
    const d = await call("movie-admin?learn=1"), k = d.kept;
    const tags = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${t.replace("_", " or ")} ${n}`).join(", ");
    const find = el("input", { type: "text", placeholder: "email, or the id in their link", style: "max-width:260px" });
    const kind = el("select", {}, ...[["mail", "Email (kept photos only)"], ["film", "Film id"], ["lead", "First Look id"], ["make", "Video app id"], ["pass", "Photo pass"]].map(([v, t]) => el("option", { value: v }, t)));
    app.replaceChildren(
      el("p", {}, el("a", { href: "#", onclick: (e) => { e.preventDefault(); list(); } }, "← Orders")),
      el("h1", { style: "font-size:2rem" }, "Learning"),
      el("p", { class: "muted" }, `${d.total} notes since ${when(d.from)}, kept with no end date. No names, contacts, links or photos in them. Films and First Looks are noted a few times a day.`),
      d.groups.length ? el("div", { style: "overflow-x:auto" }, el("table", { class: "a-list" }, el("tr", {}, ...["What", "Style", "How many", "Paid", "Faces right", "Faces wrong", "What was wrong", "Made again", "Failed", "Where it ended"].map((t) => el("th", {}, t))),
        ...d.groups.map((g) => el("tr", {}, ...[`${g.what}: ${g.app}`, g.style, g.n, g.paid || "", g.liked || "", g.notLiked || "", tags(g.wrong), g.again || "", g.failed || "", tags(g.end)].map((x) => el("td", { class: "small" }, g.style === "all" ? el("b", {}, String(x)) : String(x)))))))
        : el("p", {}, "No notes yet."),
      el("p", {}, el("button", { class: "btn small ghost", type: "button", onclick: () => { const a = el("a", { href: URL.createObjectURL(new Blob([JSON.stringify(d.rows, null, 1)], { type: "application/json" })), download: "shaadi-notes.json" }); a.click(); } }, "Download the notes")),
      el("h2", {}, "Photos people let us keep"),
      el("p", { class: "muted" }, k.on ? `${k.total} sets, ${k.mb} of ${k.maxMb} MB. Only from people who ticked the box. For making Shaadi Movie better only: don't share them, post them or use them in ads.` : "Off: there is no file store connected, or MOVIE_KEEP_PHOTOS is 0."),
      ...k.rows.map((r) => { const box = el("div", { class: "panel", style: "padding:12px;margin-bottom:8px" }, `${when(r.at)} · ${r.app} · ${r.n} pictures `, el("button", { class: "btn small ghost", type: "button", onclick: async (e) => { e.target.disabled = true; try { const o = await call(`movie-admin?kept=${r.id}`); e.target.remove(); box.append(el("div", { style: "display:flex;gap:8px;flex-wrap:wrap;margin-top:8px" }, ...o.photos.map((p) => el("figure", { style: "margin:0" }, el("img", { src: p.src, style: "width:150px;height:190px;object-fit:cover;border-radius:8px" }), el("figcaption", { class: "small muted" }, p.role))))); } catch (x) { alert(x.message); e.target.disabled = false; } } }, "Show")); return box; }),
      el("h2", {}, "Someone asks us to delete theirs"),
      el("p", { class: "muted" }, "For people whose order is already gone from the lists. Everyone else: use \"delete their data\" next to their order, which also deletes these."),
      el("p", {}, kind, " ", find, " ", el("button", { class: "btn small ghost", type: "button", onclick: () => find.value.trim() && eraseData(kind.value, find.value.trim()) }, "Look and delete")));
  }

  // Every photo-product attempt from the last 30 days: what was uploaded, what the AI made, or why it failed.
  async function photos(app = "", failed = false) {
    clearTimeout(timer);
    document.getElementById("app").replaceChildren(el("p", {}, "Loading…"));
    const d = await call(`movie-admin?photos=1&app=${encodeURIComponent(app)}${failed ? "&failed=1" : ""}`);
    const pick = el("select", { onchange: () => photos(pick.value, fail.checked) }, el("option", { value: "" }, "All products"),
      ...d.byApp.map((b) => el("option", { value: b.app, selected: b.app === app }, b.app)));
    const fail = el("input", { type: "checkbox", checked: failed, onchange: () => photos(pick.value, fail.checked) });
    const thumb = (u) => u ? el("a", { href: u, target: "_blank", rel: "noopener" }, el("img", { src: u, loading: "lazy", style: "width:110px;height:110px;object-fit:cover;border-radius:8px;background:#eee" })) : el("div", { style: "width:110px;height:110px;border-radius:8px;background:#f3e3e3;display:grid;place-items:center;font-size:12px" }, "no picture");
    document.getElementById("app").replaceChildren(
      el("p", {}, el("a", { href: "#", onclick: (e) => { e.preventDefault(); list(); } }, "← Orders")),
      el("h1", { style: "font-size:2rem" }, "Photos"),
      el("p", { class: "muted" }, `Every photo-product attempt, kept ${d.days} days then deleted by itself. Showing the newest ${d.rows.length} of ${d.total}. Tap a picture to open it full size.`),
      d.byApp.length ? el("table", { class: "a-list" }, el("tr", {}, ...["Last 7 days", "Made", "Failed", "Failed %"].map((t) => el("th", {}, t))),
        ...d.byApp.map((b) => el("tr", {}, el("td", {}, b.app), el("td", {}, String(b.made)), el("td", {}, String(b.failed)), el("td", {}, `${Math.round((100 * b.failed) / Math.max(1, b.made + b.failed))}%`)))) : null,
      el("p", {}, pick, " ", el("label", {}, fail, " only failed ones")),
      d.rows.length ? el("div", { style: "display:grid;gap:12px" }, ...d.rows.map((r) => el("div", { class: "panel", style: "display:flex;gap:10px;align-items:flex-start;flex-wrap:wrap;padding:12px" },
        ...r.inputs.map(thumb), el("div", { style: "align-self:center;font-size:20px" }, "→"), r.ok ? thumb(r.out) : thumb(""),
        el("div", { class: "small", style: "min-width:180px;flex:1" }, el("b", {}, r.app), r.style ? el("div", {}, r.style) : null, r.subject && r.subject !== "any" ? el("div", {}, `for: ${r.subject}`) : null,
          el("div", { class: "muted" }, `${when(r.at)} · ${Math.round(r.ms / 1000)}s${r.provider ? ` · ${r.provider}` : ""}${r.credits > 1 ? ` · ${r.credits} credits` : ""}`),
          r.ok ? null : el("div", { class: "over" }, `Failed (credit returned): ${r.error}`))))) : el("p", {}, "Nothing yet."));
  }

  // Which keys are set (names only), whether films are on fal or the backup (Replicate), and a one-tap test of the backup.
  async function health() {
    clearTimeout(timer);
    app.replaceChildren(el("p", {}, "Loading…"));
    const h = await call("movie-admin?health=1");
    const out = el("div", {}), log = el("ul", { class: "small muted" });
    const row = (name, ok, extra = "") => el("tr", {}, el("td", {}, name), el("td", {}, ok ? "✓" : "✗ missing"), el("td", { class: "small muted" }, extra));
    const test = el("button", { class: "btn", type: "button", onclick: async () => {
      test.disabled = true; test.textContent = "Testing… (up to a minute)";
      try {
        const r = await call("movie-admin", { action: "backuptest" });
        const line = (label, x) => el("li", {}, `${x?.ok ? "✓" : "✗"} ${label}`, x && !x.ok ? el("div", { class: "small" }, x.error || "") : null,
          x?.url ? el("div", { class: "small" }, el("a", { href: x.url, target: "_blank", rel: "noopener" }, "open file")) : null);
        out.replaceChildren(el("div", { class: `notice ${r.ok ? "" : "bad"}` }, r.ok ? "The backup works: if fal fails, films carry on by themselves." : (r.note || "The backup isn't ready yet: see below.")),
          el("ul", {}, line(`fal.ai: ${r.fal?.ok ? "working" : "not working"}`, r.fal), line("File storage (Vercel Blob)", r.storage), line("Video tools on our own server", r.ownServerVideo), line("Replicate (made one short voice line, about ₹0.1)", r.replicate)));
      } catch (e) { out.replaceChildren(el("div", { class: "notice bad" }, e.message)); }
      test.disabled = false; test.textContent = "Test the backup again";
    } }, "Test the backup");
    app.replaceChildren(el("p", {}, el("a", { href: "#", onclick: (e) => { e.preventDefault(); list(); } }, "← Orders")),
      el("h1", { style: "font-size:2rem" }, "System check"),
      el("div", { class: `notice ${h.usingBackup ? "bad" : ""}` }, h.usingBackup ? `Films are being made on the backup (Replicate) because fal failed: ${h.falDownBecause || "switched on by hand"}` : "Films are made on fal.ai. If fal fails, they move to the backup by themselves."),
      el("table", { class: "a-list" }, el("tr", {}, ...["Key", "", ""].map((t) => el("th", {}, t))),
        ...Object.entries(h.set).map(([k, ok]) => row(k, ok, k === "REPLICATE_API_TOKEN" ? "the backup for fal (replicate.com)" : k === "BLOB_READ_WRITE_TOKEN" ? "file storage for the backup" : ""))),
      el("p", { style: "margin-top:16px" }, test), out,
      el("h2", {}, "Running by itself"),
      el("ul", {},
        el("li", {}, h.lastSweep ? `Last full check of payments, films and emails: ${when(h.lastSweep.at)}${Object.keys(h.lastSweep.errors || {}).length ? `. Trouble with: ${Object.entries(h.lastSweep.errors).map(([k, v]) => `${k} (${v})`).join("; ")}` : ", no trouble"}.` : "No check has run yet."),
        el("li", {}, h.paidWaiting ? `${h.paidWaiting} paid order(s) are still being unlocked.` : "Every paid order is unlocked."),
        el("li", {}, h.backupOn ? (h.lastBackup ? el("span", {}, `Last backup: ${when(h.lastBackup.at)}, ${h.lastBackup.keys} records${h.lastBackup.checkedAt ? ", restored into a test copy to check it" : ", not checked yet"}. `, el("a", { href: h.lastBackup.url }, "file (locked)")) : "No backup yet.") : "Daily backup is off (MOVIE_BACKUP is 0 on Vercel, or there is no file store).")),
      el("h2", {}, "What was done on this page"), log);
    const a = await call("movie-admin?audit=1");
    log.replaceChildren(...(a.rows.length ? a.rows.slice(0, 60).map((x) => el("li", {}, `${when(x.at)} · ${x.action}${x.field ? ` ${x.field}` : ""} · ${x.id || ""} · ${x.where}`)) : [el("li", {}, "Nothing yet.")]));
  }


  // The First Look as the couple saw it: their picture with names, "OUR SHAADI FILM · Coming soon" and our site,
  // drawn the same way as on the order page (movie.js jhalakPoster). First tap draws it; then Share (phone) or Save.
  const POSTER = { bg: ["#7A1F2B", "#3E0E16"], ink: "#FBF6EC", gold: "#D7B263", soft: "rgba(215,178,99,.55)" };
  async function drawPoster(l) {
    const lang = l.lang === "hi" ? "hi" : l.lang === "hg" ? "hg" : "en";
    const T = (en, hi, hg) => (lang === "hi" ? hi : lang === "hg" ? hg : en);
    const anniv = l.kind === "anniversary";
    const title = anniv ? T("AN ANNIVERSARY FILM", "सालगिरह की फ़िल्म", "SAALGIRAH KI FILM") : T("OUR SHAADI FILM", "हमारी शादी फ़िल्म", "HAMARI SHAADI FILM");
    const names = String(l.names || "").replace(/^\?? ?& ?\??$/, "").trim();
    const pic = await createImageBitmap(await (await fetch(l.firstLook.image)).blob());
    if (document.fonts?.load) await Promise.all([document.fonts.load('92px "Rozha One"'), document.fonts.load('92px "Rozha One"', "दुल्हन"), document.fonts.load("600 40px Mukta")]).catch(() => {});
    const W0 = 1080, ih = Math.round(pic.height * W0 / pic.width), band = 380, H0 = ih + band;
    const c = document.createElement("canvas"); c.width = W0; c.height = H0;
    const g = c.getContext("2d"), t = POSTER;
    const grd = g.createRadialGradient(W0 / 2, ih + band * 0.4, 40, W0 / 2, ih + band / 2, W0 * 0.8);
    grd.addColorStop(0, t.bg[0]); grd.addColorStop(1, t.bg[1]);
    g.fillStyle = grd; g.fillRect(0, 0, W0, H0);
    g.drawImage(pic, 0, 0, W0, ih);
    const fade = g.createLinearGradient(0, ih - 160, 0, ih); fade.addColorStop(0, "rgba(62,14,22,0)"); fade.addColorStop(1, t.bg[0]);
    g.fillStyle = fade; g.fillRect(0, ih - 160, W0, 160);
    g.strokeStyle = t.soft; g.lineWidth = 2; g.strokeRect(28, 28, W0 - 56, H0 - 56);
    g.textAlign = "center"; g.fillStyle = t.ink;
    const face = (n) => `${n}px "Rozha One", "Tiro Devanagari Hindi", Georgia, serif`;
    let size = 92; g.font = face(size);
    while (g.measureText(names).width > 940 && size > 40) { size -= 4; g.font = face(size); }
    g.fillText(names, W0 / 2, ih + 120);
    g.strokeStyle = t.gold; g.lineWidth = 2; g.beginPath(); g.moveTo(W0 / 2 - 90, ih + 158); g.lineTo(W0 / 2 + 90, ih + 158); g.stroke();
    g.fillStyle = t.gold; g.font = "600 46px Mukta, sans-serif";
    if ("letterSpacing" in g && lang !== "hi") g.letterSpacing = "6px";
    g.fillText(title, W0 / 2, ih + 228);
    if ("letterSpacing" in g) g.letterSpacing = "0px";
    g.fillStyle = t.ink; g.font = "600 38px Mukta, sans-serif";
    g.fillText(T("Coming soon", "जल्द आ रही है", "Jald aa rahi hai"), W0 / 2, ih + 282);
    g.globalAlpha = 0.7; g.font = "400 26px Mukta, sans-serif";
    g.fillText(`shaadimovie.com · ${T("Made with AI", "AI से बनी", "AI se bani")}`, W0 / 2, ih + 336);
    return new Promise((res) => c.toBlob(res, "image/jpeg", 0.88));
  }
  function posterBtn(l) {
    const box = el("div", { style: "margin-top:4px" });
    const make = el("button", { class: "btn small ghost", type: "button", onclick: async () => {
      W.busy(make, true, "Making…");
      try {
        const blob = await drawPoster(l);
        const file = new File([blob], `first-look-${String(l.names || "couple").replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.jpg`, { type: "image/jpeg" });
        const url = URL.createObjectURL(blob);
        const canShare = (() => { try { return Boolean(navigator.canShare && navigator.canShare({ files: [file] })); } catch { return false; } })();
        box.replaceChildren(
          el("a", { href: url, target: "_blank", rel: "noopener" }, el("img", { src: url, alt: "Poster", style: "width:66px;border-radius:4px;display:block" })),
          canShare ? el("button", { class: "btn small", type: "button", onclick: () => navigator.share({ files: [file] }).catch(() => {}) }, "Share") : null,
          el("a", { class: "btn small ghost", href: url, download: file.name }, "Save"));
      } catch (e) { toast("Couldn't make the poster: the picture may have been deleted (kept 30 days)."); W.busy(make, false); }
    } }, "Poster");
    box.append(make);
    return box;
  }

  // Where First Looks, orders and money come from: by state, the state page (?s=), source, ad campaign / ad set / ad, phone.
  async function where(days = 30) {
    clearTimeout(timer);
    app.replaceChildren(el("p", {}, "Loading…"));
    const { rows } = await call(`movie-admin?where=1&days=${days}`);
    const titles = { state: "By state", page: "By state page (?s=)", source: "By source", campaign: "By ad campaign", adset: "By ad set", ad: "By ad", device: "By phone", "test group": "By test group (A/B switch)", "for whom": "By who it's for" };
    const rs = (n) => `₹${Math.round(n || 0).toLocaleString("en-IN")}`;
    const pick = el("p", {}, "Last ", ...[7, 30, 90].flatMap((d) => [el("a", { href: "#", style: d === days ? "font-weight:700" : "", onclick: (e) => { e.preventDefault(); where(d); } }, `${d} days`), " "]));
    const table = (kind) => {
      const rs2 = rows.filter((r) => r.kind === kind);
      if (!rs2.length) return null;
      return [el("h2", {}, titles[kind]), el("table", { class: "tbl" },
        el("tr", {}, ...["", "First Looks", "Posters bought", "Orders started", "Paid films", "Rupees", "Paid per First Look"].map((h) => el("th", {}, h))),
        ...rs2.map((r) => el("tr", {}, el("td", {}, r.key), el("td", {}, String(r.leads)), el("td", {}, String(r.extras || 0)), el("td", {}, String(r.orders)), el("td", {}, String(r.paid)), el("td", {}, rs(r.rupees)),
          el("td", {}, r.leads ? `${Math.round((100 * r.paid) / r.leads)}%` : "–"))))];
    };
    app.replaceChildren(el("h1", { style: "font-size:2rem" }, "Where from"),
      el("p", { class: "small" }, "State and city come from the visitor's connection (rough, never an exact place). Saved from 14 Dec 2026, so older First Looks and orders show as (unknown). Paid excludes refunds. Rupees include HD posters and living posters bought after a First Look, and only the half paid so far for films paid in two parts."),
      pick, ...Object.keys(titles).flatMap((k) => table(k) || []));
  }

  // Partner payouts: one row per ?ref= partner. A partner earns their share of a film once it was delivered more than
  // 7 days ago (the money-back window) and wasn't refunded. "Mark as paid" keeps a note (date + amount) so nobody is paid twice.
  async function partners(data) {
    clearTimeout(timer);
    if (!data) { app.replaceChildren(el("p", {}, "Loading…")); data = await call("movie-admin?partners=1"); }
    const { pct, waitDays, partners: rows } = data;
    const rs = (n) => `₹${Math.round(n || 0).toLocaleString("en-IN")}`;
    const day = (t) => (t ? new Date(t + 5.5 * 3600e3).toISOString().slice(0, 10) : "");
    const today = day(Date.now());
    const lastPaid = (r) => (r.payouts.length ? r.payouts[r.payouts.length - 1] : null);
    const csv = () => {
      const q = (v) => `"${String(v ?? "").replace(/^(?=[=+\-@\t\r])/, "'").replace(/"/g, '""')}"`; // no cell may run as a formula
      const head = ["Partner", "Link", "Paid orders", "Couples paid (Rs)", "Refunded", "Still in 7-day window or not delivered", `Earned ${pct}% (Rs)`, "Paid to partner (Rs)", "Owed now (Rs)", "Last payout date", "Last payout (Rs)", "All payouts"];
      const lines = [head, ...rows.map((r) => [r.ref, `https://shaadimovie.com/?ref=${r.ref}&code=SHAADI10`, r.orders, r.paidRupees, r.refunded, r.waiting, r.earned, r.paidOut, r.owed, lastPaid(r)?.date || "", lastPaid(r)?.rupees || "", r.payouts.map((p) => `${p.date} Rs ${p.rupees}${p.note ? ` (${p.note})` : ""}`).join("; ")])];
      const blob = new Blob([lines.map((l) => l.map(q).join(",")).join("\r\n")], { type: "text/csv" });
      const a = el("a", { href: URL.createObjectURL(blob), download: `partner-payouts-${today}.csv` }); document.body.append(a); a.click(); a.remove();
    };
    const salesCsv = () => {
      const q = (v) => `"${String(v ?? "").replace(/^(?=[=+\-@\t\r])/, "'").replace(/"/g, '""')}"`; // no cell may run as a formula
      const lines = [["Partner", "Film", "Couple", "Kind", "Length (min)", "Code", "Paid (Rs)", "Paid on", "Delivered on", "Refunded on", "Counts?", `Partner ${pct}% (Rs)`],
        ...rows.flatMap((r) => r.sales.map((x) => [r.ref, x.id, x.names, x.kind, x.minutes, x.code, x.rupees, day(x.paidAt), day(x.deliveredAt), day(x.refundedAt), x.state, x.commission]))];
      const blob = new Blob([lines.map((l) => l.map(q).join(",")).join("\r\n")], { type: "text/csv" });
      const a = el("a", { href: URL.createObjectURL(blob), download: `partner-orders-${today}.csv` }); document.body.append(a); a.click(); a.remove();
    };
    const payForm = (r) => {
      const amt = el("input", { type: "number", min: "1", step: "1", inputmode: "numeric", value: r.owed > 0 ? String(r.owed) : "", placeholder: "₹", style: "width:90px" });
      const date = el("input", { type: "date", value: today, style: "width:150px" });
      const note = el("input", { type: "text", maxlength: "140", placeholder: "note (UPI ref…)", style: "width:130px" });
      const go = el("button", { class: "btn small", type: "button", onclick: async () => {
        const n = Math.round(Number(amt.value));
        if (!(n > 0)) return toast("Type the amount you paid, in rupees.");
        if (!confirm(`Note that you paid ${r.ref} ₹${n.toLocaleString("en-IN")} on ${date.value}?`)) return;
        go.disabled = true;
        try { partners(await call("movie-admin", { action: "partnerpaid", ref: r.ref, rupees: n, date: date.value, note: note.value })); toast("Noted."); }
        catch (e) { go.disabled = false; toast(e.message); }
      } }, "Mark as paid");
      return el("div", { class: "small", style: "display:flex;gap:4px;flex-wrap:wrap;align-items:center" }, amt, date, note, go);
    };
    const undo = (r) => el("a", { href: "#", class: "small", onclick: async (e) => {
      e.preventDefault();
      const p = lastPaid(r);
      if (!p || !confirm(`Take back the last payout note for ${r.ref} (₹${p.rupees} on ${p.date})?`)) return;
      try { partners(await call("movie-admin", { action: "partnerundo", ref: r.ref })); } catch (err) { toast(err.message); }
    } }, "undo last");
    const tot = rows.reduce((t, r) => ({ orders: t.orders + r.orders, paid: t.paid + r.paidRupees, owed: t.owed + Math.max(0, r.owed) }), { orders: 0, paid: 0, owed: 0 });
    app.replaceChildren(el("p", {}, el("a", { href: "#", onclick: (e) => { e.preventDefault(); list(); } }, "← Orders")),
      el("h1", { style: "font-size:2rem" }, "Partner payouts"),
      el("p", { class: "muted" }, `${tot.orders} paid films from partner links · couples paid ${rs(tot.paid)} · owed now ${rs(tot.owed)}. `,
        `A partner earns ${pct}% of what the couple paid, once the film was delivered more than ${waitDays} days ago and wasn't refunded. Refunded films don't count.`),
      el("p", {}, el("button", { class: "btn ghost small", type: "button", onclick: csv }, "Download CSV (one row per partner)"), " ",
        el("button", { class: "btn ghost small", type: "button", onclick: salesCsv }, "Download CSV (every order)")),
      rows.length ? el("table", { class: "a-list" },
        el("tr", {}, ...["Partner", "Paid orders", "Couples paid", "Refunded", "Waiting", `Earned (${pct}%)`, "Paid so far", "Owed now", "Mark as paid"].map((t) => el("th", {}, t))),
        ...rows.map((r) => el("tr", {},
          el("td", {}, el("b", {}, r.ref), el("div", { class: "small muted" }, `?ref=${r.ref}&code=SHAADI10`),
            r.sales.length ? el("details", { class: "small" }, el("summary", {}, `${r.sales.length} order${r.sales.length > 1 ? "s" : ""}`),
              ...r.sales.map((x) => el("div", {}, `${day(x.paidAt)} · ${x.names} · ${rs(x.rupees)}${x.code ? ` (${x.code})` : ""} · ${x.state}${x.commission ? ` · ${rs(x.commission)}` : ""}`))) : null),
          el("td", {}, String(r.orders)), el("td", {}, rs(r.paidRupees)), el("td", {}, r.refunded ? String(r.refunded) : ""),
          el("td", { title: "Paid films not delivered yet or still inside the 7-day money-back window" }, r.waiting ? String(r.waiting) : ""),
          el("td", {}, rs(r.earned)),
          el("td", {}, rs(r.paidOut), ...r.payouts.slice(-3).map((p) => el("div", { class: "small muted" }, `${p.date}: ${rs(p.rupees)}${p.note ? ` · ${p.note}` : ""}`)), r.payouts.length ? undo(r) : null),
          el("td", { class: r.owed > 0 ? "over" : "" }, el("b", {}, rs(r.owed)), r.owed < 0 ? el("div", { class: "small" }, "paid ahead") : null),
          el("td", {}, payForm(r)))))
        : el("p", {}, "No partner orders yet."));
  }

  // Creators (wholesale): applications from shaadimovie.com/creators/ and approved creators. Approving makes the
  // creator's own code (40% off films) and emails it to them with the private link to their studio page (/my-studio/).
  async function creators(data) {
    clearTimeout(timer);
    if (!data) { app.replaceChildren(el("p", {}, "Loading…")); data = await call("movie-admin?creators=1"); }
    const { pct, apps, creators: list } = data;
    const rs = (n) => `₹${Math.round(n || 0).toLocaleString("en-IN")}`;
    const act = async (body, btn) => { if (btn) btn.disabled = true; try { const r = await call("movie-admin", body); creators(r); toast(r.mailed === true ? "Saved, and the email is sent." : r.mailed === false ? "Saved, but the email didn't go. Use \"Write it yourself\"." : "Saved."); } catch (e) { if (btn) btn.disabled = false; toast(e.message); } };
    const contact = (x) => el("div", { class: "small" }, x.email, x.phone ? ` · ${x.phone}` : "", x.insta ? " · " : "", x.insta ? (/^@?[A-Za-z0-9._]+$/.test(x.insta) ? el("a", { href: `https://www.instagram.com/${x.insta.replace(/^@/, "")}/`, target: "_blank", rel: "noopener" }, x.insta) : x.insta) : "");
    const mailTo = (c) => `mailto:${encodeURIComponent(c.email)}?subject=${encodeURIComponent("Your Shaadi Movie creator code")}&body=${encodeURIComponent(`Hi ${c.name},\n\nThanks for applying. Your creator code is ${c.code}: it takes ${pct}% off every Shaadi Movie film.\n\nOpen this link once on your phone and the code stays saved: https://shaadimovie.com/?code=${c.code}\nFor each new couple, start fresh here: https://shaadimovie.com/?new=1\n${c.unbranded ? "\nYour films will be made without the Shaadi Movie end card.\n" : ""}\nPlease don't post the code publicly.\n\nShaadi Movie`)}`;
    const pending = apps.filter((a) => !a.code);
    const appRow = (a) => {
      const code = el("input", { type: "text", maxlength: "24", placeholder: "code (optional)", style: "width:130px;text-transform:uppercase" });
      const nb = el("input", { type: "checkbox", checked: Boolean(a.unbranded) });
      const ok = el("button", { class: "btn small", type: "button", onclick: () => { if (confirm(`Approve ${a.name}? This makes their ${pct}%-off code.`)) act({ action: "creatorapprove", app: a.id, code: code.value.trim(), unbranded: nb.checked }, ok); } }, "Approve");
      const no = el("button", { class: "btn ghost small", type: "button", onclick: () => act({ action: "creatordecline", app: a.id }, no) }, a.status === "declined" ? "Undo decline" : "Decline");
      return el("tr", { style: a.status === "declined" ? "opacity:.55" : "" },
        el("td", {}, el("b", {}, a.name), el("div", { class: "small muted" }, `${a.work}${a.city ? `, ${a.city}` : ""} · ${when(a.at)}`), contact(a), a.note ? el("div", { class: "small" }, `“${a.note}”`) : null),
        el("td", {}, a.perMonth || ""),
        el("td", {}, a.unbranded ? "asks for no end card" : ""),
        el("td", {}, a.status === "declined" ? el("div", { class: "small" }, "declined") : el("div", { style: "display:flex;gap:6px;flex-wrap:wrap;align-items:center" }, code, el("label", { class: "small" }, nb, " no end card"), ok), no));
    };
    const crRow = (c) => el("tr", { style: c.active === false ? "opacity:.55" : "" },
      el("td", {}, el("b", {}, c.code), el("div", {}, c.name), contact(c), el("div", { class: "small muted" }, `approved ${when(c.approvedAt)}`)),
      el("td", {}, String(c.films)), el("td", {}, rs(c.rupees)),
      el("td", {}, el("label", { class: "small" }, el("input", { type: "checkbox", checked: Boolean(c.unbranded), onchange: (e) => act({ action: "creatorset", code: c.code, unbranded: e.target.checked }) }), " films without our end card")),
      el("td", {}, el("label", { class: "small" }, el("input", { type: "checkbox", checked: c.active !== false, onchange: (e) => { if (e.target.checked || confirm(`Switch off ${c.code}? It stops working at once.`)) act({ action: "creatorset", code: c.code, active: e.target.checked }); else e.target.checked = true; } }), " code works")),
      el("td", {}, c.logoAsked && !c.unbranded ? el("div", { class: "small over" }, "asks for films without our end card") : null,
        el("button", { class: "btn small", type: "button", onclick: (e) => { if (confirm(`Email ${c.code} and the studio page link to ${c.email}?`)) act({ action: "creatormail", code: c.code }, e.currentTarget); } }, c.mailedAt ? "Email their page again" : "Email their code and page"),
        el("div", { class: "small muted" }, c.mailedAt ? `emailed ${when(c.mailedAt)}` : "not emailed yet"), el("a", { class: "small", href: mailTo(c) }, "Write it yourself")));
    app.replaceChildren(el("p", {}, el("a", { href: "#", onclick: (e) => { e.preventDefault(); list(); } }, "← Orders")),
      el("h1", { style: "font-size:2rem" }, "Creators"),
      el("p", { class: "muted" }, `Applications from shaadimovie.com/creators/. Approving makes the creator's own code: ${pct}% off every film length (not the video invite). They get the code and their studio page by email the moment you approve. "Films without our end card" applies to films paid after you switch it on.`),
      el("h2", {}, `Applications (${pending.filter((a) => a.status !== "declined").length} waiting)`),
      pending.length ? el("table", { class: "a-list" }, el("tr", {}, ...["Who", "Films a month", "Branding", "Approve"].map((t) => el("th", {}, t))), ...pending.map(appRow)) : el("p", {}, "No applications waiting."),
      el("h2", {}, `Approved creators (${list.length})`),
      list.length ? el("table", { class: "a-list" }, el("tr", {}, ...["Creator", "Paid films", "Paid to us", "End card", "Code", ""].map((t) => el("th", {}, t))), ...list.map(crRow)) : el("p", {}, "None yet."));
  }

  // People who gave their number before their free First Look. Follow up by hand, and only with "remind me" ticked.
  async function leads() {
    clearTimeout(timer);
    app.replaceChildren(el("p", {}, "Loading…"));
    const { leads, firstLooks: fl } = await call("movie-admin?leads=1");
    const wa = (l) => {
      const d = (l.phone || "").replace(/\D/g, ""); const num = d.length === 10 ? `91${d}` : d;
      const msg = l.lang === "hi" ? `नमस्ते! आपने Shaadi Movie पर ${l.names} की फ़िल्म शुरू की थी। फ़िल्म पूरी करनी हो तो यहाँ से: https://shaadimovie.com/` : l.lang === "hg" ? `Namaste! Aapne Shaadi Movie pe ${l.names} ki film shuru ki thi. Film poori karni ho to yahan se: https://shaadimovie.com/` : `Hi! You started ${l.names}'s film on Shaadi Movie. If you'd like to finish it, it's here: https://shaadimovie.com/`;
      return `https://wa.me/${num}?text=${encodeURIComponent(msg)}`;
    };
    // What they uploaded for the First Look (kept 30 days) and what they picked. Older leads (before Dec 12) have none.
    const thumb = (src, alt) => el("a", { href: src, target: "_blank", rel: "noopener", style: "display:inline-block" }, el("img", { src, alt, title: alt, style: "display:inline-block;width:44px;height:58px;object-fit:cover;border-radius:4px;vertical-align:middle;margin-right:4px", onerror: (e) => { e.target.replaceWith(document.createTextNode("deleted ")); } }));
    const theirPhotos = (f) => {
      if (!f || !f.photos) return "";
      const c = f.choices || {};
      const notes = [c.look, c.style, c.format === "wide" ? "wide" : "", c.brideLooks ? `bride: ${c.brideLooks}` : "", c.groomLooks ? `groom: ${c.groomLooks}` : ""].filter(Boolean).join(" · ");
      return el("div", {}, el("div", { style: "display:flex;gap:2px" }, thumb(f.photos.bride, "Bride's photo"), thumb(f.photos.groom, "Groom's photo")), notes ? el("div", { class: "muted", style: "font-size:.8rem;max-width:220px" }, notes) : null);
    };
    // "Do they look like you?" answers: 👍 / 👎 with what was off, and whether the free fix-up was used
    const TAG = { skin: "skin colour", face: "face", hair_face: "glasses/beard", hair: "hair", age: "age", body: "body" };
    const verdict = (fb) => !fb ? "" : fb.like ? "👍 looks like us" : `👎 ${fb.whose !== "both" ? `${fb.whose}: ` : ""}${[...(fb.tags || []).map((t) => TAG[t] || t), fb.note ? `"${fb.note}"` : ""].filter(Boolean).join(", ") || "not quite"}`;
    const likeness = (f) => {
      if (!f || (!f.feedback && !f.redone)) return null;
      const rows = (f.feedbacks || (f.feedback ? [f.feedback] : [])).map((fb) => el("div", {}, `${fb.afterRedo ? "after fix: " : ""}${verdict(fb)}`));
      return el("div", { style: "font-size:.8rem;max-width:240px;margin-top:4px" }, ...rows,
        f.redone ? el("div", { class: "muted" }, "fixed once", f.firstImage ? [" (first: ", el("a", { href: f.firstImage, target: "_blank", rel: "noopener" }, "picture"), ")"] : "") : null);
    };
    const asked = leads.map((l) => l.firstLook?.feedbacks?.[0] || l.firstLook?.feedback).filter(Boolean);
    const finals = leads.map((l) => l.firstLook?.feedback).filter(Boolean);
    const tagCount = {}; asked.filter((f) => !f.like).forEach((f) => (f.tags || []).forEach((t) => { tagCount[t] = (tagCount[t] || 0) + 1; }));
    const top = Object.entries(tagCount).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t, n]) => `${TAG[t] || t} ${n}`).join(", ");
    const pct = (a, n) => (n ? Math.round((a / n) * 100) : 0);
    const likeLine = asked.length ? el("p", {}, el("b", {}, "Do they look like you? "),
      `${asked.length} answered: ${pct(asked.filter((f) => f.like).length, asked.length)}% said yes first time`,
      `, ${pct(finals.filter((f) => f.like).length, finals.length)}% in their last answer (after a fix-up)`,
      top ? `. Most said off: ${top}.` : ".") : null;
    // Day by day (India time): what the free First Looks cost, and how far those people got.
    // Spend is at list price, counted from Dec 12, 2026; earlier days show pictures × the first-try price.
    const istDay = (t) => new Date(t + 5.5 * 3600_000).toISOString().slice(0, 10);
    const dayTable = (f) => {
      const rows = f.perDay.map(([d, pics], i) => {
        const sp = (f.spend || [])[i] || {};
        const est = !sp.inr && pics > 0;
        const inr = sp.inr || pics * f.priceInr;
        const ls = leads.filter((l) => istDay(l.at) === d);
        const made = ls.filter((l) => l.firstLook?.status === "ok");
        return { d, label: i === 0 ? "Today" : i === 1 ? "Yesterday" : d.slice(5), pics, inr, est, sp, leads: ls.length, made: made.length,
          liked: made.filter((l) => l.firstLook?.feedback?.like).length, started: ls.filter((l) => l.order).length, paid: ls.filter((l) => l.order === "paid").length };
      });
      const tot = rows.reduce((t, r) => ({ inr: t.inr + r.inr, made: t.made + r.made, paid: t.paid + r.paid }), { inr: 0, made: 0, paid: 0 });
      const rs = (n) => `₹${Math.round(n).toLocaleString("en-IN")}`;
      const cell = (v, b) => el("td", { style: `padding:2px 10px 2px 0;${b ? "font-weight:600" : ""}` }, v);
      return el("div", {},
        el("b", {}, "Free First Looks: spend and what happened next"),
        el("table", { style: "margin:6px 0;border-collapse:collapse;font-size:.9rem" },
          el("tr", {}, ...["Day", "Spent", "Pictures", "Leads", "Got a First Look", "Said 👍", "Started order", "Paid"].map((t) => el("th", { style: "text-align:left;padding:2px 10px 2px 0" }, t))),
          ...rows.map((r) => el("tr", {}, cell(r.label, r.label === "Today"), cell(`${rs(r.inr)}${r.est ? " (est.)" : ""}`, true),
            cell(r.sp.first || r.sp.retry || r.sp.redo ? `${r.pics} (${[r.sp.retry ? `${r.sp.retry} 2nd try` : "", r.sp.redo ? `${r.sp.redo} fix-up` : "", r.sp.check ? `${r.sp.check} photo checks` : ""].filter(Boolean).join(", ") || "first tries"})` : String(r.pics)),
            cell(String(r.leads)), cell(String(r.made)), cell(String(r.liked)), cell(String(r.started)), cell(String(r.paid), r.paid > 0)))),
        el("div", {}, `Last 7 days: ${rs(tot.inr)} on ${tot.made} First Looks, ${tot.paid} paid${tot.paid ? ` (${rs(tot.inr / tot.paid)} of First Looks per paying couple)` : ""}. Leads are counted on the day they gave their email.`),
        shareTable(f, rows), stuckTable(f));
    };
    // "Kya roka?": the one-tap question shown when someone waits on a screen (last 7 days, counts only)
    const stuckTable = (f) => {
      if (!f.stuck) return null;
      const screens = [["photos", "Photos screen", { nophoto: "No good photo", privacy: "Worried about photo privacy", upload: "Upload trouble", looking: "Just looking", later: "Will do later" }],
        ["jhalak", "After First Look", { notlike: "Didn't look like us", freeonly: "Only wanted the free one", price: "Price", later: "Later" }],
        ["order", "Price / order screen", { price: "Too costly", family: "Asking family", unsure: "Not sure it'll be good", payment: "Payment trouble", later: "Later" }]];
      const cell = (v, b) => el("td", { style: `padding:2px 10px 2px 0;${b ? "font-weight:600" : ""}` }, v);
      return el("div", { style: "margin-top:12px" },
        el("b", {}, "Kya roka? (what stopped people, last 7 days)"),
        el("table", { style: "margin:6px 0;border-collapse:collapse;font-size:.9rem" },
          el("tr", {}, ...["Screen", "Asked", "Answers"].map((t) => el("th", { style: "text-align:left;padding:2px 10px 2px 0" }, t))),
          ...screens.map(([k, label, rs]) => {
            const asked = f.stuck[`stuck_${k}_shown`] || 0;
            const ans = Object.entries(rs).map(([r, t]) => [t, f.stuck[`stuck_${k}_${r}`] || 0]).sort((a, b) => b[1] - a[1]);
            const n = ans.reduce((a, [, c]) => a + c, 0);
            return el("tr", {}, cell(label, true), cell(String(asked)), cell(n ? ans.filter(([, c]) => c).map(([t, c]) => `${t}: ${c}`).join(" · ") + ` (${n} answered)` : "no answers yet"));
          })),
        el("small", { class: "muted" }, "Asked once per screen, only after someone waits there (photos 30s, after First Look 25s, price 45s) or comes back to the tab. Counts only."));
    };
    // What people did with their First Look (counted from Dec 15, 2026; numbers only, nothing about the person)
    const shareTable = (f, rows) => {
      if (!f.shares) return null;
      const cols = [["shown", "Saw their First Look"], ["tap", "Tapped “Send on WhatsApp”"], ["sheet", "Saw HD poster / living poster offer"], ["skip", "Chose free (watermark)"],
        ["shared", "Shared (picked an app)"], ["saved", "Saved picture to phone"], ["cancelled", "Closed share without sending"], ["failed", "Share error"], ["hd_shared", "Shared bought HD/living"], ["opened", "Opened a shared link"], ["bonus_shown", "Saw 24h free HD offer"], ["bonus_used", "Got 24h free HD (ordered a film)"], ["fc_granted", "Bought something that counts toward a film"], ["fc_shown", "Saw their film credit"], ["fc_used", "Ordered a film with that credit"], ["fup_shown", "Saw the film offer after a small purchase"], ["fup_tap", "Tapped it"], ["xs_shown", "Saw the matching product on a product page"], ["xs_tap", "Tapped it"]];
      const cell = (v, b) => el("td", { style: `padding:2px 10px 2px 0;${b ? "font-weight:600" : ""}` }, v);
      const sum = (k) => f.shares.reduce((a, d) => a + (d[k] || 0), 0);
      const pct = (a, b) => (b ? ` (${Math.round((a / b) * 100)}%)` : "");
      return el("div", { style: "margin-top:12px" },
        el("b", {}, "What people did with their First Look"),
        el("table", { style: "margin:6px 0;border-collapse:collapse;font-size:.9rem" },
          el("tr", {}, el("th", { style: "text-align:left;padding:2px 10px 2px 0" }, "Day"), ...cols.map(([, t]) => el("th", { style: "text-align:left;padding:2px 10px 2px 0" }, t))),
          ...f.shares.map((d, i) => el("tr", {}, cell(rows[i]?.label || "", i === 0), ...cols.map(([k]) => cell(String(d[k] || 0), k === "shared" || k === "saved"))))),
        el("div", {}, `Last 7 days: ${sum("shown")} saw one, ${sum("tap")} tapped share${pct(sum("tap"), sum("shown"))}, ${sum("shared") + sum("saved")} really shared or saved it${pct(sum("shared") + sum("saved"), sum("shown"))}.`),
        el("small", { class: "muted" }, "“Shared” = the phone's share menu finished with an app picked; phones don't tell us if the message was then sent. “Saved” = phones without a share menu download the picture and open WhatsApp. Counted from Dec 15, 2026; owner devices (?notrack=1) aren't counted."));
    };
    app.replaceChildren(el("p", {}, el("a", { href: "#", onclick: (e) => { e.preventDefault(); list(); } }, "← Orders")),
      el("h1", { style: "font-size:2rem" }, "First Look leads"), likeLine,
      el("p", { class: "muted" }, `${leads.length} in the last 60 days. Reminder emails go out by themselves (at most 2). On WhatsApp, only message people with "Remind" = yes, at most twice, and never someone who has paid.`),
      fl ? el("div", { class: "notice" }, dayTable(fl),
        el("small", {}, `Rules: 1 First Look per email and per phone; ${(fl.tries || 1) > 1 ? `if it fails, up to ${fl.tries} tries in all (a second try costs about ₹${fl.retryPriceInr ?? fl.priceInr}; at most ₹${Math.round((fl.priceInr + (fl.tries - 1) * (fl.retryPriceInr ?? fl.priceInr)) * 10) / 10} per person)` : "no second try, even if it fails"}; plus one free fix-up when they say it doesn't look like them (about ₹${fl.priceInr}). Everyone together: at most ${fl.dailyCap} a day.`)) : null,
      leads.length ? el("table", { class: "a-list" }, el("tr", {}, ...["When", "Couple", "WhatsApp", "Email", "Their photos", "First Look", "Remind", "Emails sent", "Gift", "Order", "Partner", ""].map((t) => el("th", {}, t))),
        ...leads.map((l) => el("tr", {}, el("td", {}, when(l.at)), el("td", {}, l.names), el("td", {}, l.phone || ""), el("td", {}, l.email || ""),
          el("td", {}, theirPhotos(l.firstLook)),
          el("td", {}, !l.firstLook ? "not tried" : l.firstLook.status === "ok"
            ? el("div", {}, el("a", { href: l.firstLook.image, target: "_blank", rel: "noopener", title: `${l.firstLook.tries} ${l.firstLook.tries > 1 ? "tries" : "try"}` }, el("img", { src: l.firstLook.image, alt: "First Look", style: "width:44px;height:58px;object-fit:cover;border-radius:4px;vertical-align:middle" }), !l.firstLook.redone && l.firstLook.tries > 1 ? " 2 tries" : ""), likeness(l.firstLook), posterBtn(l))
            : `${l.firstLook.status === "stopped" ? "didn't finish" : "failed"} (${l.firstLook.tries} ${l.firstLook.tries > 1 ? "tries" : "try"})`),
          el("td", {}, l.remind ? "yes" : l.unsubAt ? "unsubscribed" : "no"), el("td", {}, String(l.sent || 0)),
          el("td", {}, l.gift ? "gift" : ""), el("td", {}, l.order || "—"), el("td", {}, l.ref || ""),
          el("td", {}, l.remind && l.phone && l.order !== "paid" ? el("a", { href: wa(l), target: "_blank", rel: "noopener" }, "Open WhatsApp") : ""))))
        : el("p", {}, "No leads yet."));
  }

  // ---------- title cards (rendered here so Hindi text and our fonts come out right) ----------
  const isDeva = (s) => /[ऀ-ॿ]/.test(s);
  function wrap(ctx, text, maxW) {
    const words = String(text || "").split(/\s+/); const lines = []; let line = "";
    for (const w of words) { const t = line ? `${line} ${w}` : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
    if (line) lines.push(line);
    return lines;
  }
  async function renderCard(canvas, format, kind, eyebrow, title, line) {
    const wide = format === "wide";
    const Wd = wide ? 1920 : 1080, Ht = wide ? 1080 : 1920;
    canvas.width = Wd; canvas.height = Ht;
    const c = canvas.getContext("2d");
    const g = c.createRadialGradient(Wd / 2, Ht * 0.42, 40, Wd / 2, Ht / 2, Math.max(Wd, Ht) * 0.75);
    g.addColorStop(0, "#5A1422"); g.addColorStop(0.55, "#2A0910"); g.addColorStop(1, "#0E0406");
    c.fillStyle = g; c.fillRect(0, 0, Wd, Ht);
    const m = Math.round(Math.min(Wd, Ht) * 0.05);
    c.strokeStyle = "rgba(217,183,106,.55)"; c.lineWidth = 3; c.strokeRect(m, m, Wd - 2 * m, Ht - 2 * m);
    c.strokeStyle = "rgba(217,183,106,.25)"; c.lineWidth = 1.5; c.strokeRect(m + 14, m + 14, Wd - 2 * m - 28, Ht - 2 * m - 28);
    if (kind === "brand") return drawBrand(c, Wd, Ht, line);
    const fTitle = isDeva(title) ? "Rozha One" : kind === "chapter" ? "Cormorant Garamond" : "Great Vibes";
    const fLine = isDeva(line) ? "Tiro Devanagari Hindi" : "Cormorant Garamond";
    const fEye = isDeva(eyebrow) ? "Tiro Devanagari Hindi" : "Poppins";
    const base = Math.min(Wd, Ht);
    const sizes = { eye: base * 0.03, title: base * (kind === "chapter" ? 0.085 : fTitle === "Great Vibes" ? 0.12 : 0.09), line: base * 0.045 };
    await Promise.all([`600 ${sizes.title}px "${fTitle}"`, `${sizes.title}px "${fTitle}"`, `italic 500 ${sizes.line}px "${fLine}"`, `500 ${sizes.line}px "${fLine}"`, `600 ${sizes.eye}px "${fEye}"`].map((f) => document.fonts.load(f).catch(() => {})));
    c.textAlign = "center"; c.textBaseline = "middle";
    const maxW = Wd - m * 4;
    c.font = `${fTitle === "Great Vibes" || fTitle === "Rozha One" ? "" : "600 "}${sizes.title}px "${fTitle}"`;
    const tl = wrap(c, title, maxW);
    c.font = `${isDeva(line) ? "" : "italic "}500 ${sizes.line}px "${fLine}"`;
    const ll = wrap(c, line, maxW * 0.85);
    const block = sizes.eye * 2.2 + tl.length * sizes.title * 1.15 + sizes.line * 1.2 + ll.length * sizes.line * 1.4;
    let y = Ht / 2 - block / 2;
    if (eyebrow) {
      c.font = `600 ${sizes.eye}px "${fEye}"`; c.fillStyle = "#E3C27A";
      if (!isDeva(eyebrow) && "letterSpacing" in c) c.letterSpacing = `${Math.round(sizes.eye * 0.3)}px`;
      c.fillText(isDeva(eyebrow) ? eyebrow : eyebrow.toUpperCase(), Wd / 2, y + sizes.eye / 2);
      if ("letterSpacing" in c) c.letterSpacing = "0px";
    }
    y += sizes.eye * 2.2;
    c.font = `${fTitle === "Great Vibes" || fTitle === "Rozha One" ? "" : "600 "}${sizes.title}px "${fTitle}"`; c.fillStyle = "#FFF4DC";
    for (const t of tl) { c.fillText(t, Wd / 2, y + sizes.title * 0.55); y += sizes.title * 1.15; }
    y += sizes.line * 0.3;
    c.strokeStyle = "#B8893A"; c.lineWidth = 2; c.beginPath(); c.moveTo(Wd / 2 - base * 0.12, y); c.lineTo(Wd / 2 + base * 0.12, y); c.stroke();
    c.fillStyle = "#D9B76A"; c.beginPath(); c.arc(Wd / 2, y, 6, 0, Math.PI * 2); c.fill();
    y += sizes.line * 0.9;
    c.font = `${isDeva(line) ? "" : "italic "}500 ${sizes.line}px "${fLine}"`; c.fillStyle = "#EAD7B6";
    for (const t of ll) { c.fillText(t, Wd / 2, y + sizes.line * 0.6); y += sizes.line * 1.4; }
  }
  // The last 2 seconds of every film: our logo (the clapper) and website. Same colours as the title cards.
  async function drawBrand(c, Wd, Ht, line) {
    const base = Math.min(Wd, Ht);
    await Promise.all([`700 ${base * 0.085}px "Poppins"`, `600 ${base * 0.05}px "Poppins"`, `italic 500 ${base * 0.042}px "Cormorant Garamond"`, `500 ${base * 0.042}px "Tiro Devanagari Hindi"`].map((f) => document.fonts.load(f).catch(() => {})));
    // The Shaadi Movie mark (the arch with a play button, as on the site), drawn in gold.
    const size = base * 0.2;
    let y = Ht / 2 - base * 0.2;
    c.save(); c.translate(Wd / 2 - size / 2, y - size / 2); c.scale(size / 24, size / 24);
    c.strokeStyle = "#E3C27A"; c.lineWidth = 1.8; c.lineCap = "round"; c.lineJoin = "round";
    ["M5 21V10a7 7 0 0 1 14 0v11", "M3 21h18", "M10.5 11.5v5l4-2.5z"].forEach((d) => c.stroke(new Path2D(d)));
    c.restore();
    y += size / 2 + base * 0.09;
    c.textAlign = "center"; c.textBaseline = "middle";
    c.font = `700 ${base * 0.085}px "Poppins"`; c.fillStyle = "#FFF4DC"; c.fillText("Shaadi Movie", Wd / 2, y);
    y += base * 0.085;
    c.font = `600 ${base * 0.05}px "Poppins"`; c.fillStyle = "#E3C27A"; c.fillText("shaadimovie.com", Wd / 2, y);
    y += base * 0.08;
    c.font = isDeva(line) ? `500 ${base * 0.042}px "Tiro Devanagari Hindi"` : `italic 500 ${base * 0.042}px "Cormorant Garamond"`; c.fillStyle = "#EAD7B6"; c.fillText(line, Wd / 2, y);
  }
  // The video invite's cards (same words as cards.js inviteSpecs on the server): names, then date and place.
  function inviteSpecs(o) {
    const a = o.answers || {}, hi = o.lang === "hi", hg = o.lang === "hinglish";
    const date = /^\d{4}-\d{2}-\d{2}$/.test(a.weddingDate || "") ? new Date(`${a.weddingDate}T12:00:00+05:30`).toLocaleDateString(hi ? "hi-IN" : "en-IN", { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "";
    return [
      { name: "open", kind: "open", eyebrow: hi ? "निमंत्रण" : hg ? "Nimantran" : "Save the date", title: `${a.bride || ""} & ${a.groom || ""}`, line: hi ? "के शुभ विवाह में आप सादर आमंत्रित हैं" : hg ? "ke shubh vivaah mein aap saadar aamantrit hain" : "invite you to their wedding" },
      { name: "close", kind: "close", eyebrow: hi ? "आपकी प्रतीक्षा रहेगी" : hg ? "Aapka intezaar rahega" : "We'd love to see you there", title: date || (hi ? "जल्द ही" : hg ? "Jald hi" : "Coming soon"), line: [a.venue, a.weddingCity].filter(Boolean).join(", ") },
      { name: "brand", kind: "brand", eyebrow: "", title: "", line: hi ? "अपना वीडियो निमंत्रण बनाइए" : hg ? "Apna video invite banaiye" : "Make your video invite" },
    ];
  }
  function cardSpecs(o, edits) {
    if (Number(o.minutes) === 0.25) return inviteSpecs(o).map((c) => (c.name === "brand" ? c : { ...c, ...((o.cardText || {})[c.name] || {}), ...(edits[c.name] || {}) }));
    const s = o.script;
    const hi = o.lang === "hi";
    const out = [{ name: "open", kind: "open", eyebrow: hi ? "एक प्रेम कहानी" : "A love story", title: s.title, line: s.tagline }];
    s.chapters.forEach((ch, i) => out.push({ name: `ch${i}`, kind: "chapter", eyebrow: hi ? `अध्याय ${i + 1}` : `Chapter ${i + 1}`, title: ch.title, line: ch.line }));
    out.push({ name: "close", kind: "close", eyebrow: "", title: s.closing.title, line: s.closing.line });
    out.push({ name: "brand", kind: "brand", eyebrow: "", title: "", line: hi ? "अपनी प्रेम कहानी को फ़िल्म बनाइए" : o.lang === "hinglish" ? "Apni love story ko film banaiye" : "Make your love story a film" });
    // words edited earlier on this page (saved with the cards), then this visit's edits
    return out.map((c) => (c.name === "brand" ? c : { ...c, ...((o.cardText || {})[c.name] || {}), ...(edits[c.name] || {}) }));
  }

  // ---------- one order ----------
  async function detail(id) {
    clearTimeout(timer);
    history.replaceState(null, "", `#${id}`);
    const { order: o, jobs, cost = {}, editsLeft = 0 } = await call(`movie-admin?id=${encodeURIComponent(id)}`);
    const pr = cost.prices || {};
    const busyStates = ["paid", "writing", "filming", "assembling"];
    const act = async (btn, payload, msg) => {
      W.busy(btn, true);
      try { await call("movie-admin", { id, ...payload }); if (msg) toast(msg); await detail(id); }
      catch (e) {
        // Over the film's budget: the server asks a person to say yes first.
        if (e.data?.overBudget && confirm(`${e.message}\n\nThis redo costs about ₹${e.data.costInr}. Do it anyway?`)) {
          try { await call("movie-admin", { id, ...payload, overBudget: true }); if (msg) toast(msg); await detail(id); return; }
          catch (e2) { toast(e2.message, 6000); }
        } else if (!e.data?.overBudget) toast(e.message, 6000);
        W.busy(btn, false);
      }
    };
    const job = (f) => jobs[f] || {};
    const badge = (j) => el("span", { class: `badge ${j.status === "done" ? "delivered" : j.status === "failed" ? "failed" : j.status ? "filming" : ""}` }, j.status || "waiting", j.tries > 1 ? ` · try ${j.tries}` : "");
    const a = o.answers || {};
    const statusLink = `${W.MOVIE_SITE}/status/#id=${o.id}&key=${o.key || ""}`;
    const phone = (o.contact?.phone || "").replace(/\D/g, "");
    const waPhone = phone.length === 10 ? `91${phone}` : phone;
    const email = (o.contact?.email || "").trim();
    // Opens the team's own mail app with the link filled in (used until automatic emails are set up).
    const mailto = email ? `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(o.studio ? `The film for ${a.bride || ""} & ${a.groom || ""}` : `Your Shaadi film, ${a.bride || ""} & ${a.groom || ""}`)}&body=${encodeURIComponent(o.studio ? `Hi!\n\nHere's the private page for the film you ordered for ${a.bride || ""} & ${a.groom || ""}. It shows how it's going, and you'll watch and download the film there once it's ready:\n\n${statusLink}\n\nShaadi Movie team` : `Hi ${a.bride || ""}!\n\nHere's the private page for your Shaadi film. It shows how it's going, and you'll watch, download and share the film there once it's ready:\n\n${statusLink}\n\nKeep this link to yourselves, it's only for you.\n\nShaadi Movie team`)}` : "";

    const head = el("div", {},
      el("button", { class: "btn small ghost", type: "button", onclick: list }, "← All orders"),
      el("h1", { style: "font-size:2rem;margin:12px 0 4px" }, `${a.bride} & ${a.groom}`),
      el("p", {}, el("span", { class: `badge ${o.status}` }, o.status), ` · ${o.minutes === 0.25 ? "💌 video invite" : o.minutes === 0.5 ? "30 sec" : o.minutes === 0.75 ? "45 sec" : o.minutes + " min"} · ${o.format} · ${o.lang} · ordered ${when(o.created)}`, o.paidAt ? ` · paid ${when(o.paidAt)} (order ${o.orderId || ""})` : " · NOT PAID"),
      // a studio's film, or half still to come: you talk to the studio, and the clean film waits for the rest
      o.studio || o.due > 0 ? el("p", { class: "small", style: "font-weight:700" }, [o.studio ? `📸 Made by a studio for its client (code ${o.studio}). The email is the studio's, not the couple's.` : "", o.due > 0 && o.paidAt ? `Half paid: ₹${Math.round(o.due / 100).toLocaleString("en-IN")} still to come. They see only the watermarked preview until then.` : ""].filter(Boolean).join(" ")) : null,
      o.note ? el("div", { class: "notice bad" }, o.note) : null,
      o.refundReq ? el("p", { class: "small over" }, `💸 They asked for a refund ${when(o.refundReq.at)}${o.refundReq.settledAt ? ` (settled ${when(o.refundReq.settledAt)})` : ""}: ${({ faces: "the faces don't look like them", story: "the story isn't right", quality: "picture or sound quality", late: "it took too long", changed_mind: "changed their mind", other: "other" })[o.refundReq.reason] || o.refundReq.reason}${o.refundReq.note ? `. "${o.refundReq.note}"` : ""}. Offer a free fix first. If they still want the money back: refund it by hand in Razorpay, then press "Mark refunded" below (this switches off their film link).`) : null,
      o.gate ? el("p", { class: "small muted" }, o.approvedAt ? `Characters approved ${when(o.approvedAt)}${(o.charChanges || []).length ? ` after ${o.charChanges.length} change(s)` : ""}.` : `Characters not approved yet${(o.charChanges || []).length ? ` (${o.charChanges.length} change(s) asked: ${o.charChanges.map((c) => [c.whose, ...(c.tags || []), c.note].filter(Boolean).join(" ")).join(" / ")})` : ""}.`) : null,
      el("p", { class: "small" }, o.adsOk?.ok ? `✓ OK to use in our ads and posts (said yes ${when(o.adsOk.at)}${o.adsOk.gift ? ", gift buyer confirmed the couple agrees" : ""})` : `✗ Not OK to use in ads or posts${o.adsOk?.changed ? ` (changed ${when(o.adsOk.at)})` : ""}`),
      ...(o.edits || []).map((e, n) => el("div", { class: `notice${e.doneAt ? "" : " bad"}` },
        el("b", {}, `Changes round ${n + 1} · asked ${when(e.at)}${e.doneAt ? ` · done ${when(e.doneAt)}` : " · TO DO"}`), el("br"),
        [e.scenes.length ? `Scenes ${e.scenes.map((i) => i + 1).join(", ")}` : "", e.music ? "new music" : "", e.titles ? "names / title text" : ""].filter(Boolean).join(" · "), el("br"),
        `“${e.note}”`)),
      (o.edits || []).length ? el("p", { class: "small muted" }, `Rounds left for the couple: ${editsLeft}. Redo the scenes / music below, fix the title cards, assemble, watch, then Approve and deliver: that marks the changes done.`) : null,
      cost.budgetInr ? el("div", { class: "cost" },
        el("div", { class: "cost-bar" }, el("i", { style: `width:${Math.min(100, Math.round((cost.inr / cost.budgetInr) * 100))}%`, class: cost.inr > cost.budgetInr ? "over" : "" })),
        el("span", { class: "small" }, `AI cost so far ₹${cost.inr} · planned ₹${cost.plannedInr} · limit ₹${cost.budgetInr} (estimates; check your fal.ai bill)`)) : null,
      el("div", { class: "row", style: "display:flex;gap:8px;flex-wrap:wrap;margin:10px 0" },
        el("button", { class: "btn small", type: "button", onclick: (e) => act(e.currentTarget, { action: "advance" }, "Checked for progress") }, "Nudge production"),
        o.status === "failed" ? el("button", { class: "btn small", type: "button", onclick: (e) => act(e.currentTarget, { action: "retry" }, "Retrying") }, "Retry script") : null,
        // refunded, or sorted out with the couple another way: no "extra care" email to them, no late reminders to you
        o.paidAt && !o.refundedAt ? el("button", { class: "btn small ghost", type: "button", onclick: (e) => confirm("Only press this AFTER you've refunded them in Razorpay. It switches off their film link, and this couple can't use the money-back guarantee again. Continue?") && act(e.currentTarget, { action: "refunded" }, "Marked refunded: their film link is off") }, "Mark refunded") : null,
        o.refundReq && !o.refundReq.settledAt && !o.refundedAt ? el("button", { class: "btn small ghost", type: "button", onclick: (e) => confirm("Press this if they're happy with a fix instead of the money. It stops the reminders; they can still ask again within the guarantee. Continue?") && act(e.currentTarget, { action: "settled" }, "Settled: no more reminders") }, "Refund request settled") : null,
        o.refundedAt ? el("p", { class: "small over" }, `Refunded ${when(o.refundedAt)}. Their film link is switched off.`) : null,
        o.paidAt && !o.deliveredAt && !o.lateOff ? el("button", { class: "btn small ghost", type: "button", onclick: (e) => confirm("Stop the late-film emails for this order (the couple's 'extra care' email and your reminders)? Use this if you refunded them or sorted it out another way.") && act(e.currentTarget, { action: "lateoff" }, "Late-film emails stopped") }, "Stop late-film emails") : null,
        o.lateOff ? el("span", { class: "small muted" }, "Late-film emails stopped") : null,
        el("a", { class: "btn small ghost", href: statusLink, target: "_blank", rel: "noopener" }, "Couple's page"),
        el("button", { class: "btn small ghost", type: "button", onclick: () => eraseData("film", o.id) }, "Delete their data"),
        mailto ? el("a", { class: "btn small", href: mailto }, `Email the link to ${email}`) : null,
        waPhone ? el("a", { class: "btn small wa", href: `https://wa.me/${waPhone}?text=${encodeURIComponent(o.studio ? `Hi! The page for ${a.bride || ""} & ${a.groom || ""}'s film: ${statusLink}` : `Hi ${a.bride || ""}! Your Shaadi Movie page: ${statusLink}`)}`, target: "_blank", rel: "noopener" }, `WhatsApp ${o.contact.phone}`) : null));

    const story = el("details", {}, el("summary", {}, "Their answers"), el("dl", { class: "kv" }, ...Object.entries(a).flatMap(([k, v]) => [el("dt", {}, k), el("dd", {}, v)])),
      el("div", { style: "display:flex;gap:10px;margin-top:10px" }, ...["bride", "groom"].map((r) => el("img", { src: o.photos?.[r], alt: r, style: "width:120px;border-radius:8px" }))),
      o.photos?.extra?.length ? el("div", { style: "display:flex;flex-wrap:wrap;gap:6px;margin-top:6px" }, el("small", { style: "width:100%" }, `${o.photos.extra.length} more photos they added:`),
        ...o.photos.extra.map((src) => el("img", { src, alt: "", style: "width:64px;height:64px;object-fit:cover;border-radius:6px" }))) : null);

    // How they look (the couple's own notes, e.g. "no glasses"): every picture made from now on follows these,
    // and both AI checks judge against them. After saving, press Redo image on the scenes that need it.
    const lk = ["brideLooks", "groomLooks"].map((k) => el("input", { type: "text", maxlength: 120, value: a[k] || "", placeholder: k === "brideLooks" ? "Bride, e.g. no glasses" : "Groom, e.g. no glasses, beard only on chin + moustache", style: "font-size:16px;width:100%;margin:4px 0" }));
    const looks = el("details", { open: Boolean(a.brideLooks || a.groomLooks || o.autoState === "held") }, el("summary", {}, "How they look (notes for every picture)"),
      el("p", { class: "small muted" }, "Used for every new picture and by both AI checks. Save, then press Redo image on the scenes that need it."), ...lk,
      el("button", { class: "btn small", type: "button", onclick: (e) => act(e.currentTarget, { action: "looks", brideLooks: lk[0].value, groomLooks: lk[1].value }, "Saved. Now redo the scenes that need it.") }, "Save notes"));
    const parts = [head, looks, story];
    if (o.script) {
      const s = o.script;
      parts.push(el("h2", { class: "sec" }, `“${s.title}” · ${s.tagline}`));
      const faceJobs = ["bride", "groom"].map((w) => [w, job(`face:${w}`)]).filter(([, f]) => f.status);
      if (faceJobs.length) parts.push(el("div", { class: "small", style: "display:flex;gap:14px;flex-wrap:wrap;align-items:flex-end;margin:6px 0 12px" },
        el("span", { style: "width:100%" }, "Face lock portraits (the video AI keeps faces like these). Check they look like the couple:"),
        ...faceJobs.map(([w, f]) => el("div", {}, f.url ? el("img", { src: f.url, alt: w, style: "width:110px;border-radius:8px;display:block" }) : null, `${w} `, badge(f), " ",
          el("button", { class: "btn small ghost", type: "button", onclick: (e) => act(e.currentTarget, { action: "redo", field: `face:${w}` }, "Making a new portrait") }, `Redo (~₹${pr.still ?? "?"})`)))));
      if (s.lyrics?.length) parts.push(el("details", {}, el("summary", {}, "Song lyrics (used when the film gets a sung song)"), el("p", { class: "small", style: "white-space:pre-line" }, s.lyrics.join("\n"))));
      const music = job("music");
      parts.push(el("p", {}, "Music: ", badge(music), music.fromLibrary ? ` · from the music library (${music.mood})` : music.lib ? ` · new, kept in the library (${music.lib.mood})` : "", " ", music.url ? el("audio", { src: music.url, controls: true, style: "vertical-align:middle" }) : null, " ",
        el("button", { class: "btn small ghost", type: "button", onclick: (e) => act(e.currentTarget, { action: "redo", field: "music" }, "Making new music") }, `Redo music (~₹${pr.music ?? "?"})`)));
      // A scene's dialogue line: its voice, the clip with the subtitle burned in, and a way to change it.
      const sayBox = (shot) => {
        const v = job(`voice:${shot.i}`), sub = job(`sub:${shot.i}`);
        const text = el("input", { type: "text", "aria-label": "Line on screen", value: shot.say.text, style: "width:100%" });
        const spoken = el("input", { type: "text", "aria-label": "Line as spoken (Devanagari for Hindi)", value: shot.say.spoken || "", style: "width:100%" });
        return el("div", { class: "say" },
          el("div", { class: "small" }, el("b", {}, `Line (${shot.say.who})`), " · voice ", badge(v), " · subtitle ", badge(sub)),
          el("label", { class: "small muted" }, "On screen"), text,
          el("label", { class: "small muted" }, "Spoken by the voice"), spoken,
          v.url ? el("audio", { src: v.url, controls: true, preload: "none" }) : null,
          sub.url ? el("video", { src: sub.url, controls: true, muted: true, playsinline: true, preload: "none", style: "max-width:160px" }) : null,
          el("div", { class: "row" },
            el("button", { class: "btn small ghost", type: "button", onclick: (e) => act(e.currentTarget, { action: "redo", field: `line:${shot.i}`, text: text.value, spoken: spoken.value }, "Remaking the line") }, "Save line and remake voice (~₹1)"),
            el("button", { class: "btn small ghost", type: "button", onclick: (e) => { if (confirm("Remove this line from the film?")) act(e.currentTarget, { action: "redo", field: `line:${shot.i}`, text: "" }, "Removing the line"); } }, "Remove line")));
      };
      s.chapters.forEach((ch, ci) => {
        parts.push(el("h3", { style: "margin:18px 0 8px" }, `Chapter ${ci + 1}: ${ch.title}`), el("p", { class: "muted small" }, ch.line));
        parts.push(el("div", { class: `shots${o.format === "wide" ? " wide" : ""}` }, s.shots.filter((x) => x.chapter === ci).map((shot) => {
          const st = job(`still:${shot.i}`), cl = job(`clip:${shot.i}`);
          const img = el("textarea", { "aria-label": "Image prompt" }); img.value = shot.image;
          const mo = el("textarea", { "aria-label": "Motion prompt", style: "min-height:44px" }); mo.value = shot.motion;
          return el("div", { class: "shot" },
            el("div", { class: "small" }, el("b", {}, `Scene ${shot.i + 1}`), ` · ${shot.who} · image `, badge(st), shot.zoom ? " camera move " : " clip ", badge(cl)),
            st.check && st.check !== "ok" ? el("div", { class: "small", style: "color:var(--c-bad)" }, `⚠ AI check: ${st.check}. Look closely before approving.`) : null,
            st.lastProblem && st.check === "ok" ? el("div", { class: "small muted" }, `Remade after the AI check said: ${st.lastProblem}`) : null,
            el("div", { class: "media" },
              st.url ? el("a", { href: st.url, target: "_blank", rel: "noopener" }, el("img", { src: st.url, alt: "", loading: "lazy" })) : el("div", { class: "ph" }, st.error || "image"),
              cl.url ? el("video", { src: cl.url, controls: true, muted: true, loop: true, playsinline: true, preload: "none", poster: st.url || "" }) : el("div", { class: "ph" }, cl.error || "clip")),
            img, mo,
            shot.say ? sayBox(shot) : null,
            el("div", { class: "row" },
              el("button", { class: "btn small ghost", type: "button", onclick: (e) => act(e.currentTarget, { action: "redo", field: `still:${shot.i}`, image: img.value, motion: mo.value }, "Remaking image and clip") }, `Redo image (~₹${(pr.still || 0) + (pr.clip || 0)})`),
              el("button", { class: "btn small ghost", type: "button", onclick: (e) => act(e.currentTarget, { action: "zoom", shot: shot.i, zoom: !shot.zoom }, shot.zoom ? "Making an AI clip" : "Making a camera move") }, shot.zoom ? `Use an AI clip instead (~₹${pr.clip || 0})` : "Use a free camera move"),
              el("button", { class: "btn small ghost", type: "button", disabled: !st.url, onclick: (e) => act(e.currentTarget, { action: "redo", field: `clip:${shot.i}`, motion: mo.value }, "Remaking clip") }, `Redo clip (~₹${pr.clip ?? "?"})`)));
        })));
      });

      if (["review", "ready", "assembling", "changes"].includes(o.status)) {
        const edits = {};
        const wrapCards = el("div", { class: "cards" });
        const fields = el("div", { class: "cardfields" });
        let rendering = Promise.resolve();
        const draw = async () => {
          const specs = cardSpecs(o, edits), jobs = [];
          wrapCards.replaceChildren(...specs.map((c) => { const cv = el("canvas", { "data-name": c.name }); jobs.push(renderCard(cv, o.format, c.kind, c.eyebrow, c.title, c.line)); return cv; }));
          rendering = Promise.all(jobs);
        };
        cardSpecs(o, {}).filter((c) => c.name !== "brand").forEach((c) => {
          const t = el("input", { value: c.title, oninput: (e) => { edits[c.name] = { ...(edits[c.name] || {}), title: e.target.value }; draw(); } });
          const l = el("input", { value: c.line, oninput: (e) => { edits[c.name] = { ...(edits[c.name] || {}), line: e.target.value }; draw(); } });
          fields.append(el("div", { class: "small muted" }, c.name), t, l);
        });
        draw();
        const go = el("button", { class: "btn", type: "button", disabled: o.status === "assembling", onclick: async () => {
          W.busy(go, true, "Uploading title cards…");
          try {
            await rendering; // fonts and our logo drawn first
            for (const cv of wrapCards.querySelectorAll("canvas")) {
              const spec = cardSpecs(o, edits).find((c) => c.name === cv.dataset.name) || {};
              await call("movie-admin", { id, action: "card", name: cv.dataset.name, image: cv.toDataURL("image/jpeg", 0.92), title: spec.title || "", line: spec.line || "" });
            }
            W.busy(go, false); W.busy(go, true, "Joining the film…");
            await call("movie-admin", { id, action: "assemble" });
            toast("Assembling. This takes a few minutes.");
            await detail(id);
          } catch (e) { toast(e.message, 6000); W.busy(go, false); }
        } }, o.status === "ready" || o.status === "changes" ? "Re-assemble with these cards" : "Assemble the film");
        if (o.status === "assembling") parts.push(el("div", { class: "notice" }, "⏳ Joining the film with your title cards and music. This usually takes 2–5 minutes, and this page refreshes by itself. When it's done, the new film appears below with a Deliver button."));
        parts.push(el("h2", { class: "sec" }, "Title cards"), el("p", { class: "muted small" }, "Edit the words if needed. Failed scenes are left out of the film automatically; redo them first if you want them in."), fields, wrapCards, go);
      }
      if (o.status === "ready" || o.status === "delivered" || (o.status === "changes" && o.final)) {
        parts.push(el("h2", { class: "sec" }, o.status === "ready" ? "Watch it all the way through, then deliver" : o.status === "changes" ? "The version they have now" : "Delivered"),
          el("video", { src: o.final, controls: true, playsinline: true, style: `width:100%;max-width:${o.format === "wide" ? 900 : 420}px;border-radius:12px;background:#000` }));
        if (o.status === "ready") parts.push(el("div", { style: "margin-top:10px" }, el("button", { class: "btn gold", type: "button", onclick: (e) => act(e.currentTarget, { action: "deliver" }, "Delivered. If no automatic email went out, send them the link with the Email button at the top.") }, "Approve and deliver")));
      }
    } else if (busyStates.includes(o.status)) parts.push(el("p", { class: "muted" }, "Writing the script…"));

    app.replaceChildren(...parts);
    if (busyStates.includes(o.status)) timer = setTimeout(async () => { await call("movie-admin", { id, action: "advance" }).catch(() => {}); detail(id); }, 15000);
  }

  const start = location.hash.slice(1);
  if (!localStorage.getItem(KEY)) login();
  else (start ? detail(start) : list()).catch((e) => app.replaceChildren(el("div", { class: "notice bad" }, e.message)));
})();
