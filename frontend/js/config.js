/* User Behaviour — settings for the Test page.
   API_URL: where the Python API runs (see README). Leave "" to run the pages without the API.
   Load this file AFTER js/data.js so the home page and these pages can share one API address. */
window.UB_CONFIG = {
  API_URL: (window.USERBEHAVIOUR && window.USERBEHAVIOUR.API_URL) || "http://127.0.0.1:8000",

  API_KEY: "http://127.0.0.1:8000/predict",

  HISTORY_KEY: "ub_history",
  BANDS: (window.USERBEHAVIOUR && window.USERBEHAVIOUR.BANDS) || {
    watch: 25,
    risk: 50
  }
};