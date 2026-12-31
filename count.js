/* Counts page visits with PostHog. No cookies, nothing saved on the visitor's device, no profile, no recordings.
   Sends: the page path (never the ?query or #hash), the site that linked here, utm tags, device type and named
   actions such as "replay_video". Never anything a visitor writes. Open any page with ?internal=1 once to stop
   counting this browser (that one choice is saved), ?internal=0 to count it again. */
(() => {
  const KEY = "phc_wtoTvdeMX3KYKWvL9EXgumbpsGHg2SBWCNgfGTX2NR9Y", PRODUCT = "inkstreak"; // public project key, shared with Rocco and Arenas; `product` keeps them apart
  const q = new URLSearchParams(location.search);
  try {
    if (q.get("internal") === "1") localStorage.setItem("ph_internal", "1");
    if (q.get("internal") === "0") localStorage.removeItem("ph_internal");
    if (localStorage.getItem("ph_internal") === "1") return;
  } catch {}
  if (navigator.webdriver || location.hostname !== "inkstreak.app") return;
  const id = crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now(); // new on every page, kept nowhere
  let ref = ""; try { ref = new URL(document.referrer).hostname; } catch {}
  const base = {
    product: PRODUCT, host: location.hostname, $host: location.hostname, $pathname: location.pathname,
    $current_url: location.origin + location.pathname, $referring_domain: ref || "$direct",
    visit_start: ref !== location.hostname, // first page of a visit: count these for visits
    $device_type: /Mobi|Android|iPhone/i.test(navigator.userAgent) ? "Mobile" : /iPad|Tablet/i.test(navigator.userAgent) ? "Tablet" : "Desktop",
    $process_person_profile: false,
  };
  for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content"]) if (q.get(k)) base[k] = q.get(k).slice(0, 100);
  const send = (event, data) => {
    const body = JSON.stringify({ api_key: KEY, event, distinct_id: id, properties: { ...base, ...data } });
    try { fetch("https://us.i.posthog.com/i/v0/e/", { method: "POST", mode: "no-cors", keepalive: true, headers: { "content-type": "text/plain" }, body }).catch(() => {}); } catch {}
  };
  send("$pageview");
  // The pages already name their actions for Umami (window.umami.track and data-umami-event): same names, now sent here.
  // `name` is dropped: a visitor can type their own challenge name.
  window.umami = { track: (event, data) => { const { name, ...safe } = data || {}; send(event, safe); } };
  addEventListener("click", (e) => { const a = e.target.closest && e.target.closest("[data-umami-event]"); if (a) send(a.dataset.umamiEvent); });
})();
