/* InsiderGuard - the 9 model inputs, shared by the Test page and the Dashboard page.
   One place to change a label, a range or an example. Field keys are the exact column names of the model. */
window.UB_INPUTS = (function () {
  var $ = function (id) { return document.getElementById(id); };

  var YESNO = [[0, "No"], [1, "Yes"]];

  var FIELDS = [
    { key: "login_hour",           label: "Login hour",                group: "Login",   type: "number", min: 0, max: 23,      step: 1,     int: true, def: 10,  hint: "Hour of login, 0 to 23" },
    { key: "device_type",          label: "Device type",               group: "Login",   type: "select", options: ["Desktop", "Laptop", "Mobile", "Tablet", "Unknown"], def: "Laptop", hint: "Desktop, Laptop, Mobile, Tablet or Unknown" },
    { key: "location_change",      label: "Location changed",          group: "Login",   type: "select", options: YESNO, def: 0, hint: "Did the login come from a new location?" },
    { key: "failed_login_count",   label: "Failed logins",             group: "Login",   type: "number", min: 0, max: 14,     step: 1,     int: true, def: 0,   hint: "Number of failed login attempts, 0 to 14" },
    { key: "session_duration_min", label: "Session length (minutes)",  group: "Session", type: "number", min: 1, max: 720,     step: 1,     def: 240, hint: "How long the session lasted, 1 to 720 minutes" },
    { key: "files_accessed",       label: "Files accessed",            group: "Session", type: "number", min: 0, max: 1000,    step: 1,     int: true, def: 25,  hint: "Number of files opened, 0 to 1000" },
    { key: "data_transfer_mb",     label: "Data transferred (MB)",     group: "Session", type: "number", min: 0, max: 20000,   step: "any", def: 40,  hint: "Total data moved, 0 to 20000 MB" },
    { key: "privilege_escalation", label: "Privilege escalation",      group: "Risk signals", type: "select", options: YESNO, def: 0, hint: "Did the user gain higher access rights?" },
    { key: "ip_reputation_score",  label: "IP reputation score",       group: "Risk signals", type: "number", min: 0, max: 100, step: 1, def: 10, hint: "0 = clean, 100 = very bad" }
  ];

  var EXAMPLES = [
    { name: "Typical session",     values: { login_hour: 10, device_type: "Laptop",  location_change: 0, failed_login_count: 0, session_duration_min: 240, files_accessed: 25,  data_transfer_mb: 40,   privilege_escalation: 0, ip_reputation_score: 10 } },
    { name: "Late-night odd login", values: { login_hour: 2,  device_type: "Unknown", location_change: 1, failed_login_count: 3, session_duration_min: 90,  files_accessed: 150, data_transfer_mb: 800,  privilege_escalation: 0, ip_reputation_score: 60 } },
    { name: "Mass download",       values: { login_hour: 23, device_type: "Desktop", location_change: 0, failed_login_count: 0, session_duration_min: 420, files_accessed: 900, data_transfer_mb: 6000, privilege_escalation: 0, ip_reputation_score: 30 } },
    { name: "Privilege escalation", values: { login_hour: 3,  device_type: "Mobile",  location_change: 1, failed_login_count: 6, session_duration_min: 30,  files_accessed: 300, data_transfer_mb: 1500, privilege_escalation: 1, ip_reputation_score: 85 } }
  ];

  function defaults() { var v = {}; FIELDS.forEach(function (f) { v[f.key] = ""; }); return v; }      // every box starts empty

  /* ---------- build the form (three boxes) ---------- */
  function make(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    return el;
  }

  function build(root) {
    root.innerHTML = "";
    var groups = [];
    FIELDS.forEach(function (f) { if (groups.indexOf(f.group) < 0) groups.push(f.group); });

    groups.forEach(function (g) {
      var wide = g === "Risk signals";
      var box = make("fieldset", "group" + (wide ? " wide" : ""));
      box.appendChild(make("legend", "", g));
      var holder = wide ? make("div", "fld-row") : box;

      FIELDS.filter(function (f) { return f.group === g; }).forEach(function (f) {
        var wrap = make("div", "fld");
        var label = make("label", "", f.label);
        label.setAttribute("for", "f_" + f.key);
        var input;
        if (f.type === "select") {
          input = document.createElement("select");
          var ph = document.createElement("option"); ph.value = ""; ph.textContent = "Select…"; input.appendChild(ph);
          f.options.forEach(function (o) {
            var opt = document.createElement("option");
            opt.value = Array.isArray(o) ? o[0] : o;
            opt.textContent = Array.isArray(o) ? o[1] : o;
            input.appendChild(opt);
          });
        } else {
          input = document.createElement("input");
          input.type = "number";
          input.min = f.min; input.max = f.max; input.step = f.step;
          input.inputMode = "decimal";
        }
        input.id = "f_" + f.key;
        input.value = "";                                   // no default value shown
        wrap.appendChild(label); wrap.appendChild(input); wrap.appendChild(make("small", "", f.hint));
        holder.appendChild(wrap);
      });
      if (wide) box.appendChild(holder);
      root.appendChild(box);
    });
  }

  /* ---------- read, check and fill the form ---------- */
  function read(errEl) {
    var vals = {}, ok = true;
    FIELDS.forEach(function (f) {
      var el = $("f_" + f.key);
      el.classList.remove("bad");
      if (f.type === "select") {
        if (el.value === "") { el.classList.add("bad"); ok = false; vals[f.key] = null; return; }
        vals[f.key] = Array.isArray(f.options[0]) ? Number(el.value) : el.value; return;
      }
      var raw = el.value.trim(), v = Number(raw);
      var bad = raw === "" || isNaN(v) || v < f.min || v > f.max || (f.int && v % 1 !== 0);
      if (bad) { el.classList.add("bad"); ok = false; }
      vals[f.key] = v;
    });
    if (errEl) errEl.textContent = ok ? "" : "Fill in every box with a value in range. Fix the boxes marked in red.";
    return ok ? vals : null;
  }

  function fill(vals) {
    FIELDS.forEach(function (f) {
      var el = $("f_" + f.key);
      el.value = vals[f.key] != null ? vals[f.key] : "";
      el.classList.remove("bad");
    });
  }

  /* show a score exactly as the model gives it (one decimal): 88.8 stays 88.8, 100 stays 100 */
  function fmt(n) { return String(Number(Number(n).toFixed(1))); }

  /* ---------- band: Safe / Watch / Risk ---------- */
  function band(score) {
    var B = (window.UB_CONFIG && window.UB_CONFIG.BANDS) || { watch: 25, risk: 50 };
    return score >= B.risk ? "Risk" : score >= B.watch ? "Watch" : "Safe";
  }

  /* Send the 9 values to the Python backend and return the trained models' answer.
     There is NO fake scoring: if the backend is not running, mode is "offline" and result is null. */
  function score(values) {
    var C = window.UB_CONFIG;
    if (!(window.UB_API && C && C.API_URL)) return Promise.resolve({ result: null, mode: "offline" });
    return window.UB_API.predict(values).then(function (r) {
      if (typeof r.score !== "number") throw new Error("no score in reply");
      r.drivers = r.drivers || [];
      return { result: r, mode: "api" };
    }).catch(function (err) { return { result: null, mode: "offline", error: err }; });
  }

  /* ---------- show the result (same ids on the Test and Dashboard pages) ---------- */
  var COLORS = { Safe: "#3a9b6a", Watch: "#e0a82e", Risk: "#B5482A" };
  var NEXT = {
    Safe:  ["No action needed.", "This session looks like normal behaviour."],
    Watch: ["Keep an eye on it.", "Some signals are unusual. Review it when there is time."],
    Risk:  ["Review this first.", "Check this session soon and confirm it with the user."]
  };

  function setGauge(scoreNum, color) {
    var bar = $("g-bar"), len = bar.getTotalLength();
    bar.style.strokeDasharray = len;
    bar.style.strokeDashoffset = len * (1 - scoreNum / 100);
    bar.style.opacity = scoreNum > 0 ? 1 : 0;
    if (color) bar.style.stroke = color;
  }

  function showEmpty() {
    setGauge(0);
    $("g-score").textContent = "–";
    var v = $("verdict"); v.textContent = "No result yet"; v.className = "badge idle";
    $("summary").textContent = "Pick an example or fill in the values, then press Analyse.";
    $("why-list").innerHTML = "";
    $("next-title").parentNode.hidden = true;
  }

  function setEngineState(online) {
    var pill = $("engine"), txt = $("engine-text");
    if (pill && txt) {
      pill.classList.toggle("live", online);
      txt.textContent = online ? "Trained model online" : "Backend offline";
    }
  }

  function showOffline(err) {
    setGauge(0);
    $("g-score").textContent = "–";
    var v = $("verdict"); v.textContent = "Backend offline"; v.className = "badge idle";
    var rejected = err && /API 4\d\d/.test(err.message);
    $("summary").textContent = rejected
      ? "The backend rejected these values. Check the terminal where api.py is running."
      : "The backend is not running. Open api.py in VS Code, click the play button, then press Analyse again.";
    $("why-list").innerHTML = "";
    $("next-title").parentNode.hidden = true;
    setEngineState(false);
  }

  function showResult(r, mode, err) {
    if (!r || mode === "offline") { showOffline(err); return; }
    var s = Number(r.score), b = band(s);
    setGauge(s, COLORS[b]);
    $("g-score").textContent = fmt(s);
    var v = $("verdict"); v.textContent = b; v.className = "badge " + b.toLowerCase();
    $("summary").textContent = "This session scored " + fmt(s) + " out of 100 and looks " + (b === "Risk" ? "risky" : b === "Watch" ? "worth watching" : "safe") + ".";

    var ul = $("why-list"); ul.innerHTML = "";
    var list = (r.drivers || []).slice(0, 5);
    if (!list.length) { ul.appendChild(make("li", "none", "Nothing stood out from a normal session.")); }
    list.forEach(function (d) {
      var li = document.createElement("li"), row = make("div", "row"), meter = make("div", "meter"), fillBar = document.createElement("span");
      row.appendChild(make("span", "", d.text));
      row.appendChild(make("span", "pts", "+" + (Math.round(d.points * 10) / 10)));
      fillBar.style.width = Math.min(100, d.points * 4) + "%";
      meter.appendChild(fillBar);
      li.appendChild(row); li.appendChild(meter); ul.appendChild(li);
    });

    $("next-title").textContent = NEXT[b][0];
    $("next-text").textContent = NEXT[b][1];
    $("next-title").parentNode.hidden = false;

    setEngineState(true);
  }

  /* chips: click an example to fill the form */
  function buildChips(root, onPick) {
    root.innerHTML = "";
    EXAMPLES.forEach(function (ex) {
      var b = make("button", "chip", ex.name);
      b.type = "button"; b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", function () {
        fill(ex.values);
        root.querySelectorAll(".chip").forEach(function (c) { c.setAttribute("aria-pressed", "false"); });
        b.setAttribute("aria-pressed", "true");
        if (onPick) onPick(ex);
      });
      root.appendChild(b);
    });
  }
  function clearChips(root) { root.querySelectorAll(".chip").forEach(function (c) { c.setAttribute("aria-pressed", "false"); }); }

  return {
    FIELDS: FIELDS, EXAMPLES: EXAMPLES, defaults: defaults,
    build: build, read: read, fill: fill,
    band: band, fmt: fmt, score: score, setEngineState: setEngineState,
    showEmpty: showEmpty, showResult: showResult,
    buildChips: buildChips, clearChips: clearChips
  };
})();