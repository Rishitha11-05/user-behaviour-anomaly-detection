/* User Behaviour — DEMO login (runs in the browser only, so it is NOT real security).
   It just keeps the dashboard behind a sign-in screen for the project demo. */
window.UB_AUTH = (function () {
  var C = window.UB_CONFIG;
  function read() { try { return sessionStorage.getItem(C.SESSION_KEY); } catch (e) { return null; } }
  function write(v) { try { v ? sessionStorage.setItem(C.SESSION_KEY, v) : sessionStorage.removeItem(C.SESSION_KEY); } catch (e) {} }

  function login(user, pass) {
    if (user === C.DEMO_USER && pass === C.DEMO_PASS) { write(user); return true; }
    return false;
  }
  function logout() { write(null); window.location.href = "login.html"; }
  function user() { return read(); }
  // Call at the top of a protected page: sends the visitor to the login page if not signed in.
  function requireLogin() { if (!read()) window.location.replace("login.html"); }

  return { login: login, logout: logout, user: user, requireLogin: requireLogin };
})();
