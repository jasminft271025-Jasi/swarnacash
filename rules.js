/* SwarnaCash — Pure RBI 2025 Gold Loan Rules Engine (No DOM / No I/O) */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.SwarnaRules = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  /**
   * RBI Rule 2: Valuation rate is the lower of previous day's closing rate
   * and 30-day average closing rate for that purity.
   */
  function getValuationRate(purity, prevDayRates, avg30Rates) {
    const key = String(purity);
    const prev = Number(prevDayRates[key] || 0);
    const avg = Number(avg30Rates[key] || 0);
    if (prev <= 0) return avg;
    if (avg <= 0) return prev;
    return Math.min(prev, avg);
  }

  /**
   * RBI Rule 2 & 6: Compute net weight (gold content only) and total value V.
   */
  function evaluateGoldItems(items, prevDayRates, avg30Rates) {
    let totalValue = 0;
    let ornamentGrams = 0;
    let coinGrams = 0;

    const evaluated = (items || []).map((item) => {
      const gross = Math.max(0, Number(item.grossGrams) || 0);
      const stone = Math.min(gross, Math.max(0, Number(item.stoneGrams) || 0));
      const net = Number((gross - stone).toFixed(3));
      const purity = item.category === "coin" ? "999" : String(item.purity || "916");
      const ratePerGram = getValuationRate(purity, prevDayRates, avg30Rates);
      const value = Math.floor(net * ratePerGram);

      if (item.category === "coin") {
        coinGrams += net;
      } else {
        ornamentGrams += net;
      }
      totalValue += value;

      return {
        ...item,
        purity,
        grossGrams: gross,
        stoneGrams: stone,
        netGrams: net,
        ratePerGram,
        value
      };
    });

    return {
      items: evaluated,
      totalValue,
      ornamentGrams: Number(ornamentGrams.toFixed(3)),
      coinGrams: Number(coinGrams.toFixed(3)),
      exceedsOrnamentCap: ornamentGrams > 1000,
      exceedsCoinCap: coinGrams > 50
    };
  }

  /**
   * RBI Rule 3 & 4:
   * Max total repayable M = the largest of:
   * - min(250000, 0.85 * V)
   * - min(500000, 0.80 * V) only if 0.80 * V > 250000
   * - 0.75 * V only if 0.75 * V > 500000
   */
  function computeMaxRepayable(valueV) {
    const V = Math.max(0, Number(valueV) || 0);
    const candidates = [Math.min(250000, 0.85 * V)];
    if (0.8 * V > 250000) {
      candidates.push(Math.min(500000, 0.8 * V));
    }
    if (0.75 * V > 500000) {
      candidates.push(0.75 * V);
    }
    return Math.floor(Math.max(...candidates));
  }

  function getLtvSlabPercent(maxRepayableM) {
    if (maxRepayableM <= 250000) return 85;
    if (maxRepayableM <= 500000) return 80;
    return 75;
  }

  /**
   * Bullet: max principal = M / (1 + annualRate * months / 12)
   * EMI:    max principal = M
   * Rounded down to the rupee.
   */
  function computeMaxPrincipal({ valueV, annualRate, months, mode }) {
    const M = computeMaxRepayable(valueV);
    const m = Math.max(1, Math.min(12, Number(months) || 12));
    const r = Math.max(0, Number(annualRate) || 0);

    if (mode === "emi") {
      return {
        maxRepayable: M,
        maxPrincipal: Math.floor(M),
        ltvSlab: getLtvSlabPercent(M)
      };
    }

    const rawPrincipal = M / (1 + r * (m / 12));
    return {
      maxRepayable: M,
      maxPrincipal: Math.floor(rawPrincipal),
      ltvSlab: getLtvSlabPercent(M)
    };
  }

  /**
   * Compute interest, fee, total repayable, monthly EMI (if EMI), and APR.
   */
  function computeLoanQuote({ principal, annualRate, months, feeRate, mode }) {
    const P = Math.max(0, Math.floor(Number(principal) || 0));
    const m = Math.max(1, Math.min(12, Number(months) || 12));
    const r = Math.max(0, Number(annualRate) || 0);
    const f = Math.max(0, Number(feeRate) || 0);

    const fee = Math.round(P * f);
    let interest = 0;
    let monthlyEmi = 0;

    if (mode === "emi") {
      const monthlyRate = r / 12;
      if (monthlyRate === 0) {
        monthlyEmi = Math.round(P / m);
      } else {
        const factor = Math.pow(1 + monthlyRate, m);
        monthlyEmi = Math.round((P * monthlyRate * factor) / (factor - 1));
      }
      const totalPaid = monthlyEmi * m;
      interest = Math.max(0, totalPaid - P);
    } else {
      interest = Math.round(P * r * (m / 12));
    }

    const totalRepayable = P + interest;
    // Simple annualized APR approximation: ((interest + fee) / P) * (12 / m)
    const apr = P > 0 ? Number((((interest + fee) / P) * (12 / m) * 100).toFixed(2)) : 0;

    return {
      principal: P,
      months: m,
      mode,
      interest,
      fee,
      totalRepayable,
      monthlyEmi,
      apr,
      netDisbursal: Math.max(0, P - fee),
      requiresRepaymentCapacity: totalRepayable > 250000
    };
  }

  return {
    getValuationRate,
    evaluateGoldItems,
    computeMaxRepayable,
    getLtvSlabPercent,
    computeMaxPrincipal,
    computeLoanQuote
  };
});
