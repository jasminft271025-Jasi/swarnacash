# SwarnaCash — Product & Compliance Specification

**Author / Student:** Jasmin Jariwala  
**Assignment:** Option 1: Fintech Lending App Prototype  
**Product Name:** SwarnaCash (fictional lender)  

---

## 1. Overview & Technical Constraints

- **Goal:** A small loan applied for on a phone, from opening the app to receiving money by UPI:
  `welcome → sign-up → simulated identity check → consent → offer → accept → money received`
  (One customer type, one loan.)
- **First Screen:** Shows **Jasmin Jariwala**, **"Option 1: Lending App"**, and 1–2 lines explaining what the app does.
- **Target Device:** Must work smoothly on a mobile phone; evaluator only opens the live link.
- **Tech Stack:** Plain HTML, CSS, and JavaScript only. No frameworks, no build step, no backend, no API keys. All asset paths must be relative so the app runs cleanly on GitHub Pages.
- **Data Privacy:** Never collect real Aadhaar, PAN, or bank account data. Prefill sample/simulated data.
- **App Shell Requirements:**
  - Mobile-first layout with a centred phone frame on desktop viewports.
  - Hash-based routing (`#/step-id`).
  - Progress bar reflecting current step in the journey.
  - Working Back button (both in-app and browser history).
  - Persistent state surviving page refresh (`localStorage`).
  - Restart button to reset state and return to the Welcome screen.

---

## 2. Product Definition

- **Lender:** SwarnaCash (a fictional regulated gold-loan lender)
- **Target Customer:** Lakshmi, 38, a tailor in Chennai who needs **Rs 1,00,000** for her daughter's college fees and owns gold jewellery.
- **Problem:** Informal lenders value gold opaquely and charge heavily; traditional branch gold loans mean paper forms, long waiting times, and unclear deductions.
- **Promise:** See your eligible amount before leaving home; apply on your phone; one short branch visit to test and hand over the gold; no paper.
- **Product:** Consumption loan against gold jewellery, up to **12 months** tenure, **Bullet** or **EMI** repayment options.

---

## 3. Compliance Rules (RBI Lending Against Gold and Silver Collateral Directions, 2025)

Treat all 11 rules below as fixed:

1. **Eligible Collateral:** Gold jewellery, ornaments, and coins only. **NOT** bullion, Gold ETFs, or gold mutual funds.
2. **Valuation Basis:** Value = lower of (previous day's closing rate, 30-day average closing rate) for that purity, as published by IBJA or a SEBI-regulated exchange. Gold content only: no stones, wax, or alloy.
3. **Max LTV (Loan-to-Value):** By total consumption loan per borrower:
   - Up to Rs 2.5 lakh: **85%**
   - Above Rs 2.5 lakh to Rs 5 lakh: **80%**
   - Above Rs 5 lakh: **75%**
   - Maintained throughout the whole tenure.
4. **Bullet Loans:** LTV and slab use the **total repayable at maturity**. Maximum tenure: **12 months**.
5. **Repayment-Capacity Assessment:** Required for loans **above Rs 2.5 lakh**.
6. **Collateral Weight Caps (Per Borrower):** Ornaments up to **1 kg**, coins up to **50 g**.
7. **Assaying & Custody:** Borrower must be present at assaying. Gold is handled and stored **only in the lender's branch** by its employees—**no doorstep pickup**.
8. **Assay Certificate:** Includes image, purity, gross weight, net weight, deductions, and value; a copy is provided to the borrower.
9. **Key Fact Statement & Disbursement:** Key Fact Statement (KFS) with every charge disclosed upfront. Money disbursed **only into the borrower's own bank account** (or UPI linked to own account). Ownership declaration required.
10. **Gold Release & Delay Compensation:** Gold released the same day, and at most **7 working days** after full repayment; **Rs 5,000 per day** compensation for lender's delay.
11. **Default & Auction Protections:** Notice before auction. Reserve price at least **90%** of current value (**85%** after two failed auctions). Any surplus refunded within **7 working days**.

---

## 4. Application Flow (Phases)

1. **Welcome (`#/welcome`)** — Student attribution (Jasmin Jariwala), "Option 1: Lending App", 1–2 line summary, SwarnaCash promise, and "Get Started" CTA.
2. **Sign-Up (`#/signup`)** — Phone number & basic profile (prefilled sample data for Lakshmi, 38, Tailor, Chennai).
3. **Simulated Identity Check (`#/kyc`)** — Simulated Aadhaar/PAN/Bank verification + Ownership Declaration (no real data collected).
4. **Consent (`#/consent`)** — RBI-compliant consent, Key Fact Statement (KFS) preview, and branch-visit / assaying rules acknowledgment.
5. **Offer (`#/offer`)** — Gold jewellery estimator / assay details, IBJA rate comparison, LTV calculation (85% slab for Rs 1,00,000), Bullet vs. EMI choice up to 12 months.
6. **Accept (`#/accept`)** — Review final KFS, Assay Certificate summary, and digitally accept the loan agreement.
7. **Money Received (`#/disbursed`)** — Confirmation of Rs 1,00,000 credited via UPI to Lakshmi's own bank account, with gold release & custody commitments.
