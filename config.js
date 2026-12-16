/* SwarnaCash — Configuration & Saved Fallbacks */
window.SWARNACASH_CONFIG = {
  annualInterestRate: 0.12, // 12% p.a. illustrative
  processingFeeRate: 0.005, // 0.5% upfront fee
  maxTenureMonths: 12,
  ornamentCapGrams: 1000, // 1 kg per borrower
  coinCapGrams: 50, // 50 g per borrower
  repaymentCapacityThreshold: 250000, // Rs 2.5 lakh
  coolingOffDays: 3,
  delayCompensationPerDay: 5000,
  troyOunceGrams: 31.1035,
  apiTimeoutMs: 4000,
  endpoints: {
    ibjaLocal: "./data/ibja.json",
    goldXau: "https://api.gold-api.com/price/XAU",
    usdInr: "https://api.frankfurter.dev/v1/latest?base=USD&symbols=INR",
    pincode: "https://api.postalpincode.in/pincode/",
    ifsc: "https://ifsc.razorpay.com/"
  },
  fallbacks: {
    ibja: {
      source: "Sample fallback (not IBJA)",
      isSample: true,
      fetchedDate: "2026-12-16",
      unit: "INR per gram",
      daysUsedForAverage: 30,
      previousDay: { date: "2026-12-15", "999": 12569.1, "916": 11513.3, "750": 9426.83 },
      thirtyDayAverage: { "999": 13094.67, "916": 11994.78, "750": 9821.01 }
    },
    goldXau: {
      price: 3656.03,
      currency: "USD",
      updatedAt: "2026-12-16T13:17:35Z"
    },
    usdInr: {
      rate: 92.0,
      date: "2026-12-15"
    },
    pincode600017: {
      district: "Chennai",
      state: "Tamil Nadu",
      postOffice: "T. Nagar"
    },
    ifscSBIN0000800: {
      bank: "State Bank of India",
      branch: "CHENNAI MAIN",
      city: "CHENNAI",
      state: "TAMIL NADU"
    }
  }
};
