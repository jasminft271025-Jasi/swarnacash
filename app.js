/* SwarnaCash — Phase 4 Hardened App */
(function () {
  "use strict";

  const CFG = window.SWARNACASH_CONFIG;
  const RULES = window.SwarnaRules;
  const META = window.SWARNACASH_META;
  const STORAGE_KEY = "swarnacash_state_v4";

  const STEPS = [
    { id: "welcome", name: "Welcome", hash: "#/welcome" },
    { id: "mobile", name: "Mobile & OTP", hash: "#/mobile" },
    { id: "kyc", name: "e-KYC & PAN", hash: "#/kyc" },
    { id: "address", name: "Address", hash: "#/address" },
    { id: "consent", name: "Consent", hash: "#/consent" },
    { id: "gold", name: "Your Gold", hash: "#/gold" },
    { id: "estimate", name: "Live Estimate", hash: "#/estimate" },
    { id: "offer", name: "Loan Offer", hash: "#/offer" },
    { id: "kfs", name: "KFS & Terms", hash: "#/kfs" },
    { id: "slot", name: "Branch Slot", hash: "#/slot" },
    { id: "branch", name: "At Branch (Sim)", hash: "#/branch" },
    { id: "esign", name: "OTP e-Sign", hash: "#/esign" },
    { id: "bank", name: "Bank Account", hash: "#/bank" },
    { id: "payout", name: "UPI Payout", hash: "#/payout" },
    { id: "myloan", name: "My Loan", hash: "#/myloan" }
  ];

  function todayIso() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function createDefaultState() {
    const today = todayIso();
    return {
      lang: "en",
      activeView: "customer",
      checkerReturnStep: "welcome",
      behindOpen: false,
      currentStepId: "welcome",
      mobile: "9840012345",
      mobileOtp: "123456",
      mobileVerified: false,
      aadhaarMasked: "XXXX-XXXX-4821",
      ekycOtp: "123456",
      pan: "ABCPL1234F",
      kycVerified: false,
      pincode: "600017",
      pincodeError: "",
      street: "14, Habibullah Road, T. Nagar",
      district: "Chennai",
      state: "Tamil Nadu",
      pincodeSource: "sample",
      addressVerified: false,
      consents: { kyc: false, appraisal: false, payout: false },
      goldItems: [
        {
          id: "item-1",
          name: "Gold Necklace",
          category: "jewellery",
          purity: "916",
          grossGrams: 12.5,
          stoneGrams: 1.0,
          photoDataUrl: ""
        },
        {
          id: "item-2",
          name: "Gold Bangles (Pair)",
          category: "jewellery",
          purity: "916",
          grossGrams: 6.0,
          stoneGrams: 0,
          photoDataUrl: ""
        }
      ],
      goldConfirmed: false,
      estimateConfirmed: false,
      loanRequest: { amount: 100000, months: 12, mode: "bullet", monthlyIncome: 35000 },
      offerConfirmed: false,
      ownershipDeclared: false,
      kfsConfirmed: false,
      branchSlot: {
        branch: "SwarnaCash T. Nagar Branch, Chennai",
        date: RULES.addMonthsIso(today, 0) < today ? today : today,
        time: "10:30 AM - 11:00 AM",
        bookingId: "SC-CHN-7482"
      },
      slotConfirmed: false,
      branchAssay: {
        confirmed: false,
        note: "Karatmeter + acid test in borrower's presence. 1.0 g stone/wax deducted from necklace.",
        items: null,
        certHash: "",
        verifyStatus: ""
      },
      esignOtp: "123456",
      esigned: false,
      ifsc: "SBIN0000800",
      ifscError: "",
      bankName: "State Bank of India",
      bankBranch: "CHENNAI MAIN",
      bankSource: "sample",
      accountNumber: "XXXX-XXXX-8912",
      upiId: "lakshmi.sample@okaxis",
      bankConfirmed: false,
      payout: {
        completed: false,
        utr: "UTR-SC202612169012",
        disbursedDate: today
      },
      loanMgmt: {
        emisPaid: 0,
        autoPayConsent: false,
        autoPayEnabled: false,
        simulatedDaysElapsed: 0,
        lastReceipt: null,
        closed: false,
        closureReason: ""
      },
      lenderDropPct: 0,
      checkerType: "jewellery",
      checkerCoinGrams: 25,
      checkerSelectedFundCode: "153826"
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      const def = createDefaultState();
      return {
        ...def,
        ...parsed,
        consents: { ...def.consents, ...(parsed.consents || {}) },
        loanRequest: { ...def.loanRequest, ...(parsed.loanRequest || {}) },
        branchSlot: { ...def.branchSlot, ...(parsed.branchSlot || {}) },
        branchAssay: { ...def.branchAssay, ...(parsed.branchAssay || {}) },
        payout: { ...def.payout, ...(parsed.payout || {}) },
        loanMgmt: { ...def.loanMgmt, ...(parsed.loanMgmt || {}) }
      };
    } catch {
      return createDefaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }

  let state = loadState();

  const market = {
    ibja: null,
    ibjaLoaded: false,
    xau: null,
    usdInr: null,
    intlLoaded: false,
    mfList: null,
    mfLive: false,
    mfLoaded: false,
    mfNavCache: {}
  };

  function t(key) {
    const dict = META.i18n[state.lang] || META.i18n.en;
    return dict[key] || META.i18n.en[key] || key;
  }

  function stepTitle(stepId) {
    const dict = META.i18n[state.lang] || META.i18n.en;
    return (dict.stepTitles && dict.stepTitles[stepId]) || META.i18n.en.stepTitles[stepId] || stepId;
  }

  function inr(n) {
    return "Rs " + Math.round(Number(n) || 0).toLocaleString("en-IN");
  }

  async function fetchWithTimeout(url, timeoutMs = CFG.apiTimeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  async function loadIbjaRates() {
    if (market.ibjaLoaded) return;
    market.ibjaLoaded = true;
    try {
      market.ibja = await fetchWithTimeout(CFG.endpoints.ibjaLocal);
    } catch {
      market.ibja = CFG.fallbacks.ibja;
    }
    if (["gold", "estimate", "offer", "branch"].includes(state.currentStepId) && state.activeView === "customer") render();
  }

  async function loadIntlRates() {
    if (market.intlLoaded) return;
    market.intlLoaded = true;
    try {
      const [xauRes, fxRes] = await Promise.all([
        fetchWithTimeout(CFG.endpoints.goldXau),
        fetchWithTimeout(CFG.endpoints.usdInr)
      ]);
      market.xau = { price: Number(xauRes.price), live: true, updatedAt: xauRes.updatedAt || "Live" };
      market.usdInr = { rate: Number(fxRes.rates && fxRes.rates.INR), live: true, date: fxRes.date || "Live" };
    } catch {
      market.xau = { ...CFG.fallbacks.goldXau, live: false };
      market.usdInr = { ...CFG.fallbacks.usdInr, live: false };
    }
    if (state.currentStepId === "estimate" && state.activeView === "customer") render();
  }

  async function loadGoldEtfs() {
    if (market.mfLoaded) return;
    market.mfLoaded = true;
    try {
      const list = await fetchWithTimeout(CFG.endpoints.mfSearch);
      if (Array.isArray(list) && list.length > 0) {
        market.mfList = list.slice(0, 15);
        market.mfLive = true;
        if (!market.mfList.some((f) => String(f.schemeCode) === String(state.checkerSelectedFundCode))) {
          state.checkerSelectedFundCode = String(market.mfList[0].schemeCode);
        }
      } else {
        throw new Error("Empty MF list");
      }
    } catch {
      market.mfList = CFG.fallbacks.goldEtfs;
      market.mfLive = false;
    }
    await loadSelectedFundNav(state.checkerSelectedFundCode);
  }

  async function loadSelectedFundNav(code) {
    const key = String(code);
    if (market.mfNavCache[key]) {
      if (state.activeView === "checker") render();
      return;
    }
    try {
      const res = await fetchWithTimeout(`${CFG.endpoints.mfLatest}${key}/latest`);
      const latest = res && res.data && res.data[0];
      if (latest && latest.nav) {
        market.mfNavCache[key] = { nav: latest.nav, date: latest.date, live: true };
      } else {
        throw new Error("No NAV");
      }
    } catch {
      const fb = CFG.fallbacks.goldEtfs.find((f) => String(f.schemeCode) === key) || CFG.fallbacks.goldEtfs[0];
      market.mfNavCache[key] = { nav: fb.nav, date: fb.date, live: false };
    }
    if (state.activeView === "checker") render();
  }

  async function lookupPincode(pin) {
    if (!/^\d{6}$/.test(pin)) {
      state.pincodeError = "Enter a valid 6-digit PIN code.";
      saveState();
      render();
      return;
    }
    state.pincodeError = "";
    try {
      const data = await fetchWithTimeout(CFG.endpoints.pincode + pin);
      const entry = Array.isArray(data) && data[0];
      if (entry && entry.Status === "Success" && entry.PostOffice && entry.PostOffice.length > 0) {
        state.district = entry.PostOffice[0].District;
        state.state = entry.PostOffice[0].State;
        state.pincodeSource = "live";
      } else {
        throw new Error("Invalid PIN");
      }
    } catch {
      if (pin === "600017") {
        state.district = CFG.fallbacks.pincode600017.district;
        state.state = CFG.fallbacks.pincode600017.state;
        state.pincodeSource = "sample";
      } else {
        state.pincodeError = "PIN code not found or API offline. Check PIN or retry.";
        state.pincodeSource = "sample";
      }
    }
    saveState();
    render();
  }

  async function lookupIfsc(ifsc) {
    const clean = (ifsc || "").trim().toUpperCase();
    state.ifsc = clean;
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(clean)) {
      state.ifscError = "Invalid IFSC format (e.g. SBIN0000800).";
      saveState();
      render();
      return;
    }
    state.ifscError = "";
    try {
      const data = await fetchWithTimeout(CFG.endpoints.ifsc + clean);
      if (data && data.BANK) {
        state.bankName = data.BANK;
        state.bankBranch = data.BRANCH || "";
        state.bankSource = "live";
      } else {
        throw new Error("Not found");
      }
    } catch {
      if (clean === "SBIN0000800") {
        state.bankName = CFG.fallbacks.ifscSBIN0000800.bank;
        state.bankBranch = CFG.fallbacks.ifscSBIN0000800.branch;
        state.bankSource = "sample";
      } else {
        state.ifscError = "IFSC not found or API offline. Check code (e.g. SBIN0000800).";
        state.bankSource = "sample";
      }
    }
    saveState();
    render();
  }

  async function computeAssaySha256(certPayload) {
    const text = JSON.stringify(certPayload);
    if (window.crypto && window.crypto.subtle) {
      const buf = new TextEncoder().encode(text);
      const digest = await window.crypto.subtle.digest("SHA-256", buf);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
    return "webcrypto-unavailable";
  }

  function buildAssayPayload(evalAssay) {
    return {
      certId: `AC-${state.branchSlot.bookingId}`,
      branch: state.branchSlot.branch,
      totalValue: evalAssay.totalValue,
      items: evalAssay.items.map((it) => ({
        name: it.name,
        purity: it.purity,
        grossGrams: it.grossGrams,
        stoneGrams: it.stoneGrams,
        netGrams: it.netGrams,
        value: it.value
      }))
    };
  }

  function getActiveIbja() {
    return market.ibja || CFG.fallbacks.ibja;
  }

  function getCurrentGoldEval(useAssayed = false) {
    const ibja = getActiveIbja();
    const items = useAssayed && state.branchAssay.items ? state.branchAssay.items : state.goldItems;
    return RULES.evaluateGoldItems(items, ibja.previousDay, ibja.thirtyDayAverage);
  }

  function resetAssayAndDownstream() {
    state.branchAssay.items = null;
    state.branchAssay.confirmed = false;
    state.branchAssay.certHash = "";
    state.branchAssay.verifyStatus = "";
    state.estimateConfirmed = false;
    state.offerConfirmed = false;
    state.esigned = false;
  }

  function getStepIndex(stepId) {
    const idx = STEPS.findIndex((s) => s.id === stepId);
    return idx === -1 ? 0 : idx;
  }

  function getFirstIncompleteStepIndex() {
    if (!state.mobileVerified) return getStepIndex("mobile");
    if (!state.kycVerified) return getStepIndex("kyc");
    if (!state.addressVerified) return getStepIndex("address");
    if (!(state.consents.kyc && state.consents.appraisal && state.consents.payout)) return getStepIndex("consent");
    if (!state.goldConfirmed) return getStepIndex("gold");
    if (!state.estimateConfirmed) return getStepIndex("estimate");
    if (!state.offerConfirmed) return getStepIndex("offer");
    if (!(state.ownershipDeclared && state.kfsConfirmed)) return getStepIndex("kfs");
    if (!state.slotConfirmed) return getStepIndex("slot");
    if (!state.branchAssay.confirmed) return getStepIndex("branch");
    if (!state.esigned) return getStepIndex("esign");
    if (!state.bankConfirmed) return getStepIndex("bank");
    if (!state.payout.completed) return getStepIndex("payout");
    return getStepIndex("myloan");
  }

  function navigateTo(stepId) {
    const idx = getStepIndex(stepId);
    const target = STEPS[idx];
    state.activeView = "customer";
    state.currentStepId = target.id;
    saveState();
    if (window.location.hash !== target.hash) {
      window.location.hash = target.hash;
    } else {
      render();
    }
  }

  function switchView(viewName, returnStep) {
    state.activeView = viewName;
    if (returnStep) state.checkerReturnStep = returnStep;
    saveState();
    const targetHash = viewName === "customer" ? STEPS[getStepIndex(state.currentStepId)].hash : `#/${viewName}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    } else {
      render();
    }
  }

  function restartApp() {
    const keepLang = state.lang;
    state = createDefaultState();
    state.lang = keepLang;
    saveState();
    if (window.location.hash !== "#/welcome") {
      window.location.hash = "#/welcome";
    } else {
      render();
    }
  }

  function syncFromHash() {
    const hash = window.location.hash;
    if (!hash) {
      const saved = state.activeView === "customer"
        ? STEPS[getStepIndex(state.currentStepId)].hash
        : `#/${state.activeView}`;
      window.location.replace(saved);
      return;
    }
    const clean = hash.replace(/^#\/?/, "").toLowerCase();
    if (["lender", "about", "checker"].includes(clean)) {
      state.activeView = clean;
      saveState();
      render();
      return;
    }
    const matched = STEPS.find((s) => s.id === clean);
    if (matched) {
      const targetIdx = getStepIndex(matched.id);
      const maxAllowedIdx = matched.id === "welcome" ? 0 : getFirstIncompleteStepIndex();
      if (targetIdx > maxAllowedIdx) {
        const redirectStep = STEPS[maxAllowedIdx];
        state.activeView = "customer";
        state.currentStepId = redirectStep.id;
        saveState();
        window.location.replace(redirectStep.hash);
        return;
      }
      state.activeView = "customer";
      state.currentStepId = matched.id;
      saveState();
      render();
    } else {
      window.location.replace("#/welcome");
    }
  }

  function renderBehindTheScreen(stepId) {
    const info = META.behind[stepId];
    if (!info) return "";
    return `
      <div class="behind-wrap">
        <button type="button" class="behind-toggle" id="btn-behind-toggle" aria-expanded="${state.behindOpen}">
          <span>${t("behindBtn")} · ${info.team}</span>
          <span>${state.behindOpen ? "Hide" : "Show"}</span>
        </button>
        ${
          state.behindOpen
            ? `<div class="behind-body">
                 <div><strong>Team:</strong> ${info.team}</div>
                 <div><strong>System:</strong> ${info.system}</div>
                 <div><strong>RBI Rule:</strong> ${info.rule}</div>
                 <div><strong>What could go wrong:</strong> ${info.risk}</div>
               </div>`
            : ""
        }
      </div>
    `;
  }

  function renderScheduleTable(schedule, emisPaid = 0) {
    const rows = schedule
      .map((row, i) => {
        const paid = i < emisPaid;
        return `
          <tr class="${paid ? "paid-row" : ""}">
            <td>${row.installment}</td>
            <td>${row.dueDate}</td>
            <td>${inr(row.principalPaid)}</td>
            <td>${inr(row.interest)}</td>
            <td>${inr(row.emi)}</td>
            <td>${inr(row.closing)}</td>
          </tr>
        `;
      })
      .join("");
    return `
      <div class="sched-wrap">
        <table class="sched-table">
          <thead>
            <tr><th>#</th><th>Due</th><th>Prin.</th><th>Int.</th><th>Pay</th><th>Bal.</th></tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  }

  // ---- Customer Screens ----

  function renderWelcome() {
    return `
      <section class="card hero-card">
        <span class="badge">Option 1: Lending App</span>
        <div class="student-tag">By Jasmin Jariwala</div>
        <h1>${stepTitle("welcome")}</h1>
        <p class="lead">
          See your eligible gold loan before leaving home, apply on your phone, and complete one short branch visit to receive money by UPI.
        </p>
      </section>
      <div class="actions-stack" style="margin-top:0;">
        <button type="button" class="btn-primary" id="btn-try-sample">${t("trySampleBtn")}</button>
        <button type="button" class="btn-secondary" id="btn-start">${t("startApp")}</button>
        <button type="button" class="btn-gold" id="btn-open-checker">${t("checkerBtn")}</button>
      </div>
      <section class="card">
        <h2>Meet Lakshmi (Sample Journey)</h2>
        <p class="muted" style="margin-top:4px;">
          Lakshmi, 38, a Chennai tailor, needs <strong>Rs 1,00,000</strong> for her daughter's college fees—up to 85% LTV, 12 months max tenure, zero paper forms.
        </p>
      </section>
    `;
  }

  function renderMobile() {
    return `
      <section class="card">
        <span class="badge">Step 2 · Sign-Up</span>
        <h2 style="margin-top:6px;">${stepTitle("mobile")}</h2>
        <p class="muted" style="margin-top:4px;">Prefilled sample number for Lakshmi. No real SMS is sent.</p>
        <div class="field-group">
          <label for="inp-mobile">10-Digit Mobile Number</label>
          <input id="inp-mobile" type="tel" maxlength="10" value="${esc(state.mobile)}" />
        </div>
        <div class="demo-otp-pill">Demo OTP: 123456</div>
        <div class="field-group">
          <label for="inp-mobile-otp">Enter 6-Digit OTP</label>
          <input id="inp-mobile-otp" type="text" maxlength="6" value="${esc(state.mobileOtp)}" />
        </div>
        <div id="mobile-err"></div>
      </section>
      <div class="actions-stack">
        <button type="button" class="btn-primary" id="btn-verify-mobile">${t("verifyContinue")}</button>
      </div>
    `;
  }

  function renderKyc() {
    return `
      <section class="card">
        <span class="badge badge-sim">Simulated e-KYC</span>
        <h2 style="margin-top:6px;">${stepTitle("kyc")}</h2>
        <p class="muted" style="margin-top:4px;">Never enter real Aadhaar or PAN. Sample data is prefilled below.</p>
        <div class="field-group">
          <label for="inp-aadhaar">Sample Aadhaar (Masked)</label>
          <input id="inp-aadhaar" type="text" value="${esc(state.aadhaarMasked)}" readonly />
        </div>
        <div class="demo-otp-pill">Demo Aadhaar OTP: 123456</div>
        <div class="field-group">
          <label for="inp-ekyc-otp">Aadhaar OTP</label>
          <input id="inp-ekyc-otp" type="text" maxlength="6" value="${esc(state.ekycOtp)}" />
        </div>
        <div class="field-group">
          <label for="inp-pan">Sample PAN</label>
          <input id="inp-pan" type="text" maxlength="10" value="${esc(state.pan)}" />
        </div>
        <div id="kyc-err"></div>
      </section>
      <div class="actions-stack">
        <button type="button" class="btn-primary" id="btn-verify-kyc">${t("completeKyc")}</button>
      </div>
    `;
  }

  function renderAddress() {
    const badge = state.pincodeSource === "live"
      ? `<span class="badge badge-live">Live PIN Lookup</span>`
      : `<span class="badge badge-sample">Sample Fallback</span>`;
    return `
      <section class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <h2>${stepTitle("address")}</h2>
          ${badge}
        </div>
        <p class="muted" style="margin-top:4px;">Enter a 6-digit PIN code (e.g. 600017) to autofill District &amp; State.</p>
        <div class="field-row" style="margin-top:6px;">
          <div class="field-group">
            <label for="inp-pin">PIN Code</label>
            <input id="inp-pin" type="text" maxlength="6" value="${esc(state.pincode)}" />
          </div>
          <div class="field-group" style="justify-content:flex-end;">
            <button type="button" class="btn-secondary" id="btn-pin-lookup">Lookup PIN</button>
          </div>
        </div>
        <div class="field-group">
          <label for="inp-street">Door / Street / Area</label>
          <input id="inp-street" type="text" value="${esc(state.street)}" />
        </div>
        <div class="field-row">
          <div class="field-group"><label>District</label><input type="text" value="${esc(state.district)}" readonly /></div>
          <div class="field-group"><label>State</label><input type="text" value="${esc(state.state)}" readonly /></div>
        </div>
        <div id="addr-err">${state.pincodeError ? `<div class="error-box" style="margin-top:8px;">${esc(state.pincodeError)}</div>` : ""}</div>
      </section>
      <div class="actions-stack">
        <button type="button" class="btn-primary" id="btn-save-address">${t("continueConsent")}</button>
      </div>
    `;
  }

  function renderConsent() {
    const c = state.consents;
    const allChecked = c.kyc && c.appraisal && c.payout;
    const items = t("consentItems");
    const keys = ["kyc", "appraisal", "payout"];
    const cardsHtml = keys
      .map((k, i) => `
        <label class="check-card">
          <input type="checkbox" id="chk-${k}" ${c[k] ? "checked" : ""} />
          <div>
            <div class="check-title">${items[i].title}</div>
            <div class="check-meta">${items[i].meta}</div>
          </div>
        </label>
      `)
      .join("");

    return `
      <section class="card">
        <h2>${stepTitle("consent")}</h2>
        <p class="muted" style="margin-top:4px;">${t("consentIntro")}</p>
        ${cardsHtml}
      </section>
      <div class="actions-stack">
        <button type="button" class="btn-primary" id="btn-consent-next" ${allChecked ? "" : "disabled"}>${t("agreeContinue")}</button>
      </div>
    `;
  }

  function renderGold() {
    loadIbjaRates();
    const ibja = getActiveIbja();
    const evalRes = getCurrentGoldEval(false);

    const itemsHtml = state.goldItems
      .map((item, idx) => {
        const purityOptions = item.category === "coin"
          ? `<option value="999" selected>24K (999) Coin</option>`
          : `<option value="916" ${item.purity === "916" ? "selected" : ""}>22K (916) Jewellery</option>
             <option value="750" ${item.purity === "750" ? "selected" : ""}>18K (750) Jewellery</option>`;
        return `
          <div class="item-card" data-idx="${idx}">
            <div class="item-header">
              <strong>Item ${idx + 1}</strong>
              ${state.goldItems.length > 1 ? `<button type="button" class="item-remove" data-remove="${idx}">Remove</button>` : ""}
            </div>
            <div class="field-row">
              <div class="field-group">
                <label>Item Type</label>
                <select class="inp-cat" data-idx="${idx}">
                  <option value="jewellery" ${item.category === "jewellery" ? "selected" : ""}>Jewellery / Ornament</option>
                  <option value="coin" ${item.category === "coin" ? "selected" : ""}>Gold Coin</option>
                </select>
              </div>
              <div class="field-group">
                <label>Purity</label>
                <select class="inp-purity" data-idx="${idx}">${purityOptions}</select>
              </div>
            </div>
            <div class="field-group">
              <label>Item Name</label>
              <input type="text" class="inp-name" data-idx="${idx}" value="${esc(item.name)}" />
            </div>
            <div class="field-row">
              <div class="field-group">
                <label>Gross Weight (g)</label>
                <input type="number" step="0.1" min="0.1" class="inp-gross" data-idx="${idx}" value="${esc(item.grossGrams)}" />
              </div>
              <div class="field-group">
                <label>Stone/Wax Weight (g)</label>
                <input type="number" step="0.1" min="0" class="inp-stone" data-idx="${idx}" value="${esc(item.stoneGrams)}" />
              </div>
            </div>
            <div class="field-group">
              <label>Optional Photo (kept on device only)</label>
              <input type="file" accept="image/*" class="inp-photo" data-idx="${idx}" />
              ${item.photoDataUrl ? `<img src="${item.photoDataUrl}" alt="Gold item photo" class="thumb-preview" />` : ""}
            </div>
          </div>
        `;
      })
      .join("");

    const invalidItems = state.goldItems.filter((it) => {
      const g = Number(it.grossGrams);
      const s = Number(it.stoneGrams);
      return !String(it.name || "").trim() || !Number.isFinite(g) || g <= 0 || !Number.isFinite(s) || s < 0 || s >= g;
    });

    const capWarning = evalRes.exceedsOrnamentCap || evalRes.exceedsCoinCap
      ? `<div class="error-box">RBI cap exceeded: max 1,000 g ornaments (current ${evalRes.ornamentGrams} g) and max 50 g coins (current ${evalRes.coinGrams} g).</div>`
      : invalidItems.length > 0
      ? `<div class="error-box">Check gold items: non-empty name required, gross weight &gt; 0 g, and stone weight between 0 g and gross weight.</div>`
      : "";

    return `
      <section class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <h2>${stepTitle("gold")}</h2>
          <button type="button" class="lang-btn" id="btn-gold-checker">${t("checkerBtn")}</button>
        </div>
        <p class="muted" style="margin-top:4px;">Jewellery, ornaments &amp; coins only. Stones/wax are excluded.</p>
        ${itemsHtml}
        <button type="button" class="btn-secondary" id="btn-add-item" style="margin-top:10px;">+ Add Another Gold Item</button>
      </section>
      ${capWarning}
      <div class="compliance-box">
        Gold rates as of <strong>${esc(ibja.fetchedDate)}</strong> (${ibja.isSample ? "sample, not IBJA" : "IBJA"}) · Net: <strong>${evalRes.ornamentGrams} g</strong> ornaments, <strong>${evalRes.coinGrams} g</strong> coins · Est. Value: <strong>${inr(evalRes.totalValue)}</strong>
      </div>
      <div class="actions-stack">
        <button type="button" class="btn-primary" id="btn-gold-next" ${evalRes.exceedsOrnamentCap || evalRes.exceedsCoinCap || invalidItems.length > 0 || evalRes.totalValue <= 0 ? "disabled" : ""}>${t("seeEstimate")}</button>
      </div>
    `;
  }

  function renderEstimate() {
    loadIbjaRates();
    loadIntlRates();

    const ibja = getActiveIbja();
    const evalRes = getCurrentGoldEval(false);
    const bulletMax = RULES.computeMaxPrincipal({ valueV: evalRes.totalValue, annualRate: CFG.annualInterestRate, months: 12, mode: "bullet" });
    const emiMax = RULES.computeMaxPrincipal({ valueV: evalRes.totalValue, annualRate: CFG.annualInterestRate, months: 12, mode: "emi" });

    const ibjaBadge = ibja.isSample
      ? `<span class="badge badge-sample">sample, not IBJA</span>`
      : `<span class="badge badge-live">IBJA ${esc(ibja.fetchedDate)}</span>`;

    const belowMinHtml = bulletMax.belowMinimum && emiMax.belowMinimum
      ? `<div class="error-box">Loan blocked: your gold supports at most ${inr(emiMax.maxPrincipal)}, which is below SwarnaCash's ${inr(RULES.MIN_LOAN_AMOUNT)} minimum loan. Add more gold on the previous step.</div>`
      : "";

    let intlHtml = `<p class="muted">Loading international reference price...</p>`;
    if (market.xau && market.usdInr) {
      const inrPerGram24k = Math.round((market.xau.price * market.usdInr.rate) / CFG.troyOunceGrams);
      const badge = market.xau.live && market.usdInr.live
        ? `<span class="badge badge-live">Live</span>`
        : `<span class="badge badge-sample">Sample</span>`;
      intlHtml = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span class="info-label">Intl Spot (Info Only)</span>
          ${badge}
        </div>
        <p class="muted" style="margin-top:4px;">
          XAU $${market.xau.price.toFixed(2)}/oz × Rs ${market.usdInr.rate.toFixed(2)}/USD = <strong>${inr(inrPerGram24k)}/g (24K)</strong>. Not used for RBI valuation.
        </p>
      `;
    }

    return `
      <section class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <h2>${stepTitle("estimate")}</h2>
          ${ibjaBadge}
        </div>
        <p class="muted" style="margin-top:4px;">
          <strong>Gold rates as of ${esc(ibja.fetchedDate)}</strong> · RBI Rule 2: lower of previous day (${esc(ibja.previousDay.date)}) or ${ibja.daysUsedForAverage}-day average (${ibja.daysUsedForAverage} days used).
        </p>
        <div class="info-grid">
          <div class="info-box"><div class="info-label">Gold Value (V)</div><div class="info-value">${inr(evalRes.totalValue)}</div></div>
          <div class="info-box"><div class="info-label">LTV Slab</div><div class="info-value">${bulletMax.ltvSlab}% Max LTV</div></div>
          <div class="info-box"><div class="info-label">Max Bullet (12m)</div><div class="info-value">${inr(bulletMax.maxPrincipal)}</div></div>
          <div class="info-box"><div class="info-label">Max EMI Loan</div><div class="info-value">${inr(emiMax.maxPrincipal)}</div></div>
        </div>
      </section>
      ${belowMinHtml}
      <section class="card">${intlHtml}</section>
      <div class="actions-stack">
        <button type="button" class="btn-primary" id="btn-estimate-next" ${bulletMax.belowMinimum && emiMax.belowMinimum ? "disabled" : ""}>${t("configureOffer")}</button>
      </div>
    `;
  }

  function renderOffer() {
    loadIbjaRates();
    const ibja = getActiveIbja();
    const evalRes = getCurrentGoldEval(false);
    const req = state.loanRequest;
    const cap = RULES.computeMaxPrincipal({ valueV: evalRes.totalValue, annualRate: CFG.annualInterestRate, months: req.months, mode: req.mode });

    if (cap.belowMinimum) {
      return `
        <section class="card">
          <h2>${stepTitle("offer")}</h2>
          <div class="error-box" style="margin-top:8px;">
            Loan blocked: maximum eligible principal (${inr(cap.maxPrincipal)}) is below the ${inr(RULES.MIN_LOAN_AMOUNT)} minimum loan for ${req.mode.toUpperCase()} (${req.months}m).
          </div>
        </section>
        <div class="actions-stack">
          <button type="button" class="btn-secondary" id="btn-offer-back-gold">Update Gold Items</button>
        </div>
      `;
    }

    const maxP = cap.maxPrincipal;
    const clampedP = Math.min(maxP, Math.max(RULES.MIN_LOAN_AMOUNT, req.amount));
    if (clampedP !== req.amount) {
      req.amount = clampedP;
      saveState();
    }

    const quote = RULES.computeLoanQuote({
      principal: clampedP,
      annualRate: CFG.annualInterestRate,
      months: req.months,
      feeRate: CFG.processingFeeRate,
      mode: req.mode,
      startDate: todayIso()
    });
    const capCheck = RULES.checkRepaymentCapacity({
      totalRepayable: quote.totalRepayable,
      monthlyEmi: quote.monthlyEmi,
      months: req.months,
      mode: req.mode,
      monthlyIncome: req.monthlyIncome
    });

    return `
      <section class="card">
        <h2>${stepTitle("offer")}</h2>
        <p class="muted" style="margin-top:3px;">Gold rates as of <strong>${esc(ibja.fetchedDate)}</strong></p>
        <div class="segmented" style="margin-top:8px;">
          <button type="button" class="seg-btn ${req.mode === "bullet" ? "active" : ""}" id="btn-mode-bullet">Bullet (At Maturity)</button>
          <button type="button" class="seg-btn ${req.mode === "emi" ? "active" : ""}" id="btn-mode-emi">Monthly EMI</button>
        </div>
        <div class="field-group">
          <div style="display:flex;justify-content:space-between;">
            <label for="rng-amount">Loan Amount</label>
            <strong id="lbl-offer-amt">${inr(clampedP)}</strong>
          </div>
          <input id="rng-amount" type="range" min="${RULES.MIN_LOAN_AMOUNT}" max="${maxP}" step="1000" value="${clampedP}" />
          <div style="display:flex;justify-content:space-between;font-size:0.74rem;color:var(--text-muted);">
            <span>Rs 10,000</span><span>Max ${inr(maxP)}</span>
          </div>
        </div>
        <div class="field-group">
          <label for="sel-tenure">Tenure (Max 12 months)</label>
          <select id="sel-tenure">
            ${[3, 6, 9, 12].map((m) => `<option value="${m}" ${req.months === m ? "selected" : ""}>${m} Months</option>`).join("")}
          </select>
        </div>
        <table class="kv-table" id="offer-quote-table">
          <tr><td>Interest (12% p.a.)</td><td>${inr(quote.interest)}</td></tr>
          <tr><td>Processing Fee (0.5%)</td><td>${inr(quote.fee)}</td></tr>
          ${req.mode === "emi" ? `<tr><td>Monthly EMI</td><td>${inr(quote.monthlyEmi)}/mo</td></tr>` : ""}
          <tr><td>Total Repayable</td><td>${inr(quote.totalRepayable)}</td></tr>
          <tr><td>Effective APR</td><td>${quote.apr}% p.a.</td></tr>
          <tr><td>Net Disbursed to Bank</td><td>${inr(quote.netDisbursal)}</td></tr>
        </table>
      </section>
      <div id="offer-repay-cap">
        ${
          capCheck.required
            ? `<div class="compliance-box">
                 <strong>RBI Rule 5: Repayment-Capacity Assessment (&gt; Rs 2.5L)</strong>
                 <div class="field-group">
                   <label for="inp-income">Verified Monthly Household Income (Rs)</label>
                   <input id="inp-income" type="number" min="0" value="${esc(req.monthlyIncome)}" />
                 </div>
                 <p class="muted" style="margin-top:6px;">
                   Monthly burden: <strong>${inr(capCheck.monthlyBurden)}</strong> · Max allowed (50% prototype assumption): <strong>${inr(capCheck.maxAllowed)}</strong>
                 </p>
                 ${!capCheck.passed ? `<div class="error-box" style="margin-top:6px;">Blocked: monthly repayment exceeds 50% of household income (prototype assumption).</div>` : ""}
               </div>`
            : ""
        }
      </div>
      <div class="actions-stack">
        <button type="button" class="btn-primary" id="btn-offer-next" ${!capCheck.passed ? "disabled" : ""}>${t("reviewKfs")}</button>
      </div>
    `;
  }

  function renderKfs() {
    const evalRes = getCurrentGoldEval(false);
    const req = state.loanRequest;
    const quote = RULES.computeLoanQuote({
      principal: req.amount,
      annualRate: CFG.annualInterestRate,
      months: req.months,
      feeRate: CFG.processingFeeRate,
      mode: req.mode,
      startDate: todayIso()
    });

    return `
      <section class="card">
        <span class="badge">RBI Key Fact Statement</span>
        <h2 style="margin-top:6px;">${stepTitle("kfs")}</h2>
        <table class="kv-table">
          <tr><td>Sanctioned Principal</td><td>${inr(quote.principal)}</td></tr>
          <tr><td>Interest (${req.months}m @ 12%)</td><td>${inr(quote.interest)}</td></tr>
          <tr><td>Processing Fee (0.5%)</td><td>${inr(quote.fee)}</td></tr>
          <tr><td>Total Repayable</td><td>${inr(quote.totalRepayable)}</td></tr>
          <tr><td>Effective APR</td><td>${quote.apr}%</td></tr>
          <tr><td>Gold Value (V)</td><td>${inr(evalRes.totalValue)}</td></tr>
        </table>
        <h3 style="margin-top:10px;">Repayment Schedule</h3>
        ${renderScheduleTable(quote.schedule, 0)}
        <p class="muted" style="margin-top:8px;">
          ${esc(t("kfsCooling"))}<br/>
          ${esc(t("kfsAuction"))}
        </p>
        <label class="check-card">
          <input type="checkbox" id="chk-ownership" ${state.ownershipDeclared ? "checked" : ""} />
          <div>
            <div class="check-title">${esc(t("kfsOwnershipTitle"))}</div>
            <div class="check-meta">${esc(t("kfsOwnershipMeta"))}</div>
          </div>
        </label>
      </section>
      <div class="actions-stack">
        <button type="button" class="btn-primary" id="btn-kfs-next" ${state.ownershipDeclared ? "" : "disabled"}>${t("bookBranch")}</button>
      </div>
    `;
  }

  function renderSlot() {
    const slot = state.branchSlot;
    const minDate = todayIso();
    const dateInvalid = !slot.date || slot.date < minDate;
    return `
      <section class="card">
        <h2>${stepTitle("slot")}</h2>
        <p class="muted" style="margin-top:4px;">RBI Rule 7: Borrower must be present at assaying. Gold is stored only in-branch—no doorstep pickup.</p>
        <div class="field-group">
          <label for="sel-branch">Chennai Branch</label>
          <select id="sel-branch">
            <option ${slot.branch.includes("T. Nagar") ? "selected" : ""}>SwarnaCash T. Nagar Branch, Chennai</option>
            <option ${slot.branch.includes("Adyar") ? "selected" : ""}>SwarnaCash Adyar Branch, Chennai</option>
            <option ${slot.branch.includes("Anna Nagar") ? "selected" : ""}>SwarnaCash Anna Nagar Branch, Chennai</option>
          </select>
        </div>
        <div class="field-row">
          <div class="field-group"><label for="inp-slot-date">Date</label><input id="inp-slot-date" type="date" min="${minDate}" value="${esc(slot.date)}" /></div>
          <div class="field-group">
            <label for="sel-slot-time">Time Slot</label>
            <select id="sel-slot-time">
              <option ${slot.time === "10:30 AM - 11:00 AM" ? "selected" : ""}>10:30 AM - 11:00 AM</option>
              <option ${slot.time === "12:00 PM - 12:30 PM" ? "selected" : ""}>12:00 PM - 12:30 PM</option>
              <option ${slot.time === "03:00 PM - 03:30 PM" ? "selected" : ""}>03:00 PM - 03:30 PM</option>
            </select>
          </div>
        </div>
        ${dateInvalid ? `<div class="error-box" style="margin-top:8px;">Select today or a future branch visit date.</div>` : ""}
      </section>
      <section class="pass-card">
        <div class="info-label">Digital Branch Booking Pass</div>
        <h3 style="margin-top:4px;">${esc(slot.bookingId)}</h3>
        <p class="muted" style="margin-top:4px;">${esc(slot.branch)}<br/>${esc(slot.date)} · ${esc(slot.time)}<br/>Carry original gold items &amp; phone.</p>
      </section>
      <div class="actions-stack">
        <button type="button" class="btn-primary" id="btn-slot-next" ${dateInvalid ? "disabled" : ""}>${t("proceedBranch")}</button>
      </div>
    `;
  }

  function renderBranch() {
    loadIbjaRates();
    const ibja = getActiveIbja();
    if (!state.branchAssay.items) {
      state.branchAssay.items = state.goldItems.map((it) => ({ ...it }));
      saveState();
    }
    const firstItem = state.branchAssay.items[0];
    const dedNum = Number(firstItem.stoneGrams);
    const dedInvalid = !Number.isFinite(dedNum) || dedNum < 0 || dedNum >= Number(firstItem.grossGrams);

    const evalAssay = getCurrentGoldEval(true);
    const cap = RULES.computeMaxPrincipal({ valueV: evalAssay.totalValue, annualRate: CFG.annualInterestRate, months: state.loanRequest.months, mode: state.loanRequest.mode });
    const finalAmount = Math.min(state.loanRequest.amount, cap.maxPrincipal);

    if (!state.branchAssay.certHash) {
      computeAssaySha256(buildAssayPayload(evalAssay)).then((h) => {
        state.branchAssay.certHash = h;
        saveState();
        if (state.currentStepId === "branch" && state.activeView === "customer") render();
      });
    }

    const certRows = evalAssay.items
      .map((it) => `<tr><td>${esc(it.name)} (${esc(it.purity)})<br/><span style="font-size:0.73rem;color:var(--text-muted)">Gross ${it.grossGrams}g − Ded ${it.stoneGrams}g = ${it.netGrams}g</span></td><td>${inr(it.value)}</td></tr>`)
      .join("");

    let verifyBanner = "";
    if (state.branchAssay.verifyStatus === "valid") {
      verifyBanner = `<div class="success-box" style="margin-top:8px;">SHA-256 Verified: Certificate matches original assay record.</div>`;
    } else if (state.branchAssay.verifyStatus === "invalid") {
      verifyBanner = `<div class="error-box" style="margin-top:8px;">Verification Failed: Certificate fields were modified after issuance.</div>`;
    }

    return `
      <section class="card">
        <span class="badge badge-sim">Simulation: At the Branch</span>
        <h2 style="margin-top:6px;">${stepTitle("branch")}</h2>
        <p class="muted" style="margin-top:4px;">Gold rates as of <strong>${esc(ibja.fetchedDate)}</strong> · ${esc(state.branchAssay.note)}</p>
        <div class="field-group">
          <label for="inp-assay-ded">Adjust Item 1 Deduction (g) to test recalculation or tamper detection</label>
          <input id="inp-assay-ded" type="number" step="0.1" min="0" max="${firstItem.grossGrams}" value="${esc(firstItem.stoneGrams)}" />
        </div>
        ${dedInvalid ? `<div class="error-box" style="margin-top:6px;">Deduction must be between 0 g and ${firstItem.grossGrams} g.</div>` : ""}
        <table class="kv-table">
          ${certRows}
          <tr><td><strong>Assayed Gold Value (V)</strong></td><td><strong>${inr(evalAssay.totalValue)}</strong></td></tr>
          <tr><td>Recalculated Max Eligible</td><td>${inr(cap.maxPrincipal)} (${cap.ltvSlab}% LTV)</td></tr>
          <tr><td>Your Sanctioned Loan</td><td>${inr(finalAmount)}</td></tr>
        </table>
        ${cap.belowMinimum ? `<div class="error-box" style="margin-top:8px;">Blocked: Assayed value supports less than Rs 10,000 minimum loan.</div>` : ""}
      </section>

      <section class="card">
        <h3>Assay Certificate Fingerprint (SHA-256)</h3>
        <div class="hash-box">${state.branchAssay.certHash || "Computing SHA-256..."}</div>
        <div class="field-row" style="margin-top:8px;">
          <button type="button" class="btn-secondary" id="btn-verify-cert">Verify</button>
          <button type="button" class="btn-gold" id="btn-reissue-cert">Re-issue Fingerprint (Demo Only)</button>
        </div>
        ${verifyBanner}
      </section>

      <div class="actions-stack">
        <button type="button" class="btn-primary" id="btn-branch-next" ${dedInvalid || cap.belowMinimum ? "disabled" : ""}>${t("confirmAssay")}</button>
      </div>
    `;
  }

  function renderEsign() {
    const evalAssay = getCurrentGoldEval(true);
    const cap = RULES.computeMaxPrincipal({ valueV: evalAssay.totalValue, annualRate: CFG.annualInterestRate, months: state.loanRequest.months, mode: state.loanRequest.mode });
    const finalP = Math.min(state.loanRequest.amount, cap.maxPrincipal);
    const quote = RULES.computeLoanQuote({ principal: finalP, annualRate: CFG.annualInterestRate, months: state.loanRequest.months, feeRate: CFG.processingFeeRate, mode: state.loanRequest.mode, startDate: todayIso() });

    return `
      <section class="card">
        <h2>${stepTitle("esign")}</h2>
        <p class="muted" style="margin-top:4px;">Final acceptance of Key Fact Statement &amp; Assay Certificate.</p>
        <div class="info-grid">
          <div class="info-box"><div class="info-label">Final Principal</div><div class="info-value">${inr(quote.principal)}</div></div>
          <div class="info-box"><div class="info-label">Net Payout</div><div class="info-value">${inr(quote.netDisbursal)}</div></div>
        </div>
        <div class="demo-otp-pill">Demo e-Sign OTP: 123456</div>
        <div class="field-group">
          <label for="inp-esign-otp">Enter e-Sign OTP</label>
          <input id="inp-esign-otp" type="text" maxlength="6" value="${esc(state.esignOtp)}" />
        </div>
        <div id="esign-err"></div>
      </section>
      <div class="actions-stack">
        <button type="button" class="btn-primary" id="btn-esign-next">${t("signAccept")}</button>
      </div>
    `;
  }

  function renderBank() {
    const badge = state.bankSource === "live"
      ? `<span class="badge badge-live">Live IFSC Lookup</span>`
      : `<span class="badge badge-sample">Sample Fallback</span>`;
    return `
      <section class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <h2>${stepTitle("bank")}</h2>
          ${badge}
        </div>
        <p class="muted" style="margin-top:4px;">RBI Rule 9: Money is disbursed only into the borrower's own bank account.</p>
        <div class="field-row" style="margin-top:6px;">
          <div class="field-group"><label for="inp-ifsc">IFSC Code</label><input id="inp-ifsc" type="text" maxlength="11" value="${esc(state.ifsc)}" /></div>
          <div class="field-group" style="justify-content:flex-end;"><button type="button" class="btn-secondary" id="btn-ifsc-lookup">Lookup IFSC</button></div>
        </div>
        <div class="info-grid">
          <div class="info-box"><div class="info-label">Bank</div><div class="info-value">${esc(state.bankName)}</div></div>
          <div class="info-box"><div class="info-label">Branch</div><div class="info-value">${esc(state.bankBranch)}</div></div>
        </div>
        <div class="field-group"><label for="inp-acct">Sample Account Number</label><input id="inp-acct" type="text" value="${esc(state.accountNumber)}" /></div>
        <div class="field-group"><label for="inp-upi">Linked UPI ID</label><input id="inp-upi" type="text" value="${esc(state.upiId)}" /></div>
        <div id="bank-err">${state.ifscError ? `<div class="error-box" style="margin-top:8px;">${esc(state.ifscError)}</div>` : ""}</div>
      </section>
      <div class="actions-stack">
        <button type="button" class="btn-primary" id="btn-bank-next">${t("disburseUpi")}</button>
      </div>
    `;
  }

  function renderPayout() {
    const evalAssay = getCurrentGoldEval(true);
    const cap = RULES.computeMaxPrincipal({ valueV: evalAssay.totalValue, annualRate: CFG.annualInterestRate, months: state.loanRequest.months, mode: state.loanRequest.mode });
    const finalP = Math.min(state.loanRequest.amount, cap.maxPrincipal);
    const quote = RULES.computeLoanQuote({
      principal: finalP,
      annualRate: CFG.annualInterestRate,
      months: state.loanRequest.months,
      feeRate: CFG.processingFeeRate,
      mode: state.loanRequest.mode,
      startDate: state.payout.disbursedDate
    });

    return `
      <section class="card">
        <div class="upi-anim">
          <div class="upi-circle" aria-hidden="true">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
          <span class="badge badge-live">UPI Transfer Successful</span>
          <h2>${inr(quote.netDisbursal)} Credited</h2>
          <p class="muted">Sent to <strong>${esc(state.upiId)}</strong> (${esc(state.bankName)})</p>
        </div>
        <table class="kv-table">
          <tr><td>UPI Reference (UTR)</td><td>${esc(state.payout.utr)}</td></tr>
          <tr><td>Disbursal Date</td><td>${esc(state.payout.disbursedDate)}</td></tr>
          <tr><td>Sanctioned Principal</td><td>${inr(quote.principal)}</td></tr>
          <tr><td>Processing Fee Deducted</td><td>${inr(quote.fee)}</td></tr>
        </table>
      </section>
      <div class="actions-stack">
        <button type="button" class="btn-primary" id="btn-payout-next">${t("goMyLoan")}</button>
      </div>
    `;
  }

  function renderMyLoan() {
    const evalAssay = getCurrentGoldEval(true);
    const cap = RULES.computeMaxPrincipal({ valueV: evalAssay.totalValue, annualRate: CFG.annualInterestRate, months: state.loanRequest.months, mode: state.loanRequest.mode });
    const finalP = Math.min(state.loanRequest.amount, cap.maxPrincipal);
    const quote = RULES.computeLoanQuote({
      principal: finalP,
      annualRate: CFG.annualInterestRate,
      months: state.loanRequest.months,
      feeRate: CFG.processingFeeRate,
      mode: state.loanRequest.mode,
      startDate: state.payout.disbursedDate
    });

    const mgmt = state.loanMgmt;
    const isEmi = state.loanRequest.mode === "emi";
    const schedule = quote.schedule;
    const emisPaid = mgmt.closed ? schedule.length : mgmt.emisPaid;
    const outstandingPrincipal = mgmt.closed
      ? 0
      : emisPaid === 0
      ? quote.principal
      : schedule[emisPaid - 1].closing;
    const nextRow = !mgmt.closed && emisPaid < schedule.length ? schedule[emisPaid] : null;
    const currentLtv = evalAssay.totalValue > 0 && !mgmt.closed
      ? ((outstandingPrincipal / evalAssay.totalValue) * 100).toFixed(1)
      : "0.0";

    const earlyQuote = RULES.computeEarlyClosure({
      outstandingPrincipal,
      annualRate: CFG.annualInterestRate,
      daysElapsed: Math.max(1, mgmt.simulatedDaysElapsed || 15)
    });

    const receiptHtml = mgmt.lastReceipt
      ? `<div class="success-box">
           <strong>Payment Receipt (${esc(mgmt.lastReceipt.utr)})</strong><br/>
           Paid ${inr(mgmt.lastReceipt.amount)} on ${esc(mgmt.lastReceipt.date)} (${esc(mgmt.lastReceipt.label)}).
         </div>`
      : "";

    const releaseBanner = mgmt.closed && outstandingPrincipal === 0
      ? `<div class="success-box">
           <strong>Gold ready for collection!</strong><br/>
           Balance is Rs 0 (${esc(mgmt.closureReason || "Full repayment")}). Collect your assayed gold at ${esc(state.branchSlot.branch)} today (max 7 working days; Rs 5,000/day lender delay compensation).
         </div>`
      : `<div class="compliance-box">
           <strong>Gold Custody:</strong> Pledged gold stays safely in-branch until balance reaches Rs 0. Current LTV: ${currentLtv}% (max ${cap.ltvSlab}%).
         </div>`;

    const autoPayHtml = isEmi && !mgmt.closed
      ? `<section class="card">
           <h3>Simulated UPI AutoPay</h3>
           <label class="check-card">
             <input type="checkbox" id="chk-autopay" ${mgmt.autoPayConsent ? "checked" : ""} />
             <div>
               <div class="check-title">AutoPay Mandate Consent</div>
               <div class="check-meta">Debit ${inr(nextRow ? nextRow.emi : quote.monthlyEmi)} monthly from ${esc(state.upiId)}. Cancel anytime.</div>
             </div>
           </label>
           <div class="field-row" style="margin-top:8px;">
             <button type="button" class="btn-secondary" id="btn-toggle-autopay" ${!mgmt.autoPayConsent && !mgmt.autoPayEnabled ? "disabled" : ""}>
               ${mgmt.autoPayEnabled ? "Cancel AutoPay" : "Enable AutoPay"}
             </button>
             <button type="button" class="btn-gold" id="btn-sim-due">Simulate Next Due Date</button>
           </div>
         </section>`
      : "";

    return `
      <section class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <h2>${stepTitle("myloan")}</h2>
          <span class="badge ${mgmt.closed ? "badge-live" : ""}">${mgmt.closed ? "Closed" : "Active"}</span>
        </div>
        <div class="info-grid">
          <div class="info-box"><div class="info-label">Outstanding Principal</div><div class="info-value">${inr(outstandingPrincipal)}</div></div>
          <div class="info-box"><div class="info-label">Current LTV</div><div class="info-value">${currentLtv}%</div></div>
          <div class="info-box"><div class="info-label">${isEmi ? "Next EMI" : "Maturity Payment"}</div><div class="info-value">${nextRow ? inr(nextRow.emi) : "Rs 0"}</div></div>
          <div class="info-box"><div class="info-label">Next Due Date</div><div class="info-value">${nextRow ? esc(nextRow.dueDate) : "Paid"}</div></div>
        </div>
        ${isEmi ? `<p class="muted" style="margin-top:8px;">EMIs Paid: <strong>${emisPaid} / ${schedule.length}</strong></p>` : ""}
        <h3 style="margin-top:10px;">Repayment Schedule</h3>
        ${renderScheduleTable(schedule, emisPaid)}
      </section>
      ${receiptHtml}
      ${autoPayHtml}
      ${releaseBanner}
      <div class="actions-stack">
        ${
          mgmt.closed
            ? `<button type="button" class="btn-primary" id="btn-myloan-restart">${t("startNew")}</button>`
            : `${isEmi && nextRow ? `<button type="button" class="btn-primary" id="btn-pay-emi">${t("payEmi")} (${inr(nextRow.emi)})</button>` : ""}
               <button type="button" class="${isEmi ? "btn-secondary" : "btn-primary"}" id="btn-early-close">
                 ${isEmi ? `${t("earlyClose")} (${inr(earlyQuote.totalPayable)})` : `${t("repayLoan")} (${inr(quote.totalRepayable)})`}
               </button>
               ${isEmi ? `<p class="muted" style="text-align:center;font-size:0.74rem;">Prototype assumption: early closure = outstanding principal + interest to date, zero charge.</p>` : ""}`
        }
      </div>
    `;
  }

  // ---- Extra Views: Checker, Lender, About ----

  function renderChecker() {
    if (state.checkerType === "etf") loadGoldEtfs();

    let resultHtml = "";
    if (state.checkerType === "jewellery") {
      resultHtml = `
        <div class="success-box" style="margin-top:10px;">
          <strong>Yes — Eligible Collateral</strong><br/>
          Gold jewellery and ornaments are eligible up to <strong>1 kg per borrower</strong>. Only pure gold content is valued (stones, wax, and alloy are excluded).
        </div>
      `;
    } else if (state.checkerType === "coin") {
      const ok = state.checkerCoinGrams <= 50;
      resultHtml = `
        <div class="field-group">
          <label for="inp-chk-coins">Total Gold Coin Weight (g)</label>
          <input id="inp-chk-coins" type="number" min="1" max="200" value="${esc(state.checkerCoinGrams)}" />
        </div>
        <div class="${ok ? "success-box" : "error-box"}" style="margin-top:10px;">
          <strong>${ok ? "Yes — Eligible Collateral" : "Exceeds 50 g RBI Cap"}</strong><br/>
          Gold coins are eligible up to <strong>50 g per borrower</strong> across all loans.
        </div>
      `;
    } else if (state.checkerType === "bullion") {
      resultHtml = `
        <div class="error-box" style="margin-top:10px;">
          <strong>No — RBI rules bar lending against bullion bars</strong><br/>
          Primary gold bullion (bars/biscuits) is ineligible. Only gold jewellery, ornaments, and coins up to 50 g are permitted.
        </div>
      `;
    } else if (state.checkerType === "etf") {
      const funds = market.mfList || CFG.fallbacks.goldEtfs;
      const selectedCode = String(state.checkerSelectedFundCode);
      const navInfo = market.mfNavCache[selectedCode];
      const badge = market.mfLive && navInfo && navInfo.live
        ? `<span class="badge badge-live">Live NAV (mfapi.in)</span>`
        : `<span class="badge badge-sample">Sample Fallback</span>`;

      resultHtml = `
        <div class="field-group">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <label for="sel-mf">Select Gold ETF / Mutual Fund</label>
            ${badge}
          </div>
          <select id="sel-mf">
            ${funds.map((f) => `<option value="${f.schemeCode}" ${String(f.schemeCode) === selectedCode ? "selected" : ""}>${esc(f.schemeName)}</option>`).join("")}
          </select>
        </div>
        ${
          navInfo
            ? `<div class="info-grid">
                 <div class="info-box"><div class="info-label">Latest NAV</div><div class="info-value">Rs ${esc(navInfo.nav)}</div></div>
                 <div class="info-box"><div class="info-label">NAV Date</div><div class="info-value">${esc(navInfo.date)}</div></div>
               </div>`
            : `<p class="muted" style="margin-top:6px;">Fetching latest NAV...</p>`
        }
        <div class="error-box" style="margin-top:10px;">
          <strong>RBI rules bar lending against this</strong><br/>
          Gold ETFs and gold mutual funds cannot be pledged for a gold loan. Consider pledging gold jewellery/ornaments instead, or selling fund units directly.
        </div>
      `;
    }

    return `
      <section class="card">
        <h2>${t("checkerBtn")}</h2>
        <p class="muted" style="margin-top:4px;">Check whether your asset is eligible under RBI Lending Against Gold Collateral Directions, 2025.</p>
        <div class="field-group">
          <label for="sel-checker-type">Asset Type</label>
          <select id="sel-checker-type">
            <option value="jewellery" ${state.checkerType === "jewellery" ? "selected" : ""}>Gold Jewellery / Ornaments</option>
            <option value="coin" ${state.checkerType === "coin" ? "selected" : ""}>Gold Coins (up to 50 g)</option>
            <option value="bullion" ${state.checkerType === "bullion" ? "selected" : ""}>Gold Bullion Bar</option>
            <option value="etf" ${state.checkerType === "etf" ? "selected" : ""}>Gold ETF / Gold Mutual Fund</option>
          </select>
        </div>
        ${resultHtml}
      </section>
      <div class="actions-stack">
        <button type="button" class="btn-primary" id="btn-checker-back">Back to Application</button>
      </div>
    `;
  }

  function computeLenderRows(drop) {
    const factor = 1 - drop / 100;
    const loans = META.samplePortfolio;
    let totalBook = 0;
    let npaBook = 0;
    let breachCount = 0;
    const buckets = { d0: 0, d30: 0, d90: 0, d90plus: 0 };

    const rowsHtml = loans
      .map((ln) => {
        totalBook += ln.amount;
        if (ln.dpd === 0) buckets.d0++;
        else if (ln.dpd <= 30) buckets.d30++;
        else if (ln.dpd <= 90) buckets.d90++;
        else {
          buckets.d90plus++;
          npaBook += ln.amount;
        }

        const stressedVal = Math.round(ln.value * factor);
        const ltv = (ln.amount / stressedVal) * 100;
        const breached = ltv > ln.slab;
        if (breached) breachCount++;

        let action = "No action needed";
        if (ln.status === "Auction Notice" || ln.dpd > 90) {
          action = "Action: Auction only after statutory notice (reserve >= 90%)";
        } else if (breached) {
          action = ltv > ln.slab + 5
            ? "Action: Part-repay or add gold within 7 days"
            : "Action: Notify borrower of LTV breach";
        }

        return `
          <div class="loan-row ${breached ? "breach" : ""}">
            <div class="loan-top">
              <span>${ln.id} · ${ln.borrower}</span>
              <span class="badge ${breached ? "badge-danger" : ""}">${ltv.toFixed(1)}% LTV (Max ${ln.slab}%)</span>
            </div>
            <div class="loan-sub">
              <span>Loan: ${inr(ln.amount)}</span>
              <span>Value: ${inr(stressedVal)}</span>
              <span>${ln.status} (${ln.dpd} DPD)</span>
            </div>
            ${breached || ln.dpd > 90 ? `<div class="loan-action">${action}</div>` : ""}
          </div>
        `;
      })
      .join("");

    return { totalBook, npaBook, breachCount, buckets, rowsHtml, grossNpaPct: ((npaBook / totalBook) * 100).toFixed(2) };
  }

  function renderLenderView() {
    const drop = state.lenderDropPct;
    const res = computeLenderRows(drop);

    return `
      <section class="card">
        <span class="badge badge-sim">Lender Portfolio (Sample Data)</span>
        <h2 style="margin-top:6px;">Gold Price Stress &amp; LTV Monitor</h2>
        <div class="field-group">
          <div style="display:flex;justify-content:space-between;">
            <label for="rng-drop">Gold price falls</label>
            <strong id="lbl-drop-pct">-${drop}%</strong>
          </div>
          <input id="rng-drop" type="range" min="0" max="25" step="1" value="${drop}" />
        </div>
        <div class="info-grid">
          <div class="info-box"><div class="info-label">Portfolio (12 Loans)</div><div class="info-value">${inr(res.totalBook)}</div></div>
          <div class="info-box"><div class="info-label">LTV Breaches</div><div class="info-value" id="lbl-breach-count">${res.breachCount} / 12</div></div>
        </div>
      </section>

      <section class="card">
        <h3>Credit-Risk Panel</h3>
        <div class="info-grid">
          <div class="info-box"><div class="info-label">Gross NPA % (90+ DPD)</div><div class="info-value">${res.grossNpaPct}%</div></div>
          <div class="info-box"><div class="info-label">0 DPD / Current</div><div class="info-value">${res.buckets.d0} loans</div></div>
          <div class="info-box"><div class="info-label">1–30 DPD</div><div class="info-value">${res.buckets.d30} loans</div></div>
          <div class="info-box"><div class="info-label">31–90 / 90+ DPD</div><div class="info-value">${res.buckets.d90} / ${res.buckets.d90plus} loans</div></div>
        </div>
      </section>

      <section class="card">
        <h3>Loan Book (12 Sample Accounts)</h3>
        <div class="lender-list" id="lender-rows-box">${res.rowsHtml}</div>
      </section>
    `;
  }

  function renderAbout() {
    return `
      <section class="card">
        <span class="badge">Option 1: Lending App</span>
        <h2 style="margin-top:6px;">About SwarnaCash</h2>
        <p class="muted" style="margin-top:6px;">
          <strong>By Jasmin Jariwala.</strong> Student prototype. Fictional lender. No real loan or payment. Built to solve opaque informal gold valuations and slow, paper-heavy branch loans for customers like <strong>Lakshmi (38, Chennai tailor)</strong> needing Rs 1,00,000 for her daughter's college fees.
        </p>
      </section>

      <section class="card">
        <h3>15-Step Journey &amp; RBI 2025 Rules</h3>
        <p class="muted" style="margin-top:6px;">
          Covers Welcome, Mobile OTP, Simulated e-KYC/PAN, Live PIN Address, Granular Consent, Collateral Entry, Live IBJA Valuation, Offer &amp; IRR-based APR, Key Fact Statement with full schedule, Branch Slot, Simulated Assaying (with SHA-256 certificate), OTP e-Sign, Live IFSC Bank Verification, UPI Payout, and My Loan EMI/AutoPay/Early Closure.
        </p>
        <p class="muted" style="margin-top:6px;">
          References: <a href="https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12859" target="_blank" rel="noopener">RBI Gold &amp; Silver Collateral Directions, 2025 (RBI/2025-26/47)</a> ·
          <a href="https://ibjarates.com/" target="_blank" rel="noopener">IBJA Daily Closing Rates</a>.
        </p>
      </section>

      <section class="card">
        <h3>What Is Simulated</h3>
        <p class="muted" style="margin-top:6px;">
          OTP verification (123456), Aadhaar/DigiLocker e-KYC, PAN check, Account Aggregator consent artefacts, branch assaying counter, Aadhaar OTP e-Sign, NPCI UPI settlement, and UPI AutoPay are simulated. Live APIs used: India Post PIN, Razorpay IFSC, Gold-API XAU, Frankfurter USD/INR, and MFAPI Gold ETF NAVs.
        </p>
      </section>

      <section class="card">
        <h3>Quantum Readiness (Q-SAFE &amp; SETU)</h3>
        <p class="muted" style="margin-top:6px;">
          RBI's <strong>Q-SAFE</strong> committee report (published 9 December 2026) proposes the <strong>SETU</strong> framework for migrating the financial sector to quantum-safe cryptography.
        </p>
        <p class="muted" style="margin-top:6px;">
          <strong>Cryptography this product depends on:</strong> TLS 1.3 / HTTPS for transport, ECDSA/RSA digital signatures for DigiLocker, e-Sign &amp; UPI, SHA-256 for Assay Certificate integrity, and AES-256 for data at rest.
        </p>
        <div class="compliance-box" style="margin-top:8px;">
          These are forward-looking recommendations; <strong>this prototype does not implement post-quantum cryptography</strong>.
        </div>
      </section>
    `;
  }

  // ---- Main Render & Event Binding ----

  const mainEl = document.getElementById("app-main");
  const backBtn = document.getElementById("btn-back");
  const restartBtn = document.getElementById("btn-restart");
  const langBtn = document.getElementById("btn-lang");
  const progressWrapEl = document.getElementById("progress-wrap");
  const stepLabelEl = document.getElementById("progress-step-label");
  const stepNameEl = document.getElementById("progress-step-name");
  const progressTrackEl = document.getElementById("progress-track");
  const progressFillEl = document.getElementById("progress-fill");

  function render() {
    document.getElementById("lbl-back").textContent = t("back");
    restartBtn.textContent = t("restart");
    document.getElementById("tab-customer").textContent = t("tabCustomer");
    document.getElementById("tab-lender").textContent = t("tabLender");
    document.getElementById("tab-about").textContent = t("tabAbout");
    langBtn.textContent = state.lang === "en" ? "EN | தமிழ்" : "தமிழ் | EN";

    document.querySelectorAll(".view-tab").forEach((btn) => {
      const v = btn.dataset.view;
      const isActive = v === state.activeView || (v === "customer" && state.activeView === "checker");
      btn.classList.toggle("active", isActive);
    });

    if (state.activeView === "lender") {
      progressWrapEl.style.display = "none";
      backBtn.disabled = true;
      mainEl.innerHTML = `<div class="screen-enter">${renderLenderView()}</div>`;
      bindLenderEvents();
      return;
    }

    if (state.activeView === "about") {
      progressWrapEl.style.display = "none";
      backBtn.disabled = true;
      mainEl.innerHTML = `<div class="screen-enter">${renderAbout()}</div>`;
      return;
    }

    if (state.activeView === "checker") {
      progressWrapEl.style.display = "none";
      backBtn.disabled = false;
      mainEl.innerHTML = `<div class="screen-enter">${renderChecker()}</div>`;
      bindCheckerEvents();
      return;
    }

    progressWrapEl.style.display = "flex";
    const idx = getStepIndex(state.currentStepId);
    const step = STEPS[idx];
    backBtn.disabled = idx === 0;
    stepLabelEl.textContent = `Step ${idx + 1} of ${STEPS.length}`;
    stepNameEl.textContent = stepTitle(step.id);
    progressFillEl.style.width = `${((idx + 1) / STEPS.length) * 100}%`;
    progressTrackEl.setAttribute("aria-valuenow", String(idx + 1));

    const renderers = {
      welcome: renderWelcome, mobile: renderMobile, kyc: renderKyc, address: renderAddress,
      consent: renderConsent, gold: renderGold, estimate: renderEstimate, offer: renderOffer,
      kfs: renderKfs, slot: renderSlot, branch: renderBranch, esign: renderEsign,
      bank: renderBank, payout: renderPayout, myloan: renderMyLoan
    };

    const screenHtml = (renderers[step.id] || renderWelcome)();
    // Improvement 17: Behind the Screen at the bottom of each page
    mainEl.innerHTML = `<div class="screen-enter" style="display:flex;flex-direction:column;gap:12px;flex:1;">${screenHtml}${renderBehindTheScreen(step.id)}</div>`;
    mainEl.scrollTop = 0;

    const bToggle = document.getElementById("btn-behind-toggle");
    if (bToggle) {
      bToggle.onclick = () => {
        state.behindOpen = !state.behindOpen;
        saveState();
        render();
      };
    }
    bindStepEvents(step.id);
  }

  function bindCheckerEvents() {
    document.getElementById("sel-checker-type").onchange = (e) => {
      state.checkerType = e.target.value;
      saveState();
      render();
    };
    const coinInp = document.getElementById("inp-chk-coins");
    if (coinInp) {
      coinInp.onchange = (e) => {
        state.checkerCoinGrams = Math.max(1, Number(e.target.value) || 1);
        saveState();
        render();
      };
    }
    const mfSel = document.getElementById("sel-mf");
    if (mfSel) {
      mfSel.onchange = (e) => {
        state.checkerSelectedFundCode = e.target.value;
        saveState();
        loadSelectedFundNav(e.target.value);
      };
    }
    document.getElementById("btn-checker-back").onclick = () => {
      navigateTo(state.checkerReturnStep || "welcome");
    };
  }

  function bindLenderEvents() {
    document.getElementById("rng-drop").oninput = (e) => {
      const drop = Number(e.target.value);
      state.lenderDropPct = drop;
      saveState();
      const res = computeLenderRows(drop);
      document.getElementById("lbl-drop-pct").textContent = `-${drop}%`;
      document.getElementById("lbl-breach-count").textContent = `${res.breachCount} / 12`;
      document.getElementById("lender-rows-box").innerHTML = res.rowsHtml;
    };
  }

  function updateOfferLiveDom() {
    const req = state.loanRequest;
    const quote = RULES.computeLoanQuote({
      principal: req.amount,
      annualRate: CFG.annualInterestRate,
      months: req.months,
      feeRate: CFG.processingFeeRate,
      mode: req.mode,
      startDate: todayIso()
    });
    const capCheck = RULES.checkRepaymentCapacity({
      totalRepayable: quote.totalRepayable,
      monthlyEmi: quote.monthlyEmi,
      months: req.months,
      mode: req.mode,
      monthlyIncome: req.monthlyIncome
    });

    document.getElementById("lbl-offer-amt").textContent = inr(req.amount);
    document.getElementById("offer-quote-table").innerHTML = `
      <tr><td>Interest (12% p.a.)</td><td>${inr(quote.interest)}</td></tr>
      <tr><td>Processing Fee (0.5%)</td><td>${inr(quote.fee)}</td></tr>
      ${req.mode === "emi" ? `<tr><td>Monthly EMI</td><td>${inr(quote.monthlyEmi)}/mo</td></tr>` : ""}
      <tr><td>Total Repayable</td><td>${inr(quote.totalRepayable)}</td></tr>
      <tr><td>Effective APR</td><td>${quote.apr}% p.a.</td></tr>
      <tr><td>Net Disbursed to Bank</td><td>${inr(quote.netDisbursal)}</td></tr>
    `;

    const capBox = document.getElementById("offer-repay-cap");
    if (capCheck.required) {
      capBox.innerHTML = `
        <div class="compliance-box">
          <strong>RBI Rule 5: Repayment-Capacity Assessment (&gt; Rs 2.5L)</strong>
          <div class="field-group">
            <label for="inp-income">Verified Monthly Household Income (Rs)</label>
            <input id="inp-income" type="number" min="0" value="${esc(req.monthlyIncome)}" />
          </div>
          <p class="muted" style="margin-top:6px;">
            Monthly burden: <strong>${inr(capCheck.monthlyBurden)}</strong> · Max allowed (50% prototype assumption): <strong>${inr(capCheck.maxAllowed)}</strong>
          </p>
          ${!capCheck.passed ? `<div class="error-box" style="margin-top:6px;">Blocked: monthly repayment exceeds 50% of household income (prototype assumption).</div>` : ""}
        </div>
      `;
      const incEl = document.getElementById("inp-income");
      if (incEl) {
        incEl.oninput = (ev) => {
          state.loanRequest.monthlyIncome = Number(ev.target.value) || 0;
          saveState();
          updateOfferLiveDom();
        };
      }
    } else {
      capBox.innerHTML = "";
    }
    document.getElementById("btn-offer-next").disabled = !capCheck.passed;
  }

  function bindStepEvents(stepId) {
    if (stepId === "welcome") {
      document.getElementById("btn-try-sample").onclick = () => {
        const keepLang = state.lang;
        state = createDefaultState();
        state.lang = keepLang;
        // Improvement 15: do NOT pre-tick consents or ownership
        saveState();
        navigateTo("mobile");
      };
      document.getElementById("btn-start").onclick = () => navigateTo("mobile");
      document.getElementById("btn-open-checker").onclick = () => switchView("checker", "welcome");
    } else if (stepId === "mobile") {
      document.getElementById("btn-verify-mobile").onclick = () => {
        const mob = document.getElementById("inp-mobile").value.trim();
        const otp = document.getElementById("inp-mobile-otp").value.trim();
        if (!/^\d{10}$/.test(mob) || otp !== "123456") {
          document.getElementById("mobile-err").innerHTML = `<div class="error-box" style="margin-top:8px;">Enter a 10-digit mobile number and demo OTP 123456.</div>`;
          return;
        }
        state.mobile = mob;
        state.mobileOtp = otp;
        state.mobileVerified = true;
        saveState();
        navigateTo("kyc");
      };
    } else if (stepId === "kyc") {
      document.getElementById("btn-verify-kyc").onclick = () => {
        const otp = document.getElementById("inp-ekyc-otp").value.trim();
        const pan = document.getElementById("inp-pan").value.trim().toUpperCase();
        if (otp !== "123456" || !/^[A-Z]{5}\d{4}[A-Z]$/.test(pan)) {
          document.getElementById("kyc-err").innerHTML = `<div class="error-box" style="margin-top:8px;">Use demo OTP 123456 and a valid sample PAN format (e.g. ABCPL1234F).</div>`;
          return;
        }
        state.ekycOtp = otp;
        state.pan = pan;
        state.kycVerified = true;
        saveState();
        navigateTo("address");
      };
    } else if (stepId === "address") {
      document.getElementById("btn-pin-lookup").onclick = () => {
        const pin = document.getElementById("inp-pin").value.trim();
        state.pincode = pin;
        lookupPincode(pin);
      };
      document.getElementById("btn-save-address").onclick = () => {
        const pin = document.getElementById("inp-pin").value.trim();
        const street = document.getElementById("inp-street").value.trim();
        if (!/^\d{6}$/.test(pin) || !street || !state.district || !state.state) {
          document.getElementById("addr-err").innerHTML = `<div class="error-box" style="margin-top:8px;">Enter a valid 6-digit PIN code and street address.</div>`;
          return;
        }
        state.pincode = pin;
        state.street = street;
        state.pincodeError = "";
        state.addressVerified = true;
        saveState();
        navigateTo("consent");
      };
    } else if (stepId === "consent") {
      ["kyc", "appraisal", "payout"].forEach((key) => {
        document.getElementById(`chk-${key}`).onchange = (e) => {
          state.consents[key] = e.target.checked;
          saveState();
          document.getElementById("btn-consent-next").disabled = !(
            state.consents.kyc && state.consents.appraisal && state.consents.payout
          );
        };
      });
      document.getElementById("btn-consent-next").onclick = () => navigateTo("gold");
    } else if (stepId === "gold") {
      document.getElementById("btn-gold-checker").onclick = () => switchView("checker", "gold");
      mainEl.querySelectorAll(".inp-cat").forEach((el) => {
        el.onchange = (e) => {
          const i = Number(e.target.dataset.idx);
          state.goldItems[i].category = e.target.value;
          state.goldItems[i].purity = e.target.value === "coin" ? "999" : "916";
          resetAssayAndDownstream();
          saveState();
          render();
        };
      });
      mainEl.querySelectorAll(".inp-purity").forEach((el) => {
        el.onchange = (e) => {
          state.goldItems[Number(e.target.dataset.idx)].purity = e.target.value;
          resetAssayAndDownstream();
          saveState();
          render();
        };
      });
      mainEl.querySelectorAll(".inp-name").forEach((el) => {
        el.onchange = (e) => {
          state.goldItems[Number(e.target.dataset.idx)].name = e.target.value;
          resetAssayAndDownstream();
          saveState();
          render();
        };
      });
      mainEl.querySelectorAll(".inp-gross").forEach((el) => {
        el.onchange = (e) => {
          const val = Number(e.target.value);
          state.goldItems[Number(e.target.dataset.idx)].grossGrams = Number.isFinite(val) ? val : 0;
          resetAssayAndDownstream();
          saveState();
          render();
        };
      });
      mainEl.querySelectorAll(".inp-stone").forEach((el) => {
        el.onchange = (e) => {
          const val = Number(e.target.value);
          state.goldItems[Number(e.target.dataset.idx)].stoneGrams = Number.isFinite(val) ? val : -1;
          resetAssayAndDownstream();
          saveState();
          render();
        };
      });
      mainEl.querySelectorAll(".inp-photo").forEach((el) => {
        el.onchange = (e) => {
          const idx = Number(e.target.dataset.idx);
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            state.goldItems[idx].photoDataUrl = reader.result;
            resetAssayAndDownstream();
            saveState();
            render();
          };
          reader.readAsDataURL(file);
        };
      });
      mainEl.querySelectorAll("[data-remove]").forEach((el) => {
        el.onclick = (e) => {
          state.goldItems.splice(Number(e.target.dataset.remove), 1);
          resetAssayAndDownstream();
          saveState();
          render();
        };
      });
      document.getElementById("btn-add-item").onclick = () => {
        state.goldItems.push({ id: "item-" + Date.now(), name: "Gold Ring", category: "jewellery", purity: "916", grossGrams: 4.0, stoneGrams: 0, photoDataUrl: "" });
        resetAssayAndDownstream();
        saveState();
        render();
      };
      document.getElementById("btn-gold-next").onclick = () => {
        state.goldConfirmed = true;
        saveState();
        navigateTo("estimate");
      };
    } else if (stepId === "estimate") {
      document.getElementById("btn-estimate-next").onclick = () => {
        state.estimateConfirmed = true;
        saveState();
        navigateTo("offer");
      };
    } else if (stepId === "offer") {
      const backGoldBtn = document.getElementById("btn-offer-back-gold");
      if (backGoldBtn) {
        backGoldBtn.onclick = () => navigateTo("gold");
        return;
      }
      document.getElementById("btn-mode-bullet").onclick = () => { state.loanRequest.mode = "bullet"; saveState(); render(); };
      document.getElementById("btn-mode-emi").onclick = () => { state.loanRequest.mode = "emi"; saveState(); render(); };
      document.getElementById("rng-amount").oninput = (e) => {
        state.loanRequest.amount = Number(e.target.value);
        saveState();
        updateOfferLiveDom();
      };
      document.getElementById("sel-tenure").onchange = (e) => { state.loanRequest.months = Number(e.target.value); saveState(); render(); };
      const incEl = document.getElementById("inp-income");
      if (incEl) {
        incEl.oninput = (e) => {
          state.loanRequest.monthlyIncome = Number(e.target.value) || 0;
          saveState();
          updateOfferLiveDom();
        };
      }
      document.getElementById("btn-offer-next").onclick = () => {
        state.offerConfirmed = true;
        saveState();
        navigateTo("kfs");
      };
    } else if (stepId === "kfs") {
      document.getElementById("chk-ownership").onchange = (e) => {
        state.ownershipDeclared = e.target.checked;
        saveState();
        document.getElementById("btn-kfs-next").disabled = !state.ownershipDeclared;
      };
      document.getElementById("btn-kfs-next").onclick = () => {
        state.kfsConfirmed = true;
        saveState();
        navigateTo("slot");
      };
    } else if (stepId === "slot") {
      document.getElementById("sel-branch").onchange = (e) => { state.branchSlot.branch = e.target.value; saveState(); render(); };
      document.getElementById("inp-slot-date").onchange = (e) => { state.branchSlot.date = e.target.value; saveState(); render(); };
      document.getElementById("sel-slot-time").onchange = (e) => { state.branchSlot.time = e.target.value; saveState(); render(); };
      document.getElementById("btn-slot-next").onclick = () => {
        state.slotConfirmed = true;
        saveState();
        navigateTo("branch");
      };
    } else if (stepId === "branch") {
      document.getElementById("inp-assay-ded").onchange = (e) => {
        const val = Number(e.target.value);
        state.branchAssay.items[0].stoneGrams = Number.isFinite(val) ? val : -1;
        state.branchAssay.verifyStatus = "";
        saveState();
        render();
      };
      document.getElementById("btn-verify-cert").onclick = async () => {
        const currentHash = await computeAssaySha256(buildAssayPayload(getCurrentGoldEval(true)));
        state.branchAssay.verifyStatus = currentHash === state.branchAssay.certHash ? "valid" : "invalid";
        saveState();
        render();
      };
      document.getElementById("btn-reissue-cert").onclick = async () => {
        state.branchAssay.certHash = await computeAssaySha256(buildAssayPayload(getCurrentGoldEval(true)));
        state.branchAssay.verifyStatus = "valid";
        saveState();
        render();
      };
      document.getElementById("btn-branch-next").onclick = () => {
        state.branchAssay.confirmed = true;
        saveState();
        navigateTo("esign");
      };
    } else if (stepId === "esign") {
      document.getElementById("btn-esign-next").onclick = () => {
        const otp = document.getElementById("inp-esign-otp").value.trim();
        if (otp !== "123456") {
          document.getElementById("esign-err").innerHTML = `<div class="error-box" style="margin-top:8px;">Enter demo e-Sign OTP 123456.</div>`;
          return;
        }
        state.esigned = true;
        saveState();
        navigateTo("bank");
      };
    } else if (stepId === "bank") {
      document.getElementById("btn-ifsc-lookup").onclick = () => lookupIfsc(document.getElementById("inp-ifsc").value);
      document.getElementById("btn-bank-next").onclick = () => {
        const ifsc = document.getElementById("inp-ifsc").value.trim().toUpperCase();
        const acct = document.getElementById("inp-acct").value.trim();
        const upi = document.getElementById("inp-upi").value.trim();
        if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc) || !acct || !upi.includes("@")) {
          document.getElementById("bank-err").innerHTML = `<div class="error-box" style="margin-top:8px;">Enter a valid IFSC (e.g. SBIN0000800), sample account number, and UPI ID.</div>`;
          return;
        }
        state.ifsc = ifsc;
        state.ifscError = "";
        state.accountNumber = acct;
        state.upiId = upi;
        state.bankConfirmed = true;
        state.payout.completed = true;
        state.payout.disbursedDate = todayIso();
        saveState();
        navigateTo("payout");
      };
    } else if (stepId === "payout") {
      document.getElementById("btn-payout-next").onclick = () => navigateTo("myloan");
    } else if (stepId === "myloan") {
      const mgmt = state.loanMgmt;
      const evalAssay = getCurrentGoldEval(true);
      const cap = RULES.computeMaxPrincipal({ valueV: evalAssay.totalValue, annualRate: CFG.annualInterestRate, months: state.loanRequest.months, mode: state.loanRequest.mode });
      const finalP = Math.min(state.loanRequest.amount, cap.maxPrincipal);
      const quote = RULES.computeLoanQuote({
        principal: finalP,
        annualRate: CFG.annualInterestRate,
        months: state.loanRequest.months,
        feeRate: CFG.processingFeeRate,
        mode: state.loanRequest.mode,
        startDate: state.payout.disbursedDate
      });

      const payEmiBtn = document.getElementById("btn-pay-emi");
      if (payEmiBtn) {
        payEmiBtn.onclick = () => {
          const row = quote.schedule[mgmt.emisPaid];
          if (!row) return;
          mgmt.emisPaid += 1;
          mgmt.simulatedDaysElapsed += 30;
          mgmt.lastReceipt = {
            utr: "UTR-EMI-" + Date.now().toString().slice(-6),
            amount: row.emi,
            date: row.dueDate,
            label: `EMI ${row.installment} of ${quote.schedule.length}`
          };
          if (mgmt.emisPaid >= quote.schedule.length) {
            mgmt.closed = true;
            mgmt.closureReason = "All EMIs paid";
          }
          saveState();
          render();
        };
      }

      const chkAuto = document.getElementById("chk-autopay");
      if (chkAuto) {
        chkAuto.onchange = (e) => {
          mgmt.autoPayConsent = e.target.checked;
          if (!mgmt.autoPayConsent) mgmt.autoPayEnabled = false;
          saveState();
          render();
        };
      }
      const toggleAuto = document.getElementById("btn-toggle-autopay");
      if (toggleAuto) {
        toggleAuto.onclick = () => {
          mgmt.autoPayEnabled = !mgmt.autoPayEnabled;
          saveState();
          render();
        };
      }
      const simDue = document.getElementById("btn-sim-due");
      if (simDue) {
        simDue.onclick = () => {
          const row = quote.schedule[mgmt.emisPaid];
          if (!row) return;
          mgmt.simulatedDaysElapsed += 30;
          if (mgmt.autoPayEnabled) {
            mgmt.emisPaid += 1;
            mgmt.lastReceipt = {
              utr: "UTR-AUTO-" + Date.now().toString().slice(-6),
              amount: row.emi,
              date: row.dueDate,
              label: `UPI AutoPay EMI ${row.installment}`
            };
            if (mgmt.emisPaid >= quote.schedule.length) {
              mgmt.closed = true;
              mgmt.closureReason = "All EMIs paid via AutoPay";
            }
          } else {
            mgmt.lastReceipt = {
              utr: "REMINDER",
              amount: row.emi,
              date: row.dueDate,
              label: `Due reminder (AutoPay off)`
            };
          }
          saveState();
          render();
        };
      }

      const earlyBtn = document.getElementById("btn-early-close");
      if (earlyBtn) {
        earlyBtn.onclick = () => {
          const outP = mgmt.emisPaid === 0 ? quote.principal : quote.schedule[mgmt.emisPaid - 1].closing;
          const early = RULES.computeEarlyClosure({
            outstandingPrincipal: outP,
            annualRate: CFG.annualInterestRate,
            daysElapsed: Math.max(1, mgmt.simulatedDaysElapsed || 15)
          });
          const payAmt = state.loanRequest.mode === "emi" ? early.totalPayable : quote.totalRepayable;
          mgmt.emisPaid = quote.schedule.length;
          mgmt.closed = true;
          mgmt.closureReason = state.loanRequest.mode === "emi" ? "Early closure (zero fee)" : "Bullet loan repaid";
          mgmt.lastReceipt = {
            utr: "UTR-CLS-" + Date.now().toString().slice(-6),
            amount: payAmt,
            date: todayIso(),
            label: mgmt.closureReason
          };
          saveState();
          render();
        };
      }

      const restBtn = document.getElementById("btn-myloan-restart");
      if (restBtn) restBtn.onclick = restartApp;
    }
  }

  document.querySelectorAll(".view-tab").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });

  langBtn.addEventListener("click", () => {
    state.lang = state.lang === "en" ? "ta" : "en";
    saveState();
    render();
  });

  backBtn.addEventListener("click", () => {
    if (state.activeView === "checker") {
      navigateTo(state.checkerReturnStep || "welcome");
      return;
    }
    if (window.history.length > 1) {
      window.history.back();
    } else {
      const idx = getStepIndex(state.currentStepId);
      if (idx > 0) navigateTo(STEPS[idx - 1].id);
    }
  });

  restartBtn.addEventListener("click", restartApp);
  window.addEventListener("hashchange", syncFromHash);

  syncFromHash();
})();
