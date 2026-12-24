(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  $("date").textContent = new Date().toLocaleDateString("en", { weekday: "long", day: "numeric", month: "long" });

  // The goal, as big as it goes: the same rule as in the app.
  function size(text, w, h) {
    var words = text.trim().split(/\s+/), longest = Math.max.apply(null, words.map(function (x) { return x.length; }).concat(3));
    for (var s = Math.min(h / 1.1, w / (longest * 0.62)); s > 13; s -= 1) {
      var line = w / (s * 0.58), lines = 1, used = 0;
      words.forEach(function (x) { if (used && used + 1 + x.length > line) { lines++; used = x.length; } else used += (used ? 1 : 0) + x.length; });
      if (lines * s * 1.08 <= h) return s;
    }
    return 13;
  }
  var goal = $("goal"), typed = $("typed"), lock = $("lock");
  function show() {
    var t = typed.value.trim() || "What's your goal?";
    goal.textContent = t;
    goal.style.fontSize = size(t, 208, 240) + "px";
  }
  typed.addEventListener("input", show);
  show();

  [["plain", "Plain", "#fff", "#000"], ["notebook", "Notebook", "#fdfdf8", "#1c3885"], ["night", "Night", "#0d0f17", "#fff"],
   ["colour", "Colour", "#3E9C12", "#fff"], ["marker", "Marker", "#ffde33", "#000"]].forEach(function (l, i) {
    var b = document.createElement("button");
    b.type = "button"; b.textContent = "Aa"; b.setAttribute("aria-label", l[1]); b.setAttribute("aria-pressed", i === 0);
    b.style.background = l[2]; b.style.color = l[3];
    b.onclick = function () {
      lock.dataset.look = l[0];
      document.querySelectorAll(".looks button").forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
    };
    document.querySelector(".looks").appendChild(b);
  });

  // Each ring is a line of made-up handwriting: loops, tall letters, tails and gaps between words. It never spells anything.
  function chance(x) { var v = Math.sin(x * 78.233 + 11.7) * 43758.5453; return v - Math.floor(v); }
  function rings(canvas, n) {
    var c = canvas.getContext("2d"), W = canvas.width, at = 0, all = [];
    for (var i = 0; i < n; i++) {
      var seed = (Math.sin(i * 127.1 + 3) * 43758.5453) % 1; seed = seed < 0 ? seed + 1 : seed;
      if (i) at += 1 + (seed > 0.78 ? 0.35 + seed * 0.4 : 0);
      all.push({ at: at, words: 40 + ((i * 137) % 1100), seed: seed });
    }
    var unit = (W / 2) * 0.92 / Math.max(at + 1.2, 1.4 + 0.75 * Math.min(n, 5));
    c.clearRect(0, 0, W, W); c.lineCap = c.lineJoin = "round";
    all.forEach(function (r, i) {
      var heavy = Math.min(1, Math.log10(r.words + 1) / 3.6), R = unit * (r.at + 0.7), d = i * 0.05;
      var h = Math.min(W * 0.045, unit * (0.3 + 0.22 * heavy));
      var letters = Math.max(9, Math.round(6.283 * R / Math.max(4, h * 1.1))), left = 3 + Math.floor(chance(i * 31) * 6), down = false;
      c.lineWidth = Math.max(1.1, h * (0.12 + 0.2 * heavy));
      c.strokeStyle = i === n - 1 ? "#3E9C12" : "rgba(17,17,17," + (0.62 + 0.38 * heavy) + ")";
      c.beginPath();
      for (var k = 0; k < letters; k++) {
        if (!left--) { left = 3 + Math.floor(chance(i * 31 + k) * 6); down = false; continue; }
        var kind = chance(i * 57 + k * 3.7), rise = h * (kind > 0.78 ? 1.9 : kind < 0.12 ? -0.9 : 0.7 + kind * 0.5);
        for (var s = down ? 1 : 0; s <= 8; s++) {
          var t = s / 8, a = r.seed * 6.283 + 6.283 * (k + t + 0.32 * Math.sin(6.283 * t)) / letters;
          var q = R * (1 + 0.030 * Math.sin(2 * a + 0.7 + d) + 0.018 * Math.sin(3 * a + 2.1 - d) + 0.007 * Math.sin(7 * a + d * 2));
          q += rise * (1 - Math.cos(6.283 * t)) / 2;
          c[down ? "lineTo" : "moveTo"](W / 2 + Math.cos(a) * q, W / 2 + Math.sin(a) * q);
          down = true;
        }
      }
      c.stroke();
    });
  }
  var days = $("days");
  // 25 years of writing days, an estimate: half the world is older than about 31, and writing starts near 6.
  // The slider moves finely through the first weeks and faster later. Long spans share a ring, so the ink stays readable.
  var MOST = 9125;
  function draw() {
    var n = Math.round(Math.pow(MOST, days.value / 1000));
    var per = n <= 120 ? [1, ""] : n <= 840 ? [7, ", one ring a week"] : n <= 3650 ? [30, ", one ring a month"] : [365, ", one ring a year"];
    var text = n === 1 ? "Your first day" : n.toLocaleString("en") + " days of writing" + per[1];
    rings($("rings"), Math.ceil(n / per[0]));
    $("daysText").textContent = text;
    days.setAttribute("aria-valuetext", text);
  }
  var waiting = 0;
  days.addEventListener("input", function () {
    if (!waiting) waiting = requestAnimationFrame(function () { waiting = 0; draw(); });
  });
  draw();
  rings(document.querySelector(".mini"), 16);
})();
