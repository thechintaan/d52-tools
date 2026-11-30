/* Theme for Pookie Memo: Paper and Ink (D52, shared with every D52 tool via "d52.theme";
   with nothing stored it follows the system setting) and Pookie (the original look, Memo only, "d52.memo.theme").
   Loaded in <head> so the page never flashes the wrong theme. External file so it also works in the extension. */
(function () {
  var root = document.documentElement, ORDER = ["paper", "ink", "pookie"], NAMES = { paper: "Paper", ink: "Ink", pookie: "Pookie" };
  function stored() {
    try { return localStorage.getItem("d52.memo.theme") === "pookie" ? "pookie" : localStorage.getItem("d52.theme"); } catch (e) { return null; }
  }
  var t = stored(); if (t) root.dataset.theme = t;
  function current() { return root.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "ink" : "paper"); }
  function next() { return ORDER[(ORDER.indexOf(current()) + 1) % ORDER.length]; }
  function label() {
    var b = document.getElementById("themeBtn"); if (!b) return;
    b.title = "Theme: " + NAMES[current()] + " — switch to " + NAMES[next()]; b.setAttribute("aria-label", b.title);
  }
  function set(t) {
    root.dataset.theme = t;
    try { if (t === "pookie") localStorage.setItem("d52.memo.theme", "pookie"); else { localStorage.removeItem("d52.memo.theme"); localStorage.setItem("d52.theme", t); } } catch (e) {}
    label();
  }
  document.addEventListener("DOMContentLoaded", function () {
    var b = document.getElementById("themeBtn"); if (b) b.addEventListener("click", function () { set(next()); });
    label();
  });
  window.MemoTheme = { current: current, set: set };
})();
