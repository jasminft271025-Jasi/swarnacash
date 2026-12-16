/* SwarnaCash — Phase 1 App Shell & Hash Router */
(function () {
  "use strict";

  const STORAGE_KEY = "swarnacash_state_v1";

  const STEPS = [
    { id: "welcome", name: "Welcome", hash: "#/welcome" },
    { id: "signup", name: "Sign-Up", hash: "#/signup" },
    { id: "kyc", name: "Identity Check", hash: "#/kyc" },
    { id: "consent", name: "Consent", hash: "#/consent" },
    { id: "offer", name: "Loan Offer", hash: "#/offer" },
    { id: "accept", name: "Accept & KFS", hash: "#/accept" },
    { id: "disbursed", name: "Money Received", hash: "#/disbursed" }
  ];

  const DEFAULT_STATE = {
    currentStepId: "welcome",
    highestStepIndex: 0,
    applicant: {
      name: "Lakshmi",
      age: 38,
      occupation: "Tailor",
      city: "Chennai",
      phone: "+91 98400 12345 (Sample)",
      purpose: "Daughter's college fees",
      requestedAmount: 100000,
      repaymentMode: "Bullet (12 months)",
      upiId: "lakshmi.sample@okaxis"
    }
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      return {
        ...structuredClone(DEFAULT_STATE),
        ...parsed,
        applicant: {
          ...DEFAULT_STATE.applicant,
          ...(parsed.applicant || {})
        }
      };
    } catch {
      return structuredClone(DEFAULT_STATE);
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in restricted modes
    }
  }

  let appState = loadState();

  const mainEl = document.getElementById("app-main");
  const backBtn = document.getElementById("btn-back");
  const restartBtn = document.getElementById("btn-restart");
  const stepLabelEl = document.getElementById("progress-step-label");
  const stepNameEl = document.getElementById("progress-step-name");
  const progressTrackEl = document.getElementById("progress-track");
  const progressFillEl = document.getElementById("progress-fill");

  function getStepIndex(stepId) {
    const idx = STEPS.findIndex((s) => s.id === stepId);
    return idx === -1 ? 0 : idx;
  }

  function navigateTo(stepId) {
    const idx = getStepIndex(stepId);
    const target = STEPS[idx];
    appState.currentStepId = target.id;
    if (idx > appState.highestStepIndex) {
      appState.highestStepIndex = idx;
    }
    saveState(appState);
    if (window.location.hash !== target.hash) {
      window.location.hash = target.hash;
    } else {
      render();
    }
  }

  function restartApp() {
    appState = structuredClone(DEFAULT_STATE);
    saveState(appState);
    if (window.location.hash !== "#/welcome") {
      window.location.hash = "#/welcome";
    } else {
      render();
    }
  }

  function syncFromHash() {
    const hash = window.location.hash;
    if (!hash) {
      // Restore saved step on refresh when no hash is present
      const savedStep = STEPS[getStepIndex(appState.currentStepId)];
      window.location.replace(savedStep.hash);
      return;
    }
    const cleanId = hash.replace(/^#\/?/, "").toLowerCase();
    const matched = STEPS.find((s) => s.id === cleanId);
    if (matched) {
      appState.currentStepId = matched.id;
      const idx = getStepIndex(matched.id);
      if (idx > appState.highestStepIndex) {
        appState.highestStepIndex = idx;
      }
      saveState(appState);
    } else {
      window.location.replace("#/welcome");
      return;
    }
    render();
  }

  function renderStepNav(currentIndex) {
    const chips = STEPS.map((step, idx) => {
      const activeClass = idx === currentIndex ? "active" : "";
      return `<button type="button" class="step-chip ${activeClass}" data-goto="${step.id}">${idx + 1}. ${step.name}</button>`;
    }).join("");
    return `
      <div class="card">
        <div class="info-label">Prototype Flow (Phase 1 Preview)</div>
        <div class="step-nav-list">${chips}</div>
      </div>
    `;
  }

  function renderWelcome() {
    return `
      <section class="card hero-card">
        <span class="badge">Option 1: Lending App</span>
        <div class="student-tag">By Jasmin Jariwala</div>
        <h1>SwarnaCash</h1>
        <p class="lead">
          See your eligible gold loan amount before leaving home, apply on your phone, and complete one short branch visit to assay your gold and receive money by UPI.
        </p>
      </section>

      <section class="card">
        <h2>Designed for Lakshmi</h2>
        <p class="muted" style="margin-top: 6px;">
          Lakshmi (38), a tailor in Chennai, needs <strong>Rs 1,00,000</strong> for her daughter's college fees without opaque deductions or paper forms.
        </p>
        <ul class="feature-list">
          <li class="feature-item">
            <span class="feature-icon">1</span>
            <span><strong>Clear Valuation:</strong> Lower of previous day or 30-day average IBJA rate—gold content only.</span>
          </li>
          <li class="feature-item">
            <span class="feature-icon">2</span>
            <span><strong>Up to 85% LTV:</strong> For consumption loans up to Rs 2.5 lakh, up to 12 months (Bullet or EMI).</span>
          </li>
          <li class="feature-item">
            <span class="feature-icon">3</span>
            <span><strong>Branch Assaying:</strong> You are present during testing; no doorstep pickup, full assay certificate copy.</span>
          </li>
        </ul>
      </section>

      <div class="actions-stack">
        <button type="button" class="btn-primary" data-next="signup">Start Loan Application</button>
      </div>
    `;
  }

  function renderPlaceholderScreen({
    stepNumber,
    title,
    summary,
    fields,
    complianceRule,
    nextId,
    nextLabel
  }) {
    const fieldCards = fields
      .map(
        (f) => `
        <div class="info-box">
          <div class="info-label">${f.label}</div>
          <div class="info-value">${f.value}</div>
        </div>
      `
      )
      .join("");

    return `
      <section class="card">
        <span class="placeholder-pill">Step ${stepNumber} Placeholder · Clickable</span>
        <h2>${title}</h2>
        <p class="muted" style="margin-top: 6px;">${summary}</p>
        <div class="info-grid">${fieldCards}</div>
      </section>

      <section class="compliance-box">
        <strong>RBI Gold Loan 2025 Compliance Note</strong>
        ${complianceRule}
      </section>

      <div class="actions-stack">
        ${
          nextId
            ? `<button type="button" class="btn-primary" data-next="${nextId}">${nextLabel}</button>`
            : `<button type="button" class="btn-primary" id="btn-finish-restart">Start New Application</button>`
        }
      </div>
    `;
  }

  function getScreenHtml(stepId) {
    const a = appState.applicant;
    switch (stepId) {
      case "welcome":
        return renderWelcome();
      case "signup":
        return renderPlaceholderScreen({
          stepNumber: 2,
          title: "Sign-Up & Profile",
          summary:
            "Prefilled sample profile for Lakshmi. No real Aadhaar, PAN, or bank data is collected in this prototype.",
          fields: [
            { label: "Applicant", value: `${a.name}, ${a.age}` },
            { label: "Occupation & City", value: `${a.occupation}, ${a.city}` },
            { label: "Mobile (Sample)", value: a.phone },
            { label: "Loan Purpose", value: a.purpose }
          ],
          complianceRule:
            "Eligible collateral: gold jewellery, ornaments, and coins only (up to 1 kg ornaments, 50 g coins per borrower). Bullion, Gold ETFs, and gold mutual funds are excluded.",
          nextId: "kyc",
          nextLabel: "Continue to Identity Check"
        });
      case "kyc":
        return renderPlaceholderScreen({
          stepNumber: 3,
          title: "Simulated Identity Check",
          summary:
            "Simulated KYC verification and collateral ownership declaration using prefilled sample records.",
          fields: [
            { label: "Aadhaar (Simulated)", value: "XXXX-XXXX-4821" },
            { label: "PAN (Simulated)", value: "ABCPL1234F" },
            { label: "Ownership", value: "Declared Self-Owned" },
            { label: "Own Bank / UPI", value: a.upiId }
          ],
          complianceRule:
            "Ownership declaration is mandatory. Loan proceeds can be disbursed only into the borrower's own verified bank account.",
          nextId: "consent",
          nextLabel: "Continue to Consent"
        });
      case "consent":
        return renderPlaceholderScreen({
          stepNumber: 4,
          title: "Consent & Branch Assaying Rules",
          summary:
            "Review transparency disclosures and confirm one short branch visit for gold testing and custody.",
          fields: [
            { label: "Assaying", value: "Borrower Present" },
            { label: "Gold Custody", value: "Branch Only (No Pickup)" },
            { label: "Valuation Basis", value: "Lower IBJA Rate" },
            { label: "Paperwork", value: "Zero Paper Forms" }
          ],
          complianceRule:
            "Gold must be assayed in the borrower's presence and stored only in the lender's branch by its employees—no doorstep pickup. An assay certificate with image, purity, gross/net weight, deductions, and value is provided.",
          nextId: "offer",
          nextLabel: "Continue to Loan Offer"
        });
      case "offer":
        return renderPlaceholderScreen({
          stepNumber: 5,
          title: "Eligible Loan Offer",
          summary:
            "Transparent estimate for Rs 1,00,000 consumption loan against 22K gold jewellery, up to 12 months.",
          fields: [
            { label: "Loan Amount", value: "Rs 1,00,000" },
            { label: "Max LTV Slab", value: "85% (<= Rs 2.5L)" },
            { label: "Repayment Mode", value: a.repaymentMode },
            { label: "Assessment", value: "Not Required (<= 2.5L)" }
          ],
          complianceRule:
            "Max LTV is 85% up to Rs 2.5 lakh (80% up to Rs 5L, 75% above Rs 5L), maintained throughout the tenure. For bullet loans, LTV uses total repayable at maturity (max 12 months).",
          nextId: "accept",
          nextLabel: "Continue to Accept Offer"
        });
      case "accept":
        return renderPlaceholderScreen({
          stepNumber: 6,
          title: "Accept & Key Fact Statement",
          summary:
            "Review the Key Fact Statement (KFS) with every charge disclosed and digitally accept your loan.",
          fields: [
            { label: "Disbursal Amount", value: "Rs 1,00,000" },
            { label: "Key Fact Statement", value: "All Charges Shown" },
            { label: "Assay Certificate", value: "Digital Copy Ready" },
            { label: "Payout Destination", value: a.upiId }
          ],
          complianceRule:
            "Key Fact Statement discloses every charge upfront. Before any auction on default, notice is sent and reserve price is at least 90% of current value (85% after two failed auctions), with surplus refunded within 7 working days.",
          nextId: "disbursed",
          nextLabel: "Accept & Receive Money"
        });
      case "disbursed":
        return renderPlaceholderScreen({
          stepNumber: 7,
          title: "Money Received via UPI",
          summary:
            "Rs 1,00,000 has been credited to Lakshmi's own bank account via UPI for her daughter's college fees.",
          fields: [
            { label: "Status", value: "Credited via UPI" },
            { label: "Amount Credited", value: "Rs 1,00,000" },
            { label: "UPI Reference", value: "UTR-SC2026121601" },
            { label: "Gold Release", value: "Same Day / <= 7 Days" }
          ],
          complianceRule:
            "Upon full repayment, pledged gold is released the same day and at most within 7 working days. Lender delay attracts Rs 5,000 per day compensation to the borrower.",
          nextId: null,
          nextLabel: ""
        });
      default:
        return renderWelcome();
    }
  }

  function render() {
    const idx = getStepIndex(appState.currentStepId);
    const step = STEPS[idx];

    // Update header controls & progress bar
    backBtn.disabled = idx === 0;
    stepLabelEl.textContent = `Step ${idx + 1} of ${STEPS.length}`;
    stepNameEl.textContent = step.name;
    const pct = ((idx + 1) / STEPS.length) * 100;
    progressFillEl.style.width = `${pct}%`;
    progressTrackEl.setAttribute("aria-valuenow", String(idx + 1));

    // Render screen + Phase 1 quick step navigator
    mainEl.innerHTML = getScreenHtml(step.id) + renderStepNav(idx);
    mainEl.scrollTop = 0;

    // Bind dynamic buttons
    const nextBtn = mainEl.querySelector("[data-next]");
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        navigateTo(nextBtn.getAttribute("data-next"));
      });
    }

    const finishRestartBtn = document.getElementById("btn-finish-restart");
    if (finishRestartBtn) {
      finishRestartBtn.addEventListener("click", restartApp);
    }

    mainEl.querySelectorAll("[data-goto]").forEach((chip) => {
      chip.addEventListener("click", () => {
        navigateTo(chip.getAttribute("data-goto"));
      });
    });
  }

  // Header button events
  backBtn.addEventListener("click", () => {
    const idx = getStepIndex(appState.currentStepId);
    if (idx > 0) {
      navigateTo(STEPS[idx - 1].id);
    }
  });

  restartBtn.addEventListener("click", restartApp);
  window.addEventListener("hashchange", syncFromHash);

  // Boot
  syncFromHash();
})();
