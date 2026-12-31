/* InsiderGuard - Test page: build the 9-input form, score one session, keep a compare table. */
(function () {
  var I = window.UB_INPUTS;
  var $ = function (id) { return document.getElementById(id); };
  var count = 0;

  I.build($("form-groups"));
  I.buildChips($("chips"), function (ex) { $("label").value = ex.name; });
  I.showEmpty();
  if (window.UB_CHAT) UB_CHAT.mount($("chat"));

  if ($("engine")) $("engine").style.display = "none";      // no status tag on the page

  // typing in any box un-selects the example chip
  $("form-groups").addEventListener("input", function () { I.clearChips($("chips")); });

  function addRow(name, r) {
    var s = Number(r.score), b = I.band(s), tr = document.createElement("tr");

    var td1 = document.createElement("td"); td1.textContent = name;

    var td2 = document.createElement("td"), cell = document.createElement("div"), num = document.createElement("b");
    cell.className = "scorecell"; num.textContent = I.fmt(s);
    var meter = document.createElement("div"), bar = document.createElement("span");
    meter.className = "meter"; bar.style.width = s + "%"; meter.appendChild(bar);
    cell.appendChild(num); cell.appendChild(meter); td2.appendChild(cell);

    var td3 = document.createElement("td"), badge = document.createElement("span");
    badge.className = "badge " + b.toLowerCase(); badge.textContent = b; td3.appendChild(badge);

    var td4 = document.createElement("td");
    td4.textContent = (r.drivers && r.drivers[0]) ? r.drivers[0].text : "None";

    [td1, td2, td3, td4].forEach(function (td) { tr.appendChild(td); });
    $("hist-body").appendChild(tr);
    $("hist-wrap").hidden = false; $("hist-empty").hidden = true; $("clear-hist").hidden = false;
  }

  function analyse() {
    var values = I.read($("form-error"));
    if (!values) return;
    var btn = $("analyse"); btn.disabled = true;
    I.score(values).then(function (out) {
      I.showResult(out.result, out.mode, out.error);
      if (out.mode === "offline") return;                     // nothing real to show or save
      if (window.UB_CHAT) UB_CHAT.setLast(out.result);
      count += 1;
      addRow($("label").value.trim() || "Check " + count, out.result);
    }).then(function () { btn.disabled = false; });
  }

  $("analyse").addEventListener("click", analyse);
  $("analyze-form").addEventListener("submit", function (e) { e.preventDefault(); analyse(); });

  $("reset").addEventListener("click", function () {
    I.fill(I.defaults()); I.clearChips($("chips")); I.showEmpty();
    $("label").value = ""; $("form-error").textContent = "";
  });

  $("clear-hist").addEventListener("click", function () {
    $("hist-body").innerHTML = ""; count = 0;
    $("hist-wrap").hidden = true; $("hist-empty").hidden = false; $("clear-hist").hidden = true;
  });
})();