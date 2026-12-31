/* InsiderGuard - small wrapper around the Python API (backend/app/main.py). */
window.UB_API = (function () {
  var base = function () { return window.UB_CONFIG.API_URL.replace(/\/$/, ""); };

  function getJson(path) {
    return fetch(base() + path).then(function (r) {
      if (!r.ok) throw new Error("API " + r.status);
      return r.json();
    });
  }

  // {"status": "ok" | "no_model", ...} - rejects if the API is not running.
  function health() { return getJson("/health"); }

  // values: the 9 inputs, e.g. {login_hour: 2, device_type: "Unknown", ...} -> {score, flagged, model, drivers[]}
  function predict(values) {
    return fetch(base() + "/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ features: values })
    }).then(function (r) {
      if (!r.ok) throw new Error("API " + r.status);
      return r.json();
    });
  }

  return { health: health, predict: predict };
})();
