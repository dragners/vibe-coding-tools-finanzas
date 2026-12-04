import assert from "node:assert/strict";
import { test } from "node:test";

import { calculateMortgageOffer, monthlyPayment as mortgagePayment } from "../apps/comparadorhipotecas/src/calculations.ts";
import { monthlyPayment as buyRentPayment, simulate } from "../apps/comprarvsalquilar/src/calculations.ts";
import { calcPurchaseTax, calcSavingsTax, CCAA_LIST } from "../apps/comprarvsalquilar/src/taxes.ts";
import { computeRecommendedMonths, emergencyFundTarget } from "../apps/fondoemergencia/src/calculations.ts";

const near = (actual, expected, tolerance = 0.000001) => {
  assert.ok(Math.abs(actual - expected) < tolerance, `expected ${expected}, got ${actual}`);
};

test("French amortization agrees across tools and behaves at zero or tiny TIN", () => {
  for (const payment of [mortgagePayment, buyRentPayment]) {
    near(payment(250000, 0.03 / 12, 360), 1054.0100843237);
    near(payment(1200, 0, 12), 100);
    near(payment(1200, 1e-14, 12), 100);
  }
  const offer = calculateMortgageOffer(250000, 360, 3, 0, []);
  near(offer.taeNo, (1 + 0.03 / 12) ** 12 - 1);
});

test("TAE discounts one-off fees and prorates selected products over the actual term", () => {
  const withProducts = { enabled: true, bonifPct: 0.5, annualCost: 240 };
  const offer = calculateMortgageOffer(15000, 13, 3.25, 300, [
    withProducts,
    { enabled: false, bonifPct: 2, annualCost: 900 },
  ]);
  assert.equal(offer.tinBonifPct, 2.75);
  assert.ok(offer.monthlyYes < offer.monthlyNo);
  near(offer.totalNo, 13 * offer.monthlyNo + 300);
  near(offer.totalYesWithProd, 13 * (offer.monthlyYes + 20) + 300);
  near(offer.interestYes, 13 * offer.monthlyYes - 15000);
  const receipts = Array.from({ length: 13 }, (_, index) =>
    (offer.monthlyYes + 20) / ((1 + offer.taeYes) ** ((index + 1) / 12)));
  near(receipts.reduce((sum, payment) => sum + payment, 0), 14700);
});

test("zero term and nonpositive net advance have no APR, with no phantom fees for no loan", () => {
  const product = { enabled: true, bonifPct: 0.5, annualCost: 240 };
  const noTerm = calculateMortgageOffer(1000, 0, 3, 120, [product]);
  assert.equal(noTerm.taeYes, null);
  assert.equal(noTerm.totalYesWithProd, 0);
  assert.equal(calculateMortgageOffer(1000, 12, 3, 1000, []).taeNo, null);
  assert.equal(calculateMortgageOffer(1200, 12, 0, 0, []).taeNo, 0);
});

const region = id => CCAA_LIST.find(entry => entry.id === id);
const purchase = (id, price, type = "used", valuation = 0) => calcPurchaseTax(price, type, region(id), valuation).total;

test("2026 property taxes distinguish progressive rates and rates on the whole base", () => {
  near(purchase("cataluna", 700000), 71000);
  near(purchase("cataluna", 1500000), 165000);
  near(purchase("aragon", 450000), 36250);
  near(purchase("baleares", 1100000), 101970);
  near(purchase("asturias", 300000), 24000);
  near(purchase("asturias", 400000), 36000);
  near(purchase("castillaleon", 350000), 30000);
  near(purchase("extremadura", 650000), 58300);
  near(purchase("valencia", 1000000), 90000);
  near(purchase("valencia", 1200000), 132000);
  near(purchase("murcia", 250000), 19375);
  near(purchase("cantabria", 250000), 22500);
});

test("purchase taxes use fiscal valuation for ITP/AJD and leave IVA on the agreed price", () => {
  near(purchase("madrid", 200000, "used", 250000), 15000);
  near(purchase("madrid", 250000, "used", 200000), 15000);
  near(purchase("valencia", 200000, "new", 250000), 23500);
  near(purchase("baleares", 1000000, "new"), 120000);
  near(purchase("paisvasco", 200000, "new"), 20000);
  near(purchase("melilla", 200000), 6000);
  near(purchase("ceuta", 200000, "new"), 8500);
  near(purchase("canarias", 200000, "new"), 15500);
});

