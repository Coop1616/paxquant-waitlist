/* PaxQuant free calculators: cap rate + rental cash flow. Pure client-side. */
(function () {
  "use strict";

  var usd0 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  var usd2 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function money(n, cents) {
    if (!isFinite(n)) return "\u2014";
    var s = cents ? usd2.format(Math.abs(n)) : usd0.format(Math.abs(n));
    return (n < 0 && Math.abs(n) >= (cents ? 0.005 : 0.5) ? "\u2212" : "") + s;
  }
  function pct(n, d) {
    if (!isFinite(n)) return "\u2014";
    d = d == null ? 2 : d;
    return (n < 0 && Math.abs(n) >= 0.5 * Math.pow(10, -d) ? "\u2212" : "") + Math.abs(n).toFixed(d) + "%";
  }
  function ratio(n) {
    if (!isFinite(n)) return "\u2014";
    return n.toFixed(2);
  }

  // Read a numeric input; blanks/invalid -> 0. Optional min/max clamp.
  function num(form, name, min, max) {
    var el = form.elements[name];
    if (!el) return 0;
    var v = parseFloat(String(el.value).replace(/,/g, ""));
    if (!isFinite(v)) v = 0;
    if (min != null && v < min) v = min;
    if (max != null && v > max) v = max;
    return v;
  }

  function setText(root, key, text) {
    var el = root.querySelector('[data-out="' + key + '"]');
    if (el) el.textContent = text;
  }

  // ---------- Shared operating math ----------
  // Vacancy applies to gross rent + other income. Management is a % of collected rent.
  function operating(i) {
    var grossAnnual = (i.rent + i.other) * 12;
    var vacancyLoss = grossAnnual * (i.vacancy / 100);
    var egi = grossAnnual - vacancyLoss;
    var collectedRent = i.rent * 12 * (1 - i.vacancy / 100);
    var management = collectedRent * (i.mgmt / 100);
    return { grossAnnual: grossAnnual, vacancyLoss: vacancyLoss, egi: egi, collectedRent: collectedRent, management: management };
  }

  // Monthly principal & interest for a fully amortizing loan.
  function monthlyPI(loan, annualRatePct, years) {
    if (!(loan > 0)) return 0;
    var n = Math.round(years * 12);
    if (!(n > 0)) return 0;
    var r = annualRatePct / 100 / 12;
    if (r === 0) return loan / n;
    var f = Math.pow(1 + r, n);
    return loan * r * f / (f - 1);
  }

  // ---------- Cap rate calculator ----------
  function initCapRate(form) {
    var out = document.querySelector("[data-results]");
    function calc() {
      var i = {
        price: num(form, "price", 0),
        rent: num(form, "rent", 0),
        other: num(form, "other", 0),
        vacancy: num(form, "vacancy", 0, 100),
        mgmt: num(form, "mgmt", 0, 100),
        taxes: num(form, "taxes", 0),
        insurance: num(form, "insurance", 0),
        repairs: num(form, "repairs", 0),
        hoa: num(form, "hoa", 0)
      };
      var o = operating(i);
      var opex = i.taxes + i.insurance + o.management + i.repairs * 12 + i.hoa * 12;
      var noi = o.egi - opex;
      var cap = i.price > 0 ? noi / i.price * 100 : NaN;
      var oer = o.egi > 0 ? opex / o.egi * 100 : NaN;

      setText(out, "cap", pct(cap));
      setText(out, "noi", money(noi));
      setText(out, "noiMonthly", money(noi / 12));
      setText(out, "gpi", money(o.grossAnnual));
      setText(out, "vacancyLoss", money(o.vacancyLoss));
      setText(out, "egi", money(o.egi));
      setText(out, "management", money(o.management));
      setText(out, "opex", money(opex));
      setText(out, "oer", pct(oer, 1));
      var primary = out.querySelector(".primary-result");
      if (primary) primary.classList.toggle("is-negative", isFinite(cap) && cap < 0);

      [6, 7, 8, 9, 10].forEach(function (t) {
        var priceCell = out.querySelector('[data-target-price="' + t + '"]');
        var diffCell = out.querySelector('[data-target-diff="' + t + '"]');
        if (noi > 0) {
          var p = noi / (t / 100);
          if (priceCell) priceCell.textContent = money(p);
          if (diffCell) {
            var d = p - i.price;
            diffCell.textContent = i.price > 0 ? (d >= 0 ? "+" : "\u2212") + usd0.format(Math.abs(d)) : "\u2014";
            diffCell.classList.toggle("neg", i.price > 0 && d < 0);
          }
        } else {
          if (priceCell) priceCell.textContent = "\u2014";
          if (diffCell) { diffCell.textContent = "\u2014"; diffCell.classList.remove("neg"); }
        }
      });
    }
    bind(form, calc);
  }

  // ---------- Rental cash flow calculator ----------
  function initCashFlow(form) {
    var out = document.querySelector("[data-results]");
    function calc() {
      var i = {
        price: num(form, "price", 0),
        downPct: num(form, "downPct", 0, 100),
        closing: num(form, "closing", 0),
        rehab: num(form, "rehab", 0),
        rate: num(form, "rate", 0, 100),
        term: num(form, "term", 0, 50),
        rent: num(form, "rent", 0),
        other: num(form, "other", 0),
        vacancy: num(form, "vacancy", 0, 100),
        mgmt: num(form, "mgmt", 0, 100),
        taxes: num(form, "taxes", 0),
        insurance: num(form, "insurance", 0),
        repairs: num(form, "repairs", 0),
        capex: num(form, "capex", 0),
        hoa: num(form, "hoa", 0)
      };
      var downAmt = i.price * i.downPct / 100;
      var loan = Math.max(0, i.price - downAmt);
      var pi = monthlyPI(loan, i.rate, i.term);
      var o = operating(i);
      var egiM = o.egi / 12;
      var mgmtM = o.management / 12;
      var opexM = i.taxes / 12 + i.insurance / 12 + mgmtM + i.repairs + i.capex + i.hoa;
      var noiM = egiM - opexM;
      var noiA = noiM * 12;
      var cfM = noiM - pi;
      var cfA = cfM * 12;
      var cashNeeded = downAmt + i.closing + i.rehab;
      var coc = cashNeeded > 0 ? cfA / cashNeeded * 100 : NaN;
      var cap = i.price > 0 ? noiA / i.price * 100 : NaN;
      var debtA = pi * 12;
      var dscr = debtA > 0 ? noiA / debtA : NaN;
      var onePct = i.price > 0 ? i.rent / i.price * 100 : NaN;

      var downReadout = form.querySelector("[data-down-amount]");
      if (downReadout) downReadout.textContent = money(downAmt) + " down \u00b7 " + money(loan) + " loan";

      setText(out, "cfMonthly", money(cfM));
      setText(out, "cfAnnual", money(cfA));
      setText(out, "coc", pct(coc));
      setText(out, "cap", pct(cap));
      setText(out, "dscr", debtA > 0 ? ratio(dscr) : (loan > 0 ? "\u2014" : "No debt"));
      setText(out, "pi", money(pi, true));
      setText(out, "loan", money(loan));
      setText(out, "cashNeeded", money(cashNeeded));
      setText(out, "onePct", pct(onePct));

      var primary = out.querySelector(".primary-result");
      if (primary) primary.classList.toggle("is-negative", cfM < -0.5);
      [["cfAnnual", cfA], ["coc", coc]].forEach(function (p) {
        var el = out.querySelector('[data-out="' + p[0] + '"]');
        if (el) { el.classList.toggle("neg", isFinite(p[1]) && p[1] < -0.005); el.classList.toggle("pos", isFinite(p[1]) && p[1] > 0.005); }
      });
      var badge = out.querySelector("[data-one-pct-badge]");
      if (badge) {
        if (!isFinite(onePct)) { badge.hidden = true; }
        else {
          badge.hidden = false;
          var pass = onePct >= 1 - 1e-9;
          badge.textContent = pass ? "Meets 1% rule" : "Below 1% rule";
          badge.className = "rule-badge " + (pass ? "pass" : "fail");
        }
      }

      // Breakdown
      setText(out, "bdIncome", money(egiM));
      setText(out, "bdOpex", money(opexM));
      setText(out, "bdMortgage", money(pi));
      setText(out, "bdCash", money(cfM));
      var max = Math.max(egiM, opexM, pi, Math.abs(cfM), 1);
      [["bdIncomeBar", egiM], ["bdOpexBar", opexM], ["bdMortgageBar", pi], ["bdCashBar", Math.abs(cfM)]].forEach(function (p) {
        var el = out.querySelector('[data-bar="' + p[0] + '"]');
        if (el) el.style.width = Math.min(100, p[1] / max * 100).toFixed(1) + "%";
      });
      var cashBar = out.querySelector('[data-bar="bdCashBar"]');
      if (cashBar) cashBar.classList.toggle("neg", cfM < -0.5);
      var cashVal = out.querySelector('[data-out="bdCash"]');
      if (cashVal) cashVal.classList.toggle("neg", cfM < -0.5);
    }
    bind(form, calc);
  }

  function bind(form, calc) {
    form.addEventListener("input", calc);
    form.addEventListener("change", calc);
    form.addEventListener("submit", function (e) { e.preventDefault(); calc(); });
    form.addEventListener("reset", function () { setTimeout(calc, 0); });
    var reset = document.querySelector("[data-calc-reset]");
    if (reset) reset.addEventListener("click", function () { form.reset(); setTimeout(calc, 0); });
    calc();
  }

  var capForm = document.querySelector('form[data-calculator="cap-rate"]');
  if (capForm) initCapRate(capForm);
  var cfForm = document.querySelector('form[data-calculator="cash-flow"]');
  if (cfForm) initCashFlow(cfForm);
  // Founding Beta prompt: smooth-scroll to the waitlist form and focus the email field.
  document.querySelectorAll("[data-calc-beta-cta]").forEach(function (el) {
    el.addEventListener("click", function (e) {
      var target = document.getElementById("waitlist");
      if (!target) return;
      e.preventDefault();
      var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      var email = target.querySelector('input[name="email"]');
      if (email && !email.disabled) {
        setTimeout(function () { try { email.focus({ preventScroll: true }); } catch (err) { email.focus(); } }, reduce ? 0 : 650);
      }
      if (window.history && history.replaceState) history.replaceState(null, "", window.location.pathname + window.location.search + "#waitlist");
    });
  });
})();
