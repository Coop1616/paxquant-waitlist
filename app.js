/* PaxQuant waitlist landing page */
(function () {
  "use strict";

  // ---------------------------------------------------------------------------
  // FORMSPREE_ENDPOINT: Formspree form URL that receives waitlist submissions.
  // Email addresses are not stored in localStorage.
  // ---------------------------------------------------------------------------
  const FORMSPREE_ENDPOINT = "https://formspree.io/f/mrpkodgj";

  const STORAGE_KEY = "pq-waitlist";
  const THEME_KEY = "pq-theme";
  const UTM_KEY = "paxquant_utm";
  const UTM_FIELDS = ["utm_source", "utm_medium", "utm_campaign"];

  function readUtm() {
    try {
      const raw = sessionStorage.getItem(UTM_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (e) { return {}; }
  }

  function captureUtm() {
    try {
      const params = new URLSearchParams(window.location.search);
      const found = {};
      let any = false;
      UTM_FIELDS.forEach(function (key) {
        const value = params.get(key);
        if (value) {
          found[key] = String(value).slice(0, 200);
          any = true;
        }
      });
      if (any) sessionStorage.setItem(UTM_KEY, JSON.stringify(found));
    } catch (e) {}
  }
  captureUtm();

  // ----- Theme toggle -----
  const root = document.documentElement;
  const toggle = document.getElementById("theme-toggle");
  function syncToggle() {
    const dark = root.getAttribute("data-theme") === "dark";
    if (toggle) toggle.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#0f172a" : "#1b2b44");
  }
  if (toggle) {
    toggle.addEventListener("click", function () {
      const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
      syncToggle();
    });
  }
  syncToggle();

  // ----- Footer year -----
  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  // ----- Waitlist forms -----
  const forms = Array.from(document.querySelectorAll("[data-waitlist-form]"));
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function readStored() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      // Never keep an email address in localStorage. Migrate any older stored signup to a non-PII flag.
      if (raw === "1") return { submitted: true };
      try {
        const parsed = JSON.parse(raw);
        if (parsed && (parsed.submitted === true || parsed.submitted === "1" || parsed.email)) {
          localStorage.setItem(STORAGE_KEY, "1");
          return { submitted: true };
        }
      } catch (e) {}
      localStorage.removeItem(STORAGE_KEY);
      return null;
    } catch (e) { return null; }
  }
  function writeStored() {
    try { localStorage.setItem(STORAGE_KEY, "1"); } catch (e) {}
  }

  function showSuccess(form, entry) {
    const status = form.querySelector("[data-form-status]");
    const note = form.querySelector("[data-form-note]");
    const chip = form.querySelector("[data-plan-chip]");
    const row = form.querySelector(".form-row");
    if (row) row.hidden = true;
    if (note) note.hidden = true;
    if (chip) chip.hidden = true;
    if (status) {
      status.className = "form-status";
      status.innerHTML = "";
      const box = document.createElement("div");
      box.className = "form-success";
      const check = document.createElement("span");
      check.className = "check";
      check.setAttribute("aria-hidden", "true");
      check.textContent = "✓";
      const text = document.createElement("div");
      const strong = document.createElement("strong");
      strong.textContent = "You're on the list!";
      const sub = document.createElement("span");
      sub.className = "sub";
      sub.textContent = "Thanks for joining the PaxQuant waitlist" + (entry && entry.email ? " — we'll reach out at " + entry.email : "") + ".";
      text.appendChild(strong);
      text.appendChild(sub);
      box.appendChild(check);
      box.appendChild(text);
      status.appendChild(box);
    }
  }

  function setPlan(plan) {
    forms.forEach(function (form) {
      const hidden = form.querySelector('input[name="plan"]');
      const chip = form.querySelector("[data-plan-chip]");
      if (hidden) hidden.value = plan || "";
      if (chip) {
        chip.hidden = !plan;
        chip.textContent = plan ? "Selected plan: " + plan : "";
      }
    });
  }

  forms.forEach(function (form) {
    form.addEventListener("submit", async function (ev) {
      ev.preventDefault();
      const emailInput = form.querySelector('input[name="email"]');
      const strategyInput = form.querySelector('select[name="strategy"]');
      const planInput = form.querySelector('input[name="plan"]');
      const status = form.querySelector("[data-form-status]");
      const email = (emailInput.value || "").trim();

      if (!EMAIL_RE.test(email)) {
        emailInput.setAttribute("aria-invalid", "true");
        if (status) { status.className = "form-status is-error"; status.textContent = "Please enter a valid email address."; }
        emailInput.focus();
        return;
      }
      emailInput.removeAttribute("aria-invalid");

      const gotchaInput = form.querySelector('input[name="_gotcha"]');
      const entry = {
        email: email,
        strategy: strategyInput ? strategyInput.value : "",
        plan: planInput ? planInput.value : "",
        source: "paxquant-waitlist",
        page_path: window.location.pathname,
        submittedAt: new Date().toISOString(),
        _gotcha: gotchaInput ? gotchaInput.value : ""
      };
      const utm = readUtm();
      UTM_FIELDS.forEach(function (key) {
        if (utm[key]) entry[key] = utm[key];
      });
      writeStored();

      const btn = form.querySelector('button[type="submit"]');
      if (FORMSPREE_ENDPOINT) {
        if (btn) { btn.disabled = true; btn.textContent = "Joining…"; }
        try {
          const res = await fetch(FORMSPREE_ENDPOINT, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(entry)
          });
          if (!res.ok) throw new Error("Formspree responded " + res.status);
        } catch (err) {
          if (btn) { btn.disabled = false; btn.textContent = "Join the Waitlist"; }
          if (status) { status.className = "form-status is-error"; status.textContent = "Something went wrong. Please try again in a moment."; }
          return;
        }
      }

      if (typeof window.gtag === "function") {
        const eventParams = {
          event_category: "engagement",
          page_path: window.location.pathname
        };
        UTM_FIELDS.forEach(function (key) {
          if (utm[key]) eventParams[key] = utm[key];
        });
        window.gtag("event", "waitlist_signup", eventParams);
      }

      forms.forEach(function (f) { showSuccess(f, entry); });
    });

    const emailInput = form.querySelector('input[name="email"]');
    emailInput.addEventListener("input", function () {
      emailInput.removeAttribute("aria-invalid");
      const status = form.querySelector("[data-form-status]");
      if (status && status.classList.contains("is-error")) { status.textContent = ""; status.className = "form-status"; }
    });
  });

  // Restore confirmation if this browser already joined.
  const stored = readStored();
  if (stored && stored.submitted) forms.forEach(function (f) { showSuccess(f, stored); });

  // ----- Scroll to waitlist + preselect tier -----
  function scrollToWaitlist() {
    const target = document.getElementById("waitlist");
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  document.querySelectorAll("[data-scroll-waitlist]").forEach(function (el) {
    el.addEventListener("click", function (ev) { ev.preventDefault(); scrollToWaitlist(); });
  });
  document.querySelectorAll("[data-plan]").forEach(function (el) {
    el.addEventListener("click", function (ev) {
      ev.preventDefault();
      setPlan(el.getAttribute("data-plan"));
      scrollToWaitlist();
      const already = readStored();
      if (!(already && already.submitted)) {
        const first = document.getElementById("hero-email");
        if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 600);
      }
    });
  });
})();
