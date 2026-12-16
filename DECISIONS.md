# Decisions Log — SwarnaCash

## Phase 1

1. **Pure Static Architecture (`index.html`, `styles.css`, `app.js`):**
   - Vanilla HTML5, CSS3, and ES6+ JavaScript with zero external dependencies or build steps.
2. **Hash Routing & Persistent State:**
   - `window.location.hash` routing + `localStorage` persistence so GitHub Pages works cleanly on refresh.
3. **Desktop Phone Frame + Mobile-First Viewport:**
   - Centred phone frame on desktop (`>= 520px`), full-screen on mobile.

## Phase 2

1. **IBJA Rates (`data/ibja.json`):**
   - Extracted live PM closing rates from `ibjarates.com` on `2026-12-16`. Original rates are in INR per 10 grams; converted to INR per gram by dividing by 10 (`999`: Rs 12,489.60/g, `916`: Rs 11,440.50/g, `750`: Rs 9,367.20/g).
   - Used all 30 previous trading days from IBJA's `HdnGold` historical series to compute the 30-day average (`daysUsedForAverage: 30`), and applied `min(previousDay, thirtyDayAverage)` per RBI Rule 2.
2. **Default Sample IFSC (`SBIN0000800`):**
   - `SBIN0RTKGB` returned 404 on `ifsc.razorpay.com`, so prefilled `SBIN0000800` (State Bank of India, Chennai Main) to match Lakshmi's Chennai location while supporting any valid IFSC lookup with a 4-second timeout and saved fallback.
3. **Pure Rules Engine (`rules.js`) & `tests.html`:**
   - Separated all RBI 2025 LTV slab, bullet/EMI principal cap, interest, fee, and APR calculations into pure functions in `rules.js` (zero DOM/network dependencies) and verified all 6 test cases in `tests.html`.
4. **Live/Sample Badges & Timeouts:**
   - Every external API (`gold-api.com`, `frankfurter.dev`, `postalpincode.in`, `ifsc.razorpay.com`, and `data/ibja.json`) uses `AbortController` with a 4-second timeout, falls back to saved sample values on failure, and displays a `Live` or `Sample` badge.
5. **On-Device Photo Storage:**
   - Gold item photos in Step 6 are read locally via `FileReader` and never uploaded anywhere.

## Phase 3

1. **Visual Design System:**
   - Adopted deep maroon (`#6B1D2F` / `#4A1220`), warm gold (`#C58B1C` / `#F5D076`), and off-white (`#FAF7F2`), paired with `Fraunces` (display) and `Plus Jakarta Sans` (body) fonts, `>= 44px` tap targets, Indian digit grouping (`en-IN`), gentle CSS transitions, and inline SVG icons only (no stock photos or emoji).
2. **Tamil Toggle & Behind the Screen:**
   - Added an `EN | தமிழ்` toggle in the header for headings, tabs, and primary buttons, plus a non-blocking `Behind the Screen` collapsible panel on all 15 steps showing acting team, simulated/live system, RBI rule, and failure mode.
3. **"Can I Pledge This?" Checker:**
   - Accessible from Welcome and Step 6; enforces RBI Rule 1 & 6 (Jewellery yes, Coins <= 50 g yes, Bullion no, Gold ETF/MF no) and integrates `api.mfapi.in` (`search?q=gold%20etf` + `{schemeCode}/latest`) with 4s timeout and saved fallback.
4. **Lender View & Credit Risk Panel:**
   - Added a separate `Lender View` tab with 12 sample loans, a `0–25%` gold price fall stress slider that recalculates LTVs and flags breaches/actions, plus overdue DPD buckets and Gross NPA %.
5. **Assay Certificate SHA-256 Trust:**
   - Uses Web Crypto (`crypto.subtle.digest("SHA-256")`) on Step 11 (`#/branch`) to fingerprint the Assay Certificate and verify integrity if any field is modified.
6. **About Page & Quantum Readiness:**
   - Added `About` tab summarizing the problem, customer, 15-step journey, RBI 2025 links, simulated components, and RBI's Q-SAFE report (9 December 2026) / SETU framework note.

## Phase 4

1. **Strict Input & Edge-Case Validation:**
   - Added explicit validation on Step 4 (6-digit PIN + non-empty address), Step 6 (non-empty item name, gross > 0, 0 <= stone < gross, 1 kg ornament cap, 50 g coin cap), and Step 13 (valid IFSC format, non-empty account, valid UPI ID).
2. **Welcome Screen Above-the-Fold & Quick Sample Mode:**
   - Reordered Welcome cards so Jasmin Jariwala, "Option 1: Lending App", the 2-line summary, and "Try with Sample Data" fit above the fold on a 390px phone without scrolling.
3. **Compliance & Prototype Labelling:**
   - Linked directly to `https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12859` (RBI/2025-26/47) and labelled the app "Student prototype. Fictional lender. No real loan or payment."