test("common and foral savings tax uses the 2026 brackets", () => {
  near(calcSavingsTax(300000, "madrid"), 71880);
  near(calcSavingsTax(400000, "madrid"), 101880);
  near(calcSavingsTax(400000, "navarra"), 106380);
  near(calcSavingsTax(400000, "paisvasco"), 105025);
  near(calcSavingsTax(-1000, "madrid"), 0);
});

const base = {
  homePrice: 120000, fiscalValue: 0, downPaymentPct: 20, homeType: "used", ccaa: region("madrid"),
  appreciationPct: 0, sellingCostPct: 0, tinPct: 0, termYears: 10, ibiPct: 0,
  maintenancePct: 0, communityMonthly: 0, insuranceAnnual: 0, notaryCostPct: 0,
  monthlyRent: 1000, rentIncreasePct: 0, msciReturnPct: 0, reinvestmentExemption: false,
};

test("buy or rent invests the savings on either side under the same monthly budget", () => {
  const buyCheaper = simulate(base);
  near(buyCheaper[0].remainingMortgage, 86400);
  near(buyCheaper[0].buyerPortfolio, 2400);
  near(buyCheaper[0].portfolioValue, 31200);
  near(buyCheaper[0].netWorthBuy, 36000);
  assert.equal(buyCheaper.at(-1).remainingMortgage, 0);
  const rentCheaper = simulate({ ...base, monthlyRent: 500 })[0];
  near(rentCheaper.buyerPortfolio, 0);
  near(rentCheaper.portfolioValue, 34800);
  near(rentCheaper.buyAdvantage, -1200);
});

test("buy or rent compounds an effective annual rate and waives only qualifying home gains", () => {
  const opts = { ...base, downPaymentPct: 100, appreciationPct: 10, msciReturnPct: 8, reinvestmentExemption: true };
  const [first, second, third] = simulate(opts);
  assert.equal(first.fullReinvestment, false);
  assert.equal(second.fullReinvestment, false);
  assert.equal(third.fullReinvestment, true);
  near(first.portfolioValue, 127200 * 1.08);
  near(first.buyTax, calcSavingsTax((first.salePrice - 127200) + first.buyerPortfolio - 12000, "madrid"));
  near(third.buyTax, calcSavingsTax(third.buyerPortfolio - 36000, "madrid"));
  assert.ok(third.buyTax > 0, "the investment gain remains taxable");
});

const stable = {
  employmentStatuses: ["funcionario"], unemploymentBenefitMonthsByWorker: [0],
  householdType: "solo", dependents: 0, incomeSources: 1, housingCost: 400,
  loansCost: 0, totalEssential: 1000,
};

test("emergency fund uses essential spending and includes single-adult dependants", () => {
  assert.equal(computeRecommendedMonths(stable), 3);
  assert.equal(computeRecommendedMonths({ ...stable, dependents: 3 }), 5);
  assert.equal(computeRecommendedMonths({ ...stable, loansCost: 50 }), 4);
  near(emergencyFundTarget(1850.50, 6), 11103);
  near(emergencyFundTarget(0, 9), 0);
});

test("unemployment coverage adjusts each worker's profile and zero coverage equals no benefit", () => {
  const salaried = { ...stable, employmentStatuses: ["cuenta_ajena_con_paro"] };
  assert.equal(computeRecommendedMonths({ ...salaried, unemploymentBenefitMonthsByWorker: [12] }), 4);
  assert.equal(computeRecommendedMonths({ ...salaried, unemploymentBenefitMonthsByWorker: [4] }), 6);
  assert.equal(computeRecommendedMonths(salaried), 7);
  assert.equal(computeRecommendedMonths({ ...salaried, employmentStatuses: ["cuenta_ajena_sin_paro"] }), 7);
  assert.equal(computeRecommendedMonths({
    ...salaried, householdType: "familia", incomeSources: 2,
    employmentStatuses: ["autonomo_sin_paro", "cuenta_ajena_con_paro"],
    unemploymentBenefitMonthsByWorker: [0, 18],
  }), 6);
});

test("falling home prices and investment returns are reflected without taxing losses", () => {
  const [first] = simulate({ ...base, appreciationPct: -10, msciReturnPct: -15 });
  near(first.salePrice, 108000);
  near(first.portfolioValue, 31200 * 0.85);
  near(first.capitalGainsTaxRent, 0);
  near(first.buyTax, 0);
});
