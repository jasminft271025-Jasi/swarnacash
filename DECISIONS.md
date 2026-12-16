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
