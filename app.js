/* SwarnaCash — Phase 3 Full App */
(function () {
  "use strict";

  const CFG = window.SWARNACASH_CONFIG;
  const RULES = window.SwarnaRules;
  const META = window.SWARNACASH_META;
  const STORAGE_KEY = "swarnacash_state_v3";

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

  function createDefaultState() {
    return {
      lang: "en",
      activeView: "customer", // customer | lender | about | checker
      checkerReturnStep: "welcome",
      behindOpen: false,
      currentStepId: "welcome",
      mobile: "9840012345",
      mobileOtp: "123456",
      aadhaarMasked: "XXXX-XXXX-4821",
      ekycOtp: "123456",
      pan: "ABCPL1234F",
      pincode: "600017",
      pincodeError: "",
      street: "14, Habibullah Road, T. Nagar",
      district: "Chennai",
      state: "Tamil Nadu",
      pincodeSource: "sample",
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
      loanRequest: { amount: 100000, months: 12, mode: "bullet", monthlyIncome: 35000 },
      ownershipDeclared: false,
      branchSlot: {
        branch: "SwarnaCash T. Nagar Branch, Chennai",
        date: "2026-12-17",
        time: "10:30 AM - 11:00 AM",
        bookingId: "SC-CHN-7482"
      },
      branchAssay: {
        confirmed: false,
        note: "Karatmeter + acid test in borrower's presence. 1.0 g stone/wax deducted from necklace.",
        items: null,
        certHash: "",
        verifyStatus: "" // "" | "valid" | "invalid"
      },
      esignOtp: "123456",
      ifsc: "SBIN0000800",
      ifscError: "",
      bankName: "State Bank of India",
      bankBranch: "CHENNAI MAIN",
      bankSource: "sample",
      accountNumber: "XXXX-XXXX-8912",
      upiId: "lakshmi.sample@okaxis",
      payout: { utr: "UTR-SC202612169012", disbursedAt: "2026-12-16 18:45 IST" },
      loanClosed: false,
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
      return { ...createDefaultState(), ...JSON.parse(raw) };
    } catch {
      return createDefaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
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
    if (["estimate", "offer", "branch"].includes(state.currentStepId) && state.activeView === "customer") render();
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

  function getStepIndex(stepId) {
    const idx = STEPS.findIndex((s) => s.id === stepId);
    return idx === -1 ? 0 : idx;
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
          <input id="inp-mobile" type="tel" maxlength="10" value="${state.mobile}" />
        </div>
        <div class="demo-otp-pill">Demo OTP: 123456</div>
        <div class="field-group">
          <label for="inp-mobile-otp">Enter 6-Digit OTP</label>
          <input id="inp-mobile-otp" type="text" maxlength="6" value="${state.mobileOtp}" />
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
          <input id="inp-aadhaar" type="text" value="${state.aadhaarMasked}" readonly />
        </div>
        <div class="demo-otp-pill">Demo Aadhaar OTP: 123456</div>
        <div class="field-group">
          <label for="inp-ekyc-otp">Aadhaar OTP</label>
          <input id="inp-ekyc-otp" type="text" maxlength="6" value="${state.ekycOtp}" />
        </div>
        <div class="field-group">
          <label for="inp-pan">Sample PAN</label>
          <input id="inp-pan" type="text" maxlength="10" value="${state.pan}" />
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
            <input id="inp-pin" type="text" maxlength="6" value="${state.pincode}" />
          </div>
          <div class="field-group" style="justify-content:flex-end;">
            <button type="button" class="btn-secondary" id="btn-pin-lookup">Lookup PIN</button>
          </div>
        </div>
        <div class="field-group">
          <label for="inp-street">Door / Street / Area</label>
          <input id="inp-street" type="text" value="${state.street}" />
        </div>
        <div class="field-row">
          <div class="field-group"><label>District</label><input type="text" value="${state.district}" readonly /></div>
          <div class="field-group"><label>State</label><input type="text" value="${state.state}" readonly /></div>
        </div>
        <div id="addr-err">${state.pincodeError ? `<div class="error-box" style="margin-top:8px;">${state.pincodeError}</div>` : ""}</div>
      </section>
      <div class="actions-stack">
        <button type="button" class="btn-primary" id="btn-save-address">${t("continueConsent")}</button>
      </div>
    `;
  }

  function renderConsent() {
    const c = state.consents;
    const allChecked = c.kyc && c.appraisal && c.payout;
    return `
      <section class="card">
        <h2>${stepTitle("consent")}</h2>
        <p class="muted" style="margin-top:4px;">Tick each purpose separately. You stay in control of your data.</p>
        <label class="check-card">
          <input type="checkbox" id="chk-kyc" ${c.kyc ? "checked" : ""} />
          <div>
            <div class="check-title">1. Identity &amp; KYC Verification</div>
            <div class="check-meta"><strong>Data:</strong> Name, masked Aadhaar/PAN, address.<br/><strong>Retention:</strong> 5 years post-closure (RBI/PMLA).<br/><strong>Withdraw:</strong> Email privacy@swarnacash.example before disbursal.</div>
          </div>
        </label>
        <label class="check-card">
          <input type="checkbox" id="chk-appraisal" ${c.appraisal ? "checked" : ""} />
          <div>
            <div class="check-title">2. Gold Collateral Appraisal</div>
            <div class="check-meta"><strong>Data:</strong> Jewellery weights, purity, device-only photos.<br/><strong>Retention:</strong> Loan tenure + 5 years.<br/><strong>Withdraw:</strong> Cancel application before branch pledge.</div>
          </div>
        </label>
        <label class="check-card">
          <input type="checkbox" id="chk-payout" ${c.payout ? "checked" : ""} />
          <div>
            <div class="check-title">3. Own-Account Bank &amp; UPI Verification</div>
            <div class="check-meta"><strong>Data:</strong> IFSC, masked account &amp; UPI ID.<br/><strong>Retention:</strong> Loan tenure + 5 years.<br/><strong>Withdraw:</strong> Update or revoke before payout.</div>
          </div>
        </label>
      </section>
      <div class="actions-stack">
        <button type="button" class="btn-primary" id="btn-consent-next" ${allChecked ? "" : "disabled"}>${t("agreeContinue")}</button>
      </div>
    `;
  }

  function renderGold() {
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
              <input type="text" class="inp-name" data-idx="${idx}" value="${item.name}" />
            </div>
            <div class="field-row">
              <div class="field-group">
                <label>Gross Weight (g)</label>
                <input type="number" step="0.1" min="0.1" class="inp-gross" data-idx="${idx}" value="${item.grossGrams}" />
              </div>
              <div class="field-group">
                <label>Stone/Wax Weight (g)</label>
                <input type="number" step="0.1" min="0" class="inp-stone" data-idx="${idx}" value="${item.stoneGrams}" />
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
      return !it.name.trim() || !Number.isFinite(g) || g <= 0 || !Number.isFinite(s) || s < 0 || s >= g;
    });

    const capWarning = evalRes.exceedsOrnamentCap || evalRes.exceedsCoinCap
      ? `<div class="error-box">RBI cap exceeded: max 1,000 g ornaments (current ${evalRes.ornamentGrams} g) and max 50 g coins (current ${evalRes.coinGrams} g).</div>`
      : invalidItems.length > 0
      ? `<div class="error-box">Check gold items: name required, gross weight must be &gt; 0 g, and stone weight must be 0 g or less than gross weight.</div>`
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
        Net Gold: <strong>${evalRes.ornamentGrams} g</strong> ornaments, <strong>${evalRes.coinGrams} g</strong> coins · Est. Value: <strong>${inr(evalRes.totalValue)}</strong> (${ibja.isSample ? "sample" : "IBJA"})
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
      : `<span class="badge badge-live">IBJA ${ibja.fetchedDate}</span>`;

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
          RBI Rule 2: Lower of previous day (${ibja.previousDay.date}) or ${ibja.daysUsedForAverage}-day average closing rate (${ibja.daysUsedForAverage} days used).
        </p>
        <div class="info-grid">
          <div class="info-box"><div class="info-label">Gold Value (V)</div><div class="info-value">${inr(evalRes.totalValue)}</div></div>
          <div class="info-box"><div class="info-label">LTV Slab</div><div class="info-value">${bulletMax.ltvSlab}% Max LTV</div></div>
          <div class="info-box"><div class="info-label">Max Bullet (12m)</div><div class="info-value">${inr(bulletMax.maxPrincipal)}</div></div>
          <div class="info-box"><div class="info-label">Max EMI Loan</div><div class="info-value">${inr(emiMax.maxPrincipal)}</div></div>
        </div>
      </section>
      <section class="card">${intlHtml}</section>
      <div class="actions-stack">
        <button type="button" class="btn-primary" id="btn-estimate-next">${t("configureOffer")}</button>
      </div>
    `;
  }

  function renderOffer() {
    loadIbjaRates();
    const evalRes = getCurrentGoldEval(false);
    const req = state.loanRequest;
    const cap = RULES.computeMaxPrincipal({ valueV: evalRes.totalValue, annualRate: CFG.annualInterestRate, months: req.months, mode: req.mode });

    const maxP = Math.max(10000, cap.maxPrincipal);
    const clampedP = Math.min(maxP, Math.max(10000, req.amount));
    if (clampedP !== req.amount) {
      req.amount = clampedP;
      saveState();
    }

    const quote = RULES.computeLoanQuote({
      principal: clampedP,
      annualRate: CFG.annualInterestRate,
      months: req.months,
      feeRate: CFG.processingFeeRate,
      mode: req.mode
    });

    const repayCapHtml = quote.requiresRepaymentCapacity
      ? `<div class="compliance-box">
           <strong>RBI Rule 5: Repayment-Capacity Assessment (&gt; Rs 2.5L)</strong>
           <div class="field-group">
             <label for="inp-income">Verified Monthly Household Income (Rs)</label>
             <input id="inp-income" type="number" value="${req.monthlyIncome}" />
           </div>
         </div>`
      : "";

    return `
      <section class="card">
        <h2>${stepTitle("offer")}</h2>
        <div class="segmented" style="margin-top:8px;">
          <button type="button" class="seg-btn ${req.mode === "bullet" ? "active" : ""}" id="btn-mode-bullet">Bullet (At Maturity)</button>
          <button type="button" class="seg-btn ${req.mode === "emi" ? "active" : ""}" id="btn-mode-emi">Monthly EMI</button>
        </div>
        <div class="field-group">
          <div style="display:flex;justify-content:space-between;">
            <label for="rng-amount">Loan Amount</label>
            <strong>${inr(clampedP)}</strong>
          </div>
          <input id="rng-amount" type="range" min="10000" max="${maxP}" step="1000" value="${clampedP}" />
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
        <table class="kv-table">
          <tr><td>Interest (12% p.a.)</td><td>${inr(quote.interest)}</td></tr>
          <tr><td>Processing Fee (0.5%)</td><td>${inr(quote.fee)}</td></tr>
          ${req.mode === "emi" ? `<tr><td>Monthly EMI</td><td>${inr(quote.monthlyEmi)}/mo</td></tr>` : ""}
          <tr><td>Total Repayable</td><td>${inr(quote.totalRepayable)}</td></tr>
          <tr><td>Effective APR</td><td>${quote.apr}% p.a.</td></tr>
          <tr><td>Net Disbursed to Bank</td><td>${inr(quote.netDisbursal)}</td></tr>
        </table>
      </section>
      ${repayCapHtml}
      <div class="actions-stack">
        <button type="button" class="btn-primary" id="btn-offer-next">${t("reviewKfs")}</button>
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
      mode: req.mode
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
          <tr><td>APR</td><td>${quote.apr}%</td></tr>
          <tr><td>Gold Value (V)</td><td>${inr(evalRes.totalValue)}</td></tr>
        </table>
        <p class="muted" style="margin-top:8px;">
          <strong>Cooling-off Period:</strong> ${CFG.coolingOffDays} days from disbursal to exit by repaying principal + proportionate APR without penalty.<br/>
          <strong>Auction &amp; Release:</strong> Notice before auction; reserve price &ge; 90% of value (85% after 2 failed auctions); surplus refunded in 7 working days. Gold released same day / max 7 working days; Rs 5,000/day lender delay compensation.
        </p>
        <label class="check-card">
          <input type="checkbox" id="chk-ownership" ${state.ownershipDeclared ? "checked" : ""} />
          <div>
            <div class="check-title">Ownership Declaration</div>
            <div class="check-meta">I declare I am the sole lawful owner of all pledged gold ornaments/coins.</div>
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
          <div class="field-group"><label for="inp-slot-date">Date</label><input id="inp-slot-date" type="text" value="${slot.date}" /></div>
          <div class="field-group">
            <label for="sel-slot-time">Time Slot</label>
            <select id="sel-slot-time">
              <option ${slot.time === "10:30 AM - 11:00 AM" ? "selected" : ""}>10:30 AM - 11:00 AM</option>
              <option ${slot.time === "12:00 PM - 12:30 PM" ? "selected" : ""}>12:00 PM - 12:30 PM</option>
              <option ${slot.time === "03:00 PM - 03:30 PM" ? "selected" : ""}>03:00 PM - 03:30 PM</option>
            </select>
          </div>
        </div>
      </section>
      <section class="pass-card">
        <div class="info-label">Digital Branch Booking Pass</div>
        <h3 style="margin-top:4px;">${slot.bookingId}</h3>
        <p class="muted" style="margin-top:4px;">${slot.branch}<br/>${slot.date} · ${slot.time}<br/>Carry original gold items &amp; phone.</p>
      </section>
      <div class="actions-stack">
        <button type="button" class="btn-primary" id="btn-slot-next">${t("proceedBranch")}</button>
      </div>
    `;
  }

  function renderBranch() {
    loadIbjaRates();
    if (!state.branchAssay.items) {
      state.branchAssay.items = state.goldItems.map((it) => ({ ...it }));
      saveState();
    }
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
      .map((it) => `<tr><td>${it.name} (${it.purity})<br/><span style="font-size:0.73rem;color:var(--text-muted)">Gross ${it.grossGrams}g − Ded ${it.stoneGrams}g = ${it.netGrams}g</span></td><td>${inr(it.value)}</td></tr>`)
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
        <p class="muted" style="margin-top:4px;">${state.branchAssay.note}</p>
        <div class="field-group">
          <label for="inp-assay-ded">Adjust Necklace Deduction (g) to test recalculation or tamper detection</label>
          <input id="inp-assay-ded" type="number" step="0.1" min="0" max="5" value="${state.branchAssay.items[0].stoneGrams}" />
        </div>
        <table class="kv-table">
          ${certRows}
          <tr><td><strong>Assayed Gold Value (V)</strong></td><td><strong>${inr(evalAssay.totalValue)}</strong></td></tr>
          <tr><td>Recalculated Max Eligible</td><td>${inr(cap.maxPrincipal)} (${cap.ltvSlab}% LTV)</td></tr>
          <tr><td>Your Sanctioned Loan</td><td>${inr(finalAmount)}</td></tr>
        </table>
      </section>

      <section class="card">
        <h3>Assay Certificate Fingerprint (SHA-256)</h3>
        <div class="hash-box">${state.branchAssay.certHash || "Computing SHA-256..."}</div>
        <div class="field-row" style="margin-top:8px;">
          <button type="button" class="btn-secondary" id="btn-verify-cert">Verify</button>
          <button type="button" class="btn-gold" id="btn-reissue-cert">Re-issue Fingerprint</button>
        </div>
        ${verifyBanner}
      </section>

      <div class="actions-stack">
        <button type="button" class="btn-primary" id="btn-branch-next">${t("confirmAssay")}</button>
      </div>
    `;
  }

  function renderEsign() {
    const evalAssay = getCurrentGoldEval(true);
    const cap = RULES.computeMaxPrincipal({ valueV: evalAssay.totalValue, annualRate: CFG.annualInterestRate, months: state.loanRequest.months, mode: state.loanRequest.mode });
    const finalP = Math.min(state.loanRequest.amount, cap.maxPrincipal);
    const quote = RULES.computeLoanQuote({ principal: finalP, annualRate: CFG.annualInterestRate, months: state.loanRequest.months, feeRate: CFG.processingFeeRate, mode: state.loanRequest.mode });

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
          <input id="inp-esign-otp" type="text" maxlength="6" value="${state.esignOtp}" />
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
          <div class="field-group"><label for="inp-ifsc">IFSC Code</label><input id="inp-ifsc" type="text" maxlength="11" value="${state.ifsc}" /></div>
          <div class="field-group" style="justify-content:flex-end;"><button type="button" class="btn-secondary" id="btn-ifsc-lookup">Lookup IFSC</button></div>
        </div>
        <div class="info-grid">
          <div class="info-box"><div class="info-label">Bank</div><div class="info-value">${state.bankName}</div></div>
          <div class="info-box"><div class="info-label">Branch</div><div class="info-value">${state.bankBranch}</div></div>
        </div>
        <div class="field-group"><label for="inp-acct">Sample Account Number</label><input id="inp-acct" type="text" value="${state.accountNumber}" /></div>
        <div class="field-group"><label for="inp-upi">Linked UPI ID</label><input id="inp-upi" type="text" value="${state.upiId}" /></div>
        <div id="bank-err">${state.ifscError ? `<div class="error-box" style="margin-top:8px;">${state.ifscError}</div>` : ""}</div>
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
    const quote = RULES.computeLoanQuote({ principal: finalP, annualRate: CFG.annualInterestRate, months: state.loanRequest.months, feeRate: CFG.processingFeeRate, mode: state.loanRequest.mode });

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
          <p class="muted">Sent to <strong>${state.upiId}</strong> (${state.bankName})</p>
        </div>
        <table class="kv-table">
          <tr><td>UPI Reference (UTR)</td><td>${state.payout.utr}</td></tr>
          <tr><td>Sanctioned Principal</td><td>${inr(quote.principal)}</td></tr>
          <tr><td>Processing Fee Deducted</td><td>${inr(quote.fee)}</td></tr>
          <tr><td>Timestamp</td><td>${state.payout.disbursedAt}</td></tr>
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
    const quote = RULES.computeLoanQuote({ principal: finalP, annualRate: CFG.annualInterestRate, months: state.loanRequest.months, feeRate: CFG.processingFeeRate, mode: state.loanRequest.mode });
    const currentLtv = evalAssay.totalValue > 0 ? ((quote.totalRepayable / evalAssay.totalValue) * 100).toFixed(1) : "0.0";

    const statusBanner = state.loanClosed
      ? `<div class="success-box">
           <strong>Gold ready for collection!</strong><br/>
           Full repayment received. Collect your assayed gold at ${state.branchSlot.branch} today (max 7 working days; Rs 5,000/day lender delay compensation).
         </div>`
      : `<div class="compliance-box">
           <strong>LTV Monitoring Active:</strong> Current LTV is ${currentLtv}% (within ${cap.ltvSlab}% slab).
         </div>`;

    return `
      <section class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <h2>${stepTitle("myloan")}</h2>
          <span class="badge ${state.loanClosed ? "badge-live" : ""}">${state.loanClosed ? "Closed" : "Active"}</span>
        </div>
        <div class="info-grid">
          <div class="info-box"><div class="info-label">Outstanding</div><div class="info-value">${state.loanClosed ? "Rs 0" : inr(quote.totalRepayable)}</div></div>
          <div class="info-box"><div class="info-label">Due Date</div><div class="info-value">2027-12-16</div></div>
          <div class="info-box"><div class="info-label">Current LTV</div><div class="info-value">${state.loanClosed ? "0%" : currentLtv + "%"}</div></div>
          <div class="info-box"><div class="info-label">Gold Value</div><div class="info-value">${inr(evalAssay.totalValue)}</div></div>
        </div>
      </section>
      ${statusBanner}
      <div class="actions-stack">
        ${
          state.loanClosed
            ? `<button type="button" class="btn-primary" id="btn-myloan-restart">${t("startNew")}</button>`
            : `<button type="button" class="btn-primary" id="btn-repay-loan">${t("repayLoan")} (${inr(quote.totalRepayable)})</button>`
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
          <input id="inp-chk-coins" type="number" min="1" max="200" value="${state.checkerCoinGrams}" />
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
            ${funds.map((f) => `<option value="${f.schemeCode}" ${String(f.schemeCode) === selectedCode ? "selected" : ""}>${f.schemeName}</option>`).join("")}
          </select>
        </div>
        ${
          navInfo
            ? `<div class="info-grid">
                 <div class="info-box"><div class="info-label">Latest NAV</div><div class="info-value">Rs ${navInfo.nav}</div></div>
                 <div class="info-box"><div class="info-label">NAV Date</div><div class="info-value">${navInfo.date}</div></div>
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

  function renderLenderView() {
    const drop = state.lenderDropPct;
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

    const grossNpaPct = ((npaBook / totalBook) * 100).toFixed(2);

    return `
      <section class="card">
        <span class="badge badge-sim">Lender Portfolio (Sample Data)</span>
        <h2 style="margin-top:6px;">Gold Price Stress &amp; LTV Monitor</h2>
        <div class="field-group">
          <div style="display:flex;justify-content:space-between;">
            <label for="rng-drop">Gold price falls</label>
            <strong>-${drop}%</strong>
          </div>
          <input id="rng-drop" type="range" min="0" max="25" step="1" value="${drop}" />
        </div>
        <div class="info-grid">
          <div class="info-box"><div class="info-label">Portfolio (12 Loans)</div><div class="info-value">${inr(totalBook)}</div></div>
          <div class="info-box"><div class="info-label">LTV Breaches</div><div class="info-value">${breachCount} / 12</div></div>
        </div>
      </section>

      <section class="card">
        <h3>Credit-Risk Panel</h3>
        <div class="info-grid">
          <div class="info-box"><div class="info-label">Gross NPA % (90+ DPD)</div><div class="info-value">${grossNpaPct}%</div></div>
          <div class="info-box"><div class="info-label">0 DPD / Current</div><div class="info-value">${buckets.d0} loans</div></div>
          <div class="info-box"><div class="info-label">1–30 DPD</div><div class="info-value">${buckets.d30} loans</div></div>
          <div class="info-box"><div class="info-label">31–90 / 90+ DPD</div><div class="info-value">${buckets.d90} / ${buckets.d90plus} loans</div></div>
        </div>
      </section>

      <section class="card">
        <h3>Loan Book (12 Sample Accounts)</h3>
        <div class="lender-list">${rowsHtml}</div>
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
          Covers Welcome, Mobile OTP, Simulated e-KYC/PAN, Live PIN Address, Granular Consent, Collateral Entry, Live IBJA Valuation, Offer &amp; APR, Key Fact Statement, Branch Slot, Simulated Assaying (with SHA-256 certificate), OTP e-Sign, Live IFSC Bank Verification, UPI Payout, and My Loan closure.
        </p>
        <p class="muted" style="margin-top:6px;">
          References: <a href="https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12859" target="_blank" rel="noopener">RBI Gold &amp; Silver Collateral Directions, 2025 (RBI/2025-26/47)</a> ·
          <a href="https://ibjarates.com/" target="_blank" rel="noopener">IBJA Daily Closing Rates</a>.
        </p>
      </section>

      <section class="card">
        <h3>What Is Simulated</h3>
        <p class="muted" style="margin-top:6px;">
          OTP verification (123456), Aadhaar/DigiLocker e-KYC, PAN check, Account Aggregator consent artefacts, branch assaying counter, Aadhaar OTP e-Sign, and NPCI UPI settlement are simulated. Live APIs used: India Post PIN, Razorpay IFSC, Gold-API XAU, Frankfurter USD/INR, and MFAPI Gold ETF NAVs.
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

  // ---- Render & Bind ----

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
    mainEl.innerHTML = `<div class="screen-enter" style="display:flex;flex-direction:column;gap:12px;flex:1;">${renderBehindTheScreen(step.id)}${screenHtml}</div>`;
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
      state.lenderDropPct = Number(e.target.value);
      saveState();
      render();
    };
  }

  function bindStepEvents(stepId) {
    if (stepId === "welcome") {
      document.getElementById("btn-try-sample").onclick = () => {
        const keepLang = state.lang;
        state = createDefaultState();
        state.lang = keepLang;
        state.consents = { kyc: true, appraisal: true, payout: true };
        state.ownershipDeclared = true;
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
          saveState();
          render();
        };
      });
      mainEl.querySelectorAll(".inp-purity").forEach((el) => {
        el.onchange = (e) => {
          state.goldItems[Number(e.target.dataset.idx)].purity = e.target.value;
          saveState();
          render();
        };
      });
      mainEl.querySelectorAll(".inp-name").forEach((el) => {
        el.oninput = (e) => {
          state.goldItems[Number(e.target.dataset.idx)].name = e.target.value;
          saveState();
        };
      });
      mainEl.querySelectorAll(".inp-gross").forEach((el) => {
        el.onchange = (e) => {
          const val = Number(e.target.value);
          state.goldItems[Number(e.target.dataset.idx)].grossGrams = Number.isFinite(val) ? val : 0;
          saveState();
          render();
        };
      });
      mainEl.querySelectorAll(".inp-stone").forEach((el) => {
        el.onchange = (e) => {
          const val = Number(e.target.value);
          state.goldItems[Number(e.target.dataset.idx)].stoneGrams = Number.isFinite(val) ? val : -1;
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
            saveState();
            render();
          };
          reader.readAsDataURL(file);
        };
      });
      mainEl.querySelectorAll("[data-remove]").forEach((el) => {
        el.onclick = (e) => {
          state.goldItems.splice(Number(e.target.dataset.remove), 1);
          saveState();
          render();
        };
      });
      document.getElementById("btn-add-item").onclick = () => {
        state.goldItems.push({ id: "item-" + Date.now(), name: "Gold Ring", category: "jewellery", purity: "916", grossGrams: 4.0, stoneGrams: 0, photoDataUrl: "" });
        saveState();
        render();
      };
      document.getElementById("btn-gold-next").onclick = () => navigateTo("estimate");
    } else if (stepId === "estimate") {
      document.getElementById("btn-estimate-next").onclick = () => navigateTo("offer");
    } else if (stepId === "offer") {
      document.getElementById("btn-mode-bullet").onclick = () => { state.loanRequest.mode = "bullet"; saveState(); render(); };
      document.getElementById("btn-mode-emi").onclick = () => { state.loanRequest.mode = "emi"; saveState(); render(); };
      document.getElementById("rng-amount").oninput = (e) => { state.loanRequest.amount = Number(e.target.value); saveState(); render(); };
      document.getElementById("sel-tenure").onchange = (e) => { state.loanRequest.months = Number(e.target.value); saveState(); render(); };
      const incEl = document.getElementById("inp-income");
      if (incEl) incEl.onchange = (e) => { state.loanRequest.monthlyIncome = Number(e.target.value) || 0; saveState(); };
      document.getElementById("btn-offer-next").onclick = () => navigateTo("kfs");
    } else if (stepId === "kfs") {
      document.getElementById("chk-ownership").onchange = (e) => {
        state.ownershipDeclared = e.target.checked;
        saveState();
        document.getElementById("btn-kfs-next").disabled = !state.ownershipDeclared;
      };
      document.getElementById("btn-kfs-next").onclick = () => navigateTo("slot");
    } else if (stepId === "slot") {
      document.getElementById("sel-branch").onchange = (e) => { state.branchSlot.branch = e.target.value; saveState(); render(); };
      document.getElementById("inp-slot-date").onchange = (e) => { state.branchSlot.date = e.target.value; saveState(); render(); };
      document.getElementById("sel-slot-time").onchange = (e) => { state.branchSlot.time = e.target.value; saveState(); render(); };
      document.getElementById("btn-slot-next").onclick = () => navigateTo("branch");
    } else if (stepId === "branch") {
      document.getElementById("inp-assay-ded").onchange = (e) => {
        state.branchAssay.items[0].stoneGrams = Math.max(0, Number(e.target.value) || 0);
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
        saveState();
        navigateTo("payout");
      };
    } else if (stepId === "payout") {
      document.getElementById("btn-payout-next").onclick = () => navigateTo("myloan");
    } else if (stepId === "myloan") {
      const repayBtn = document.getElementById("btn-repay-loan");
      if (repayBtn) repayBtn.onclick = () => { state.loanClosed = true; saveState(); render(); };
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
    const idx = getStepIndex(state.currentStepId);
    if (idx > 0) navigateTo(STEPS[idx - 1].id);
  });

  restartBtn.addEventListener("click", restartApp);
  window.addEventListener("hashchange", syncFromHash);

  syncFromHash();
})();
