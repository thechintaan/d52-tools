/* Theme for Pookie Memo: D52 Paper / Ink, like every D52 tool. With nothing stored it follows the
   system setting; the choice is shared with the other tools via "d52.theme".
   Loaded in <head> so the page never flashes the wrong theme. External file so it also works in the extension. */
(function () {
  var root = document.documentElement, NAMES = { paper: "Paper", ink: "Ink" };
  try {
    localStorage.removeItem("d52.memo.theme");               // the retired Pookie theme
    var t = localStorage.getItem("d52.theme"); if (t === "paper" || t === "ink") root.dataset.theme = t;
  } catch (e) {}
  function current() { return root.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "ink" : "paper"); }
  function other() { return current() === "ink" ? "paper" : "ink"; }
  function label() { var b = document.getElementById("themeBtn"); if (b) { b.title = "Switch to " + NAMES[other()]; b.setAttribute("aria-label", b.title); } }
  function set(t) { root.dataset.theme = t; try { localStorage.setItem("d52.theme", t); } catch (e) {} label(); }
  document.addEventListener("DOMContentLoaded", function () {
    var b = document.getElementById("themeBtn"); if (b) b.addEventListener("click", function () { set(other()); });
    label();
  });
  window.MemoTheme = { current: current, set: set };
})();
