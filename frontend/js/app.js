/* User Behaviour — home page logic (no dependencies) */
(function () {
  "use strict";
  // D = the settings from data.js.  $ = find one element, $$ = find many (short helpers used everywhere below).
  var D = window.USERBEHAVIOUR;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // Gauge colours for each verdict band. GAUGE_LEN is the length of the half-circle arc the gauge bar is drawn along.
  var COLORS = { safe: "#3f9b6a", watch: "#d9a21b", risk: "#B5482A" };
  var GAUGE_LEN = Math.PI * 100;
  // history = the checks done so far (shown in the compare table). usingApi = whether the real model answered.
  var history = [];
  var usingApi = false;

  /* ---------- Form ---------- */
  // Create the input boxes from D.FEATURES, grouped under headings, each with a - / + stepper.
  function buildForm() {
    var host = $("#form-groups");
    var groups = [];
    D.FEATURES.forEach(function (f) { if (groups.indexOf(f.group) < 0) groups.push(f.group); });
    groups.forEach(function (g) {
      var fs = document.createElement("fieldset");
      var lg = document.createElement("legend");
      lg.textContent = g;
      fs.appendChild(lg);
      D.FEATURES.filter(function (f) { return f.group === g; }).forEach(function (f) {
        var row = document.createElement("div");
        row.className = "field";
        row.innerHTML =
          '<label for="f_' + f.key + '">' + f.label + "<small>" + f.hint + "</small></label>" +
          '<div class="stepper">' +
          '<button type="button" data-k="' + f.key + '" data-d="-1" aria-label="Decrease ' + f.label + '">\u2212</button>' +
          '<input id="f_' + f.key + '" name="' + f.key + '" type="number" min="0" step="1" inputmode="numeric" value="' + f.def + '">' +
          '<button type="button" data-k="' + f.key + '" data-d="1" aria-label="Increase ' + f.label + '">+</button>' +
          "</div>";
        fs.appendChild(row);
      });
      host.appendChild(fs);
    });

    host.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-k]");
      if (!b) return;
      var inp = $("#f_" + b.dataset.k);
      var v = (parseFloat(inp.value) || 0) + parseInt(b.dataset.d, 10);
      inp.value = Math.max(0, v);
      clearPresetPress();
    });
    host.addEventListener("input", clearPresetPress);
  }

  // Read all boxes into one object {logon_count: 2, ...}. Blank or negative entries become 0.
  function readValues() {
    var v = {};
    D.FEATURES.forEach(function (f) {
      var n = parseFloat($("#f_" + f.key).value);
      v[f.key] = isFinite(n) && n > 0 ? n : 0;
    });
    return v;
  }
  // Fill all boxes from an object (used by the example buttons and Reset).
  function setValues(vals) {
    D.FEATURES.forEach(function (f) { $("#f_" + f.key).value = vals[f.key] != null ? vals[f.key] : f.def; });
  }

  /* ---------- Presets ---------- */
  // Create the example buttons. Clicking one fills the boxes and scores the day straight away.
  function buildPresets() {
    var host = $("#chips");
    D.PRESETS.forEach(function (p) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      b.textContent = p.name;
      b.dataset.id = p.id;
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", function () {
        setValues(p.values);
        $("#label").value = p.name;
        analyse(true);
        clearPresetPress();
        b.setAttribute("aria-pressed", "true");
      });
      host.appendChild(b);
    });
  }
  // Un-highlight example buttons when the user types their own numbers.
  function clearPresetPress() { $$(".chip").forEach(function (c) { c.setAttribute("aria-pressed", "false"); }); }

  /* ---------- Demo scoring engine ---------- */
  // DEMO ENGINE: each signal adds points once it goes above its "free" level, up to its "max" at its "cap". Special combinations add bonus points. The total is limited to 100.
  function demoScore(v) {
    var parts = [];
    D.FEATURES.forEach(function (f) {
      var x = v[f.key];
      if (x <= f.free) return;
      var frac = Math.min(1, (x - f.free) / (f.cap - f.free));
      var pts = f.max * frac;
      if (pts >= 0.5) parts.push({ key: f.key, text: describe(f, x), pts: pts, max: f.max });
    });
    D.COMBOS.forEach(function (c) {
      if (c.test(v)) parts.push({ key: c.id, text: c.text, pts: c.points, max: c.points, combo: true });
    });
    var total = 0;
    D.FEATURES.forEach(function (f) {
      var x = v[f.key];
      if (x > f.free) total += f.max * Math.min(1, (x - f.free) / (f.cap - f.free));
    });
    D.COMBOS.forEach(function (c) { if (c.test(v)) total += c.points; });
    parts.sort(function (a, b) { return b.pts - a.pts; });
    return { score: Math.min(100, Math.round(total)), parts: parts };
  }

  // Turn a signal and its value into text such as "3 USB connections".
  function describe(f, x) {
    var n = Math.round(x * 10) / 10;
    return n + " " + f.noun;
  }

  // Score -> verdict: Risk, Watch or Safe.
  function bandOf(score) {
    if (score >= D.BANDS.risk) return "risk";
    if (score >= D.BANDS.watch) return "watch";
    return "safe";
  }

  /* ---------- Optional API (trained Random Forest) ---------- */
  // OPTIONAL: send the day to the Python API (the trained Random Forest) and convert its answer to the same shape as demoScore().
  function callApi(v) {
    var payload = {};
    Object.keys(v).forEach(function (k) {
      if (k === "email_size_mb") payload.email_size = v[k] * 1e6;
      else payload[k] = v[k];
    });
    return fetch(D.API_URL.replace(/\/$/, "") + "/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ features: payload })
    }).then(function (r) {
      if (!r.ok) throw new Error("API " + r.status);
      return r.json();
    }).then(function (j) {
      var parts = (j.drivers || []).map(function (d) {
        return { key: d.feature, text: d.text, pts: d.points, max: Math.max(d.points, 1) };
      });
      return { score: Math.round(j.score), parts: parts };
    });
  }

  // Show "Random Forest model" or "Demo scoring engine" in the badge above the form.
  function setEngine(live) {
    usingApi = live;
    var el = $("#engine");
    el.classList.toggle("live", live);
    $("#engine-text").textContent = live ? "Random Forest model" : "Demo scoring engine";
  }

  /* ---------- Analyse + render ---------- */
  // Score the current day: use the API if API_URL is set, otherwise (or if the API is off) use the demo engine, then draw the result.
  function analyse(silent) {
    var v = readValues();
    var label = $("#label").value.trim();
    var done = function (res) { render(res, v, label); };
    if (D.API_URL) {
      callApi(v).then(function (res) { setEngine(true); done(res); })
        .catch(function () { setEngine(false); done(demoScore(v)); });
    } else {
      setEngine(false);
      done(demoScore(v));
    }
  }

  // Wording shown for each verdict: heading, one-line summary and the suggested next step.
  var MESSAGES = {
    safe: { head: "Looks normal", text: "This day looks like ordinary working activity.", next: ["No action needed", "Keep monitoring as usual. Each new day is scored on its own."] },
    watch: { head: "Worth a look", text: "A few signals are higher than usual. They are not alarming on their own.", next: ["Check the context", "See if this fits the person\u2019s role or a known project, and compare with their next few days."] },
    risk: { head: "Risk", text: "Several signals together match patterns seen before data theft.", next: ["Send for review", "Ask a security analyst to look at this day, starting with the USB and file-copy events. Speak to the person\u2019s manager before drawing any conclusion."] }
  };

  // Draw the result: move the gauge, set the badge, list the top reasons with small bars, show the next step, and add the check to the compare table.
  function render(res, v, label) {
    var band = bandOf(res.score);
    var msg = MESSAGES[band];

    var bar = $("#g-bar");
    bar.style.stroke = COLORS[band];
    bar.style.strokeDashoffset = GAUGE_LEN * (1 - res.score / 100);
    $("#g-score").textContent = res.score;

    var badge = $("#verdict");
    badge.className = "badge " + band;
    badge.textContent = band === "safe" ? "Safe" : band === "watch" ? "Watch" : "Risk";
    $("#summary").textContent = msg.text;

    var ul = $("#why-list");
    ul.innerHTML = "";
    var top = res.parts.slice(0, 4);
    if (!top.length) {
      var li = document.createElement("li");
      li.className = "none";
      li.textContent = "No signal stands out from an ordinary day.";
      ul.appendChild(li);
    } else {
      var maxPts = top[0].pts || 1;
      top.forEach(function (p) {
        var li = document.createElement("li");
        li.innerHTML = '<div class="row"><span></span><span class="pts"></span></div><div class="meter"><span></span></div>';
        $(".row span", li).textContent = p.text;
        $(".pts", li).textContent = "+" + Math.round(p.pts);
        $(".meter span", li).style.width = Math.max(6, (p.pts / maxPts) * 100) + "%";
        ul.appendChild(li);
      });
    }

    $("#next-title").textContent = msg.next[0];
    $("#next-text").textContent = msg.next[1];

    addHistory(label, res, band);
  }

  /* ---------- History / compare ---------- */
  // Remember the latest 6 checks (newest first) so a normal day can be compared with an odd one.
  function addHistory(label, res, band) {
    var n = history.length + 1;
    history.unshift({
      label: label || "Check " + (n),
      score: res.score,
      band: band,
      top: res.parts.length ? res.parts[0].text : "Nothing unusual"
    });
    history = history.slice(0, 6);
    renderHistory();
  }
  // Rebuild the compare table from the history list.
  function renderHistory() {
    var body = $("#hist-body");
    body.innerHTML = "";
    history.forEach(function (h) {
      var tr = document.createElement("tr");
      tr.innerHTML = '<td></td><td><div class="scorecell"><b></b><div class="meter"><span></span></div></div></td><td><span class="badge"></span></td><td></td>';
      var tds = tr.children;
      tds[0].textContent = h.label;
      $("b", tds[1]).textContent = h.score;
      var m = $(".meter span", tds[1]);
      m.style.width = h.score + "%";
      m.style.background = COLORS[h.band];
      var b = $(".badge", tds[2]);
      b.classList.add(h.band);
      b.textContent = h.band === "safe" ? "Safe" : h.band === "watch" ? "Watch" : "Risk";
      tds[3].textContent = h.top;
      body.appendChild(tr);
    });
    $("#hist-empty").hidden = history.length > 0;
    $("#hist-wrap").hidden = history.length === 0;
    $("#clear-hist").hidden = history.length === 0;
  }

  /* ---------- Contact ---------- */
  // Contact form: no server needed - it opens the visitor's email app with the message filled in.
  function setupContact() {
    $("#contact-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var msg = $("#msg").value.trim();
      var out = $("#form-msg");
      if (!msg) { out.textContent = "Write a message first, then press Send."; $("#msg").focus(); return; }
      var url = "mailto:" + D.CONTACT_EMAIL + "?subject=" + encodeURIComponent("User Behaviour project question") + "&body=" + encodeURIComponent(msg);
      out.textContent = "Opening your email app\u2026";
      window.location.href = url;
    });
  }

  /* ---------- Active nav link ---------- */
  // Highlight the nav link of the section currently on screen (IntersectionObserver watches the sections).
  function setupNav() {
    var links = $$(".nav-links a[href^='#']");
    if (!("IntersectionObserver" in window)) return;
    var map = {};
    links.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && map[en.target.id]) {
          links.forEach(function (a) { a.classList.remove("is-active"); });
          map[en.target.id].classList.add("is-active");
        }
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    Object.keys(map).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  }

  /* ---------- Init ---------- */
  // START-UP: runs once the page has loaded. Builds the form and buttons, connects the buttons, and shows a Typical day so the page never starts empty.
  document.addEventListener("DOMContentLoaded", function () {
    $("#g-bar").style.strokeDasharray = GAUGE_LEN;
    $("#g-bar").style.strokeDashoffset = GAUGE_LEN;
    buildForm();
    buildPresets();
    setupContact();
    setupNav();

    $("#analyse").addEventListener("click", function () { clearPresetPress(); analyse(); });
    $("#reset").addEventListener("click", function () { setValues({}); $("#label").value = ""; clearPresetPress(); analyse(); });
    $("#clear-hist").addEventListener("click", function () { history = []; renderHistory(); });
    $("#analyze-form").addEventListener("submit", function (e) { e.preventDefault(); analyse(); });

    // first view: a typical day, so the page never starts empty
    setValues(D.PRESETS[0].values);
    $("#label").value = D.PRESETS[0].name;
    $(".chip").setAttribute("aria-pressed", "true");
    analyse(true);
    setEngine(false);
  });

  // exposed for tests
  // Exposed only so the scoring can be tested from the browser console.
  window.__IG = { demoScore: demoScore, bandOf: bandOf };
})();
