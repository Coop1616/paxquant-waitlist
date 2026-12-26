/* PaxQuant Investor News: client-side topic filter on /news/ */
(function () {
  "use strict";
  var pills = Array.prototype.slice.call(document.querySelectorAll(".topic-pill[data-filter]"));
  if (!pills.length) return;
  var sections = Array.prototype.slice.call(document.querySelectorAll("[data-topic-section]"));
  function apply(filter, updateHash) {
    pills.forEach(function (p) { p.setAttribute("aria-pressed", p.getAttribute("data-filter") === filter ? "true" : "false"); });
    sections.forEach(function (s) { s.hidden = !(filter === "all" || s.getAttribute("data-topic-section") === filter); });
    if (updateHash) {
      try { history.replaceState(null, "", filter === "all" ? location.pathname : "#" + filter); } catch (e) {}
    }
  }
  pills.forEach(function (p) {
    p.addEventListener("click", function () { apply(p.getAttribute("data-filter"), true); });
  });
  var h = (location.hash || "").replace("#", "");
  if (h && sections.some(function (s) { return s.getAttribute("data-topic-section") === h; })) apply(h, false);
})();
