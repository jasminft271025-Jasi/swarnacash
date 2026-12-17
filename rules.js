/* SwarnaCash — Pure RBI 2025 Gold Loan Rules Engine (No DOM / No I/O) */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.SwarnaRules = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const MIN_LOAN_AMOUNT = 10000;

  function addMonthsIso(isoDate, monthsToAdd) {
    const parts = String(isoDate || "2026-12-17").split("-").map(Number);
    const y = parts[0] || 2026;
    const m = (parts[1] || 12) - 1;
    const d = parts[2] || 17;
    const targetMonth = m + monthsToAdd;
    const targetDate = new Date(Date.UTC(y, targetMonth, 1));
    const lastDay = new Date(Date.UTC(targetDate.getUTCFullYear(), targetDate.getUTCMonth() + 1, 0)).getUTCDate();
    targetDate.setUTCDate(Math.min(d, lastDay));
    return targetDate.toISOString().slice(0, 10);
  }

  function getValuationRate(purity, prevDayRates, avg30Rates) {
    const key = String(purity);
    const prev = Number(prevDayRates[key] || 0);
    const avg = Number(avg30Rates[key] || 0);
    if (prev <= 0) return avg;
    if (avg <= 0) return prev;
    return Math.min(prev, avg);
  }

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

  function computeMaxPrincipal({ valueV, annualRate, months, mode }) {
    const M = computeMaxRepayable(valueV);
    const m = Math.max(1, Math.min(12, Number(months) || 12));
    const r = Math.max(0, Number(annualRate) || 0);

    const maxPrincipal = mode === "emi"
      ? Math.floor(M)
      : Math.floor(M / (1 + r * (m / 12)));

    return {
      maxRepayable: M,
      maxPrincipal,
      ltvSlab: getLtvSlabPercent(M),
      belowMinimum: maxPrincipal < MIN_LOAN_AMOUNT
    };
  }

  function buildRepaymentSchedule({ principal, annualRate, months, mode, startDate }) {
    const P = Math.max(0, Math.floor(Number(principal) || 0));
    const m = Math.max(1, Math.min(12, Number(months) || 12));
    const r = Math.max(0, Number(annualRate) || 0);
    const baseDate = startDate || "2026-12-17";
    const schedule = [];

    if (mode === "emi") {
      const monthlyRate = r / 12;
      const baseEmi = monthlyRate === 0
        ? Math.round(P / m)
        : Math.round((P * monthlyRate * Math.pow(1 + monthlyRate, m)) / (Math.pow(1 + monthlyRate, m) - 1));

      let opening = P;
      for (let k = 1; k <= m; k++) {
        const interest = Math.round(opening * monthlyRate);
        const principalPaid = k === m ? opening : Math.min(opening, baseEmi - interest);
        const emi = principalPaid + interest;
        const closing = Math.max(0, opening - principalPaid);
        schedule.push({
          installment: k,
          dueDate: addMonthsIso(baseDate, k),
          opening,
          principalPaid,
          interest,
          emi,
          closing
        });
        opening = closing;
      }
      return schedule;
    }

    const bulletInterest = Math.round(P * r * (m / 12));
    schedule.push({
      installment: 1,
      dueDate: addMonthsIso(baseDate, m),
      opening: P,
      principalPaid: P,
      interest: bulletInterest,
      emi: P + bulletInterest,
      closing: 0
    });
    return schedule;
  }

  /**
   * Solve for monthly rate r where (principal - fee) = PV of all scheduled payments,
   * then return APR = r * 12 * 100.
   */
  function solveAprPercent({ netDisbursal, schedule, mode, months }) {
    if (netDisbursal <= 0 || !schedule || schedule.length === 0) return 0;

    if (mode !== "emi") {
      const total = schedule[0].emi;
      if (total <= netDisbursal) return 0;
      const monthlyR = Math.pow(total / netDisbursal, 1 / months) - 1;
      return Number((monthlyR * 12 * 100).toFixed(2));
    }

    let lo = 0;
    let hi = 1;
    for (let iter = 0; iter < 60; iter++) {
      const mid = (lo + hi) / 2;
      let pv = 0;
      for (let k = 0; k < schedule.length; k++) {
        pv += schedule[k].emi / Math.pow(1 + mid, k + 1);
      }
      if (pv > netDisbursal) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    return Number((((lo + hi) / 2) * 12 * 100).toFixed(2));
  }

  function computeLoanQuote({ principal, annualRate, months, feeRate, mode, startDate }) {
    const P = Math.max(0, Math.floor(Number(principal) || 0));
    const m = Math.max(1, Math.min(12, Number(months) || 12));
    const r = Math.max(0, Number(annualRate) || 0);
    const f = Math.max(0, Number(feeRate) || 0);

    const fee = Math.round(P * f);
    const netDisbursal = Math.max(0, P - fee);
    const schedule = buildRepaymentSchedule({
      principal: P,
      annualRate: r,
      months: m,
      mode,
      startDate
    });

    const totalRepayable = schedule.reduce((acc, row) => acc + row.emi, 0);
    const interest = Math.max(0, totalRepayable - P);
    const monthlyEmi = mode === "emi" && schedule.length > 0 ? schedule[0].emi : 0;
    const apr = solveAprPercent({ netDisbursal, schedule, mode, months: m });

    return {
      principal: P,
      months: m,
      mode,
      interest,
      fee,
      totalRepayable,
      monthlyEmi,
      apr,
      netDisbursal,
      schedule,
      requiresRepaymentCapacity: totalRepayable > 250000
    };
  }

  function checkRepaymentCapacity({ totalRepayable, monthlyEmi, months, mode, monthlyIncome }) {
    if (totalRepayable <= 250000) {
      return { required: false, passed: true, monthlyBurden: 0, maxAllowed: Infinity };
    }
    const income = Math.max(0, Number(monthlyIncome) || 0);
    const monthlyBurden = mode === "emi" ? monthlyEmi : Math.round(totalRepayable / Math.max(1, months));
    const maxAllowed = Math.floor(income * 0.5);
    return {
      required: true,
      passed: income > 0 && monthlyBurden <= maxAllowed,
      monthlyBurden,
      maxAllowed
    };
  }

  function computeEarlyClosure({ outstandingPrincipal, annualRate, daysElapsed }) {
    const outP = Math.max(0, Math.round(Number(outstandingPrincipal) || 0));
    const days = Math.max(0, Number(daysElapsed) || 0);
    const interestToDate = Math.round(outP * (Number(annualRate) || 0) * (days / 365));
    return {
      outstandingPrincipal: outP,
      interestToDate,
      foreclosureCharge: 0,
      totalPayable: outP + interestToDate
    };
  }

  return {
    MIN_LOAN_AMOUNT,
    addMonthsIso,
    getValuationRate,
    evaluateGoldItems,
    computeMaxRepayable,
    getLtvSlabPercent,
    computeMaxPrincipal,
    buildRepaymentSchedule,
    computeLoanQuote,
    checkRepaymentCapacity,
    computeEarlyClosure
  };
});
