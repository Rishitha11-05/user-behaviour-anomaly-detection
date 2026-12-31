/* InsiderGuard - dashboard page: same 9-input checker as the Test page, plus API status, saved history and chat. */
(function () {
  var C = window.UB_CONFIG, I = window.UB_INPUTS;
  var $ = function (id) { return document.getElementById(id); };

  UB_AUTH.requireLogin();
  $("who").textContent = UB_AUTH.user() || "";
  $("logout").addEventListener("click", UB_AUTH.logout);

  I.build($("form-groups"));
  I.buildChips($("chips"));
  I.showEmpty();
  $("form-groups").addEventListener("input", function () { I.clearChips($("chips")); });

  // ----- API status -----
  function checkApi() {
    var el = $("api-status");
    UB_API.health().then(function (h) {
      el.className = "status " + (h.status === "ok" ? "ok" : "warn");
      el.textContent = h.status === "ok" ? "API online \u00b7 " + h.model : "API online, but no trained model yet";
    }).catch(function () { el.className = "status off"; el.textContent = "API offline \u2014 using demo scoring"; });
  }
  checkApi();

  // ----- scoring -----
  function analyse() {
    var values = I.read($("form-error"));
    if (!values) return;
    var btn = $("analyse"); btn.disabled = true;
    I.score(values).then(function (out) {
      I.showResult(out.result, out.mode);
      if (window.UB_CHAT) UB_CHAT.setLast(out.result);
      pushHistory(Math.round(out.result.score), I.band(out.result.score));
    }).then(function () { btn.disabled = false; });
  }
  $("analyse").addEventListener("click", analyse);
  $("analyze-form").addEventListener("submit", function (e) { e.preventDefault(); analyse(); });
  $("reset").addEventListener("click", function () {
    I.fill(I.defaults()); I.clearChips($("chips")); I.showEmpty(); $("form-error").textContent = "";
  });

  // ----- history (kept in this browser only) -----
  function loadHistory() { try { return JSON.parse(localStorage.getItem(C.HISTORY_KEY)) || []; } catch (e) { return []; } }
  function pushHistory(score, b) {
    var h = loadHistory(); h.unshift({ t: new Date().toLocaleTimeString(), score: score, band: b });
    try { localStorage.setItem(C.HISTORY_KEY, JSON.stringify(h.slice(0, 8))); } catch (e) {}
    renderHistory();
  }
  function renderHistory() {
    var ul = $("history"), h = loadHistory(); ul.innerHTML = "";
    $("hist-empty").hidden = h.length > 0;
    h.forEach(function (x) {
      var li = document.createElement("li"); li.textContent = x.t + " \u2014 " + x.score + " (" + x.band + ")"; ul.appendChild(li);
    });
  }
  renderHistory();

  UB_CHAT.mount($("chat"));
})();
