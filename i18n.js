/* SwarnaCash — Phase 3: Tamil/English Labels, SVG Icons, Behind-the-Screen & Lender Data */
window.SWARNACASH_META = {
  i18n: {
    en: {
      tabCustomer: "Customer",
      tabLender: "Lender View",
      tabAbout: "About",
      back: "Back",
      restart: "Restart",
      behindBtn: "Behind the Screen",
      checkerBtn: "Can I Pledge This?",
      trySampleBtn: "Try with Sample Data",
      startApp: "Start Loan Application",
      verifyContinue: "Verify & Continue",
      completeKyc: "Complete Simulated e-KYC",
      continueConsent: "Continue to Consent",
      agreeContinue: "Agree & Continue",
      seeEstimate: "See Live Estimate",
      configureOffer: "Configure Your Offer",
      reviewKfs: "Review Key Fact Statement",
      bookBranch: "Book Branch Visit",
      proceedBranch: "Proceed to Branch Counter (Sim)",
      confirmAssay: "Confirm Assay & e-Sign",
      signAccept: "Sign & Accept Agreement",
      disburseUpi: "Disburse via UPI",
      goMyLoan: "Go to My Loan",
      repayLoan: "Repay Full Loan",
      startNew: "Start New Application",
      stepTitles: {
        welcome: "SwarnaCash",
        mobile: "Mobile & Demo OTP",
        kyc: "Simulated e-KYC & PAN",
        address: "Residential Address",
        consent: "Purpose-Specific Consent",
        gold: "Your Gold Collateral",
        estimate: "Live Gold Estimate",
        offer: "Customize Your Offer",
        kfs: "Key Fact Statement",
        slot: "Book Branch Visit",
        branch: "At the Branch (Simulation)",
        esign: "Accept with OTP e-Sign",
        bank: "Own Bank Account",
        payout: "UPI Payout Confirmation",
        myloan: "My Gold Loan"
      }
    },
    ta: {
      tabCustomer: "வாடிக்கையாளர்",
      tabLender: "கடன் வழங்குநர்",
      tabAbout: "விபரம்",
      back: "பின்",
      restart: "மீண்டும்",
      behindBtn: "திரைக்குப் பின்னால்",
      checkerBtn: "இதை அடகு வைக்கலாமா?",
      trySampleBtn: "மாதிரி தரவுடன் தொடங்கு",
      startApp: "கடன் விண்ணப்பத்தைத் தொடங்கு",
      verifyContinue: "சரிபார்த்து தொடரவும்",
      completeKyc: "மாதிரி e-KYC முடிக்கவும்",
      continueConsent: "ஒப்புதலுக்குச் செல்லவும்",
      agreeContinue: "சம்மதித்து தொடரவும்",
      seeEstimate: "மதிப்பீட்டைப் பார்க்கவும்",
      configureOffer: "கடன் சலுகையைத் தேர்ந்தெடுக்கவும்",
      reviewKfs: "முக்கிய விவர அறிக்கை (KFS)",
      bookBranch: "கிளை நேரத்தைப் பதிவு செய்க",
      proceedBranch: "கிளை கவுண்டருக்குச் செல்லவும்",
      confirmAssay: "தரச் சான்றிதழை உறுதி செய்க",
      signAccept: "OTP மூலம் ஒப்பந்தத்தில் கையொப்பமிடுக",
      disburseUpi: "UPI மூலம் பணம் பெறுக",
      goMyLoan: "என் கடன் விவரம்",
      repayLoan: "முழு கடனையும் செலுத்துக",
      startNew: "புதிய விண்ணப்பம் தொடங்கு",
      stepTitles: {
        welcome: "ஸ்வர்ணகேஷ் (SwarnaCash)",
        mobile: "மொபைல் எண் & OTP",
        kyc: "மாதிரி ஆதார் & PAN",
        address: "குடியிருப்பு முகவரி",
        consent: "தனிப்பட்ட ஒப்புதல்",
        gold: "உங்கள் தங்க நகைகள்",
        estimate: "நேரடி தங்க மதிப்பீடு",
        offer: "உங்கள் கடன் சலுகை",
        kfs: "முக்கிய விவர அறிக்கை",
        slot: "கிளை வருகைப் பதிவு",
        branch: "கிளையில் பரிசோதனை (மாதிரி)",
        esign: "OTP மின்-கையொப்பம்",
        bank: "சொந்த வங்கிக் கணக்கு",
        payout: "UPI பணப் பரிமாற்றம்",
        myloan: "என் தங்கக் கடன்"
      }
    }
  },

  behind: {
    welcome: {
      team: "Product",
      system: "Mobile Web Shell (Simulated)",
      rule: "RBI Gold Loan Directions 2025 — Transparent upfront eligibility & zero hidden fees.",
      risk: "User drops off if terms or branch requirement are unclear."
    },
    mobile: {
      team: "KYC & Onboarding",
      system: "SMS OTP Gateway (Simulated)",
      rule: "Digital Lending Guidelines — Authenticated borrower session before data collection.",
      risk: "OTP delivery delay or SIM-swap fraud; mitigated via rate limits."
    },
    kyc: {
      team: "KYC & Compliance",
      system: "Aadhaar e-KYC, DigiLocker & PAN NSDL (Simulated)",
      rule: "RBI KYC Master Direction — Verify borrower identity without storing raw Aadhaar.",
      risk: "Name mismatch between PAN and Aadhaar; requires manual review fallback."
    },
    address: {
      team: "KYC & Operations",
      system: "India Post PIN API (Live) + ULI-style Address Check (Simulated)",
      rule: "Current address verification for statutory notices and gold-release correspondence.",
      risk: "API timeout or PIN mismatch; solved with 4s timeout + local fallback."
    },
    consent: {
      team: "Product & Legal",
      system: "Account Aggregator / Consent Artefact Manager (Simulated)",
      rule: "DPDP Act & RBI Digital Lending — Granular, revocable, purpose-specific consent.",
      risk: "Bundled consent invalidates compliance; each purpose has its own tick."
    },
    gold: {
      team: "Product & Risk",
      system: "On-Device Collateral Estimator (Local Only)",
      rule: "RBI Rules 1, 2 & 6 — Jewellery/coins only (no bullion/ETFs); 1 kg ornament & 50 g coin caps.",
      risk: "Overstated purity or hidden stone weight; corrected at branch assaying."
    },
    estimate: {
      team: "Risk & Treasury",
      system: "IBJA Closing Rates + Gold Spot / FX Reference (Live + Saved Fallback)",
      rule: "RBI Rule 2 & 3 — Lower of previous day or 30-day average IBJA rate; 85%/80%/75% LTV slabs.",
      risk: "Stale rates during market volatility; mitigated by daily IBJA sync."
    },
    offer: {
      team: "Risk & Pricing",
      system: "ULI-style Credit & LTV Engine (Simulated)",
      rule: "RBI Rules 3, 4 & 5 — Bullet LTV includes maturity interest (max 12m); > Rs 2.5L needs repayment check.",
      risk: "LTV breach if bullet interest is omitted from LTV calculation."
    },
    kfs: {
      team: "Product & Compliance",
      system: "KFS & Ownership Registry (Simulated)",
      rule: "RBI Rule 9 & 11 — Upfront Key Fact Statement, cooling-off period, ownership declaration.",
      risk: "Undisclosed fees or missing ownership declaration invalidate enforceability."
    },
    slot: {
      team: "Operations",
      system: "Branch Appointment Scheduler (Simulated)",
      rule: "RBI Rule 7 — Borrower must be present at assaying; no doorstep gold pickup.",
      risk: "Branch crowding or assayer unavailability; slot pass manages queue."
    },
    branch: {
      team: "Operations & Risk",
      system: "Branch Assaying & SHA-256 Certificate Vault (Simulated + Web Crypto)",
      rule: "RBI Rules 7 & 8 — Assaying in borrower presence; certificate with deductions & value.",
      risk: "Weight/purity dispute or post-issuance tampering; SHA-256 fingerprint detects edits."
    },
    esign: {
      team: "Legal & Onboarding",
      system: "Aadhaar OTP e-Sign Provider (Simulated)",
      rule: "IT Act & RBI Digital Lending — Explicit borrower execution of KFS & loan agreement.",
      risk: "Signer repudiation or OTP expiry; timestamped audit trail retained."
    },
    bank: {
      team: "Operations & Payments",
      system: "Razorpay IFSC API (Live) + Penny-Drop Own-Account Check (Simulated)",
      rule: "RBI Rule 9 — Disbursal strictly into the borrower's own verified bank account.",
      risk: "Third-party mule account; blocked by name-match + penny-drop."
    },
    payout: {
      team: "Payments & Treasury",
      system: "NPCI UPI / IMPS Switch (Simulated)",
      rule: "RBI Rule 9 — Instant credit to borrower's own account with UTR reference.",
      risk: "NPCI timeout or bank downtime; idempotent UTR prevents double payout."
    },
    myloan: {
      team: "Collections & Operations",
      system: "Loan Management & LTV Monitor (Simulated)",
      rule: "RBI Rules 3, 10 & 11 — Continuous LTV monitoring; gold release <= 7 working days (Rs 5,000/day penalty).",
      risk: "Gold price drop causing LTV breach, or branch delay in releasing pledged gold."
    }
  },

  samplePortfolio: [
    { id: "LN-101", borrower: "Lakshmi S.", amount: 100000, value: 195000, slab: 85, status: "Active", dpd: 0 },
    { id: "LN-102", borrower: "Kavitha R.", amount: 185000, value: 235000, slab: 85, status: "Active", dpd: 0 },
    { id: "LN-103", borrower: "Murugan K.", amount: 240000, value: 295000, slab: 85, status: "Watchlist", dpd: 12 },
    { id: "LN-104", borrower: "Anitha V.", amount: 310000, value: 405000, slab: 80, status: "Active", dpd: 0 },
    { id: "LN-105", borrower: "Suresh B.", amount: 380000, value: 490000, slab: 80, status: "Overdue", dpd: 45 },
    { id: "LN-106", borrower: "Meena P.", amount: 145000, value: 182000, slab: 85, status: "Active", dpd: 0 },
    { id: "LN-107", borrower: "Rajeshwari M.", amount: 460000, value: 585000, slab: 80, status: "Overdue", dpd: 68 },
    { id: "LN-108", borrower: "Karthik N.", amount: 540000, value: 735000, slab: 75, status: "Active", dpd: 0 },
    { id: "LN-109", borrower: "Priya D.", amount: 215000, value: 262000, slab: 85, status: "Watchlist", dpd: 18 },
    { id: "LN-110", borrower: "Selvam T.", amount: 590000, value: 790000, slab: 75, status: "Auction Notice", dpd: 105 },
    { id: "LN-111", borrower: "Deepa G.", amount: 125000, value: 165000, slab: 85, status: "Active", dpd: 0 },
    { id: "LN-112", borrower: "Vasantha L.", amount: 295000, value: 380000, slab: 80, status: "Active", dpd: 0 }
  ]
};
