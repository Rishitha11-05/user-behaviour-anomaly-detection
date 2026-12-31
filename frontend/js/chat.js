/* InsiderGuard - small helper chat on the Test page.
   It is rule-based (no AI service): it explains the 9 inputs and the last score. */
window.UB_CHAT = (function () {
  var last = null;

  function setLast(result) { last = result; }

  function reply(q) {
    var I = window.UB_INPUTS, C = window.UB_CONFIG;
    q = (q || "").toLowerCase().trim();
    if (!q) return "Ask me about an input (for example \u201cfailed logins\u201d), or \u201cwhy this score?\u201d.";

    if (/why|flag|result|this score|last score/.test(q)) {
      if (!last) return "Analyse a session first, then ask again.";
      var d = (last.drivers || []).map(function (x) { return x.text + " (+" + x.points + ")"; });
      return "Score " + Math.round(last.score) + "/100 \u2014 " + (last.flagged ? "flagged for review" : "not flagged") +
        (d.length ? ". Biggest reasons: " + d.slice(0, 3).join(", ") + "." : ". Nothing stood out from a normal session.") +
        " A flag is a lead for a person to check, not proof of wrongdoing.";
    }

    if (/band|safe|watch|risk level/.test(q)) {
      return "Safe is 0\u2013" + (C.BANDS.watch - 1) + ", Watch is " + C.BANDS.watch + "\u2013" + (C.BANDS.risk - 1) + ", Risk is " + C.BANDS.risk + " and above.";
    }

    var hits = I.FIELDS.filter(function (f) {
      var words = (f.label + " " + f.key.replace(/_/g, " ")).toLowerCase().split(/[^a-z]+/).filter(function (w) { return w.length > 3; });
      return q.indexOf(f.group.toLowerCase()) >= 0 || words.some(function (w) { return q.indexOf(w) >= 0; });
    });
    if (hits.length) return hits.slice(0, 4).map(function (f) { return f.label + ": " + f.hint + "."; }).join(" ");

    return "I can explain the 9 inputs (login hour, device, files, data transfer and so on), the score bands, and why the last session got its score.";
  }

  function mount(root) {
    var log = root.querySelector(".chat-log"), form = root.querySelector("form"), input = root.querySelector("input");
    function add(who, text) {
      var p = document.createElement("p"); p.className = "chat-" + who; p.textContent = text;
      log.appendChild(p); log.scrollTop = log.scrollHeight;
    }
    add("bot", "Hi! Ask about an input, or \u201cwhy this score?\u201d.");
    form.addEventListener("submit", function (e) {
      e.preventDefault(); var q = input.value; if (!q.trim()) return;
      add("me", q); add("bot", reply(q)); input.value = "";
    });
  }

  return { mount: mount, setLast: setLast };
})();
